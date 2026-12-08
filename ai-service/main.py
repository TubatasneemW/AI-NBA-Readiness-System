# main.py

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from typing import Any, Dict, List, Optional

from app.agents.assessment_agent import analyze_assessment
from app.agents.student_agent import (
    analyze_student_performance,
    analyze_criterion4_student_performance
)
from app.agents.coordinator_agent import coordinate_criterion3
from app.agents.faculty_agent import (
    analyze_faculty_information,
    analyze_faculty_contributions,
    analyze_facilities_and_technical_support
)
from app.agents.compliance_agent import analyze_compliance_gaps
from app.agents.inspection_agent import run_virtual_inspection_audit
from app.agents.report_agent import generate_inspection_report
from app.agents.document_agent import answer_document_query, extract_structured_entities_from_document
from app.services.workflow_trace import global_workflow_tracer
from app.services.c3_workflow_orchestrator import execute_c3_readiness_workflow


# ============================================================
# 1. CREATE FASTAPI APPLICATION
# ============================================================

app = FastAPI(
    title="AI Service for NBA Accreditation Readiness",
    description="AI service for NBA Criteria 3, 4, 5, and 6 analysis",
    version="2.0.0"
)


# ============================================================
# 2. REQUEST MODELS
# ============================================================

class CriterionRequest(BaseModel):
    """
    Generic request model for criterion analysis.

    The data field carries verified, backend-aggregated structured data.
    It is forwarded to the relevant agent functions.
    """
    data: Dict[str, Any] = Field(default_factory=dict)


class DocumentQueryRequest(BaseModel):
    """Request model for RAG-grounded document queries."""
    query: str
    passages: List[Dict[str, Any]] = Field(default_factory=list)
    criterion_filter: Optional[str] = None
    top_k: int = 4


class EntityExtractionRequest(BaseModel):
    """Request model for structured entity extraction."""
    document_text: str
    target_criterion: str = "Criterion 3"


# ============================================================
# 3. HEALTH CHECK
# ============================================================

@app.get("/")
def home():
    """Simple health-check endpoint."""
    return {
        "message": "AI Service for NBA Accreditation Readiness is running",
        "status": "ok",
        "version": "2.0.0"
    }


# ============================================================
# 4. CRITERION 3 ANALYSIS ENDPOINT
# ============================================================

