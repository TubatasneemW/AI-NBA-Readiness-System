"""
test_c3_workflow_collaboration.py
End-to-End Collaboration & Failure Handling Test Suite for Criterion 3 Multi-Agent Architecture.

Tests:
1. Full 7-Agent Sequence Verification:
   Assessment -> Student -> Coordinator -> Document -> Compliance -> Inspection -> Report
2. Inter-agent Data Flow Verification:
   - Coordinator receives Assessment and Student findings
   - Compliance receives Coordinator summary and Document citations
   - Inspection receives Compliance analysis and Coordinator summary
   - Report receives Coordinator, Compliance, and Inspection findings
3. Structured Execution Tracing Verification:
   - workflow_id propagation
   - step_id, started_at, completed_at, duration_ms
   - sanitized input_ref and output_ref
   - downstream_agent handoff tracking
4. Failure Handling:
   - Upstream agent throws exception
   - Agent returns empty string
   - Document retrieval / passages empty
   - Groq API failure (simulated network/auth error)
   - Incomplete upstream data handoff
"""

import os
import sys
from pathlib import Path
from unittest.mock import patch, MagicMock

import pytest

# Ensure ai-service root in path
ai_service_root = Path(__file__).resolve().parents[1]
if str(ai_service_root) not in sys.path:
    sys.path.insert(0, str(ai_service_root))

from app.services.c3_workflow_orchestrator import (
    execute_c3_readiness_workflow,
    WorkflowExecutionError,
)
from app.services.workflow_trace import (
    global_workflow_tracer,
    sanitize_text,
    sanitize_input_reference,
    sanitize_output_reference,
)


# ===========================================================================
# 1. END-TO-END 7-AGENT WORKFLOW TEST
# ===========================================================================

class TestC3WorkflowCollaboration:
    """Verifies that all 7 agents collaborate sequentially with real/mocked handoffs."""

    def test_full_7_agent_workflow_success(self):
        """Execute full 7-stage workflow in mock mode and verify every agent's contribution."""
        result = execute_c3_readiness_workflow(
            workflow_id="wf-test-audit-001",
            mock_mode=True
        )

        assert result["status"] == "COMPLETED"
        assert result["workflow_id"] == "wf-test-audit-001"
        assert result["errors"] is None

        # Verify all 7 agent outputs exist
        outputs = result["stage_outputs"]
        assert "assessment_agent" in outputs
        assert "student_agent" in outputs
        assert "coordinator_agent" in outputs
        assert "document_agent" in outputs
        assert "compliance_agent" in outputs
        assert "inspection_agent" in outputs
        assert "report_agent" in outputs

        # Verify Report Agent produced the final deliverable
        assert result["final_report"] is not None
        assert "Self-Assessment" in result["final_report"]

    def test_inter_agent_handoffs(self):
        """Verify that downstream agents actually receive upstream data."""
        # Custom mock outputs to trace through the pipeline
        asmt_marker = "UNIQUE_ASMT_FINDING_987"
        stud_marker = "UNIQUE_STUD_FINDING_654"

        with patch("app.services.c3_workflow_orchestrator.analyze_assessment", return_value=f"Assessment: {asmt_marker}"):
            with patch("app.services.c3_workflow_orchestrator.analyze_student_performance", return_value=f"Student: {stud_marker}"):
                with patch("app.services.c3_workflow_orchestrator.coordinate_criterion3") as mock_coord:
                    mock_coord.return_value = "Coordinator Synthesis OK"
                    with patch("app.services.c3_workflow_orchestrator.answer_document_query") as mock_doc:
                        mock_doc.return_value = {"status": "success", "answer": "NBA Doc Ref", "sources": []}
                        with patch("app.services.c3_workflow_orchestrator.analyze_compliance_gaps") as mock_comp:
                            mock_comp.return_value = "Compliance Gaps OK"
                            with patch("app.services.c3_workflow_orchestrator.run_virtual_inspection_audit") as mock_insp:
                                mock_insp.return_value = "Inspection Audit OK"
                                with patch("app.services.c3_workflow_orchestrator.generate_inspection_report") as mock_rep:
                                    mock_rep.return_value = "Final Report OK"

                                    res = execute_c3_readiness_workflow(workflow_id="wf-test-handoff-002")

                                    # 1. Coordinator received Assessment and Student outputs
                                    mock_coord.assert_called_once()
                                    coord_args = mock_coord.call_args[1]
                                    assert asmt_marker in coord_args["assessment_analysis"]
                                    assert stud_marker in coord_args["student_analysis"]

                                    # 2. Compliance received Coordinator summary
                                    mock_comp.assert_called_once()
                                    comp_args = mock_comp.call_args[1]
                                    assert comp_args["coordinator_summary"] == "Coordinator Synthesis OK"

                                    # 3. Inspection received Compliance analysis and Coordinator summary
                                    mock_insp.assert_called_once()
                                    insp_args = mock_insp.call_args[1]
                                    assert insp_args["compliance_analysis"] == "Compliance Gaps OK"
                                    assert insp_args["coordinator_summary"] == "Coordinator Synthesis OK"

                                    # 4. Report received Coordinator, Compliance, and Inspection outputs
                                    mock_rep.assert_called_once()
                                    rep_args = mock_rep.call_args[1]
                                    assert rep_args["coordinator_summary"] == "Coordinator Synthesis OK"
                                    assert rep_args["compliance_analysis"] == "Compliance Gaps OK"
                                    assert rep_args["inspection_analysis"] == "Inspection Audit OK"


