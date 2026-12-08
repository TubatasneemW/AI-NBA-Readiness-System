"use client";

import React, { useState, useEffect } from "react";
import { X, Link2, Check, AlertCircle, Loader2, CheckSquare, Square } from "lucide-react";
import { DocumentItem, NBARequirement } from "@/types/criteria";
import { linkDocumentRequirementsApi } from "@/lib/api/documents";

interface DocumentMultiLinkModalProps {
  document: DocumentItem | null;
  requirements: NBARequirement[];
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const DocumentMultiLinkModal: React.FC<DocumentMultiLinkModalProps> = ({
  document,
  requirements,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [selectedReqIds, setSelectedReqIds] = useState<string[]>([]);
  const [isPrimary, setIsPrimary] = useState(false);
  const [relevanceNote, setRelevanceNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Initialize selected requirements when document changes
  useEffect(() => {
    if (document?.linked_requirement_ids) {
      setSelectedReqIds(document.linked_requirement_ids);
    } else {
      setSelectedReqIds([]);
    }
  }, [document]);

  if (!isOpen || !document) return null;

  // Filter out legacy non-mandatory requirements
  const activeReqs = requirements.filter(
    (r) => !(r.weightage === 0 && !r.is_mandatory && r.code.toUpperCase().includes("COPO"))
  );

  const toggleRequirement = (reqId: string) => {
    setSelectedReqIds((prev) =>
      prev.includes(reqId) ? prev.filter((id) => id !== reqId) : [...prev, reqId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedReqIds.length === 0) {
      setErrorMsg("Please select at least one NBA subcriterion to link this document with.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      await linkDocumentRequirementsApi(document.id, {
        requirement_ids: selectedReqIds,
        is_primary: isPrimary,
        relevance_note: relevanceNote.trim() || undefined,
      });

      if (onSuccess) {
        onSuccess();
      }
      onClose();
    } catch (err: unknown) {
      let msg = "Failed to update requirement linkages.";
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
      <div className="w-full max-w-xl rounded-xl border border-[#E3E7DE] bg-white shadow-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E3E7DE] px-5 py-4 bg-[#F7F8F4]">
          <div className="flex items-center gap-2 text-[#185C4A]">
            <Link2 className="h-5 w-5" />
            <h3 className="text-sm font-bold text-[#26332F]">
              Associate Evidence with Subcriteria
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
          <div className="rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] p-3 text-xs">
            <span className="text-[#78847F]">Document: </span>
            <span className="font-semibold text-[#26332F]">{document.original_filename}</span>
          </div>

          {errorMsg && (
            <div className="flex items-center gap-2 rounded-lg border border-[#F1C8C4] bg-[#F9ECEB] p-3 text-xs text-[#C65D55]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Subcriteria Checkbox List */}
          <div>
            <label className="block text-xs font-bold text-[#26332F] mb-2">
              Select Applicable NBA Criterion 3 Subcriteria:
            </label>
            <div className="max-h-60 overflow-y-auto space-y-1.5 border border-[#E3E7DE] rounded-lg p-2 bg-white">
              {activeReqs.map((req) => {
                const isChecked = selectedReqIds.includes(req.id);
                return (
                  <div
                    key={req.id}
                    onClick={() => toggleRequirement(req.id)}
                    className={`flex items-start gap-2.5 p-2 rounded-md cursor-pointer transition-colors ${
                      isChecked
                        ? "bg-[#EAF3EF] border border-[#C2DFD7]"
                        : "hover:bg-[#F7F8F4] border border-transparent"
                    }`}
                  >
                    <button
                      type="button"
                      className="mt-0.5 text-[#185C4A]"
                    >
                      {isChecked ? (
                        <CheckSquare className="h-4 w-4" />
                      ) : (
                        <Square className="h-4 w-4 text-[#78847F]" />
                      )}
                    </button>
                    <div className="flex-1 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[#185C4A]">{req.code}</span>
                        <span className="font-semibold text-[#26332F]">{req.title}</span>
                        <span className="text-[10px] text-[#78847F]">({req.weightage} Marks)</span>
                      </div>
                      {req.description && (
                        <p className="text-[11px] text-[#78847F] mt-0.5 line-clamp-1">
                          {req.description}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Primary Evidence Flag */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="is_primary"
              checked={isPrimary}
              onChange={(e) => setIsPrimary(e.target.checked)}
              className="rounded border-[#D1D8CD] text-[#185C4A] focus:ring-[#185C4A]"
            />
            <label htmlFor="is_primary" className="text-xs font-medium text-[#26332F]">
              Mark as Primary Evaluative Evidence for selected subcriteria
            </label>
          </div>

          {/* Relevance Note */}
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[#26332F]">
              Relevance Notes / Auditor Guidance (Optional)
            </label>
            <input
              type="text"
              value={relevanceNote}
              onChange={(e) => setRelevanceNote(e.target.value)}
              placeholder="e.g., Supporting CIE-1 and CIE-2 questions mapped to Bloom's Level 3"
              maxLength={500}
              className="w-full rounded-lg border border-[#D1D8CD] p-2 text-xs text-[#26332F] focus:border-[#185C4A] focus:outline-hidden"
            />
          </div>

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
              disabled={isSubmitting}
              className="flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#144D3E] shadow-xs disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save Associations ({selectedReqIds.length})</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

