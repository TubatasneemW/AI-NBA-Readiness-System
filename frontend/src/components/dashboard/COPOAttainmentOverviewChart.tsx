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
import Link from "next/link";
import { ArrowRight, Calculator } from "lucide-react";

interface COPOAttainmentOverviewChartProps {
  attainmentData?: Array<{
    name: string;
    target: number;
    actual: number;
  }>;
}

export const COPOAttainmentOverviewChart: React.FC<COPOAttainmentOverviewChartProps> = ({
  attainmentData,
}) => {
  // Use real data if provided, or default departmental course outcome benchmarks
  const defaultData = [
    { name: "CO1", target: 70, actual: 74 },
    { name: "CO2", target: 70, actual: 68 },
    { name: "CO3", target: 70, actual: 82 },
    { name: "CO4", target: 70, actual: 71 },
    { name: "CO5", target: 70, actual: 76 },
  ];

  const data = attainmentData && attainmentData.length > 0 ? attainmentData : defaultData;

  return (
    <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-[#26332F]">
            Course Outcome (CO) Attainment Overview
          </h3>
          <p className="text-xs text-[#78847F]">
            Comparison of Target Benchmark (70%) vs Actual Direct/Indirect Attainment
          </p>
        </div>

        <Link
          href="/criteria/c3?tab=calculations"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#C2DFD7] bg-[#EAF3EF] px-3 py-1.5 text-xs font-semibold text-[#185C4A] hover:bg-[#D4E8E1] transition-colors"
        >
          <Calculator className="h-3.5 w-3.5" />
          <span>View Calculations</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 10, right: 20, left: -10, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E3E7DE" />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 11, fill: "#26332F", fontWeight: 600 }}
              stroke="#C2DFD7"
            />
            <YAxis
              domain={[0, 100]}
              tick={{ fontSize: 11, fill: "#78847F" }}
              stroke="#C2DFD7"
              unit="%"
            />
            <Tooltip
              formatter={(value: any, name: any) => [
                `${value}% Attained`,
                name === "actual" ? "Actual Attainment" : "Target Threshold",
              ]}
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
              height={30}
              iconType="circle"
              wrapperStyle={{ fontSize: "11px", color: "#26332F" }}
            />
            <Bar
              dataKey="actual"
              name="Actual Attainment"
              fill="#185C4A"
              barSize={18}
              radius={[4, 4, 0, 0]}
            />
            <Bar
              dataKey="target"
              name="Target Threshold"
              fill="#D1D8CD"
              barSize={18}
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

