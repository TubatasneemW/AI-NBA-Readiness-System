"""
AI-NBA Readiness System — Backend
app/models/criteria_data.py

Unified SQLAlchemy 2.0 models for Criteria 4, 5, and 6 operational data
aligned with the January 2025 NBA UG Engineering Tier-II research specifications
in docs/research/.

Reuses existing AcademicYear, Student, FacultyProfile, and Document models.
"""

from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.session import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


# ===========================================================================
# CRITERION 4 — STUDENTS' PERFORMANCE (150 Marks)
# ===========================================================================

class C4AnnualCohortMetric(Base):
    """
    Stores year-wise / batch-wise structured inputs for:
      - 4.1 Enrolment Ratio (N1, N4, N)
      - 4.2.1 / 4.2.2 Success Rate (cohort_size, graduates_no_backlog, graduates_stipulated)
      - 4.3 Third Year API (appeared, successful, mean_gpa_or_pct)
      - 4.4 Second Year API (appeared, successful, mean_gpa_or_pct)
      - 4.5 Placement/Higher Studies/Entrepreneurship aggregate (N, x, y, z)
    """
    __tablename__ = "c4_annual_cohort_metrics"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    academic_year_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("academic_years.id", ondelete="SET NULL"), nullable=True
    )
    department: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    metric_type: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    year_label: Mapped[str] = mapped_column(String(50), nullable=False)  # e.g., CAY (2025-26), CAY-1, CAY-2

    # 4.1 Enrolment fields
    sanctioned_intake: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)  # N
    admitted_regular: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)   # N1
    admitted_lateral: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)   # N4 / N2

    # 4.2 Success rate fields
    cohort_size: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    graduates_no_backlog: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    graduates_stipulated: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    # 4.3 & 4.4 Academic performance (API) fields
    appeared_count: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    successful_count: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    mean_gpa_or_pct: Mapped[Optional[float]] = mapped_column(Float, nullable=True)  # 10-point scale

    # 4.5 Placement / Higher Studies / Entrepreneurship aggregate fields
    final_year_total: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    placed_count: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    higher_studies_count: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    entrepreneur_count: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    evidence_document_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("documents.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False)


class C4StudentOutcome(Base):
    """
    4.5 Individual student outcome records: Placement, Higher Studies, Entrepreneurship.
    Supports overlap/duplicate flagging across categories.
    """
    __tablename__ = "c4_student_outcomes"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    academic_year_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("academic_years.id", ondelete="SET NULL"), nullable=True
    )
    department: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    outcome_type: Mapped[str] = mapped_column(String(30), nullable=False, index=True)  # PLACEMENT | HIGHER_STUDY | ENTREPRENEURSHIP
    student_usn: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    student_name: Mapped[str] = mapped_column(String(150), nullable=False)
    organization_or_institution: Mapped[str] = mapped_column(String(200), nullable=False)
    role_or_program: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    qualifying_exam_or_package: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    outcome_date: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    overlap_flagged: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    evidence_document_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("documents.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class C4ProfessionalActivity(Base):
    """
    4.6 Professional Activities:
      - 4.6.1 Societies / Chapters & Organizing Engineering Events (5 marks)
      - 4.6.2 Technical Magazines / Newsletters (5 marks)
      - 4.6.3 Inter-institution Participation & Awards (10 marks)
    """
    __tablename__ = "c4_professional_activities"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    academic_year_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("academic_years.id", ondelete="SET NULL"), nullable=True
    )
    department: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    subcriterion: Mapped[str] = mapped_column(String(20), nullable=False, index=True)  # 4.6.1 | 4.6.2 | 4.6.3
    activity_type: Mapped[str] = mapped_column(String(60), nullable=False)  # SOCIETY | EVENT | PUBLICATION | EXTERNAL_EVENT
    title: Mapped[str] = mapped_column(String(250), nullable=False)
    organizing_body: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    scope: Mapped[Optional[str]] = mapped_column(String(40), nullable=True)  # INSTITUTIONAL | WITHIN_STATE | OUTSIDE_STATE | NATIONAL | INTERNATIONAL
    event_date: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    participants_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    awards_details: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    evidence_document_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("documents.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


# ===========================================================================
# CRITERION 5 — FACULTY INFORMATION AND CONTRIBUTIONS (200 Marks)
# ===========================================================================

class C5AnnualFacultyMetric(Base):
    """
    Year-wise structured inputs for C5 quantitative formulas:
      - 5.1 SFR (S, TF)
      - 5.2 Cadre Proportion (AF1, AF2, AF3, RF1, RF2, RF3)
      - 5.3 Qualification (X, Y, F)
      - 5.4 Retention (base_cohort_count, retained_count)
      - 5.6 FDP/STTP (sum_points, RF)
    """
    __tablename__ = "c5_annual_faculty_metrics"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    academic_year_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("academic_years.id", ondelete="SET NULL"), nullable=True
    )
    department: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    year_label: Mapped[str] = mapped_column(String(50), nullable=False)

    enrolled_students_s: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    eligible_faculty_tf: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    required_faculty_rf: Mapped[Optional[float]] = mapped_column(Float, nullable=True)

    af1_professors: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    af2_associate_profs: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    af3_assistant_profs: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    rf1_required: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    rf2_required: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    rf3_required: Mapped[Optional[float]] = mapped_column(Float, nullable=True)

    phd_count_x: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    mtech_count_y: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    retention_base_count: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    retention_retained_count: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    fdp_sum_points: Mapped[Optional[float]] = mapped_column(Float, nullable=True)

    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class C5TeachingInnovation(Base):
    """5.5 Innovations by Faculty in Teaching and Learning (20 marks)."""
    __tablename__ = "c5_teaching_innovations"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    academic_year_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("academic_years.id", ondelete="SET NULL"), nullable=True
    )
    department: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    faculty_name: Mapped[str] = mapped_column(String(150), nullable=False)
    title: Mapped[str] = mapped_column(String(250), nullable=False)
    innovation_type: Mapped[str] = mapped_column(String(80), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    website_url: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)
    available_for_peer_review: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    reproducible: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    impact_summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    evidence_document_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("documents.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class C5DevelopmentActivity(Base):
    """5.7.1 (PhD guidance) and 5.7.3 (Development Activities: product dev, research labs, working models)."""
    __tablename__ = "c5_development_activities"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    academic_year_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("academic_years.id", ondelete="SET NULL"), nullable=True
    )
    department: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    activity_type: Mapped[str] = mapped_column(String(50), nullable=False)  # PHD_GUIDANCE | PRODUCT_DEV | RESEARCH_LAB | INSTRUCTIONAL_MATERIAL | WORKING_MODEL
    faculty_name: Mapped[str] = mapped_column(String(150), nullable=False)
    title: Mapped[str] = mapped_column(String(250), nullable=False)
    scholar_or_beneficiary: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    status: Mapped[str] = mapped_column(String(50), default="ACTIVE", nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    evidence_document_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("documents.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class C5AppraisalRecord(Base):
    """5.8 Faculty Performance Appraisal and Development System (FPADS) (30 marks)."""
    __tablename__ = "c5_appraisal_records"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    academic_year_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("academic_years.id", ondelete="SET NULL"), nullable=True
    )
    department: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    cycle_name: Mapped[str] = mapped_column(String(100), nullable=False)
    framework_defined: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    participating_faculty_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_eligible_faculty: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    development_actions_opened: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    development_actions_completed: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    effectiveness_summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    evidence_document_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("documents.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class C5VisitingFacultyInteraction(Base):
    """5.9 Visiting / Adjunct / Emeritus Faculty (10 marks)."""
    __tablename__ = "c5_visiting_faculty_interactions"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    academic_year_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("academic_years.id", ondelete="SET NULL"), nullable=True
    )
    department: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    expert_name: Mapped[str] = mapped_column(String(150), nullable=False)
    organization: Mapped[str] = mapped_column(String(200), nullable=False)
    designation: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    role_type: Mapped[str] = mapped_column(String(30), default="VISITING", nullable=False)  # VISITING | ADJUNCT | EMERITUS
    course_or_event: Mapped[str] = mapped_column(String(200), nullable=False)
    interaction_date: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    duration_hours: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    evidence_document_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("documents.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


# ===========================================================================
# CRITERION 6 — FACILITIES AND TECHNICAL SUPPORT (80 Marks)
# ===========================================================================

class C6Laboratory(Base):
    """6.1 Adequate, well-equipped laboratories (30 marks)."""
    __tablename__ = "c6_laboratories"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    academic_year_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("academic_years.id", ondelete="SET NULL"), nullable=True
    )
    department: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    lab_code: Mapped[str] = mapped_column(String(50), nullable=False)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    location: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    area_sqm: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    seating_capacity: Mapped[int] = mapped_column(Integer, default=30, nullable=False)
    batch_size: Mapped[int] = mapped_column(Integer, default=30, nullable=False)
    weekly_utilization_hours: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    courses_supported: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    coordinator_name: Mapped[Optional[str]] = mapped_column(String(150), nullable=True)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    evidence_document_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("documents.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class C6EquipmentAsset(Base):
    """6.1 Equipment inventory linked to laboratories."""
    __tablename__ = "c6_equipment_assets"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    laboratory_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("c6_laboratories.id", ondelete="CASCADE"), nullable=False, index=True
    )
    department: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    asset_code: Mapped[str] = mapped_column(String(60), nullable=False)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    operating_condition: Mapped[str] = mapped_column(String(40), default="OPERATIONAL", nullable=False)  # OPERATIONAL | NEEDS_MAINTENANCE | OUT_OF_ORDER
    software_or_tools: Mapped[Optional[str]] = mapped_column(String(250), nullable=True)
    acquisition_year: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    evidence_document_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("documents.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class C6TechnicalStaff(Base):
    """6.1.B & 6.1.C Adequate & Qualified Technical Supporting Staff."""
    __tablename__ = "c6_technical_staff"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    laboratory_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("c6_laboratories.id", ondelete="SET NULL"), nullable=True
    )
    department: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    staff_name: Mapped[str] = mapped_column(String(150), nullable=False)
    designation: Mapped[str] = mapped_column(String(120), nullable=False)
    employment_type: Mapped[str] = mapped_column(String(50), default="REGULAR", nullable=False)
    qualification: Mapped[str] = mapped_column(String(150), nullable=False)
    specialization: Mapped[Optional[str]] = mapped_column(String(150), nullable=True)
    experience_years: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    evidence_document_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("documents.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class C6AdditionalFacility(Base):
    """6.2 Additional facilities created for improving laboratory learning experience (25 marks)."""
    __tablename__ = "c6_additional_facilities"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    academic_year_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("academic_years.id", ondelete="SET NULL"), nullable=True
    )
    department: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    facility_type: Mapped[str] = mapped_column(String(100), nullable=False)
    location: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    reason_created: Mapped[str] = mapped_column(Text, nullable=False)
    learning_objectives: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    usage_sessions: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    student_beneficiaries_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    effectiveness_summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    po_pso_links: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    po_pso_rationale: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    evidence_document_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("documents.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class C6MaintenanceRecord(Base):
    """6.3 Laboratories: Maintenance and overall ambience (10 marks)."""
    __tablename__ = "c6_maintenance_records"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    laboratory_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("c6_laboratories.id", ondelete="SET NULL"), nullable=True
    )
    academic_year_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("academic_years.id", ondelete="SET NULL"), nullable=True
    )
    department: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    record_type: Mapped[str] = mapped_column(String(40), nullable=False)  # PREVENTIVE_PLAN | WORK_ORDER | AMBIENCE_INSPECTION
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    status: Mapped[str] = mapped_column(String(30), default="SCHEDULED", nullable=False)  # SCHEDULED | IN_PROGRESS | COMPLETED | OVERDUE
    scheduled_date: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    completed_date: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    ambience_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    evidence_document_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("documents.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class C6ProjectLabRecord(Base):
    """6.4 Project laboratory — facilities and utilization (5 marks)."""
    __tablename__ = "c6_project_lab_records"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    academic_year_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("academic_years.id", ondelete="SET NULL"), nullable=True
    )
    department: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    lab_name: Mapped[str] = mapped_column(String(200), nullable=False)
    space_and_tools: Mapped[str] = mapped_column(Text, nullable=False)
    capacity: Mapped[int] = mapped_column(Integer, default=20, nullable=False)
    project_title: Mapped[str] = mapped_column(String(250), nullable=False)
    faculty_guide: Mapped[Optional[str]] = mapped_column(String(150), nullable=True)
    student_team: Mapped[Optional[str]] = mapped_column(String(250), nullable=True)
    usage_sessions: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    evidence_document_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("documents.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class C6SafetyRecord(Base):
    """6.5 Safety measures in laboratories (10 marks)."""
    __tablename__ = "c6_safety_records"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    laboratory_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("c6_laboratories.id", ondelete="SET NULL"), nullable=True
    )
    academic_year_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("academic_years.id", ondelete="SET NULL"), nullable=True
    )
    department: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    record_type: Mapped[str] = mapped_column(String(40), nullable=False)  # CHECKLIST | SAFETY_EQUIPMENT | ORIENTATION | INCIDENT
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    inspection_date: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    next_due_date: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    status: Mapped[str] = mapped_column(String(30), default="COMPLIANT", nullable=False)  # COMPLIANT | OVERDUE | OPEN_INCIDENT | CLOSED
    findings_or_action: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    evidence_document_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("documents.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)
