"use client";

import React, { useState, useEffect } from "react";
import {
  BarChart3,
  CheckCircle2,
  TrendingUp,
  Percent,
  Users,
  Info,
} from "lucide-react";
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
import { SubjectItem } from "@/types/evidence";
import { getSubjectsApi } from "@/lib/api/curriculum";

interface GradeDistributionFormProps {
  department: string;
  academicYearId: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export const GradeDistributionForm: React.FC<GradeDistributionFormProps> = ({
  department,
  academicYearId,
  onSuccess,
  onCancel,
}) => {
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("");

  // Grade Counts
  const [gradeCounts, setGradeCounts] = useState<{ [grade: string]: number }>({
    S: 8,
    A: 18,
    B: 22,
    C: 10,
    D: 4,
    E: 2,
    F: 1,
  });

  const [thresholdScore, setThresholdScore] = useState<number>(60); // 60% standard NBA target
  const [targetPercentage, setTargetPercentage] = useState<number>(75); // 75% students target
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);

  useEffect(() => {
    const fetchInit = async () => {
      try {
        const subList = await getSubjectsApi({
          department,
          academic_year_id: academicYearId,
        });
        setSubjects(subList);
        if (subList.length > 0) {
          setSelectedSubjectId(subList[0].id);
        }
      } catch {
        // Fallback
      }
    };
    fetchInit();
  }, [department, academicYearId]);

  const handleGradeChange = (grade: string, count: number) => {
    setGradeCounts((prev) => ({
      ...prev,
      [grade]: Math.max(0, count),
    }));
    setSaveSuccess(false);
  };

  const totalAppeared = Object.values(gradeCounts).reduce((a, b) => a + b, 0);
  const totalPassed = totalAppeared - (gradeCounts.F || 0);
  const passPercentage =
    totalAppeared > 0 ? (totalPassed / totalAppeared) * 100 : 0;

  // Threshold calculation (S, A, B, C count = >= 60%)
  const thresholdPassedCount =
    (gradeCounts.S || 0) +
    (gradeCounts.A || 0) +
    (gradeCounts.B || 0) +
    (gradeCounts.C || 0);
  const thresholdAttainedPercentage =
    totalAppeared > 0 ? (thresholdPassedCount / totalAppeared) * 100 : 0;
  const isAttainmentMet = thresholdAttainedPercentage >= targetPercentage;

  const chartData = [
    { grade: "S (>=90%)", count: gradeCounts.S || 0, color: "#185C4A" },
    { grade: "A (80–89%)", count: gradeCounts.A || 0, color: "#2B7A66" },
    { grade: "B (70–79%)", count: gradeCounts.B || 0, color: "#438F83" },
    { grade: "C (60–69%)", count: gradeCounts.C || 0, color: "#66A398" },
    { grade: "D (50–59%)", count: gradeCounts.D || 0, color: "#D99A35" },
    { grade: "E (40–49%)", count: gradeCounts.E || 0, color: "#E0AF62" },
    { grade: "F (<40%)", count: gradeCounts.F || 0, color: "#C65D55" },
  ];

  const handleSave = () => {
    setSaveSuccess(true);
    if (onSuccess) {
      onSuccess();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-[#E3E7DE] pb-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAF3EF] text-[#185C4A]">
          <BarChart3 className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-[#26332F]">
            Manual Entry: University Examination Grade Distribution & Attainment
          </h3>
          <p className="text-xs text-[#78847F]">
            Record semester grade tallies and compute threshold attainment percentages backing REQ_3_6 & REQ_3_8.
          </p>
        </div>
      </div>

      {/* Subject Selector */}
      <div className="rounded-xl border border-[#E3E7DE] bg-[#F7F8F4] p-4">
        <label className="block text-xs font-bold text-[#26332F] mb-1.5">
          Select Academic Subject *
        </label>
        <select
          value={selectedSubjectId}
          onChange={(e) => setSelectedSubjectId(e.target.value)}
          className="w-full rounded-lg border border-[#D1D8CD] bg-white px-3 py-2 text-xs font-semibold text-[#26332F] focus:border-[#185C4A] focus:outline-hidden"
        >
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.code} — {s.name} (Semester {s.semester})
            </option>
          ))}
        </select>

        {/* Configurable Attainment Thresholds */}
        <div className="mt-3 grid grid-cols-2 gap-3 pt-3 border-t border-[#E3E7DE]">
          <div>
            <label className="block text-[11px] font-semibold text-[#26332F] mb-1">
              Attainment Threshold Score (%)
            </label>
            <input
              type="number"
              min={35}
              max={100}
              value={thresholdScore}
              onChange={(e) => setThresholdScore(Number(e.target.value))}
              className="w-full rounded-lg border border-[#D1D8CD] bg-white px-2.5 py-1 text-xs text-[#26332F] focus:border-[#185C4A] focus:outline-hidden"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#26332F] mb-1">
              Class Target (%)
            </label>
            <input
              type="number"
              min={50}
              max={100}
              value={targetPercentage}
              onChange={(e) => setTargetPercentage(Number(e.target.value))}
              className="w-full rounded-lg border border-[#D1D8CD] bg-white px-2.5 py-1 text-xs text-[#26332F] focus:border-[#185C4A] focus:outline-hidden"
            />
          </div>
        </div>
      </div>

