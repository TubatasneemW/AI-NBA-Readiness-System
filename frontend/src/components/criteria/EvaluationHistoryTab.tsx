"use client";

import React, { useState } from "react";
import { RequirementEvaluation } from "@/types/criteria";
import { StatusBadge } from "@/components/common/StatusBadge";
import { formatDateTime } from "@/lib/utils/formatting";
import {
  History,
  Scale,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface EvaluationHistoryTabProps {
  evaluations?: RequirementEvaluation[];
}

export const EvaluationHistoryTab: React.FC<EvaluationHistoryTabProps> = ({
  evaluations = [],
}) => {
  const [selectedEvalId, setSelectedEvalId] = useState<string | null>(null);
  const [compareEvalId, setCompareEvalId] = useState<string | null>(null);

  const selectedEval = evaluations.find((e) => e.id === selectedEvalId) || null;
  const compareEval = evaluations.find((e) => e.id === compareEvalId) || null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[#26332F]">
            Deterministic Evaluation Audit Trail
          </h3>
          <p className="mt-0.5 text-xs text-[#78847F]">
            Immutable record of automated rule evaluations and accreditation scoring audits
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-[#78847F]">
          <History className="h-4 w-4 text-[#438F83]" />
          <span>{evaluations.length} Evaluation Run(s)</span>
        </div>
      </div>

      {evaluations.length === 0 ? (
        <div className="rounded-xl border border-[#E3E7DE] bg-white p-8 text-center shadow-xs">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#F7F8F4] text-[#78847F]">
            <History className="h-5 w-5" />
          </div>
          <h4 className="mt-3 text-sm font-bold text-[#26332F]">
            No Historical Evaluations Recorded
          </h4>
          <p className="mt-1 text-xs text-[#78847F] max-w-sm mx-auto">
            Evaluation rules have not yet been executed for this criterion in AY 2026–2027. Use the &quot;Deterministic Evaluation&quot; runner in the Academic Calculations tab to trigger an official evaluation.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Main Evaluations Table */}
          <div className="overflow-hidden rounded-xl border border-[#E3E7DE] bg-white shadow-xs">
            <div className="p-4 border-b border-[#E3E7DE] flex items-center justify-between">
              <span className="text-xs font-bold text-[#26332F] uppercase tracking-wider">
                Historical Run Records
              </span>
              <span className="text-[11px] text-[#78847F]">
                Click row to inspect or compare
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E3E7DE] bg-[#F7F8F4] text-[#78847F]">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Evaluation Mode</th>
                    <th className="py-3 px-4 font-semibold text-center">Score Attained</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold">Timestamp</th>
                    <th className="py-3 px-4 font-semibold">Limitations / Notes</th>
                    <th className="py-3 px-4 font-semibold text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E7DE]">
                  {evaluations.map((ev) => {
                    const isSelected = selectedEvalId === ev.id;
                    const isCompared = compareEvalId === ev.id;
                    return (
                      <tr
                        key={ev.id}
                        onClick={() => setSelectedEvalId(isSelected ? null : ev.id)}
                        className={cn(
                          "cursor-pointer transition-colors",
                          isSelected
                            ? "bg-[#EAF3EF]"
                            : isCompared
                            ? "bg-[#FDF6E9]"
                            : "hover:bg-[#F9FAF8]"
                        )}
                      >
                        <td className="py-3 px-4 font-mono font-medium text-[#26332F]">
                          {ev.mode || "DETERMINISTIC"}
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-[#185C4A]">
                          {ev.score_attained} / {ev.max_score}
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge status={ev.status} size="sm" />
                        </td>
                        <td className="py-3 px-4 text-[#78847F]">
                          {formatDateTime(ev.evaluated_at)}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#78847F] max-w-xs truncate">
                          {ev.notes || ev.limitations?.join(", ") || "Rule verified"}
                        </td>
                        <td className="py-3 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => {
                              if (!selectedEvalId) {
                                setSelectedEvalId(ev.id);
                              } else if (selectedEvalId !== ev.id) {
                                setCompareEvalId(compareEvalId === ev.id ? null : ev.id);
                              }
                            }}
                            className="rounded px-2 py-1 text-[11px] font-semibold text-[#185C4A] hover:bg-[#EAF3EF] transition-colors"
                          >
                            {selectedEvalId === ev.id
                              ? "Selected"
                              : compareEvalId === ev.id
                              ? "Comparing"
                              : "Compare"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Side-by-Side Comparison if two evaluations selected */}
          {selectedEval && compareEval && (
            <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#E3E7DE]">
                <div className="flex items-center gap-2">
                  <Scale className="h-5 w-5 text-[#185C4A]" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#26332F]">
                    Side-by-Side Evaluation Comparison
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setCompareEvalId(null)}
                  className="text-xs text-[#78847F] hover:text-[#26332F]"
                >
                  Close Comparison
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                {/* Run A */}
                <div className="rounded-lg border border-[#C2DFD7] bg-[#F7F8F4] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#185C4A]">Evaluation Run A</span>
                    <StatusBadge status={selectedEval.status} size="sm" />
                  </div>
                  <div className="text-[11px] text-[#78847F]">
                    {formatDateTime(selectedEval.evaluated_at)}
                  </div>
                  <div className="text-lg font-bold text-[#185C4A]">
                    {selectedEval.score_attained} / {selectedEval.max_score} Marks
                  </div>
                  <div className="space-y-1 pt-2 border-t border-[#E3E7DE]">
                    <span className="text-[10px] font-bold text-[#78847F] uppercase">
                      Audited Metrics
                    </span>
                    <pre className="text-[10px] bg-white p-2 rounded border border-[#E3E7DE] font-mono overflow-x-auto">
                      {JSON.stringify(selectedEval.deterministic_metrics || {}, null, 2)}
                    </pre>
                  </div>
                </div>

                {/* Run B */}
                <div className="rounded-lg border border-[#F4E1BE] bg-[#FDF6E9] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#9A6B1A]">Evaluation Run B</span>
                    <StatusBadge status={compareEval.status} size="sm" />
                  </div>
                  <div className="text-[11px] text-[#78847F]">
                    {formatDateTime(compareEval.evaluated_at)}
                  </div>
                  <div className="text-lg font-bold text-[#9A6B1A]">
                    {compareEval.score_attained} / {compareEval.max_score} Marks
                  </div>
                  <div className="space-y-1 pt-2 border-t border-[#F4E1BE]">
                    <span className="text-[10px] font-bold text-[#78847F] uppercase">
                      Audited Metrics
                    </span>
                    <pre className="text-[10px] bg-white p-2 rounded border border-[#F4E1BE] font-mono overflow-x-auto">
                      {JSON.stringify(compareEval.deterministic_metrics || {}, null, 2)}
                    </pre>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Single Selected Evaluation Inspection */}
          {selectedEval && !compareEval && (
            <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-[#E3E7DE] pb-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#26332F]">
                  Selected Run Detail: {formatDateTime(selectedEval.evaluated_at)}
                </h4>
                <StatusBadge status={selectedEval.status} size="sm" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="rounded border border-[#E3E7DE] p-2.5">
                  <span className="text-[10px] text-[#78847F] block uppercase font-bold">
                    Score Attained
                  </span>
                  <span className="text-base font-bold text-[#185C4A]">
                    {selectedEval.score_attained} / {selectedEval.max_score} Marks
                  </span>
                </div>
                <div className="rounded border border-[#E3E7DE] p-2.5">
                  <span className="text-[10px] text-[#78847F] block uppercase font-bold">
                    Evaluation Mode
                  </span>
                  <span className="text-xs font-bold text-[#26332F]">
                    {selectedEval.mode}
                  </span>
                </div>
                <div className="rounded border border-[#E3E7DE] p-2.5">
                  <span className="text-[10px] text-[#78847F] block uppercase font-bold">
                    Accreditation Cycle
                  </span>
                  <span className="text-xs font-bold text-[#26332F]">
                    AY 2026–2027
                  </span>
                </div>
              </div>

              {selectedEval.deterministic_metrics && (
                <div>
                  <span className="text-[10px] font-bold text-[#78847F] uppercase block mb-1">
                    Rule Computation Metrics
                  </span>
                  <pre className="text-[11px] bg-[#F7F8F4] p-3 rounded-lg border border-[#E3E7DE] font-mono overflow-x-auto text-[#26332F]">
                    {JSON.stringify(selectedEval.deterministic_metrics, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
