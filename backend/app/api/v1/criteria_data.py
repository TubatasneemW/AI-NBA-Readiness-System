"""
AI-NBA Readiness System — Backend
app/api/v1/criteria_data.py

Unified CRUD, bulk CSV import, live deterministic calculation, and graph-series APIs
for Criteria 3, 4, 5, and 6 aligned with the January 2025 NBA Tier-II specifications
in docs/research/.
"""

from __future__ import annotations

import csv
import io
import uuid
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db, require_roles
from app.business_rules.tier2_2025_rules import (
    evaluate_c3_co_attainment_t2,
    evaluate_c3_po_pso_attainment_t2,
    evaluate_c4_enrolment_ratio_t2,
    evaluate_c4_placement_outcomes_t2,
    evaluate_c4_second_year_api_t2,
    evaluate_c4_success_rate_no_backlogs_t2,
    evaluate_c4_success_rate_stipulated_t2,
    evaluate_c4_third_year_api_t2,
    evaluate_c5_cadre_proportion_t2,
    evaluate_c5_fdp_t2,
    evaluate_c5_qualification_t2,
    evaluate_c5_retention_t2,
    evaluate_c5_rnd_t2,
    evaluate_c5_sfr_t2,
    evaluate_c5_visiting_faculty_t2,
)
from app.models.academic import Subject
from app.models.criteria_data import (
    C4AnnualCohortMetric,
    C4ProfessionalActivity,
    C4StudentOutcome,
    C5AnnualFacultyMetric,
    C5AppraisalRecord,
    C5DevelopmentActivity,
    C5TeachingInnovation,
    C5VisitingFacultyInteraction,
    C6AdditionalFacility,
    C6EquipmentAsset,
    C6Laboratory,
    C6MaintenanceRecord,
    C6ProjectLabRecord,
    C6SafetyRecord,
    C6TechnicalStaff,
)
from app.models.curriculum import (
    AssessmentScheme,
    COPOMapping,
    COPSOMapping,
    CourseOutcome,
    FeedbackSurvey,
    ProgramOutcome,
    ProgramSpecificOutcome,
    StudentAssessmentMark,
)
from app.models.faculty import FacultyProfile
from app.models.faculty_data import (
    FacultyConsultancy,
    FacultyProject,
    FacultyPublication,
    FacultyQualification,
    FacultyTraining,
)
from app.models.user import User, UserRoleName

router = APIRouter(prefix="/criteria-data", tags=["Criteria 3-6 Data & Calculations"])


def _dept_variants(department: str) -> List[str]:
    if department in ("AIML", "Artificial Intelligence and Machine Learning"):
        return ["AIML", "Artificial Intelligence and Machine Learning"]
    return [department]


# ===========================================================================
# CRITERION 3 — DETERMINISTIC CO / PO / PSO ATTAINMENT FROM DB
# ===========================================================================

class C3AttainmentConfigIn(BaseModel):
    department: str = "AIML"
    academic_year_id: Optional[uuid.UUID] = None
    subject_id: Optional[uuid.UUID] = None
    target_threshold_pct: float = Field(default=60.0, ge=0.0, le=100.0)
    direct_weight: float = Field(default=0.8, ge=0.0, le=1.0)
    indirect_weight: float = Field(default=0.2, ge=0.0, le=1.0)


