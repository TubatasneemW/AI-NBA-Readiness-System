"""
AI-NBA Readiness System — Backend
app/db/seed_phase4.py

Idempotent seed data for NBA Criteria and Requirements (Phase 4).
Strictly aligned with NBA Manual for UG Engineering Tier II — January 2025 Edition
and research specifications in docs/research/:
  Criterion 3: Course Outcomes & Program Outcomes (120 marks)
  Criterion 4: Students' Performance (150 marks)
  Criterion 5: Faculty Information and Contributions (200 marks)
  Criterion 6: Facilities and Technical Support (80 marks)
Total Statutory Scope: 550 marks.

Usage:
    python -m app.db.seed_phase4
"""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any

# Allow running as __main__ from backend/
sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

from sqlalchemy.orm import Session

from app.db.session import SessionLocal
from app.models.phase4 import NBACriterion, NBARequirement

# ---------------------------------------------------------------------------
# Seed data — strictly aligned with NBA UG Engineering Tier II January 2025
# ---------------------------------------------------------------------------

CRITERIA_SEED: list[dict[str, Any]] = [
    {
        "code": "CRITERION_3",
        "name": "Course Outcomes and Program Outcomes",
        "description": "Criterion 3 covers Continuous Assessment, SEE question paper evaluation, laboratory/workshop conduct, internships, projects, SDGs, and CO/PO/PSO attainment.",
        "max_marks": 120.0,
        "guideline_version": "NBA-UG-TIER-II-2025",
        "display_order": 3,
        "requirements": [
            {
                "code": "REQ_3_1",
                "title": "Continuous Assessment (3.1)",
                "description": "Continuous Assessment scheme documentation, rubrics, and implementation.",
                "weightage": 10.0,
                "is_mandatory": True,
                "evaluation_rule_key": "criterion3.co_definition_completeness",
                "display_order": 1,
            },
            {
                "code": "REQ_3_2",
                "title": "SEE Question Paper Evaluation (3.2)",
                "description": "Quality and alignment of Semester End Examination question papers with COs.",
                "weightage": 10.0,
                "is_mandatory": True,
                "evaluation_rule_key": "criterion3.see_question_paper",
                "display_order": 2,
            },
            {
                "code": "REQ_3_3",
                "title": "Laboratory Work and Workshop (3.3)",
                "description": "Documentation and conduct of laboratory/workshop sessions aligned to COs.",
                "weightage": 10.0,
                "is_mandatory": True,
                "evaluation_rule_key": "criterion3.lab_workshop",
                "display_order": 3,
            },
            {
                "code": "REQ_3_4",
                "title": "Industrial Training/Internship (3.4)",
                "description": "Industrial training or internship programs with CO alignment.",
                "weightage": 10.0,
                "is_mandatory": True,
                "evaluation_rule_key": "criterion3.industrial_training",
                "display_order": 4,
            },
            {
                "code": "REQ_3_5",
                "title": "Projects Evaluation (3.5)",
                "description": "Evaluation of projects based on complexity, sustainability, and management.",
                "weightage": 20.0,
                "is_mandatory": True,
                "evaluation_rule_key": "criterion3.project_evaluation",
                "display_order": 5,
            },
            {
                "code": "REQ_3_6",
                "title": "Sustainable Development Goals (SDG) (3.6)",
                "description": "Evidence of addressing Sustainable Development Goals in curriculum and projects.",
                "weightage": 10.0,
                "is_mandatory": True,
                "evaluation_rule_key": "criterion3.sdg_evidence",
                "display_order": 6,
            },
            {
                "code": "REQ_3_7",
                "title": "Course Outcome Attainment (3.7)",
                "description": "Measurement and analysis of Course Outcome attainment using direct and indirect tools.",
                "weightage": 25.0,
                "is_mandatory": True,
                "evaluation_rule_key": "criterion3.co_attainment_t2",
                "display_order": 7,
            },
            {
                "code": "REQ_3_8",
                "title": "Program Outcome and PSO Attainment (3.8)",
                "description": "Measurement and analysis of Program Outcome and PSO attainment via matrix mappings.",
                "weightage": 25.0,
                "is_mandatory": True,
                "evaluation_rule_key": "criterion3.po_pso_attainment_t2",
                "display_order": 8,
            },
        ],
    },
    {
        "code": "CRITERION_4",
        "name": "Students' Performance",
        "description": "Criterion 4 covers enrolment ratio (20), success rate without backlogs & in stipulated period (40), academic performance in 3rd & 2nd year (30), placement & higher studies (40), and professional activities (20).",
        "max_marks": 150.0,
        "guideline_version": "NBA-UG-TIER-II-2025",
        "display_order": 4,
        "requirements": [
            {
                "code": "REQ_4_1",
                "title": "Enrolment Ratio (4.1)",
                "description": "Average enrolment ratio over three years (CAY, CAYm1, CAYm2) relative to approved intake.",
                "weightage": 20.0,
                "is_mandatory": True,
                "evaluation_rule_key": "criterion4.enrolment_ratio_t2",
                "display_order": 1,
            },
            {
                "code": "REQ_4_2_1",
                "title": "Success Rate without Backlogs (4.2.1)",
                "description": "Success index of students completing the degree without backlogs in the entry batch over three batches.",
                "weightage": 25.0,
                "is_mandatory": True,
                "evaluation_rule_key": "criterion4.success_rate_no_backlogs_t2",
                "display_order": 2,
            },
            {
                "code": "REQ_4_2_2",
                "title": "Success Rate in Stipulated Period (4.2.2)",
                "description": "Success index of students completing the degree within stipulated duration (including with backlogs).",
                "weightage": 15.0,
                "is_mandatory": True,
                "evaluation_rule_key": "criterion4.success_rate_stipulated_t2",
                "display_order": 3,
            },
            {
                "code": "REQ_4_3",
                "title": "Academic Performance in Third Year (4.3)",
                "description": "Academic Performance Index (API) for third-year students (1.5 × Mean API over 3 years).",
                "weightage": 15.0,
                "is_mandatory": True,
                "evaluation_rule_key": "criterion4.third_year_api_t2",
                "display_order": 4,
            },
            {
                "code": "REQ_4_4",
                "title": "Academic Performance in Second Year (4.4)",
                "description": "Academic Performance Index (API) for second-year students (1.5 × Mean API over 3 years).",
                "weightage": 15.0,
                "is_mandatory": True,
                "evaluation_rule_key": "criterion4.second_year_api_t2",
                "display_order": 5,
            },
            {
                "code": "REQ_4_5",
                "title": "Placement, Higher Studies & Entrepreneurship (4.5)",
                "description": "Assessment Points = 40 × Mean((x + y + z) / N) with overlap checking for placed, higher studies, and entrepreneurs.",
                "weightage": 40.0,
                "is_mandatory": True,
                "evaluation_rule_key": "criterion4.placement_outcomes_t2",
                "display_order": 6,
            },
            {
                "code": "REQ_4_6",
                "title": "Professional Activities (4.6)",
                "description": "Professional societies/chapters (5), technical publications (5), and inter-institutional student participation (10).",
                "weightage": 20.0,
                "is_mandatory": True,
                "evaluation_rule_key": "criterion4.professional_activities_t2",
                "display_order": 7,
            },
        ],
    },
    {
        "code": "CRITERION_5",
        "name": "Faculty Information and Contributions",
        "description": "Criterion 5 covers SFR (20), Cadre (20), Qualification (25), Retention (25), Innovations in Teaching (20), FDP (15), R&D (30), FPADS (30), and Visiting Faculty (10).",
        "max_marks": 200.0,
        "guideline_version": "NBA-UG-TIER-II-2025",
        "display_order": 5,
        "requirements": [
            {
                "code": "REQ_5_1",
                "title": "Student-Faculty Ratio (5.1)",
                "description": "Average SFR across three years mapped to NBA Tier-II scoring bands (<=15:1=20, <=17:1=18, ..., >25:1=0).",
                "weightage": 20.0,
                "is_mandatory": True,
                "evaluation_rule_key": "criterion5.sfr_t2",
                "display_order": 1,
            },
            {
                "code": "REQ_5_2",
                "title": "Faculty Cadre Proportion (5.2)",
                "description": "Cadre proportion [AF1/RF1 + (AF2×0.6)/RF2 + (AF3×0.4)/RF3] × 10. Zero marks if AF1=0 and AF2=0.",
                "weightage": 20.0,
                "is_mandatory": True,
                "evaluation_rule_key": "criterion5.cadre_proportion_t2",
                "display_order": 2,
            },
            {
                "code": "REQ_5_3",
                "title": "Faculty Qualification (5.3)",
                "description": "Faculty qualification score FQ = 2.5 × [(10X + 4Y) / F] where X=PhD, Y=M.Tech, F=S/20.",
                "weightage": 25.0,
                "is_mandatory": True,
                "evaluation_rule_key": "criterion5.qualification_t2",
                "display_order": 3,
            },
            {
                "code": "REQ_5_4",
                "title": "Faculty Retention (5.4)",
                "description": "Retention rate of faculty members from base year CAYm2 (>=90%=25, >=75%=20, >=60%=15, >=50%=10, <50%=0).",
                "weightage": 25.0,
                "is_mandatory": True,
                "evaluation_rule_key": "criterion5.retention_t2",
                "display_order": 4,
            },
            {
                "code": "REQ_5_5",
                "title": "Innovations in Teaching and Learning (5.5)",
                "description": "Qualitative assessment: Web availability (4), peer review (4), reproducible (2), and pedagogy/critique (10).",
                "weightage": 20.0,
                "is_mandatory": True,
                "evaluation_rule_key": "criterion5.innovations_t2",
                "display_order": 5,
            },
            {
                "code": "REQ_5_6",
                "title": "Faculty Participation in FDP/Training/STTP (5.6)",
                "description": "Annual score = (3 × Sum) / (0.5 × RF); 3-year average capped at 15 marks.",
                "weightage": 15.0,
                "is_mandatory": True,
                "evaluation_rule_key": "criterion5.fdp_t2",
                "display_order": 6,
            },
            {
                "code": "REQ_5_7",
                "title": "Research and Development (5.7)",
                "description": "Academic research (10: pub 6 + PhD 4), Sponsored research (5), Dev activities (10), and Consultancy (5).",
                "weightage": 30.0,
                "is_mandatory": True,
                "evaluation_rule_key": "criterion5.rnd_t2",
                "display_order": 7,
            },
            {
                "code": "REQ_5_8",
                "title": "Faculty Appraisal & Development System (FPADS) (5.8)",
                "description": "Defined appraisal system for all assessment years (10) and its implementation/effectiveness (20).",
                "weightage": 30.0,
                "is_mandatory": True,
                "evaluation_rule_key": "criterion5.fpads_t2",
                "display_order": 8,
            },
            {
                "code": "REQ_5_9",
                "title": "Visiting / Adjunct / Emeritus Faculty (5.9)",
                "description": "Provision of visiting/adjunct faculty (1) and minimum 50 interaction hours per year (9 marks over 3 years).",
                "weightage": 10.0,
                "is_mandatory": True,
                "evaluation_rule_key": "criterion5.visiting_faculty_t2",
                "display_order": 9,
            },
        ],
    },
    {
        "code": "CRITERION_6",
        "name": "Facilities and Technical Support",
        "description": "Criterion 6 covers adequate laboratories and technical staff (30), additional facilities (25), maintenance & ambience (10), project laboratory (5), and safety measures in laboratories (10).",
        "max_marks": 80.0,
        "guideline_version": "NBA-UG-TIER-II-2025",
        "display_order": 6,
        "requirements": [
            {
                "code": "REQ_6_1",
                "title": "Laboratories, Equipment & Technical Manpower (6.1)",
                "description": "Adequacy & utilization for curriculum (20), adequate technical staff (5), and qualified technical staff (5).",
                "weightage": 30.0,
                "is_mandatory": True,
                "evaluation_rule_key": "criterion6.labs_and_staff_t2",
                "display_order": 1,
            },
            {
                "code": "REQ_6_2",
                "title": "Additional Facilities for Enhanced Learning (6.2)",
                "description": "Availability & relevance of additional facilities (10), utilization & effectiveness (10), and PO/PSO linkage (5).",
                "weightage": 25.0,
                "is_mandatory": True,
                "evaluation_rule_key": "criterion6.additional_facilities_t2",
                "display_order": 2,
            },
            {
                "code": "REQ_6_3",
                "title": "Laboratory Maintenance and Campus Ambience (6.3)",
                "description": "Preventive/corrective maintenance schedules, repair work orders, calibration logs, and physical ambience.",
                "weightage": 10.0,
                "is_mandatory": True,
                "evaluation_rule_key": "criterion6.maintenance_ambience_t2",
                "display_order": 3,
            },
            {
                "code": "REQ_6_4",
                "title": "Project Laboratory Facilities & Utilization (6.4)",
                "description": "Project laboratory infrastructure, student team access, prototype fabrication, and project testing resources.",
                "weightage": 5.0,
                "is_mandatory": True,
                "evaluation_rule_key": "criterion6.project_lab_t2",
                "display_order": 4,
            },
            {
                "code": "REQ_6_5",
                "title": "Safety Measures in Laboratories (6.5)",
                "description": "Fire extinguishers, first aid, emergency signage, hazard SOPs, electrical safety, and inspection checklists.",
                "weightage": 10.0,
                "is_mandatory": True,
                "evaluation_rule_key": "criterion6.safety_measures_t2",
                "display_order": 5,
            },
        ],
    },
]


