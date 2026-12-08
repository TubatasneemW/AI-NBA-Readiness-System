"""
c3_workflow_orchestrator.py
End-to-End Orchestrator for Criterion 3 NBA Accreditation Readiness Assessment.

Workflow Execution Sequence:
1. Assessment Agent: Analyses assessment scheme, CO coverage, and grade distribution.
2. Student Agent: Analyses student performance, CIE statistics, and attendance patterns.
3. Coordinator Agent: Combines findings from Assessment Agent and Student Agent.
4. Document Agent: Evaluates grounding against NBA manual / SAR regulatory evidence.
5. Compliance Agent: Identifies gaps using verified metrics and Coordinator findings.
6. Inspection Agent: Conducts virtual inspection audit using Compliance and Coordinator outputs.
7. Report Agent: Synthesizes final Self-Assessment Report (SAR) using outputs from all stages.

Faculty Agent:
Explicitly excluded from Criterion 3 workflow (reserved for Criteria 5 and 6).

Data Integrity & Strict Auditing:
- Deterministic calculations remain the single source of truth.
- Failures at any stage are recorded and never silently masked.
- All agent steps are tracked with structured execution tracing.
"""

from __future__ import annotations

import logging
from typing import Any, Dict, List, Optional

from app.agents.assessment_agent import analyze_assessment
from app.agents.student_agent import analyze_student_performance
from app.agents.coordinator_agent import coordinate_criterion3
from app.agents.document_agent import answer_document_query
from app.agents.compliance_agent import analyze_compliance_gaps
from app.agents.inspection_agent import run_virtual_inspection_audit
from app.agents.report_agent import generate_inspection_report
from app.services.workflow_trace import global_workflow_tracer

logger = logging.getLogger("c3_workflow")


class WorkflowExecutionError(RuntimeError):
    """Raised when an agent stage fails and fail_fast is enabled."""
    def __init__(self, agent_name: str, message: str, stage_index: int):
        super().__init__(f"Agent [{agent_name}] failed at stage {stage_index}: {message}")
        self.agent_name = agent_name
        self.stage_index = stage_index


