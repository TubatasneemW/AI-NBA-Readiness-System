"use client";

import React from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { EvaluationSnapshotRecord } from "@/types/digitalTwin";

interface ReadinessProgressChartProps {
  history: EvaluationSnapshotRecord[];
}

export const ReadinessProgressChart: React.FC<ReadinessProgressChartProps> = ({
  history,
}) => {
  const chartData = history.map((h, idx) => ({
    runLabel: `Run ${h.run_number || idx + 1}`,
    readiness: h.overall_readiness,
    marks: h.evaluated_marks,
    totalMarks: h.total_marks,
    criteriaEvaluated: h.criteria_evaluated,
    timestamp: new Date(h.created_at).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
  }));

  const hasData = chartData.length > 0;

  return (
    <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-[#26332F]">
            Readiness Progress Over Evaluation Runs
          </h3>
          <p className="text-xs text-[#78847F]">
            Immutable chronological trend across mock evaluations and inspection runs
          </p>
        </div>
      </div>

      {!hasData ? (
        <div className="flex flex-col items-center justify-center h-64 text-center rounded-lg border border-dashed border-[#E3E7DE] bg-[#F7F8F4] p-6">
          <p className="text-sm font-semibold text-[#26332F]">No Historical Evaluation Runs</p>
          <p className="text-xs text-[#78847F] mt-1 max-w-sm">
            Readiness snapshots are captured each time deterministic evaluation rules are executed.
          </p>
        </div>
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E3E7DE" />
              <XAxis
                dataKey="runLabel"
                tick={{ fontSize: 11, fill: "#78847F" }}
                stroke="#C2DFD7"
              />
              <YAxis
                domain={[0, 100]}
                tickFormatter={(val) => `${val}%`}
                tick={{ fontSize: 11, fill: "#78847F" }}
                stroke="#C2DFD7"
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="rounded-lg border border-[#E3E7DE] bg-white p-3 shadow-md text-xs">
                        <p className="font-bold text-[#26332F]">{data.runLabel}</p>
                        <p className="text-[#78847F] text-[11px] mt-0.5">{data.timestamp}</p>
                        <div className="mt-2 space-y-1">
                          <p className="text-[#185C4A] font-semibold">
                            Readiness: {data.readiness}%
                          </p>
                          <p className="text-[#26332F]">
                            Evaluated Marks: {data.marks} / {data.totalMarks}
                          </p>
                          <p className="text-[#78847F]">
                            Criteria Evaluated: {data.criteriaEvaluated}
                          </p>
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Line
                type="monotone"
                dataKey="readiness"
                stroke="#185C4A"
                strokeWidth={2.5}
                dot={{ fill: "#185C4A", strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6, fill: "#438F83" }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

