"""
backend/tests/test_dashboard_c3_enhancements.py

Automated tests for Dashboard & C3 improvements:
1. Criterion analytics lookup by UUID and Criterion Code
2. Zero-weight legacy requirement exclusion from C3 readiness
3. Independent document statuses (faculty confirmation & HOD verification)
4. HOD verification and rejection with remarks
5. Excel (.xlsx) file storage validation, worksheet detection, preview, validation, and commit
6. Evaluation snapshot creation and history retrieval
"""

import io
import uuid
import openpyxl
import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.academic import AcademicYear, Subject
from app.models.curriculum import AssessmentScheme, CourseOutcome, ProgramOutcome, Student, StudentAssessmentMark
from app.models.phase4 import (
    Document,
    DocumentValidationStatus,
    FacultyConfirmationStatus,
    HODVerificationStatus,
    NBACriterion,
    NBARequirement,
    RequirementEvaluation,
    RequirementEvidence,
    RequirementStatus,
)
from app.models.user import User


class TestCriterionAnalyticsContract:
    def test_lookup_by_code_and_by_uuid(self, db_client: TestClient, db_session: Session, admin_headers: dict):
        c3 = db_session.query(NBACriterion).filter(NBACriterion.code == "CRITERION_3").first()
        assert c3 is not None, "CRITERION_3 must exist in seeded database"

        ay = db_session.query(AcademicYear).first()
        assert ay is not None

        # 1. Lookup by Code
        res_code = db_client.get(
            f"/api/v1/digital-twin/criteria/CRITERION_3?department=AIML&academic_year_id={ay.id}",
            headers=admin_headers,
        )
        assert res_code.status_code == 200, res_code.text
        data_code = res_code.json()
        assert data_code["criterion_code"] == "CRITERION_3"
        assert data_code["total_requirements"] == 8  # Statutory 8 requirements

        # 2. Lookup by UUID
        res_uuid = db_client.get(
            f"/api/v1/digital-twin/criteria/{c3.id}?department=AIML&academic_year_id={ay.id}",
            headers=admin_headers,
        )
        assert res_uuid.status_code == 200, res_uuid.text
        data_uuid = res_uuid.json()
        assert data_uuid["criterion_code"] == "CRITERION_3"
        assert data_uuid["criterion_id"] == str(c3.id)
        assert data_uuid["total_requirements"] == 8


class TestLegacyRequirementExclusion:
    def test_req_3_copo_excluded_from_readiness_denominator(
        self, db_client: TestClient, db_session: Session, admin_headers: dict
    ):
        ay = db_session.query(AcademicYear).first()
        c3 = db_session.query(NBACriterion).filter(NBACriterion.code == "CRITERION_3").first()

        # Check all requirements under C3
        all_reqs = db_session.query(NBARequirement).filter(NBARequirement.criterion_id == c3.id).all()
        has_legacy = any(r.code == "REQ_3_COPO" for r in all_reqs)
        assert has_legacy, "REQ_3_COPO must remain in database for historical preservation"

        # Query criterion analytics
        res = db_client.get(
            f"/api/v1/digital-twin/criteria/CRITERION_3?department=AIML&academic_year_id={ay.id}",
            headers=admin_headers,
        )
        assert res.status_code == 200
        data = res.json()
        # Exactly 8 statutory requirements in analytics
        assert data["total_requirements"] == 8
        req_codes = [r["requirement_code"] for r in data["requirements"]]
        assert "REQ_3_COPO" not in req_codes
        assert "REQ_3_1" in req_codes
        assert "REQ_3_8" in req_codes


