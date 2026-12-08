"use client";

import React, { useState } from "react";
import { NBARequirement, DocumentItem } from "@/types/criteria";
import { useAcademicCalculations } from "@/hooks/useAcademicCalculations";
import { useAuth } from "@/contexts/AuthContext";
import { isHOD } from "@/lib/auth/authUtils";
import { COAttainmentCalculator } from "@/components/calculations/COAttainmentCalculator";
import { DirectAttainmentSection } from "@/components/calculations/DirectAttainmentSection";
import { IndirectAttainmentSection } from "@/components/calculations/IndirectAttainmentSection";
import { COPOAttainmentMatrix } from "@/components/calculations/COPOAttainmentMatrix";
import { RequirementEvaluationRunner } from "@/components/evaluation/RequirementEvaluationRunner";
import { CriterionMetricsSection } from "@/components/calculations/CriterionMetricsSection";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import {
  BarChart3,
  Calculator,
  Layers,
  MessageSquare,
  PlayCircle,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface AcademicCalculationsTabProps {
  criterionCode: string;
  requirements: NBARequirement[];
  documents: DocumentItem[];
  academicYearId?: string;
  department?: string;
  onRefresh?: () => void;
  onNavigateToManualEntry?: () => void;
}

export type CalculationSubTab =
  | "co_attainment"
  | "direct_attainment"
  | "indirect_attainment"
  | "copo_matrix"
  | "criterion_metrics"
  | "evaluation_runner";

export const AcademicCalculationsTab: React.FC<AcademicCalculationsTabProps> = ({
  criterionCode,
  requirements,
  documents,
  academicYearId,
  department,
  onRefresh,
  onNavigateToManualEntry,
}) => {
  const isC3 = criterionCode === "CRITERION_3";
  const { user } = useAuth();
  const userIsHOD = isHOD(user);
  const [activeSubTab, setActiveSubTab] = useState<CalculationSubTab>(
    isC3 ? "co_attainment" : "criterion_metrics"
  );

  const {
    subjects,
    selectedSubject,
    setSelectedSubjectId,
    courseOutcomes,
    assessmentSchemes,
    studentMarks,
    feedbackSurveys,
    coAttainmentRows,
    averageAttainmentScore,
    programOutcomes,
    programSpecificOutcomes,
    coPoMappings,
    coPsoMappings,
    copoDetails,
    attainmentSettings,
    setAttainmentSettings,
    buildPreflightCheck,
    isLoading,
  } = useAcademicCalculations(academicYearId, department);

  const subTabs = isC3
    ? ([
        { id: "co_attainment", label: "CO Attainment Calculator", icon: Calculator },
        { id: "direct_attainment", label: "Direct Attainment & Marks", icon: BarChart3 },
        { id: "indirect_attainment", label: "Indirect Attainment & Surveys", icon: MessageSquare },
        { id: "copo_matrix", label: "CO-PO-PSO Matrix", icon: Layers },
        { id: "evaluation_runner", label: "Deterministic Evaluation", icon: PlayCircle },
      ] as const)
    : ([
        { id: "criterion_metrics", label: "Criterion Metrics & Indices", icon: Calculator },
        { id: "evaluation_runner", label: "Deterministic Evaluation", icon: PlayCircle },
      ] as const);

  if (isLoading) {
    return (
      <div className="py-12 flex justify-center">
        <LoadingSpinner label="Loading Academic Curriculum and Calculation Records..." size="md" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Sub-tab Navigation */}
      <div className="flex border-b border-[#E3E7DE] space-x-2 sm:space-x-4 overflow-x-auto bg-white p-2 rounded-xl shadow-xs">
        {subTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSubTab(tab.id)}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-all whitespace-nowrap",
                isActive
                  ? "bg-[#185C4A] text-white shadow-xs"
                  : "text-[#78847F] hover:bg-[#F7F8F4] hover:text-[#26332F]"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      <div>
        {activeSubTab === "co_attainment" && (
          <COAttainmentCalculator
            subject={selectedSubject}
            subjects={subjects}
            onSelectSubject={setSelectedSubjectId}
            courseOutcomes={courseOutcomes}
            assessmentSchemes={assessmentSchemes}
            studentMarks={studentMarks}
            feedbackSurveys={feedbackSurveys}
            coAttainmentRows={coAttainmentRows}
            averageAttainmentScore={averageAttainmentScore}
            attainmentSettings={attainmentSettings}
            onUpdateSettings={setAttainmentSettings}
            isHOD={userIsHOD}
            onNavigateToManualEntry={onNavigateToManualEntry}
          />
        )}

        {activeSubTab === "direct_attainment" && (
          <DirectAttainmentSection
            studentMarks={studentMarks}
            assessmentSchemes={assessmentSchemes}
            courseOutcomes={courseOutcomes}
            attainmentSettings={attainmentSettings}
            onNavigateToManualEntry={onNavigateToManualEntry}
          />
        )}

        {activeSubTab === "indirect_attainment" && (
          <IndirectAttainmentSection
            feedbackSurveys={feedbackSurveys}
            attainmentSettings={attainmentSettings}
            subjectId={selectedSubject?.id}
            academicYearId={academicYearId}
            onRefresh={onRefresh}
            onNavigateToEvidence={onNavigateToManualEntry}
          />
        )}

        {activeSubTab === "copo_matrix" && (
          <COPOAttainmentMatrix
            courseOutcomes={courseOutcomes}
            programOutcomes={programOutcomes}
            programSpecificOutcomes={programSpecificOutcomes}
            coPoMappings={coPoMappings}
            coPsoMappings={coPsoMappings}
            copoDetails={copoDetails}
            attainmentSettings={attainmentSettings}
            onNavigateToManualEntry={onNavigateToManualEntry}
          />
        )}

        {activeSubTab === "criterion_metrics" && (
          <CriterionMetricsSection
            criterionCode={criterionCode}
            department={department || "AIML"}
            academicYearId={academicYearId || ""}
            onNavigateToEvidence={onNavigateToManualEntry}
          />
        )}

        {activeSubTab === "evaluation_runner" && (
          <div className="space-y-6">
            <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-bold text-[#26332F]">
                    Deterministic Criterion Evaluation Suite ({requirements.length} Requirements)
                  </h3>
                  <p className="text-xs text-[#78847F]">
                    Execute official Python rules against backend curriculum and audit records. Evaluated scores are immutably logged to the database.
                  </p>
                </div>
                {!userIsHOD && (
                  <span className="rounded-md bg-[#FDF6E9] px-2.5 py-1 text-xs font-semibold text-[#9A6B1A] border border-[#F4E1BE]">
                    Faculty View: Inspection Only
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-4">
              {requirements.map((req) => {
                const linkedDocs = documents.filter((d) => d.id); // Or linked requirements
                const preflight = buildPreflightCheck(req, linkedDocs);
                return (
                  <RequirementEvaluationRunner
                    key={req.id}
                    requirement={req}
                    linkedDocuments={linkedDocs}
                    preflight={preflight}
                    isHOD={userIsHOD}
                    department={department || "AIML"}
                    academicYearId={academicYearId || ""}
                    onEvaluationComplete={onRefresh}
                  />
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
