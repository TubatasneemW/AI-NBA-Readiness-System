"use client";

import React, { useState, useEffect, useRef, useCallback, ChangeEvent } from "react";
import {
  X,
  History,
  Download,
  UploadCloud,
  FileText,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Layers,
} from "lucide-react";
import { DocumentItem } from "@/types/criteria";
import {
  downloadDocumentApi,
  getDocumentHistoryApi,
  replaceDocumentApi,
} from "@/lib/api/documents";
import { formatDateTime, formatFileSize } from "@/lib/utils/formatting";
import {
  ProcessingStatusBadge,
  VerificationStatusBadge,
} from "./ProcessingStatusBadge";
import {
  ALLOWED_EVIDENCE_EXTENSIONS,
  ALLOWED_EVIDENCE_MIME_TYPES,
  MAX_EVIDENCE_FILE_SIZE_BYTES,
  MAX_EVIDENCE_FILE_SIZE_MB,
} from "@/constants/evidence";

interface DocumentHistoryModalProps {
  document: DocumentItem | null;
  isOpen: boolean;
  onClose: () => void;
  onVersionUploaded?: () => void;
}

export const DocumentHistoryModal: React.FC<DocumentHistoryModalProps> = ({
  document,
  isOpen,
  onClose,
  onVersionUploaded,
}) => {
  const [history, setHistory] = useState<DocumentItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isUploadingVersion, setIsUploadingVersion] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchHistory = useCallback(async () => {
    if (!document) return;
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const data = await getDocumentHistoryApi(document.id);
      setHistory(data);
    } catch {
      // If lineage walk fails, at least show current document
      setHistory([document]);
    } finally {
      setIsLoading(false);
    }
  }, [document]);

  useEffect(() => {
    if (isOpen && document) {
      fetchHistory();
      setSuccessMsg(null);
      setErrorMsg(null);
    }
  }, [isOpen, document, fetchHistory]);

  if (!isOpen || !document) return null;

  const handleDownload = async (doc: DocumentItem) => {
    setDownloadingId(doc.id);
    try {
      await downloadDocumentApi(doc.id, doc.original_filename);
    } catch {
      setErrorMsg(`Failed to download ${doc.original_filename}. Storage file may not be found.`);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleReplaceFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    if (file.size > MAX_EVIDENCE_FILE_SIZE_BYTES) {
      setErrorMsg(`File exceeds maximum size limit of ${MAX_EVIDENCE_FILE_SIZE_MB} MB.`);
      return;
    }

    const ext = "." + file.name.split(".").pop()?.toLowerCase();
    if (!ALLOWED_EVIDENCE_EXTENSIONS.includes(ext) && !ALLOWED_EVIDENCE_MIME_TYPES.includes(file.type)) {
      setErrorMsg(`Unsupported file type '${ext}'. Backend accepts PDF, PNG, and JPEG files only.`);
      return;
    }

    setIsUploadingVersion(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await replaceDocumentApi(document.id, file);
      setSuccessMsg(`New version created successfully (Doc ID: ${res.document_id.substring(0, 8)}...).`);
      await fetchHistory();
      if (onVersionUploaded) {
        onVersionUploaded();
      }
    } catch (err: unknown) {
      let msg = "Failed to upload new document version.";
      if (typeof err === "object" && err !== null && "response" in err) {
        const resp = (err as { response?: { data?: { detail?: string } } }).response;
        if (resp?.data?.detail) {
          msg = resp.data.detail;
        }
      }
      setErrorMsg(msg);
    } finally {
      setIsUploadingVersion(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="flex h-[80vh] w-full max-w-3xl flex-col rounded-xl border border-[#E3E7DE] bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E3E7DE] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAF3EF] text-[#185C4A]">
              <History className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#26332F]">
                Document Lineage & Version History
              </h3>
              <p className="text-xs text-[#78847F] truncate max-w-md">
                {document.original_filename} • Dept: {document.department}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#78847F] hover:bg-[#F7F8F4] hover:text-[#26332F]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Action Header / Replace Button */}
        <div className="flex items-center justify-between border-b border-[#E3E7DE] bg-[#F7F8F4] px-6 py-3">
          <div className="flex items-center gap-2 text-xs text-[#26332F]">
            <Layers className="h-4 w-4 text-[#438F83]" />
            <span>
              Total Lineage Versions: <strong>{history.length}</strong>
            </span>
          </div>

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
              onChange={handleReplaceFileChange}
              className="hidden"
              disabled={isUploadingVersion}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploadingVersion}
              className="flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#144D3E] disabled:opacity-50 transition-colors shadow-xs"
            >
              {isUploadingVersion ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Uploading Version...</span>
                </>
              ) : (
                <>
                  <UploadCloud className="h-3.5 w-3.5" />
                  <span>Upload New Version</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Alerts */}
        {errorMsg && (
          <div className="mx-6 mt-3 flex items-center gap-2 rounded-lg border border-[#F1C8C4] bg-[#F9ECEB] p-3 text-xs text-[#C65D55]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="mx-6 mt-3 flex items-center gap-2 rounded-lg border border-[#CCE0D9] bg-[#EAF3EF] p-3 text-xs text-[#185C4A]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* History Timeline */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-[#185C4A]" />
              <p className="mt-2 text-xs text-[#78847F]">Loading version lineage...</p>
            </div>
          ) : history.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#78847F]">
              No lineage history found.
            </div>
          ) : (
            <div className="relative border-l-2 border-[#D1D8CD] ml-4 pl-6 space-y-6">
              {history.map((item, idx) => {
                const isCurrent = item.is_current;
                return (
                  <div key={item.id} className="relative">
                    {/* Circle Node */}
                    <div
                      className={`absolute -left-[31px] top-1 flex h-6 w-6 items-center justify-center rounded-full border-2 bg-white text-[10px] font-bold ${
                        isCurrent
                          ? "border-[#185C4A] text-[#185C4A]"
                          : "border-[#A1ADA7] text-[#78847F]"
                      }`}
                    >
                      {item.version || idx + 1}
                    </div>

                    <div
                      className={`rounded-xl border p-4 shadow-2xs transition-all ${
                        isCurrent
                          ? "border-[#9CC4B6] bg-white ring-1 ring-[#185C4A]/10"
                          : "border-[#E3E7DE] bg-[#F9FAF8]"
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <FileText className="h-4 w-4 text-[#185C4A] shrink-0 mt-0.5" />
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-xs text-[#26332F]">
                                Version {item.version}
                              </span>
                              {isCurrent && (
                                <span className="rounded bg-[#185C4A] text-white px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider">
                                  Current Active
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs text-[#26332F] font-semibold">
                              {item.original_filename}
                            </p>
                            <p className="text-[11px] text-[#78847F]">
                              {formatFileSize(item.file_size_bytes)} • Uploaded {formatDateTime(item.created_at)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleDownload(item)}
                            disabled={downloadingId === item.id}
                            className="flex items-center gap-1 rounded-lg border border-[#D1D8CD] bg-white px-3 py-1.5 text-xs font-semibold text-[#26332F] hover:bg-[#F7F8F4] hover:border-[#185C4A] disabled:opacity-50 transition-colors shadow-2xs"
                          >
                            {downloadingId === item.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#185C4A]" />
                            ) : (
                              <Download className="h-3.5 w-3.5 text-[#185C4A]" />
                            )}
                            <span>Download</span>
                          </button>
                        </div>
                      </div>

                      {/* Statuses and Hash */}
                      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 pt-3 border-t border-[#E3E7DE] text-[11px]">
                        <div className="flex items-center gap-2">
                          <span className="text-[#78847F]">Processing:</span>
                          <ProcessingStatusBadge
                            status={item.processing_status}
                            size="sm"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[#78847F]">Validation:</span>
                          <VerificationStatusBadge
                            status={item.validation_status}
                            size="sm"
                          />
                        </div>
                        <div className="sm:col-span-2 font-mono text-[10px] text-[#78847F] truncate">
                          SHA-256: {item.sha256_hash}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end border-t border-[#E3E7DE] bg-[#F7F8F4] px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#D1D8CD] bg-white px-4 py-1.5 text-xs font-semibold text-[#26332F] hover:bg-[#F7F8F4]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

