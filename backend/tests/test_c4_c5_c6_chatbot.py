"""
Unit tests for NBA Criteria 4, 5, 6 Auto-Context, Deterministic Evaluation,
and RAG AI Chatbot Endpoint.
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.phase4 import NBACriterion, NBARequirement, RequirementStatus
from app.models.academic import AcademicYear
from app.models.user import User


class TestCriterionAutoContext:
    def test_auto_context_requires_auth(self, db_client: TestClient):
        res = db_client.get("/api/v1/nba/criteria/CRITERION_4/auto-context")
        assert res.status_code == 401

    def test_auto_context_c4_returns_valid_shape(
        self, db_client: TestClient, active_faculty_user: User, faculty_headers: dict
    ):
        res = db_client.get(
            "/api/v1/nba/criteria/CRITERION_4/auto-context?department=AIML",
            headers=faculty_headers,
        )
        assert res.status_code == 200
        data = res.json()
        assert data["criterion_code"] == "CRITERION_4"
        assert "context" in data
        ctx = data["context"]
        assert "years" in ctx
        assert "batches" in ctx
        assert "placement_years" in ctx

    def test_auto_context_c5_returns_sfr_and_fqi(
        self, db_client: TestClient, active_faculty_user: User, faculty_headers: dict
    ):
        res = db_client.get(
            "/api/v1/nba/criteria/CRITERION_5/auto-context?department=AIML",
            headers=faculty_headers,
        )
        assert res.status_code == 200
        ctx = res.json()["context"]
        assert "years" in ctx
        assert "X" in ctx
        assert "Y" in ctx
        assert "AF1" in ctx
        assert "AF2" in ctx
        assert "AF3" in ctx

    def test_auto_context_c6_returns_publications_and_grants(
        self, db_client: TestClient, active_faculty_user: User, faculty_headers: dict
    ):
        res = db_client.get(
            "/api/v1/nba/criteria/CRITERION_6/auto-context?department=AIML",
            headers=faculty_headers,
        )
        assert res.status_code == 200
        ctx = res.json()["context"]
        assert "publication_count" in ctx
        assert "patents_granted" in ctx
        assert "total_grant_lakhs" in ctx


class TestDeterministicEvaluationC4C5C6:
    def test_hod_can_evaluate_c4_enrolment(
        self,
        db_client: TestClient,
        hod_headers: dict,
        db_session: Session,
    ):
        req = (
            db_session.query(NBARequirement)
            .filter(NBARequirement.code == "REQ_4_1")
            .first()
        )
        year = db_session.query(AcademicYear).first()
        assert req is not None
        assert year is not None

        payload = {
            "academic_year_id": str(year.id),
            "department": "AIML",
            "context": {
                "years": [
                    {"N1": 56, "N4": 4, "N": 60},
                    {"N1": 55, "N4": 4, "N": 60},
                    {"N1": 54, "N4": 5, "N": 60},
                ]
            },
            "notes": "Testing C4.1 evaluation",
        }
        res = db_client.post(
            f"/api/v1/nba/requirements/{req.id}/evaluate",
            json=payload,
            headers=hod_headers,
        )
        assert res.status_code == 201
        data = res.json()
        assert data["status"] in [RequirementStatus.PASS.value, RequirementStatus.WARNING.value]
        assert data["score_attained"] > 0
        assert data["max_score"] == 20.0

    def test_hod_can_evaluate_c5_sfr(
        self,
        db_client: TestClient,
        hod_headers: dict,
        db_session: Session,
    ):
        req = (
            db_session.query(NBARequirement)
            .filter(NBARequirement.code == "REQ_5_1")
            .first()
        )
        year = db_session.query(AcademicYear).first()
        assert req is not None

        payload = {
            "academic_year_id": str(year.id),
            "department": "AIML",
            "context": {
                "years": [
                    {"S": 300, "TF": 20},
                    {"S": 300, "TF": 19},
                    {"S": 300, "TF": 18},
                ]
            },
            "notes": "Testing C5.1 evaluation",
        }
        res = db_client.post(
            f"/api/v1/nba/requirements/{req.id}/evaluate",
            json=payload,
            headers=hod_headers,
        )
        assert res.status_code == 201
        data = res.json()
        assert data["max_score"] == 30.0
        assert data["score_attained"] > 0


class TestChatbotAPI:
    def test_chatbot_query_requires_auth(self, db_client: TestClient):
        res = db_client.post(
            "/api/v1/chatbot/query",
            json={"message": "How is C4.1 calculated?"},
        )
        assert res.status_code == 401

    def test_chatbot_query_answers_c4_question_with_citations(
        self, db_client: TestClient, faculty_headers: dict
    ):
        res = db_client.post(
            "/api/v1/chatbot/query",
            json={
                "message": "How is Enrolment Ratio calculated in C4.1?",
                "criterion_context": "CRITERION_4",
            },
            headers=faculty_headers,
        )
        assert res.status_code == 200
        data = res.json()
        assert "answer" in data
        assert "ER = (N1 + N4) / N" in data["answer"] or "Enrolment Ratio" in data["answer"]
        assert len(data["sources"]) > 0
        assert "NBA Tier-I Manual" in data["sources"][0]["title"]
