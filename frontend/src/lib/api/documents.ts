import { apiClient } from "./client";
import { DocumentItem } from "@/types/criteria";
import {
  DocumentSoftDeleteResponse,
  DocumentUploadResponse,
  RAGQueryResult,
  RequirementEvidenceItem,
  RequirementEvidenceLinkPayload,
} from "@/types/evidence";

/**
 * Upload an evidence document with multi-part progress tracking.
 * Strictly checks backend params: academic_year_id and department via query params.
 */
export async function uploadDocumentApi(
  file: File,
  academicYearId: string,
  department: string,
  onUploadProgress?: (progressEvent: { loaded: number; total?: number }) => void,
  subcriterionCode?: string,
  requirementId?: string
): Promise<DocumentUploadResponse> {
  const formData = new FormData();
  formData.append("file", file);

  const params: Record<string, string> = {
    academic_year_id: academicYearId,
    department,
  };
  if (subcriterionCode) {
    params.subcriterion_code = subcriterionCode;
  }
  if (requirementId) {
    params.requirement_id = requirementId;
  }

  const response = await apiClient.post<DocumentUploadResponse>(
    "/documents/upload",
    formData,
    {
      params,
      headers: {
        "Content-Type": "multipart/form-data",
      },
      onUploadProgress: (event) => {
        if (onUploadProgress) {
          onUploadProgress({
            loaded: event.loaded,
            total: event.total,
          });
        }
      },
    }
  );

  return response.data;
}

/**
 * Replace an existing document with a new version.
 */
export async function replaceDocumentApi(
  documentId: string,
  file: File,
  onUploadProgress?: (progressEvent: { loaded: number; total?: number }) => void
): Promise<DocumentUploadResponse> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await apiClient.post<DocumentUploadResponse>(
    `/documents/${documentId}/replace`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
      onUploadProgress: (event) => {
        if (onUploadProgress) {
          onUploadProgress({
            loaded: event.loaded,
            total: event.total,
          });
        }
      },
    }
  );

  return response.data;
}

/**
 * Get single document metadata.
 */
export async function getDocumentApi(documentId: string): Promise<DocumentItem> {
  const response = await apiClient.get<DocumentItem>(`/documents/${documentId}`);
  return response.data;
}

/**
 * List documents with optional filters.
 */
export async function listDocumentsApi(params?: {
  department?: string;
  academic_year_id?: string;
  processing_status?: string;
  limit?: number;
}): Promise<DocumentItem[]> {
  const response = await apiClient.get<DocumentItem[]>("/documents", {
    params,
  });
  return response.data;
}

/**
 * Download a document file stream. Triggers browser download.
 */
