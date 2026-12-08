"use client";

import React, { useMemo } from "react";
import {
  StudentAssessmentMarkItem,
  AssessmentSchemeItem,
  CourseOutcomeItem,
} from "@/types/evidence";
import { AttainmentSettings } from "@/types/evaluation";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  BarChart3,
  CheckCircle,
  FileSpreadsheet,
  GraduationCap,
  Users,
} from "lucide-react";

interface DirectAttainmentSectionProps {
  studentMarks: StudentAssessmentMarkItem[];
  assessmentSchemes: AssessmentSchemeItem[];
  courseOutcomes?: CourseOutcomeItem[];
  attainmentSettings: AttainmentSettings;
  onNavigateToManualEntry?: () => void;
}

export const DirectAttainmentSection: React.FC<DirectAttainmentSectionProps> = ({
  studentMarks,
  assessmentSchemes,
  attainmentSettings,
  onNavigateToManualEntry,
}) => {
  // Aggregate stats from actual marks
  const stats = useMemo(() => {
    if (studentMarks.length === 0) {
      return {
        totalRecords: 0,
        uniqueStudents: 0,
        avgPercentage: 0,
        passingCount: 0,
        benchmarkCount: 0,
      };
    }

    const studentIds = new Set(studentMarks.map((m) => m.student_id));
    let totalPctSum = 0;
    let passing = 0;
    let meetingBenchmark = 0;

    studentMarks.forEach((m) => {
      const scheme = assessmentSchemes.find((s) => s.id === m.assessment_scheme_id);
      const maxMarks = scheme?.max_marks || 100;
      const pct = (m.marks_obtained / maxMarks) * 100;
      totalPctSum += pct;
      if (pct >= 40) passing++;
      if (pct >= attainmentSettings.benchmarkPercentage) meetingBenchmark++;
    });

    return {
      totalRecords: studentMarks.length,
      uniqueStudents: studentIds.size,
      avgPercentage: Math.round((totalPctSum / studentMarks.length) * 10) / 10,
      passingCount: passing,
      benchmarkCount: meetingBenchmark,
    };
  }, [studentMarks, assessmentSchemes, attainmentSettings.benchmarkPercentage]);

  // Distribution chart data
  const distributionData = useMemo(() => {
    if (studentMarks.length === 0) return [];

    const bins = [
      { range: "< 40% (Fail)", count: 0, color: "#C65D55" },
      { range: "40–59% (Pass)", count: 0, color: "#D99A35" },
      { range: "60–69% (Benchmark)", count: 0, color: "#438F83" },
      { range: "70–79% (Good)", count: 0, color: "#185C4A" },
      { range: ">= 80% (Excellent)", count: 0, color: "#0F3D31" },
    ];

    studentMarks.forEach((m) => {
      const scheme = assessmentSchemes.find((s) => s.id === m.assessment_scheme_id);
      const maxMarks = scheme?.max_marks || 100;
      const pct = (m.marks_obtained / maxMarks) * 100;

      if (pct < 40) bins[0].count++;
      else if (pct < 60) bins[1].count++;
      else if (pct < 70) bins[2].count++;
      else if (pct < 80) bins[3].count++;
      else bins[4].count++;
    });

    return bins;
  }, [studentMarks, assessmentSchemes]);

  if (studentMarks.length === 0) {
    return (
      <div className="rounded-xl border border-[#E3E7DE] bg-white p-8 text-center shadow-xs">
        <FileSpreadsheet className="mx-auto h-10 w-10 text-[#78847F]" />
        <h4 className="mt-3 text-sm font-bold text-[#26332F]">
          No Student Assessment Marks Recorded
        </h4>
        <p className="mt-1 text-xs text-[#78847F] max-w-md mx-auto">
          Direct attainment calculations require continuous internal marks (CIE-I, CIE-II) or semester exam marks (SEE) entered for enrolled students.
        </p>
        {onNavigateToManualEntry && (
          <button
            type="button"
            onClick={onNavigateToManualEntry}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#13493B]"
          >
            Enter Student Marks
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-[#78847F]">
            <span className="text-xs font-bold uppercase tracking-wider">Students Evaluated</span>
            <Users className="h-4 w-4 text-[#438F83]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#26332F]">{stats.uniqueStudents}</div>
          <div className="mt-1 text-[11px] text-[#78847F]">
            Total Entries: {stats.totalRecords}
          </div>
        </div>

        <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-[#78847F]">
            <span className="text-xs font-bold uppercase tracking-wider">Average Score</span>
            <GraduationCap className="h-4 w-4 text-[#185C4A]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#185C4A]">
            {stats.avgPercentage}%
          </div>
          <div className="mt-1 text-[11px] text-[#78847F]">
            Across all assessments
          </div>
        </div>

        <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-[#78847F]">
            <span className="text-xs font-bold uppercase tracking-wider">Passing (&ge;40%)</span>
            <CheckCircle className="h-4 w-4 text-[#185C4A]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#26332F]">
            {stats.totalRecords > 0
              ? Math.round((stats.passingCount / stats.totalRecords) * 100)
              : 0}
            %
          </div>
          <div className="mt-1 text-[11px] text-[#78847F]">
            {stats.passingCount} of {stats.totalRecords} records
          </div>
        </div>

        <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-[#78847F]">
            <span className="text-xs font-bold uppercase tracking-wider">Target Benchmark</span>
            <BarChart3 className="h-4 w-4 text-[#D99A35]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#D99A35]">
            {stats.totalRecords > 0
              ? Math.round((stats.benchmarkCount / stats.totalRecords) * 100)
              : 0}
            %
          </div>
          <div className="mt-1 text-[11px] text-[#78847F]">
            &ge;{attainmentSettings.benchmarkPercentage}% threshold
          </div>
        </div>
      </div>

      {/* Marks Distribution Chart */}
      <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
        <h4 className="text-xs font-bold uppercase tracking-wider text-[#26332F] mb-1">
          Student Performance Distribution
        </h4>
        <p className="text-[11px] text-[#78847F] mb-4">
          Distribution of student marks compared against institutional attainment benchmarks
        </p>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={distributionData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F3ED" />
              <XAxis dataKey="range" tick={{ fontSize: 11, fill: "#78847F" }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#78847F" }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#FFFFFF",
                  border: "1px solid #E3E7DE",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="count" fill="#185C4A" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
