"""
AI-NBA Readiness System — Backend
app/api/v1/requirements.py

API endpoints for NBA Criteria, Requirements, and Deterministic Evaluations.

Authorization:
    - Listing criteria/requirements: any authenticated user.
    - Triggering evaluations:        HOD or ADMIN.
    - Evaluation history:            any authenticated user.
"""

from __future__ import annotations

import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_roles
from app.business_rules.readiness_rules import evaluate_requirement, load_all_rules
from app.db.session import get_db
from app.models.phase4 import (
    EvaluationMode,
    EvaluationSnapshot,
    NBACriterion,
    NBARequirement,
    RequirementEvaluation,
    RequirementStatus,
)
from app.models.user import UserRoleName
from app.schemas.phase4 import (
    NBACriterionOut,
    NBARequirementOut,
    RequirementEvaluationOut,
    EvaluationTriggerRequest,
)

router = APIRouter(prefix="/nba", tags=["NBA Requirements"])


# ---------------------------------------------------------------------------
# Load rules once at import time
# ---------------------------------------------------------------------------
load_all_rules()


# ---------------------------------------------------------------------------
# Criteria
# ---------------------------------------------------------------------------

@router.get(
    "/criteria",
    response_model=List[NBACriterionOut],
    summary="List NBA Criteria",
)
def list_criteria(
    is_active: Optional[bool] = Query(default=None),
    db: Session = Depends(get_db),
    _: object = Depends(get_current_user),
):
    """Return all NBA criteria, optionally filtered by active status."""
    q = db.query(NBACriterion)
    if is_active is not None:
        q = q.filter(NBACriterion.is_active == is_active)
    return q.order_by(NBACriterion.display_order).all()


@router.get(
    "/criteria/{criterion_id}",
    response_model=NBACriterionOut,
    summary="Get NBA Criterion by ID",
)
def get_criterion(
    criterion_id: uuid.UUID,
    db: Session = Depends(get_db),
    _: object = Depends(get_current_user),
):
    criterion = db.query(NBACriterion).filter(NBACriterion.id == criterion_id).first()
    if not criterion:
        raise HTTPException(status_code=404, detail="Criterion not found.")
    return criterion


@router.get(
    "/criteria/{criterion_code}/auto-context",
    summary="Get aggregated evaluation context for a criterion",
)
def get_criterion_auto_context(
    criterion_code: str,
    department: str = Query("AIML"),
    academic_year_id: Optional[uuid.UUID] = Query(None),
    db: Session = Depends(get_db),
    _: object = Depends(get_current_user),
):
    """
    Return the live aggregated context dictionary for a criterion
    (C3, C4, C5, C6) to prefill calculation forms and deterministic evaluation runs.
    """
    from app.services.criteria_context_service import (
        get_c3_context,
        get_c4_context,
        get_c5_context,
        get_c6_context,
    )

    code_upper = criterion_code.upper()
    if "3" in code_upper:
        ctx = get_c3_context(db, department=department, academic_year_id=academic_year_id)
    elif "4" in code_upper:
        ctx = get_c4_context(db, department=department, academic_year_id=academic_year_id)
    elif "5" in code_upper:
        ctx = get_c5_context(db, department=department, academic_year_id=academic_year_id)
    elif "6" in code_upper:
        ctx = get_c6_context(db, department=department, academic_year_id=academic_year_id)
    else:
        raise HTTPException(status_code=400, detail=f"Unsupported criterion code: {criterion_code}")

    return {
        "criterion_code": code_upper,
        "department": department,
        "academic_year_id": str(academic_year_id) if academic_year_id else None,
        "context": ctx,
    }


# ---------------------------------------------------------------------------
# Requirements
# ---------------------------------------------------------------------------

@router.get(
    "/criteria/{criterion_id}/requirements",
    response_model=List[NBARequirementOut],
    summary="List requirements for a criterion",
)
def list_requirements(
    criterion_id: uuid.UUID,
    db: Session = Depends(get_db),
    _: object = Depends(get_current_user),
):
    criterion = db.query(NBACriterion).filter(NBACriterion.id == criterion_id).first()
    if not criterion:
        raise HTTPException(status_code=404, detail="Criterion not found.")
    return (
        db.query(NBARequirement)
        .filter(NBARequirement.criterion_id == criterion_id)
        .order_by(NBARequirement.display_order)
        .all()
    )


