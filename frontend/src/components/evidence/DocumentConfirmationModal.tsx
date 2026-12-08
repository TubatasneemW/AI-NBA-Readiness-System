"use client";

import React, { useState } from "react";
import { X, CheckCircle, AlertTriangle, Loader2, AlertCircle, FileCheck } from "lucide-react";
import { DocumentItem } from "@/types/criteria";
import { confirmDocumentApi } from "@/lib/api/documents";

interface DocumentConfirmationModalProps {
  document: DocumentItem | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const DocumentConfirmationModal: React.FC<DocumentConfirmationModalProps> = ({
  document,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [status, setStatus] = useState<"CONFIRMED" | "NEEDS_CORRECTION">("CONFIRMED");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen || !document) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      await confirmDocumentApi(document.id, {
        status,
        notes: notes.trim() || undefined,
      });

      if (onSuccess) {
        onSuccess();
      }
      onClose();
    } catch (err: unknown) {
      let msg = "Failed to submit faculty confirmation.";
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
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E3E7DE] px-5 py-4 bg-[#F7F8F4]">
          <div className="flex items-center gap-2 text-[#185C4A]">
            <FileCheck className="h-5 w-5" />
            <h3 className="text-sm font-bold text-[#26332F]">
              Faculty Attestation & Confirmation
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
          {/* Document Summary */}
          <div className="rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] p-3 text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-[#78847F]">Document:</span>
              <span className="font-semibold text-[#26332F] truncate max-w-xs">{document.original_filename}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#78847F]">Current Status:</span>
              <span className="font-semibold text-[#185C4A]">{document.faculty_confirmation_status || "AWAITING_CONFIRMATION"}</span>
            </div>
          </div>

          {errorMsg && (
            <div className="flex items-center gap-2 rounded-lg border border-[#F1C8C4] bg-[#F9ECEB] p-3 text-xs text-[#C65D55]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Status Choice */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-[#26332F]">
              Faculty Confirmation Decision <span className="text-[#C65D55]">*</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setStatus("CONFIRMED")}
                className={`flex items-center justify-center gap-2 rounded-lg border p-3 text-xs font-semibold transition-all ${
                  status === "CONFIRMED"
                    ? "border-[#185C4A] bg-[#EAF3EF] text-[#185C4A] ring-1 ring-[#185C4A]"
                    : "border-[#E3E7DE] bg-white text-[#78847F] hover:bg-[#F7F8F4]"
                }`}
              >
                <CheckCircle className="h-4 w-4" />
                <span>Confirm & Attest</span>
              </button>

              <button
                type="button"
                onClick={() => setStatus("NEEDS_CORRECTION")}
                className={`flex items-center justify-center gap-2 rounded-lg border p-3 text-xs font-semibold transition-all ${
                  status === "NEEDS_CORRECTION"
                    ? "border-[#D99A35] bg-[#FDF6E9] text-[#9A6B1A] ring-1 ring-[#D99A35]"
                    : "border-[#E3E7DE] bg-white text-[#78847F] hover:bg-[#F7F8F4]"
                }`}
              >
                <AlertTriangle className="h-4 w-4" />
                <span>Needs Correction</span>
              </button>
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[#26332F]">
              Attestation Notes / Discrepancy Details
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                status === "CONFIRMED"
                  ? "e.g., Confirmed that student marks and CO mappings match the official evaluation ledger."
                  : "Detail any missing records, calculation errors, or revisions required..."
              }
              className="w-full rounded-lg border border-[#D1D8CD] p-2.5 text-xs text-[#26332F] focus:border-[#185C4A] focus:outline-hidden"
            />
          </div>

          <p className="text-[11px] text-[#78847F] leading-relaxed">
            Faculty confirmation records your digital attestation under institutional NBA accreditation protocol. This status remains distinct from administrative HOD verification.
          </p>

          {/* Actions */}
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
              disabled={isSubmitting}
              className="flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#144D3E] shadow-xs disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                <span>Submit Attestation</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