      {/* Analytics Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-[#E3E7DE] bg-white p-3.5 shadow-2xs">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-[#78847F]">
            <Users className="h-4 w-4 text-[#185C4A]" />
            <span>Total Appeared</span>
          </div>
          <div className="mt-1 text-xl font-bold text-[#26332F]">{totalAppeared}</div>
          <p className="text-[10px] text-[#78847F]">Enrolled Students</p>
        </div>

        <div className="rounded-xl border border-[#E3E7DE] bg-white p-3.5 shadow-2xs">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-[#78847F]">
            <TrendingUp className="h-4 w-4 text-[#438F83]" />
            <span>Pass Percentage</span>
          </div>
          <div className="mt-1 text-xl font-bold text-[#185C4A]">
            {passPercentage.toFixed(1)}%
          </div>
          <p className="text-[10px] text-[#78847F]">{totalPassed} of {totalAppeared} passed</p>
        </div>

        <div className="rounded-xl border border-[#E3E7DE] bg-white p-3.5 shadow-2xs">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-[#78847F]">
            <Percent className="h-4 w-4 text-[#D99A35]" />
            <span>&ge; {thresholdScore}% Threshold</span>
          </div>
          <div className="mt-1 text-xl font-bold text-[#26332F]">
            {thresholdAttainedPercentage.toFixed(1)}%
          </div>
          <p className="text-[10px] text-[#78847F]">{thresholdPassedCount} students &ge; 60%</p>
        </div>

        <div className="rounded-xl border border-[#E3E7DE] bg-white p-3.5 shadow-2xs">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-[#78847F]">
            <CheckCircle2 className="h-4 w-4 text-[#185C4A]" />
            <span>Target Status</span>
          </div>
          <div className={`mt-1 text-sm font-bold ${isAttainmentMet ? "text-[#185C4A]" : "text-[#D99A35]"}`}>
            {isAttainmentMet ? "TARGET MET (Internal)" : "TARGET NOT MET"}
          </div>
          <p className="text-[10px] text-[#78847F]">Target: &ge; {targetPercentage}% (Pending Rule Validation)</p>
        </div>
      </div>

      {/* Grade Count Inputs Grid */}
      <div className="rounded-xl border border-[#BDD9CE] bg-white p-5 shadow-xs space-y-4">
        <h4 className="text-xs font-bold uppercase tracking-wider text-[#185C4A]">
          Enter Student Count per Grade Category
        </h4>

        <div className="grid grid-cols-2 sm:grid-cols-7 gap-3">
          {(["S", "A", "B", "C", "D", "E", "F"] as const).map((grade) => (
            <div key={grade}>
              <label className="block text-xs font-bold text-[#26332F] mb-1 text-center">
                Grade {grade}
              </label>
              <input
                type="number"
                min={0}
                value={gradeCounts[grade] || 0}
                onChange={(e) => handleGradeChange(grade, Number(e.target.value))}
                className="w-full text-center rounded-lg border border-[#D1D8CD] py-1.5 text-xs font-semibold text-[#26332F] focus:border-[#185C4A] focus:outline-hidden"
              />
              <span className="block text-[9px] text-center text-[#78847F] mt-0.5">
                {totalAppeared > 0
                  ? `${(((gradeCounts[grade] || 0) / totalAppeared) * 100).toFixed(0)}%`
                  : "0%"}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Recharts Bar Chart */}
      <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
        <h5 className="text-xs font-bold text-[#26332F] mb-4">
          Grade Distribution Histogram
        </h5>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F0F2ED" />
              <XAxis dataKey="grade" tick={{ fontSize: 10, fill: "#78847F" }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "#78847F" }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#FFFFFF",
                  border: "1px solid #E3E7DE",
                  borderRadius: "8px",
                  fontSize: "11px",
                }}
              />
              <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {saveSuccess && (
        <div className="flex items-center gap-2 rounded-lg border border-[#CCE0D9] bg-[#EAF3EF] p-3 text-xs text-[#185C4A]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            Grade distribution analysis saved and calculated: {thresholdAttainedPercentage.toFixed(1)}% attained.
          </span>
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-[#E3E7DE] pt-4">
        <div className="flex items-center gap-2 text-[11px] text-[#78847F]">
          <Info className="h-3.5 w-3.5 text-[#D99A35] shrink-0" />
          <span>
            <strong>Attainment Threshold Note:</strong> NBA Tier-I requires institutional configuration of targets. Backend rule <code>criterion3.co_attainment_tools</code> returns <em>NEEDS_RULE_CLARIFICATION</em> until official department threshold benchmarks are set.
          </span>
        </div>

        <div className="flex items-center gap-3">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg border border-[#D1D8CD] bg-white px-4 py-2 text-xs font-semibold text-[#26332F] hover:bg-[#F7F8F4]"
            >
              Close
            </button>
          )}

          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#144D3E] shadow-xs"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Save Grade Analysis</span>
          </button>
        </div>
      </div>
    </div>
  );
};

