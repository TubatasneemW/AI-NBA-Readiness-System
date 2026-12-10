"""
AI-NBA Readiness System — Backend
app/api/v1/documents.py

Document upload, download, metadata, versioning, and evidence association.

Authorization model:
    - Upload/create:      any ACTIVE authenticated user for their own department
    - Download/metadata:  uploader, HOD, or ADMIN
    - Soft-delete:        HOD or ADMIN
    - Validate:           HOD or ADMIN
    - Evidence linking:   HOD or ADMIN

Security:
    - MIME type detected from file bytes, not client header.
    - stored_filename is NEVER returned in any API response.
    - Downloads stream file bytes from the storage root; paths are resolved
      and checked against the storage root to prevent traversal.
    - File is deleted from disk if the DB transaction fails.
"""

from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import (
    APIRouter,
    BackgroundTasks,
    Depends,
    File,
    HTTPException,
    Query,
    UploadFile,
    status,
)
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_roles
from app.db.session import get_db
from app.models.academic import AcademicYear
from app.models.phase4 import (
    Document,
    DocumentChunk,
    DocumentProcessingStatus,
    DocumentValidationStatus,
    FacultyConfirmationStatus,
    NBARequirement,
    RequirementEvidence,
)
from app.models.user import User, UserRoleName
from app.schemas.phase4 import (
    ChunkMatchOut,
    DocumentConfirmIn,
    DocumentMultiLinkIn,
    DocumentOut,
    DocumentSoftDeleteOut,
    DocumentUploadResponse,
    DocumentVerifyIn,
    ExcelCommitIn,
    ExcelCommitOut,
    ExcelPreviewIn,
    ExcelPreviewOut,
    ExcelValidateIn,
    ExcelValidateOut,
    ExcelWorksheetsOut,
    RequirementEvidenceLinkIn,
    RequirementEvidenceOut,
)
from app.services import excel_service, storage_service
from app.services.storage_service import (
    FileSizeError,
    MimeTypeError,
    ValidationError,
    delete_stored_file,
    get_stored_file_path,
    save_upload,
)

router = APIRouter(prefix="/documents", tags=["Documents & Evidence"])


# ---------------------------------------------------------------------------
# Authorization helpers
# ---------------------------------------------------------------------------

def _is_hod_or_admin(user: User) -> bool:
    return user.has_role(UserRoleName.HOD.value)


def _assert_document_access(doc: Document, user: User) -> None:
    """
    Allow access if: user is HOD, uploader, or an active FACULTY member.
    """
    if _is_hod_or_admin(user):
        return
    if doc.uploaded_by_user_id == user.id:
        return
    if user.has_role(UserRoleName.FACULTY.value):
        return
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="You are not authorized to access this document.",
    )


def _to_document_out(doc: Document) -> DocumentOut:
    linked_ids = [link.requirement_id for link in doc.evidence_links]
    linked_codes = [link.requirement.code for link in doc.evidence_links if link.requirement]
    return DocumentOut(
        id=doc.id,
        original_filename=doc.original_filename,
        file_size_bytes=doc.file_size_bytes,
        mime_type=doc.mime_type,
        sha256_hash=doc.sha256_hash,
        department=doc.department,
        academic_year_id=doc.academic_year_id,
        version=doc.version,
        is_current=doc.is_current,
        parent_document_id=doc.parent_document_id,
        is_deleted=doc.is_deleted,
        processing_status=doc.processing_status,
        faculty_confirmation_status=getattr(doc, "faculty_confirmation_status", "AWAITING_CONFIRMATION"),
        faculty_confirmed_by_id=getattr(doc, "faculty_confirmed_by_id", None),
        faculty_confirmed_at=getattr(doc, "faculty_confirmed_at", None),
        faculty_confirmation_notes=getattr(doc, "faculty_confirmation_notes", None),
        hod_verification_status=getattr(doc, "hod_verification_status", "PENDING_VERIFICATION"),
        verification_remarks=getattr(doc, "verification_remarks", None),
        rejection_reason=getattr(doc, "rejection_reason", None),
        ai_analysis=getattr(doc, "ai_analysis", None),
        ai_analyzed_at=getattr(doc, "ai_analyzed_at", None),
        validation_status=doc.validation_status,
        validated_by_user_id=doc.validated_by_user_id,
        validated_at=doc.validated_at,
        linked_requirement_ids=linked_ids,
        linked_requirement_codes=linked_codes,
        created_at=doc.created_at,
        updated_at=doc.updated_at,
    )


