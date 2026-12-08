"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CriterionReadinessAnalytics } from "@/types/digitalTwin";
import { NBARequirement } from "@/types/criteria";
import { StatusBadge } from "@/components/common/StatusBadge";
import {
  ChevronRight,
  ExternalLink,
  FileText,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface CriterionReadinessPanelsProps {
  criteria: CriterionReadinessAnalytics[];
  requirements: NBARequirement[];
  department?: string;
}

export const CriterionReadinessPanels: React.FC<CriterionReadinessPanelsProps> = ({
  criteria,
  requirements,
}) => {
  const [activeCriterionCode, setActiveCriterionCode] = useState<string>("CRITERION_3");

  const activeCriterion = criteria.find(
    (c) => c.criterion_code === activeCriterionCode
  ) || criteria[0];

  const activeRequirements = requirements.filter((r) => {
    if (activeCriterionCode === "CRITERION_3") return r.code.startsWith("REQ_3");
    if (activeCriterionCode === "CRITERION_4") return r.code.startsWith("REQ_4");
    if (activeCriterionCode === "CRITERION_5") return r.code.startsWith("REQ_5");
    if (activeCriterionCode === "CRITERION_6") return r.code.startsWith("REQ_6");
    return false;
  });

  const getCriterionUrl = (code: string) => {
    switch (code) {
      case "CRITERION_3":
        return "/criteria/c3";
      case "CRITERION_4":
        return "/criteria/c4";
      case "CRITERION_5":
        return "/criteria/c5";
      case "CRITERION_6":
        return "/criteria/c6";
      default:
        return "/dashboard";
    }
  };

  return (
    <div className="space-y-6">
      {/* Criterion Tab Selector */}
      <div className="flex border-b border-[#E3E7DE] space-x-2 bg-white p-2 rounded-xl shadow-xs overflow-x-auto">
        {criteria.map((c) => {
          const isActive = activeCriterionCode === c.criterion_code;
          return (
            <button
              key={c.criterion_id}
              type="button"
              onClick={() => setActiveCriterionCode(c.criterion_code)}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap",
                isActive
                  ? "bg-[#185C4A] text-white shadow-xs"
                  : "text-[#78847F] hover:bg-[#F7F8F4] hover:text-[#26332F]"
              )}
            >
              <span className="font-mono">{c.criterion_code}</span>
              <span>•</span>
              <span>{c.criterion_name}</span>
            </button>
          );
        })}
      </div>

      {/* Active Criterion Details Header */}
      {activeCriterion && (
        <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-[#185C4A]">
                  {activeCriterion.criterion_code}
                </span>
                <span className="text-xs text-[#78847F]">•</span>
                <span className="text-xs font-semibold text-[#185C4A]">
                  Max Marks: {activeCriterion.max_score}
                </span>
              </div>
              <h3 className="mt-1 text-sm font-bold text-[#26332F]">
                {activeCriterion.criterion_name}
              </h3>
              <p className="text-xs text-[#78847F]">
                Total Checkpoints: {activeCriterion.total_requirements} • Passed: {activeCriterion.passed_requirements} • Gaps: {activeCriterion.open_gaps}
              </p>
            </div>

            <Link
              href={getCriterionUrl(activeCriterion.criterion_code)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#185C4A] bg-white px-3 py-1.5 text-xs font-semibold text-[#185C4A] hover:bg-[#EAF3EF] transition-colors"
            >
              <span>Open Detailed Workspace</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* Requirements Matrix Table */}
      <div className="overflow-hidden rounded-xl border border-[#E3E7DE] bg-white shadow-xs">
        <div className="p-4 border-b border-[#E3E7DE] flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#26332F]">
            Checkpoints & Requirement Compliance
          </h4>
          <span className="text-[11px] text-[#78847F]">
            {activeRequirements.length} Configured Checkpoint(s)
          </span>
        </div>

        {activeRequirements.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#78847F]">
            No requirements found for this criterion.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E3E7DE] bg-[#F7F8F4] text-[#78847F]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Code</th>
                  <th className="py-3 px-4 font-semibold">Requirement Title</th>
                  <th className="py-3 px-4 font-semibold text-center">Weightage</th>
                  <th className="py-3 px-4 font-semibold">Evaluation Status</th>
                  <th className="py-3 px-4 font-semibold">Evidence Status</th>
                  <th className="py-3 px-4 font-semibold text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E7DE]">
                {activeRequirements.map((req) => {
                  return (
                    <tr key={req.id} className="hover:bg-[#F9FAF8] transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-[#185C4A]">
                        {req.code}
                      </td>
                      <td className="py-3 px-4 max-w-sm">
                        <div className="font-semibold text-[#26332F]">{req.title}</div>
                        {req.description && (
                          <div className="text-[11px] text-[#78847F] line-clamp-1 mt-0.5">
                            {req.description}
                          </div>
                        )}
                        <div className="mt-1 flex items-center gap-2">
                          <span className="font-mono text-[10px] text-[#438F83] bg-[#EAF3EF] px-1.5 py-0.5 rounded">
                            Rule: {req.evaluation_rule_key}
                          </span>
                          {req.is_mandatory && (
                            <span className="text-[10px] text-[#C65D55] font-semibold">
                              * Mandatory
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-[#26332F]">
                        {req.weightage}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status="UNEVALUATED" size="sm" />
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#78847F]">
                          <FileText className="h-3 w-3" />
                          <span>Linked Evidence</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <Link
                          href={getCriterionUrl(activeCriterionCode)}
                          className="rounded p-1 text-[#185C4A] hover:bg-[#EAF3EF] inline-flex items-center justify-center transition-colors"
                          title="Open in Workspace"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
