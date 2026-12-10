"use client";

import { NBARequirement } from "@/types/criteria";
import { RequirementEvaluationOut } from "@/types/evaluation";
import { AlertTriangle, Loader2, Play } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface CriterionEvaluationRunnerProps {
  title: string;
  description: string;
  requirements: NBARequirement[];
  evaluatingReq: string | null;
  evalResult: Record<string, RequirementEvaluationOut>;
  errorMessage: string | null;
  onEvaluate: (reqId: string, ruleKey: string) => void;
}

export function CriterionEvaluationRunner({
  title,
  description,
  requirements,
  evaluatingReq,
  evalResult,
  errorMessage,
  onEvaluate,
}: CriterionEvaluationRunnerProps) {
  return (
    <div className="space-y-4">
      <div className="p-4 bg-white rounded-xl border border-[#E3E7DE] shadow-2xs">
        <h3 className="text-sm font-bold text-[#26332F] mb-1">{title}</h3>
        <p className="text-xs text-[#78847F] mb-4">{description}</p>

        {errorMessage && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="space-y-2.5">
          {requirements
            .filter((r) => r.is_active)
            .map((req) => {
              const result = evalResult[req.id];
              const isEvaluating = evaluatingReq === req.id;
              return (
                <div
                  key={req.id}
                  className="p-3.5 rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] flex flex-col md:flex-row items-start md:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#185C4A]/10 text-[#185C4A]">
                        {req.code}
                      </span>
                      <span className="text-xs font-bold text-[#26332F]">{req.title}</span>
                      <span className="text-xs text-[#78847F]">({req.weightage} Marks)</span>
                    </div>
                    {result && (
                      <div className="mt-2 text-xs font-semibold flex items-center gap-2">
                        <span
                          className={cn(
                            "px-2 py-0.5 rounded text-[10px] font-bold",
                            result.status === "PASS"
                              ? "bg-emerald-100 text-emerald-800"
                              : result.status === "WARNING"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-red-100 text-red-800"
                          )}
                        >
                          {result.status}
                        </span>
                        <span>Score: {result.score_attained} / {result.max_score}</span>
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => onEvaluate(req.id, req.evaluation_rule_key)}
                    disabled={isEvaluating}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#185C4A] text-white text-xs font-bold hover:bg-[#124739] disabled:opacity-50 transition-colors cursor-pointer shrink-0"
                  >
                    {isEvaluating ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Evaluating...</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" />
                        <span>Run Evaluation</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
