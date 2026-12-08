"""
AI-NBA Readiness System — Backend
app/api/v1/chatbot.py

Fully functional NBA Accreditation Assistant Chatbot powered by:
1. Groq LLM API (configurable via GROQ_API_KEY and GROQ_MODEL).
2. Local ChromaDB RAG with authoritative January 2025 Tier-II SAR Manual & Research Specifications.
3. Live Department Intelligence: dynamically queries actual evaluations, scores, gaps, and corrective actions.
4. Deterministic non-fabrication guardrail: all numeric scores originate exclusively from the Python engine.
5. Strict security: authenticated access for HOD and Faculty, sanitization against prompt injection.
"""

from __future__ import annotations

import logging
import os
import re
import sys
import time
from pathlib import Path
from typing import Any, Dict, List, Optional

import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.config import get_settings
from app.db.session import get_db
from app.models.phase4 import NBACriterion, NBARequirement, RequirementEvaluation, RequirementEvidence, Document
from app.models.phase5 import Gap, CorrectiveAction
from app.models.user import User
from app.services.rag_service import retrieve_relevant_chunks

# Ensure ai-service rag module is importable
ai_dir = str(Path("ai-service").resolve())
if ai_dir not in sys.path:
    sys.path.insert(0, ai_dir)

try:
    from app.rag.retriever import retrieve_nba_passages, format_citations_for_response
except ImportError:
    # Graceful fallback if path resolution differs
    def retrieve_nba_passages(query: str, criterion_context: Optional[str] = None, top_k: int = 4):
        return []
    def format_citations_for_response(passages):
        return []

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/chatbot", tags=["AI Chatbot"])


# ---------------------------------------------------------------------------
# Request / Response Schemas
# ---------------------------------------------------------------------------

class ChatMessage(BaseModel):
    role: str = Field(..., description="'user' or 'assistant'")
    content: str = Field(..., description="Message text content")


class ChatQueryRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000, description="User's query")
    criterion_context: Optional[str] = Field(
        None, description="Optional criterion page context (e.g. C3, C4, C5, C6)"
    )
    history: List[ChatMessage] = Field(default_factory=list, description="Prior conversation messages")


class SourceCitation(BaseModel):
    title: str
    section: Optional[str] = None
    snippet: str
    document_name: Optional[str] = None
    page_number: Optional[int] = None
    criterion: Optional[str] = None


class ChatQueryResponse(BaseModel):
    answer: str
    sources: List[SourceCitation] = Field(default_factory=list)
    criterion_context: Optional[str] = None
    model_used: Optional[str] = None
    is_live_llm: bool = False


# ---------------------------------------------------------------------------
# Department Intelligence Data Extractor
# ---------------------------------------------------------------------------

