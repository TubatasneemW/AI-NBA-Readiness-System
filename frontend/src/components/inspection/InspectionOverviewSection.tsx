"use client";

import React, { useState } from "react";
import { DigitalTwinSnapshotResponse } from "@/types/digitalTwin";
import { StatusBadge } from "@/components/common/StatusBadge";
import { formatDateTime } from "@/lib/utils/formatting";
import {
  downloadPdfReportApi,
  downloadExcelReportApi,
  triggerFileDownload,
} from "@/lib/api/reports";
import { generateGapsApi } from "@/lib/api/gaps";
import {
  AlertTriangle,
  Award,
  Download,
  FileCheck,
  FileSpreadsheet,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";

interface InspectionOverviewSectionProps {
  snapshot?: DigitalTwinSnapshotResponse | null;
  department: string;
  academicYearId: string;
  isHOD: boolean;
  onRefresh: () => void;
}

export const InspectionOverviewSection: React.FC<InspectionOverviewSectionProps> = ({
  snapshot,
  department,
  academicYearId,
  isHOD,
  onRefresh,
}) => {
  const [isGeneratingGaps, setIsGeneratingGaps] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isDownloadingExcel, setIsDownloadingExcel] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const overall = snapshot?.overall;
  const completeness = snapshot?.data_completeness;
  const criteria = snapshot?.criteria || [];

  const handleGenerateGaps = async () => {
    if (!isHOD) return;
    setIsGeneratingGaps(true);
    setActionMessage(null);
    try {
      const res = await generateGapsApi({
        academic_year_id: academicYearId,
        department,
      });
      setActionMessage(
        `Gap audit complete: ${res.gaps_created} new gap(s) identified, ${res.total_open_gaps} total open.`
      );
      onRefresh();
    } catch (err: unknown) {
      setActionMessage(
        err instanceof Error ? err.message : "Failed to generate gaps"
      );
    } finally {
      setIsGeneratingGaps(false);
    }
  };

  const handleDownloadPdf = async () => {
    setIsDownloadingPdf(true);
    try {
      const blob = await downloadPdfReportApi({
        department,
        academic_year_id: academicYearId,
      });
      triggerFileDownload(
        blob,
        `NBA_Internal_Readiness_Report_${department.replace(/\s+/g, "_")}.pdf`
      );
    } catch (err: unknown) {
      alert("Failed to download PDF report: " + (err instanceof Error ? err.message : "Unknown error"));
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
      triggerFileDownload(
        blob,
        `NBA_Readiness_Matrix_${department.replace(/\s+/g, "_")}.xlsx`
      );
    } catch (err: unknown) {
      alert("Failed to download Excel report: " + (err instanceof Error ? err.message : "Unknown error"));
    } finally {
      setIsDownloadingExcel(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner with Official Internal Disclaimer */}
      <div className="rounded-xl border border-[#C2DFD7] bg-[#EAF3EF] p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#185C4A] text-white shadow-sm">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded bg-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#185C4A] border border-[#C2DFD7]">
                  Internal Assessment Tool
                </span>
                <span className="text-xs text-[#78847F]">•</span>
                <span className="text-xs font-semibold text-[#185C4A]">
                  Tier-I UG Engineering (2026 Edition)
                </span>
              </div>
              <h2 className="mt-1 text-base font-bold text-[#26332F]">
                Virtual NBA Readiness Inspection & Digital Twin
              </h2>
              <p className="text-xs text-[#78847F]">
                Department of {department} • Scope: 1 AIML Core Subject • Academic Cycle 2026–2027
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isHOD && (
              <button
                type="button"
                onClick={handleGenerateGaps}
                disabled={isGeneratingGaps}
                className="flex items-center gap-1.5 rounded-lg border border-[#185C4A] bg-white px-3 py-1.5 text-xs font-semibold text-[#185C4A] hover:bg-[#EAF3EF] transition-colors"
              >
                <RefreshCw className={isGeneratingGaps ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"} />
                <span>{isGeneratingGaps ? "Scanning..." : "Scan Readiness Gaps"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isDownloadingPdf}
              className="flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[#13493B] transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{isDownloadingPdf ? "Exporting..." : "PDF Report"}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadExcel}
              disabled={isDownloadingExcel}
              className="flex items-center gap-1.5 rounded-lg border border-[#D1D8CD] bg-white px-3 py-1.5 text-xs font-semibold text-[#26332F] hover:bg-[#F7F8F4] transition-colors"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#185C4A]" />
              <span>{isDownloadingExcel ? "Exporting..." : "Excel Matrix"}</span>
            </button>
          </div>
        </div>

        {/* Disclaimer Bar */}
        <div className="mt-4 rounded-lg bg-white/80 p-2.5 text-[11px] text-[#78847F] border border-[#C2DFD7] flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 text-[#9A6B1A]" />
          <span>
            <strong>IMPORTANT DISCLAIMER:</strong> This is an internal mock readiness assessment environment powered by deterministic business rules. It does <strong>not</strong> constitute an official NBA accreditation inspection or guarantee eventual accreditation results.
          </span>
        </div>

        {actionMessage && (
          <div className="mt-2 text-xs font-medium text-[#185C4A]">
            {actionMessage}
          </div>
        )}
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        {/* Overall Status */}
        <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-[#78847F]">
            <span className="text-[10px] font-bold uppercase tracking-wider">Overall Status</span>
            <ShieldCheck className="h-4 w-4 text-[#185C4A]" />
          </div>
          <div className="mt-2 flex items-center gap-2">
            <StatusBadge
              status={
                overall?.readiness_percentage != null
                  ? overall.readiness_percentage >= 70
                    ? "PASS"
                    : "WARNING"
                  : "UNEVALUATED"
              }
              size="md"
            />
          </div>
          <div className="mt-2 text-[11px] text-[#78847F]">
            Readiness: <strong>{overall?.readiness_percentage != null ? `${overall.readiness_percentage.toFixed(1)}%` : "Not Available"}</strong>
          </div>
        </div>

        {/* Evidence Status */}
        <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-[#78847F]">
            <span className="text-[10px] font-bold uppercase tracking-wider">Evidence Inventory</span>
            <FileCheck className="h-4 w-4 text-[#438F83]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#26332F]">
            {completeness?.validated_documents_count || 0}
            <span className="text-sm font-normal text-[#78847F]"> / {completeness?.uploaded_documents_count || 0}</span>
          </div>
          <div className="mt-1 text-[11px] text-[#78847F]">
            {completeness?.validated_documents_count || 0} Verified • {(completeness?.uploaded_documents_count || 0) - (completeness?.validated_documents_count || 0)} Pending
          </div>
        </div>

        {/* Evaluation Progress */}
        <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-[#78847F]">
            <span className="text-[10px] font-bold uppercase tracking-wider">Requirements Evaluated</span>
            <Award className="h-4 w-4 text-[#185C4A]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#185C4A]">
            {(overall?.total_requirements || 0) - (overall?.unevaluated_requirements || 0)}
            <span className="text-sm font-normal text-[#78847F]"> / {overall?.total_requirements || 26}</span>
          </div>
          <div className="mt-1 text-[11px] text-[#78847F]">
            {overall?.passed_requirements || 0} Passed • {overall?.warning_requirements || 0} Warning • {overall?.failed_requirements || 0} Failed
          </div>
        </div>

        {/* Open Gaps */}
        <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-[#78847F]">
            <span className="text-[10px] font-bold uppercase tracking-wider">Identified Gaps</span>
            <ShieldAlert className="h-4 w-4 text-[#C65D55]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#C65D55]">
            {snapshot?.open_gaps || 0}
          </div>
          <div className="mt-1 text-[11px] text-[#78847F]">
            {snapshot?.overdue_actions || 0} overdue corrective action(s)
          </div>
        </div>
      </div>

      {/* Criterion Breakdown Cards (C3, C4, C5, C6) */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#26332F]">
            NBA Criteria Readiness Breakdown
          </h3>
          <span className="text-[11px] text-[#78847F]">
            Last evaluated: {snapshot?.generated_at ? formatDateTime(snapshot.generated_at) : "Pending evaluation"}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          {criteria.map((c) => {
            const pct = c.readiness_percentage !== null && c.readiness_percentage !== undefined
              ? Math.round(c.readiness_percentage * 10) / 10
              : null;
            return (
              <div
                key={c.criterion_id}
                className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[#185C4A]">
                    {c.criterion_code}
                  </span>
                  <span className="text-[10px] font-semibold text-[#78847F]">
                    Max: {c.max_score} Marks
                  </span>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-[#26332F] line-clamp-1">
                    {c.criterion_name}
                  </h4>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-xs text-[#78847F]">Readiness:</span>
                    <span className="text-sm font-bold text-[#185C4A]">
                      {pct !== null ? `${pct}%` : "Not Evaluated"}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#E3E7DE] overflow-hidden">
                    <div
                      className="h-full bg-[#185C4A] rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(100, Math.max(0, pct || 0))}%` }}
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-[#E3E7DE] flex items-center justify-between text-[11px] text-[#78847F]">
                  <span>{c.passed_requirements} / {c.total_requirements} Passed</span>
                  <span className={c.open_gaps > 0 ? "font-bold text-[#C65D55]" : "text-[#185C4A]"}>
                    {c.open_gaps} Gap(s)
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
