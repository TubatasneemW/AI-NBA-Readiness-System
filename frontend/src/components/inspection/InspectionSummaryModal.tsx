"use client";

import React, { useState } from "react";
import {
  X,
  FileDown,
  ShieldCheck,
  AlertTriangle,
  FileSpreadsheet,
  Award,
} from "lucide-react";
import { Gap } from "@/types/gaps";
import {
  downloadPdfReportApi,
  downloadExcelReportApi,
  triggerFileDownload,
} from "@/lib/api/reports";

interface InspectionSummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  department: string;
  academicYearId?: string;
  readinessPercentage: number;
  evaluatedRequirementsCount: number;
  totalRequirementsCount: number;
  gaps: Gap[];
  criterionReadiness: Record<
    string,
    {
      code: string;
      name: string;
      evaluated: number;
      total: number;
      status: "READY" | "PARTIAL" | "NOT_READY";
      marksMax: number;
    }
  >;
}

export const InspectionSummaryModal: React.FC<InspectionSummaryModalProps> = ({
  isOpen,
  onClose,
  department,
  academicYearId,
  readinessPercentage,
  evaluatedRequirementsCount,
  totalRequirementsCount,
  gaps,
  criterionReadiness,
}) => {
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isDownloadingExcel, setIsDownloadingExcel] = useState(false);

  if (!isOpen) return null;

  const highGaps = gaps.filter((g) => g.severity === "HIGH");
  const medGaps = gaps.filter((g) => g.severity === "MEDIUM");
  const lowGaps = gaps.filter((g) => g.severity === "LOW");

  const handleDownloadPdf = async () => {
    setIsDownloadingPdf(true);
    try {
      const blob = await downloadPdfReportApi({
        department,
        academic_year_id: academicYearId,
      });
      triggerFileDownload(blob, `NBA_Readiness_Inspection_${department}.pdf`);
    } catch (err) {
      console.error("PDF download failed:", err);
      alert("Failed to generate PDF report. Ensure backend report engine is available.");
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleDownloadExcel = async () => {
    setIsDownloadingExcel(true);
    try {
      const blob = await downloadExcelReportApi({
        department,
        academic_year_id: academicYearId,
      });
      triggerFileDownload(blob, `NBA_Readiness_Inspection_${department}.xlsx`);
    } catch (err) {
      console.error("Excel download failed:", err);
      alert("Failed to generate Excel report. Ensure backend report engine is available.");
    } finally {
      setIsDownloadingExcel(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white rounded-xl shadow-2xl border border-gray-200 overflow-hidden my-8">
        {/* Header */}
        <div className="bg-[#185C4A] px-6 py-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/20">
              <Award className="h-6 w-6 text-emerald-200" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Virtual NBA Mock Inspection Summary</h3>
              <p className="text-xs text-emerald-200/80">
                Department of {department} • Academic Year 2026–2027 • Tier-I UG Self-Assessment
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-white/80 hover:bg-white/10 hover:text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Statutory Disclaimer Banner */}
        <div className="bg-amber-50 border-b border-amber-200 px-6 py-2.5 flex items-center gap-2 text-xs text-amber-900 font-medium">
          <ShieldCheck className="h-4 w-4 text-amber-700 shrink-0" />
          <span>
            <strong>INTERNAL NBA READINESS ASSESSMENT:</strong> This virtual mock report is an
            institutional simulation and does not represent an official NBA accreditation result.
          </span>
        </div>

        {/* Body Content */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Top KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-lg bg-[#FAFBF9] border border-gray-200 text-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#78847F]">
                Readiness Index
              </span>
              <div className="mt-1 text-3xl font-extrabold text-[#185C4A]">
                {readinessPercentage}%
              </div>
              <span className="text-[11px] text-[#78847F]">
                {readinessPercentage >= 75 ? "Well Prepared" : "Remediation Needed"}
              </span>
            </div>

            <div className="p-4 rounded-lg bg-[#FAFBF9] border border-gray-200 text-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#78847F]">
                Evaluated Reqs
              </span>
              <div className="mt-1 text-3xl font-extrabold text-[#26332F]">
                {evaluatedRequirementsCount}{" "}
                <span className="text-sm font-normal text-[#78847F]">
                  / {totalRequirementsCount}
                </span>
              </div>
              <span className="text-[11px] text-emerald-700 font-medium">
                {Math.round((evaluatedRequirementsCount / (totalRequirementsCount || 1)) * 100)}% verified
              </span>
            </div>

            <div className="p-4 rounded-lg bg-rose-50/50 border border-rose-200 text-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-800">
                High Severity Gaps
              </span>
              <div className="mt-1 text-3xl font-extrabold text-rose-700">
                {highGaps.length}
              </div>
              <span className="text-[11px] text-rose-600 font-medium">Immediate Action</span>
            </div>

            <div className="p-4 rounded-lg bg-amber-50/50 border border-amber-200 text-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
                Medium / Low Gaps
              </span>
              <div className="mt-1 text-3xl font-extrabold text-amber-700">
                {medGaps.length + lowGaps.length}
              </div>
              <span className="text-[11px] text-amber-600 font-medium">Roadmap Scheduled</span>
            </div>
          </div>

          {/* Criteria Breakdown Grid */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#78847F] mb-3">
              Criterion Preparedness Breakdown
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {Object.entries(criterionReadiness).map(([code, c]) => (
                <div
                  key={code}
                  className="p-4 rounded-lg border border-gray-200 bg-white flex items-center justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-[#185C4A]">{c.code}</span>
                      <span className="text-xs text-[#26332F] font-medium">{c.name}</span>
                    </div>
                    <div className="text-[11px] text-[#78847F]">
                      Evaluated: {c.evaluated}/{c.total} requirements • Max Weight: {c.marksMax}M
                    </div>
                  </div>
                  <div>
                    {c.status === "READY" && (
                      <span className="px-2.5 py-1 rounded text-xs font-bold bg-emerald-100 text-emerald-800">
                        Ready
                      </span>
                    )}
                    {c.status === "PARTIAL" && (
                      <span className="px-2.5 py-1 rounded text-xs font-bold bg-amber-100 text-amber-800">
                        Partial
                      </span>
                    )}
                    {c.status === "NOT_READY" && (
                      <span className="px-2.5 py-1 rounded text-xs font-bold bg-rose-100 text-rose-800">
                        Not Ready
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* High Priority Remediation Summary */}
          {highGaps.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-rose-800 flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 text-rose-600" />
                Critical Deficiencies Requiring Remediation Prior to Inspection
              </h4>
              <div className="space-y-2">
                {highGaps.slice(0, 3).map((gap) => (
                  <div
                    key={gap.id}
                    className="p-3 bg-rose-50/40 rounded border border-rose-200 text-xs"
                  >
                    <div className="font-semibold text-rose-900">{gap.title}</div>
                    <p className="text-rose-800/80 mt-0.5 text-[11px]">{gap.description}</p>
                    {gap.recommended_action && (
                      <div className="mt-1 text-[11px] text-[#185C4A] font-medium">
                        Remedy: {gap.recommended_action}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="bg-[#FAFBF9] border-t border-gray-200 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-[11px] text-[#78847F]">
            Reports generated via ReportLab &amp; OpenPyXL with anti-injection sanitization.
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isDownloadingPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#185C4A] hover:bg-[#13493B] rounded shadow-sm transition-colors disabled:opacity-50"
            >
              <FileDown className="h-4 w-4" />
              {isDownloadingPdf ? "Generating PDF..." : "Export PDF Report"}
            </button>

            <button
              type="button"
              onClick={handleDownloadExcel}
              disabled={isDownloadingExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-900 bg-emerald-100 hover:bg-emerald-200 rounded transition-colors disabled:opacity-50"
            >
              <FileSpreadsheet className="h-4 w-4" />
              {isDownloadingExcel ? "Exporting Excel..." : "Export Excel Workbook"}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-gray-700 bg-white hover:bg-gray-100 rounded border border-gray-300 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