def execute_c3_readiness_workflow(
    department_data: Optional[Dict[str, Any]] = None,
    document_passages: Optional[List[Dict[str, Any]]] = None,
    workflow_id: Optional[str] = None,
    fail_fast: bool = False,
    mock_mode: bool = False
) -> Dict[str, Any]:
    """
    Execute the full 7-stage Criterion 3 multi-agent collaboration workflow.

    Args:
        department_data: Verified academic & departmental data.
        document_passages: Retrieved evidence / NBA manual passages for Document Agent.
        workflow_id: Optional unique identifier for tracing; auto-generated if omitted.
        fail_fast: If True, halts immediately on any agent exception.
        mock_mode: If True, uses synthetic deterministic mock responses for fast testing.

    Returns:
        Structured dictionary containing:
        - workflow_id
        - status ("COMPLETED", "PARTIALLY_COMPLETED", "FAILED")
        - traces (ordered execution trace records)
        - stage_outputs (outputs from each agent)
        - final_report (markdown output from Report Agent)
        - errors (any non-fatal error records)
    """
    tracer = global_workflow_tracer
    wf_id = tracer.start_workflow(
        workflow_id=workflow_id,
        workflow_name="Criterion 3 Full Multi-Agent Readiness Assessment"
    )

    data = department_data if department_data is not None else {}
    # Flatten structured_data if nested from backend agent_client payload
    if "structured_data" in data and isinstance(data["structured_data"], dict):
        merged = dict(data["structured_data"])
        merged.update({k: v for k, v in data.items() if k != "structured_data"})
        data = merged

    stage_outputs: Dict[str, Any] = {}
    errors: Dict[str, str] = {}

    # -----------------------------------------------------------------------
    # STAGE 1: ASSESSMENT AGENT
    # -----------------------------------------------------------------------
    step1_id = tracer.start_agent_step(
        workflow_id=wf_id,
        agent_name="Assessment Agent",
        input_data={"data_provided": bool(data), "source": "request_data" if data else "fixture"},
        downstream_agent="Coordinator Agent"
    )
    try:
        mock_resp = "Mock Assessment: CO coverage verified for CIE-I, CIE-II, SEE." if mock_mode else None
        assessment_output = analyze_assessment(data=data if data else None, mock_response=mock_resp)
        if not assessment_output or not assessment_output.strip():
            raise ValueError("Assessment Agent produced empty output")
        stage_outputs["assessment_agent"] = assessment_output
        tracer.complete_agent_step(step1_id, assessment_output)
    except Exception as exc:
        tracer.fail_agent_step(step1_id, str(exc))
        errors["assessment_agent"] = str(exc)
        if fail_fast:
            tracer.complete_workflow(wf_id, status="FAILED")
            raise WorkflowExecutionError("Assessment Agent", str(exc), 1)

    # -----------------------------------------------------------------------
    # STAGE 2: STUDENT AGENT
    # -----------------------------------------------------------------------
    step2_id = tracer.start_agent_step(
        workflow_id=wf_id,
        agent_name="Student Agent",
        input_data={"data_provided": bool(data), "records_analyzed": len(data.get("student_records", [])) if isinstance(data, dict) else 0},
        downstream_agent="Coordinator Agent"
    )
    try:
        mock_resp = "Mock Student: Mean CIE internal total: 37.73/50, Pass rate: 81.67%." if mock_mode else None
        student_output = analyze_student_performance(data=data if data else None, mock_response=mock_resp)
        if not student_output or not student_output.strip():
            raise ValueError("Student Agent produced empty output")
        stage_outputs["student_agent"] = student_output
        tracer.complete_agent_step(step2_id, student_output)
    except Exception as exc:
        tracer.fail_agent_step(step2_id, str(exc))
        errors["student_agent"] = str(exc)
        if fail_fast:
            tracer.complete_workflow(wf_id, status="FAILED")
            raise WorkflowExecutionError("Student Agent", str(exc), 2)

    # -----------------------------------------------------------------------
    # STAGE 3: COORDINATOR AGENT (Receives findings from Assessment + Student)
    # -----------------------------------------------------------------------
    step3_id = tracer.start_agent_step(
        workflow_id=wf_id,
        agent_name="Coordinator Agent",
        input_data={
            "has_assessment_findings": "assessment_agent" in stage_outputs,
            "has_student_findings": "student_agent" in stage_outputs
        },
        downstream_agent="Document Agent / Compliance Agent"
    )
    try:
        asmt_input = stage_outputs.get("assessment_agent")
        stud_input = stage_outputs.get("student_agent")

        # Coordinator checks upstream integrity
        if not asmt_input and not stud_input:
            raise ValueError("Coordinator Agent cannot execute: both upstream Assessment and Student outputs are missing")

        mock_resp = "Mock Coordinator: Synthesized C3 assessment scheme and student metrics successfully." if mock_mode else None
        coordinator_output = coordinate_criterion3(
            assessment_analysis=asmt_input or "(Assessment findings unavailable)",
            student_analysis=stud_input or "(Student performance findings unavailable)",
            data=data if data else None,
            mock_response=mock_resp
        )
        if not coordinator_output or not coordinator_output.strip():
            raise ValueError("Coordinator Agent produced empty output")
        stage_outputs["coordinator_agent"] = coordinator_output
        tracer.complete_agent_step(step3_id, coordinator_output)
    except Exception as exc:
        tracer.fail_agent_step(step3_id, str(exc))
        errors["coordinator_agent"] = str(exc)
        if fail_fast:
            tracer.complete_workflow(wf_id, status="FAILED")
            raise WorkflowExecutionError("Coordinator Agent", str(exc), 3)

    # -----------------------------------------------------------------------
    # STAGE 4: DOCUMENT AGENT (NBA Manual & Regulatory Grounding)
    # -----------------------------------------------------------------------
    passages = document_passages or [
        {
            "document_name": "NBA_SAR_Manual_Tier_II.pdf",
            "page_number": 42,
            "section_heading": "Criterion 3: Course Outcomes and Program Outcomes",
            "content": (
                "Criterion 3 requires documentation of Course Outcomes (COs) for each course, "
                "CO-PO mapping with correlation levels (1: Slight, 2: Moderate, 3: Substantial), "
                "attainment of Course Outcomes through direct and indirect assessment tools, "
                "and evaluation of Program Outcomes and Program Specific Outcomes."
            )
        }
    ]
    step4_id = tracer.start_agent_step(
        workflow_id=wf_id,
        agent_name="Document Agent",
        input_data={"evidence_passages_count": len(passages), "filter": "Criterion 3"},
        downstream_agent="Compliance Agent"
    )
    try:
        mock_resp = "Mock Document Agent: Grounded in NBA SAR Manual Tier II page 42." if mock_mode else None
        doc_query_result = answer_document_query(
            query="What are the mandatory NBA documentary evidence requirements for Criterion 3 CO-PO attainment?",
            passages=passages,
            criterion_filter="Criterion 3",
            top_k=len(passages),
            mock_response=mock_resp
        )
        stage_outputs["document_agent"] = doc_query_result
        regulatory_citations = (
            f"Regulatory Guidance: {doc_query_result.get('answer', '')}\n"
            f"Sources: {[s.get('document_name') for s in doc_query_result.get('sources', [])]}"
        )
        tracer.complete_agent_step(step4_id, doc_query_result)
    except Exception as exc:
        tracer.fail_agent_step(step4_id, str(exc))
        errors["document_agent"] = str(exc)
        regulatory_citations = "Standard NBA SAR guidelines apply (Document Agent query failed)."
        if fail_fast:
            tracer.complete_workflow(wf_id, status="FAILED")
            raise WorkflowExecutionError("Document Agent", str(exc), 4)

    # -----------------------------------------------------------------------
    # STAGE 5: COMPLIANCE AGENT (Identifies gaps using Coordinator & Citations)
    # -----------------------------------------------------------------------
    step5_id = tracer.start_agent_step(
        workflow_id=wf_id,
        agent_name="Compliance Agent",
        input_data={
            "has_coordinator_summary": "coordinator_agent" in stage_outputs,
            "has_regulatory_citations": "document_agent" in stage_outputs
        },
        downstream_agent="Inspection Agent"
    )
    try:
        coord_summary = stage_outputs.get("coordinator_agent")
        mock_resp = "Mock Compliance: 2 Critical Gaps identified in Criterion 3 documentation." if mock_mode else None
        compliance_output = analyze_compliance_gaps(
            department_data=data,
            coordinator_summary=coord_summary,
            regulatory_citations=regulatory_citations,
            mock_response=mock_resp
        )
        if not compliance_output or not compliance_output.strip():
            raise ValueError("Compliance Agent produced empty output")
        stage_outputs["compliance_agent"] = compliance_output
        tracer.complete_agent_step(step5_id, compliance_output)
    except Exception as exc:
        tracer.fail_agent_step(step5_id, str(exc))
        errors["compliance_agent"] = str(exc)
        if fail_fast:
            tracer.complete_workflow(wf_id, status="FAILED")
            raise WorkflowExecutionError("Compliance Agent", str(exc), 5)

    # -----------------------------------------------------------------------
    # STAGE 6: INSPECTION AGENT (Virtual Inspection Audit)
    # -----------------------------------------------------------------------
    step6_id = tracer.start_agent_step(
        workflow_id=wf_id,
        agent_name="Inspection Agent",
        input_data={
            "has_compliance_findings": "compliance_agent" in stage_outputs,
            "has_coordinator_summary": "coordinator_agent" in stage_outputs
        },
        downstream_agent="Report Agent"
    )
    try:
        mock_resp = "Mock Inspection: Evaluator Cockpit flagged missing SEE student-level marksheets." if mock_mode else None
        comp_summary = (stage_outputs.get("compliance_agent") or "")[:2000]
        coord_summary = (stage_outputs.get("coordinator_agent") or "")[:2000]
        inspection_output = run_virtual_inspection_audit(
            department_data=data,
            compliance_analysis=comp_summary if comp_summary else None,
            coordinator_summary=coord_summary if coord_summary else None,
            mock_response=mock_resp
        )
        if not inspection_output or not inspection_output.strip():
            raise ValueError("Inspection Agent produced empty output")
        stage_outputs["inspection_agent"] = inspection_output
        tracer.complete_agent_step(step6_id, inspection_output)
    except Exception as exc:
        tracer.fail_agent_step(step6_id, str(exc))
        errors["inspection_agent"] = str(exc)
        if fail_fast:
            tracer.complete_workflow(wf_id, status="FAILED")
            raise WorkflowExecutionError("Inspection Agent", str(exc), 6)

    # -----------------------------------------------------------------------
    # STAGE 7: REPORT AGENT (Final SAR synthesis using all preceding outputs)
    # -----------------------------------------------------------------------
    step7_id = tracer.start_agent_step(
        workflow_id=wf_id,
        agent_name="Report Agent",
        input_data={
            "has_coordinator_summary": "coordinator_agent" in stage_outputs,
            "has_compliance_analysis": "compliance_agent" in stage_outputs,
            "has_inspection_analysis": "inspection_agent" in stage_outputs
        },
        downstream_agent="Final Self-Assessment Report (SAR) Deliverable"
    )
    try:
        mock_resp = "# NBA Self-Assessment Readiness Dossier\n\n## 1. Executive Summary\nCriterion 3 readiness evaluated." if mock_mode else None
        coord_summary = (stage_outputs.get("coordinator_agent") or "")[:2000]
        comp_summary = (stage_outputs.get("compliance_agent") or "")[:2000]
        insp_summary = (stage_outputs.get("inspection_agent") or "")[:2000]
        report_output = generate_inspection_report(
            department_data=data,
            coordinator_summary=coord_summary if coord_summary else None,
            compliance_analysis=comp_summary if comp_summary else None,
            inspection_analysis=insp_summary if insp_summary else None,
            mock_response=mock_resp
        )
        if not report_output or not report_output.strip():
            raise ValueError("Report Agent produced empty output")
        stage_outputs["report_agent"] = report_output
        tracer.complete_agent_step(step7_id, report_output)
    except Exception as exc:
        tracer.fail_agent_step(step7_id, str(exc))
        errors["report_agent"] = str(exc)
        if fail_fast:
            tracer.complete_workflow(wf_id, status="FAILED")
            raise WorkflowExecutionError("Report Agent", str(exc), 7)

    # -----------------------------------------------------------------------
    # WORKFLOW COMPLETION
    # -----------------------------------------------------------------------
    final_status = "COMPLETED" if len(errors) == 0 else ("PARTIALLY_COMPLETED" if stage_outputs else "FAILED")
    trace_record = tracer.complete_workflow(wf_id, status=final_status)

    return {
        "workflow_id": wf_id,
        "status": final_status,
        "trace": trace_record,
        "stage_outputs": stage_outputs,
        "final_report": stage_outputs.get("report_agent"),
        "errors": errors if errors else None
    }

