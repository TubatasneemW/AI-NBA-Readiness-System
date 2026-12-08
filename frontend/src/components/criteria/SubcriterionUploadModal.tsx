"use client";

import React, { useState, useRef } from "react";
import {
  X,
  UploadCloud,
  FileText,
  AlertCircle,
  CheckCircle2,
  Loader2,
  FileSpreadsheet,
  FileType,
} from "lucide-react";
import {
  uploadDocumentApi,
  getDocumentApi,
  retryDocumentProcessingApi,
} from "@/lib/api/documents";
import { DocumentItem } from "@/types/criteria";

interface SubcriterionUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  subcriterionCode: string;
  subcriterionTitle: string;
  academicYearId: string;
  department: string;
  onSuccess?: () => void;
}

export const SubcriterionUploadModal: React.FC<SubcriterionUploadModalProps> = ({
  isOpen,
  onClose,
  subcriterionCode,
  subcriterionTitle,
  academicYearId,
  department,
  onSuccess,
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [processedDoc, setProcessedDoc] = useState<DocumentItem | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setErrorMsg(null);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setSelectedFile(e.dataTransfer.files[0]);
      setErrorMsg(null);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setErrorMsg("Please select a file to upload.");
      return;
    }

    setIsUploading(true);
    setProgress(0);
    setErrorMsg(null);

    try {
      const uploadRes = await uploadDocumentApi(
        selectedFile,
        academicYearId,
        department,
        (pe) => {
          if (pe.total) {
            setProgress(Math.round((pe.loaded * 100) / pe.total));
          }
        },
        subcriterionCode
      );

      setIsAnalyzing(true);
      let latestDoc = await getDocumentApi(uploadRes.document_id);
      for (let attempt = 0; attempt < 12; attempt++) {
        if (
          latestDoc.processing_status === "PROCESSED" ||
          latestDoc.processing_status === "PROCESSED_PARTIAL" ||
          latestDoc.processing_status === "FAILED"
        ) {
          if (latestDoc.ai_analysis || latestDoc.processing_status === "FAILED") {
            break;
          }
        }
        await new Promise((r) => setTimeout(r, 1000));
        latestDoc = await getDocumentApi(uploadRes.document_id);
      }

      setProcessedDoc(latestDoc);
      setIsSuccess(true);
      if (onSuccess) onSuccess();
    } catch (err: unknown) {
      let msg = "Upload failed. Please ensure file size is under 25MB.";
      if (typeof err === "object" && err !== null && "response" in err) {
        const resp = (err as { response?: { data?: { detail?: string } } }).response;
        if (resp?.data?.detail) {
          msg = resp.data.detail;
        }
      }
      setErrorMsg(msg);
    } finally {
      setIsUploading(false);
      setIsAnalyzing(false);
    }
  };

  const handleRetry = async () => {
    if (!processedDoc) return;
    setIsAnalyzing(true);
    setErrorMsg(null);
    try {
      const updated = await retryDocumentProcessingApi(processedDoc.id, subcriterionCode);
      setProcessedDoc(updated);
      if (onSuccess) onSuccess();
    } catch {
      setErrorMsg("Retry failed. Please upload a valid file.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleResetAndClose = () => {
    setIsSuccess(false);
    setSelectedFile(null);
    setProcessedDoc(null);
    setErrorMsg(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-xl border border-[#E3E7DE] bg-white shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E3E7DE] px-5 py-4 bg-[#F7F8F4]">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#185C4A]">
              Subcriterion Evidence Upload
            </span>
            <h3 className="text-sm font-bold text-[#26332F] mt-0.5">
              {subcriterionTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[#78847F] hover:bg-white hover:text-[#26332F] transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {errorMsg && (
            <div className="flex items-center gap-2 rounded-lg border border-[#F1C8C4] bg-[#F9ECEB] p-3 text-xs text-[#C65D55]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {isSuccess && processedDoc ? (
            <div className="py-3 space-y-3 text-xs">
              <div className="flex items-center justify-between rounded-lg border border-[#C2DFD7] bg-[#EAF3EF] p-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-[#185C4A] shrink-0" />
                  <div>
                    <h4 className="font-bold text-[#26332F]">
                      {processedDoc.processing_status === "FAILED"
                        ? "Processing Failed"
                        : "Extraction & AI Analysis Complete"}
                    </h4>
                    <p className="text-[11px] text-[#78847F]">
                      Status: <strong>{processedDoc.processing_status}</strong> • Auto-linked:{" "}
                      <strong>
                        {processedDoc.linked_requirement_codes?.join(", ") || subcriterionCode}
                      </strong>
                    </p>
                  </div>
                </div>
                {processedDoc.processing_status === "FAILED" && (
                  <button
                    type="button"
                    onClick={handleRetry}
                    disabled={isAnalyzing}
                    className="rounded-md bg-[#C65D55] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#A94B44]"
                  >
                    {isAnalyzing ? "Retrying..." : "Retry"}
                  </button>
                )}
              </div>

              {processedDoc.ai_analysis && (
                <div className="rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] p-3.5 space-y-2">
                  <p className="text-[#26332F] leading-relaxed">
                    {processedDoc.ai_analysis.summary}
                  </p>
                  {(processedDoc.ai_analysis.missing_information?.length ?? 0) > 0 && (
                    <div className="text-[11px] text-[#9A6B1A]">
                      <strong>Missing Items:</strong>{" "}
                      {(processedDoc.ai_analysis.missing_information || []).join(", ")}
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="rounded-lg bg-[#185C4A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#124739]"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Drag & Drop Area */}
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className="flex flex-col items-center justify-center border-2 border-dashed border-[#C2DFD7] rounded-xl bg-[#F4F9F7] p-6 text-center cursor-pointer hover:bg-[#EAF3EF] transition-colors"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  onChange={handleFileChange}
                  accept=".pdf,.png,.jpg,.jpeg,.xlsx,.xls"
                  className="hidden"
                />
                <UploadCloud className="h-10 w-10 text-[#185C4A] mb-2" />
                <p className="text-xs font-bold text-[#26332F]">
                  Click to browse or drag and drop evidence files
                </p>
                <p className="text-[11px] text-[#78847F] mt-1">
                  Supported formats: PDF, Excel (.xlsx, .xls), PNG, JPEG (Max 25MB)
                </p>
              </div>

              {/* Selected File Card */}
              {selectedFile && (
                <div className="flex items-center justify-between rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] p-3">
                  <div className="flex items-center gap-2.5 truncate">
                    {selectedFile.name.endsWith(".xlsx") || selectedFile.name.endsWith(".xls") ? (
                      <FileSpreadsheet className="h-5 w-5 text-[#185C4A] shrink-0" />
                    ) : (
                      <FileText className="h-5 w-5 text-[#185C4A] shrink-0" />
                    )}
                    <div className="truncate">
                      <p className="text-xs font-semibold text-[#26332F] truncate">
                        {selectedFile.name}
                      </p>
                      <p className="text-[10px] text-[#78847F]">
                        {(selectedFile.size / 1024).toFixed(1)} KB
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedFile(null);
                    }}
                    className="text-[#78847F] hover:text-[#C65D55] p-1"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              {/* Progress bar */}
              {isUploading && (
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-[#78847F]">
                    <span>Uploading & Queuing Extraction...</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-[#E3E7DE] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#185C4A] transition-all duration-300"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Notice */}
              <div className="rounded-lg bg-[#F7F8F4] p-3 text-[11px] text-[#78847F] border border-[#E3E7DE]">
                <strong className="text-[#26332F]">AI Workflow:</strong> Upon upload, the system extracts content, runs AI analysis for {subcriterionCode}, identifies missing information, and places the document in <em>Awaiting Faculty Review</em>.
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        {!isSuccess && (
          <div className="flex items-center justify-between border-t border-[#E3E7DE] px-5 py-3.5 bg-[#F7F8F4]">
            <button
              type="button"
              onClick={onClose}
              disabled={isUploading}
              className="rounded-lg border border-[#E3E7DE] bg-white px-4 py-2 text-xs font-semibold text-[#26332F] hover:bg-[#F9FAF8] transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleUpload}
              disabled={isUploading || !selectedFile}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#124739] transition-colors disabled:opacity-50"
            >
              {isUploading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>{isAnalyzing ? "Analyzing Document..." : "Uploading..."}</span>
                </>
              ) : (
                <>
                  <UploadCloud className="h-3.5 w-3.5" />
                  <span>Upload & Analyze</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

