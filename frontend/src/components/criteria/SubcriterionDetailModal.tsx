"use client";

import React, { useState } from "react";
import {
  X,
  Play,
  UploadCloud,
  FileText,
  Sparkles,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  FileSpreadsheet,
  Download,
  Eye,
} from "lucide-react";
import { DocumentItem, NBARequirement } from "@/types/criteria";
import { RequirementSummary } from "@/types/digitalTwin";
import { StatusBadge } from "@/components/common/StatusBadge";
import { triggerRequirementEvaluationApi } from "@/lib/api/evaluation";
import { downloadDocumentApi } from "@/lib/api/documents";

interface SubcriterionDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  subcriterion: {
    code: string;
    num: string;
    name: string;
    max: number;
    obtained: number;
    isEvaluated: boolean;
    status: string;
    readinessPct: number | null;
  } | null;
  requirement?: NBARequirement;
  summary?: RequirementSummary;
  documents: DocumentItem[];
  academicYearId: string;
  department: string;
  onUploadClick: () => void;
  onReviewDocClick: (doc: DocumentItem) => void;
  onSuccess?: () => void;
}

export const SubcriterionDetailModal: React.FC<SubcriterionDetailModalProps> = ({
  isOpen,
  onClose,
  subcriterion,
  requirement,
  summary,
  documents,
  academicYearId,
  department,
  onUploadClick,
  onReviewDocClick,
  onSuccess,
}) => {
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evalResultMsg, setEvalResultMsg] = useState<string | null>(null);
  const [evalDetails, setEvalDetails] = useState<{
    status: string;
    score: number;
    max: number;
    readinessPct: number;
    missing: string[];
    recommendations: string[];
    limitations: string[];
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen || !subcriterion) return null;

  // Filter documents linked to this subcriterion
  const linkedDocs = documents.filter((d) =>
    d.linked_requirement_codes?.includes(subcriterion.code) ||
    (requirement && d.linked_requirement_ids?.includes(requirement.id))
  );

  const handleEvaluate = async () => {
    if (!requirement) {
      setErrorMsg("Requirement configuration not found in database.");
      return;
    }

    setIsEvaluating(true);
    setEvalResultMsg(null);
    setErrorMsg(null);

    try {
      const resp = await triggerRequirementEvaluationApi(requirement.id, {
        academic_year_id: academicYearId,
        department,
        context: {},
        notes: `Deterministic evaluation triggered from ${subcriterion.num} subcriterion card`,
      });

      const findings = (resp as any).ai_findings || {};
      const readinessPct =
        typeof findings.readiness_percentage === "number"
          ? findings.readiness_percentage
          : resp.max_score > 0
          ? Number(((resp.score_attained / resp.max_score) * 100).toFixed(1))
          : 0;

      setEvalDetails({
        status: resp.status,
        score: resp.score_attained,
        max: resp.max_score,
        readinessPct,
        missing: Array.isArray(findings.missing_requirements) ? findings.missing_requirements : [],
        recommendations: Array.isArray(findings.recommendations) ? findings.recommendations : [],
        limitations: Array.isArray(resp.limitations) ? resp.limitations : [],
      });

      setEvalResultMsg(
        `Evaluation completed: ${resp.status} — Score: ${resp.score_attained.toFixed(1)} / ${resp.max_score.toFixed(1)} Marks (${readinessPct}% readiness).`
      );
      if (onSuccess) onSuccess();
    } catch (err: unknown) {
      let msg = "Evaluation failed.";
      if (typeof err === "object" && err !== null && "response" in err) {
        const resp = (err as { response?: { data?: { detail?: string } } }).response;
        if (resp?.data?.detail) {
          msg = resp.data.detail;
        }
      }
      setErrorMsg(msg);
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleDownloadDoc = async (doc: DocumentItem) => {
    try {
      await downloadDocumentApi(doc.id, doc.original_filename);
    } catch {
      setErrorMsg("Could not download file.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-xl border border-[#E3E7DE] bg-white shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E3E7DE] px-6 py-4 bg-[#F7F8F4]">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-12 items-center justify-center rounded-lg bg-[#185C4A] text-sm font-bold text-white shadow-xs">
              {subcriterion.num}
            </span>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#438F83]">
                NBA Tier-I Subcriterion Detail
              </span>
              <h3 className="text-base font-bold text-[#26332F]">
                {subcriterion.name}
              </h3>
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
        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
          {errorMsg && (
            <div className="flex items-center gap-2 rounded-lg border border-[#F1C8C4] bg-[#F9ECEB] p-3 text-xs text-[#C65D55]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {evalResultMsg && (
            <div className="rounded-lg border border-[#C2DFD7] bg-[#EAF3EF] p-3.5 text-xs text-[#185C4A] space-y-2">
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{evalResultMsg}</span>
              </div>
              {evalDetails && (
                <div className="pl-6 space-y-1.5 text-[11px] text-[#26332F]">
                  {evalDetails.missing.length > 0 && (
                    <div>
                      <strong className="text-[#9A6B1A]">Missing Requirements:</strong>{" "}
                      {evalDetails.missing.join("; ")}
                    </div>
                  )}
                  {evalDetails.recommendations.length > 0 && (
                    <div>
                      <strong className="text-[#185C4A]">Recommendations:</strong>{" "}
                      {evalDetails.recommendations.join(" ")}
                    </div>
                  )}
                  {evalDetails.limitations.length > 0 && (
                    <div className="text-[#78847F]">
                      <strong>Notes:</strong> {evalDetails.limitations[0]}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Metric Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-[#E3E7DE] bg-[#F7F8F4] p-3">
              <span className="text-[10px] uppercase font-bold text-[#78847F] block">Max Marks</span>
              <span className="text-base font-bold text-[#26332F]">{subcriterion.max} Marks</span>
            </div>
            <div className="rounded-xl border border-[#E3E7DE] bg-[#F7F8F4] p-3">
              <span className="text-[10px] uppercase font-bold text-[#78847F] block">Evaluated Score</span>
              <span className="text-base font-bold text-[#185C4A]">
                {subcriterion.isEvaluated ? `${subcriterion.obtained.toFixed(1)} Marks` : "Not Evaluated"}
              </span>
            </div>
            <div className="rounded-xl border border-[#E3E7DE] bg-[#F7F8F4] p-3">
              <span className="text-[10px] uppercase font-bold text-[#78847F] block">Readiness</span>
              <span className="text-base font-bold text-[#185C4A]">
                {subcriterion.readinessPct !== null ? `${subcriterion.readinessPct.toFixed(0)}%` : "—"}
              </span>
            </div>
            <div className="rounded-xl border border-[#E3E7DE] bg-[#F7F8F4] p-3">
              <span className="text-[10px] uppercase font-bold text-[#78847F] block">Status</span>
              <div className="mt-0.5">
                <StatusBadge status={subcriterion.status} size="sm" />
              </div>
            </div>
          </div>

          {/* Rule Key & Details */}
          <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-mono text-[#438F83] bg-[#EAF3EF] px-2 py-0.5 rounded">
                Rule Key: {requirement?.evaluation_rule_key || "criterion3.rule"}
              </span>
              <span className="text-[#78847F]">
                {requirement?.is_mandatory ? "* Mandatory Checkpoint" : "Standard Checkpoint"}
              </span>
            </div>
            {requirement?.description && (
              <p className="text-[#78847F] leading-relaxed pt-1">
                {requirement.description}
              </p>
            )}
          </div>

          {/* Linked Evidence Documents */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-[#26332F]">
                  Associated Evidence Documents ({linkedDocs.length})
                </h4>
                <p className="text-[11px] text-[#78847F]">
                  Documents linked to this subcriterion and reviewed by faculty
                </p>
              </div>
              <button
                type="button"
                onClick={onUploadClick}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#185C4A] bg-[#EAF3EF] px-3 py-1.5 text-xs font-semibold text-[#185C4A] hover:bg-[#D4E8E1] transition-colors"
              >
                <UploadCloud className="h-3.5 w-3.5" />
                <span>Upload New Evidence</span>
              </button>
            </div>

            {linkedDocs.length > 0 ? (
              <div className="divide-y divide-[#E3E7DE] rounded-xl border border-[#E3E7DE] bg-white overflow-hidden">
                {linkedDocs.map((doc) => {
                  const isConfirmed = doc.faculty_confirmation_status === "CONFIRMED";
                  const hasAI = Boolean(doc.ai_analysis);

                  return (
                    <div
                      key={doc.id}
                      className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F9FAF8] transition-colors"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        {doc.mime_type.includes("sheet") ? (
                          <FileSpreadsheet className="h-5 w-5 text-[#185C4A] shrink-0 mt-0.5" />
                        ) : (
                          <FileText className="h-5 w-5 text-[#185C4A] shrink-0 mt-0.5" />
                        )}
                        <div className="truncate">
                          <p className="font-semibold text-[#26332F] truncate">{doc.original_filename}</p>
                          <div className="flex flex-wrap items-center gap-2 mt-1 text-[10px] text-[#78847F]">
                            <span>{(doc.file_size_bytes / 1024).toFixed(1)} KB</span>
                            <span>•</span>
                            <span className={isConfirmed ? "text-[#185C4A] font-semibold" : "text-[#D99A35]"}>
                              {doc.faculty_confirmation_status || "Awaiting Review"}
                            </span>
                            {hasAI && (
                              <>
                                <span>•</span>
                                <span className="inline-flex items-center gap-0.5 text-[#185C4A] font-medium">
                                  <Sparkles className="h-3 w-3 text-[#185C4A]" /> AI Analyzed
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onReviewDocClick(doc)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#C2DFD7] bg-[#EAF3EF] px-2.5 py-1 text-[11px] font-semibold text-[#185C4A] hover:bg-[#D4E8E1] transition-colors"
                        >
                          <Sparkles className="h-3 w-3" />
                          <span>Review Analysis</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadDoc(doc)}
                          className="p-1 rounded text-[#78847F] hover:bg-[#F7F8F4] hover:text-[#26332F]"
                          title="Download document"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[#E3E7DE] bg-[#F7F8F4] p-6 text-center space-y-2">
                <FileText className="h-8 w-8 text-[#78847F] mx-auto opacity-50" />
                <p className="text-xs font-semibold text-[#26332F]">No Evidence Uploaded Yet</p>
                <p className="text-[11px] text-[#78847F]">
                  Upload assessment records, rubrics, question papers, or attainment sheets to satisfy this checkpoint.
                </p>
                <button
                  type="button"
                  onClick={onUploadClick}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#124739] transition-colors"
                >
                  <UploadCloud className="h-3.5 w-3.5" />
                  <span>Upload Evidence Now</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#E3E7DE] px-6 py-4 bg-[#F7F8F4]">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E3E7DE] bg-white px-4 py-2 text-xs font-semibold text-[#26332F] hover:bg-[#F9FAF8] transition-colors"
          >
            Close
          </button>

          <button
            type="button"
            onClick={handleEvaluate}
            disabled={isEvaluating}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#124739] shadow-xs transition-colors disabled:opacity-50"
          >
            {isEvaluating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5 fill-current" />
            )}
            <span>Evaluate {subcriterion.num}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