@router.get(
    "/requirements/{requirement_id}",
    response_model=NBARequirementOut,
    summary="Get requirement by ID",
)
def get_requirement(
    requirement_id: uuid.UUID,
    db: Session = Depends(get_db),
    _: object = Depends(get_current_user),
):
    req = db.query(NBARequirement).filter(NBARequirement.id == requirement_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Requirement not found.")
    return req


# ---------------------------------------------------------------------------
# Deterministic Evaluation
# ---------------------------------------------------------------------------

@router.post(
    "/requirements/{requirement_id}/evaluate",
    response_model=RequirementEvaluationOut,
    status_code=status.HTTP_201_CREATED,
    summary="Trigger deterministic evaluation for a requirement",
)
def evaluate_requirement_endpoint(
    requirement_id: uuid.UUID,
    body: EvaluationTriggerRequest,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles(UserRoleName.HOD.value, UserRoleName.FACULTY.value)),
):
    """
    Execute the full 9-step deterministic evaluation for a subcriterion:
      1. Retrieve associated evidence documents.
      2. Verify document processing status (flagging FAILED / PROCESSING).
      3. Check mandatory checkpoints.
      4. Enrich context with verified institutional DB metrics.
      5. Execute deterministic scoring rules (AI never invents or overrides marks).
      6. Calculate evaluated marks & readiness %.
      7. Identify missing requirements & evidence gaps.
      8. Generate actionable recommendations (with optional AI advisory context).
      9. Persist RequirementEvaluation and department-wide 550-mark EvaluationSnapshot.
    """
    from app.models.academic import AcademicYear
    from app.models.phase4 import Document, DocumentProcessingStatus, RequirementEvidence
    from app.services.criteria_context_service import (
        get_c3_context,
        get_c4_context,
        get_c5_context,
        get_c6_context,
    )

    req = db.query(NBARequirement).filter(NBARequirement.id == requirement_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Requirement not found.")

    year = db.query(AcademicYear).filter(AcademicYear.id == body.academic_year_id).first()
    if not year:
        raise HTTPException(status_code=404, detail="Academic year not found.")

    # Step 1 & 2: Retrieve associated evidence & verify processing status
    evidence_links = (
        db.query(RequirementEvidence)
        .filter(RequirementEvidence.requirement_id == requirement_id)
        .all()
    )
    linked_docs = []
    for lnk in evidence_links:
        if lnk.document and not lnk.document.is_deleted and lnk.document.is_current:
            linked_docs.append(lnk.document)

    processed_docs = [
        d for d in linked_docs
        if d.processing_status in (DocumentProcessingStatus.PROCESSED.value, DocumentProcessingStatus.PROCESSED_PARTIAL.value)
    ]
    failed_docs = [d for d in linked_docs if d.processing_status == DocumentProcessingStatus.FAILED.value]
    pending_docs = [
        d for d in linked_docs
        if d.processing_status in (DocumentProcessingStatus.UPLOADED.value, DocumentProcessingStatus.PROCESSING.value)
    ]

    # Step 3 & 4: Check mandatory checkpoints & enrich context from live DB
    crit_code = req.criterion.code if req.criterion else "CRITERION_3"
    db_ctx: dict = {}
    try:
        if "3" in crit_code:
            db_ctx = get_c3_context(db, department=body.department, academic_year_id=body.academic_year_id)
        elif "4" in crit_code:
            db_ctx = get_c4_context(db, department=body.department, academic_year_id=body.academic_year_id)
        elif "5" in crit_code:
            db_ctx = get_c5_context(db, department=body.department, academic_year_id=body.academic_year_id)
        elif "6" in crit_code:
            db_ctx = get_c6_context(db, department=body.department, academic_year_id=body.academic_year_id)
    except Exception:
        db_ctx = {}

    merged_context = dict(db_ctx)
    if body.context:
        merged_context.update(body.context)

    merged_context.setdefault("linked_evidence_count", len(linked_docs))
    merged_context.setdefault("processed_evidence_count", len(processed_docs))
    merged_context.setdefault("failed_evidence_count", len(failed_docs))
    merged_context.setdefault("evidence_filenames", [d.original_filename for d in linked_docs])

    # Step 5: Execute deterministic scoring rules (never overridden by AI)
    result = evaluate_requirement(req.evaluation_rule_key, merged_context)

    # Step 6: Calculate readiness percentage
    readiness_pct = round((result.score_attained / result.max_score) * 100.0, 1) if result.max_score > 0 else 0.0

    # Step 7: Identify missing requirements & evidence gaps
    limitations = list(result.limitations or [])
    missing_items: list[str] = []
    recommendations: list[str] = []

    if req.is_mandatory and len(linked_docs) == 0:
        msg = f"Mandatory checkpoint {req.code} has no supporting evidence documents linked."
        limitations.append(msg)
        missing_items.append("Supporting evidence document")
        recommendations.append(f"Upload and link institutional evidence for {req.code} ({req.title}).")

    if failed_docs:
        failed_names = ", ".join(d.original_filename for d in failed_docs)
        limitations.append(f"Linked evidence failed processing: {failed_names}.")
        missing_items.append(f"Re-process failed file(s): {failed_names}")
        recommendations.append(f"Click Retry Processing or upload a valid file for: {failed_names}.")

    if pending_docs:
        pending_names = ", ".join(d.original_filename for d in pending_docs)
        limitations.append(f"Linked evidence still processing: {pending_names}.")
        recommendations.append("Wait for background extraction to finish and re-run evaluation.")

    for d in processed_docs:
        ai_info = d.ai_analysis if isinstance(d.ai_analysis, dict) else {}
        for miss in (ai_info.get("missing_information") or [])[:2]:
            if miss not in missing_items:
                missing_items.append(miss)
        for rec in (ai_info.get("recommendations") or [])[:2]:
            if rec not in recommendations:
                recommendations.append(rec)

    if not recommendations:
        if result.status == RequirementStatus.PASS.value:
            recommendations.append("Checkpoint meets deterministic criteria; retain verified evidence for NBA inspection.")
        else:
            recommendations.append("Complete missing academic inputs or attach verified institutional records, then re-evaluate.")

    # Step 8: Enrich metrics & advisory findings
    enriched_metrics = dict(result.deterministic_metrics or {})
    enriched_metrics["readiness_percentage"] = readiness_pct
    enriched_metrics["evidence_verification"] = {
        "total_linked": len(linked_docs),
        "processed": len(processed_docs),
        "failed": len(failed_docs),
        "pending": len(pending_docs),
        "filenames": [d.original_filename for d in linked_docs],
    }

    ai_summary = (
        f"{req.code} evaluated at {result.score_attained:.2f}/{result.max_score:.2f} marks ({readiness_pct}% readiness, status: {result.status}). "
        f"Linked evidence: {len(processed_docs)} processed, {len(failed_docs)} failed."
    )
    ai_findings = {
        "readiness_percentage": readiness_pct,
        "evidence_checked": len(linked_docs),
        "processed_evidence": len(processed_docs),
        "failed_evidence": len(failed_docs),
        "missing_requirements": missing_items,
        "recommendations": recommendations,
    }

    # Step 9: Persist evaluation
    evaluation = RequirementEvaluation(
        requirement_id=requirement_id,
        academic_year_id=body.academic_year_id,
        department=body.department,
        status=result.status,
        score_attained=result.score_attained,
        max_score=result.max_score,
        mode=EvaluationMode.DETERMINISTIC.value,
        deterministic_metrics=enriched_metrics,
        limitations=limitations,
        ai_interpretation=ai_summary,
        ai_findings=ai_findings,
        evaluated_by_user_id=current_user.id,
        notes=body.notes,
    )
    db.add(evaluation)
    db.commit()
    db.refresh(evaluation)

    # Record department-wide 550-mark historical snapshot
    try:
        run_count = (
            db.query(func.count(EvaluationSnapshot.id))
            .filter(
                EvaluationSnapshot.academic_year_id == body.academic_year_id,
                EvaluationSnapshot.department == body.department,
            )
            .scalar()
            or 0
        )
        scored_reqs = (
            db.query(NBARequirement)
            .join(NBACriterion)
            .filter(
                NBACriterion.is_active.is_(True),
                NBARequirement.is_active.is_(True),
                NBARequirement.weightage > 0,
            )
            .all()
        )
        scored_ids = {r.id for r in scored_reqs}
        all_evals = (
            db.query(RequirementEvaluation)
            .filter(
                RequirementEvaluation.academic_year_id == body.academic_year_id,
                RequirementEvaluation.department == body.department,
                RequirementEvaluation.requirement_id.in_(scored_ids),
            )
            .all()
        ) if scored_ids else []

        latest_by_req = {}
        for ev in all_evals:
            if ev.requirement_id not in latest_by_req or ev.evaluated_at > latest_by_req[ev.requirement_id].evaluated_at:
                latest_by_req[ev.requirement_id] = ev

        tot_marks = sum(float(ev.score_attained or 0.0) for ev in latest_by_req.values())
        total_statutory = sum(float(r.weightage or 0.0) for r in scored_reqs) or 550.0
        cur_readiness = round((tot_marks / total_statutory) * 100.0, 2)
        eval_crit_ids = {
            r.criterion_id for r in scored_reqs if r.id in latest_by_req
        }

        snap = EvaluationSnapshot(
            academic_year_id=body.academic_year_id,
            department=body.department,
            run_number=run_count + 1,
            overall_readiness=min(cur_readiness, 100.0),
            criteria_evaluated=len(eval_crit_ids),
            total_criteria=4,
            evaluated_marks=round(tot_marks, 2),
            total_marks=round(total_statutory, 2),
            evaluated_requirements=len(latest_by_req),
            total_requirements=len(scored_reqs),
            created_by_user_id=current_user.id,
            notes=f"Evaluation of {req.code}: {result.status}",
        )
        db.add(snap)
        db.commit()
    except Exception:
        db.rollback()

    return evaluation


# ---------------------------------------------------------------------------
# Evaluation History
# ---------------------------------------------------------------------------

@router.get(
    "/requirements/{requirement_id}/evaluations",
    response_model=List[RequirementEvaluationOut],
    summary="List evaluation history for a requirement",
)
def list_evaluations(
    requirement_id: uuid.UUID,
    department: Optional[str] = Query(default=None),
    academic_year_id: Optional[uuid.UUID] = Query(default=None),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    _: object = Depends(get_current_user),
):
    q = db.query(RequirementEvaluation).filter(
        RequirementEvaluation.requirement_id == requirement_id
    )
    if department:
        q = q.filter(RequirementEvaluation.department == department)
    if academic_year_id:
        q = q.filter(RequirementEvaluation.academic_year_id == academic_year_id)
    return q.order_by(RequirementEvaluation.evaluated_at.desc()).limit(limit).all()
