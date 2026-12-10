"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { isHOD } from "@/lib/auth/authUtils";
import { getAcademicYearsApi } from "@/lib/api/academic";
import { getCriteriaApi, getRequirementsApi, getDocumentsApi } from "@/lib/api/criteria";
import { getDigitalTwinSnapshotApi } from "@/lib/api/digitalTwin";
import { getGapsApi } from "@/lib/api/gaps";
import { DigitalTwinSnapshotResponse } from "@/types/digitalTwin";
import { NBACriterion, NBARequirement, DocumentItem } from "@/types/criteria";
import { Gap } from "@/types/gaps";
import { InspectionOverviewSection } from "@/components/inspection/InspectionOverviewSection";
import { CriterionReadinessPanels } from "@/components/inspection/CriterionReadinessPanels";
import { MockInspectionTeamSection } from "@/components/inspection/MockInspectionTeamSection";
import { InspectionFindingsTable } from "@/components/inspection/InspectionFindingsTable";
import { AIInspectionAssistant } from "@/components/inspection/AIInspectionAssistant";
import { InspectionSummaryModal } from "@/components/inspection/InspectionSummaryModal";
import {
  Award,
  Layers,
  Users,
  ShieldAlert,
  Sparkles,
  RotateCw,
  Eye,
} from "lucide-react";