def _unwrap_payload(raw_data: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    """Flatten backend agent_client structured_data into top-level keys."""
    data = dict(raw_data or {})
    if isinstance(data.get("structured_data"), dict):
        merged = dict(data["structured_data"])
        for k, v in data.items():
            if k != "structured_data" and k not in merged:
                merged[k] = v
        return merged
    return data


@app.post("/criterion3/analyze")
def analyze_criterion3(request: CriterionRequest):
    """
    Run the Criterion 3 AI analysis with structured execution tracing.

    Flow:
        Verified Criterion 3 Data (from request.data)
                    ↓
            Assessment Agent
                    ↓
             Student Agent
                    ↓
           Coordinator Agent
                    ↓
            Final Analysis
    """
    data = _unwrap_payload(request.data)
    wf_id = data.get("request_id") or data.get("correlation_id")
    wf_id = global_workflow_tracer.start_workflow(
        workflow_id=wf_id,
        workflow_name="Criterion 3 Core Analysis (Assessment + Student + Coordinator)"
    )

    try:
        # STEP 1: RUN ASSESSMENT AGENT
        s1 = global_workflow_tracer.start_agent_step(
            workflow_id=wf_id,
            agent_name="Assessment Agent",
            input_data={"source": "request_data" if data else "fixture"},
            downstream_agent="Coordinator Agent"
        )
        try:
            assessment_result = analyze_assessment(data=data if data else None)
            global_workflow_tracer.complete_agent_step(s1, assessment_result)
        except Exception as e:
            global_workflow_tracer.fail_agent_step(s1, str(e))
            raise

        # STEP 2: RUN STUDENT AGENT
        s2 = global_workflow_tracer.start_agent_step(
            workflow_id=wf_id,
            agent_name="Student Agent",
            input_data={"source": "request_data" if data else "fixture"},
            downstream_agent="Coordinator Agent"
        )
        try:
            student_result = analyze_student_performance(data=data if data else None)
            global_workflow_tracer.complete_agent_step(s2, student_result)
        except Exception as e:
            global_workflow_tracer.fail_agent_step(s2, str(e))
            raise

        # STEP 3: RUN COORDINATOR AGENT
        s3 = global_workflow_tracer.start_agent_step(
            workflow_id=wf_id,
            agent_name="Coordinator Agent",
            input_data={"has_assessment": bool(assessment_result), "has_student": bool(student_result)},
            downstream_agent="Final Response"
        )
        try:
            final_result = coordinate_criterion3(
                assessment_analysis=assessment_result,
                student_analysis=student_result,
                data=data if data else None
            )
            global_workflow_tracer.complete_agent_step(s3, final_result)
        except Exception as e:
            global_workflow_tracer.fail_agent_step(s3, str(e))
            raise

        global_workflow_tracer.complete_workflow(wf_id, status="COMPLETED")

        return {
            "criterion": "Criterion 3",
            "workflow_id": wf_id,
            "analysis": final_result
        }

    except KeyError as error:
        global_workflow_tracer.complete_workflow(wf_id, status="FAILED")
        raise HTTPException(
            status_code=400,
            detail=f"Missing required Criterion 3 data field: {str(error)}"
        )
    except Exception as error:
        global_workflow_tracer.complete_workflow(wf_id, status="FAILED")
        raise HTTPException(
            status_code=500,
            detail=f"AI analysis failed: {str(error)}"
        )


@app.post("/criterion3/readiness-workflow")
def run_c3_full_readiness_workflow(request: CriterionRequest):
    """
    Execute the full 7-stage Criterion 3 multi-agent collaboration workflow:
    Assessment -> Student -> Coordinator -> Document -> Compliance -> Inspection -> Report
    with complete execution tracing.
    """
    try:
        data = request.data or {}
        passages = data.get("evidence_passages")
        req_id = data.get("request_id")
        result = execute_c3_readiness_workflow(
            department_data=data,
            document_passages=passages,
            workflow_id=req_id
        )
        return result
    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"C3 readiness workflow failed: {str(error)}"
        )


@app.get("/workflow/traces/{workflow_id}")
def get_workflow_trace_endpoint(workflow_id: str):
    """Retrieve execution trace for a workflow run."""
    trace = global_workflow_tracer.get_workflow_trace(workflow_id)
    if not trace:
        raise HTTPException(status_code=404, detail=f"Workflow trace '{workflow_id}' not found")
    return trace


@app.get("/workflow/traces")
def list_workflow_traces_endpoint(limit: int = 10):
    """List recent workflow traces."""
    return {"traces": global_workflow_tracer.list_recent_traces(limit=limit)}


# ============================================================
# 5. CRITERION 4 ANALYSIS ENDPOINT
# ============================================================

@app.post("/criterion4/analyze")
def analyze_criterion4(request: CriterionRequest):
    """
    Run Criterion 4 (Students' Performance) AI analysis.

    The backend computes all deterministic scores.
    This endpoint uses the student agent's criterion 4 analysis
    capabilities to explain results and identify evidence gaps.
    """
    try:
        data = _unwrap_payload(request.data)
        result = analyze_criterion4_student_performance(data=data if data else None)
        return {
            "criterion": "Criterion 4",
            "analysis": result
        }
    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Criterion 4 AI analysis failed: {str(error)}"
        )


# ============================================================
# 6. CRITERION 5 ANALYSIS ENDPOINT
# ============================================================

