"""
workflow_trace.py
Structured Execution Tracing for NBA Multi-Agent Accreditation Workflows.

Responsibilities:
1. Assign and propagate unique workflow_id across multi-agent execution pipelines.
2. Track agent execution lifecycle: STARTED, COMPLETED, FAILED, SKIPPED.
3. Record exact ISO 8601 timestamps and millisecond durations for each step.
4. Record sanitized input references (counts, keys, document IDs) without PII or sensitive data.
5. Record sanitized output references (summary stats, character length, finding counts).
6. Capture sanitized error details and retry counts without leaking API keys or credentials.
7. Record explicit downstream handoff targets (e.g., Assessment Agent -> Coordinator Agent).
8. Provide exportable audit trail for accreditation compliance and debugging.
"""

from __future__ import annotations

import datetime
import re
import threading
import time
import uuid
from dataclasses import asdict, dataclass, field
from typing import Any, Dict, List, Optional


# Regex to sanitize sensitive credentials from any logged string
_SECRET_PATTERN = re.compile(
    r"(gsk_[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9_-]{20,}|Bearer\s+[A-Za-z0-9._-]+|"
    r"Password@[0-9]+|password\s*[:=]\s*[^\s,]+)",
    re.IGNORECASE
)

_PII_KEYS = frozenset({
    "aadhaar", "pan", "phone", "mobile", "personal_email", "email",
    "salary_in_hand", "account_number", "student_names", "usn_list"
})


def sanitize_text(text: Optional[str]) -> Optional[str]:
    """Scrub sensitive secrets from text."""
    if not text:
        return text
    return _SECRET_PATTERN.sub("[REDACTED_CREDENTIAL]", text)


def sanitize_input_reference(raw_input: Any) -> Dict[str, Any]:
    """
    Produce a sanitized, high-level reference of inputs.
    Never includes raw student records, PII, or document full texts.
    """
    if raw_input is None:
        return {"type": "None", "source": "default_fixture"}

    if isinstance(raw_input, dict):
        sanitized_summary: Dict[str, Any] = {
            "type": "dict",
            "top_level_keys": list(raw_input.keys()),
        }

        # Check for specific known subkeys and report only their cardinalities
        if "data" in raw_input and isinstance(raw_input["data"], dict):
            sanitized_summary["data_keys"] = list(raw_input["data"].keys())
        if "student_records" in raw_input:
            sanitized_summary["student_records_count"] = len(raw_input.get("student_records", []))
        if "course" in raw_input and isinstance(raw_input["course"], dict):
            sanitized_summary["course_code"] = raw_input["course"].get("course_code")
            sanitized_summary["academic_year"] = raw_input["course"].get("academic_year")
        if "evidence_passages" in raw_input:
            passages = raw_input["evidence_passages"]
            sanitized_summary["evidence_passages_count"] = len(passages)
            sanitized_summary["document_sources"] = list({
                p.get("document_name") for p in passages if isinstance(p, dict) and "document_name" in p
            })

        return sanitized_summary

    if isinstance(raw_input, (list, tuple)):
        return {"type": type(raw_input).__name__, "item_count": len(raw_input)}

    if isinstance(raw_input, str):
        return {
            "type": "string",
            "character_length": len(raw_input),
            "preview": sanitize_text(raw_input[:100])
        }

    return {"type": type(raw_input).__name__}


def sanitize_output_reference(raw_output: Any) -> Dict[str, Any]:
    """
    Produce a sanitized summary reference of agent output.
    Avoids duplicating megabytes of raw text while keeping audit metrics.
    """
    if raw_output is None:
        return {"type": "None", "empty": True}

    if isinstance(raw_output, str):
        lines = [line.strip() for line in raw_output.splitlines() if line.strip()]
        return {
            "type": "text",
            "character_length": len(raw_output),
            "line_count": len(lines),
            "preview_snippet": sanitize_text(raw_output[:120]) + ("..." if len(raw_output) > 120 else ""),
            "has_markdown_tables": "|" in raw_output,
            "has_section_headers": any(l.startswith("#") for l in lines)
        }

    if isinstance(raw_output, dict):
        return {
            "type": "dict",
            "keys": list(raw_output.keys()),
            "status": raw_output.get("status"),
            "finding_count": len(raw_output.get("findings", [])) if "findings" in raw_output else None
        }

    return {"type": type(raw_output).__name__}


@dataclass
class AgentTraceStep:
    step_id: str
    workflow_id: str
    agent_name: str
    status: str  # STARTED, COMPLETED, FAILED, SKIPPED
    started_at: str
    completed_at: Optional[str] = None
    duration_ms: Optional[float] = None
    input_ref: Optional[Dict[str, Any]] = None
    output_ref: Optional[Dict[str, Any]] = None
    error_detail: Optional[str] = None
    retry_count: int = 0
    downstream_agent: Optional[str] = None


@dataclass
class WorkflowTrace:
    workflow_id: str
    workflow_name: str
    started_at: str
    status: str = "RUNNING"  # RUNNING, COMPLETED, FAILED, PARTIALLY_COMPLETED
    completed_at: Optional[str] = None
    total_duration_ms: Optional[float] = None
    steps: List[AgentTraceStep] = field(default_factory=list)


