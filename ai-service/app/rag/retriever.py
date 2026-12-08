"""
RAG Retriever module for NBA accreditation queries.
Provides high-level retrieval and citation formatting functions.
"""

from typing import Any, Dict, List, Optional
from app.rag.vector_store import get_vector_store
import logging

logger = logging.getLogger(__name__)


def retrieve_nba_passages(
    query: str,
    criterion_context: Optional[str] = None,
    top_k: int = 4
) -> List[Dict[str, Any]]:
    """
    Retrieve top-k relevant NBA passages from ChromaDB.

    Args:
        query: User query string
        criterion_context: Optional criterion code (e.g. 'C3', 'CRITERION_3', 'C4')
        top_k: Number of passages to return

    Returns:
        List of passage dictionaries with document_name, page_number,
        section_heading, criterion, content, and similarity_score.
    """
    store = get_vector_store()
    if store.count() == 0:
        logger.warning("Vector store is empty. Please run document ingestion.")
        return []

    # Normalize criterion
    crit = None
    if criterion_context:
        c_clean = criterion_context.upper().replace("CRITERION_", "C").replace("CRITERION", "C").strip()
        if c_clean in ("C3", "C4", "C5", "C6"):
            crit = c_clean

    return store.query(query_text=query, n_results=top_k, criterion_filter=crit)


def format_citations_for_response(passages: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Convert passages into user-facing citations.
    """
    citations = []
    seen = set()

    for p in passages:
        title = p.get("document_title") or p.get("document_name", "NBA Specification")
        page = p.get("page_number", 1)
        sec = p.get("section_heading") or ""
        key = (title, page, sec)
        if key in seen:
            continue
        seen.add(key)

        snippet = p.get("content", "").strip()
        if len(snippet) > 220:
            snippet = snippet[:220] + "..."

        citations.append({
            "title": f"{title} (Page {page})" if page else title,
            "section": sec or f"Criterion {p.get('criterion', '')}",
            "snippet": snippet,
            "document_name": p.get("document_name"),
            "page_number": page,
            "criterion": p.get("criterion"),
        })

    return citations