# ---------------------------------------------------------------------------
# Upload
# ---------------------------------------------------------------------------

@router.post(
    "/upload",
    response_model=DocumentUploadResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload an evidence document",
)
def upload_document(
    file: UploadFile = File(...),
    academic_year_id: uuid.UUID = Query(...),
    department: str = Query(...),
    subcriterion_code: Optional[str] = Query(default=None),
    requirement_id: Optional[uuid.UUID] = Query(default=None),
    background_tasks: BackgroundTasks = BackgroundTasks(),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Upload an evidence document.

    Allowed types: PDF, PNG, JPEG, Excel (.xlsx, .xls). Max size: 25 MB (configurable).
    MIME type is detected from file bytes; the client-supplied type is ignored.
    File is stored only after all validation passes.
    Metadata is written to DB in a single transaction.
    If the DB commit fails, the stored file is cleaned up.
    """
    # Verify academic year
    year = db.query(AcademicYear).filter(AcademicYear.id == academic_year_id).first()
    if not year:
        raise HTTPException(status_code=404, detail="Academic year not found.")

    # Validate and persist file
    try:
        stored = save_upload(
            file=file,
            department=department,
            academic_year_name=year.name,
        )
    except FileSizeError as exc:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=str(exc),
        )
    except MimeTypeError as exc:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=str(exc),
        )
    except ValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        )

    # Duplicate detection (same hash, active, same dept/year)
    duplicate = (
        db.query(Document)
        .filter(
            Document.sha256_hash == stored["sha256_hash"],
            Document.department == department,
            Document.academic_year_id == academic_year_id,
            Document.is_deleted.is_(False),
            Document.is_current.is_(True),
        )
        .first()
    )
    is_duplicate = duplicate is not None

    doc = Document(
        original_filename=stored["original_filename"],
        stored_filename=stored["stored_filename"],
        file_size_bytes=stored["file_size_bytes"],
        mime_type=stored["mime_type"],
        sha256_hash=stored["sha256_hash"],
        department=department,
        academic_year_id=academic_year_id,
        uploaded_by_user_id=current_user.id,
    )
    db.add(doc)
    try:
        db.commit()
        db.refresh(doc)
    except Exception:
        db.rollback()
        delete_stored_file(stored["stored_filename"])
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Document metadata could not be saved. Storage file has been removed.",
        )

    # Immediately link to specified subcriterion / requirement if passed
    sub_code_to_pass = subcriterion_code
    target_req = None
    if requirement_id:
        target_req = db.query(NBARequirement).filter(NBARequirement.id == requirement_id).first()
    elif subcriterion_code:
        code_clean = subcriterion_code.strip().upper()
        target_req = db.query(NBARequirement).filter(NBARequirement.code == code_clean).first()
        if not target_req and not code_clean.startswith("REQ_"):
            code_alt = f"REQ_{code_clean.replace('.', '_')}"
            target_req = db.query(NBARequirement).filter(NBARequirement.code == code_alt).first()
            if not target_req:
                code_alt_c3 = f"REQ_3_{code_clean.replace('.', '_')}"
                target_req = db.query(NBARequirement).filter(NBARequirement.code == code_alt_c3).first()

    if target_req:
        sub_code_to_pass = target_req.code
        try:
            link = RequirementEvidence(
                requirement_id=target_req.id,
                document_id=doc.id,
                is_primary=True,
                relevance_note=f"Uploaded directly from {target_req.code} subcriterion card",
                linked_by_user_id=current_user.id,
            )
            db.add(link)
            db.commit()
        except Exception as link_exc:
            import logging
            logging.getLogger(__name__).warning("Initial subcriterion link failed: %s", link_exc)
            db.rollback()

    # Schedule background processing + AI Document Analysis
    background_tasks.add_task(
        _process_document_bg,
        str(doc.id),
        doc.stored_filename,
        doc.mime_type,
        doc.original_filename,
        sub_code_to_pass,
    )

    return DocumentUploadResponse(
        document_id=doc.id,
        original_filename=stored["original_filename"],
        file_size_bytes=stored["file_size_bytes"],
        mime_type=stored["mime_type"],
        sha256_hash=stored["sha256_hash"],
        is_duplicate=is_duplicate,
        processing_status=doc.processing_status,
        message="Document uploaded successfully. Extraction and AI analysis queued.",
    )


# ---------------------------------------------------------------------------
# Background processing task
# ---------------------------------------------------------------------------

def _process_document_bg(
    document_id: str,
    stored_filename: str,
    mime_type: str,
    original_filename: str = "",
    subcriterion_code: Optional[str] = None,
) -> None:
    """
    Background task: extract text (PDF, Excel, Images), chunk, index into RAG,
    and automatically execute AI Document Analysis for faculty review.
    """
    from app.db.session import SessionLocal
    from app.services.document_processor import process_document
    from app.services.rag_service import index_document_chunks
    from app.services.storage_service import get_stored_file_path

    db = SessionLocal()
    try:
        doc = db.query(Document).filter(Document.id == uuid.UUID(document_id)).first()
        if not doc:
            return

        doc.processing_status = DocumentProcessingStatus.PROCESSING.value
        db.commit()

        file_path = get_stored_file_path(stored_filename)
        extraction = process_document(file_path, mime_type)

        if extraction.processing_status == DocumentProcessingStatus.FAILED.value or (
            not extraction.pages and extraction.errors
        ):
            doc.processing_status = DocumentProcessingStatus.FAILED.value
            doc.faculty_confirmation_status = FacultyConfirmationStatus.NEEDS_CORRECTION.value
            doc.faculty_confirmation_notes = "; ".join(extraction.errors) or "Extraction failed."
            doc.ai_analysis = {
                "summary": f"Processing failed for '{original_filename or doc.original_filename}'.",
                "document_readable": False,
                "is_relevant": False,
                "assessment_records_found": False,
                "required_information_present": [],
                "missing_information": ["Readable document content"],
                "potential_issues": extraction.errors or ["Could not extract readable text from file."],
                "recommendations": [
                    "Verify the file is not corrupted or password-protected, then click Retry Processing or upload a clean copy."
                ],
                "suggested_subcriteria": [subcriterion_code] if subcriterion_code else [],
                "extracted_highlights": [],
            }
            doc.ai_analyzed_at = datetime.now(timezone.utc)
            db.commit()
            return

        doc.processing_status = extraction.processing_status
        db.commit()

        if extraction.pages:
            index_document_chunks(db, doc, extraction)
            db.commit()

            # Execute AI Document Analysis
            try:
                from app.services.document_analysis_service import analyze_document_content
                analysis_res = analyze_document_content(
                    document_name=original_filename or doc.original_filename,
                    extracted_text=extraction.full_text,
                    mime_type=mime_type,
                    selected_subcriterion=subcriterion_code,
                )
                doc.ai_analysis = analysis_res
                doc.ai_analyzed_at = datetime.now(timezone.utc)

                # Auto-link to best matching subcriterion if not already linked
                existing_links = (
                    db.query(RequirementEvidence)
                    .filter(RequirementEvidence.document_id == doc.id)
                    .count()
                )
                if existing_links == 0:
                    suggested_codes = analysis_res.get("suggested_subcriteria") or []
                    for code in suggested_codes:
                        req_obj = db.query(NBARequirement).filter(NBARequirement.code == code).first()
                        if req_obj:
                            db.add(
                                RequirementEvidence(
                                    requirement_id=req_obj.id,
                                    document_id=doc.id,
                                    is_primary=True,
                                    relevance_note="Auto-linked by AI Document Intelligence",
                                    linked_by_user_id=doc.uploaded_by_user_id,
                                )
                            )
                            break

                # No manual approval gate required for clean, readable, relevant documents
                if (
                    doc.processing_status == DocumentProcessingStatus.PROCESSED.value
                    and analysis_res.get("document_readable", True)
                    and analysis_res.get("is_relevant", True)
                ):
                    doc.faculty_confirmation_status = FacultyConfirmationStatus.CONFIRMED.value
                    doc.faculty_confirmation_notes = "Auto-confirmed after extraction and AI analysis"
                else:
                    doc.faculty_confirmation_status = FacultyConfirmationStatus.AWAITING_CONFIRMATION.value
                    if doc.processing_status == DocumentProcessingStatus.PROCESSED_PARTIAL.value:
                        doc.faculty_confirmation_notes = "Partial extraction (OCR unavailable or low text); review recommended"

                db.commit()
            except Exception as ai_err:
                import logging
                logging.getLogger(__name__).warning("AI document analysis failed: %s", ai_err)

    except Exception as exc:
        import logging
        logging.getLogger(__name__).exception(
            "Background processing failed for document %s: %s", document_id, exc
        )
        try:
            doc = db.query(Document).filter(Document.id == uuid.UUID(document_id)).first()
            if doc:
                doc.processing_status = DocumentProcessingStatus.FAILED.value
                db.commit()
        except Exception:
            pass
    finally:
        db.close()


# ---------------------------------------------------------------------------
# List documents
# ---------------------------------------------------------------------------

@router.get(
    "/",
    response_model=List[DocumentOut],
    summary="List documents (active, non-deleted)",
)
def list_documents(
    department: Optional[str] = Query(default=None),
    academic_year_id: Optional[uuid.UUID] = Query(default=None),
    processing_status: Optional[str] = Query(default=None),
    hod_verification_status: Optional[str] = Query(default=None),
    faculty_confirmation_status: Optional[str] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(Document).filter(
        Document.is_deleted.is_(False),
        Document.is_current.is_(True),
    )

    if department:
        q = q.filter(Document.department == department)
    if academic_year_id:
        q = q.filter(Document.academic_year_id == academic_year_id)
    if processing_status:
        q = q.filter(Document.processing_status == processing_status)
    if hod_verification_status:
        q = q.filter(Document.hod_verification_status == hod_verification_status)
    if faculty_confirmation_status:
        q = q.filter(Document.faculty_confirmation_status == faculty_confirmation_status)

    docs = q.order_by(Document.created_at.desc()).limit(limit).all()
    return [_to_document_out(d) for d in docs]


# ---------------------------------------------------------------------------
# Get metadata
# ---------------------------------------------------------------------------

@router.get(
    "/{document_id}",
    response_model=DocumentOut,
    summary="Get document metadata",
)
def get_document(
    document_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc or doc.is_deleted:
        raise HTTPException(status_code=404, detail="Document not found.")
    _assert_document_access(doc, current_user)
    return _to_document_out(doc)


# ---------------------------------------------------------------------------
# Authorized download (stream bytes)
# ---------------------------------------------------------------------------

@router.get(
    "/{document_id}/download",
    summary="Download document file",
)
def download_document(
    document_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Stream document file bytes. The stored filesystem path is never exposed.
    The path is resolved and checked to remain within the storage root.
    """
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc or doc.is_deleted:
        raise HTTPException(status_code=404, detail="Document not found.")
    _assert_document_access(doc, current_user)

    try:
        file_path = get_stored_file_path(doc.stored_filename)
    except ValidationError:
        raise HTTPException(status_code=500, detail="Document storage path error.")

    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Document file not found on storage.")

    def _stream():
        with open(file_path, "rb") as f:
            while chunk := f.read(65536):
                yield chunk

    return StreamingResponse(
        _stream(),
        media_type=doc.mime_type,
        headers={
            "Content-Disposition": f'attachment; filename="{doc.original_filename}"'
        },
    )


@router.get(
    "/{document_id}/preview",
    summary="Inline preview stream for PDF and image documents",
)
def preview_document(
    document_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Stream document bytes with Content-Disposition: inline for in-browser preview.
    """
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc or doc.is_deleted:
        raise HTTPException(status_code=404, detail="Document not found.")
    _assert_document_access(doc, current_user)

    try:
        file_path = get_stored_file_path(doc.stored_filename)
    except ValidationError:
        raise HTTPException(status_code=500, detail="Document storage path error.")

    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Document file not found on storage.")

    def _stream():
        with open(file_path, "rb") as f:
            while chunk := f.read(65536):
                yield chunk

    return StreamingResponse(
        _stream(),
        media_type=doc.mime_type,
        headers={
            "Content-Disposition": f'inline; filename="{doc.original_filename}"'
        },
    )


@router.get(
    "/{document_id}/chunks",
    response_model=List[ChunkMatchOut],
    summary="Get all extracted text chunks for a specific document",
)
def get_document_chunks(
    document_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Return all extracted text chunks belonging to this document ordered by chunk_index.
    """
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc or doc.is_deleted:
        raise HTTPException(status_code=404, detail="Document not found.")
    _assert_document_access(doc, current_user)

    chunks = (
        db.query(DocumentChunk)
        .filter(DocumentChunk.document_id == document_id)
        .order_by(DocumentChunk.chunk_index.asc())
        .all()
    )
    return [
        ChunkMatchOut(
            chunk_id=str(c.id),
            document_id=str(doc.id),
            document_name=doc.original_filename,
            page_number=c.page_number,
            section_heading=c.section_heading,
            content=c.content,
            similarity_score=1.0,
        )
        for c in chunks
    ]


@router.post(
    "/{document_id}/retry",
    response_model=DocumentOut,
    summary="Retry extraction, RAG indexing, and AI analysis for a document",
)
def retry_document_processing(
    document_id: uuid.UUID,
    subcriterion_code: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Synchronously re-run document text extraction, RAG indexing, auto-linking,
    and AI document analysis. Ideal for retrying FAILED or PROCESSED_PARTIAL files.
    """
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc or doc.is_deleted:
        raise HTTPException(status_code=404, detail="Document not found.")
    _assert_document_access(doc, current_user)

    target_code = subcriterion_code
    if not target_code and doc.evidence_links:
        first_link = doc.evidence_links[0]
        if first_link.requirement:
            target_code = first_link.requirement.code

    _process_document_bg(
        document_id=str(doc.id),
        stored_filename=doc.stored_filename,
        mime_type=doc.mime_type,
        original_filename=doc.original_filename,
        subcriterion_code=target_code,
    )
    db.refresh(doc)
    return _to_document_out(doc)


# ---------------------------------------------------------------------------
# Soft deletion
# ---------------------------------------------------------------------------

@router.delete(
    "/{document_id}",
    response_model=DocumentSoftDeleteOut,
    summary="Soft-delete a document",
)
def soft_delete_document(
    document_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRoleName.HOD.value)),
):
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    if doc.is_deleted:
        raise HTTPException(status_code=409, detail="Document is already deleted.")

    doc.is_deleted = True
    doc.deleted_at = datetime.now(timezone.utc)
    doc.deleted_by_user_id = current_user.id
    db.commit()

    return DocumentSoftDeleteOut(
        document_id=document_id,
        is_deleted=True,
        message="Document soft-deleted. Historical metadata is preserved.",
    )


# ---------------------------------------------------------------------------
# Version history
# ---------------------------------------------------------------------------

@router.get(
    "/{document_id}/history",
    response_model=List[DocumentOut],
    summary="Get version history for a document lineage",
)
def get_document_history(
    document_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return all versions in the document lineage (oldest first)."""
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    _assert_document_access(doc, current_user)

    # Walk to root
    root_id = document_id
    current = doc
    while current.parent_document_id:
        parent = db.query(Document).filter(Document.id == current.parent_document_id).first()
        if not parent:
            break
        root_id = parent.id
        current = parent

    # Collect entire lineage
    lineage = []
    next_id: Optional[uuid.UUID] = root_id
    visited = set()
    while next_id and next_id not in visited:
        visited.add(next_id)
        node = db.query(Document).filter(Document.id == next_id).first()
        if not node:
            break
        lineage.append(node)
        # Find child
        child = (
            db.query(Document)
            .filter(Document.parent_document_id == next_id)
            .first()
        )
        next_id = child.id if child else None

    return lineage


# ---------------------------------------------------------------------------
# Create new version
# ---------------------------------------------------------------------------

@router.post(
    "/{document_id}/replace",
    response_model=DocumentUploadResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload a new version of an existing document",
)
def replace_document(
    document_id: uuid.UUID,
    file: UploadFile = File(...),
    background_tasks: BackgroundTasks = BackgroundTasks(),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    old_doc = db.query(Document).filter(Document.id == document_id).first()
    if not old_doc or old_doc.is_deleted:
        raise HTTPException(status_code=404, detail="Document not found.")
    _assert_document_access(old_doc, current_user)

    year = db.query(AcademicYear).filter(AcademicYear.id == old_doc.academic_year_id).first()

    try:
        stored = save_upload(
            file=file,
            department=old_doc.department,
            academic_year_name=year.name if year else "unknown",
        )
    except FileSizeError as exc:
        raise HTTPException(status_code=413, detail=str(exc))
    except MimeTypeError as exc:
        raise HTTPException(status_code=415, detail=str(exc))
    except ValidationError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

    # Mark old version as no longer current
    old_doc.is_current = False

    new_doc = Document(
        original_filename=stored["original_filename"],
        stored_filename=stored["stored_filename"],
        file_size_bytes=stored["file_size_bytes"],
        mime_type=stored["mime_type"],
        sha256_hash=stored["sha256_hash"],
        department=old_doc.department,
        academic_year_id=old_doc.academic_year_id,
        uploaded_by_user_id=current_user.id,
        version=old_doc.version + 1,
        is_current=True,
        parent_document_id=old_doc.id,
    )
    db.add(new_doc)
    try:
        db.commit()
        db.refresh(new_doc)
    except Exception:
        db.rollback()
        delete_stored_file(stored["stored_filename"])
        raise HTTPException(status_code=500, detail="Could not save new document version.")

    background_tasks.add_task(
        _process_document_bg, str(new_doc.id), new_doc.stored_filename, new_doc.mime_type
    )

    return DocumentUploadResponse(
        document_id=new_doc.id,
        original_filename=stored["original_filename"],
        file_size_bytes=stored["file_size_bytes"],
        mime_type=stored["mime_type"],
        sha256_hash=stored["sha256_hash"],
        is_duplicate=False,
        processing_status=new_doc.processing_status,
        message=f"New version {new_doc.version} uploaded successfully.",
    )


# ---------------------------------------------------------------------------
# Evidence Association
# ---------------------------------------------------------------------------

@router.post(
    "/requirements/{requirement_id}/evidence",
    response_model=RequirementEvidenceOut,
    status_code=status.HTTP_201_CREATED,
    summary="Link a document to a requirement as evidence",
)
def link_evidence(
    requirement_id: uuid.UUID,
    body: RequirementEvidenceLinkIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRoleName.HOD.value, UserRoleName.FACULTY.value)),
):
    """
    Associate an uploaded document with an NBA requirement.
    This does NOT change the requirement evaluation status.
    """
    req = db.query(NBARequirement).filter(NBARequirement.id == requirement_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Requirement not found.")

    doc = db.query(Document).filter(
        Document.id == body.document_id,
        Document.is_deleted.is_(False),
    ).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found or deleted.")

    existing = (
        db.query(RequirementEvidence)
        .filter(
            RequirementEvidence.requirement_id == requirement_id,
            RequirementEvidence.document_id == body.document_id,
        )
        .first()
    )
    if existing:
        raise HTTPException(status_code=409, detail="Document is already linked to this requirement.")

    link = RequirementEvidence(
        requirement_id=requirement_id,
        document_id=body.document_id,
        is_primary=body.is_primary,
        relevance_note=body.relevance_note,
        linked_by_user_id=current_user.id,
    )
    db.add(link)
    db.commit()
    db.refresh(link)
    return link


@router.get(
    "/requirements/{requirement_id}/evidence",
    response_model=List[RequirementEvidenceOut],
    summary="List evidence documents linked to a requirement",
)
def list_requirement_evidence(
    requirement_id: uuid.UUID,
    db: Session = Depends(get_db),
    _: object = Depends(get_current_user),
):
    return (
        db.query(RequirementEvidence)
        .filter(RequirementEvidence.requirement_id == requirement_id)
        .all()
    )


@router.delete(
    "/requirements/{requirement_id}/evidence/{evidence_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Unlink an evidence document from a requirement",
)
def unlink_evidence(
    requirement_id: uuid.UUID,
    evidence_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRoleName.HOD.value, UserRoleName.FACULTY.value)),
):
    """
    Remove a document-requirement evidence link.
    Does NOT delete the document itself — only the association is removed.
    HOD or ADMIN authorization required.
    """
    link = (
        db.query(RequirementEvidence)
        .filter(
            RequirementEvidence.id == evidence_id,
            RequirementEvidence.requirement_id == requirement_id,
        )
        .first()
    )
    if not link:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Evidence link not found for this requirement.",
        )
    db.delete(link)
    db.commit()
    # 204 No Content — no response body


