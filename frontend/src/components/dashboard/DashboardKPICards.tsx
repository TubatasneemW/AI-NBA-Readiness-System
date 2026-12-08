"use client";

import React from "react";
import {
  Award,
  Layers,
  Target,
  Compass,
  FileText,
  CheckCheck,
} from "lucide-react";
import { DigitalTwinSnapshotResponse } from "@/types/digitalTwin";
import { DocumentItem } from "@/types/criteria";

interface DashboardKPICardsProps {
  snapshot: DigitalTwinSnapshotResponse | null;
  documents: DocumentItem[];
}

export const DashboardKPICards: React.FC<DashboardKPICardsProps> = ({
  snapshot,
  documents,
}) => {
  const overall = snapshot?.overall;
  const criteria = snapshot?.criteria || [];

  // 1. Overall Readiness
  const readinessPct = overall?.readiness_percentage;

  // 2. Criteria Evaluation Coverage
  const totalCriteria = overall?.total_criteria ?? 4;
  const criteriaEvaluated =
    overall?.criteria_evaluated ??
    criteria.filter(
      (c) =>
        (c.passed_requirements + c.warning_requirements + c.failed_requirements) > 0
    ).length;
  const coveragePct =
    overall?.evaluation_coverage_percentage ??
    (totalCriteria > 0 ? (criteriaEvaluated / totalCriteria) * 100 : null);

  // 3. Course Outcome Attainment (from C3.7 if evaluated)
  const c3 = criteria.find(
    (c) => c.criterion_code === "CRITERION_3" || c.criterion_code === "C3"
  );
  const coRequirement = c3?.requirements?.find(
    (r) => r.requirement_code === "3.7" || r.requirement_code === "C3.7"
  );
  const coEvaluated =
    coRequirement &&
    coRequirement.status !== "UNEVALUATED" &&
    coRequirement.score_attained !== null &&
    coRequirement.score_attained !== undefined;
  const coAttainmentScore = coEvaluated ? coRequirement.score_attained : null;
  const coAttainmentMax = coRequirement?.max_score ?? 25;

  // 4. Program Outcome Attainment (from C3.8 if evaluated)
  const poRequirement = c3?.requirements?.find(
    (r) => r.requirement_code === "3.8" || r.requirement_code === "C3.8"
  );
  const poEvaluated =
    poRequirement &&
    poRequirement.status !== "UNEVALUATED" &&
    poRequirement.score_attained !== null &&
    poRequirement.score_attained !== undefined;
  const poAttainmentScore = poEvaluated ? poRequirement.score_attained : null;
  const poAttainmentMax = poRequirement?.max_score ?? 25;

  // 5. Evidence Documents Uploaded
  const totalDocs = documents.length;

  // 6. Evidence Analysis / Approval Status
  const analyzedDocs = documents.filter((d) => Boolean(d.ai_analysis)).length;
  const approvedDocs = documents.filter(
    (d) =>
      d.faculty_confirmation_status === "CONFIRMED" ||
      d.hod_verification_status === "VERIFIED" ||
      d.validation_status === "VALIDATED"
  ).length;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
      {/* KPI 1: Overall NBA Readiness */}
      <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#78847F]">
            Overall Readiness
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EAF3EF] text-[#185C4A]">
            <Award className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2.5">
          <div className="text-xl font-bold text-[#26332F]">
            {readinessPct !== null && readinessPct !== undefined ? (
              `${readinessPct.toFixed(1)}%`
            ) : (
              <span className="text-sm font-semibold text-[#78847F]">Not Evaluated</span>
            )}
          </div>
          <div className="mt-1 flex items-center gap-1 text-[11px] text-[#78847F]">
            <span className="truncate">
              {readinessPct !== null && readinessPct !== undefined
                ? "Weighted aggregate score"
                : "Awaiting run"}
            </span>
          </div>
        </div>
      </div>

      {/* KPI 2: Criteria Coverage */}
      <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#78847F]">
            Criteria Coverage
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EAF3EF] text-[#185C4A]">
            <Layers className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2.5">
          <div className="text-xl font-bold text-[#26332F]">
            <span>{criteriaEvaluated}</span>
            <span className="text-xs font-normal text-[#78847F]"> / {totalCriteria}</span>
          </div>
          <p className="mt-1 text-[11px] text-[#78847F]">
            {coveragePct !== null && coveragePct !== undefined
              ? `${coveragePct.toFixed(0)}% criteria evaluated`
              : "No criteria evaluated"}
          </p>
        </div>
      </div>

      {/* KPI 3: CO Attainment */}
      <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#78847F]">
            CO Attainment
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EAF3EF] text-[#185C4A]">
            <Target className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2.5">
          <div className="text-xl font-bold text-[#26332F]">
            {coEvaluated && coAttainmentScore !== null && coAttainmentScore !== undefined ? (
              <>
                <span className="text-[#185C4A]">{coAttainmentScore.toFixed(1)}</span>
                <span className="text-xs font-normal text-[#78847F]"> / {coAttainmentMax}</span>
              </>
            ) : (
              <span className="text-sm font-semibold text-[#78847F]">Not Evaluated</span>
            )}
          </div>
          <p className="mt-1 text-[11px] text-[#78847F]">
            {coEvaluated ? "Subcriterion 3.7 evaluated" : "Subcriterion 3.7 pending"}
          </p>
        </div>
      </div>

      {/* KPI 4: PO Attainment */}
      <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#78847F]">
            PO Attainment
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EAF3EF] text-[#185C4A]">
            <Compass className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2.5">
          <div className="text-xl font-bold text-[#26332F]">
            {poEvaluated && poAttainmentScore !== null && poAttainmentScore !== undefined ? (
              <>
                <span className="text-[#185C4A]">{poAttainmentScore.toFixed(1)}</span>
                <span className="text-xs font-normal text-[#78847F]"> / {poAttainmentMax}</span>
              </>
            ) : (
              <span className="text-sm font-semibold text-[#78847F]">Not Evaluated</span>
            )}
          </div>
          <p className="mt-1 text-[11px] text-[#78847F]">
            {poEvaluated ? "Subcriterion 3.8 evaluated" : "Subcriterion 3.8 pending"}
          </p>
        </div>
      </div>

      {/* KPI 5: Evidence Documents */}
      <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#78847F]">
            Evidence Vault
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EAF3EF] text-[#185C4A]">
            <FileText className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2.5">
          <div className="text-xl font-bold text-[#26332F]">{totalDocs}</div>
          <p className="mt-1 text-[11px] text-[#78847F]">
            {totalDocs > 0 ? "Uploaded departmental artifacts" : "No documents uploaded"}
          </p>
        </div>
      </div>

      {/* KPI 6: AI Analysis & Approval */}
      <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#78847F]">
            AI Analysis & Approval
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EAF3EF] text-[#185C4A]">
            <CheckCheck className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2.5">
          <div className="text-xl font-bold text-[#26332F]">
            <span className="text-[#185C4A]">{approvedDocs}</span>
            <span className="text-xs font-normal text-[#78847F]"> / {analyzedDocs || totalDocs}</span>
          </div>
          <p className="mt-1 text-[11px] text-[#78847F]">
            {approvedDocs > 0 ? "Approved by faculty" : "Pending faculty review"}
          </p>
        </div>
      </div>
    </div>
  );
};
