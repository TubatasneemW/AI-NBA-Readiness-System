"use client";

import React, { useState } from "react";
import { NBARequirement, DocumentItem } from "@/types/criteria";
import {
  RequirementEvaluationOut,
  RequirementPreflightCheck,
  EvaluationTriggerRequest,
} from "@/types/evaluation";
import { triggerRequirementEvaluationApi } from "@/lib/api/evaluation";
import { EvaluationResultCard } from "./EvaluationResultCard";
import { StatusBadge } from "@/components/common/StatusBadge";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code,
  Lock,
  Play,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface RequirementEvaluationRunnerProps {
  requirement: NBARequirement;
  linkedDocuments: DocumentItem[];
  preflight: RequirementPreflightCheck;
  latestEvaluation?: RequirementEvaluationOut | null;
  isHOD: boolean;
  department: string;
  academicYearId: string;
  onEvaluationComplete?: (evalOut: RequirementEvaluationOut) => void;
}

export const RequirementEvaluationRunner: React.FC<RequirementEvaluationRunnerProps> = ({
  requirement,
  preflight,
  latestEvaluation,
  isHOD,
  department,
  academicYearId,
  onEvaluationComplete,
}) => {
  const [currentEval, setCurrentEval] = useState<RequirementEvaluationOut | null>(
    latestEvaluation || null
  );
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notes, setNotes] = useState<string>("");
  const [showContext, setShowContext] = useState<boolean>(false);

  const handleExecuteEvaluation = async () => {
    setIsEvaluating(true);
    setErrorMessage(null);

    const payload: EvaluationTriggerRequest = {
      academic_year_id: academicYearId,
      department,
      context: preflight.constructedContext,
      notes: notes.trim() || undefined,
    };

    try {
      const result = await triggerRequirementEvaluationApi(requirement.id, payload);
      setCurrentEval(result);
      if (onEvaluationComplete) {
        onEvaluationComplete(result);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to execute deterministic evaluation";
      setErrorMessage(msg);
    } finally {
      setIsEvaluating(false);
    }
  };

  return (
    <div className="rounded-xl border border-[#E3E7DE] bg-white shadow-xs overflow-hidden space-y-4 p-5">
      {/* Requirement Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-[#E3E7DE]">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold text-[#185C4A]">
              {requirement.code}
            </span>
            <span className="text-xs text-[#78847F]">•</span>
            <span className="text-xs font-bold text-[#26332F]">
              Weightage: {requirement.weightage} Marks
            </span>
            {requirement.is_mandatory && (
              <span className="rounded bg-[#FBEAE9] px-1.5 py-0.5 text-[10px] font-bold text-[#C65D55]">
                Mandatory
              </span>
            )}
          </div>
          <h4 className="mt-1 text-sm font-bold text-[#26332F]">
            {requirement.title}
          </h4>
          {requirement.description && (
            <p className="mt-0.5 text-xs text-[#78847F]">
              {requirement.description}
            </p>
          )}
          <div className="mt-1.5 flex items-center gap-2">
            <span className="font-mono text-[10px] text-[#438F83] bg-[#EAF3EF] px-2 py-0.5 rounded">
              Rule: {requirement.evaluation_rule_key}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {currentEval ? (
            <StatusBadge status={currentEval.status} size="sm" />
          ) : (
            <StatusBadge status={preflight.status} size="sm" />
          )}
        </div>
      </div>

      {/* Pre-Flight Checklist */}
      <div className="rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] p-3.5 space-y-2 text-xs">
        <div className="flex items-center justify-between">
          <span className="font-bold text-[#26332F] uppercase text-[10px] tracking-wider">
            Evaluation Pre-flight Checklist
          </span>
          <span className="text-[11px] text-[#78847F]">
            {preflight.ready ? "All Prerequisites Met" : "Prerequisites Incomplete"}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          {preflight.inputs.map((inp) => (
            <div
              key={inp.key}
              className="flex items-center justify-between rounded bg-white px-2.5 py-1.5 border border-[#E3E7DE]"
            >
              <div className="flex items-center gap-1.5 truncate mr-2">
                {inp.present ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#185C4A] shrink-0" />
                ) : (
                  <XCircle className="h-3.5 w-3.5 text-[#C65D55] shrink-0" />
                )}
                <span className="text-[11px] text-[#26332F] truncate">{inp.label}</span>
              </div>
              <span className="font-mono text-[10px] font-bold text-[#78847F] shrink-0">
                {inp.value !== undefined ? String(inp.value) : inp.present ? "Present" : "Missing"}
              </span>
            </div>
          ))}
        </div>

        {/* Missing items warning */}
        {preflight.missingInputs.length > 0 && (
          <div className="rounded bg-[#FDF6E9] p-2 text-[11px] text-[#9A6B1A] border border-[#F4E1BE]">
            <strong>Missing Inputs:</strong> {preflight.missingInputs.join("; ")}
          </div>
        )}

        {/* Rule clarification warning */}
        {preflight.requiresClarification && (
          <div className="rounded bg-[#E7F3F1] p-2 text-[11px] text-[#31776C] border border-[#B9DCD6]">
            <strong>Rule Guardrail:</strong> {preflight.clarificationReason}
          </div>
        )}
      </div>

      {/* Inspect Raw Context Toggle */}
      <div>
        <button
          type="button"
          onClick={() => setShowContext(!showContext)}
          className="flex items-center gap-1.5 text-xs font-semibold text-[#438F83] hover:text-[#185C4A]"
        >
          <Code className="h-3.5 w-3.5" />
          <span>{showContext ? "Hide Context Payload" : "Inspect Backend Evaluation Context"}</span>
          {showContext ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>

        {showContext && (
          <div className="mt-2 rounded-lg border border-[#E3E7DE] bg-[#26332F] p-3 text-xs text-[#EAF3EF] font-mono overflow-x-auto">
            <pre>{JSON.stringify(preflight.constructedContext, null, 2)}</pre>
          </div>
        )}
      </div>

      {/* Execution Actions */}
      <div className="pt-2 border-t border-[#E3E7DE]">
        {errorMessage && (
          <div className="mb-3 rounded-lg bg-[#FBEAE9] p-2.5 text-xs text-[#C65D55] border border-[#F2C7C4]">
            <strong>Error:</strong> {errorMessage}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Notes input */}
          <input
            type="text"
            placeholder="Optional audit notes or institutional remarks..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="flex-1 rounded-lg border border-[#D1D8CD] px-3 py-1.5 text-xs text-[#26332F] focus:border-[#185C4A] focus:outline-none"
          />

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={handleExecuteEvaluation}
              disabled={isEvaluating}
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors",
                isEvaluating
                  ? "bg-[#78847F] cursor-not-allowed"
                  : "bg-[#185C4A] hover:bg-[#13493B]"
              )}
            >
              {isEvaluating ? (
                <>
                  <RotateCcw className="h-3.5 w-3.5 animate-spin" />
                  <span>Executing Deterministic Rule...</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-white" />
                  <span>
                    {currentEval ? "Re-evaluate Requirement" : "Trigger Evaluation"}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Active Evaluation Result Display */}
      {currentEval && (
        <div className="mt-4 pt-4 border-t border-[#E3E7DE]">
          <h5 className="text-xs font-bold uppercase tracking-wider text-[#78847F] mb-3">
            Latest Evaluation Result
          </h5>
          <EvaluationResultCard
            evaluation={currentEval}
            requirementTitle={requirement.title}
            requirementCode={requirement.code}
            canReevaluate={isHOD}
            onReevaluate={handleExecuteEvaluation}
          />
        </div>
      )}
    </div>
  );
};
