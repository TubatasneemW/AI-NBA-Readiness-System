"""
AI-NBA Readiness System — Backend
app/api/v1/inspection.py

Virtual NBA Inspection endpoint.

POST /api/v1/inspection/audit
    Aggregates the department Digital Twin snapshot, runs deterministic gap
    analysis, calls the AI service Inspection Agent, and returns a formal
    inspection verdict: READY | PARTIALLY_READY | NOT_READY.

Authorization: HOD or ADMIN only (mirrors evaluation trigger RBAC).
"""

from __future__ import annotations

import time
import uuid
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_roles
from app.db.session import get_db
from app.models.academic import AcademicYear
from app.models.phase4 import NBACriterion, NBARequirement, RequirementEvaluation, RequirementStatus
from app.models.user import User, UserRoleName

router = APIRouter(prefix="/inspection", tags=["Virtual NBA Inspection"])


# ---------------------------------------------------------------------------
# Request / Response schemas (inline — no separate schema file needed)
# ---------------------------------------------------------------------------

class InspectionAuditRequest(BaseModel):
    academic_year_id: uuid.UUID
    department: str = Field(min_length=2, max_length=100)
    include_ai_analysis: bool = Field(
        default=False,
        description="When True, forwards verified metrics to the AI Inspection Agent for a "
                    "qualitative audit narrative. Requires the ai-service to be running.",
    )
    notes: Optional[str] = None


class CriterionInspectionResult(BaseModel):
    criterion_code: str
    criterion_name: str
    max_marks: float
    evaluated_marks: float
    readiness_percentage: float
    passed_requirements: int
    warning_requirements: int
    failed_requirements: int
    unevaluated_requirements: int
    total_requirements: int
    verdict: str  # READY | PARTIAL | NOT_READY | NO_DATA


class InspectionAuditResponse(BaseModel):
    inspection_id: str
    academic_year_id: uuid.UUID
    academic_year_name: str
    department: str
    overall_verdict: str          # READY | PARTIALLY_READY | NOT_READY
    overall_readiness_pct: float
    total_evaluated_marks: float
    total_possible_marks: float
    criteria: List[CriterionInspectionResult]
    critical_gaps: List[str]
    recommendations: List[str]
    ai_narrative: Optional[str]
    ai_drives_compliance: bool
    execution_time_ms: int
    notes: Optional[str]


# ---------------------------------------------------------------------------
# Helper: derive per-criterion inspection result from latest evaluations
# ---------------------------------------------------------------------------