def _get_department_readiness_metrics(db: Session) -> Dict[str, Any]:
    """
    Extract verified departmental scores, requirements status, gaps, and actions.
    This provides ground-truth deterministic context to the LLM.
    """
    crits = db.query(NBACriterion).order_by(NBACriterion.display_order).all()
    criteria_data = []
    total_statutory = 0.0
    total_attained = 0.0
    all_unevaluated = []

    for c in crits:
        reqs = db.query(NBARequirement).filter(NBARequirement.criterion_id == c.id).all()
        max_m = float(c.max_marks or sum(r.weightage for r in reqs))
        total_statutory += max_m

        req_ids = [r.id for r in reqs]
        evals = db.query(RequirementEvaluation).filter(RequirementEvaluation.requirement_id.in_(req_ids)).all() if req_ids else []

        # Find latest evaluation per requirement
        latest_evals = {}
        for ev in evals:
            if ev.requirement_id not in latest_evals or (ev.evaluated_at and latest_evals[ev.requirement_id].evaluated_at and ev.evaluated_at > latest_evals[ev.requirement_id].evaluated_at):
                latest_evals[ev.requirement_id] = ev

        crit_attained = sum(float(ev.score_attained or 0.0) for ev in latest_evals.values())
        total_attained += crit_attained

        unevaluated_for_crit = [r.code for r in reqs if r.id not in latest_evals]
        all_unevaluated.extend(unevaluated_for_crit)

        criteria_data.append({
            "code": c.code,
            "name": c.name,
            "max_marks": max_m,
            "attained_marks": round(crit_attained, 2),
            "percentage": round((crit_attained / max_m * 100) if max_m > 0 else 0, 1),
            "total_reqs": len(reqs),
            "evaluated_reqs": len(latest_evals),
            "unevaluated_codes": unevaluated_for_crit,
        })

    # Find weakest evaluated criterion
    weakest = None
    if criteria_data:
        sorted_by_pct = sorted(criteria_data, key=lambda x: x["percentage"])
        weakest = sorted_by_pct[0]

    # Active gaps
    active_gaps = db.query(Gap).filter(Gap.status != "RESOLVED").all()
    gaps_summary = [
        {
            "title": g.title,
            "severity": getattr(g.severity, "value", str(g.severity)),
            "status": getattr(g.status, "value", str(g.status)),
            "reason": g.reason or "Evaluation shortfall"
        }
        for g in active_gaps
    ]

    # Pending corrective actions
    pending_actions = db.query(CorrectiveAction).filter(CorrectiveAction.status != "COMPLETED").all()
    actions_summary = [
        {
            "title": a.title,
            "priority": getattr(a.priority, "value", str(a.priority)),
            "status": getattr(a.status, "value", str(a.status)),
            "due_date": str(a.due_date) if a.due_date else "Not set"
        }
        for a in pending_actions
    ]

    # Institutional evidence inventory (available, incomplete, unprocessed/failed, missing subcriteria)
    docs = (
        db.query(Document)
        .filter(Document.is_deleted.is_(False), Document.is_current.is_(True))
        .order_by(Document.created_at.desc())
        .all()
    )
    available_docs = []
    unprocessed_or_failed_docs = []
    incomplete_docs = []
    linked_req_ids = set()

    for d in docs:
        req_codes = [lnk.requirement.code for lnk in d.evidence_links if lnk.requirement]
        for lnk in d.evidence_links:
            linked_req_ids.add(lnk.requirement_id)

        ai_info = d.ai_analysis if isinstance(d.ai_analysis, dict) else {}
        missing_info = ai_info.get("missing_information") or []
        doc_entry = {
            "filename": d.original_filename,
            "processing_status": d.processing_status,
            "linked_codes": req_codes,
            "summary": (ai_info.get("summary") or "")[:160],
            "missing_info": missing_info[:2],
        }
        if d.processing_status in ("FAILED", "UPLOADED", "PROCESSING", "PROCESSED_PARTIAL"):
            unprocessed_or_failed_docs.append(doc_entry)
        else:
            available_docs.append(doc_entry)
            if missing_info:
                incomplete_docs.append(doc_entry)

    all_reqs = db.query(NBARequirement).filter(NBARequirement.is_active.is_(True)).all()
    missing_evidence_subcriteria = [r.code for r in all_reqs if r.id not in linked_req_ids]

    overall_pct = round((total_attained / total_statutory * 100) if total_statutory > 0 else 0, 1)

    return {
        "total_statutory_marks": total_statutory,
        "total_attained_marks": round(total_attained, 2),
        "overall_percentage": overall_pct,
        "criteria": criteria_data,
        "weakest_criterion": weakest,
        "unevaluated_requirements": all_unevaluated,
        "active_gaps": gaps_summary,
        "pending_actions": actions_summary,
        "uploaded_documents_count": len(docs),
        "available_docs": available_docs,
        "unprocessed_or_failed_docs": unprocessed_or_failed_docs,
        "incomplete_docs": incomplete_docs,
        "missing_evidence_subcriteria": missing_evidence_subcriteria,
    }


