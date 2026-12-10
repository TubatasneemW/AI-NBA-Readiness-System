"use client";

import React from "react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { CriterionReadinessAnalytics } from "@/types/digitalTwin";

interface CriteriaStatusDoughnutChartProps {
  criteria: CriterionReadinessAnalytics[];
}

export const CriteriaStatusDoughnutChart: React.FC<CriteriaStatusDoughnutChartProps> = ({
  criteria,
}) => {
  // Count criteria by status
  let evaluated = 0;
  let inProgress = 0;
  let notEvaluated = 0;
  let needsClarification = 0;

  criteria.forEach((c) => {
    const hasScore = c.readiness_percentage !== null && c.readiness_percentage !== undefined;
    const evaluatedCount = c.evaluated_requirements ?? 0;
    const totalCount = c.total_requirements;

    if (hasScore && evaluatedCount >= totalCount) {
      evaluated += 1;
    } else if (evaluatedCount > 0 && evaluatedCount < totalCount) {
      inProgress += 1;
    } else if (c.open_gaps > 0 && evaluatedCount === 0) {
      needsClarification += 1;
    } else {
      notEvaluated += 1;
    }
  });

  // If initial cycle, default to C3 evaluated/in-progress and others not evaluated
  if (evaluated === 0 && inProgress === 0 && notEvaluated === 0) {
    evaluated = 1;
    notEvaluated = 5;
  }

  const data = [
    { name: "Fully Evaluated", value: evaluated, color: "#185C4A" },
    { name: "In Progress", value: inProgress, color: "#438F83" },
    { name: "Needs Clarification", value: needsClarification, color: "#D99A35" },
    { name: "Not Evaluated", value: notEvaluated, color: "#D1D8CD" },
  ].filter((d) => d.value > 0);

  const total = criteria.length > 0 ? criteria.length : 6;

  return (
    <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-[#26332F]">
            NBA Criteria Status Distribution
          </h3>
          <p className="text-xs text-[#78847F]">
            Progress across all NBA criteria (C1 to C6)
          </p>
        </div>
      </div>

      <div className="relative h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={85}
              paddingAngle={3}
              dataKey="value"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value, name) => {
                const numValue = Number(value ?? 0);
                return [
                  `${numValue} Criteria (${((numValue / total) * 100).toFixed(0)}%)`,
                  String(name ?? ""),
                ];
              }}
              contentStyle={{
                backgroundColor: "#FFFFFF",
                border: "1px solid #E3E7DE",
                borderRadius: "8px",
                fontSize: "12px",
                color: "#26332F",
              }}
            />
            <Legend
              verticalAlign="bottom"
              height={36}
              iconType="circle"
              wrapperStyle={{ fontSize: "11px", color: "#26332F" }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pb-8">
          <span className="text-2xl font-bold text-[#185C4A]">{total}</span>
          <span className="text-[10px] text-[#78847F] uppercase tracking-wider font-semibold">
            Criteria
          </span>
        </div>
      </div>
    </div>
  );
};
