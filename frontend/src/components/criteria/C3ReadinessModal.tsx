"use client";

import React, { useState } from "react";
import {
  X,
  ShieldCheck,
  Award,
  Layers,
  CheckCircle2,
  AlertTriangle,
  Download,
  Loader2,
  FileText,
} from "lucide-react";
import { CriterionReadinessAnalytics } from "@/types/digitalTwin";
import { StatusBadge } from "@/components/common/StatusBadge";
import { downloadPdfReportApi, triggerFileDownload } from "@/lib/api/reports";

interface C3ReadinessModalProps {
  isOpen: boolean;
  onClose: () => void;
  analytics?: CriterionReadinessAnalytics;
  academicYearId: string;
  department: string;
  academicYearName?: string;
}

export const C3ReadinessModal: React.FC<C3ReadinessModalProps> = ({
  isOpen,
  onClose,
  analytics,
  academicYearId,
  department,
  academicYearName = "2026-27",
}) => {
  const [isDownloading, setIsDownloading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const reqs = analytics?.requirements || [];
  const maxMarks = 120.0;
  const evaluatedMarks = reqs
    .filter((r) => typeof r.score_attained === "number")
    .reduce((sum, r) => sum + (r.score_attained || 0), 0);
  const evaluatedCount = reqs.filter(
    (r) => r.status && r.status !== "UNEVALUATED" && r.status !== "NOT_EVALUATED"
  ).length;
  const readiness = analytics?.readiness_percentage;

  // Pending requirements without evaluations
  const pendingReqs = reqs.filter(
    (r) => !r.status || r.status === "UNEVALUATED" || r.status === "NOT_EVALUATED"
  );

  const handleDownload = async () => {
    setIsDownloading(true);
    setErrorMsg(null);
    try {
      const blob = await downloadPdfReportApi({
        department,
        academic_year_id: academicYearId,
        criterion_code: "CRITERION_3",
      });
      triggerFileDownload(blob, `NBA_C3_Readiness_${department.replace(/\s+/g, "_")}.pdf`);
    } catch {
      setErrorMsg("Failed to download C3 Readiness PDF report.");
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-xl border border-[#E3E7DE] bg-white shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E3E7DE] px-6 py-4 bg-[#F7F8F4]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#185C4A] text-white font-bold">
              C3
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#438F83]">
                Comprehensive Audit Snapshot
              </span>
              <h3 className="text-base font-bold text-[#26332F]">
                Criterion 3 NBA Readiness Assessment
              </h3>
              <p className="text-[11px] text-[#78847F]">
                {department} • Academic Cycle {academicYearName}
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

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
          {errorMsg && (
            <div className="rounded-lg border border-[#F1C8C4] bg-[#F9ECEB] p-3 text-xs text-[#C65D55]">
              {errorMsg}
            </div>
          )}

          {/* 4 Score Highlights */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-[#C2DFD7] bg-[#EAF3EF] p-4 text-center">
              <span className="text-[10px] uppercase font-bold text-[#185C4A] block">Readiness</span>
              <span className="text-2xl font-bold text-[#185C4A] mt-1 block">
                {readiness !== null && readiness !== undefined ? `${readiness.toFixed(1)}%` : "Not Evaluated"}
              </span>
              <span className="text-[10px] text-[#78847F]">Statutory indicator</span>
            </div>

            <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 text-center shadow-2xs">
              <span className="text-[10px] uppercase font-bold text-[#78847F] block">Evaluated Marks</span>
              <span className="text-2xl font-bold text-[#26332F] mt-1 block">
                {evaluatedCount > 0 ? evaluatedMarks.toFixed(1) : "—"}
                <span className="text-xs text-[#78847F] font-normal"> / {maxMarks}</span>
              </span>
              <span className="text-[10px] text-[#78847F]">Total marks awarded</span>
            </div>

            <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 text-center shadow-2xs">
              <span className="text-[10px] uppercase font-bold text-[#78847F] block">Checkpoints Evaluated</span>
              <span className="text-2xl font-bold text-[#26332F] mt-1 block">
                {evaluatedCount} of 8
              </span>
              <span className="text-[10px] text-[#78847F]">Subcriteria completed</span>
            </div>

            <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 text-center shadow-2xs">
              <span className="text-[10px] uppercase font-bold text-[#78847F] block">Coverage</span>
              <span className="text-2xl font-bold text-[#185C4A] mt-1 block">
                {((evaluatedCount / 8) * 100).toFixed(0)}%
              </span>
              <span className="text-[10px] text-[#78847F]">Evaluation coverage</span>
            </div>
          </div>

          {/* 8 Subcriteria Table */}
          <div>
            <h4 className="text-xs font-bold text-[#26332F] mb-2.5">
              Subcriteria Status Breakdown (8 Scored Checkpoints)
            </h4>
            <div className="overflow-hidden rounded-xl border border-[#E3E7DE] bg-white shadow-2xs">
              <table className="w-full text-left">
                <thead className="bg-[#F7F8F4] border-b border-[#E3E7DE] text-[11px] text-[#78847F]">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Code</th>
                    <th className="py-2.5 px-3 font-semibold">Subcriterion Requirement</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Max Marks</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Attained</th>
                    <th className="py-2.5 px-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E7DE]">
                  {reqs.map((r) => {
                    const isEval = r.status && r.status !== "UNEVALUATED" && r.status !== "NOT_EVALUATED";
                    return (
                      <tr key={r.requirement_id} className="hover:bg-[#F9FAF8]">
                        <td className="py-2.5 px-3 font-mono font-bold text-[#185C4A]">
                          {r.requirement_code.replace("REQ_3_", "3.")}
                        </td>
                        <td className="py-2.5 px-3 font-medium text-[#26332F] max-w-xs truncate">
                          {r.title}
                        </td>
                        <td className="py-2.5 px-3 text-center font-bold text-[#26332F]">
                          {r.max_score}
                        </td>
                        <td className="py-2.5 px-3 text-center font-semibold text-[#185C4A]">
                          {isEval && typeof r.score_attained === "number" ? r.score_attained.toFixed(1) : "—"}
                        </td>
                        <td className="py-2.5 px-3">
                          <StatusBadge status={r.status || "UNEVALUATED"} size="sm" />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Outstanding Gaps Notice */}
          {pendingReqs.length > 0 && (
            <div className="rounded-xl border border-[#F2DEB5] bg-[#FDF8EE] p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-[#9A6B1A] font-bold text-xs">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{pendingReqs.length} Subcriterion Checkpoint(s) Pending Evaluation:</span>
              </div>
              <ul className="list-disc pl-5 text-[11px] text-[#78847F] space-y-0.5">
                {pendingReqs.map((pr) => (
                  <li key={pr.requirement_id}>
                    <strong className="text-[#26332F]">{pr.requirement_code}</strong>: {pr.title}
                  </li>
                ))}
              </ul>
              <p className="text-[11px] text-[#9A6B1A] pt-1">
                Note: Unevaluated subcriteria are NOT treated as zeroes. Complete deterministic evaluations from each subcriterion card to achieve 100% coverage.
              </p>
            </div>
          )}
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
            onClick={handleDownload}
            disabled={isDownloading}
            className="inline-flex items-center gap-2 rounded-lg bg-[#185C4A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#124739] shadow-xs transition-colors disabled:opacity-50"
          >
            {isDownloading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            <span>Download C3 Readiness Report (PDF)</span>
          </button>
        </div>
      </div>
    </div>
  );
};

