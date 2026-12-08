"use client";

import React, { useState } from "react";
import { X, ShieldCheck, AlertCircle, CheckCircle2, XCircle, Loader2, Info } from "lucide-react";
import { DocumentItem } from "@/types/criteria";
import { verifyDocumentApi } from "@/lib/api/documents";
import { useAuth } from "@/contexts/AuthContext";

interface DocumentVerificationModalProps {
  document: DocumentItem | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const DocumentVerificationModal: React.FC<DocumentVerificationModalProps> = ({
  document,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { user } = useAuth();
  const [status, setStatus] = useState<"VERIFIED" | "REJECTED">("VERIFIED");
  const [remarks, setRemarks] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen || !document) return null;

  // Check self-verification constraint (NBA Tier-I integrity rule)
  const isUploader = Boolean(user?.id && document.uploaded_by_user_id === user.id);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isUploader) {
      setErrorMsg("Self-verification prohibited: You cannot verify evidence documents you personally uploaded.");
      return;
    }

    if (status === "REJECTED" && !rejectionReason.trim()) {
      setErrorMsg("A rejection reason is required when rejecting evidence.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      await verifyDocumentApi(document.id, {
        status,
        remarks: remarks.trim() || undefined,
        rejection_reason: status === "REJECTED" ? rejectionReason.trim() : undefined,
      });

      if (onSuccess) {
        onSuccess();
      }
      onClose();
    } catch (err: unknown) {
      let msg = "Failed to submit verification.";
      if (typeof err === "object" && err !== null && "response" in err) {
        const resp = (err as { response?: { data?: { detail?: string } } }).response;
        if (resp?.data?.detail) {
          msg = resp.data.detail;
        }
      }
      setErrorMsg(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-xl border border-[#E3E7DE] bg-white shadow-xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#E3E7DE] px-5 py-4 bg-[#F7F8F4]">
          <div className="flex items-center gap-2 text-[#185C4A]">
            <ShieldCheck className="h-5 w-5" />
            <h3 className="text-sm font-bold text-[#26332F]">
              HOD Evidence Scrutiny & Verification
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[#78847F] hover:bg-white hover:text-[#26332F]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Document Summary Card */}
          <div className="rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] p-3 text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-[#78847F]">Document:</span>
              <span className="font-semibold text-[#26332F] truncate max-w-xs">{document.original_filename}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#78847F]">SHA-256:</span>
              <span className="font-mono text-[10px] text-[#78847F]">{document.sha256_hash.substring(0, 20)}...</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#78847F]">Faculty Confirmation:</span>
              <span className="font-semibold text-[#185C4A]">{document.faculty_confirmation_status || "AWAITING_CONFIRMATION"}</span>
            </div>
          </div>

          {/* Self-verification warning */}
          {isUploader && (
            <div className="flex items-start gap-2.5 rounded-lg border border-[#F4E1BE] bg-[#FDF6E9] p-3 text-xs text-[#9A6B1A]">
              <Info className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Self-Verification Prohibited</p>
                <p className="mt-0.5 text-[11px]">
                  NBA audit rules prohibit the HOD from verifying evidence they personally uploaded. Another authorized departmental reviewer or system administrator must verify this document.
                </p>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="flex items-center gap-2 rounded-lg border border-[#F1C8C4] bg-[#F9ECEB] p-3 text-xs text-[#C65D55]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Decision Selection */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-[#26332F]">
              Verification Decision <span className="text-[#C65D55]">*</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setStatus("VERIFIED")}
                disabled={isUploader}
                className={`flex items-center justify-center gap-2 rounded-lg border p-3 text-xs font-semibold transition-all ${
                  status === "VERIFIED"
                    ? "border-[#185C4A] bg-[#EAF3EF] text-[#185C4A] ring-1 ring-[#185C4A]"
                    : "border-[#E3E7DE] bg-white text-[#78847F] hover:bg-[#F7F8F4]"
                } ${isUploader ? "opacity-50 cursor-not-allowed" : ""}`}
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Verify & Approve</span>
              </button>

              <button
                type="button"
                onClick={() => setStatus("REJECTED")}
                disabled={isUploader}
                className={`flex items-center justify-center gap-2 rounded-lg border p-3 text-xs font-semibold transition-all ${
                  status === "REJECTED"
                    ? "border-[#C65D55] bg-[#FBEAE9] text-[#C65D55] ring-1 ring-[#C65D55]"
                    : "border-[#E3E7DE] bg-white text-[#78847F] hover:bg-[#F7F8F4]"
                } ${isUploader ? "opacity-50 cursor-not-allowed" : ""}`}
              >
                <XCircle className="h-4 w-4" />
                <span>Reject Evidence</span>
              </button>
            </div>
          </div>

          {/* Verification Remarks */}
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[#26332F]">
              Verification Remarks {status === "VERIFIED" ? "(Optional)" : "(Internal)"}
            </label>
            <textarea
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g., Verified against departmental marksheets and curriculum syllabi for AY 2026-27."
              disabled={isUploader}
              className="w-full rounded-lg border border-[#D1D8CD] p-2.5 text-xs text-[#26332F] focus:border-[#185C4A] focus:outline-hidden disabled:bg-gray-100"
            />
          </div>

          {/* Rejection Reason (Mandatory if rejected) */}
          {status === "REJECTED" && (
            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#C65D55]">
                Rejection Reason <span className="text-[#C65D55]">*</span>
              </label>
              <textarea
                rows={2}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Explain why this evidence fails NBA scrutiny and what corrections are required..."
                disabled={isUploader}
                className="w-full rounded-lg border border-[#F1C8C4] p-2.5 text-xs text-[#26332F] focus:border-[#C65D55] focus:outline-hidden disabled:bg-gray-100"
              />
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E3E7DE]">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#D1D8CD] px-4 py-2 text-xs font-semibold text-[#78847F] hover:bg-[#F7F8F4]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isUploader}
              className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors ${
                status === "VERIFIED"
                  ? "bg-[#185C4A] hover:bg-[#144D3E]"
                  : "bg-[#C65D55] hover:bg-[#AC4B44]"
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                <span>Confirm {status === "VERIFIED" ? "Verification" : "Rejection"}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
