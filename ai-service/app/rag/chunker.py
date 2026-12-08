"""
Chunking module for NBA accreditation RAG pipeline.
Chunks extracted text while preserving document, criterion, and page metadata.
"""

import re
from typing import Any, Dict, List, Optional


def determine_criterion_from_filename(filename: str) -> Optional[str]:
    """Identify the NBA criterion code from filename or content."""
    fn = filename.upper()
    if "C3" in fn or "CRITERION 3" in fn or "COURSE OUTCOME" in fn:
        return "C3"
    if "C4" in fn or "CRITERION 4" in fn or "STUDENTS" in fn or "STUDENT PERFORMANCE" in fn:
        return "C4"
    if "C5" in fn or "CRITERION 5" in fn or "FACULTY INFORMATION" in fn:
        return "C5"
    if "C6" in fn or "CRITERION 6" in fn or "FACILITIES" in fn:
        return "C6"
    return "GENERAL"


def chunk_document_pages(
    pages: List[Dict[str, Any]],
    document_name: str,
    document_title: Optional[str] = None,
    criterion: Optional[str] = None,
    chunk_size: int = 700,
    chunk_overlap: int = 120,
) -> List[Dict[str, Any]]:
    """
    Split document pages into overlapping chunks with full metadata preservation.
    """
    detected_criterion = criterion or determine_criterion_from_filename(document_name)
    title = document_title or document_name.replace("_", " ").replace(".pdf", "").replace(".md", "")
    all_chunks: List[Dict[str, Any]] = []
    global_chunk_idx = 0

    for page_dict in pages:
        page_num = page_dict.get("page_number", 1)
        raw_text = page_dict.get("text", "")
        if not raw_text.strip():
            continue

        # Split into paragraphs/sections
        paragraphs = [p.strip() for p in raw_text.split("\n\n") if p.strip()]
        
        current_chunk = ""
        current_heading = ""

        for para in paragraphs:
            # Check for heading lines (starts with #, or all uppercase, or numeric prefix like 3.1, 4.2)
            if re.match(r"^(#+|[0-9]+\.[0-9]+|[A-Z\s]{4,}:)", para):
                current_heading = para.split("\n")[0][:80].strip("# ").strip()

            if len(current_chunk) + len(para) > chunk_size and current_chunk:
                global_chunk_idx += 1
                chunk_id = f"{document_name}-p{page_num}-c{global_chunk_idx}"
                all_chunks.append({
                    "chunk_id": chunk_id,
                    "document_name": document_name,
                    "document_title": title,
                    "page_number": page_num,
                    "section_heading": current_heading or f"Page {page_num}",
                    "criterion": detected_criterion,
                    "content": current_chunk.strip(),
                })
                # Keep overlap from the end of current_chunk
                current_chunk = current_chunk[-chunk_overlap:] + " " + para
            else:
                current_chunk = (current_chunk + "\n\n" + para).strip() if current_chunk else para

        if current_chunk.strip():
            global_chunk_idx += 1
            chunk_id = f"{document_name}-p{page_num}-c{global_chunk_idx}"
            all_chunks.append({
                "chunk_id": chunk_id,
                "document_name": document_name,
                "document_title": title,
                "page_number": page_num,
                "section_heading": current_heading or f"Page {page_num}",
                "criterion": detected_criterion,
                "content": current_chunk.strip(),
            })

    return all_chunks
