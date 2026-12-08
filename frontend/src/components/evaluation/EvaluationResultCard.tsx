"use client";

import React from "react";
import { RequirementEvaluationOut } from "@/types/evaluation";
import { StatusBadge } from "@/components/common/StatusBadge";
import { formatDateTime } from "@/lib/utils/formatting";
import {
  AlertTriangle,
  Clock,
} from "lucide-react";

interface EvaluationResultCardProps {
  evaluation: RequirementEvaluationOut;
  requirementTitle?: string;
  requirementCode?: string;
  onReevaluate?: () => void;
  canReevaluate?: boolean;
}

export const EvaluationResultCard: React.FC<EvaluationResultCardProps> = ({
  evaluation,
  requirementTitle,
  requirementCode,
  onReevaluate,
  canReevaluate = false,
}) => {
  const percentage =
    evaluation.max_score > 0
      ? Math.round((evaluation.score_attained / evaluation.max_score) * 100)
      : 0;

  return (
    <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E3E7DE]">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold text-[#185C4A]">
              {requirementCode || "Requirement Evaluation"}
            </span>
            <span className="text-xs text-[#78847F]">•</span>
            <span className="text-[11px] font-semibold text-[#438F83] bg-[#EAF3EF] px-2 py-0.5 rounded">
              Mode: {evaluation.mode || "DETERMINISTIC"}
            </span>
          </div>
          {requirementTitle && (
            <h4 className="mt-1 text-sm font-bold text-[#26332F]">
              {requirementTitle}
            </h4>
          )}
        </div>

        <div className="flex items-center gap-2">
          <StatusBadge status={evaluation.status} size="md" />
        </div>
      </div>

      {/* Score Attained and Progress Bar */}
      <div className="rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold text-[#78847F] uppercase tracking-wider">
            Attained Accreditation Score
          </span>
          <span className="text-base font-bold text-[#185C4A]">
            {evaluation.score_attained} / {evaluation.max_score} Marks
            <span className="ml-1.5 text-xs text-[#78847F]">({percentage}%)</span>
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-[#E3E7DE]">
          <div
            className="h-full bg-[#185C4A] transition-all duration-500 rounded-full"
            style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }}
          />
        </div>
      </div>

      {/* Deterministic Metrics Breakdown */}
      {evaluation.deterministic_metrics &&
        Object.keys(evaluation.deterministic_metrics).length > 0 && (
          <div>
            <span className="text-[11px] font-bold text-[#78847F] uppercase tracking-wider block mb-2">
              Audited Deterministic Metrics
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {Object.entries(evaluation.deterministic_metrics).map(([key, value]) => (
                <div
                  key={key}
                  className="rounded-lg border border-[#E3E7DE] bg-white p-2.5 text-xs"
                >
                  <div className="text-[10px] text-[#78847F] font-mono truncate" title={key}>
                    {key.replace(/_/g, " ")}
                  </div>
                  <div className="mt-1 font-bold text-[#26332F]">
                    {typeof value === "object" ? JSON.stringify(value) : String(value)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      {/* Limitations and Notes */}
      {evaluation.limitations && evaluation.limitations.length > 0 && (
        <div className="rounded-lg border border-[#F4E1BE] bg-[#FDF6E9] p-3 text-xs text-[#26332F]">
          <div className="flex items-center gap-1.5 font-bold text-[#9A6B1A] mb-1">
            <AlertTriangle className="h-4 w-4" />
            <span>Rule Limitations & Audit Conditions</span>
          </div>
          <ul className="list-disc list-inside space-y-0.5 text-[11px] text-[#78847F]">
            {evaluation.limitations.map((lim, idx) => (
              <li key={idx}>{lim}</li>
            ))}
          </ul>
        </div>
      )}

      {evaluation.notes && (
        <div className="text-xs text-[#78847F] bg-[#F7F8F4] p-3 rounded-lg border border-[#E3E7DE]">
          <strong className="text-[#26332F]">Evaluator Notes:</strong> {evaluation.notes}
        </div>
      )}

      {/* Footer Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-[#E3E7DE] text-[11px] text-[#78847F]">
        <div className="flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5" />
          <span>Evaluated on {formatDateTime(evaluation.evaluated_at)}</span>
        </div>

        {canReevaluate && onReevaluate && (
          <button
            type="button"
            onClick={onReevaluate}
            className="text-xs font-semibold text-[#185C4A] hover:underline"
          >
            Re-run Evaluation
          </button>
        )}
      </div>
    </div>
  );
};