def seed_phase4(db: Session) -> None:
    """
    Idempotently seed NBA Criteria and Requirements for Tier II 2025.

    - Existing records (matched by code) are updated with current metadata.
    - New criteria/requirements are inserted.
    - Legacy or obsolete requirements not in Tier II 2025 are deactivated (is_active = False)
      to avoid corrupting total marks and readiness denominators.
    """
    active_req_codes = set()

    for item in CRITERIA_SEED:
        criterion_data = dict(item)
        req_data = criterion_data.pop("requirements", [])

        existing_criterion = (
            db.query(NBACriterion)
            .filter(NBACriterion.code == criterion_data["code"])
            .first()
        )
        if existing_criterion is None:
            criterion = NBACriterion(**criterion_data)
            db.add(criterion)
            db.flush()
        else:
            criterion = existing_criterion
            criterion.name = criterion_data["name"]
            criterion.description = criterion_data["description"]
            criterion.max_marks = criterion_data["max_marks"]
            criterion.guideline_version = criterion_data.get("guideline_version", "NBA-UG-TIER-II-2025")
            criterion.display_order = criterion_data["display_order"]
            criterion.is_active = True

        for req in req_data:
            active_req_codes.add(req["code"])
            existing_req = (
                db.query(NBARequirement)
                .filter(NBARequirement.code == req["code"])
                .first()
            )
            if existing_req is None:
                requirement = NBARequirement(criterion_id=criterion.id, **req)
                db.add(requirement)
            else:
                existing_req.criterion_id = criterion.id
                existing_req.title = req["title"]
                existing_req.description = req["description"]
                existing_req.weightage = req["weightage"]
                existing_req.evaluation_rule_key = req["evaluation_rule_key"]
                existing_req.display_order = req["display_order"]
                existing_req.is_mandatory = req.get("is_mandatory", True)
                existing_req.is_active = True

    # Deactivate obsolete legacy requirements so they do not skew calculations
    obsolete_reqs = (
        db.query(NBARequirement)
        .filter(NBARequirement.code.notin_(active_req_codes))
        .all()
    )
    for ob in obsolete_reqs:
        ob.is_active = False

    db.commit()


if __name__ == "__main__":
    db = SessionLocal()
    try:
        seed_phase4(db)
        print("Tier II 2025 Criteria & Requirements seed completed successfully.")
    finally:
        db.close()