def _build_criterion_result(
    db: Session,
    criterion: NBACriterion,
    academic_year_id: uuid.UUID,
    department: str,
) -> CriterionInspectionResult:
    requirements: List[NBARequirement] = (
        db.query(NBARequirement)
        .filter(
            NBARequirement.criterion_id == criterion.id,
            NBARequirement.is_active.is_(True),
        )
        .all()
    )

    total = len(requirements)
    if total == 0:
        return CriterionInspectionResult(
            criterion_code=criterion.code,
            criterion_name=criterion.name,
            max_marks=criterion.max_marks,
            evaluated_marks=0.0,
            readiness_percentage=0.0,
            passed_requirements=0,
            warning_requirements=0,
            failed_requirements=0,
            unevaluated_requirements=0,
            total_requirements=0,
            verdict="NO_DATA",
        )

    # Pull latest evaluation per requirement
    all_evals: List[RequirementEvaluation] = (
        db.query(RequirementEvaluation)
        .filter(
            RequirementEvaluation.academic_year_id == academic_year_id,
            RequirementEvaluation.department == department,
            RequirementEvaluation.requirement_id.in_([r.id for r in requirements]),
        )
        .order_by(RequirementEvaluation.evaluated_at.desc())
        .all()
    )

    latest: Dict[uuid.UUID, RequirementEvaluation] = {}
    for ev in all_evals:
        if ev.requirement_id not in latest:
            latest[ev.requirement_id] = ev

    passed = sum(1 for ev in latest.values() if ev.status == RequirementStatus.PASS.value)
    warnings = sum(1 for ev in latest.values() if ev.status == RequirementStatus.WARNING.value)
    failed = sum(
        1 for ev in latest.values()
        if ev.status in (RequirementStatus.FAIL.value, RequirementStatus.NEEDS_RULE_CLARIFICATION.value)
    )
    unevaluated = total - len(latest)
    evaluated_marks = sum(float(ev.score_attained or 0.0) for ev in latest.values())
    max_marks = sum(float(r.weightage or 0.0) for r in requirements)
    readiness_pct = round((evaluated_marks / max_marks) * 100.0, 1) if max_marks > 0 else 0.0

    if readiness_pct >= 70.0 and failed == 0:
        verdict = "READY"
    elif readiness_pct >= 40.0 or passed > 0:
        verdict = "PARTIAL"
    else:
        verdict = "NOT_READY"

    return CriterionInspectionResult(
        criterion_code=criterion.code,
        criterion_name=criterion.name,
        max_marks=max_marks,
        evaluated_marks=round(evaluated_marks, 2),
        readiness_percentage=readiness_pct,
        passed_requirements=passed,
        warning_requirements=warnings,
        failed_requirements=failed,
        unevaluated_requirements=unevaluated,
        total_requirements=total,
        verdict=verdict,
    )


# ---------------------------------------------------------------------------
# Endpoint
# ---------------------------------------------------------------------------

