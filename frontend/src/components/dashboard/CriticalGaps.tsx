import React from "react";
import Link from "next/link";
import { AlertCircle, ArrowUpRight, CheckCircle } from "lucide-react";
import { Gap } from "@/types/gaps";
import { StatusBadge } from "@/components/common/StatusBadge";

interface CriticalGapsProps {
  gaps?: Gap[];
}

export const CriticalGaps: React.FC<CriticalGapsProps> = ({ gaps = [] }) => {
  const unresolvedGaps = gaps.filter(
    (g) => g.status === "IDENTIFIED" || g.status === "IN_PROGRESS"
  );

  return (
    <div className="rounded-xl border border-[#E3E7DE] bg-white p-6 shadow-xs flex flex-col h-full">
      <div className="flex items-center justify-between pb-3 border-b border-[#E3E7DE]">
        <div>
          <h3 className="text-sm font-bold text-[#26332F]">Critical Accreditation Gaps</h3>
          <p className="mt-0.5 text-xs text-[#78847F]">
            Unresolved deficiencies identified during deterministic rule checks
          </p>
        </div>
        <div className="flex items-center gap-1.5 rounded-full bg-[#FBEAE9] px-2.5 py-0.5 text-xs font-bold text-[#C65D55] border border-[#F2C7C4]">
          <AlertCircle className="h-3.5 w-3.5" />
          <span>{unresolvedGaps.length} Open</span>
        </div>
      </div>

      <div className="mt-4 flex-1">
        {unresolvedGaps.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="p-2.5 rounded-full bg-[#EAF3EF] text-[#185C4A] mb-2">
              <CheckCircle className="h-5 w-5" />
            </div>
            <p className="text-xs font-semibold text-[#26332F]">No Critical Compliance Gaps</p>
            <p className="text-[11px] text-[#78847F] mt-0.5 max-w-xs">
              All evaluated subcriteria currently satisfy the minimum deterministic thresholds.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {unresolvedGaps.slice(0, 4).map((gap) => {
              const criterionPath = gap.criterion_code?.includes("3")
                ? "/criteria/c3"
                : gap.criterion_code?.includes("4")
                ? "/criteria/c4"
                : gap.criterion_code?.includes("5")
                ? "/criteria/c5"
                : "/criteria/c6";

              return (
                <div
                  key={gap.id}
                  className="rounded-lg border border-[#F2C7C4] bg-[#FFFBFB] p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#C65D55] text-xs truncate">
                      {gap.title}
                    </span>
                    <StatusBadge status={gap.severity} size="sm" />
                  </div>
                  <p className="mt-1 text-[11px] text-[#78847F] line-clamp-2 leading-relaxed">
                    {gap.description}
                  </p>
                  <div className="mt-2.5 flex items-center justify-between border-t border-[#F8E2E1] pt-2">
                    <span className="text-[10px] font-mono font-medium text-[#78847F]">
                      {gap.criterion_code || "Criteria"} • {gap.requirement_code || "General"}
                    </span>
                    <Link
                      href={criterionPath}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#185C4A] hover:underline"
                    >
                      <span>Resolve in Workspace</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