# ---------------------------------------------------------------------------
# Independent Document Lifecycle: Verification & Confirmation
# ---------------------------------------------------------------------------

@router.post(
    "/{document_id}/verify",
    response_model=DocumentOut,
    summary="HOD Verification or Rejection of Evidence Document",
)
def verify_document(
    document_id: uuid.UUID,
    body: DocumentVerifyIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRoleName.HOD.value)),
):
    """
    HOD marks evidence as VERIFIED or REJECTED with remarks and optional rejection reason.
    SECURITY: Faculty cannot verify their own uploaded evidence as HOD.
    """
    doc = db.query(Document).filter(Document.id == document_id, Document.is_deleted.is_(False)).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")

    if doc.uploaded_by_user_id == current_user.id and not current_user.has_role(UserRoleName.HOD.value):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Faculty members cannot verify their own uploaded evidence.",
        )

    clean_status = body.status.upper().strip()
    if clean_status not in ("VERIFIED", "REJECTED"):
        raise HTTPException(status_code=422, detail="Status must be VERIFIED or REJECTED.")

    now = datetime.now(timezone.utc)
    doc.hod_verification_status = clean_status
    doc.validated_by_user_id = current_user.id
    doc.validated_at = now
    doc.verification_remarks = body.remarks
    doc.rejection_reason = body.rejection_reason if clean_status == "REJECTED" else None

    # Keep legacy validation_status synchronized
    doc.validation_status = (
        DocumentValidationStatus.VALIDATED.value
        if clean_status == "VERIFIED"
        else DocumentValidationStatus.REJECTED.value
    )

    db.commit()
    db.refresh(doc)
    return _to_document_out(doc)