export default function VirtualInspectionPage() {
  const { user } = useAuth();
  const userIsHod = isHOD(user);

  // Core State
  const [academicYearId, setAcademicYearId] = useState<string>("");
  const [academicYearName, setAcademicYearName] = useState<string>("AY 2026–2027");
  const [department] = useState<string>(user?.faculty_profile?.department || "Computer Science & Engineering");

  const [snapshot, setSnapshot] = useState<DigitalTwinSnapshotResponse | null>(null);
  const [criteria, setCriteria] = useState<NBACriterion[]>([]);
  const [requirements, setRequirements] = useState<NBARequirement[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [gaps, setGaps] = useState<Gap[]>([]);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<"criteria" | "reviewers" | "findings" | "ai">("criteria");
  const [isSummaryModalOpen, setIsSummaryModalOpen] = useState<boolean>(false);

  // Load Data
  const loadInspectionData = useCallback(async () => {
    setIsLoading(true);
    try {
      // 1. Academic Year
      let ayId = academicYearId;
      if (!ayId) {
        try {
          const years = await getAcademicYearsApi();
          if (years && years.length > 0) {
            const activeYear = years.find((y) => y.is_active) || years[0];
            ayId = activeYear.id;
            setAcademicYearId(ayId);
            setAcademicYearName(activeYear.name);
          }
        } catch (e) {
          console.warn("Could not fetch academic years, using defaults:", e);
        }
      }

      // 2. Criteria & Requirements
      let loadedReqs: NBARequirement[] = [];
      try {
        const critList = await getCriteriaApi();
        setCriteria(critList);

        // Fetch requirements for each criterion
        const reqPromises = critList.map((c) => getRequirementsApi(c.id).catch(() => []));
        const reqLists = await Promise.all(reqPromises);
        loadedReqs = reqLists.flat();
        setRequirements(loadedReqs);
      } catch (e) {
        console.warn("Could not fetch criteria/requirements:", e);
      }

      // 3. Digital Twin Snapshot
      if (ayId) {
        try {
          const snap = await getDigitalTwinSnapshotApi(department, ayId);
          setSnapshot(snap);
        } catch (e) {
          console.warn("Digital Twin snapshot error:", e);
        }

        // 4. Evidence Documents
        try {
          const docs = await getDocumentsApi({ department, academic_year_id: ayId });
          setDocuments(docs);
        } catch (e) {
          console.warn("Could not fetch documents:", e);
        }

        // 5. Gaps / Inspection Findings
        try {
          const gapList = await getGapsApi({ department, academic_year_id: ayId });
          setGaps(gapList);
        } catch (e) {
          console.warn("Could not fetch gaps:", e);
        }
      }
    } finally {
      setIsLoading(false);
    }
  }, [academicYearId, department]);

  useEffect(() => {
    loadInspectionData();
  }, [loadInspectionData]);

  // Derived criterion readiness for modal
  const criterionReadinessSummary: Record<
    string,
    {
      code: string;
      name: string;
      evaluated: number;
      total: number;
      status: "READY" | "PARTIAL" | "NOT_READY";
      marksMax: number;
    }
  > = {
    C3: {
      code: "C3",
      name: "Course Outcomes & Attainment",
      evaluated: snapshot?.criteria?.find((c) => c.criterion_code === "CRITERION_3")?.passed_requirements || 0,
      total: snapshot?.criteria?.find((c) => c.criterion_code === "CRITERION_3")?.total_requirements || 8,
      status: (snapshot?.criteria?.find((c) => c.criterion_code === "CRITERION_3")?.readiness_percentage || 0) >= 70 ? "READY" : "PARTIAL",
      marksMax: 120,
    },
    C4: {
      code: "C4",
      name: "Students' Performance",
      evaluated: snapshot?.criteria?.find((c) => c.criterion_code === "CRITERION_4")?.passed_requirements || 0,
      total: snapshot?.criteria?.find((c) => c.criterion_code === "CRITERION_4")?.total_requirements || 6,
      status: "PARTIAL",
      marksMax: 120,
    },
    C5: {
      code: "C5",
      name: "Faculty Information & Contributions",
      evaluated: snapshot?.criteria?.find((c) => c.criterion_code === "CRITERION_5")?.passed_requirements || 0,
      total: snapshot?.criteria?.find((c) => c.criterion_code === "CRITERION_5")?.total_requirements || 7,
      status: "PARTIAL",
      marksMax: 100,
    },
    C6: {
      code: "C6",
      name: "Facilities & Technical Support",
      evaluated: snapshot?.criteria?.find((c) => c.criterion_code === "CRITERION_6")?.passed_requirements || 0,
      total: snapshot?.criteria?.find((c) => c.criterion_code === "CRITERION_6")?.total_requirements || 5,
      status: "PARTIAL",
      marksMax: 120,
    },
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Institutional Actions Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded bg-[#185C4A]/10 text-[#185C4A]">
              <Eye className="h-5 w-5" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-[#26332F]">
              Practice NBA Inspection
            </h1>
          </div>
          <p className="text-xs text-[#78847F] mt-1">
            Department of {department} • Undergraduate accreditation • Academic Year {academicYearName}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsSummaryModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#185C4A] hover:bg-[#13493B] rounded-md shadow-sm transition-colors"
          >
            <Award className="h-4 w-4" />
            Inspection Summary
          </button>

          <button
            type="button"
            onClick={loadInspectionData}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#26332F] bg-white border border-gray-200 hover:bg-gray-50 rounded-md transition-colors disabled:opacity-50"
          >
            <RotateCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* 1. Overall Inspection & KPI Overview Section */}
      <InspectionOverviewSection
        snapshot={snapshot}
        department={department}
        academicYearId={academicYearId}
        isHOD={userIsHod}
        onRefresh={loadInspectionData}
      />

      {/* 2. Navigation Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-6 overflow-x-auto text-xs font-medium">
          <button
            type="button"
            onClick={() => setActiveTab("criteria")}
            className={`flex items-center gap-2 pb-3 border-b-2 transition-all whitespace-nowrap ${
              activeTab === "criteria"
                ? "border-[#185C4A] text-[#185C4A] font-bold"
                : "border-transparent text-[#78847F] hover:text-[#26332F] hover:border-gray-300"
            }`}
          >
            <Layers className="h-4 w-4" />
            Readiness by Criterion
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("reviewers")}
            className={`flex items-center gap-2 pb-3 border-b-2 transition-all whitespace-nowrap ${
              activeTab === "reviewers"
                ? "border-[#185C4A] text-[#185C4A] font-bold"
                : "border-transparent text-[#78847F] hover:text-[#26332F] hover:border-gray-300"
            }`}
          >
            <Users className="h-4 w-4" />
            Practice Inspection Team
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("findings")}
            className={`flex items-center gap-2 pb-3 border-b-2 transition-all whitespace-nowrap ${
              activeTab === "findings"
                ? "border-[#185C4A] text-[#185C4A] font-bold"
                : "border-transparent text-[#78847F] hover:text-[#26332F] hover:border-gray-300"
            }`}
          >
            <ShieldAlert className="h-4 w-4" />
            Inspection Findings &amp; Gaps ({gaps.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("ai")}
            className={`flex items-center gap-2 pb-3 border-b-2 transition-all whitespace-nowrap ${
              activeTab === "ai"
                ? "border-[#185C4A] text-[#185C4A] font-bold"
                : "border-transparent text-[#78847F] hover:text-[#26332F] hover:border-gray-300"
            }`}
          >
            <Sparkles className="h-4 w-4 text-[#438F83]" />
            AI Assistant
          </button>
        </nav>
      </div>

      {/* 3. Tab Contents */}
      <div>
        {activeTab === "criteria" && (
          <CriterionReadinessPanels
            criteria={snapshot?.criteria || []}
            requirements={requirements}
            department={department}
          />
        )}

        {activeTab === "reviewers" && (
          <MockInspectionTeamSection
            requirements={requirements}
            documents={documents}
            department={department}
            academicYearId={academicYearId}
            isHOD={userIsHod}
            onFindingCreated={loadInspectionData}
          />
        )}

        {activeTab === "findings" && (
          <InspectionFindingsTable
            gaps={gaps}
            isLoading={isLoading}
            onRefresh={loadInspectionData}
            criteria={criteria.map((c) => ({ id: c.id, code: c.code, name: c.name }))}
          />
        )}

        {activeTab === "ai" && (
          <AIInspectionAssistant
            department={department}
            academicYearId={academicYearId}
            requirements={requirements.map((r) => ({
              id: r.id,
              code: r.code,
              title: r.title,
              criterion_id: r.criterion_id,
            }))}
          />
        )}
      </div>

      {/* 4. Inspection Executive Summary Modal */}
      <InspectionSummaryModal
        isOpen={isSummaryModalOpen}
        onClose={() => setIsSummaryModalOpen(false)}
        department={department}
        academicYearId={academicYearId}
        readinessPercentage={snapshot?.overall?.readiness_percentage || 0}
        evaluatedRequirementsCount={snapshot?.overall?.passed_requirements || 0}
        totalRequirementsCount={snapshot?.overall?.total_requirements || 26}
        gaps={gaps}
        criterionReadiness={criterionReadinessSummary}
      />
    </div>
  );
}
