"""
Document Loader and Ingestion module for NBA research documents.
Reads all authoritative research documents in docs/research/ and nba_documents/,
extracts pages, chunks them, and indexes them into ChromaDB.
"""

from pathlib import Path
from typing import Dict, List, Any
import logging

from app.rag.text_extractor import extract_pages_from_file
from app.rag.chunker import chunk_document_pages
from app.rag.vector_store import get_vector_store

logger = logging.getLogger(__name__)

# Search paths for authoritative research documentation
DOC_DIRECTORIES = [
    Path("docs/research").resolve(),
    Path("project/docs/research").resolve(),
]


def ingest_research_documents(force_reindex: bool = False) -> Dict[str, Any]:
    """
    Ingest all research specifications and NBA manual documents into ChromaDB.

    Returns:
        Summary dict of ingested documents and chunk count.
    """
    store = get_vector_store()
    current_count = store.count()

    if current_count > 0 and not force_reindex:
        logger.info("ChromaDB already contains %d chunks. Skipping reindex.", current_count)
        return {
            "status": "already_indexed",
            "total_chunks": current_count,
            "reindexed": False
        }

    if force_reindex and current_count > 0:
        logger.info("Force reindex requested. Clearing existing vector store...")
        store.clear()

    ingested_files = []
    total_chunks = 0

    for doc_dir in DOC_DIRECTORIES:
        if not doc_dir.exists():
            continue

        for file_path in doc_dir.iterdir():
            if not file_path.is_file():
                continue
            if file_path.suffix.lower() not in (".pdf", ".md", ".txt"):
                continue

            try:
                pages = extract_pages_from_file(file_path)
                if not pages:
                    continue

                chunks = chunk_document_pages(
                    pages=pages,
                    document_name=file_path.name,
                )
                if chunks:
                    added = store.add_chunks(chunks)
                    total_chunks += added
                    ingested_files.append({
                        "file_name": file_path.name,
                        "pages": len(pages),
                        "chunks": added
                    })
                    logger.info("Ingested %s: %d pages, %d chunks", file_path.name, len(pages), added)
            except Exception as e:
                logger.error("Failed to ingest %s: %s", file_path.name, e)

    return {
        "status": "success",
        "ingested_files": ingested_files,
        "total_chunks": store.count(),
        "reindexed": True
    }


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    print("Ingesting authoritative NBA documentation into ChromaDB...")
    result = ingest_research_documents(force_reindex=True)
    print("Ingestion result:", result)