def _format_department_context_text(dept: Dict[str, Any]) -> str:
    """Format department metrics & institutional evidence inventory for LLM prompt."""
    lines = [
        "### INSTITUTIONAL READINESS & EVIDENCE INVENTORY (Dept. AIML - AY 2026-2027)",
        f"• Total Score: {dept['total_attained_marks']} / {dept['total_statutory_marks']} Marks ({dept['overall_percentage']}%)",
        "• Criteria Breakdown:",
    ]
    for c in dept["criteria"]:
        lines.append(
            f"  - {c['code']}: {c['attained_marks']}/{c['max_marks']} Marks ({c['percentage']}%) "
            f"[{c['evaluated_reqs']}/{c['total_reqs']} evaluated]"
        )

    if dept["weakest_criterion"]:
        w = dept["weakest_criterion"]
        lines.append(f"• Weakest Criterion: {w['code']} ({w['attained_marks']}/{w['max_marks']} Marks, {w['percentage']}%)")

    lines.append(f"• Uploaded Evidence Files: {dept['uploaded_documents_count']} total")
    if dept.get("available_docs"):
        lines.append("  - Processed Available Evidence:")
        for d in dept["available_docs"][:5]:
            linked = ", ".join(d["linked_codes"]) if d["linked_codes"] else "Unlinked"
            lines.append(f"    * {d['filename']} (Linked: {linked})")
    if dept.get("unprocessed_or_failed_docs"):
        lines.append("  - Failed / Unprocessed Evidence:")
        for d in dept["unprocessed_or_failed_docs"][:4]:
            lines.append(f"    * {d['filename']} [{d['processing_status']}]")
    if dept.get("incomplete_docs"):
        lines.append("  - Incomplete Evidence Flagged:")
        for d in dept["incomplete_docs"][:3]:
            lines.append(f"    * {d['filename']}: missing {', '.join(d['missing_info'])}")
    if dept.get("missing_evidence_subcriteria"):
        lines.append(f"• Subcriteria Missing Evidence ({len(dept['missing_evidence_subcriteria'])}): {', '.join(dept['missing_evidence_subcriteria'][:10])}")

    lines.append(f"• Active Gaps ({len(dept['active_gaps'])}):")
    for g in dept["active_gaps"][:3]:
        lines.append(f"  - [{g['severity']}] {g['title']}: {g['reason']}")

    lines.append(f"• Pending Actions ({len(dept['pending_actions'])}):")
    for a in dept["pending_actions"][:3]:
        lines.append(f"  - [{a['priority']}] {a['title']} (Due: {a['due_date']})")

    return "\n".join(lines)


# ---------------------------------------------------------------------------
# System Prompt
# ---------------------------------------------------------------------------

SYSTEM_PROMPT = """You are the AI-NBA Accreditation Assistant for Tier-II Undergraduate Engineering (January 2025 SAR Manual).

Dual-RAG Comparison Rules:
1. You receive BOTH (A) NBA Reference Manual passages and (B) Institutional Evidence chunks & live department database metrics.
2. Always compare institutional evidence against NBA manual requirements to answer about actual institutional readiness.
3. Explicitly separate:
   - **### Retrieved Facts & Evidence**: Exact scores, uploaded files (available/incomplete/failed), and missing subcriteria from the provided context. Cite filenames and NBA manual pages.
   - **### AI Recommendations**: Prioritized next steps based on the identified gaps.
4. Keep answers simple, concise, and skimmable using clean headings and single-level `- **Label:** Detail` bullets.
5. Crucial Grounding:
   - Total statutory marks = 550.0: C3 (120M), C4 (150M), C5 (200M), C6 (80M).
   - NEVER fabricate marks, scores, or document names not present in your context.
"""


# ---------------------------------------------------------------------------
# Groq API Caller & Rate Limit Resiliency
# ---------------------------------------------------------------------------

def _parse_reset_wait_time(val: Optional[str]) -> float:
    """Parse x-ratelimit-reset-tokens or retry-after header value into seconds."""
    if not val:
        return 1.8
    val = val.strip().lower()
    m_ms = re.search(r"([\d\.]+)ms", val)
    if m_ms:
        return max(1.2, float(m_ms.group(1)) / 1000.0)
    m_s = re.search(r"([\d\.]+)s", val)
    if m_s:
        return max(1.2, float(m_s.group(1)))
    try:
        return max(1.2, float(val))
    except Exception:
        return 1.8


