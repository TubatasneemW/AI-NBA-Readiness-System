"use client";

import React, { useState } from "react";
import { OverviewTab } from "./OverviewTab";
import { SubcriteriaTab } from "./SubcriteriaTab";
import { EvidenceTab } from "./EvidenceTab";
import { EvaluationHistoryTab } from "./EvaluationHistoryTab";
import { AcademicCalculationsTab } from "./AcademicCalculationsTab";
import { C4CalculationsTab } from "./C4CalculationsTab";
import { C5CalculationsTab } from "./C5CalculationsTab";
import { C6CalculationsTab } from "./C6CalculationsTab";
import { NBACriterion, NBARequirement, RequirementEvaluation, DocumentItem } from "@/types/criteria";
import { CriterionReadinessAnalytics } from "@/types/digitalTwin";
import { SubcriterionDetail } from "@/constants/criteria";
import { LayoutGrid, ListChecks, FileText, History, Calculator } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export type WorkspaceTab = "overview" | "calculations" | "subcriteria" | "evidence" | "history";

interface CriterionWorkspaceProps {
  criterionMeta: {
    code: string;
    shortCode: string;
    title: string;
    name: string;
    maxMarks: number;
    description: string;
    status: string;
  };
  backendCriterion?: NBACriterion;
  backendRequirements?: NBARequirement[];
  confirmedSubcriteria?: SubcriterionDetail[];
  analytics?: CriterionReadinessAnalytics;
  documents?: DocumentItem[];
  evaluations?: RequirementEvaluation[];
  academicYearId?: string;
  department?: string;
  onRefresh?: () => void;
}

export const CriterionWorkspace: React.FC<CriterionWorkspaceProps> = ({
  criterionMeta,
  backendCriterion,
  backendRequirements = [],
  confirmedSubcriteria = [],
  analytics,
  documents = [],
  evaluations = [],
  academicYearId,
  department,
  onRefresh,
}) => {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("overview");

  const tabs = [
    { id: "overview", label: "Overview", icon: LayoutGrid },
    {
      id: "calculations",
      label:
        criterionMeta.code === "CRITERION_3"
          ? "Academic Calculations & Attainment"
          : "Calculations & Evaluation",
      icon: Calculator,
    },
    { id: "subcriteria", label: "Subcriteria & Checkpoints", icon: ListChecks },
    { id: "evidence", label: "Evidence Vault", icon: FileText },
    { id: "history", label: "Evaluation History", icon: History },
  ] as const;

  return (
    <div className="space-y-6">
      {/* Workspace Header */}
      <div className="rounded-xl border border-[#E3E7DE] bg-white p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#185C4A] text-lg font-bold text-white shadow-sm">
              {criterionMeta.shortCode}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#438F83]">
                  NBA Tier-I Criterion
                </span>
                <span className="text-xs text-[#78847F]">•</span>
                <span className="text-xs font-semibold text-[#185C4A]">
                  Max: {criterionMeta.maxMarks} Marks
                </span>
              </div>
              <h2 className="mt-0.5 text-lg font-bold text-[#26332F]">
                {criterionMeta.title}
              </h2>
              <p className="mt-1 text-xs text-[#78847F]">
                Department of AIML • Academic Cycle 2026–2027
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] px-3 py-2 text-right">
              <div className="text-[10px] uppercase font-bold text-[#78847F]">Evaluated Status</div>
              <div className="text-xs font-bold text-[#185C4A]">
                {analytics?.readiness_percentage !== null && analytics?.readiness_percentage !== undefined
                  ? `${analytics.readiness_percentage.toFixed(1)}% Attained`
                  : "Not Evaluated"}
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="mt-6 flex border-b border-[#E3E7DE] space-x-6">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex items-center gap-2 border-b-2 pb-3 text-xs font-semibold transition-all",
                  isActive
                    ? "border-[#185C4A] text-[#185C4A]"
                    : "border-transparent text-[#78847F] hover:border-[#D1D8CD] hover:text-[#26332F]"
                )}
              >
                <Icon className={cn("h-4 w-4", isActive ? "text-[#185C4A]" : "text-[#78847F]")} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Panels */}
      <div className="transition-all duration-200">
        {activeTab === "overview" && (
          <OverviewTab
            criterionMeta={criterionMeta}
            backendCriterion={backendCriterion}
            backendRequirements={backendRequirements}
            analytics={analytics}
            documents={documents}
            subcriteria={confirmedSubcriteria}
            academicYearId={academicYearId}
            department={department}
            onRefresh={onRefresh}
            onSelectSubcriterion={(code) => {
              setActiveTab("subcriteria");
            }}
          />
        )}
        {activeTab === "calculations" && (
          criterionMeta.code === "CRITERION_4" ? (
            <C4CalculationsTab
              requirements={backendRequirements}
              documents={documents}
              academicYearId={academicYearId}
              department={department}
              onRefresh={onRefresh}
              onNavigateToManualEntry={() => setActiveTab("evidence")}
            />
          ) : criterionMeta.code === "CRITERION_5" ? (
            <C5CalculationsTab
              requirements={backendRequirements}
              documents={documents}
              academicYearId={academicYearId}
              department={department}
              onRefresh={onRefresh}
              onNavigateToManualEntry={() => setActiveTab("evidence")}
            />
          ) : criterionMeta.code === "CRITERION_6" ? (
            <C6CalculationsTab
              requirements={backendRequirements}
              documents={documents}
              academicYearId={academicYearId}
              department={department}
              onRefresh={onRefresh}
              onNavigateToManualEntry={() => setActiveTab("evidence")}
            />
          ) : (
            <AcademicCalculationsTab
              criterionCode={criterionMeta.code}
              requirements={backendRequirements}
              documents={documents}
              academicYearId={academicYearId}
              department={department}
              onRefresh={onRefresh}
              onNavigateToManualEntry={() => setActiveTab("evidence")}
            />
          )
        )}
        {activeTab === "subcriteria" && (
          <SubcriteriaTab
            criterionCode={criterionMeta.code}
            backendRequirements={backendRequirements}
            confirmedSubcriteria={confirmedSubcriteria}
            requirementSummaries={analytics?.requirements}
          />
        )}
        {activeTab === "evidence" && (
          <EvidenceTab
            criterionTitle={criterionMeta.title}
            criterionCode={criterionMeta.code}
            documents={documents}
            requirements={backendRequirements}
            academicYearId={academicYearId}
            department={department}
            onRefresh={onRefresh}
          />
        )}
        {activeTab === "history" && (
          <EvaluationHistoryTab evaluations={evaluations} />
        )}
      </div>
    </div>
  );
};