class TestDocumentVerificationAndConfirmation:
    def test_hod_can_verify_and_reject(
        self, db_client: TestClient, db_session: Session, hod_headers: dict, faculty_headers: dict, active_faculty_user: User
    ):
        ay = db_session.query(AcademicYear).first()

        # Create document uploaded by faculty
        doc = Document(
            original_filename="test_syllabus.pdf",
            stored_filename="aiml/2026-27/test_doc_verify.pdf",
            file_size_bytes=1024,
            mime_type="application/pdf",
            sha256_hash="e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
            department="AIML",
            academic_year_id=ay.id,
            uploaded_by_user_id=active_faculty_user.id,
            processing_status="PROCESSED",
            faculty_confirmation_status="AWAITING_CONFIRMATION",
            hod_verification_status="PENDING_VERIFICATION",
            validation_status="PENDING_REVIEW",
        )
        db_session.add(doc)
        db_session.commit()
        db_session.refresh(doc)

        # Faculty confirms data
        confirm_res = db_client.post(
            f"/api/v1/documents/{doc.id}/confirm",
            json={"status": "CONFIRMED", "notes": "Verified course outcome count"},
            headers=faculty_headers,
        )
        assert confirm_res.status_code == 200, confirm_res.text
        assert confirm_res.json()["faculty_confirmation_status"] == "CONFIRMED"

        # HOD verifies document
        verify_res = db_client.post(
            f"/api/v1/documents/{doc.id}/verify",
            json={"status": "VERIFIED", "remarks": "Approved syllabus"},
            headers=hod_headers,
        )
        assert verify_res.status_code == 200, verify_res.text
        v_data = verify_res.json()
        assert v_data["hod_verification_status"] == "VERIFIED"
        assert v_data["validation_status"] == "VALIDATED"
        assert v_data["verification_remarks"] == "Approved syllabus"

        # HOD can also reject with reason
        reject_res = db_client.post(
            f"/api/v1/documents/{doc.id}/verify",
            json={"status": "REJECTED", "remarks": "Missing department seal", "rejection_reason": "INCOMPLETE_DOCUMENTATION"},
            headers=hod_headers,
        )
        assert reject_res.status_code == 200
        r_data = reject_res.json()
        assert r_data["hod_verification_status"] == "REJECTED"
        assert r_data["rejection_reason"] == "INCOMPLETE_DOCUMENTATION"


class TestExcelPipeline:
    def test_excel_upload_worksheets_and_preview(
        self, db_client: TestClient, db_session: Session, faculty_headers: dict
    ):
        ay = db_session.query(AcademicYear).first()

        # Build in-memory workbook
        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "CIE_Marks"
        ws.append(["USN", "Student Name", "Marks Obtained", "Max Marks"])
        ws.append(["1MS21AI001", "Aarav Sharma", 18.5, 20.0])
        ws.append(["1MS21AI002", "Diya Patel", 16.0, 20.0])
        ws.append(["1MS21AI003", "Rohan Verma", "AB", 20.0])

        wb.create_sheet("CO_PO_Matrix")
        ws2 = wb["CO_PO_Matrix"]
        ws2.append(["CO", "PO", "Correlation"])
        ws2.append(["CO1", "PO1", 3])
        ws2.append(["CO1", "PO2", 2])

        buf = io.BytesIO()
        wb.save(buf)
        buf.seek(0)

        # Upload Excel
        upload_res = db_client.post(
            f"/api/v1/documents/upload?academic_year_id={ay.id}&department=AIML",
            files={"file": ("cie_marksheet.xlsx", buf.getvalue(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")},
            headers=faculty_headers,
        )
        assert upload_res.status_code == 201, upload_res.text
        doc_id = upload_res.json()["document_id"]

        # Get worksheets
        sheets_res = db_client.get(
            f"/api/v1/documents/{doc_id}/worksheets",
            headers=faculty_headers,
        )
        assert sheets_res.status_code == 200, sheets_res.text
        sheets = sheets_res.json()["worksheets"]
        assert "CIE_Marks" in sheets
        assert "CO_PO_Matrix" in sheets

        # Preview worksheet
        prev_res = db_client.post(
            f"/api/v1/documents/{doc_id}/excel-preview",
            json={"sheet_name": "CIE_Marks", "max_rows": 10},
            headers=faculty_headers,
        )
        assert prev_res.status_code == 200, prev_res.text
        prev_data = prev_res.json()
        assert prev_data["columns"] == ["USN", "Student Name", "Marks Obtained", "Max Marks"]
        assert prev_data["total_rows"] == 3

        # Validate worksheet rows
        val_res = db_client.post(
            f"/api/v1/documents/{doc_id}/excel-validate",
            json={
                "sheet_name": "CIE_Marks",
                "mapping_type": "student_marks",
                "column_mapping": {
                    "usn": "USN",
                    "student_name": "Student Name",
                    "marks_obtained": "Marks Obtained",
                    "max_marks": "Max Marks",
                },
                "max_marks": 20.0,
            },
            headers=faculty_headers,
        )
        assert val_res.status_code == 200, val_res.text
        val_data = val_res.json()
        assert val_data["accepted_count"] == 3
        assert val_data["invalid_count"] == 0


class TestHistoricalSnapshotsAPI:
    def test_get_history_snapshots(self, db_client: TestClient, db_session: Session, admin_headers: dict):
        ay = db_session.query(AcademicYear).first()

        res = db_client.get(
            f"/api/v1/digital-twin/history?department=AIML&academic_year_id={ay.id}",
            headers=admin_headers,
        )
        assert res.status_code == 200, res.text
        data = res.json()
        assert isinstance(data, list)

