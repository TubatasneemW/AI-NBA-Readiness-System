"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { WelcomeSection } from "@/components/dashboard/WelcomeSection";
import { DashboardKPICards } from "@/components/dashboard/DashboardKPICards";
import { CriterionSummaryCard } from "@/components/dashboard/CriterionSummaryCard";
import { CriterionReadinessChart } from "@/components/dashboard/CriterionReadinessChart";
import { EvidenceVerificationChart } from "@/components/dashboard/EvidenceVerificationChart";
import { ReadinessProgressChart } from "@/components/dashboard/ReadinessProgressChart";
import { EvaluationPerformanceChart } from "@/components/dashboard/EvaluationPerformanceChart";
import { COPOAttainmentOverviewChart } from "@/components/dashboard/COPOAttainmentOverviewChart";
import { CriteriaStatusDoughnutChart } from "@/components/dashboard/CriteriaStatusDoughnutChart";
import { OverallReadinessModal } from "@/components/dashboard/OverallReadinessModal";
import { NBADisclaimer } from "@/components/common/NBADisclaimer";
import {
  DigitalTwinSnapshotResponse,
  EvaluationSnapshotRecord,
} from "@/types/digitalTwin";
import { DocumentItem } from "@/types/criteria";
import { getAcademicYearsApi } from "@/lib/api/academic";
import {
  getDigitalTwinSnapshotApi,
  getDigitalTwinHistoryApi,
} from "@/lib/api/digitalTwin";
import { listDocumentsApi } from "@/lib/api/documents";
import { NBA_CONSTANTS } from "@/constants/nbaData";
import {
  RefreshCw,
  ShieldCheck,
  Users,
  GraduationCap,
  BookOpen,
  FileCheck2,
} from "lucide-react";