export async function downloadDocumentApi(
  documentId: string,
  filename: string
): Promise<void> {
  const response = await apiClient.get(`/documents/${documentId}/download`, {
    responseType: "blob",
  });

  const blob = new Blob([response.data]);
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

/**
 * Soft delete a document (HOD or Admin only).
 */
export async function softDeleteDocumentApi(
  documentId: string
): Promise<DocumentSoftDeleteResponse> {
  const response = await apiClient.delete<DocumentSoftDeleteResponse>(
    `/documents/${documentId}`
  );
  return response.data;
}

/**
 * Get full version lineage of a document.
 */
export async function getDocumentHistoryApi(
  documentId: string
): Promise<DocumentItem[]> {
  const response = await apiClient.get<DocumentItem[]>(
    `/documents/${documentId}/history`
  );
  return response.data;
}

/**
 * Link a document to an NBA Requirement as evidence (HOD / Admin only).
 */
export async function linkRequirementEvidenceApi(
  requirementId: string,
  payload: RequirementEvidenceLinkPayload
): Promise<RequirementEvidenceItem> {
  const response = await apiClient.post<RequirementEvidenceItem>(
    `/documents/requirements/${requirementId}/evidence`,
    payload
  );
  return response.data;
}

/**
 * List evidence documents linked to a requirement.
 */
export async function listRequirementEvidenceApi(
  requirementId: string
): Promise<RequirementEvidenceItem[]> {
  const response = await apiClient.get<RequirementEvidenceItem[]>(
    `/documents/requirements/${requirementId}/evidence`
  );
  return response.data;
}

/**
 * Retrieve document chunks via RAG semantic search.
 */
export async function retrieveDocumentChunksApi(params: {
  query: string;
  top_k?: number;
  department?: string;
  academic_year_id?: string;
  criterion_code?: string;
}): Promise<RAGQueryResult> {
  const response = await apiClient.post<RAGQueryResult>(
    "/analysis/retrieve",
    params
  );
  return response.data;
}

/**
 * HOD verification or rejection of an evidence document.
 */
export async function verifyDocumentApi(
  documentId: string,
  payload: { status: "VERIFIED" | "REJECTED"; remarks?: string; rejection_reason?: string }
): Promise<DocumentItem> {
  const response = await apiClient.post<DocumentItem>(
    `/documents/${documentId}/verify`,
    payload
  );
  return response.data;
}

/**
 * Faculty review and approval of extracted academic data and AI analysis.
 */
export async function confirmDocumentApi(
  documentId: string,
  payload: {
    status: "CONFIRMED" | "NEEDS_CORRECTION" | "AWAITING_CONFIRMATION";
    notes?: string;
    linked_requirement_codes?: string[];
  }
): Promise<DocumentItem> {
  const response = await apiClient.post<DocumentItem>(
    `/documents/${documentId}/confirm`,
    payload
  );
  return response.data;
}

/**
 * Trigger or re-run AI Document Analysis.
 */
export async function analyzeDocumentApi(
  documentId: string,
  subcriterionCode?: string
): Promise<DocumentItem> {
  const response = await apiClient.post<DocumentItem>(
    `/documents/${documentId}/analyze`,
    {},
    {
      params: subcriterionCode ? { subcriterion_code: subcriterionCode } : undefined,
    }
  );
  return response.data;
}

/**
 * Associate a document with multiple NBA requirements.
 */
export async function linkDocumentRequirementsApi(
  documentId: string,
  payload: { requirement_ids: string[]; is_primary?: boolean; relevance_note?: string }
): Promise<DocumentItem> {
  const response = await apiClient.post<DocumentItem>(
    `/documents/${documentId}/link-requirements`,
    payload
  );
  return response.data;
}

/**
 * List all worksheets in an Excel workbook.
 */
export async function getDocumentWorksheetsApi(
  documentId: string
): Promise<{ document_id: string; filename: string; worksheets: string[] }> {
  const response = await apiClient.get<{ document_id: string; filename: string; worksheets: string[] }>(
    `/documents/${documentId}/worksheets`
  );
  return response.data;
}

/**
 * Preview rows and columns of an Excel worksheet.
 */
export async function previewExcelWorksheetApi(
  documentId: string,
  payload: { sheet_name: string; max_rows?: number }
): Promise<{
  sheet_name: string;
  total_rows: number;
  columns: string[];
  sample_rows: Record<string, unknown>[];
  detected_types: Record<string, string>;
  empty_cell_counts: Record<string, number>;
  duplicate_row_count: number;
}> {
  const response = await apiClient.post(
    `/documents/${documentId}/excel-preview`,
    payload
  );
  return response.data;
}

/**
 * Validate column mappings and worksheet rows against academic schema.
 */
export async function validateExcelWorksheetApi(
  documentId: string,
  payload: {
    sheet_name: string;
    mapping_type: "student_marks" | "co_po_mapping";
    column_mapping: Record<string, string>;
    excluded_row_indices?: number[];
    max_marks?: number;
    subject_id?: string;
    assessment_scheme_id?: string;
  }
): Promise<{
  mapping_type: string;
  sheet_name: string;
  total_rows: number;
  accepted_count: number;
  excluded_count: number;
  invalid_count: number;
  errors: { row: number; reasons: string[] }[];
  valid_preview: Record<string, unknown>[];
}> {
  const response = await apiClient.post(
    `/documents/${documentId}/excel-validate`,
    payload
  );
  return response.data;
}

/**
 * Commit validated worksheet records to database.
 */
export async function commitExcelWorksheetApi(
  documentId: string,
  payload: {
    sheet_name: string;
    mapping_type: "student_marks" | "co_po_mapping";
    column_mapping: Record<string, string>;
    excluded_row_indices?: number[];
    subject_id?: string;
    assessment_scheme_id?: string;
    max_marks?: number;
  }
): Promise<{
  success: boolean;
  sheet_name: string;
  mapping_type: string;
  committed_count: number;
  message: string;
  timestamp: string;
}> {
  const response = await apiClient.post(
    `/documents/${documentId}/excel-commit`,
    payload
  );
  return response.data;
}

/**
 * Get all extracted text chunks for a specific document.
 */
export async function getDocumentChunksApi(
  documentId: string
): Promise<
  {
    chunk_id: string;
    document_id: string;
    document_name: string;
    page_number: number;
    section_heading?: string | null;
    content: string;
    similarity_score?: number | null;
  }[]
> {
  const response = await apiClient.get(`/documents/${documentId}/chunks`);
  return response.data;
}

/**
 * Retry extraction, RAG indexing, and AI analysis for a document.
 */
export async function retryDocumentProcessingApi(
  documentId: string,
  subcriterionCode?: string
): Promise<DocumentItem> {
  const response = await apiClient.post<DocumentItem>(
    `/documents/${documentId}/retry`,
    {},
    {
      params: subcriterionCode ? { subcriterion_code: subcriterionCode } : undefined,
    }
  );
  return response.data;
}

/**
 * Fetch an authorized inline blob URL for previewing PDFs and images.
 */
export async function fetchDocumentPreviewUrlApi(
  documentId: string,
  mimeType: string
): Promise<string> {
  const response = await apiClient.get(`/documents/${documentId}/preview`, {
    responseType: "blob",
  });
  const blob = new Blob([response.data], { type: mimeType || "application/pdf" });
  return window.URL.createObjectURL(blob);
}