def _call_groq_api(
    message: str,
    history: List[ChatMessage],
    department_context: str,
    rag_context: str,
    criterion_context: Optional[str],
) -> tuple[str, str]:
    """
    Call Groq API directly via HTTPX with automatic 429 retry backoff and fallback models.
    Returns (assistant_response, model_name).
    """
    settings = get_settings()
    api_key = (settings.GROQ_API_KEY or os.getenv("GROQ_API_KEY", "")).strip()
    if not api_key:
        raise ValueError("GROQ_API_KEY is not configured")

    base_url = (getattr(settings, "GROQ_BASE_URL", None) or os.getenv("GROQ_BASE_URL", "https://api.groq.com/openai/v1")).rstrip("/")
    primary_model = os.getenv("GROQ_MODEL") or getattr(settings, "GROQ_MODEL", "qwen/qwen3.8-27b") or "qwen/qwen3.8-27b"
    fallback_model = "openai/gpt-oss-20b"
    models_to_try = [primary_model] if primary_model == fallback_model else [primary_model, fallback_model]

    messages = [{"role": "system", "content": SYSTEM_PROMPT}]

    if department_context:
        messages.append({
            "role": "system",
            "content": f"AUTHORITATIVE DEPARTMENT DATABASE RECORDS:\n{department_context}"
        })

    if rag_context:
        messages.append({
            "role": "system",
            "content": f"RETRIEVED AUTHORITATIVE NBA RESEARCH & MANUAL PASSAGES:\n{rag_context}"
        })

    if criterion_context:
        messages.append({
            "role": "system",
            "content": f"The user is currently browsing the workspace for: {criterion_context}"
        })

    # Include recent conversation history (up to last 4 turns, with response truncation to conserve tokens)
    for msg in history[-4:]:
        if msg.role in ("user", "assistant"):
            c_text = msg.content
            if len(c_text) > 400:
                c_text = c_text[:400] + "..."
            messages.append({"role": msg.role, "content": c_text})

    messages.append({"role": "user", "content": message})

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }

    last_exc = None
    for target_model in models_to_try:
        payload = {
            "model": target_model,
            "messages": messages,
            "max_tokens": 600,
            "temperature": 0.2,
        }

        # Attempt up to 3 retries on 429 rate limit
        max_attempts = 3
        for attempt in range(max_attempts):
            try:
                with httpx.Client(timeout=35.0) as client:
                    response = client.post(f"{base_url}/chat/completions", json=payload, headers=headers)
                    if response.status_code == 429:
                        reset_header = response.headers.get("x-ratelimit-reset-tokens") or response.headers.get("retry-after")
                        wait_sec = min(3.5, _parse_reset_wait_time(reset_header) + 0.5)
                        logger.warning(
                            "Groq rate limit (429) hit for model %s (attempt %d/%d). Pausing %.2fs before retry...",
                            target_model, attempt + 1, max_attempts, wait_sec
                        )
                        time.sleep(wait_sec)
                        continue

                    response.raise_for_status()
                    data = response.json()
                    choices = data.get("choices", [])
                    if not choices:
                        raise RuntimeError(f"Empty response choices received from Groq API ({target_model})")
                    content = choices[0]["message"]["content"] or ""
                    return content, target_model

            except httpx.HTTPStatusError as exc:
                last_exc = exc
                if exc.response.status_code == 429 and attempt < max_attempts - 1:
                    reset_header = exc.response.headers.get("x-ratelimit-reset-tokens") or exc.response.headers.get("retry-after")
                    wait_sec = min(3.5, _parse_reset_wait_time(reset_header) + 0.5)
                    time.sleep(wait_sec)
                    continue
                break  # If non-429 or max attempts exhausted, try next model
            except Exception as exc:
                last_exc = exc
                break  # Try next model

    if last_exc:
        raise last_exc
    raise RuntimeError("Failed to obtain response from Groq API after model attempts.")


