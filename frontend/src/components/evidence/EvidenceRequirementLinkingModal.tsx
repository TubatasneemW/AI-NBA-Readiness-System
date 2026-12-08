"use client";

import React, { useState } from "react";
import {
  X,
  Link2,
  FileText,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Info,
} from "lucide-react";
import { DocumentItem, NBARequirement } from "@/types/criteria";
import { linkRequirementEvidenceApi } from "@/lib/api/documents";
import { useAuth } from "@/contexts/AuthContext";

interface EvidenceRequirementLinkingModalProps {
  document: DocumentItem | null;
  requirements: NBARequirement[];
  isOpen: boolean;
  onClose: () => void;
  onLinkSuccess?: () => void;
}

export const EvidenceRequirementLinkingModal: React.FC<
  EvidenceRequirementLinkingModalProps
> = ({ document, requirements, isOpen, onClose, onLinkSuccess }) => {
  const { user } = useAuth();
  const [selectedReqId, setSelectedReqId] = useState<string>("");
  const [isPrimary, setIsPrimary] = useState(false);
  const [relevanceNote, setRelevanceNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen || !document) return null;

  const isHodOrAdmin =
    Boolean(user?.roles?.includes("HOD"));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReqId) {
      setErrorMsg("Please select an NBA requirement to associate this evidence with.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await linkRequirementEvidenceApi(selectedReqId, {
        document_id: document.id,
        is_primary: isPrimary,
        relevance_note: relevanceNote.trim() || undefined,
      });

      setSuccessMsg("Document successfully associated with the selected NBA requirement!");
      if (onLinkSuccess) {
        onLinkSuccess();
      }
    } catch (err: unknown) {
      let msg = "Failed to associate evidence with requirement.";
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
        <div className="flex items-center justify-between border-b border-[#E3E7DE] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAF3EF] text-[#185C4A]">
              <Link2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#26332F]">
                Link Evidence to NBA Requirement
              </h3>
              <p className="text-xs text-[#78847F] truncate max-w-xs">
                {document.original_filename}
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

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {!isHodOrAdmin && (
            <div className="flex items-start gap-2.5 rounded-lg border border-[#F2DDB8] bg-[#FBF4E8] p-3 text-xs text-[#D99A35]">
              <Info className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <strong>Role Authorization Notice:</strong> Backend authorization rules require
                Department HOD privileges to commit official evidence associations to NBA criteria.
                Faculty can prepare evidence files in the vault.
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="flex items-center gap-2 rounded-lg border border-[#F1C8C4] bg-[#F9ECEB] p-3 text-xs text-[#C65D55]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="flex items-center gap-2 rounded-lg border border-[#CCE0D9] bg-[#EAF3EF] p-3 text-xs text-[#185C4A]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Selected Document Info */}
          <div className="rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] p-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#26332F]">
              <FileText className="h-4 w-4 text-[#185C4A]" />
              <span className="truncate">{document.original_filename}</span>
            </div>
            <div className="mt-1 flex items-center justify-between text-[11px] text-[#78847F]">
              <span>Department: <strong>{document.department}</strong></span>
              <span className="font-mono text-[10px]">
                SHA: {document.sha256_hash.substring(0, 16)}...
              </span>
            </div>
          </div>

          {/* Requirement Selector */}
          <div>
            <label className="block text-xs font-bold text-[#26332F] mb-1">
              Select Target NBA Subcriterion / Requirement *
            </label>
            <select
              value={selectedReqId}
              onChange={(e) => setSelectedReqId(e.target.value)}
              className="w-full rounded-lg border border-[#D1D8CD] bg-white px-3 py-2 text-xs text-[#26332F] focus:border-[#185C4A] focus:outline-hidden"
              required
            >
              <option value="">-- Choose Requirement --</option>
              {requirements.map((req) => (
                <option key={req.id} value={req.id}>
                  {req.code}: {req.title} ({req.weightage} Marks)
                </option>
              ))}
            </select>
          </div>

          {/* Is Primary Checkbox */}
          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="is_primary"
              checked={isPrimary}
              onChange={(e) => setIsPrimary(e.target.checked)}
              className="h-4 w-4 rounded border-[#D1D8CD] text-[#185C4A] focus:ring-[#185C4A]"
            />
            <label
              htmlFor="is_primary"
              className="text-xs font-semibold text-[#26332F] cursor-pointer"
            >
              Set as Primary Documentary Evidence for this Subcriterion
            </label>
          </div>

          {/* Relevance Note */}
          <div>
            <label className="block text-xs font-bold text-[#26332F] mb-1">
              Relevance / Compliance Justification Note (Optional)
            </label>
            <textarea
              rows={3}
              value={relevanceNote}
              onChange={(e) => setRelevanceNote(e.target.value)}
              maxLength={500}
              placeholder="e.g., Section 3.1 contains the approved CIE-I syllabus question paper with Bloom's taxonomy mapping..."
              className="w-full rounded-lg border border-[#D1D8CD] p-2.5 text-xs text-[#26332F] focus:border-[#185C4A] focus:outline-hidden"
            />
            <div className="mt-1 text-right text-[10px] text-[#78847F]">
              {relevanceNote.length}/500 characters
            </div>
          </div>

          {/* Important note */}
          <p className="text-[11px] text-[#78847F] bg-[#F7F8F4] p-2.5 rounded border border-[#E3E7DE]">
            * Note: Linking a document associates evidentiary backing with the requirement. It does
            <strong> NOT</strong> automatically mark the requirement as evaluated or pass. Evaluation
            is computed deterministically via the backend rule engine.
          </p>

          {/* Footer buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E3E7DE]">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-[#D1D8CD] bg-white px-4 py-2 text-xs font-semibold text-[#26332F] hover:bg-[#F7F8F4]"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting || !isHodOrAdmin || !selectedReqId}
              className="flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#144D3E] disabled:opacity-50 transition-colors shadow-xs"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Linking Evidence...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Confirm Association</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

