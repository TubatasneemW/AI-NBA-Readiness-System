"""
Text extraction module for NBA accreditation documents.
Supports PDF (via pypdf), Markdown, and plain text files.
"""

from pathlib import Path
from typing import Dict, List, Any
import pypdf
import logging

logger = logging.getLogger(__name__)


def extract_pages_from_file(file_path: str | Path) -> List[Dict[str, Any]]:
    """
    Extract text page by page from a file.
    Returns a list of dicts: [{"page_number": int, "text": str}]
    """
    path = Path(file_path)
    if not path.exists():
        raise FileNotFoundError(f"File not found: {file_path}")

    suffix = path.suffix.lower()
    pages: List[Dict[str, Any]] = []

    if suffix == ".pdf":
        try:
            reader = pypdf.PdfReader(str(path))
            for idx, page in enumerate(reader.pages, start=1):
                extracted = page.extract_text() or ""
                cleaned = extracted.strip()
                if cleaned:
                    pages.append({"page_number": idx, "text": cleaned})
        except Exception as e:
            logger.error("Error extracting PDF %s: %s", path.name, e)
            raise

    elif suffix in (".md", ".txt", ".json"):
        try:
            with open(path, "r", encoding="utf-8", errors="ignore") as f:
                content = f.read().strip()
                if content:
                    # Markdown / text files treated as single or multi-section documents
                    pages.append({"page_number": 1, "text": content})
        except Exception as e:
            logger.error("Error reading file %s: %s", path.name, e)
            raise
    else:
        logger.warning("Unsupported file type: %s", suffix)

    return pages
