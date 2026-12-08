"""
ChromaDB Vector Store wrapper for NBA Accreditation RAG.
Persists vectors locally in data/chroma_db with metadata filtering.
"""

from pathlib import Path
from typing import Any, Dict, List, Optional
import chromadb
from chromadb.config import Settings
import logging

logger = logging.getLogger(__name__)

# Default persistent directory for ChromaDB
DEFAULT_CHROMA_PATH = Path("data/chroma_db").resolve()
COLLECTION_NAME = "nba_tier2_research_kb"


class NBAVectorStore:
    """Manages the persistent ChromaDB collection for NBA accreditation manual passages."""

    def __init__(self, persist_directory: Optional[Path | str] = None):
        if persist_directory is None:
            self.persist_directory = DEFAULT_CHROMA_PATH
        else:
            self.persist_directory = Path(persist_directory).resolve()

        self.persist_directory.mkdir(parents=True, exist_ok=True)
        self.client = chromadb.PersistentClient(
            path=str(self.persist_directory),
            settings=Settings(anonymized_telemetry=False)
        )
        self.collection = self.client.get_or_create_collection(
            name=COLLECTION_NAME,
            metadata={"description": "January 2025 NBA UG Engineering Tier-II SAR Manual & Research Specs"}
        )

    def count(self) -> int:
        """Return total number of chunks stored."""
        return self.collection.count()

    def add_chunks(self, chunks: List[Dict[str, Any]]) -> int:
        """
        Add chunks with metadata to ChromaDB.
        Avoids duplicates by chunk_id.
        """
        if not chunks:
            return 0

        documents = []
        metadatas = []
        ids = []

        for c in chunks:
            cid = c.get("chunk_id")
            content = c.get("content", "")
            if not cid or not content.strip():
                continue

            ids.append(cid)
            documents.append(content)
            metadatas.append({
                "document_name": str(c.get("document_name", "")),
                "document_title": str(c.get("document_title", "")),
                "page_number": int(c.get("page_number", 1)),
                "section_heading": str(c.get("section_heading", "")),
                "criterion": str(c.get("criterion", "GENERAL")),
            })

        if ids:
            self.collection.upsert(
                ids=ids,
                documents=documents,
                metadatas=metadatas
            )
            logger.info("Upserted %d chunks into ChromaDB (%s)", len(ids), COLLECTION_NAME)

        return len(ids)

    def query(
        self,
        query_text: str,
        n_results: int = 4,
        criterion_filter: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        """
        Query vector store for semantically similar passages.
        Optionally filter by criterion (e.g. 'C3', 'C4', 'C5', 'C6').
        """
        if not query_text.strip() or self.count() == 0:
            return []

        where_clause = None
        if criterion_filter:
            crit = criterion_filter.upper().strip()
            if crit in ("C3", "C4", "C5", "C6"):
                where_clause = {"criterion": crit}

        try:
            results = self.collection.query(
                query_texts=[query_text],
                n_results=min(n_results, self.count()),
                where=where_clause
            )
        except Exception as e:
            logger.warning("Filtered query failed (%s), querying without filter: %s", where_clause, e)
            results = self.collection.query(
                query_texts=[query_text],
                n_results=min(n_results, self.count())
            )

        passages = []
        docs = results.get("documents", [[]])[0]
        metas = results.get("metadatas", [[]])[0]
        ids = results.get("ids", [[]])[0]
        distances = results.get("distances", [[]])[0] if "distances" in results else []

        for idx, doc in enumerate(docs):
            meta = metas[idx] if idx < len(metas) else {}
            dist = distances[idx] if idx < len(distances) else None
            # Convert cosine distance to similarity score
            sim = round(1.0 - (dist / 2.0), 3) if dist is not None else None

            passages.append({
                "chunk_id": ids[idx] if idx < len(ids) else f"chunk-{idx}",
                "document_name": meta.get("document_name", "NBA Manual"),
                "document_title": meta.get("document_title", "NBA Manual"),
                "page_number": meta.get("page_number", 1),
                "section_heading": meta.get("section_heading", ""),
                "criterion": meta.get("criterion", "GENERAL"),
                "content": doc,
                "similarity_score": sim,
            })

        return passages

    def clear(self) -> None:
        """Clear all entries from collection."""
        self.client.delete_collection(COLLECTION_NAME)
        self.collection = self.client.get_or_create_collection(
            name=COLLECTION_NAME,
            metadata={"description": "January 2025 NBA UG Engineering Tier-II SAR Manual & Research Specs"}
        )


_global_vector_store: Optional[NBAVectorStore] = None


def get_vector_store() -> NBAVectorStore:
    """Singleton getter for the NBAVectorStore."""
    global _global_vector_store
    if _global_vector_store is None:
        _global_vector_store = NBAVectorStore()
    return _global_vector_store
