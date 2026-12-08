"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  FileText,
  Search,
  Loader2,
  BookOpen,
  Info,
  Eye,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import { DocumentItem } from "@/types/criteria";
import { ChunkMatchItem } from "@/types/evidence";
import {
  getDocumentChunksApi,
  fetchDocumentPreviewUrlApi,
  retryDocumentProcessingApi,
} from "@/lib/api/documents";
import { formatDateTime, formatFileSize } from "@/lib/utils/formatting";

interface ExtractionPreviewModalProps {
  document: DocumentItem | null;
  isOpen: boolean;
  onClose: () => void;
  onRetrySuccess?: () => void;
}

export const ExtractionPreviewModal: React.FC<ExtractionPreviewModalProps> = ({
  document,
  isOpen,
  onClose,
  onRetrySuccess,
}) => {
  const [activeDoc, setActiveDoc] = useState<DocumentItem | null>(document);
  const [chunks, setChunks] = useState<ChunkMatchItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);
  const [previewTab, setPreviewTab] = useState<"chunks" | "file">("chunks");
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [fileLoading, setFileLoading] = useState(false);

  useEffect(() => {
    setActiveDoc(document);
  }, [document]);

  useEffect(() => {
    if (!isOpen || !document) {
      setChunks([]);
      setSearchQuery("");
      setPreviewTab("chunks");
      setRetryError(null);
      if (blobUrl) {
        window.URL.revokeObjectURL(blobUrl);
        setBlobUrl(null);
      }
      return;
    }

    const fetchChunks = async () => {
      setIsLoading(true);
      try {
        const res = await getDocumentChunksApi(document.id);
        setChunks(res);
      } catch {
        setChunks([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchChunks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, document?.id]);

  const handleLoadFilePreview = async () => {
    setPreviewTab("file");
    if (!activeDoc || blobUrl) return;
    if (
      activeDoc.mime_type === "application/pdf" ||
      activeDoc.mime_type.startsWith("image/")
    ) {
      setFileLoading(true);
      try {
        const url = await fetchDocumentPreviewUrlApi(activeDoc.id, activeDoc.mime_type);
        setBlobUrl(url);
      } catch {
        setRetryError("Could not load inline file preview.");
      } finally {
        setFileLoading(false);
      }
    }
  };

  const handleRetryProcessing = async () => {
    if (!activeDoc) return;
    setIsRetrying(true);
    setRetryError(null);
    try {
      const updated = await retryDocumentProcessingApi(activeDoc.id);
      setActiveDoc(updated);
      const res = await getDocumentChunksApi(updated.id);
      setChunks(res);
      if (onRetrySuccess) onRetrySuccess();
    } catch {
      setRetryError("Retry failed. Please verify the file is valid.");
    } finally {
      setIsRetrying(false);
    }
  };

  if (!isOpen || !activeDoc) return null;

  const filteredChunks = searchQuery
    ? chunks.filter(
        (c) =>
          c.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
          c.section_heading?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : chunks;

  const canInlinePreview =
    activeDoc.mime_type === "application/pdf" ||
    activeDoc.mime_type.startsWith("image/");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="flex h-[85vh] w-full max-w-4xl flex-col rounded-xl border border-[#E3E7DE] bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E3E7DE] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAF3EF] text-[#185C4A]">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#26332F]">
                Document &amp; Extracted Content Preview
              </h3>
              <p className="text-xs text-[#78847F] truncate max-w-md">
                {activeDoc.original_filename} ({formatFileSize(activeDoc.file_size_bytes)})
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

        {/* Document Status Banner */}
        <div className="bg-[#F7F8F4] px-6 py-3 border-b border-[#E3E7DE] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#78847F]">Processing:</span>
            <span
              className={`font-bold px-2 py-0.5 rounded text-[11px] ${
                activeDoc.processing_status === "FAILED"
                  ? "bg-[#FBEAE9] text-[#C65D55]"
                  : "bg-[#EAF3EF] text-[#185C4A]"
              }`}
            >
              {activeDoc.processing_status}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewTab("chunks")}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                previewTab === "chunks"
                  ? "bg-[#185C4A] text-white"
                  : "bg-white border border-[#E3E7DE] text-[#26332F] hover:bg-[#EAF3EF]"
              }`}
            >
              Extracted Text ({chunks.length})
            </button>
            {canInlinePreview && (
              <button
                type="button"
                onClick={handleLoadFilePreview}
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                  previewTab === "file"
                    ? "bg-[#185C4A] text-white"
                    : "bg-white border border-[#E3E7DE] text-[#26332F] hover:bg-[#EAF3EF]"
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Original File</span>
              </button>
            )}
            {(activeDoc.processing_status === "FAILED" ||
              activeDoc.processing_status === "PROCESSED_PARTIAL") && (
              <button
                type="button"
                onClick={handleRetryProcessing}
                disabled={isRetrying}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-semibold bg-[#FDF6E9] text-[#9A6B1A] border border-[#F4E1BE] hover:bg-[#F9EBC8]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isRetrying ? "animate-spin" : ""}`} />
                <span>{isRetrying ? "Retrying..." : "Retry Processing"}</span>
              </button>
            )}
          </div>
        </div>

        {retryError && (
          <div className="mx-6 mt-3 flex items-center gap-2 rounded-lg border border-[#F1C8C4] bg-[#F9ECEB] p-2.5 text-xs text-[#C65D55]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{retryError}</span>
          </div>
        )}

        {previewTab === "chunks" ? (
          <>
            {/* Search bar inside extracted text */}
            <div className="p-4 border-b border-[#E3E7DE] bg-white">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#78847F]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search extracted text passages..."
                  className="w-full rounded-lg border border-[#D1D8CD] py-2 pl-9 pr-4 text-xs text-[#26332F] focus:border-[#185C4A] focus:outline-hidden"
                />
              </div>
            </div>

            {/* Content body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {isLoading ? (
                <div className="py-12 flex flex-col items-center justify-center text-center">
                  <Loader2 className="h-6 w-6 animate-spin text-[#185C4A]" />
                  <p className="mt-3 text-xs text-[#78847F]">
                    Loading extracted document chunks...
                  </p>
                </div>
              ) : filteredChunks.length > 0 ? (
                <div className="space-y-4">
                  <div className="text-xs text-[#78847F]">
                    Showing {filteredChunks.length} extracted chunk(s)
                  </div>

                  {filteredChunks.map((chunk, index) => (
                    <div
                      key={chunk.chunk_id || index}
                      className="rounded-lg border border-[#E3E7DE] bg-white p-4 shadow-2xs hover:border-[#438F83] transition-colors"
                    >
                      <div className="flex items-center justify-between text-[11px] font-semibold text-[#438F83] mb-2 pb-2 border-b border-[#F7F8F4]">
                        <div className="flex items-center gap-2">
                          <BookOpen className="h-3.5 w-3.5 text-[#185C4A]" />
                          <span>
                            Page {chunk.page_number}
                            {chunk.section_heading ? ` • ${chunk.section_heading}` : ""}
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-[#26332F] whitespace-pre-wrap leading-relaxed font-mono bg-[#F9FAF8] p-3 rounded border border-[#F0F2ED]">
                        {chunk.content}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-12 text-center rounded-xl border border-dashed border-[#D1D8CD] p-8">
                  <Info className="mx-auto h-8 w-8 text-[#78847F]" />
                  <h4 className="mt-2 text-sm font-bold text-[#26332F]">
                    {activeDoc.processing_status === "FAILED"
                      ? "Document Extraction Failed"
                      : activeDoc.processing_status === "PROCESSING"
                      ? "Document is Currently Being Processed"
                      : "No Extracted Chunks Available"}
                  </h4>
                  <p className="mt-1 text-xs text-[#78847F] max-w-md mx-auto">
                    {activeDoc.ai_analysis?.potential_issues?.[0] ||
                      "Click Retry Processing above or upload a valid PDF/Excel/image file."}
                  </p>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 overflow-hidden p-4 bg-[#F7F8F4] flex items-center justify-center">
            {fileLoading ? (
              <Loader2 className="h-6 w-6 animate-spin text-[#185C4A]" />
            ) : blobUrl ? (
              activeDoc.mime_type === "application/pdf" ? (
                <iframe
                  src={blobUrl}
                  title={activeDoc.original_filename}
                  className="w-full h-full rounded-lg border border-[#E3E7DE] bg-white"
                />
              ) : (
                <img
                  src={blobUrl}
                  alt={activeDoc.original_filename}
                  className="max-h-full max-w-full rounded-lg border border-[#E3E7DE] object-contain"
                />
              )
            ) : (
              <p className="text-xs text-[#78847F]">Preview unavailable for this file type.</p>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#E3E7DE] bg-[#F7F8F4] px-6 py-3">
          <span className="text-[11px] text-[#78847F]">
            Uploaded: {formatDateTime(activeDoc.created_at)}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#185C4A] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#144D3E]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