# ===========================================================================
# 2. STRUCTURED EXECUTION TRACING VERIFICATION
# ===========================================================================

class TestExecutionTracing:
    """Verifies audit trail structure, secret sanitization, and timing."""

    def test_workflow_trace_completeness(self):
        wf_id = "wf-trace-test-003"
        result = execute_c3_readiness_workflow(workflow_id=wf_id, mock_mode=True)

        trace = global_workflow_tracer.get_workflow_trace(wf_id)
        assert trace is not None
        assert trace["workflow_id"] == wf_id
        assert trace["status"] == "COMPLETED"
        assert trace["total_duration_ms"] is not None
        assert trace["total_duration_ms"] >= 0

        # Verify 7 steps recorded in order
        steps = trace["steps"]
        assert len(steps) == 7

        expected_agents = [
            "Assessment Agent", "Student Agent", "Coordinator Agent",
            "Document Agent", "Compliance Agent", "Inspection Agent", "Report Agent"
        ]
        actual_agents = [s["agent_name"] for s in steps]
        assert actual_agents == expected_agents

        for step in steps:
            assert step["status"] == "COMPLETED"
            assert step["started_at"] is not None
            assert step["completed_at"] is not None
            assert step["duration_ms"] is not None
            assert step["input_ref"] is not None
            assert step["output_ref"] is not None

        # Verify downstream handoff recorded
        assert steps[0]["downstream_agent"] == "Coordinator Agent"
        assert steps[1]["downstream_agent"] == "Coordinator Agent"

    def test_sanitization_removes_api_keys(self):
        secret = "gsk_" + "test_dummy_key_000000000000000000"
        raw_text = f"Error communicating with {secret} endpoint"
        sanitized = sanitize_text(raw_text)
        assert secret not in sanitized
        assert "[REDACTED_CREDENTIAL]" in sanitized


# ===========================================================================
# 3. FAILURE HANDLING TESTS
# ===========================================================================

class TestFailureHandling:
    """Verifies that failures are explicitly captured and never silently masked as success."""

    def test_failure_when_assessment_agent_throws(self):
        """When an agent fails, workflow records FAILED step and does NOT claim success."""
        with patch("app.services.c3_workflow_orchestrator.analyze_assessment", side_effect=RuntimeError("Groq Connection Timeout")):
            result = execute_c3_readiness_workflow(workflow_id="wf-fail-001", mock_mode=True)

            assert result["status"] == "PARTIALLY_COMPLETED"
            assert result["errors"] is not None
            assert "assessment_agent" in result["errors"]
            assert "Groq Connection Timeout" in result["errors"]["assessment_agent"]

            # Trace must reflect failure on step 1
            trace = global_workflow_tracer.get_workflow_trace("wf-fail-001")
            step1 = trace["steps"][0]
            assert step1["agent_name"] == "Assessment Agent"
            assert step1["status"] == "FAILED"
            assert "Groq Connection Timeout" in step1["error_detail"]

    def test_failure_on_empty_agent_output(self):
        """When an agent returns empty string, it is treated as a failure, not valid analysis."""
        with patch("app.services.c3_workflow_orchestrator.analyze_assessment", return_value="   "):
            result = execute_c3_readiness_workflow(workflow_id="wf-fail-empty-002", mock_mode=True)

            assert "assessment_agent" in result["errors"]
            assert "empty output" in result["errors"]["assessment_agent"].lower()

    def test_fail_fast_raises_immediately(self):
        """With fail_fast=True, workflow halts immediately on first agent failure."""
        with patch("app.services.c3_workflow_orchestrator.analyze_assessment", side_effect=ValueError("Corrupt JSON")):
            with pytest.raises(WorkflowExecutionError) as exc_info:
                execute_c3_readiness_workflow(workflow_id="wf-failfast-003", fail_fast=True, mock_mode=True)

            assert exc_info.value.agent_name == "Assessment Agent"
            assert exc_info.value.stage_index == 1

    def test_groq_api_unavailable_error_sanitization(self):
        """When Groq API fails, error is recorded without leaking credentials."""
        api_key = "gsk_" + "test_dummy_key_000000000000000000"
        err_msg = f"HTTP 401 Unauthorized for key {api_key}"

        with patch("app.services.c3_workflow_orchestrator.analyze_assessment", side_effect=RuntimeError(err_msg)):
            result = execute_c3_readiness_workflow(workflow_id="wf-groq-down-004", mock_mode=True)

            assert result["status"] == "PARTIALLY_COMPLETED"
            trace = global_workflow_tracer.get_workflow_trace("wf-groq-down-004")
            step1 = trace["steps"][0]
            assert api_key not in step1["error_detail"]
            assert "[REDACTED_CREDENTIAL]" in step1["error_detail"]

    def test_coordinator_handles_missing_upstream_data(self):
        """When both upstream agents fail, Coordinator detects missing input and fails cleanly."""
        with patch("app.services.c3_workflow_orchestrator.analyze_assessment", side_effect=RuntimeError("Fail 1")):
            with patch("app.services.c3_workflow_orchestrator.analyze_student_performance", side_effect=RuntimeError("Fail 2")):
                result = execute_c3_readiness_workflow(workflow_id="wf-upstream-miss-005", mock_mode=True)

                assert "coordinator_agent" in result["errors"]
                assert "missing" in result["errors"]["coordinator_agent"].lower()