@app.post("/criterion5/analyze")
def analyze_criterion5(request: CriterionRequest):
    """
    Run Criterion 5 (Faculty Information & Contributions) AI analysis.

    The backend computes all deterministic scores (SFR, FQI, Cadre, Retention, Innovations, FDP, R&D).
    This endpoint explains findings and identifies evidence gaps.
    """
    try:
        data = _unwrap_payload(request.data)
        result = analyze_faculty_information(data=data if data else None)
        return {
            "criterion": "Criterion 5",
            "analysis": result
        }
    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Criterion 5 AI analysis failed: {str(error)}"
        )


# ============================================================
# 7. CRITERION 6 ANALYSIS ENDPOINT
# ============================================================

@app.post("/criterion6/analyze")
def analyze_criterion6(request: CriterionRequest):
    """
    Run Criterion 6 (Facilities and Technical Support) AI analysis.

    The backend computes all deterministic scores for labs, maintenance,
    project lab, and safety measures (80 marks).
    """
    try:
        data = _unwrap_payload(request.data)
        # Support both Facilities (Tier-II) and legacy contributions fallback
        if "publications" in data or "patents" in data:
            result = analyze_faculty_contributions(data=data)
        else:
            result = analyze_facilities_and_technical_support(data=data if data else None)
        return {
            "criterion": "Criterion 6",
            "analysis": result
        }
    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Criterion 6 AI analysis failed: {str(error)}"
        )


# ============================================================
# 8. COMPLIANCE ANALYSIS ENDPOINT
# ============================================================

@app.post("/compliance/analyze")
def analyze_compliance_endpoint(request: CriterionRequest):
    """
    Run overall compliance analysis across all criteria.
    """
    try:
        data = _unwrap_payload(request.data)
        result = analyze_compliance_gaps(department_data=data if data else None)
        return {
            "analysis_type": "compliance",
            "analysis": result
        }
    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Compliance analysis failed: {str(error)}"
        )


# ============================================================
# 9. INSPECTION READINESS ENDPOINT
# ============================================================

@app.post("/inspection/analyze")
def analyze_inspection_endpoint(request: CriterionRequest):
    """
    Run inspection readiness analysis.
    """
    try:
        data = _unwrap_payload(request.data)
        result = run_virtual_inspection_audit(department_data=data if data else None)
        return {
            "analysis_type": "inspection_readiness",
            "analysis": result
        }
    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Inspection readiness analysis failed: {str(error)}"
        )


# ============================================================
# 10. REPORT GENERATION ENDPOINT
# ============================================================

@app.post("/report/generate")
def generate_report_endpoint(request: CriterionRequest):
    """
    Generate an accreditation readiness report.
    """
    try:
        data = _unwrap_payload(request.data)
        result = generate_inspection_report(department_data=data if data else None)
        return {
            "analysis_type": "report",
            "report": result
        }
    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Report generation failed: {str(error)}"
        )


# ============================================================
# 11. DOCUMENT QUERY ENDPOINT
# ============================================================

@app.post("/document/query")
def document_query_endpoint(request: DocumentQueryRequest):
    """
    Answer a grounded question using passages retrieved from the backend RAG.

    The backend PostgreSQL/pgvector RAG retrieves the passages.
    This endpoint uses the Document Agent to reason over them.
    """
    try:
        result = answer_document_query(
            query=request.query,
            passages=request.passages,
            criterion_filter=request.criterion_filter,
            top_k=request.top_k
        )
        return result
    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Document query failed: {str(error)}"
        )


# ============================================================
# 12. ENTITY EXTRACTION ENDPOINT
# ============================================================

@app.post("/document/extract")
def entity_extraction_endpoint(request: EntityExtractionRequest):
    """
    Extract structured entities from document text.
    """
    try:
        result = extract_structured_entities_from_document(
            document_text=request.document_text,
            target_criterion=request.target_criterion
        )
        return {
            "target_criterion": request.target_criterion,
            "extracted_entities": result
        }
    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Entity extraction failed: {str(error)}"
        )
