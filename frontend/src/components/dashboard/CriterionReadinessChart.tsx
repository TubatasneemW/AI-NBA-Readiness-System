"use client";

import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { CriterionReadinessAnalytics } from "@/types/digitalTwin";

interface CriterionReadinessChartProps {
  criteria: CriterionReadinessAnalytics[];
}

export const CriterionReadinessChart: React.FC<CriterionReadinessChartProps> = ({
  criteria,
}) => {
  // Fixed definitions for C3 through C6
  const criteriaDef = [
    { code: "CRITERION_3", label: "C3: Course Outcomes" },
    { code: "CRITERION_4", label: "C4: Students' Performance" },
    { code: "CRITERION_5", label: "C5: Faculty Information" },
    { code: "CRITERION_6", label: "C6: Facilities & Tech" },
  ];

  const data = criteriaDef.map((def) => {
    const item = criteria.find(
      (c) =>
        c.criterion_code.toUpperCase() === def.code ||
        c.criterion_code.toUpperCase().replace("_", "") === def.code.replace("_", "")
    );
    const hasEval =
      item &&
      (item.passed_requirements + item.warning_requirements + item.failed_requirements) > 0;
    const readiness = hasEval && typeof item.readiness_percentage === "number"
      ? item.readiness_percentage
      : 0;

    return {
      code: def.code,
      name: def.label,
      readiness: readiness,
      isEvaluated: hasEval,
      passed: item?.passed_requirements ?? 0,
      total: item?.total_requirements ?? (def.code === "CRITERION_3" ? 8 : 10),
    };
  });

  const hasAnyEvaluated = data.some((d) => d.isEvaluated);

  return (
    <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-[#26332F]">
            Criterion Readiness Comparison
          </h3>
          <p className="text-xs text-[#78847F]">
            Readiness percentage across Criteria 3 to 6
          </p>
        </div>
      </div>

      {!hasAnyEvaluated ? (
        <div className="flex flex-col items-center justify-center h-64 text-center rounded-lg border border-dashed border-[#E3E7DE] bg-[#F7F8F4] p-6">
          <p className="text-sm font-semibold text-[#26332F]">No Evaluations Executed</p>
          <p className="text-xs text-[#78847F] mt-1 max-w-sm">
            Readiness percentages will appear here once you run an evaluation.
          </p>
        </div>
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E3E7DE" />
              <XAxis
                type="number"
                domain={[0, 100]}
                tickFormatter={(val) => `${val}%`}
                tick={{ fontSize: 11, fill: "#78847F" }}
                stroke="#C2DFD7"
              />
              <YAxis
                type="category"
                dataKey="name"
                tick={{ fontSize: 11, fill: "#26332F", fontWeight: 600 }}
                width={150}
                stroke="#C2DFD7"
              />
              <Tooltip
                formatter={(value, _name, item) => {
                  const payload = item?.payload as { isEvaluated?: boolean; name?: string } | undefined;
                  return [
                    payload?.isEvaluated ? `${value ?? 0}% Readiness` : "Not Evaluated",
                    payload?.name ?? "",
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
              <Bar dataKey="readiness" radius={[0, 4, 4, 0]} barSize={20}>
                {data.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.isEvaluated ? "#185C4A" : "#E3E7DE"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

