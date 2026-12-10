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
import { DocumentItem } from "@/types/criteria";

interface EvidenceVerificationChartProps {
  documents: DocumentItem[];
}

export const EvidenceVerificationChart: React.FC<EvidenceVerificationChartProps> = ({
  documents,
}) => {
  const verifiedCount = documents.filter(
    (d) =>
      d.hod_verification_status === "VERIFIED" ||
      d.validation_status === "VALIDATED"
  ).length;

  const rejectedCount = documents.filter(
    (d) =>
      d.hod_verification_status === "REJECTED" ||
      d.validation_status === "REJECTED"
  ).length;

  const pendingCount = documents.filter(
    (d) =>
      (d.hod_verification_status === "PENDING_VERIFICATION" ||
        d.validation_status === "PENDING_REVIEW") &&
      d.hod_verification_status !== "VERIFIED" &&
      d.hod_verification_status !== "REJECTED" &&
      d.validation_status !== "VALIDATED" &&
      d.validation_status !== "REJECTED"
  ).length;

  const total = documents.length;

  const data = [
    { name: "Verified by HOD", value: verifiedCount, color: "#185C4A" },
    { name: "Pending Verification", value: pendingCount, color: "#D99A35" },
    { name: "Rejected / Remarks", value: rejectedCount, color: "#C65D55" },
  ];

  const hasData = total > 0;

  return (
    <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-[#26332F]">
            Evidence Verification Overview
          </h3>
          <p className="text-xs text-[#78847F]">
            HOD verification audit trail for uploaded departmental evidence
          </p>
        </div>
      </div>

      {!hasData ? (
        <div className="flex flex-col items-center justify-center h-64 text-center rounded-lg border border-dashed border-[#E3E7DE] bg-[#F7F8F4] p-6">
          <p className="text-sm font-semibold text-[#26332F]">No Documents Uploaded</p>
          <p className="text-xs text-[#78847F] mt-1 max-w-sm">
            Upload course syllabi, marksheets, and mappings to view verification breakdown.
          </p>
        </div>
      ) : (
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
                    `${numValue} document(s) (${((numValue / total) * 100).toFixed(1)}%)`,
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
          {/* Centered Total */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-8">
            <span className="text-2xl font-bold text-[#26332F]">{total}</span>
            <span className="text-[10px] uppercase font-semibold text-[#78847F]">Total</span>
          </div>
        </div>
      )}
    </div>
  );
};

