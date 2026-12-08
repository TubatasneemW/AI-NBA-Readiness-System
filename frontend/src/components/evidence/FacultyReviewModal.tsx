"use client";

import React, { useState } from "react";
import {
  X,
  CheckCircle,
  AlertTriangle,
  Loader2,
  AlertCircle,
  FileText,
  Sparkles,
  RefreshCw,
  Check,
  ShieldCheck,
  Info,
} from "lucide-react";
import { DocumentItem } from "@/types/criteria";
import { confirmDocumentApi, analyzeDocumentApi } from "@/lib/api/documents";

interface FacultyReviewModalProps {
  document: DocumentItem | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const C3_SUBCRITERIA = [
  { code: "REQ_3_1", label: "3.1 Continuous Assessment" },
  { code: "REQ_3_2", label: "3.2 Semester End Examination" },
  { code: "REQ_3_3", label: "3.3 Laboratory Work & Workshop" },
  { code: "REQ_3_4", label: "3.4 Industrial Training / Internship" },
  { code: "REQ_3_5", label: "3.5 Projects Evaluation" },
  { code: "REQ_3_6", label: "3.6 Sustainable Development Goals" },
  { code: "REQ_3_7", label: "3.7 Course Outcome Attainment" },
  { code: "REQ_3_8", label: "3.8 PO/PSO Attainment" },
];

export const FacultyReviewModal: React.FC<FacultyReviewModalProps> = ({
  document,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [currentDoc, setCurrentDoc] = useState<DocumentItem | null>(document);
  const [selectedSubcriteria, setSelectedSubcriteria] = useState<string[]>(
    document?.linked_requirement_codes || []
  );
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Sync state when document changes
  React.useEffect(() => {
    setCurrentDoc(document);
    setSelectedSubcriteria(document?.linked_requirement_codes || []);
    setNotes(document?.faculty_confirmation_notes || "");
  }, [document]);

  if (!isOpen || !currentDoc) return null;

  const analysis = currentDoc.ai_analysis;

  const handleToggleSubcriterion = (code: string) => {
    setSelectedSubcriteria((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const handleReAnalyze = async () => {
    setIsAnalyzing(true);
    setErrorMsg(null);
    try {
      const updated = await analyzeDocumentApi(
        currentDoc.id,
        selectedSubcriteria[0] || "REQ_3_1"
      );
      setCurrentDoc(updated);
      if (updated.linked_requirement_codes) {
        setSelectedSubcriteria(updated.linked_requirement_codes);
      }
    } catch {
      setErrorMsg("Failed to re-run AI document analysis.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleDecision = async (decision: "CONFIRMED" | "NEEDS_CORRECTION") => {
    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      await confirmDocumentApi(currentDoc.id, {
        status: decision,
        notes: notes.trim() || undefined,
        linked_requirement_codes: selectedSubcriteria,
      });

      if (onSuccess) {
        onSuccess();
      }
      onClose();
    } catch (err: unknown) {
      let msg = "Failed to submit review decision.";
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
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-xl border border-[#E3E7DE] bg-white shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E3E7DE] px-6 py-4 bg-[#F7F8F4]">
          <div className="flex items-center gap-2.5 text-[#185C4A]">
            <Sparkles className="h-5 w-5 text-[#185C4A]" />
            <div>
              <h3 className="text-sm font-bold text-[#26332F]">
                Faculty Review & AI Document Analysis
              </h3>
              <p className="text-[11px] text-[#78847F]">
                Verify AI analysis findings and confirm subcriterion evidence associations
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#78847F] hover:bg-white hover:text-[#26332F] transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {errorMsg && (
            <div className="flex items-center gap-2 rounded-lg border border-[#F1C8C4] bg-[#F9ECEB] p-3 text-xs text-[#C65D55]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Document Summary Bar */}
          <div className="rounded-xl border border-[#E3E7DE] bg-[#F7F8F4] p-4 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-[#185C4A]" />
                <span className="font-bold text-[#26332F] truncate max-w-md">
                  {currentDoc.original_filename}
                </span>
              </div>
              <span className="font-mono text-[11px] text-[#78847F]">
                {(currentDoc.file_size_bytes / 1024).toFixed(1)} KB
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#78847F] pt-1 border-t border-[#E8ECE4]">
              <span>Type: <strong className="text-[#26332F]">{currentDoc.mime_type.split("/")[1]?.toUpperCase() || "FILE"}</strong></span>
              <span>Processing: <strong className="text-[#185C4A]">{currentDoc.processing_status}</strong></span>
              <span>Review Status: <strong className="text-[#185C4A]">{currentDoc.faculty_confirmation_status || "Awaiting Review"}</strong></span>
            </div>
          </div>

          {/* AI Analysis Section */}
          <div className="rounded-xl border border-[#C2DFD7] bg-[#F4F9F7] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#185C4A]" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#185C4A]">
                  AI Document Analysis Results
                </h4>
              </div>
              <button
                type="button"
                onClick={handleReAnalyze}
                disabled={isAnalyzing}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#185C4A] hover:underline disabled:opacity-50"
              >
                <RefreshCw className={`h-3 w-3 ${isAnalyzing ? "animate-spin" : ""}`} />
                <span>Re-analyze</span>
              </button>
            </div>

            {analysis ? (
              <div className="space-y-4 text-xs">
                {/* Summary narrative */}
                <p className="text-[#26332F] leading-relaxed bg-white p-3 rounded-lg border border-[#E3E7DE]">
                  {analysis.summary || "Document parsed and indexed."}
                </p>

                {/* Structured Checkpoints Table */}
                <div className="overflow-hidden rounded-lg border border-[#E3E7DE] bg-white">
                  <table className="w-full text-left">
                    <thead className="bg-[#F7F8F4] border-b border-[#E3E7DE] text-[11px] text-[#78847F]">
                      <tr>
                        <th className="py-2 px-3 font-semibold">Verification Checkpoint</th>
                        <th className="py-2 px-3 font-semibold">AI Assessment</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E3E7DE] text-xs">
                      <tr>
                        <td className="py-2.5 px-3 font-medium text-[#26332F]">Document Readable</td>
                        <td className="py-2.5 px-3">
                          {analysis.document_readable ? (
                            <span className="inline-flex items-center gap-1 text-[#185C4A] font-semibold">
                              <Check className="h-3.5 w-3.5 text-[#185C4A]" /> Yes
                            </span>
                          ) : (
                            <span className="text-[#C65D55] font-semibold">No / OCR Needed</span>
                          )}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2.5 px-3 font-medium text-[#26332F]">Relevant to Selected Subcriterion</td>
                        <td className="py-2.5 px-3">
                          {analysis.is_relevant ? (
                            <span className="inline-flex items-center gap-1 text-[#185C4A] font-semibold">
                              <Check className="h-3.5 w-3.5 text-[#185C4A]" /> Highly Relevant
                            </span>
                          ) : (
                            <span className="text-[#D99A35] font-semibold">Partially Relevant</span>
                          )}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2.5 px-3 font-medium text-[#26332F]">Assessment / Academic Records Found</td>
                        <td className="py-2.5 px-3">
                          {analysis.assessment_records_found ? (
                            <span className="inline-flex items-center gap-1 text-[#185C4A] font-semibold">
                              <Check className="h-3.5 w-3.5 text-[#185C4A]" /> Detected in Document
                            </span>
                          ) : (
                            <span className="text-[#78847F]">Narrative Only</span>
                          )}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Present Items */}
                {analysis.required_information_present && analysis.required_information_present.length > 0 && (
                  <div>
                    <span className="text-[11px] font-bold text-[#185C4A] block mb-1.5">
                      Required Information Present:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {analysis.required_information_present.map((item, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 bg-white border border-[#C2DFD7] text-[#185C4A] px-2 py-0.5 rounded text-[11px]"
                        >
                          <Check className="h-3 w-3" /> {item}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Missing Information */}
                {analysis.missing_information && analysis.missing_information.length > 0 && (
                  <div>
                    <span className="text-[11px] font-bold text-[#D99A35] block mb-1.5">
                      Missing Information / Required Additions:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {analysis.missing_information.map((item, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 bg-[#FDF8EE] border border-[#F2DEB5] text-[#9A6B1A] px-2 py-0.5 rounded text-[11px]"
                        >
                          <AlertTriangle className="h-3 w-3" /> {item}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Recommendations */}
                {analysis.recommendations && analysis.recommendations.length > 0 && (
                  <div className="rounded-lg bg-white p-3 border border-[#E3E7DE] space-y-1">
                    <span className="text-[11px] font-bold text-[#26332F] flex items-center gap-1">
                      <Info className="h-3.5 w-3.5 text-[#185C4A]" /> AI Recommendations:
                    </span>
                    <ul className="list-disc pl-4 space-y-0.5 text-[#78847F] text-[11px]">
                      {analysis.recommendations.map((rec, idx) => (
                        <li key={idx}>{rec}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-4 text-xs text-[#78847F]">
                AI analysis has not yet run on this document.
                <button
                  type="button"
                  onClick={handleReAnalyze}
                  className="block mx-auto mt-2 text-[#185C4A] font-semibold underline"
                >
                  Run AI Analysis Now
                </button>
              </div>
            )}
          </div>

          {/* Subcriteria Association Checklist */}
          <div>
            <label className="block text-xs font-bold text-[#26332F] mb-1">
              Associate with Criterion 3 Subcriteria:
            </label>
            <p className="text-[11px] text-[#78847F] mb-2.5">
              Select all subcriteria that this document genuinely supports
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {C3_SUBCRITERIA.map((sub) => {
                const isChecked = selectedSubcriteria.includes(sub.code);
                return (
                  <label
                    key={sub.code}
                    className={`flex items-center gap-2 p-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                      isChecked
                        ? "border-[#185C4A] bg-[#EAF3EF] text-[#185C4A] font-medium"
                        : "border-[#E3E7DE] bg-white text-[#26332F] hover:bg-[#F7F8F4]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleToggleSubcriterion(sub.code)}
                      className="rounded text-[#185C4A] focus:ring-[#185C4A] h-3.5 w-3.5"
                    />
                    <span>{sub.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Faculty Remarks Field */}
          <div>
            <label className="block text-xs font-bold text-[#26332F] mb-1">
              Faculty Review Remarks / Attestation Notes (Optional):
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="e.g. Verified CIE marks against university attendance and approved scheme."
              className="w-full rounded-lg border border-[#E3E7DE] p-2.5 text-xs text-[#26332F] focus:border-[#185C4A] focus:outline-hidden"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between border-t border-[#E3E7DE] px-6 py-4 bg-[#F7F8F4]">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-lg border border-[#E3E7DE] bg-white px-4 py-2 text-xs font-semibold text-[#26332F] hover:bg-[#F9FAF8] transition-colors"
          >
            Cancel
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => handleDecision("NEEDS_CORRECTION")}
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D99A35] bg-[#FFFBF0] px-4 py-2 text-xs font-semibold text-[#9A6B1A] hover:bg-[#FDF6E9] transition-colors disabled:opacity-50"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>Flag for Correction</span>
            </button>

            <button
              type="button"
              onClick={() => handleDecision("CONFIRMED")}
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#124739] shadow-xs transition-colors disabled:opacity-50"
            >
              {isSubmitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CheckCircle className="h-3.5 w-3.5" />
              )}
              <span>Approve Analysis</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