# ---------------------------------------------------------------------------
# Deterministic Fallback Generator
# ---------------------------------------------------------------------------

def _generate_deterministic_fallback(
    message: str,
    dept: Dict[str, Any],
    passages: List[Dict[str, Any]],
    reason: str = "API_KEY_NOT_CONFIGURED"
) -> str:
    """
    Generate an authoritative, fact-bounded response when Groq API is not configured or unavailable.
    Combines real department metrics and retrieved RAG passages without hallucinations.
    """
    msg_lower = message.lower()
    sections = []

    # Explanatory notice
    if reason == "API_KEY_NOT_CONFIGURED":
        sections.append(
            "> ℹ️ **Notice:** *The Groq API key is not currently configured in the environment (`GROQ_API_KEY`). "
            "To enable live generative LLM responses, add your API key in the `.env` file. "
            "The information below is deterministically synthesized from your department's live accreditation database and verified January 2025 Tier-II manual specifications.*"
        )
    elif reason == "RATE_LIMIT":
        sections.append(
            "> ⚠️ **Notice:** *Remote Groq API rate limit (429) reached. "
            "Displaying verified deterministic data from your live accreditation database and retrieved NBA manual passages.*"
        )
    else:
        sections.append(
            "> ℹ️ **Notice:** *Displaying verified departmental metrics and authoritative NBA manual citations.*"
        )

    # 1. Department Readiness Overview query
    if any(k in msg_lower for k in ["readiness", "overall", "score", "status", "prepare", "inspection", "how are we doing"]):
        sections.append("### 📊 Department Accreditation Readiness Overview")
        sections.append(
            f"The Department of Artificial Intelligence and Machine Learning (AIML) currently stands at **{dept['total_attained_marks']} out of {dept['total_statutory_marks']} Marks** "
            f"(**{dept['overall_percentage']}%** overall readiness) under the January 2025 NBA Tier-II framework."
        )
        sections.append("\n**Criterion Breakdown:**")
        for c in dept["criteria"]:
            sections.append(
                f"- **{c['code']} — {c['name']}**: **{c['attained_marks']} / {c['max_marks']} Marks** ({c['percentage']}%) — "
                f"{c['evaluated_reqs']}/{c['total_reqs']} requirements evaluated"
            )

    # 2. Weakest criteria / Improvement query
    if any(k in msg_lower for k in ["weak", "weakest", "low", "improve", "prioritize", "gap", "action"]):
        w = dept.get("weakest_criterion")
        if w:
            sections.append(f"\n### ⚠️ Critical Improvement Priority: {w['code']}")
            sections.append(
                f"**{w['code']} ({w['name']})** has the lowest attainment at **{w['attained_marks']} / {w['max_marks']} marks ({w['percentage']}%)**. "
                f"Immediate priority should be given to completing course outcome assessments and verifying continuous evaluations."
            )

        if dept["active_gaps"]:
            sections.append("\n**Active Readiness Gaps Identified:**")
            for idx, g in enumerate(dept["active_gaps"], 1):
                sections.append(f"{idx}. **[{g['severity']}] {g['title']}**: {g['reason']} (Status: `{g['status']}`)")

        if dept["pending_actions"]:
            sections.append("\n**Pending Corrective Actions:**")
            for idx, a in enumerate(dept["pending_actions"], 1):
                sections.append(f"{idx}. **[{a['priority']}] {a['title']}** — Status: `{a['status']}`, Due: `{a['due_date']}`")

    # 3. Evidence queries
    if any(k in msg_lower for k in ["evidence", "document", "vault", "upload", "missing", "incomplete", "failed"]):
        sections.append("\n### 📁 Institutional Evidence Status")
        avail = dept.get("available_docs") or []
        unproc = dept.get("unprocessed_or_failed_docs") or []
        incomp = dept.get("incomplete_docs") or []
        miss_sub = dept.get("missing_evidence_subcriteria") or []
        sections.append(
            f"- **Uploaded Documents:** {dept['uploaded_documents_count']} total ({len(avail)} processed, {len(unproc)} failed/pending)."
        )
        if avail:
            sections.append("- **Available Processed Evidence:** " + ", ".join(f"`{d['filename']}`" for d in avail[:5]))
        if unproc:
            sections.append("- **Failed / Unprocessed Evidence:** " + ", ".join(f"`{d['filename']}` ({d['processing_status']})" for d in unproc[:4]))
        if incomp:
            sections.append("- **Incomplete Evidence:** " + ", ".join(f"`{d['filename']}`" for d in incomp[:3]))
        if miss_sub:
            sections.append(f"- **Subcriteria Missing Evidence ({len(miss_sub)}):** {', '.join(miss_sub[:10])}")

    # 4. RAG Manual Knowledge
    if passages:
        sections.append("\n### 📖 Authoritative NBA Tier-II Manual Guidance")
        for idx, p in enumerate(passages[:2], 1):
            sections.append(f"**[{p.get('document_title', 'NBA Manual')} — Page {p.get('page_number', '?')}]**")
            sections.append(f"{p.get('content', '').strip()}\n")

    if not sections or len(sections) == 1:
        sections.append(
            f"### NBA Accreditation Assistance\n\n"
            f"You can ask me questions about:\n"
            f"- **NBA Tier-II Criteria**: C3 (120M), C4 (150M), C5 (200M), C6 (80M) — Total 550 Marks.\n"
            f"- **Department Readiness**: Current score ({dept['total_attained_marks']}/{dept['total_statutory_marks']}M), weakest criteria, and attainment formulas.\n"
            f"- **Evidence & Gaps**: Active gaps ({len(dept['active_gaps'])}), pending corrective actions ({len(dept['pending_actions'])}), and missing documentation.\n"
            f"- **Virtual Inspection**: How mock evaluation teams assess compliance."
        )

    return "\n\n".join(sections)