export default function DashboardPage() {
  const { user } = useAuth();
  const [snapshot, setSnapshot] = useState<DigitalTwinSnapshotResponse | null>(null);
  const [history, setHistory] = useState<EvaluationSnapshotRecord[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [academicYears, setAcademicYears] = useState<{ id: string; name: string }[]>([]);
  const [selectedAyId, setSelectedAyId] = useState<string>("");
  const [activeAyName, setActiveAyName] = useState<string>("2026-27");
  const [loading, setLoading] = useState(true);
  const [isOverallModalOpen, setIsOverallModalOpen] = useState(false);

  const department = user?.faculty_profile?.department || NBA_CONSTANTS.DEFAULT_DEPARTMENT;

  // Initial load: academic years
  useEffect(() => {
    async function initYears() {
      try {
        const years = await getAcademicYearsApi();
        if (years && years.length > 0) {
          setAcademicYears(years.map((y) => ({ id: y.id, name: y.name })));
          const active = years.find((y) => y.is_active) || years[0];
          setSelectedAyId(active.id);
          setActiveAyName(active.name);
        }
      } catch {
        // Fallback default
      }
    }
    initYears();
  }, []);

  const loadDashboardData = useCallback(async () => {
    if (!selectedAyId) return;
    setLoading(true);

    try {
      // 1. Snapshot
      const snap = await getDigitalTwinSnapshotApi(department, selectedAyId);
      setSnapshot(snap);
    } catch {
      // Offline fallback
    }

    try {
      // 2. Documents
      const docs = await listDocumentsApi({
        department,
        academic_year_id: selectedAyId,
        limit: 100,
      });
      setDocuments(docs || []);
    } catch {
      // Documents fallback
    }

    try {
      // 3. Historical Snapshots
      const hist = await getDigitalTwinHistoryApi(department, selectedAyId);
      setHistory(hist || []);
    } catch {
      // History fallback
    }

    setLoading(false);
  }, [department, selectedAyId]);

  useEffect(() => {
    if (selectedAyId) {
      loadDashboardData();
    }
  }, [selectedAyId, loadDashboardData]);

  // Handle academic year change
  const handleSelectAcademicYear = (ayId: string) => {
    setSelectedAyId(ayId);
    const found = academicYears.find((y) => y.id === ayId);
    if (found) {
      setActiveAyName(found.name);
    }
  };

  // Find analytics per criterion from snapshot
  const c3Analytics = snapshot?.criteria?.find(
    (c) => c.criterion_code === "CRITERION_3" || c.criterion_code === "C3"
  );
  const c4Analytics = snapshot?.criteria?.find(
    (c) => c.criterion_code === "CRITERION_4" || c.criterion_code === "C4"
  );
  const c5Analytics = snapshot?.criteria?.find(
    (c) => c.criterion_code === "CRITERION_5" || c.criterion_code === "C5"
  );
  const c6Analytics = snapshot?.criteria?.find(
    (c) => c.criterion_code === "CRITERION_6" || c.criterion_code === "C6"
  );

  const completeness = snapshot?.data_completeness;

  return (
    <div className="space-y-6 pb-12">
      {/* 4.1 Dashboard Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#26332F]">Executive Dashboard</h1>
          <p className="text-xs text-[#78847F] mt-0.5">
            AI-Driven NBA Tier-I UG Accreditation Readiness System
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Section 4.7 Prominent Button */}
          <button
            type="button"
            onClick={() => setIsOverallModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#185C4A] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#124739] transition-colors cursor-pointer"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>CHECK OVERALL NBA READINESS</span>
          </button>

          <button
            type="button"
            onClick={loadDashboardData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E3E7DE] bg-white px-3 py-2 text-xs font-semibold text-[#26332F] shadow-2xs hover:bg-[#F7F8F4] disabled:opacity-50 transition-colors cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-[#185C4A] ${loading ? "animate-spin" : ""}`} />
            <span>Sync Twin</span>
          </button>
        </div>
      </div>

      {/* Welcome Banner with AY Selector */}
      <WelcomeSection
        user={user}
        academicYear={activeAyName}
        department={department}
        academicYears={academicYears}
        selectedAyId={selectedAyId}
        onSelectAcademicYear={handleSelectAcademicYear}
      />

      {/* 4.2 Six KPI Cards */}
      <DashboardKPICards snapshot={snapshot} documents={documents} />

      {/* 4.3 & 4.4 CO-PO Attainment & Criteria Status Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Section 4.3: CO-PO Attainment Overview */}
        <COPOAttainmentOverviewChart />

        {/* Section 4.4: NBA Criteria Status Doughnut */}
        <CriteriaStatusDoughnutChart criteria={snapshot?.criteria || []} />
      </div>

      {/* 4.4 NBA Criteria Readiness Status Cards */}
      <div>
        <div className="mb-3">
          <h2 className="text-sm font-bold text-[#26332F]">NBA Criteria Readiness</h2>
          <p className="text-xs text-[#78847F]">
            Direct curriculum, student performance, faculty, and facilities readiness across Criteria 3 to 6
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <CriterionSummaryCard criterionCode="CRITERION_3" analytics={c3Analytics} />
          <CriterionSummaryCard criterionCode="CRITERION_4" analytics={c4Analytics} />
          <CriterionSummaryCard criterionCode="CRITERION_5" analytics={c5Analytics} />
          <CriterionSummaryCard criterionCode="CRITERION_6" analytics={c6Analytics} />
        </div>
      </div>

      {/* 4.5 Criteria-wise Progress & History Graphs */}
      {/* Full-width Horizontal Bar Chart */}
      <CriterionReadinessChart criteria={snapshot?.criteria || []} />

      {/* Side-by-side Doughnut & Line Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Evidence Verification Overview Doughnut */}
        <EvidenceVerificationChart documents={documents} />

        {/* Readiness Progress Line Chart */}
        <ReadinessProgressChart history={history} />
      </div>

      {/* Stacked Checkpoint Performance Bar Chart */}
      <EvaluationPerformanceChart criteria={snapshot?.criteria || []} />

      {/* 4.6 Additional Sections: Academic Resources & Completeness Indicators */}
      <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
        <h3 className="text-sm font-bold text-[#26332F] mb-1">
          Departmental Academic Resources & Data Completeness
        </h3>
        <p className="text-xs text-[#78847F] mb-4">
          Underlying academic records powering statutory SAR evaluation models
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#185C4A]">
              <Users className="h-4 w-4" />
              <span>Faculty Profiles</span>
            </div>
            <div className="mt-2 text-xl font-bold text-[#26332F]">
              {completeness?.faculty_profiles_count ?? 0}
            </div>
            <span className="text-[11px] text-[#78847F]">
              {completeness?.faculty_qualifications_count ?? 0} qualifications recorded
            </span>
          </div>

          <div className="rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#185C4A]">
              <GraduationCap className="h-4 w-4" />
              <span>Student Cohorts</span>
            </div>
            <div className="mt-2 text-xl font-bold text-[#26332F]">
              {completeness?.students_count ?? 0}
            </div>
            <span className="text-[11px] text-[#78847F]">
              {completeness?.attendance_records_count ?? 0} attendance records
            </span>
          </div>

          <div className="rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#185C4A]">
              <BookOpen className="h-4 w-4" />
              <span>Course Outcomes</span>
            </div>
            <div className="mt-2 text-xl font-bold text-[#26332F]">
              {completeness?.course_outcomes_count ?? 0}
            </div>
            <span className="text-[11px] text-[#78847F]">
              {completeness?.co_po_mappings_count ?? 0} CO-PO correlations mapped
            </span>
          </div>

          <div className="rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#185C4A]">
              <FileCheck2 className="h-4 w-4" />
              <span>Assessment Marks</span>
            </div>
            <div className="mt-2 text-xl font-bold text-[#26332F]">
              {completeness?.assessment_marks_count ?? 0}
            </div>
            <span className="text-[11px] text-[#78847F]">
              Continuous assessments & SEE
            </span>
          </div>
        </div>
      </div>

      {/* Section 4.7: Overall NBA Readiness Audit Modal */}
      <OverallReadinessModal
        isOpen={isOverallModalOpen}
        onClose={() => setIsOverallModalOpen(false)}
        snapshot={snapshot}
        academicYearId={selectedAyId}
        department={department}
        academicYearName={activeAyName}
      />

      {/* Persistent NBA Compliance Disclaimer */}
      <NBADisclaimer />
    </div>
  );
}
