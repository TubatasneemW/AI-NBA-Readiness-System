"use client";

import React, { useState } from "react";
import {
  CourseOutcomeItem,
  ProgramOutcomeItem,
  ProgramSpecificOutcomeItem,
  COPOMappingItem,
  COPSOMappingItem,
} from "@/types/evidence";
import { AttainmentSettings, COPOMappingDetail } from "@/types/evaluation";
import { StatusBadge } from "@/components/common/StatusBadge";
import {
  AlertTriangle,
  CheckCircle2,
  Layers,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface COPOAttainmentMatrixProps {
  courseOutcomes: CourseOutcomeItem[];
  programOutcomes: ProgramOutcomeItem[];
  programSpecificOutcomes: ProgramSpecificOutcomeItem[];
  coPoMappings: Map<string, COPOMappingItem[]>;
  coPsoMappings: Map<string, COPSOMappingItem[]>;
  copoDetails: COPOMappingDetail[];
  attainmentSettings: AttainmentSettings;
  onNavigateToManualEntry?: () => void;
}

export const COPOAttainmentMatrix: React.FC<COPOAttainmentMatrixProps> = ({
  courseOutcomes,
  programOutcomes,
  programSpecificOutcomes,
  copoDetails,
  attainmentSettings,
  onNavigateToManualEntry,
}) => {
  const [selectedCell, setSelectedCell] = useState<COPOMappingDetail | null>(null);

  // Helper to find mapping for cell
  const getMappingFor = (coId: string, targetId: string) => {
    return copoDetails.find(
      (d) => d.coId === coId && d.targetId === targetId
    );
  };

  // Compute average correlation level per PO/PSO
  const getAverageCorrelation = (targetId: string) => {
    const mappings = copoDetails.filter(
      (d) => d.targetId === targetId && d.correlationLevel > 0
    );
    if (mappings.length === 0) return "-";
    const sum = mappings.reduce((acc, m) => acc + m.correlationLevel, 0);
    return (sum / mappings.length).toFixed(1);
  };

  return (
    <div className="space-y-6">
      {/* Header and Explanation */}
      <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-[#EAF3EF] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#185C4A]">
                Criterion 3: Outcomes Mapping
              </span>
              <span className="text-xs text-[#78847F]">•</span>
              <span className="text-xs font-semibold text-[#185C4A]">
                12 POs + 2 PSOs
              </span>
            </div>
            <h3 className="mt-1 text-base font-bold text-[#26332F]">
              CO-PO-PSO Articulation Matrix & Attainment
            </h3>
            <p className="text-xs text-[#78847F]">
              Correlation levels: <strong>3 = Substantial (High)</strong>, <strong>2 = Moderate (Medium)</strong>, <strong>1 = Slight (Low)</strong>, or <strong>- = No Correlation</strong>.
            </p>
          </div>

          {onNavigateToManualEntry && (
            <button
              type="button"
              onClick={onNavigateToManualEntry}
              className="flex items-center gap-1.5 rounded-lg border border-[#185C4A] bg-white px-3 py-1.5 text-xs font-semibold text-[#185C4A] hover:bg-[#EAF3EF] transition-colors"
            >
              <Layers className="h-4 w-4" />
              <span>Edit CO-PO Mappings</span>
            </button>
          )}
        </div>
      </div>

      {/* Attainment Calculation Guardrail Notice */}
      {!attainmentSettings.isConfigured ? (
        <div className="rounded-xl border border-[#F4E1BE] bg-[#FDF6E9] p-4 text-xs">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 text-[#9A6B1A] mt-0.5" />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-[#9A6B1A]">
                  PO / PSO Attainment Calculation Methodology Required
                </span>
                <StatusBadge status="NEEDS_RULE_CLARIFICATION" size="sm" />
              </div>
              <p className="mt-1 text-[#26332F] leading-relaxed">
                Backend evaluation rule <code className="font-mono text-[#185C4A]">criterion3.po_pso_attainment</code> (REQ_3_8, 25 Marks) requires approved institutional calculation methodology and target benchmarks.
              </p>
              <p className="mt-1 text-[11px] text-[#78847F]">
                The mapping matrix below reflects verified academic correlations. Numerical PO attainment scores will be computed once departmental target thresholds are ratified.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-[#C2DFD7] bg-[#EAF3EF] p-4 text-xs">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[#185C4A] mt-0.5" />
            <div>
              <span className="font-bold text-[#185C4A]">
                PO / PSO Attainment Formula Active
              </span>
              <p className="mt-0.5 text-[#26332F]">
                Attainment per PO is derived via weighted average of mapped Course Outcome attainment scores scaled by correlation intensity (1, 2, or 3).
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Articulation Matrix Table */}
      <div className="overflow-hidden rounded-xl border border-[#E3E7DE] bg-white shadow-xs">
        <div className="p-4 border-b border-[#E3E7DE] flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#26332F]">
            Correlation Matrix Table (Click cell to view mapping rationale)
          </h4>
          <span className="text-[11px] text-[#78847F]">
            Click any cell to inspect justification
          </span>
        </div>

        {courseOutcomes.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#78847F]">
            No Course Outcomes defined for this subject.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-center text-xs border-collapse">
              <thead className="bg-[#F7F8F4] text-[#78847F] border-b border-[#E3E7DE]">
                <tr>
                  <th className="py-3 px-3 text-left font-bold text-[#26332F] border-r border-[#E3E7DE] sticky left-0 bg-[#F7F8F4] z-10">
                    Course Outcomes
                  </th>
                  {programOutcomes.map((po) => (
                    <th key={po.id} className="py-2.5 px-2 font-bold min-w-[44px]" title={po.description}>
                      {po.code}
                    </th>
                  ))}
                  {programSpecificOutcomes.map((pso) => (
                    <th
                      key={pso.id}
                      className="py-2.5 px-2 font-bold bg-[#EAF3EF] text-[#185C4A] min-w-[50px]"
                      title={pso.description}
                    >
                      {pso.code}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E7DE]">
                {courseOutcomes.map((co) => (
                  <tr key={co.id} className="hover:bg-[#F9FAF8] transition-colors">
                    <td className="py-3 px-3 text-left font-mono font-bold text-[#185C4A] border-r border-[#E3E7DE] sticky left-0 bg-white">
                      <div className="flex items-center justify-between">
                        <span>{co.code}</span>
                      </div>
                    </td>

                    {/* PO Cells */}
                    {programOutcomes.map((po) => {
                      const item = getMappingFor(co.id, po.id);
                      const level = item?.correlationLevel || 0;
                      return (
                        <td key={po.id} className="py-2 px-1">
                          <button
                            type="button"
                            onClick={() => item && setSelectedCell(item)}
                            className={cn(
                              "h-7 w-7 rounded-md font-bold transition-transform hover:scale-110",
                              level === 3
                                ? "bg-[#185C4A] text-white shadow-xs"
                                : level === 2
                                ? "bg-[#438F83] text-white"
                                : level === 1
                                ? "bg-[#FDF6E9] text-[#9A6B1A] border border-[#F4E1BE]"
                                : "text-[#B5BFB9] hover:bg-[#F1F3ED]"
                            )}
                            title={`${co.code} -> ${po.code}: ${level > 0 ? `Level ${level}` : "None"}`}
                          >
                            {level > 0 ? level : "-"}
                          </button>
                        </td>
                      );
                    })}

                    {/* PSO Cells */}
                    {programSpecificOutcomes.map((pso) => {
                      const item = getMappingFor(co.id, pso.id);
                      const level = item?.correlationLevel || 0;
                      return (
                        <td key={pso.id} className="py-2 px-1 bg-[#FBFDFB]">
                          <button
                            type="button"
                            onClick={() => item && setSelectedCell(item)}
                            className={cn(
                              "h-7 w-7 rounded-md font-bold transition-transform hover:scale-110",
                              level === 3
                                ? "bg-[#185C4A] text-white shadow-xs"
                                : level === 2
                                ? "bg-[#438F83] text-white"
                                : level === 1
                                ? "bg-[#FDF6E9] text-[#9A6B1A] border border-[#F4E1BE]"
                                : "text-[#B5BFB9] hover:bg-[#F1F3ED]"
                            )}
                            title={`${co.code} -> ${pso.code}: ${level > 0 ? `Level ${level}` : "None"}`}
                          >
                            {level > 0 ? level : "-"}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}

                {/* Average Correlation Row */}
                <tr className="bg-[#F7F8F4] font-bold text-[#26332F] border-t-2 border-[#E3E7DE]">
                  <td className="py-3 px-3 text-left border-r border-[#E3E7DE] sticky left-0 bg-[#F7F8F4]">
                    Average Correlation
                  </td>
                  {programOutcomes.map((po) => (
                    <td key={po.id} className="py-2 px-1 text-[11px] text-[#185C4A]">
                      {getAverageCorrelation(po.id)}
                    </td>
                  ))}
                  {programSpecificOutcomes.map((pso) => (
                    <td key={pso.id} className="py-2 px-1 text-[11px] text-[#185C4A] bg-[#EAF3EF]">
                      {getAverageCorrelation(pso.id)}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Mapping Detail Inspection Drawer / Modal */}
      {selectedCell && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl border border-[#E3E7DE] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E3E7DE] pb-3">
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-[#185C4A] text-sm">
                  {selectedCell.coCode} &rarr; {selectedCell.targetCode}
                </span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10px] font-bold",
                    selectedCell.correlationLevel === 3
                      ? "bg-[#185C4A] text-white"
                      : selectedCell.correlationLevel === 2
                      ? "bg-[#438F83] text-white"
                      : selectedCell.correlationLevel === 1
                      ? "bg-[#FDF6E9] text-[#9A6B1A] border border-[#F4E1BE]"
                      : "bg-[#F1F3ED] text-[#78847F]"
                  )}
                >
                  {selectedCell.correlationLevel === 3
                    ? "Level 3: Substantial"
                    : selectedCell.correlationLevel === 2
                    ? "Level 2: Moderate"
                    : selectedCell.correlationLevel === 1
                    ? "Level 1: Slight"
                    : "No Correlation"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCell(null)}
                className="text-xs text-[#78847F] hover:text-[#26332F]"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div>
                <span className="font-bold text-[#78847F] uppercase text-[10px]">
                  Course Outcome
                </span>
                <p className="mt-0.5 font-medium text-[#26332F]">
                  {selectedCell.coCode}:{" "}
                  {courseOutcomes.find((c) => c.id === selectedCell.coId)?.description || ""}
                </p>
              </div>

              <div>
                <span className="font-bold text-[#78847F] uppercase text-[10px]">
                  Program Outcome / PSO
                </span>
                <p className="mt-0.5 font-medium text-[#26332F]">
                  {selectedCell.targetCode}: {selectedCell.targetTitle || ""}
                </p>
                {selectedCell.targetDescription && (
                  <p className="mt-1 text-[11px] text-[#78847F] bg-[#F7F8F4] p-2 rounded border border-[#E3E7DE]">
                    {selectedCell.targetDescription}
                  </p>
                )}
              </div>

              <div>
                <span className="font-bold text-[#78847F] uppercase text-[10px]">
                  Mapping Rationale / Justification
                </span>
                <p className="mt-0.5 text-xs text-[#26332F] italic">
                  {selectedCell.mappingRationale ||
                    "No formal justification comment recorded for this correlation cell."}
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end border-t border-[#E3E7DE] pt-3">
              <button
                type="button"
                onClick={() => setSelectedCell(null)}
                className="rounded-lg bg-[#185C4A] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#13493B]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
