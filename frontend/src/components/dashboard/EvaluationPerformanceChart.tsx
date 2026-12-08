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
  Legend,
} from "recharts";
import { CriterionReadinessAnalytics } from "@/types/digitalTwin";

interface EvaluationPerformanceChartProps {
  criteria: CriterionReadinessAnalytics[];
}

export const EvaluationPerformanceChart: React.FC<EvaluationPerformanceChartProps> = ({
  criteria,
}) => {
  const criteriaDef = [
    { code: "CRITERION_3", label: "C3: Course Outcomes" },
    { code: "CRITERION_4", label: "C4: Students' Performance" },
    { code: "CRITERION_5", label: "C5: Faculty Info" },
    { code: "CRITERION_6", label: "C6: Facilities & Tech" },
  ];

  const data = criteriaDef.map((def) => {
    const item = criteria.find(
      (c) =>
        c.criterion_code.toUpperCase() === def.code ||
        c.criterion_code.toUpperCase().replace("_", "") === def.code.replace("_", "")
    );

    return {
      name: def.label,
      Passed: item?.passed_requirements ?? 0,
      Warning: item?.warning_requirements ?? 0,
      Failed: item?.failed_requirements ?? 0,
    };
  });

  const totalEvaluated = data.reduce(
    (sum, d) => sum + d.Passed + d.Warning + d.Failed,
    0
  );

  return (
    <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-[#26332F]">
            Evaluation Performance by Criterion
          </h3>
          <p className="text-xs text-[#78847F]">
            Subcriteria outcome status (Passed, Warning, Failed) for evaluated requirements
          </p>
        </div>
      </div>

      {totalEvaluated === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 text-center rounded-lg border border-dashed border-[#E3E7DE] bg-[#F7F8F4] p-6">
          <p className="text-sm font-semibold text-[#26332F]">No Evaluated Requirements</p>
          <p className="text-xs text-[#78847F] mt-1 max-w-sm">
            Subcriteria evaluation breakdowns will appear here once evaluation runs are executed.
          </p>
        </div>
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 10, right: 30, left: 0, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E3E7DE" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: "#26332F" }}
                stroke="#C2DFD7"
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "#78847F" }}
                stroke="#C2DFD7"
              />
              <Tooltip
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
              <Bar dataKey="Passed" stackId="a" fill="#185C4A" radius={[0, 0, 0, 0]} />
              <Bar dataKey="Warning" stackId="a" fill="#D99A35" radius={[0, 0, 0, 0]} />
              <Bar dataKey="Failed" stackId="a" fill="#C65D55" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