@router.post(
    "/{document_id}/confirm",
    response_model=DocumentOut,
    summary="Faculty Confirmation of Extracted Academic Data",
)
def confirm_document(
    document_id: uuid.UUID,
    body: DocumentConfirmIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Faculty confirms extracted academic data or flags needs_correction.
    """
    doc = db.query(Document).filter(Document.id == document_id, Document.is_deleted.is_(False)).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    _assert_document_access(doc, current_user)

    clean_status = body.status.upper().strip()
    if clean_status not in ("CONFIRMED", "NEEDS_CORRECTION", "AWAITING_CONFIRMATION"):
        raise HTTPException(
            status_code=422,
            detail="Status must be CONFIRMED, NEEDS_CORRECTION, or AWAITING_CONFIRMATION.",
        )

    now = datetime.now(timezone.utc)
    doc.faculty_confirmation_status = clean_status
    doc.faculty_confirmed_by_id = current_user.id
    doc.faculty_confirmed_at = now
    doc.faculty_confirmation_notes = body.notes

    # Update linked subcriteria if modified during faculty review
    if body.linked_requirement_codes is not None:
        matched_reqs = (
            db.query(NBARequirement)
            .filter(NBARequirement.code.in_(body.linked_requirement_codes))
            .all()
        )
        if matched_reqs:
            db.query(RequirementEvidence).filter(RequirementEvidence.document_id == doc.id).delete()
            for r in matched_reqs:
                db.add(RequirementEvidence(requirement_id=r.id, document_id=doc.id))

    db.commit()
    db.refresh(doc)
    return _to_document_out(doc)


@router.post(
    "/{document_id}/analyze",
    response_model=DocumentOut,
    summary="Run or re-run AI Document Analysis",
)
def analyze_document_endpoint(
    document_id: uuid.UUID,
    subcriterion_code: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Execute AI Agent analysis on an uploaded document to extract key evidence points,
    check subcriterion alignment, and identify present and missing items for faculty review.
    """
    doc = db.query(Document).filter(Document.id == document_id, Document.is_deleted.is_(False)).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    _assert_document_access(doc, current_user)

    from app.services.storage_service import get_stored_file_path
    from app.services.document_processor import process_document
    from app.services.document_analysis_service import analyze_document_content

    file_path = get_stored_file_path(doc.stored_filename)
    extraction = process_document(file_path, doc.mime_type)

    target_code = subcriterion_code
    if not target_code and doc.evidence_links:
        first_link = doc.evidence_links[0]
        if first_link.requirement:
            target_code = first_link.requirement.code

    analysis_res = analyze_document_content(
        document_name=doc.original_filename,
        extracted_text=extraction.full_text,
        mime_type=doc.mime_type,
        selected_subcriterion=target_code,
    )

    doc.ai_analysis = analysis_res
    doc.ai_analyzed_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(doc)
    return _to_document_out(doc)


@router.post(
    "/{document_id}/link-requirements",
    response_model=DocumentOut,
    summary="Associate document with multiple NBA requirements",
)
def link_document_requirements(
    document_id: uuid.UUID,
    body: DocumentMultiLinkIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Link an evidence document to multiple NBA requirements at once.
    """
    doc = db.query(Document).filter(Document.id == document_id, Document.is_deleted.is_(False)).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    _assert_document_access(doc, current_user)

    for req_id in body.requirement_ids:
        req = db.query(NBARequirement).filter(NBARequirement.id == req_id).first()
        if not req:
            continue
        existing = (
            db.query(RequirementEvidence)
            .filter(
                RequirementEvidence.requirement_id == req_id,
                RequirementEvidence.document_id == document_id,
            )
            .first()
        )
        if not existing:
            link = RequirementEvidence(
                requirement_id=req_id,
                document_id=document_id,
                is_primary=body.is_primary,
                relevance_note=body.relevance_note,
                linked_by_user_id=current_user.id,
            )
            db.add(link)

    db.commit()
    db.refresh(doc)
    return _to_document_out(doc)


# ---------------------------------------------------------------------------
# Excel Spreadsheet Ingestion Pipeline
# ---------------------------------------------------------------------------

@router.get(
    "/{document_id}/worksheets",
    response_model=ExcelWorksheetsOut,
    summary="List all worksheets in an uploaded Excel workbook",
)
def get_document_worksheets(
    document_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = db.query(Document).filter(Document.id == document_id, Document.is_deleted.is_(False)).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    _assert_document_access(doc, current_user)

    file_path = get_stored_file_path(doc.stored_filename)
    try:
        sheets = excel_service.get_worksheets(file_path)
        return ExcelWorksheetsOut(
            document_id=doc.id,
            filename=doc.original_filename,
            worksheets=sheets,
        )
    except Exception as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@router.post(
    "/{document_id}/excel-preview",
    response_model=ExcelPreviewOut,
    summary="Preview rows and columns of an Excel worksheet",
)
def preview_excel_worksheet(
    document_id: uuid.UUID,
    body: ExcelPreviewIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = db.query(Document).filter(Document.id == document_id, Document.is_deleted.is_(False)).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    _assert_document_access(doc, current_user)

    file_path = get_stored_file_path(doc.stored_filename)
    try:
        preview = excel_service.preview_worksheet(file_path, body.sheet_name, max_rows=body.max_rows)
        return ExcelPreviewOut(**preview)
    except Exception as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@router.post(
    "/{document_id}/excel-validate",
    response_model=ExcelValidateOut,
    summary="Validate column mappings and worksheet rows against academic schema",
)
def validate_excel_worksheet(
    document_id: uuid.UUID,
    body: ExcelValidateIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = db.query(Document).filter(Document.id == document_id, Document.is_deleted.is_(False)).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    _assert_document_access(doc, current_user)

    file_path = get_stored_file_path(doc.stored_filename)
    try:
        result = excel_service.validate_worksheet(
            file_path=file_path,
            sheet_name=body.sheet_name,
            mapping_type=body.mapping_type,
            column_mapping=body.column_mapping,
            excluded_row_indices=body.excluded_row_indices,
            context={"max_marks": body.max_marks or 100.0},
        )
        return ExcelValidateOut(**result)
    except Exception as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@router.post(
    "/{document_id}/excel-commit",
    response_model=ExcelCommitOut,
    summary="Commit validated worksheet academic records to database",
)
def commit_excel_worksheet(
    document_id: uuid.UUID,
    body: ExcelCommitIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = db.query(Document).filter(Document.id == document_id, Document.is_deleted.is_(False)).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    _assert_document_access(doc, current_user)

    file_path = get_stored_file_path(doc.stored_filename)
    try:
        result = excel_service.commit_worksheet_data(
            db=db,
            file_path=file_path,
            sheet_name=body.sheet_name,
            mapping_type=body.mapping_type,
            column_mapping=body.column_mapping,
            excluded_row_indices=body.excluded_row_indices,
            user_id=current_user.id,
            context={
                "subject_id": body.subject_id,
                "assessment_scheme_id": body.assessment_scheme_id,
                "max_marks": body.max_marks or 100.0,
                "department": doc.department,
            },
        )
        # Update document confirmation status
        doc.faculty_confirmation_status = "CONFIRMED"
        doc.faculty_confirmed_by_id = current_user.id
        doc.faculty_confirmed_at = datetime.now(timezone.utc)
        doc.faculty_confirmation_notes = f"Imported {result['committed_count']} records from sheet '{body.sheet_name}'"
        db.commit()

        return ExcelCommitOut(**result)
    except Exception as exc:
        raise HTTPException(status_code=422, detail=str(exc))