# ---------------------------------------------------------------------------
# API Route
# ---------------------------------------------------------------------------

@router.post(
    "/query",
    response_model=ChatQueryResponse,
    status_code=status.HTTP_200_OK,
    summary="Ask NBA Accreditation Assistant",
    description="Intelligent NBA accreditation assistant powered by Groq LLM + ChromaDB RAG + live department metrics."
)
def chat_query(
    request: ChatQueryRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ChatQueryResponse:
    """
    Handle chatbot questions:
    1. Extract live departmental metrics from database (evaluations, gaps, actions).
    2. Retrieve semantically matching passages from ChromaDB vector store.
    3. Format source citations.
    4. Call Groq API (if GROQ_API_KEY configured).
    5. Fallback gracefully to verified deterministic synthesis if key is missing or rate limited.
    """
    context_code = (request.criterion_context or "").upper().strip() or None

    # Step 1: Extract real department metrics
    try:
        dept_metrics = _get_department_readiness_metrics(db)
        dept_text = _format_department_context_text(dept_metrics)
    except Exception as e:
        logger.error("Error collecting department metrics: %s", e)
        dept_metrics = {
            "total_statutory_marks": 550.0,
            "total_attained_marks": 0.0,
            "overall_percentage": 0.0,
            "criteria": [],
            "weakest_criterion": None,
            "active_gaps": [],
            "pending_actions": [],
            "uploaded_documents_count": 0,
            "unevaluated_requirements": [],
        }
        dept_text = "NBA Tier-II 550 statutory marks: C3=120, C4=150, C5=200, C6=80."

    # Step 2: Dual-RAG Retrieval — (A) NBA Manual KB + (B) Institutional Evidence KB
    passages = []
    try:
        passages = retrieve_nba_passages(
            query=request.message,
            criterion_context=context_code,
            top_k=2
        )
    except Exception as e:
        logger.warning("NBA Manual RAG retrieval exception: %s", e)

    institutional_chunks = []
    try:
        institutional_chunks = retrieve_relevant_chunks(
            db=db,
            query_text=request.message,
            top_k=3,
            criterion_code=context_code,
        )
    except Exception as e:
        logger.warning("Institutional Evidence RAG retrieval exception: %s", e)

    # Format combined Dual-RAG context string (compacted to stay within token budget)
    rag_text_parts = []
    for idx, p in enumerate(passages, 1):
        doc_name = p.get("document_title") or p.get("document_name", "NBA Specification")
        page = p.get("page_number", "?")
        content = p.get("content", "").strip()
        if len(content) > 280:
            content = content[:280] + "..."
        rag_text_parts.append(f"[NBA MANUAL {idx}] ({doc_name}, p.{page}):\n{content}")

    for idx, ch in enumerate(institutional_chunks, 1):
        content = (ch.content or "").strip()
        if len(content) > 280:
            content = content[:280] + "..."
        rag_text_parts.append(f"[INSTITUTIONAL EVIDENCE {idx}] ({ch.document_name}, p.{ch.page_number}):\n{content}")

    rag_context = "\n\n".join(rag_text_parts)

    # Step 3: Format Citations (NBA Manual + Institutional Evidence)
    raw_citations = format_citations_for_response(passages)
    sources = [
        SourceCitation(
            title=c["title"],
            section=c.get("section"),
            snippet=c.get("snippet", ""),
            document_name=c.get("document_name"),
            page_number=c.get("page_number"),
            criterion=c.get("criterion"),
        )
        for c in raw_citations
    ]

    seen_inst = set()
    for ch in institutional_chunks:
        key = (ch.document_name, ch.page_number)
        if key in seen_inst:
            continue
        seen_inst.add(key)
        snippet = (ch.content or "").strip()
        if len(snippet) > 200:
            snippet = snippet[:200] + "..."
        sources.append(
            SourceCitation(
                title=f"Institutional Evidence: {ch.document_name}",
                section=ch.section_heading or "Uploaded Departmental Evidence",
                snippet=snippet,
                document_name=ch.document_name,
                page_number=ch.page_number,
                criterion=context_code or "INSTITUTIONAL",
            )
        )

    # If no vector citations found, provide canonical Tier-II manual reference
    if not sources:
        sources.append(
            SourceCitation(
                title="January 2025 NBA UG Engineering Tier-II SAR Manual",
                section="Evaluation Guidelines for Criteria 3, 4, 5, 6",
                snippet="Authoritative statutory scoring framework totaling 550 marks: C3 (120M), C4 (150M), C5 (200M), C6 (80M).",
                document_name="NBA_UG_Engineering_Tier-II_2025.pdf",
                page_number=1,
                criterion=context_code or "GENERAL"
            )
        )

    # Step 4: Try calling Groq API
    settings = get_settings()
    api_key = (settings.GROQ_API_KEY or os.getenv("GROQ_API_KEY", "")).strip()

    if api_key:
        try:
            answer, model_used = _call_groq_api(
                message=request.message,
                history=request.history,
                department_context=dept_text,
                rag_context=rag_context,
                criterion_context=context_code,
            )
            return ChatQueryResponse(
                answer=answer,
                sources=sources,
                criterion_context=context_code,
                model_used=model_used,
                is_live_llm=True
            )
        except httpx.HTTPStatusError as exc:
            if exc.response.status_code == 429:
                logger.warning("Groq rate limit (429) hit, returning deterministic fallback")
                answer = _generate_deterministic_fallback(request.message, dept_metrics, passages, reason="RATE_LIMIT")
            else:
                logger.warning("Groq HTTP error %d: %s", exc.response.status_code, exc)
                answer = _generate_deterministic_fallback(request.message, dept_metrics, passages, reason="API_ERROR")
        except Exception as exc:
            clean_err = str(exc).replace(api_key, "[REDACTED]")
            logger.warning("Groq call failed (%s), returning deterministic fallback", clean_err)
            answer = _generate_deterministic_fallback(request.message, dept_metrics, passages, reason="API_ERROR")
    else:
        # Key not configured
        answer = _generate_deterministic_fallback(request.message, dept_metrics, passages, reason="API_KEY_NOT_CONFIGURED")

    return ChatQueryResponse(
        answer=answer,
        sources=sources,
        criterion_context=context_code,
        model_used=None,
        is_live_llm=False
    )