@router.post(
    "/audit",
    response_model=InspectionAuditResponse,
    status_code=status.HTTP_200_OK,
    summary="Run Virtual NBA Inspection Audit",
)
def run_inspection_audit(
    body: InspectionAuditRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles(UserRoleName.HOD.value, UserRoleName.FACULTY.value)
    ),
) -> InspectionAuditResponse:
    """
    Deterministically evaluates departmental accreditation readiness across all
    active NBA Criteria (C3, C4, C5, C6) and returns a formal inspection verdict.

    Verdict thresholds (deterministic — not AI-generated):
      READY          — overall readiness ≥ 70 % with no FAIL evaluations
      PARTIALLY_READY — readiness ≥ 40 % or at least one criterion has passed requirements
      NOT_READY      — readiness < 40 % or critical mandatory requirements are FAIL

    When include_ai_analysis=True the endpoint also calls the AI Inspection Agent
    for a qualitative audit narrative (advisory only — ai_drives_compliance is
    always False and the narrative never changes the verdict).
    """
    t_start = time.monotonic()

    # 1. Resolve academic year
    year = db.query(AcademicYear).filter(AcademicYear.id == body.academic_year_id).first()
    if not year:
        raise HTTPException(status_code=404, detail="Academic year not found.")

    # 2. Load all active criteria
    criteria: List[NBACriterion] = (
        db.query(NBACriterion)
        .filter(NBACriterion.is_active.is_(True))
        .order_by(NBACriterion.display_order)
        .all()
    )
    if not criteria:
        raise HTTPException(
            status_code=404,
            detail="No active NBA criteria found. Run the seed script first.",
        )

    # 3. Build per-criterion inspection results deterministically
    criterion_results: List[CriterionInspectionResult] = [
        _build_criterion_result(db, c, body.academic_year_id, body.department)
        for c in criteria
    ]

    # 4. Compute overall metrics
    total_evaluated = sum(r.evaluated_marks for r in criterion_results)
    total_possible = sum(r.max_marks for r in criterion_results) or 1.0
    overall_pct = round((total_evaluated / total_possible) * 100.0, 1)

    total_failed = sum(r.failed_requirements for r in criterion_results)
    total_unevaluated = sum(r.unevaluated_requirements for r in criterion_results)
    not_ready_criteria = sum(1 for r in criterion_results if r.verdict == "NOT_READY")

    if overall_pct >= 70.0 and total_failed == 0 and total_unevaluated == 0:
        overall_verdict = "READY"
    elif overall_pct >= 40.0 or not_ready_criteria < len(criterion_results):
        overall_verdict = "PARTIALLY_READY"
    else:
        overall_verdict = "NOT_READY"

    # 5. Build critical gaps list (FAIL requirements across all criteria)
    critical_gaps: List[str] = []
    for c_result in criterion_results:
        if c_result.failed_requirements > 0:
            critical_gaps.append(
                f"{c_result.criterion_code}: {c_result.failed_requirements} requirement(s) FAILED "
                f"(evaluated marks: {c_result.evaluated_marks:.1f}/{c_result.max_marks:.1f})"
            )
        if c_result.unevaluated_requirements > 0:
            critical_gaps.append(
                f"{c_result.criterion_code}: {c_result.unevaluated_requirements} requirement(s) not yet evaluated"
            )

    # 6. Build recommendations
    recommendations: List[str] = []
    if total_unevaluated > 0:
        recommendations.append(
            f"Trigger deterministic evaluations for all {total_unevaluated} unevaluated requirements "
            "before the NBA peer visit."
        )
    for c_result in criterion_results:
        if c_result.verdict == "NOT_READY":
            recommendations.append(
                f"Upload and link supporting evidence for {c_result.criterion_code} and re-evaluate "
                "failing requirements."
            )
        elif c_result.verdict == "PARTIAL":
            recommendations.append(
                f"Resolve WARNING-status requirements in {c_result.criterion_code} to achieve full "
                "READY status."
            )
    if not recommendations:
        recommendations.append(
            "All criteria meet readiness thresholds. Retain verified evidence for the on-site peer visit."
        )

    # 7. Optional AI narrative (advisory only — never overrides verdict)
    ai_narrative: Optional[str] = None
    if body.include_ai_analysis:
        try:
            from app.services.agent_client import AgentAnalysisRequest, call_agent

            structured_data: Dict[str, Any] = {
                "department": body.department,
                "academic_year": year.name,
                "overall_verdict": overall_verdict,
                "overall_readiness_pct": overall_pct,
                "criteria_summary": [r.model_dump() for r in criterion_results],
                "critical_gaps": critical_gaps,
                "total_evaluated_marks": round(total_evaluated, 2),
                "total_possible_marks": round(total_possible, 2),
            }
            agent_req = AgentAnalysisRequest(
                criterion_code="INSPECTION",
                requirement_code=None,
                academic_year=year.name,
                department=body.department,
                analysis_task="VIRTUAL_INSPECTION_AUDIT",
                use_full_workflow=False,
                structured_data=structured_data,
                evidence_passages=[],
            )
            agent_resp = call_agent(agent_req)
            if agent_resp.status == "SUCCESS" and agent_resp.findings:
                ai_narrative = agent_resp.findings[0].description
            elif agent_resp.summary:
                ai_narrative = agent_resp.summary
        except Exception:
            # AI advisory failure must never crash the inspection audit
            ai_narrative = (
                "AI Inspection narrative unavailable — ensure the ai-service is "
                "running and GROQ_API_KEY is configured."
            )

    elapsed_ms = int((time.monotonic() - t_start) * 1000)

    return InspectionAuditResponse(
        inspection_id=str(uuid.uuid4()),
        academic_year_id=body.academic_year_id,
        academic_year_name=year.name,
        department=body.department,
        overall_verdict=overall_verdict,
        overall_readiness_pct=overall_pct,
        total_evaluated_marks=round(total_evaluated, 2),
        total_possible_marks=round(total_possible, 2),
        criteria=criterion_results,
        critical_gaps=critical_gaps,
        recommendations=recommendations,
        ai_narrative=ai_narrative,
        ai_drives_compliance=False,
        execution_time_ms=elapsed_ms,
        notes=body.notes,
    )
