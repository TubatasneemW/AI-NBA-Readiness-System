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
  ArrowRight,
  TrendingUp,
} from "lucide-react";
import { DigitalTwinSnapshotResponse } from "@/types/digitalTwin";
import { downloadPdfReportApi, triggerFileDownload } from "@/lib/api/reports";
import Link from "next/link";

interface OverallReadinessModalProps {
  isOpen: boolean;
  onClose: () => void;
  snapshot: DigitalTwinSnapshotResponse | null;
  academicYearId: string;
  department: string;
  academicYearName?: string;
}

export const OverallReadinessModal: React.FC<OverallReadinessModalProps> = ({
  isOpen,
  onClose,
  snapshot,
  academicYearId,
  department,
  academicYearName = "2026-27",
}) => {
  const [isDownloading, setIsDownloading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen || !snapshot) return null;

  const criteria = snapshot.criteria || [];
  const overall = snapshot.overall;

  // Criteria evaluated vs pending
  const evaluatedCriteria = criteria.filter(
    (c) => c.readiness_percentage !== null && c.readiness_percentage !== undefined
  );
  const pendingCriteria = criteria.filter(
    (c) => c.readiness_percentage === null || c.readiness_percentage === undefined
  );

  const coveragePct = criteria.length > 0
    ? Math.round((evaluatedCriteria.length / criteria.length) * 100)
    : 0;

  const handleDownloadPdf = async () => {
    setIsDownloading(true);
    setErrorMsg(null);
    try {
      const blob = await downloadPdfReportApi({
        department,
        academic_year_id: academicYearId,
      });
      triggerFileDownload(
        blob,
        `NBA_Overall_Readiness_${department.replace(/\s+/g, "_")}.pdf`
      );
    } catch {
      setErrorMsg("Failed to download Overall NBA Readiness PDF report.");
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
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#185C4A] text-white shadow-xs">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#438F83]">
                Digital Twin Accreditation Engine
              </span>
              <h3 className="text-base font-bold text-[#26332F]">
                Institutional NBA Readiness Audit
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
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
          {errorMsg && (
            <div className="rounded-lg border border-[#F1C8C4] bg-[#F9ECEB] p-3 text-xs text-[#C65D55]">
              {errorMsg}
            </div>
          )}

          {/* 4 Primary High-Level Readiness Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-[#C2DFD7] bg-[#EAF3EF] p-4 text-center">
              <span className="text-[10px] uppercase font-bold text-[#185C4A] block">Overall Readiness</span>
              <span className="text-2xl font-bold text-[#185C4A] mt-1 block">
                {overall.readiness_percentage != null ? `${overall.readiness_percentage.toFixed(1)}%` : "Not Evaluated"}
              </span>
              <span className="text-[10px] text-[#78847F]">Coverage-weighted</span>
            </div>

            <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 text-center shadow-2xs">
              <span className="text-[10px] uppercase font-bold text-[#78847F] block">Evaluation Coverage</span>
              <span className="text-2xl font-bold text-[#26332F] mt-1 block">
                {coveragePct}%
              </span>
              <span className="text-[10px] text-[#78847F]">{evaluatedCriteria.length} of {criteria.length} Criteria</span>
            </div>

            <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 text-center shadow-2xs">
              <span className="text-[10px] uppercase font-bold text-[#78847F] block">Evaluated Marks</span>
              <span className="text-2xl font-bold text-[#26332F] mt-1 block">
                {(overall.evaluated_marks ?? 0).toFixed(1)}
                <span className="text-xs text-[#78847F] font-normal"> / {(overall.total_max_marks ?? 120).toFixed(0)}</span>
              </span>
              <span className="text-[10px] text-[#78847F]">Total marks awarded</span>
            </div>

            <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 text-center shadow-2xs">
              <span className="text-[10px] uppercase font-bold text-[#78847F] block">Open Compliance Gaps</span>
              <span className="text-2xl font-bold text-[#D99A35] mt-1 block">
                {snapshot.open_gaps}
              </span>
              <span className="text-[10px] text-[#78847F]">Pending actions</span>
            </div>
          </div>

          {/* Criteria Progress & Status Table */}
          <div>
            <h4 className="text-xs font-bold text-[#26332F] mb-2.5">
              Criteria Evaluation Summary & Readiness Breakdown
            </h4>
            <div className="overflow-hidden rounded-xl border border-[#E3E7DE] bg-white shadow-2xs">
              <table className="w-full text-left">
                <thead className="bg-[#F7F8F4] border-b border-[#E3E7DE] text-[11px] text-[#78847F]">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Criterion</th>
                    <th className="py-2.5 px-3 font-semibold">Title</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Evaluated / Max</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Readiness</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Checkpoints</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E7DE]">
                  {criteria.map((c) => {
                    const isEval = c.readiness_percentage !== null && c.readiness_percentage !== undefined;
                    const path = `/criteria/${c.criterion_code.toLowerCase().replace("criterion_", "c")}`;

                    return (
                      <tr key={c.criterion_id} className="hover:bg-[#F9FAF8]">
                        <td className="py-2.5 px-3 font-bold text-[#185C4A]">
                          {c.criterion_code.replace("CRITERION_", "C")}
                        </td>
                        <td className="py-2.5 px-3 font-medium text-[#26332F]">
                          {c.criterion_name}
                        </td>
                        <td className="py-2.5 px-3 text-center text-[#26332F]">
                          <strong className="text-[#185C4A]">{(c.evaluated_score ?? 0).toFixed(1)}</strong>
                          <span className="text-[#78847F] font-normal"> / {c.max_score.toFixed(0)}</span>
                        </td>
                        <td className="py-2.5 px-3 text-center font-bold">
                          {isEval ? (
                            <span className="text-[#185C4A]">{c.readiness_percentage?.toFixed(1)}%</span>
                          ) : (
                            <span className="text-[#78847F] font-normal">Not Evaluated</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-center text-[#78847F]">
                          {c.evaluated_requirements} / {c.total_requirements}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <Link
                            href={path}
                            onClick={onClose}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#185C4A] hover:underline"
                          >
                            <span>Open</span>
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Evaluation Coverage Disclaimer */}
          <div className="rounded-xl border border-[#E3E7DE] bg-[#F7F8F4] p-4 text-[11px] text-[#78847F] space-y-1">
            <span className="font-bold text-[#26332F] block">
              Methodology & Non-Fabrication Guarantee:
            </span>
            <p>
              Under the institutional Digital Twin configuration, un-evaluated criteria (such as C1, C2, C4, C5, C6 in initial cycles) are <strong>never treated as failures or zeros</strong>. Readiness is reported with transparent disclosure of evaluation coverage ({coveragePct}% completed).
            </p>
          </div>
        </div>

        {/* Footer Actions */}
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
            onClick={handleDownloadPdf}
            disabled={isDownloading}
            className="inline-flex items-center gap-2 rounded-lg bg-[#185C4A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#124739] shadow-xs transition-colors disabled:opacity-50"
          >
            {isDownloading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            <span>Download Full NBA Readiness Report (PDF)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
