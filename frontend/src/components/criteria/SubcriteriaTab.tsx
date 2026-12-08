import React from "react";
import { NBARequirement } from "@/types/criteria";
import { SubcriterionDetail } from "@/constants/criteria";
import { StatusBadge } from "@/components/common/StatusBadge";
import { RequirementSummary } from "@/types/digitalTwin";
import { Check, ShieldCheck } from "lucide-react";

interface SubcriteriaTabProps {
  criterionCode: string;
  backendRequirements?: NBARequirement[];
  confirmedSubcriteria?: SubcriterionDetail[];
  requirementSummaries?: RequirementSummary[];
}

export const SubcriteriaTab: React.FC<SubcriteriaTabProps> = ({
  backendRequirements = [],
  confirmedSubcriteria = [],
  requirementSummaries = [],
}) => {
  // Map summaries by requirement code for quick lookup
  const summaryMap = new Map<string, RequirementSummary>();
  requirementSummaries.forEach((s) => {
    summaryMap.set(s.requirement_code, s);
  });

  // Use backend requirements if available, otherwise confirmed list
  // Exclude legacy zero-weight non-mandatory requirements (e.g. REQ_3_COPO)
  const activeBackendReqs = backendRequirements.filter(
    (r) => !(r.weightage === 0 && !r.is_mandatory && r.code.toUpperCase().includes("COPO"))
  );
  const hasBackendReqs = activeBackendReqs.length > 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-[#26332F]">NBA Subcriteria & Requirements</h3>
          <p className="mt-0.5 text-xs text-[#78847F]">
            Configured deterministic audit checkpoints and compliance rules
          </p>
        </div>
        <div className="text-xs text-[#78847F]">
          Total Checkpoints:{" "}
          <strong className="text-[#26332F]">
            {hasBackendReqs ? activeBackendReqs.length : confirmedSubcriteria.length}
          </strong>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#E3E7DE] bg-white shadow-xs">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E3E7DE] bg-[#F7F8F4] text-[#78847F]">
            <tr>
              <th className="py-3 px-4 font-semibold">Code</th>
              <th className="py-3 px-4 font-semibold">Subcriterion Requirement</th>
              <th className="py-3 px-4 font-semibold text-center">Weightage</th>
              <th className="py-3 px-4 font-semibold">Evaluation Status</th>
              <th className="py-3 px-4 font-semibold">Evidence Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3E7DE]">
            {hasBackendReqs
              ? activeBackendReqs.map((req) => {
                  const summary = summaryMap.get(req.code);
                  return (
                    <tr key={req.id} className="hover:bg-[#F9FAF8] transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-[#185C4A]">
                        {req.code}
                      </td>
                      <td className="py-3 px-4 max-w-md">
                        <div className="font-semibold text-[#26332F]">{req.title}</div>
                        {req.description && (
                          <div className="text-[11px] text-[#78847F] mt-0.5">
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
                      <td className="py-3 px-4 font-bold text-[#26332F] text-center">
                        {req.weightage}
                      </td>
                      <td className="py-3 px-4">
                        {summary?.status ? (
                          <StatusBadge status={summary.status} size="sm" />
                        ) : (
                          <StatusBadge status="UNEVALUATED" size="sm" />
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {summary?.has_evidence ? (
                          <div className="flex items-center gap-1.5 text-xs text-[#185C4A] font-medium">
                            <Check className="h-3.5 w-3.5" />
                            <span>{summary.evidence_count} Proof(s) Linked</span>
                          </div>
                        ) : (
                          <span className="text-xs text-[#78847F]">No Evidence</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              : confirmedSubcriteria.map((item) => {
                  const summary = summaryMap.get(item.code);
                  return (
                    <tr key={item.code} className="hover:bg-[#F9FAF8] transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-[#185C4A]">
                        {item.code}
                      </td>
                      <td className="py-3 px-4 max-w-md">
                        <div className="font-semibold text-[#26332F]">{item.title}</div>
                        <div className="text-[11px] text-[#78847F] mt-0.5 leading-relaxed">
                          {item.description}
                        </div>
                        <div className="mt-1 flex items-center gap-2">
                          <span className="font-mono text-[10px] text-[#185C4A] bg-[#EAF3EF] px-1.5 py-0.5 rounded">
                            {item.status}
                          </span>
                          {item.mandatory && (
                            <span className="text-[10px] text-[#C65D55] font-semibold">
                              * Mandatory
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-bold text-[#26332F] text-center">
                        {item.weightage}
                      </td>
                      <td className="py-3 px-4">
                        {summary?.status ? (
                          <StatusBadge status={summary.status} size="sm" />
                        ) : (
                          <StatusBadge status="UNEVALUATED" size="sm" />
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {summary?.has_evidence ? (
                          <div className="flex items-center gap-1.5 text-xs text-[#185C4A] font-medium">
                            <Check className="h-3.5 w-3.5" />
                            <span>{summary.evidence_count} Document(s)</span>
                          </div>
                        ) : (
                          <span className="text-xs text-[#78847F]">No Evidence</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
          </tbody>
        </table>
      </div>

      <div className="flex items-center gap-2 p-3 bg-[#F7F8F4] border border-[#E3E7DE] rounded-lg text-xs text-[#78847F]">
        <ShieldCheck className="h-4 w-4 text-[#185C4A] shrink-0" />
        <span>
          Subcriteria weightages and mandatory flags adhere strictly to NBA Tier-I UG accreditation parameters.
        </span>
      </div>
    </div>
  );
};