class WorkflowTracer:
    """Thread-safe workflow tracing registry."""

    def __init__(self):
        self._lock = threading.Lock()
        self._traces: Dict[str, WorkflowTrace] = {}
        self._active_steps: Dict[str, AgentTraceStep] = {}

    def start_workflow(
        self,
        workflow_id: Optional[str] = None,
        workflow_name: str = "Criterion 3 Multi-Agent Readiness Assessment"
    ) -> str:
        """Start a new workflow trace."""
        wf_id = workflow_id or f"wf-{uuid.uuid4().hex[:12]}"
        now_iso = datetime.datetime.now(datetime.timezone.utc).isoformat()
        trace = WorkflowTrace(
            workflow_id=wf_id,
            workflow_name=workflow_name,
            started_at=now_iso,
            status="RUNNING"
        )
        with self._lock:
            self._traces[wf_id] = trace
        return wf_id

    def start_agent_step(
        self,
        workflow_id: str,
        agent_name: str,
        input_data: Any,
        downstream_agent: Optional[str] = None,
        retry_count: int = 0
    ) -> str:
        """Record the start of an individual agent execution step."""
        step_id = f"step-{uuid.uuid4().hex[:8]}"
        now_iso = datetime.datetime.now(datetime.timezone.utc).isoformat()

        step = AgentTraceStep(
            step_id=step_id,
            workflow_id=workflow_id,
            agent_name=agent_name,
            status="STARTED",
            started_at=now_iso,
            input_ref=sanitize_input_reference(input_data),
            downstream_agent=downstream_agent,
            retry_count=retry_count
        )

        with self._lock:
            if workflow_id not in self._traces:
                self.start_workflow(workflow_id)
            self._traces[workflow_id].steps.append(step)
            self._active_steps[step_id] = step

        return step_id

    def complete_agent_step(
        self,
        step_id: str,
        output_data: Any,
        retry_count: int = 0
    ) -> None:
        """Record successful completion of an agent step."""
        now = datetime.datetime.now(datetime.timezone.utc)
        now_iso = now.isoformat()

        with self._lock:
            step = self._active_steps.get(step_id)
            if not step:
                return

            step.completed_at = now_iso
            step.status = "COMPLETED"
            step.output_ref = sanitize_output_reference(output_data)
            step.retry_count = retry_count

            try:
                start_dt = datetime.datetime.fromisoformat(step.started_at)
                step.duration_ms = round((now - start_dt).total_seconds() * 1000, 2)
            except Exception:
                step.duration_ms = None

            self._active_steps.pop(step_id, None)

    def fail_agent_step(
        self,
        step_id: str,
        error: Exception | str,
        retry_count: int = 0
    ) -> None:
        """Record failure of an agent step with sanitized error."""
        now = datetime.datetime.now(datetime.timezone.utc)
        now_iso = now.isoformat()

        error_msg = str(error)
        clean_error = sanitize_text(error_msg)

        with self._lock:
            step = self._active_steps.get(step_id)
            if not step:
                return

            step.completed_at = now_iso
            step.status = "FAILED"
            step.error_detail = clean_error
            step.retry_count = retry_count

            try:
                start_dt = datetime.datetime.fromisoformat(step.started_at)
                step.duration_ms = round((now - start_dt).total_seconds() * 1000, 2)
            except Exception:
                step.duration_ms = None

            self._active_steps.pop(step_id, None)

    def complete_workflow(
        self,
        workflow_id: str,
        status: Optional[str] = None
    ) -> Optional[Dict[str, Any]]:
        """Mark workflow complete and calculate total duration."""
        now = datetime.datetime.now(datetime.timezone.utc)
        now_iso = now.isoformat()

        with self._lock:
            trace = self._traces.get(workflow_id)
            if not trace:
                return None

            trace.completed_at = now_iso

            # Check if any step failed
            if status is None:
                has_failure = any(s.status == "FAILED" for s in trace.steps)
                all_success = all(s.status == "COMPLETED" for s in trace.steps)
                if has_failure:
                    trace.status = "PARTIALLY_COMPLETED" if any(s.status == "COMPLETED" for s in trace.steps) else "FAILED"
                elif all_success:
                    trace.status = "COMPLETED"
                else:
                    trace.status = "COMPLETED"
            else:
                trace.status = status

            try:
                start_dt = datetime.datetime.fromisoformat(trace.started_at)
                trace.total_duration_ms = round((now - start_dt).total_seconds() * 1000, 2)
            except Exception:
                trace.total_duration_ms = None

            return asdict(trace)

    def get_workflow_trace(self, workflow_id: str) -> Optional[Dict[str, Any]]:
        """Retrieve trace details for an execution."""
        with self._lock:
            trace = self._traces.get(workflow_id)
            if not trace:
                return None
            return asdict(trace)

    def list_recent_traces(self, limit: int = 10) -> List[Dict[str, Any]]:
        """List summary of recent workflow traces."""
        with self._lock:
            traces = list(self._traces.values())[-limit:]
            return [asdict(t) for t in reversed(traces)]


# Singleton instance
global_workflow_tracer = WorkflowTracer()

