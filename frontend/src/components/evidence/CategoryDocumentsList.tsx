"use client";

import React, { useState } from "react";
import {
  FileText,
  Download,
  History,
  Eye,
  Link2,
  Trash2,
  Search,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Layers,
} from "lucide-react";
import { DocumentItem, NBARequirement } from "@/types/criteria";
import {
  downloadDocumentApi,
  softDeleteDocumentApi,
} from "@/lib/api/documents";
import { formatDateTime, formatFileSize } from "@/lib/utils/formatting";
import {
  ProcessingStatusBadge,
  VerificationStatusBadge,
} from "./ProcessingStatusBadge";
import { ExtractionPreviewModal } from "./ExtractionPreviewModal";
import { DocumentHistoryModal } from "./DocumentHistoryModal";
import { EvidenceRequirementLinkingModal } from "./EvidenceRequirementLinkingModal";
import { useAuth } from "@/contexts/AuthContext";

interface CategoryDocumentsListProps {
  documents: DocumentItem[];
  requirements?: NBARequirement[];
  onRefresh?: () => void;
  title?: string;
}

export const CategoryDocumentsList: React.FC<CategoryDocumentsListProps> = ({
  documents,
  requirements = [],
  onRefresh,
  title = "Evidence Documents Vault",
}) => {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Active Modals
  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);
  const [historyDoc, setHistoryDoc] = useState<DocumentItem | null>(null);
  const [linkDoc, setLinkDoc] = useState<DocumentItem | null>(null);

  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const isHodOrAdmin =
    Boolean(user?.roles?.includes("HOD"));

  const handleDownload = async (doc: DocumentItem) => {
    setDownloadingId(doc.id);
    setActionError(null);
    try {
      await downloadDocumentApi(doc.id, doc.original_filename);
    } catch {
      setActionError(`Download failed for ${doc.original_filename}. Storage file may be missing.`);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDelete = async (doc: DocumentItem) => {
    if (!window.confirm(`Are you sure you want to soft-delete '${doc.original_filename}'?`)) {
      return;
    }

    setDeletingId(doc.id);
    setActionError(null);
    setActionSuccess(null);

    try {
      await softDeleteDocumentApi(doc.id);
      setActionSuccess(`Document '${doc.original_filename}' soft-deleted. Metadata preserved in audit history.`);
      if (onRefresh) {
        onRefresh();
      }
    } catch (err: unknown) {
      let msg = "Failed to soft-delete document.";
      if (typeof err === "object" && err !== null && "response" in err) {
        const resp = (err as { response?: { data?: { detail?: string } } }).response;
        if (resp?.data?.detail) {
          msg = resp.data.detail;
        }
      }
      setActionError(msg);
    } finally {
      setDeletingId(null);
    }
  };

  const filteredDocs = documents.filter((doc) => {
    if (doc.is_deleted) return false;
    const matchesSearch =
      doc.original_filename.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.sha256_hash.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (statusFilter === "ALL") return true;
    if (statusFilter === "PROCESSED") return doc.processing_status === "PROCESSED";
    if (statusFilter === "PROCESSING") return doc.processing_status === "PROCESSING";
    if (statusFilter === "FAILED") return doc.processing_status === "FAILED";
    if (statusFilter === "VALIDATED") return doc.validation_status === "VALIDATED";
    if (statusFilter === "PENDING_REVIEW") return doc.validation_status === "PENDING_REVIEW";

    return true;
  });

  return (
    <div className="space-y-4">
      {/* Header and Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-bold text-[#26332F]">{title}</h4>
          <p className="text-xs text-[#78847F]">
            Cryptographically verified files in local institutional repository.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Search bar */}
          <div className="relative">
            <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-[#78847F]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search filename or hash..."
              className="w-48 sm:w-64 rounded-lg border border-[#D1D8CD] py-1.5 pl-8 pr-3 text-xs text-[#26332F] focus:border-[#185C4A] focus:outline-hidden bg-white"
            />
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-[#D1D8CD] bg-white px-2.5 py-1.5 text-xs text-[#26332F] focus:border-[#185C4A] focus:outline-hidden"
          >
            <option value="ALL">All Statuses ({documents.length})</option>
            <option value="PROCESSED">Processed</option>
            <option value="PROCESSING">Processing</option>
            <option value="FAILED">Processing Failed</option>
            <option value="VALIDATED">Validated / Verified</option>
            <option value="PENDING_REVIEW">Needs Review</option>
          </select>
        </div>
      </div>

      {actionError && (
        <div className="flex items-center gap-2 rounded-lg border border-[#F1C8C4] bg-[#F9ECEB] p-3 text-xs text-[#C65D55]">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {actionSuccess && (
        <div className="flex items-center gap-2 rounded-lg border border-[#CCE0D9] bg-[#EAF3EF] p-3 text-xs text-[#185C4A]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {/* Documents Table */}
      {filteredDocs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#D1D8CD] bg-white p-8 text-center">
          <Layers className="mx-auto h-8 w-8 text-[#78847F]" />
          <h5 className="mt-2 text-sm font-bold text-[#26332F]">
            No Documents Matching Criteria
          </h5>
          <p className="mt-1 text-xs text-[#78847F]">
            {documents.length === 0
              ? "No evidence files have been uploaded yet."
              : "Try adjusting your search query or filter."}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#E3E7DE] bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E3E7DE] bg-[#F7F8F4] text-[#78847F]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Document & Hash</th>
                  <th className="py-3 px-3 font-semibold">Version</th>
                  <th className="py-3 px-3 font-semibold">File Size</th>
                  <th className="py-3 px-3 font-semibold">Processing Status</th>
                  <th className="py-3 px-3 font-semibold">Evidence Status</th>
                  <th className="py-3 px-3 font-semibold">Uploaded</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E7DE]">
                {filteredDocs.map((doc) => (
                  <tr
                    key={doc.id}
                    className="hover:bg-[#F9FAF8] transition-colors"
                  >
                    {/* Filename & SHA-256 */}
                    <td className="py-3 px-4 max-w-xs">
                      <div className="flex items-start gap-2">
                        <FileText className="h-4 w-4 text-[#185C4A] shrink-0 mt-0.5" />
                        <div className="overflow-hidden">
                          <p className="font-semibold text-[#26332F] truncate">
                            {doc.original_filename}
                          </p>
                          <p className="mt-0.5 font-mono text-[10px] text-[#78847F] truncate">
                            SHA: {doc.sha256_hash.substring(0, 16)}...
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Version */}
                    <td className="py-3 px-3">
                      <span className="rounded bg-[#F7F8F4] border border-[#E3E7DE] px-2 py-0.5 font-bold text-[#26332F] text-[10px]">
                        v{doc.version}
                      </span>
                    </td>

                    {/* File Size */}
                    <td className="py-3 px-3 text-[#78847F]">
                      {formatFileSize(doc.file_size_bytes)}
                    </td>

                    {/* Processing Status */}
                    <td className="py-3 px-3">
                      <ProcessingStatusBadge
                        status={doc.processing_status}
                        size="sm"
                      />
                    </td>

                    {/* Validation Status */}
                    <td className="py-3 px-3">
                      <VerificationStatusBadge
                        status={doc.validation_status}
                        size="sm"
                      />
                    </td>

                    {/* Upload Date */}
                    <td className="py-3 px-3 text-[#78847F]">
                      {formatDateTime(doc.created_at)}
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {/* Download */}
                        <button
                          type="button"
                          onClick={() => handleDownload(doc)}
                          disabled={downloadingId === doc.id}
                          className="rounded p-1.5 text-[#78847F] hover:bg-[#F0F4F2] hover:text-[#185C4A] transition-colors"
                          title="Download document file"
                        >
                          {downloadingId === doc.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#185C4A]" />
                          ) : (
                            <Download className="h-3.5 w-3.5" />
                          )}
                        </button>

                        {/* Extracted Chunks Preview */}
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(doc)}
                          className="rounded p-1.5 text-[#78847F] hover:bg-[#F0F4F2] hover:text-[#185C4A] transition-colors"
                          title="Preview extracted OCR/RAG text"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>

                        {/* Version Lineage History */}
                        <button
                          type="button"
                          onClick={() => setHistoryDoc(doc)}
                          className="rounded p-1.5 text-[#78847F] hover:bg-[#F0F4F2] hover:text-[#185C4A] transition-colors"
                          title="View version lineage & history"
                        >
                          <History className="h-3.5 w-3.5" />
                        </button>

                        {/* Link to Requirement */}
                        <button
                          type="button"
                          onClick={() => setLinkDoc(doc)}
                          className="rounded p-1.5 text-[#78847F] hover:bg-[#F0F4F2] hover:text-[#185C4A] transition-colors"
                          title="Associate with NBA requirement"
                        >
                          <Link2 className="h-3.5 w-3.5" />
                        </button>

                        {/* Soft Delete (HOD or Admin) */}
                        {isHodOrAdmin && (
                          <button
                            type="button"
                            onClick={() => handleDelete(doc)}
                            disabled={deletingId === doc.id}
                            className="rounded p-1.5 text-[#78847F] hover:bg-[#F9ECEB] hover:text-[#C65D55] transition-colors"
                            title="Soft-delete document"
                          >
                            {deletingId === doc.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#C65D55]" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modals */}
      <ExtractionPreviewModal
        document={previewDoc}
        isOpen={!!previewDoc}
        onClose={() => setPreviewDoc(null)}
      />

      <DocumentHistoryModal
        document={historyDoc}
        isOpen={!!historyDoc}
        onClose={() => setHistoryDoc(null)}
        onVersionUploaded={onRefresh}
      />

      <EvidenceRequirementLinkingModal
        document={linkDoc}
        requirements={requirements}
        isOpen={!!linkDoc}
        onClose={() => setLinkDoc(null)}
        onLinkSuccess={onRefresh}
      />
    </div>
  );
};

