"use client";

import React, { useState, useRef, DragEvent, ChangeEvent } from "react";
import {
  UploadCloud,
  FileText,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  FileCheck,
  FileWarning,
} from "lucide-react";
import { formatFileSize } from "@/lib/utils/formatting";
import {
  ALLOWED_EVIDENCE_EXTENSIONS,
  ALLOWED_EVIDENCE_MIME_TYPES,
  MAX_EVIDENCE_FILE_SIZE_BYTES,
  MAX_EVIDENCE_FILE_SIZE_MB,
} from "@/constants/evidence";
import { uploadDocumentApi } from "@/lib/api/documents";
import { DocumentUploadResponse } from "@/types/evidence";

interface QueuedFile {
  id: string;
  file: File;
  progress: number;
  status: "idle" | "uploading" | "success" | "error";
  errorMessage?: string;
  result?: DocumentUploadResponse;
}

interface DocumentUploaderProps {
  academicYearId: string;
  department: string;
  categoryTitle?: string;
  onUploadComplete?: (results: DocumentUploadResponse[]) => void;
  onCancel?: () => void;
}

export const DocumentUploader: React.FC<DocumentUploaderProps> = ({
  academicYearId,
  department,
  categoryTitle,
  onUploadComplete,
  onCancel,
}) => {
  const [queuedFiles, setQueuedFiles] = useState<QueuedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateFile = (file: File): string | null => {
    // Check size
    if (file.size > MAX_EVIDENCE_FILE_SIZE_BYTES) {
      return `File exceeds maximum limit of ${MAX_EVIDENCE_FILE_SIZE_MB} MB. (${formatFileSize(
        file.size
      )})`;
    }

    // Check extension
    const ext = "." + file.name.split(".").pop()?.toLowerCase();
    const isAllowedExt = ALLOWED_EVIDENCE_EXTENSIONS.includes(ext);
    const isAllowedMime = ALLOWED_EVIDENCE_MIME_TYPES.includes(file.type);

    if (!isAllowedExt && !isAllowedMime) {
      return `Unsupported file format '${ext || file.type}'. Backend storage permits PDF, PNG, and JPEG documents only.`;
    }

    return null;
  };

  const handleAddFiles = (files: FileList | File[]) => {
    setGeneralError(null);
    const newItems: QueuedFile[] = [];

    Array.from(files).forEach((file) => {
      const error = validateFile(file);
      newItems.push({
        id: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
        file,
        progress: 0,
        status: error ? "error" : "idle",
        errorMessage: error || undefined,
      });
    });

    setQueuedFiles((prev) => [...prev, ...newItems]);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleAddFiles(e.dataTransfer.files);
    }
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleAddFiles(e.target.files);
    }
    // Reset file input so user can choose same file again if desired
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleRemoveFile = (id: string) => {
    if (isUploading) return;
    setQueuedFiles((prev) => prev.filter((item) => item.id !== id));
  };

  const handleUploadAll = async () => {
    const validFiles = queuedFiles.filter(
      (item) => item.status === "idle" && !item.errorMessage
    );

    if (validFiles.length === 0) {
      setGeneralError("Please select at least one valid file to upload.");
      return;
    }

    if (!academicYearId) {
      setGeneralError("Active Academic Year is missing. Please reload workspace.");
      return;
    }

    setIsUploading(true);
    setGeneralError(null);
    const completedResults: DocumentUploadResponse[] = [];

    for (const item of validFiles) {
      // Mark file as uploading
      setQueuedFiles((prev) =>
        prev.map((f) =>
          f.id === item.id ? { ...f, status: "uploading", progress: 10 } : f
        )
      );

      try {
        const result = await uploadDocumentApi(
          item.file,
          academicYearId,
          department,
          (progressEvent) => {
            const percent = progressEvent.total
              ? Math.round((progressEvent.loaded * 90) / progressEvent.total)
              : 50;
            setQueuedFiles((prev) =>
              prev.map((f) =>
                f.id === item.id ? { ...f, progress: Math.max(10, percent) } : f
              )
            );
          }
        );

        setQueuedFiles((prev) =>
          prev.map((f) =>
            f.id === item.id
              ? {
                  ...f,
                  status: "success",
                  progress: 100,
                  result,
                }
              : f
          )
        );
        completedResults.push(result);
      } catch (err: unknown) {
        let msg = "Upload failed. Please check network and file validity.";
        if (typeof err === "object" && err !== null && "response" in err) {
          const resp = (err as { response?: { data?: { detail?: string } } }).response;
          if (resp?.data?.detail) {
            msg = resp.data.detail;
          }
        }
        setQueuedFiles((prev) =>
          prev.map((f) =>
            f.id === item.id
              ? {
                  ...f,
                  status: "error",
                  errorMessage: msg,
                }
              : f
          )
        );
      }
    }

    setIsUploading(false);

    if (completedResults.length > 0 && onUploadComplete) {
      onUploadComplete(completedResults);
    }
  };

  const validFilesCount = queuedFiles.filter(
    (f) => f.status === "idle" && !f.errorMessage
  ).length;

  const successCount = queuedFiles.filter((f) => f.status === "success").length;

  return (
    <div className="space-y-4">
      {/* Category context indicator */}
      {categoryTitle && (
        <div className="flex items-center justify-between rounded-lg bg-[#F7F8F4] border border-[#E3E7DE] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <FileCheck className="h-4 w-4 text-[#185C4A]" />
            <span className="text-xs font-bold text-[#26332F]">
              Target Category: <span className="text-[#185C4A]">{categoryTitle}</span>
            </span>
          </div>
          <span className="text-[11px] text-[#78847F]">
            Dept: <strong className="text-[#26332F]">{department}</strong>
          </span>
        </div>
      )}

      {/* Drag & Drop Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition-colors cursor-pointer ${
          isDragging
            ? "border-[#185C4A] bg-[#EAF3EF]"
            : "border-[#D1D8CD] bg-white hover:border-[#438F83] hover:bg-[#F9FAF8]"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
          onChange={handleFileInputChange}
          className="hidden"
          disabled={isUploading}
        />

        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EAF3EF] text-[#185C4A] mb-3">
          <UploadCloud className="h-6 w-6" />
        </div>

        <p className="text-sm font-semibold text-[#26332F]">
          Click to browse or drag and drop files here
        </p>
        <p className="mt-1 text-xs text-[#78847F]">
          Supported: <strong>PDF, PNG, JPEG</strong> (Strictly validated by backend) • Max:{" "}
          <strong>{MAX_EVIDENCE_FILE_SIZE_MB} MB per file</strong>
        </p>
        <p className="mt-0.5 text-[11px] text-[#438F83]">
          Multi-file selection supported • Automated SHA-256 integrity verification
        </p>
      </div>

      {generalError && (
        <div className="flex items-center gap-2 rounded-lg border border-[#F1C8C4] bg-[#F9ECEB] p-3 text-xs text-[#C65D55]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{generalError}</span>
        </div>
      )}

      {/* Queued Files List */}
      {queuedFiles.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#26332F] px-1">
            <span>Selected Files ({queuedFiles.length})</span>
            {successCount > 0 && (
              <span className="text-[#185C4A] font-bold">
                ✓ {successCount} Uploaded Successfully
              </span>
            )}
          </div>

          <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
            {queuedFiles.map((item) => (
              <div
                key={item.id}
                className="flex flex-col rounded-lg border border-[#E3E7DE] bg-white p-3 shadow-xs"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 overflow-hidden">
                    <FileText className="h-4 w-4 text-[#185C4A] shrink-0" />
                    <div className="overflow-hidden">
                      <p className="text-xs font-semibold text-[#26332F] truncate">
                        {item.file.name}
                      </p>
                      <p className="text-[10px] text-[#78847F]">
                        {formatFileSize(item.file.size)} • {item.file.type || "Document"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {item.status === "uploading" && (
                      <span className="flex items-center gap-1 text-[11px] text-[#185C4A] font-semibold">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        {item.progress}%
                      </span>
                    )}

                    {item.status === "success" && (
                      <span className="flex items-center gap-1 rounded bg-[#EAF3EF] px-2 py-0.5 text-[10px] font-bold text-[#185C4A]">
                        <CheckCircle2 className="h-3 w-3" />
                        Queued for Processing
                      </span>
                    )}

                    {item.status === "error" && (
                      <span className="flex items-center gap-1 rounded bg-[#F9ECEB] px-2 py-0.5 text-[10px] font-semibold text-[#C65D55]">
                        <FileWarning className="h-3 w-3" />
                        Error
                      </span>
                    )}

                    {item.status !== "uploading" && (
                      <button
                        type="button"
                        onClick={() => handleRemoveFile(item.id)}
                        className="rounded p-1 text-[#78847F] hover:bg-[#F7F8F4] hover:text-[#C65D55] transition-colors"
                        title="Remove file"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Progress bar */}
                {item.status === "uploading" && (
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E3E7DE]">
                    <div
                      className="h-full bg-[#185C4A] transition-all duration-300"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                )}

                {/* Error message detail */}
                {item.errorMessage && (
                  <p className="mt-1 text-[11px] text-[#C65D55]">
                    {item.errorMessage}
                  </p>
                )}

                {/* Result Hash */}
                {item.result && (
                  <div className="mt-1 flex items-center justify-between text-[10px] font-mono text-[#78847F]">
                    <span>SHA-256: {item.result.sha256_hash.substring(0, 16)}...</span>
                    {item.result.is_duplicate && (
                      <span className="text-[#D99A35] font-sans font-semibold">
                        (Duplicate content detected)
                      </span>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E3E7DE]">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isUploading}
            className="rounded-lg border border-[#D1D8CD] bg-white px-4 py-2 text-xs font-semibold text-[#26332F] hover:bg-[#F7F8F4] disabled:opacity-50"
          >
            Close
          </button>
        )}

        <button
          type="button"
          onClick={handleUploadAll}
          disabled={isUploading || validFilesCount === 0}
          className="flex items-center gap-2 rounded-lg bg-[#185C4A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#144D3E] shadow-xs disabled:opacity-50 transition-colors"
        >
          {isUploading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Uploading ({validFilesCount} remaining)...</span>
            </>
          ) : (
            <>
              <UploadCloud className="h-3.5 w-3.5" />
              <span>
                Upload {validFilesCount > 0 ? `(${validFilesCount}) File(s)` : "Documents"}
              </span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

