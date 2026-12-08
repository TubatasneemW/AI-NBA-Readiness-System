import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CriterionReadinessAnalytics } from "@/types/digitalTwin";
import { NBA_CONSTANTS } from "@/constants/nbaData";

interface CriterionSummaryCardProps {
  criterionCode: "CRITERION_3" | "CRITERION_4" | "CRITERION_5" | "CRITERION_6";
  analytics?: CriterionReadinessAnalytics;
}

export const CriterionSummaryCard: React.FC<CriterionSummaryCardProps> = ({
  criterionCode,
  analytics,
}) => {
  const meta =
    criterionCode === "CRITERION_3"
      ? NBA_CONSTANTS.CRITERIA_METADATA.C3
      : criterionCode === "CRITERION_4"
      ? NBA_CONSTANTS.CRITERIA_METADATA.C4
      : criterionCode === "CRITERION_5"
      ? NBA_CONSTANTS.CRITERIA_METADATA.C5
      : NBA_CONSTANTS.CRITERIA_METADATA.C6;

  const totalReqs = analytics?.total_requirements ?? (criterionCode === "CRITERION_3" ? 8 : 10);
  const evaluatedCount =
    analytics?.evaluated_requirements ??
    (analytics
      ? analytics.passed_requirements + analytics.warning_requirements + analytics.failed_requirements
      : 0);

  const hasEvaluations = evaluatedCount > 0;

  // Attained score calculation
  let attainedMarks: number | null = null;
  if (hasEvaluations) {
    if (typeof analytics?.evaluated_score === "number") {
      attainedMarks = analytics.evaluated_score;
    } else if (analytics?.requirements && analytics.requirements.length > 0) {
      const scores = analytics.requirements
        .map((r) => r.score_attained)
        .filter((s): s is number => typeof s === "number");
      if (scores.length > 0) {
        attainedMarks = scores.reduce((sum, val) => sum + val, 0);
      }
    }
  }

  const readinessPercent = analytics?.readiness_percentage;
  const progressRatio = totalReqs > 0 ? (evaluatedCount / totalReqs) * 100 : 0;

  return (
    <div className="flex flex-col justify-between rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs transition-shadow hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#185C4A] text-xs font-bold text-white">
              {meta.shortCode}
            </span>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#78847F]">
              Max: {meta.maxMarks} Marks
            </span>
          </div>
          {readinessPercent !== null && readinessPercent !== undefined ? (
            <span className="rounded-full bg-[#EAF3EF] px-2.5 py-0.5 text-xs font-bold text-[#185C4A] border border-[#C2DFD7]">
              {readinessPercent.toFixed(1)}% Ready
            </span>
          ) : (
            <span className="rounded-full bg-[#F7F8F4] px-2.5 py-0.5 text-xs font-medium text-[#78847F] border border-[#E3E7DE]">
              Not Evaluated
            </span>
          )}
        </div>

        <h3 className="mt-3 text-sm font-bold text-[#26332F] line-clamp-1">
          {meta.title}
        </h3>
        <p className="mt-1 text-xs text-[#78847F] line-clamp-2 leading-relaxed">
          {meta.description}
        </p>

        {/* Evaluated Marks & Requirement Counts */}
        <div className="mt-4 rounded-lg bg-[#F7F8F4] p-3 border border-[#E3E7DE] space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#78847F]">Evaluated Marks</span>
            <span className="font-bold text-[#26332F]">
              {attainedMarks !== null ? (
                <>
                  <span className="text-[#185C4A]">{attainedMarks.toFixed(1)}</span>
                  <span className="text-[#78847F] font-normal"> / {meta.maxMarks}</span>
                </>
              ) : (
                <span className="font-medium text-[#78847F]">Not Evaluated</span>
              )}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#78847F]">Requirements Evaluated</span>
            <span className="font-semibold text-[#26332F]">
              {evaluatedCount} of {totalReqs}
            </span>
          </div>

          {/* Simple progress bar */}
          <div className="w-full bg-[#E3E7DE] rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-[#185C4A] h-1.5 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(readinessPercent ?? progressRatio, 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* View Details Navigation */}
      <div className="mt-4 pt-3 border-t border-[#F1F3ED]">
        <Link
          href={meta.path}
          className="flex items-center justify-between text-xs font-semibold text-[#185C4A] hover:text-[#124739] transition-colors"
        >
          <span>View Details</span>
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
};