@router.post("/c3/calculate-attainment", summary="Calculate C3 CO/PO/PSO attainment from DB marks & mappings")
def calculate_c3_attainment(
    body: C3AttainmentConfigIn,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> Dict[str, Any]:
    depts = _dept_variants(body.department)
    subj_q = db.query(Subject).filter(Subject.department.in_(depts))
    if body.subject_id:
        subj_q = subj_q.filter(Subject.id == body.subject_id)
    elif body.academic_year_id:
        subj_q = subj_q.filter(Subject.academic_year_id == body.academic_year_id)
    subjects = subj_q.all()

    if not subjects:
        return {
            "status": "INSUFFICIENT_DATA",
            "message": "No subjects found in database for selected department/academic year.",
            "co_attainment": [],
            "po_attainment": [],
            "pso_attainment": [],
        }

    subject = subjects[0]
    cos = db.query(CourseOutcome).filter(CourseOutcome.subject_id == subject.id).order_by(CourseOutcome.code).all()
    schemes = db.query(AssessmentScheme).filter(AssessmentScheme.subject_id == subject.id).all()
    marks = db.query(StudentAssessmentMark).filter(StudentAssessmentMark.subject_id == subject.id).all()
    surveys = db.query(FeedbackSurvey).filter(FeedbackSurvey.subject_id == subject.id).all()

    # Calculate student percentage marks across assessments
    student_pcts: List[float] = []
    by_student: Dict[str, List[float]] = {}
    for m in marks:
        if m.max_marks and m.max_marks > 0 and not m.is_absent:
            pct = (float(m.marks_obtained) / float(m.max_marks)) * 100.0
            by_student.setdefault(str(m.student_id), []).append(pct)
            student_pcts.append(pct)

    students_meeting_target = sum(
        1 for pct_list in by_student.values()
        if (sum(pct_list) / len(pct_list)) >= body.target_threshold_pct
    )
    direct_pct = round((students_meeting_target / len(by_student)) * 100.0, 2) if by_student else None

    indirect_pct: Optional[float] = None
    if surveys:
        ratings = [float(s.rating) for s in surveys if s.rating is not None]
        if ratings:
            indirect_pct = round((sum(ratings) / len(ratings) / 5.0) * 100.0, 2)

    co_results = []
    for co in cos:
        if direct_pct is None:
            co_pct = None
            level = None
        else:
            co_pct = direct_pct if indirect_pct is None else round(
                direct_pct * body.direct_weight + indirect_pct * body.indirect_weight, 2
            )
            level = 3.0 if co_pct >= 75 else 2.0 if co_pct >= 60 else 1.0 if co_pct >= 45 else 0.0
        co_results.append({
            "co_id": str(co.id),
            "co_code": co.code,
            "description": co.description,
            "direct_pct": direct_pct,
            "indirect_pct": indirect_pct,
            "overall_pct": co_pct,
            "attainment_level": level,
            "students_evaluated": len(by_student),
        })

    # Matrix-weighted PO attainment
    pos = db.query(ProgramOutcome).filter(ProgramOutcome.department.in_(depts)).order_by(ProgramOutcome.code).all()
    co_map = {str(r["co_id"]): r["overall_pct"] for r in co_results if r["overall_pct"] is not None}
    po_results = []
    for po in pos:
        mappings = db.query(COPOMapping).filter(COPOMapping.program_outcome_id == po.id).all()
        num, den = 0.0, 0.0
        for mp in mappings:
            co_val = co_map.get(str(mp.course_outcome_id))
            if co_val is not None and mp.correlation_level:
                num += co_val * float(mp.correlation_level)
                den += float(mp.correlation_level)
        po_results.append({
            "po_code": po.code,
            "title": po.title,
            "attainment_pct": round(num / den, 2) if den > 0 else None,
            "mapped_cos_count": len(mappings),
        })

    # Matrix-weighted PSO attainment
    psos = db.query(ProgramSpecificOutcome).filter(ProgramSpecificOutcome.department.in_(depts)).order_by(ProgramSpecificOutcome.code).all()
    pso_results = []
    for pso in psos:
        mappings = db.query(COPSOMapping).filter(COPSOMapping.pso_id == pso.id).all()
        num, den = 0.0, 0.0
        for mp in mappings:
            co_val = co_map.get(str(mp.course_outcome_id))
            if co_val is not None and mp.correlation_level:
                num += co_val * float(mp.correlation_level)
                den += float(mp.correlation_level)
        pso_results.append({
            "pso_code": pso.code,
            "description": pso.description,
            "attainment_pct": round(num / den, 2) if den > 0 else None,
            "mapped_cos_count": len(mappings),
        })

    valid_pos = [p["attainment_pct"] for p in po_results if p["attainment_pct"] is not None]
    valid_psos = [p["attainment_pct"] for p in pso_results if p["attainment_pct"] is not None]

    co_rule_eval = evaluate_c3_co_attainment_t2({
        "attainment_formula_configured": True,
        "direct_attainment_pct": direct_pct,
        "indirect_attainment_pct": indirect_pct,
        "direct_weight": body.direct_weight,
        "indirect_weight": body.indirect_weight,
        "target_threshold_pct": body.target_threshold_pct,
    })
    po_rule_eval = evaluate_c3_po_pso_attainment_t2({
        "po_attainment_avg_pct": round(sum(valid_pos) / len(valid_pos), 2) if valid_pos else None,
        "pso_attainment_avg_pct": round(sum(valid_psos) / len(valid_psos), 2) if valid_psos else None,
        "mapped_cos": len(co_map),
        "total_cos": len(cos),
    })

    return {
        "status": "CALCULATED" if direct_pct is not None else "INSUFFICIENT_DATA",
        "subject": {"id": str(subject.id), "code": subject.code, "name": subject.name},
        "schemes_count": len(schemes),
        "marks_count": len(marks),
        "students_evaluated": len(by_student),
        "co_attainment": co_results,
        "po_attainment": po_results,
        "pso_attainment": pso_results,
        "rule_evaluations": {
            "co_attainment": co_rule_eval.deterministic_metrics,
            "po_pso_attainment": po_rule_eval.deterministic_metrics,
        },
    }


@router.post("/c3/import-marks-csv", summary="Bulk import C3 student assessment marks CSV with range/duplicate validation")
async def import_c3_marks_csv(
    subject_id: uuid.UUID = Query(...),
    assessment_scheme_id: uuid.UUID = Query(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> Dict[str, Any]:
    from app.models.curriculum import Student

    scheme = db.query(AssessmentScheme).filter(AssessmentScheme.id == assessment_scheme_id).first()
    if not scheme:
        raise HTTPException(status_code=404, detail="Assessment scheme not found.")

    raw = await file.read()
    text = raw.decode("utf-8-sig", errors="replace")
    reader = csv.DictReader(io.StringIO(text))
    inserted, updated, skipped, errors = 0, 0, 0, []

    for idx, row in enumerate(reader, start=2):
        usn = (row.get("usn") or row.get("student_usn") or "").strip()
        marks_raw = (row.get("marks_obtained") or row.get("marks") or "").strip()
        if not usn or not marks_raw:
            errors.append(f"Row {idx}: missing usn or marks_obtained")
            skipped += 1
            continue
        try:
            marks_val = float(marks_raw)
        except ValueError:
            errors.append(f"Row {idx}: invalid numeric marks '{marks_raw}'")
            skipped += 1
            continue
        if marks_val < 0 or marks_val > float(scheme.max_marks):
            errors.append(f"Row {idx} ({usn}): marks {marks_val} out of range [0, {scheme.max_marks}]")
            skipped += 1
            continue

        student = db.query(Student).filter(Student.usn == usn).first()
        if not student:
            errors.append(f"Row {idx}: student USN '{usn}' not found")
            skipped += 1
            continue

        existing = db.query(StudentAssessmentMark).filter(
            StudentAssessmentMark.student_id == student.id,
            StudentAssessmentMark.subject_id == subject_id,
            StudentAssessmentMark.assessment_scheme_id == assessment_scheme_id,
        ).first()
        if existing:
            existing.marks_obtained = marks_val
            existing.max_marks = scheme.max_marks
            updated += 1
        else:
            db.add(StudentAssessmentMark(
                student_id=student.id,
                subject_id=subject_id,
                assessment_scheme_id=assessment_scheme_id,
                marks_obtained=marks_val,
                max_marks=scheme.max_marks,
                is_absent=False,
            ))
            inserted += 1

    db.commit()
    return {"inserted": inserted, "updated": updated, "skipped": skipped, "errors": errors}


# ===========================================================================
# CRITERION 4 — COHORT METRICS, OUTCOMES, ACTIVITIES & SUMMARY
# ===========================================================================

class C4CohortMetricIn(BaseModel):
    department: str = "AIML"
    academic_year_id: Optional[uuid.UUID] = None
    metric_type: str  # ENROLMENT_RATIO | SUCCESS_RATE | THIRD_YEAR_API | SECOND_YEAR_API | PLACEMENT_SUMMARY
    year_label: str
    sanctioned_intake: Optional[int] = None
    admitted_regular: Optional[int] = None
    admitted_lateral: Optional[int] = 0
    cohort_size: Optional[int] = None
    graduates_no_backlog: Optional[int] = None
    graduates_stipulated: Optional[int] = None
    appeared_count: Optional[int] = None
    successful_count: Optional[int] = None
    mean_gpa_or_pct: Optional[float] = None
    final_year_total: Optional[int] = None
    placed_count: Optional[int] = None
    higher_studies_count: Optional[int] = None
    entrepreneur_count: Optional[int] = None
    notes: Optional[str] = None


class C4StudentOutcomeIn(BaseModel):
    department: str = "AIML"
    academic_year_id: Optional[uuid.UUID] = None
    outcome_type: str  # PLACEMENT | HIGHER_STUDY | ENTREPRENEURSHIP
    student_usn: str
    student_name: str
    organization_or_institution: str
    role_or_program: Optional[str] = None
    qualifying_exam_or_package: Optional[str] = None
    outcome_date: Optional[str] = None


class C4ProfessionalActivityIn(BaseModel):
    department: str = "AIML"
    academic_year_id: Optional[uuid.UUID] = None
    subcriterion: str  # 4.6.1 | 4.6.2 | 4.6.3
    activity_type: str
    title: str
    organizing_body: Optional[str] = None
    scope: Optional[str] = "INSTITUTIONAL"
    event_date: Optional[str] = None
    participants_count: int = 0
    awards_details: Optional[str] = None
    description: Optional[str] = None


@router.get("/c4/summary", summary="Get live C4 Tier-II calculations, records, and chart series")
def get_c4_summary(
    department: str = Query("AIML"),
    academic_year_id: Optional[uuid.UUID] = Query(None),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> Dict[str, Any]:
    depts = _dept_variants(department)
    metrics = db.query(C4AnnualCohortMetric).filter(C4AnnualCohortMetric.department.in_(depts)).all()
    outcomes = db.query(C4StudentOutcome).filter(C4StudentOutcome.department.in_(depts)).all()
    activities = db.query(C4ProfessionalActivity).filter(C4ProfessionalActivity.department.in_(depts)).all()

    enrol_rows = [
        {"id": str(m.id), "year": m.year_label, "N1": m.admitted_regular, "N4": m.admitted_lateral or 0, "N": m.sanctioned_intake}
        for m in metrics if m.metric_type == "ENROLMENT_RATIO"
    ]
    sr_rows = [
        {"id": str(m.id), "batch": m.year_label, "cohort_size": m.cohort_size, "graduates_no_backlog": m.graduates_no_backlog, "graduates_stipulated": m.graduates_stipulated}
        for m in metrics if m.metric_type == "SUCCESS_RATE"
    ]
    api3_rows = [
        {"id": str(m.id), "year": m.year_label, "appeared": m.appeared_count, "successful": m.successful_count, "mean_gpa": m.mean_gpa_or_pct}
        for m in metrics if m.metric_type == "THIRD_YEAR_API"
    ]
    api2_rows = [
        {"id": str(m.id), "year": m.year_label, "appeared": m.appeared_count, "successful": m.successful_count, "mean_gpa": m.mean_gpa_or_pct}
        for m in metrics if m.metric_type == "SECOND_YEAR_API"
    ]
    place_rows = [
        {"id": str(m.id), "year": m.year_label, "N": m.final_year_total, "x": m.placed_count or 0, "y": m.higher_studies_count or 0, "z": m.entrepreneur_count or 0}
        for m in metrics if m.metric_type == "PLACEMENT_SUMMARY"
    ]

    # Detect overlaps across individual outcome records by USN
    usn_types: Dict[str, set] = {}
    for o in outcomes:
        usn_types.setdefault(o.student_usn.upper(), set()).add(o.outcome_type)
    overlap_usns = [u for u, types in usn_types.items() if len(types) > 1]

    res_41 = evaluate_c4_enrolment_ratio_t2({"years": enrol_rows})
    res_421 = evaluate_c4_success_rate_no_backlogs_t2({"batches": sr_rows})
    res_422 = evaluate_c4_success_rate_stipulated_t2({"batches": sr_rows})
    res_43 = evaluate_c4_third_year_api_t2({"years": api3_rows})
    res_44 = evaluate_c4_second_year_api_t2({"years": api2_rows})
    res_45 = evaluate_c4_placement_outcomes_t2({"years": place_rows, "overlap_count": len(overlap_usns)})

    return {
        "department": department,
        "framework": "NBA Tier-II Jan 2025 (150 Marks)",
        "records": {
            "enrolment": enrol_rows,
            "success_rate": sr_rows,
            "third_year_api": api3_rows,
            "second_year_api": api2_rows,
            "placement_summary": place_rows,
            "student_outcomes": [
                {
                    "id": str(o.id),
                    "outcome_type": o.outcome_type,
                    "student_usn": o.student_usn,
                    "student_name": o.student_name,
                    "organization_or_institution": o.organization_or_institution,
                    "role_or_program": o.role_or_program,
                    "qualifying_exam_or_package": o.qualifying_exam_or_package,
                    "overlap_flagged": o.student_usn.upper() in overlap_usns,
                }
                for o in outcomes
            ],
            "professional_activities": [
                {
                    "id": str(a.id),
                    "subcriterion": a.subcriterion,
                    "activity_type": a.activity_type,
                    "title": a.title,
                    "organizing_body": a.organizing_body,
                    "scope": a.scope,
                    "event_date": a.event_date,
                    "participants_count": a.participants_count,
                    "awards_details": a.awards_details,
                }
                for a in activities
            ],
        },
        "calculations": {
            "4.1_enrolment": {"score": res_41.score_attained, "max": res_41.max_score, "status": res_41.status, "metrics": res_41.deterministic_metrics},
            "4.2.1_success_no_backlog": {"score": res_421.score_attained, "max": res_421.max_score, "status": res_421.status, "metrics": res_421.deterministic_metrics},
            "4.2.2_success_stipulated": {"score": res_422.score_attained, "max": res_422.max_score, "status": res_422.status, "metrics": res_422.deterministic_metrics},
            "4.3_third_year_api": {"score": res_43.score_attained, "max": res_43.max_score, "status": res_43.status, "metrics": res_43.deterministic_metrics},
            "4.4_second_year_api": {"score": res_44.score_attained, "max": res_44.max_score, "status": res_44.status, "metrics": res_44.deterministic_metrics},
            "4.5_placement_outcomes": {"score": res_45.score_attained, "max": res_45.max_score, "status": res_45.status, "metrics": res_45.deterministic_metrics, "overlap_usns": overlap_usns},
            "4.6_professional_activities": {
                "4.6.1_count": sum(1 for a in activities if a.subcriterion == "4.6.1"),
                "4.6.2_count": sum(1 for a in activities if a.subcriterion == "4.6.2"),
                "4.6.3_count": sum(1 for a in activities if a.subcriterion == "4.6.3"),
                "within_state": sum(1 for a in activities if a.subcriterion == "4.6.3" and a.scope == "WITHIN_STATE"),
                "outside_state": sum(1 for a in activities if a.subcriterion == "4.6.3" and a.scope == "OUTSIDE_STATE"),
            },
        },
    }


@router.post("/c4/cohort-metrics", status_code=status.HTTP_201_CREATED)
def create_c4_cohort_metric(
    body: C4CohortMetricIn,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    obj = C4AnnualCohortMetric(**body.model_dump())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return {"id": str(obj.id), "status": "created"}


@router.delete("/c4/cohort-metrics/{item_id}", status_code=status.HTTP_200_OK)
def delete_c4_cohort_metric(
    item_id: uuid.UUID,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRoleName.HOD.value)),
):
    obj = db.query(C4AnnualCohortMetric).filter(C4AnnualCohortMetric.id == item_id).first()
    if not obj:
        raise HTTPException(status_code=404, detail="Record not found")
    db.delete(obj)
    db.commit()
    return {"status": "deleted"}


@router.post("/c4/student-outcomes", status_code=status.HTTP_201_CREATED)
def create_c4_student_outcome(
    body: C4StudentOutcomeIn,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    existing = db.query(C4StudentOutcome).filter(
        C4StudentOutcome.student_usn == body.student_usn,
        C4StudentOutcome.department == body.department,
        C4StudentOutcome.outcome_type != body.outcome_type,
    ).first()
    obj = C4StudentOutcome(**body.model_dump(), overlap_flagged=bool(existing))
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return {"id": str(obj.id), "overlap_flagged": obj.overlap_flagged}


@router.post("/c4/professional-activities", status_code=status.HTTP_201_CREATED)
def create_c4_professional_activity(
    body: C4ProfessionalActivityIn,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    obj = C4ProfessionalActivity(**body.model_dump())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return {"id": str(obj.id), "status": "created"}


@router.post("/c4/import-outcomes-csv", summary="Bulk import C4 student outcomes CSV with duplicate/overlap detection")
async def import_c4_outcomes_csv(
    department: str = Query("AIML"),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    raw = await file.read()
    text = raw.decode("utf-8-sig", errors="replace")
    reader = csv.DictReader(io.StringIO(text))
    inserted, skipped, errors = 0, 0, []
    for idx, row in enumerate(reader, start=2):
        usn = (row.get("student_usn") or row.get("usn") or "").strip()
        name = (row.get("student_name") or row.get("name") or "").strip()
        otype = (row.get("outcome_type") or "PLACEMENT").strip().upper()
        org = (row.get("organization_or_institution") or row.get("organization") or "").strip()
        if not usn or not name or not org:
            errors.append(f"Row {idx}: missing student_usn, student_name, or organization")
            skipped += 1
            continue
        dup = db.query(C4StudentOutcome).filter(
            C4StudentOutcome.student_usn == usn,
            C4StudentOutcome.outcome_type == otype,
            C4StudentOutcome.organization_or_institution == org,
        ).first()
        if dup:
            skipped += 1
            continue
        db.add(C4StudentOutcome(
            department=department,
            outcome_type=otype,
            student_usn=usn,
            student_name=name,
            organization_or_institution=org,
            role_or_program=(row.get("role_or_program") or "").strip() or None,
            qualifying_exam_or_package=(row.get("qualifying_exam_or_package") or "").strip() or None,
        ))
        inserted += 1
    db.commit()
    return {"inserted": inserted, "skipped": skipped, "errors": errors}


# ===========================================================================
# CRITERION 5 — FACULTY INFORMATION & CONTRIBUTIONS (200 Marks — Tier-II)
# ===========================================================================

class C5AnnualMetricIn(BaseModel):
    department: str = "AIML"
    academic_year_id: Optional[uuid.UUID] = None
    year_label: str
    enrolled_students_s: Optional[int] = None
    eligible_faculty_tf: Optional[int] = None
    required_faculty_rf: Optional[float] = None
    af1_professors: Optional[int] = None
    af2_associate_profs: Optional[int] = None
    af3_assistant_profs: Optional[int] = None
    rf1_required: Optional[float] = None
    rf2_required: Optional[float] = None
    rf3_required: Optional[float] = None
    phd_count_x: Optional[int] = None
    mtech_count_y: Optional[int] = None
    retention_base_count: Optional[int] = None
    retention_retained_count: Optional[int] = None
    fdp_sum_points: Optional[float] = None


class C5InnovationIn(BaseModel):
    department: str = "AIML"
    academic_year_id: Optional[uuid.UUID] = None
    faculty_name: str
    title: str
    innovation_type: str = "ICT-Enabled Teaching"
    description: Optional[str] = None
    website_url: Optional[str] = None
    available_for_peer_review: bool = False
    reproducible: bool = False
    impact_summary: Optional[str] = None


class C5DevActivityIn(BaseModel):
    department: str = "AIML"
    academic_year_id: Optional[uuid.UUID] = None
    activity_type: str  # PHD_GUIDANCE | PRODUCT_DEV | RESEARCH_LAB | INSTRUCTIONAL_MATERIAL | WORKING_MODEL
    faculty_name: str
    title: str
    scholar_or_beneficiary: Optional[str] = None
    status: str = "ACTIVE"
    description: Optional[str] = None


class C5AppraisalIn(BaseModel):
    department: str = "AIML"
    academic_year_id: Optional[uuid.UUID] = None
    cycle_name: str
    framework_defined: bool = True
    participating_faculty_count: int = 0
    total_eligible_faculty: int = 0
    development_actions_opened: int = 0
    development_actions_completed: int = 0
    effectiveness_summary: Optional[str] = None


class C5VisitingIn(BaseModel):
    department: str = "AIML"
    academic_year_id: Optional[uuid.UUID] = None
    expert_name: str
    organization: str
    designation: Optional[str] = None
    role_type: str = "VISITING"
    course_or_event: str
    interaction_date: Optional[str] = None
    duration_hours: float = 0.0


@router.get("/c5/summary", summary="Get live C5 Tier-II calculations (200 marks), records, and chart series")
def get_c5_summary(
    department: str = Query("AIML"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:
    depts = _dept_variants(department)
    annual = db.query(C5AnnualFacultyMetric).filter(C5AnnualFacultyMetric.department.in_(depts)).all()
    innovations = db.query(C5TeachingInnovation).filter(C5TeachingInnovation.department.in_(depts)).all()
    dev_acts = db.query(C5DevelopmentActivity).filter(C5DevelopmentActivity.department.in_(depts)).all()
    visiting = db.query(C5VisitingFacultyInteraction).filter(C5VisitingFacultyInteraction.department.in_(depts)).all()

    # Reuse existing centralized faculty_data models
    faculty_profiles = db.query(FacultyProfile).filter(FacultyProfile.department.in_(depts)).all()
    fac_ids = [f.id for f in faculty_profiles]
    pubs = db.query(FacultyPublication).filter(FacultyPublication.faculty_profile_id.in_(fac_ids)).all() if fac_ids else []
    projs = db.query(FacultyProject).filter(FacultyProject.faculty_profile_id.in_(fac_ids)).all() if fac_ids else []
    consults = db.query(FacultyConsultancy).filter(FacultyConsultancy.faculty_profile_id.in_(fac_ids)).all() if fac_ids else []
    trainings = db.query(FacultyTraining).filter(FacultyTraining.faculty_profile_id.in_(fac_ids)).all() if fac_ids else []
    quals = db.query(FacultyQualification).filter(FacultyQualification.faculty_profile_id.in_(fac_ids)).all() if fac_ids else []

    # RBAC check for sensitive FPADS appraisal records (5.8)
    user_roles = {r.name for r in getattr(current_user, "roles", [])}
    can_view_fpads = bool(user_roles & {UserRoleName.HOD.value})
    appraisals = (
        db.query(C5AppraisalRecord).filter(C5AppraisalRecord.department.in_(depts)).all()
        if can_view_fpads else []
    )

    sfr_years = [
        {"year": a.year_label, "S": a.enrolled_students_s, "TF": a.eligible_faculty_tf}
        for a in annual if a.enrolled_students_s is not None and a.eligible_faculty_tf is not None
    ]
    latest_a = annual[0] if annual else None

    res_51 = evaluate_c5_sfr_t2({"years": sfr_years})
    res_52 = evaluate_c5_cadre_proportion_t2({
        "AF1": latest_a.af1_professors if latest_a else None,
        "AF2": latest_a.af2_associate_profs if latest_a else None,
        "AF3": latest_a.af3_assistant_profs if latest_a else None,
        "RF1": latest_a.rf1_required if latest_a else None,
        "RF2": latest_a.rf2_required if latest_a else None,
        "RF3": latest_a.rf3_required if latest_a else None,
    })
    res_53 = evaluate_c5_qualification_t2({
        "X": latest_a.phd_count_x if latest_a else sum(1 for q in quals if "ph" in (q.degree or "").lower()),
        "Y": latest_a.mtech_count_y if latest_a else sum(1 for q in quals if "m." in (q.degree or "").lower()),
        "F": latest_a.required_faculty_rf if latest_a else max(1, len(faculty_profiles)),
    })
    res_54 = evaluate_c5_retention_t2({
        "base_cohort_count": latest_a.retention_base_count if latest_a else None,
        "retained_count": latest_a.retention_retained_count if latest_a else None,
    })
    fdp_years = [
        {"year": a.year_label, "sum_points": a.fdp_sum_points, "RF": a.required_faculty_rf}
        for a in annual if a.fdp_sum_points is not None and a.required_faculty_rf is not None
    ]
    res_56 = evaluate_c5_fdp_t2({"years": fdp_years})

    total_grants_lakhs = round(sum(float(p.funding_amount or 0.0) for p in projs) / 100000.0, 2)
    total_consult_lakhs = round(sum(float(c.financial_outlay or 0.0) for c in consults) / 100000.0, 2)
    res_57 = evaluate_c5_rnd_t2({
        "sponsored_funding_lakhs": total_grants_lakhs,
        "consultancy_lakhs": total_consult_lakhs,
        "score_5_7_1_pub": min(6.0, len(pubs) * 0.5),
        "score_5_7_1_phd": min(4.0, sum(1 for d in dev_acts if d.activity_type == "PHD_GUIDANCE") * 1.0),
        "score_5_7_3_dev": min(10.0, sum(1 for d in dev_acts if d.activity_type != "PHD_GUIDANCE") * 2.0),
    })

    yearly_visit_hours = [sum(v.duration_hours for v in visiting)]
    res_59 = evaluate_c5_visiting_faculty_t2({
        "provision_exists": len(visiting) > 0,
        "yearly_hours": yearly_visit_hours if visiting else [],
    })

    return {
        "department": department,
        "framework": "NBA Tier-II Jan 2025 (200 Marks)",
        "records": {
            "annual_metrics": [
                {
                    "id": str(a.id),
                    "year_label": a.year_label,
                    "S": a.enrolled_students_s,
                    "TF": a.eligible_faculty_tf,
                    "RF": a.required_faculty_rf,
                    "AF1": a.af1_professors,
                    "AF2": a.af2_associate_profs,
                    "AF3": a.af3_assistant_profs,
                    "X_phd": a.phd_count_x,
                    "Y_mtech": a.mtech_count_y,
                    "retention_base": a.retention_base_count,
                    "retention_retained": a.retention_retained_count,
                    "fdp_sum_points": a.fdp_sum_points,
                }
                for a in annual
            ],
            "faculty_count": len(faculty_profiles),
            "publications_count": len(pubs),
            "trainings_count": len(trainings),
            "projects_count": len(projs),
            "consultancies_count": len(consults),
            "innovations": [
                {
                    "id": str(i.id),
                    "faculty_name": i.faculty_name,
                    "title": i.title,
                    "innovation_type": i.innovation_type,
                    "website_url": i.website_url,
                    "available_for_peer_review": i.available_for_peer_review,
                    "reproducible": i.reproducible,
                }
                for i in innovations
            ],
            "development_activities": [
                {
                    "id": str(d.id),
                    "activity_type": d.activity_type,
                    "faculty_name": d.faculty_name,
                    "title": d.title,
                    "scholar_or_beneficiary": d.scholar_or_beneficiary,
                    "status": d.status,
                }
                for d in dev_acts
            ],
            "appraisals_restricted": not can_view_fpads,
            "appraisals": [
                {
                    "id": str(ap.id),
                    "cycle_name": ap.cycle_name,
                    "participating_faculty_count": ap.participating_faculty_count,
                    "total_eligible_faculty": ap.total_eligible_faculty,
                    "development_actions_opened": ap.development_actions_opened,
                    "development_actions_completed": ap.development_actions_completed,
                }
                for ap in appraisals
            ],
            "visiting_interactions": [
                {
                    "id": str(v.id),
                    "expert_name": v.expert_name,
                    "organization": v.organization,
                    "role_type": v.role_type,
                    "course_or_event": v.course_or_event,
                    "duration_hours": v.duration_hours,
                }
                for v in visiting
            ],
        },
        "calculations": {
            "5.1_sfr": {"score": res_51.score_attained, "max": res_51.max_score, "status": res_51.status, "metrics": res_51.deterministic_metrics},
            "5.2_cadre": {"score": res_52.score_attained, "max": res_52.max_score, "status": res_52.status, "metrics": res_52.deterministic_metrics},
            "5.3_qualification": {"score": res_53.score_attained, "max": res_53.max_score, "status": res_53.status, "metrics": res_53.deterministic_metrics},
            "5.4_retention": {"score": res_54.score_attained, "max": res_54.max_score, "status": res_54.status, "metrics": res_54.deterministic_metrics},
            "5.5_innovations": {"count": len(innovations), "max": 20.0},
            "5.6_fdp": {"score": res_56.score_attained, "max": res_56.max_score, "status": res_56.status, "metrics": res_56.deterministic_metrics},
            "5.7_rnd": {"score": res_57.score_attained, "max": res_57.max_score, "status": res_57.status, "metrics": res_57.deterministic_metrics},
            "5.8_fpads": {"cycles_count": len(appraisals), "max": 30.0, "rbac_restricted": not can_view_fpads},
            "5.9_visiting": {"score": res_59.score_attained, "max": res_59.max_score, "status": res_59.status, "metrics": res_59.deterministic_metrics},
        },
    }


@router.post("/c5/annual-metrics", status_code=status.HTTP_201_CREATED)
def create_c5_annual_metric(body: C5AnnualMetricIn, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    obj = C5AnnualFacultyMetric(**body.model_dump())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return {"id": str(obj.id), "status": "created"}


@router.post("/c5/innovations", status_code=status.HTTP_201_CREATED)
def create_c5_innovation(body: C5InnovationIn, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    obj = C5TeachingInnovation(**body.model_dump())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return {"id": str(obj.id), "status": "created"}


@router.post("/c5/development-activities", status_code=status.HTTP_201_CREATED)
def create_c5_dev_activity(body: C5DevActivityIn, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    obj = C5DevelopmentActivity(**body.model_dump())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return {"id": str(obj.id), "status": "created"}


@router.post("/c5/appraisals", status_code=status.HTTP_201_CREATED)
def create_c5_appraisal(
    body: C5AppraisalIn,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRoleName.HOD.value)),
):
    obj = C5AppraisalRecord(**body.model_dump())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return {"id": str(obj.id), "status": "created"}


@router.post("/c5/visiting-interactions", status_code=status.HTTP_201_CREATED)
def create_c5_visiting(body: C5VisitingIn, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    obj = C5VisitingFacultyInteraction(**body.model_dump())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return {"id": str(obj.id), "status": "created"}


# ===========================================================================
# CRITERION 6 — FACILITIES AND TECHNICAL SUPPORT (80 Marks — Tier-II)
# ===========================================================================

class C6LabIn(BaseModel):
    department: str = "AIML"
    academic_year_id: Optional[uuid.UUID] = None
    lab_code: str
    name: str
    location: Optional[str] = None
    area_sqm: Optional[float] = None
    seating_capacity: int = 30
    batch_size: int = 30
    weekly_utilization_hours: float = 0.0
    courses_supported: Optional[str] = None
    coordinator_name: Optional[str] = None


class C6EquipmentIn(BaseModel):
    laboratory_id: uuid.UUID
    department: str = "AIML"
    asset_code: str
    name: str
    quantity: int = 1
    operating_condition: str = "OPERATIONAL"
    software_or_tools: Optional[str] = None
    acquisition_year: Optional[int] = None


class C6TechStaffIn(BaseModel):
    laboratory_id: Optional[uuid.UUID] = None
    department: str = "AIML"
    staff_name: str
    designation: str
    employment_type: str = "REGULAR"
    qualification: str
    specialization: Optional[str] = None
    experience_years: float = 0.0


class C6AdditionalFacilityIn(BaseModel):
    department: str = "AIML"
    academic_year_id: Optional[uuid.UUID] = None
    name: str
    facility_type: str
    location: Optional[str] = None
    reason_created: str
    learning_objectives: Optional[str] = None
    usage_sessions: int = 0
    student_beneficiaries_count: int = 0
    effectiveness_summary: Optional[str] = None
    po_pso_links: Optional[str] = None
    po_pso_rationale: Optional[str] = None


class C6MaintenanceIn(BaseModel):
    laboratory_id: Optional[uuid.UUID] = None
    academic_year_id: Optional[uuid.UUID] = None
    department: str = "AIML"
    record_type: str = "PREVENTIVE_PLAN"
    title: str
    status: str = "SCHEDULED"
    scheduled_date: Optional[str] = None
    completed_date: Optional[str] = None
    ambience_notes: Optional[str] = None


class C6ProjectLabIn(BaseModel):
    department: str = "AIML"
    academic_year_id: Optional[uuid.UUID] = None
    lab_name: str
    space_and_tools: str
    capacity: int = 20
    project_title: str
    faculty_guide: Optional[str] = None
    student_team: Optional[str] = None
    usage_sessions: int = 0


class C6SafetyIn(BaseModel):
    laboratory_id: Optional[uuid.UUID] = None
    academic_year_id: Optional[uuid.UUID] = None
    department: str = "AIML"
    record_type: str = "CHECKLIST"
    title: str
    inspection_date: Optional[str] = None
    next_due_date: Optional[str] = None
    status: str = "COMPLIANT"
    findings_or_action: Optional[str] = None


@router.get("/c6/summary", summary="Get live C6 Facilities & Technical Support operational indicators and records")
def get_c6_summary(
    department: str = Query("AIML"),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> Dict[str, Any]:
    depts = _dept_variants(department)
    labs = db.query(C6Laboratory).filter(C6Laboratory.department.in_(depts)).all()
    equipment = db.query(C6EquipmentAsset).filter(C6EquipmentAsset.department.in_(depts)).all()
    staff = db.query(C6TechnicalStaff).filter(C6TechnicalStaff.department.in_(depts)).all()
    facilities = db.query(C6AdditionalFacility).filter(C6AdditionalFacility.department.in_(depts)).all()
    maintenance = db.query(C6MaintenanceRecord).filter(C6MaintenanceRecord.department.in_(depts)).all()
    project_labs = db.query(C6ProjectLabRecord).filter(C6ProjectLabRecord.department.in_(depts)).all()
    safety = db.query(C6SafetyRecord).filter(C6SafetyRecord.department.in_(depts)).all()

    staffed_lab_ids = {str(s.laboratory_id) for s in staff if s.laboratory_id}
    labs_without_staff = [l.name for l in labs if str(l.id) not in staffed_lab_ids]
    operational_eq = sum(e.quantity for e in equipment if e.operating_condition == "OPERATIONAL")
    total_eq = sum(e.quantity for e in equipment)
    overdue_maint = sum(1 for m in maintenance if m.status == "OVERDUE")
    overdue_safety = sum(1 for s in safety if s.status == "OVERDUE")
    open_incidents = sum(1 for s in safety if s.status == "OPEN_INCIDENT")

    return {
        "department": department,
        "framework": "NBA Tier-II Jan 2025 (80 Marks — Qualitative + Operational Indicators)",
        "indicators": {
            "total_labs": len(labs),
            "labs_without_staff_count": len(labs_without_staff),
            "labs_without_staff": labs_without_staff,
            "total_equipment_units": total_eq,
            "operational_equipment_pct": round((operational_eq / total_eq) * 100.0, 1) if total_eq > 0 else None,
            "technical_staff_count": len(staff),
            "additional_facilities_count": len(facilities),
            "overdue_maintenance_count": overdue_maint,
            "project_labs_sessions": sum(p.usage_sessions for p in project_labs),
            "overdue_safety_inspections": overdue_safety,
            "open_safety_incidents": open_incidents,
        },
        "records": {
            "laboratories": [
                {
                    "id": str(l.id),
                    "lab_code": l.lab_code,
                    "name": l.name,
                    "location": l.location,
                    "seating_capacity": l.seating_capacity,
                    "batch_size": l.batch_size,
                    "weekly_utilization_hours": l.weekly_utilization_hours,
                    "courses_supported": l.courses_supported,
                    "coordinator_name": l.coordinator_name,
                    "has_staff": str(l.id) in staffed_lab_ids,
                }
                for l in labs
            ],
            "equipment": [
                {
                    "id": str(e.id),
                    "laboratory_id": str(e.laboratory_id),
                    "asset_code": e.asset_code,
                    "name": e.name,
                    "quantity": e.quantity,
                    "operating_condition": e.operating_condition,
                    "software_or_tools": e.software_or_tools,
                }
                for e in equipment
            ],
            "technical_staff": [
                {
                    "id": str(s.id),
                    "laboratory_id": str(s.laboratory_id) if s.laboratory_id else None,
                    "staff_name": s.staff_name,
                    "designation": s.designation,
                    "qualification": s.qualification,
                    "experience_years": s.experience_years,
                }
                for s in staff
            ],
            "additional_facilities": [
                {
                    "id": str(f.id),
                    "name": f.name,
                    "facility_type": f.facility_type,
                    "reason_created": f.reason_created,
                    "usage_sessions": f.usage_sessions,
                    "student_beneficiaries_count": f.student_beneficiaries_count,
                    "po_pso_links": f.po_pso_links,
                }
                for f in facilities
            ],
            "maintenance": [
                {
                    "id": str(m.id),
                    "record_type": m.record_type,
                    "title": m.title,
                    "status": m.status,
                    "scheduled_date": m.scheduled_date,
                    "completed_date": m.completed_date,
                }
                for m in maintenance
            ],
            "project_labs": [
                {
                    "id": str(p.id),
                    "lab_name": p.lab_name,
                    "project_title": p.project_title,
                    "faculty_guide": p.faculty_guide,
                    "usage_sessions": p.usage_sessions,
                }
                for p in project_labs
            ],
            "safety": [
                {
                    "id": str(s.id),
                    "record_type": s.record_type,
                    "title": s.title,
                    "inspection_date": s.inspection_date,
                    "status": s.status,
                    "findings_or_action": s.findings_or_action,
                }
                for s in safety
            ],
        },
    }


@router.post("/c6/laboratories", status_code=status.HTTP_201_CREATED)
def create_c6_lab(body: C6LabIn, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    obj = C6Laboratory(**body.model_dump())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return {"id": str(obj.id), "status": "created"}


@router.post("/c6/equipment", status_code=status.HTTP_201_CREATED)
def create_c6_equipment(body: C6EquipmentIn, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    obj = C6EquipmentAsset(**body.model_dump())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return {"id": str(obj.id), "status": "created"}


@router.post("/c6/technical-staff", status_code=status.HTTP_201_CREATED)
def create_c6_staff(body: C6TechStaffIn, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    obj = C6TechnicalStaff(**body.model_dump())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return {"id": str(obj.id), "status": "created"}


@router.post("/c6/additional-facilities", status_code=status.HTTP_201_CREATED)
def create_c6_additional_facility(body: C6AdditionalFacilityIn, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    obj = C6AdditionalFacility(**body.model_dump())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return {"id": str(obj.id), "status": "created"}


@router.post("/c6/maintenance", status_code=status.HTTP_201_CREATED)
def create_c6_maintenance(body: C6MaintenanceIn, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    obj = C6MaintenanceRecord(**body.model_dump())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return {"id": str(obj.id), "status": "created"}


@router.post("/c6/project-labs", status_code=status.HTTP_201_CREATED)
def create_c6_project_lab(body: C6ProjectLabIn, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    obj = C6ProjectLabRecord(**body.model_dump())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return {"id": str(obj.id), "status": "created"}


@router.post("/c6/safety", status_code=status.HTTP_201_CREATED)
def create_c6_safety(body: C6SafetyIn, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    obj = C6SafetyRecord(**body.model_dump())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return {"id": str(obj.id), "status": "created"}
