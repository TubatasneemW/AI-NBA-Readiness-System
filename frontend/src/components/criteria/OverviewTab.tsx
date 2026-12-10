"use client";

import React, { useState } from "react";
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
import { NBACriterion, NBARequirement, DocumentItem } from "@/types/criteria";
import { CriterionReadinessAnalytics, RequirementSummary } from "@/types/digitalTwin";
import { SubcriterionDetail } from "@/constants/criteria";
import { NBADisclaimer } from "@/components/common/NBADisclaimer";
import {
  Award,
  Layers,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Clock,
  UploadCloud,
  FileText,
  Play,
  Sparkles,
  Eye,
  Check,
} from "lucide-react";
import { SubcriterionUploadModal } from "./SubcriterionUploadModal";
import { SubcriterionDetailModal } from "./SubcriterionDetailModal";
import { FacultyReviewModal } from "@/components/evidence/FacultyReviewModal";
import { C3ReadinessModal } from "./C3ReadinessModal";

interface OverviewTabProps {
  criterionMeta: {
    code: string;
    shortCode?: string;
    title: string;
    name: string;
    maxMarks: number;
    description: string;
    status: string;
  };
  backendCriterion?: NBACriterion;
  backendRequirements?: NBARequirement[];
  analytics?: CriterionReadinessAnalytics;
  documents?: DocumentItem[];
  subcriteria?: SubcriterionDetail[];
  academicYearId?: string;
  department?: string;
  onRefresh?: () => void;
  onSelectSubcriterion?: (code: string) => void;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({
  criterionMeta,
  backendCriterion,
  backendRequirements = [],
  analytics,
  documents = [],
  subcriteria = [],
  academicYearId = "",
  department = "AIML",
  onRefresh,
  onSelectSubcriterion,
}) => {
  // Modal states
  const [isReadinessModalOpen, setIsReadinessModalOpen] = useState(false);
  const [uploadSubcriterion, setUploadSubcriterion] = useState<{
    code: string;
    title: string;
  } | null>(null);
  const [detailSubcriterion, setDetailSubcriterion] = useState<{
    code: string;
    num: string;
    name: string;
    max: number;
    obtained: number;
    isEvaluated: boolean;
    status: string;
    readinessPct: number | null;
    requirement?: NBARequirement;
    summary?: RequirementSummary;
  } | null>(null);
  const [reviewDocument, setReviewDocument] = useState<DocumentItem | null>(null);

  const readiness = analytics?.readiness_percentage;
  const maxMarks = criterionMeta.maxMarks || 120.0;
  const totalSubcriteria = subcriteria.length > 0 ? subcriteria.length : 8;

  // Evaluated marks calculation
  const reqSummaries = analytics?.requirements || [];
  const evaluatedCount = reqSummaries.filter(
    (r) => r.status && r.status !== "UNEVALUATED" && r.status !== "NOT_EVALUATED"
  ).length;

  const evaluatedMarks = reqSummaries
    .filter((r) => typeof r.score_attained === "number")
    .reduce((sum, r) => sum + (r.score_attained || 0), 0);

  const hasEvaluations = evaluatedCount > 0;

  // Verified documents count (faculty confirmed or HOD verified)
  const verifiedDocsCount = documents.filter(
    (d) =>
      d.faculty_confirmation_status === "CONFIRMED" ||
      d.hod_verification_status === "VERIFIED" ||
      d.validation_status === "VALIDATED"
  ).length;

  // Last evaluation timestamp
  const lastEvalTime = analytics?.last_evaluation_timestamp
    ? new Date(analytics.last_evaluation_timestamp).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  // Data for subcriteria cards and horizontal marks comparison chart
  const baseSubcriteria = subcriteria.length > 0
    ? subcriteria
    : [
        { code: "REQ_3_1", title: "Continuous Assessment (3.1)", weightage: 10, description: "", status: "Confirmed in System" as const, mandatory: true },
        { code: "REQ_3_2", title: "Semester End Examination (3.2)", weightage: 10, description: "", status: "Confirmed in System" as const, mandatory: true },
        { code: "REQ_3_3", title: "Laboratory Work & Workshop (3.3)", weightage: 10, description: "", status: "Confirmed in System" as const, mandatory: true },
        { code: "REQ_3_4", title: "Industrial Training / Internship (3.4)", weightage: 10, description: "", status: "Confirmed in System" as const, mandatory: true },
        { code: "REQ_3_5", title: "Projects Evaluation (3.5)", weightage: 20, description: "", status: "Confirmed in System" as const, mandatory: true },
        { code: "REQ_3_6", title: "Sustainable Development Goals (3.6)", weightage: 10, description: "", status: "Confirmed in System" as const, mandatory: true },
        { code: "REQ_3_7", title: "Course Outcome Attainment (3.7)", weightage: 25, description: "", status: "Confirmed in System" as const, mandatory: true },
        { code: "REQ_3_8", title: "PO/PSO Attainment (3.8)", weightage: 25, description: "", status: "Confirmed in System" as const, mandatory: true },
      ];

  const subcriteriaData = baseSubcriteria.map((item) => {
    const num = item.code.replace(/^REQ_/, "").replace(/_/g, ".");
    const summary = reqSummaries.find((r) => r.requirement_code === item.code);
    const hasScore = summary && typeof summary.score_attained === "number";
    const status = summary?.status || "UNEVALUATED";
    const obtained = hasScore ? summary.score_attained! : 0;
    const isEvaluated = status !== "UNEVALUATED" && status !== "NOT_EVALUATED";

    // Count evidence documents linked to this subcriterion
    const docCount = documents.filter(
      (d) =>
        d.linked_requirement_codes?.includes(item.code) ||
        (summary && d.linked_requirement_ids?.includes(summary.requirement_id))
    ).length;

    return {
      code: item.code,
      num,
      name: item.title,
      max: item.weightage,
      obtained,
      isEvaluated,
      status: isEvaluated ? status : "NOT EVALUATED",
      readinessPct: isEvaluated && item.weightage > 0 ? (obtained / item.weightage) * 100 : null,
      evidenceCount: docCount,
      summary,
    };
  });

  const maxChartWeight = Math.max(25, ...subcriteriaData.map((s) => s.max));

  return (
    <div className="space-y-6">
      {/* Header Information Bar */}
      <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#438F83]">
              <span>NBA Criterion</span>
            </div>
            <h2 className="mt-0.5 text-lg font-bold text-[#26332F]">
              {criterionMeta.title}
            </h2>
            <p className="mt-1 text-xs text-[#78847F] max-w-2xl">
              {criterionMeta.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] px-3.5 py-2 text-right">
              <div className="text-[10px] uppercase font-bold text-[#78847F]">Maximum Marks</div>
              <div className="text-sm font-bold text-[#26332F]">{maxMarks.toFixed(1)} Marks</div>
            </div>
            <div className="rounded-lg border border-[#C2DFD7] bg-[#EAF3EF] px-3.5 py-2 text-right">
              <div className="text-[10px] uppercase font-bold text-[#185C4A]">Readiness</div>
              <div className="text-sm font-bold text-[#185C4A]">
                {readiness !== null && readiness !== undefined ? `${readiness.toFixed(1)}%` : "Not Evaluated"}
              </div>
            </div>

            {/* CHECK C3 READINESS ACTION BUTTON */}
            <button
              type="button"
              onClick={() => setIsReadinessModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#185C4A] px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-[#124739] transition-colors cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Check Readiness</span>
            </button>
          </div>
        </div>
      </div>

      {/* Four KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Readiness Percentage */}
        <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-[#78847F]">
            <span className="text-xs font-semibold uppercase tracking-wider">Readiness</span>
            <ShieldCheck className="h-5 w-5 text-[#185C4A]" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-[#26332F]">
              {readiness !== null && readiness !== undefined ? `${readiness.toFixed(1)}%` : "Not Evaluated"}
            </span>
            <p className="mt-1 text-xs text-[#78847F]">
              {criterionMeta.shortCode || "Criterion"} readiness score
            </p>
          </div>
        </div>

        {/* KPI 2: Evaluated Marks */}
        <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-[#78847F]">
            <span className="text-xs font-semibold uppercase tracking-wider">Evaluated Marks</span>
            <Award className="h-5 w-5 text-[#185C4A]" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-[#26332F]">
              {hasEvaluations ? (
                <>
                  <span className="text-[#185C4A]">{evaluatedMarks.toFixed(1)}</span>
                  <span className="text-sm font-normal text-[#78847F]"> / {maxMarks.toFixed(1)}</span>
                </>
              ) : (
                <span className="text-lg text-[#78847F]">Not Evaluated</span>
              )}
            </span>
            <p className="mt-1 text-xs text-[#78847F]">
              Out of {maxMarks.toFixed(0)} total marks
            </p>
          </div>
        </div>

        {/* KPI 3: Requirements Evaluated */}
        <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-[#78847F]">
            <span className="text-xs font-semibold uppercase tracking-wider">Requirements Evaluated</span>
            <Layers className="h-5 w-5 text-[#185C4A]" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-[#26332F]">
              {evaluatedCount} of {totalSubcriteria}
            </span>
            <p className="mt-1 text-xs text-[#78847F]">
              Requirements evaluated in {criterionMeta.shortCode || "this criterion"}
            </p>
          </div>
        </div>

        {/* KPI 4: Verified / Confirmed Evidence Documents */}
        <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-[#78847F]">
            <span className="text-xs font-semibold uppercase tracking-wider">Confirmed Evidence</span>
            <CheckCircle2 className="h-5 w-5 text-[#185C4A]" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-[#185C4A]">
              {verifiedDocsCount}
            </span>
            <span className="text-xs font-normal text-[#78847F] ml-1.5">
              of {documents.length} documents
            </span>
            <p className="mt-1 text-xs text-[#78847F]">
              Approved by Faculty & HOD
            </p>
          </div>
        </div>
      </div>

      {/* Marks Comparison Chart */}
      <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-[#26332F]">
              {criterionMeta.shortCode || "Criterion"} Marks Earned vs Maximum
            </h3>
            <p className="text-xs text-[#78847F]">
              Marks earned based on NBA evaluation rules
            </p>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={subcriteriaData}
              layout="vertical"
              margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E3E7DE" />
              <XAxis
                type="number"
                domain={[0, maxChartWeight]}
                tick={{ fontSize: 11, fill: "#78847F" }}
                stroke="#C2DFD7"
              />
              <YAxis
                type="category"
                dataKey="name"
                tick={{ fontSize: 11, fill: "#26332F", fontWeight: 600 }}
                width={170}
                stroke="#C2DFD7"
              />
              <Tooltip
                formatter={(value, name) => [
                  `${value ?? 0} Marks`,
                  name === "obtained" ? "Marks Obtained" : "Maximum Marks",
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
                height={36}
                iconType="circle"
                wrapperStyle={{ fontSize: "11px", color: "#26332F" }}
              />
              <Bar dataKey="obtained" name="Marks Obtained" fill="#185C4A" barSize={12} radius={[0, 3, 3, 0]} />
              <Bar dataKey="max" name="Maximum Marks" fill="#E3E7DE" barSize={12} radius={[0, 3, 3, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 8 Individual Subcriterion Checkpoint Cards */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#26332F]">
              {criterionMeta.title} Requirements
            </h3>
            <p className="text-xs text-[#78847F]">
              Upload documents or view evaluation details for each requirement
            </p>
          </div>
          <span className="text-xs font-semibold text-[#185C4A] bg-[#EAF3EF] px-2.5 py-1 rounded-md border border-[#C2DFD7]">
            {totalSubcriteria} Requirements
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {subcriteriaData.map((sub) => {
            const isPass = sub.status === "PASS";
            const isWarning = sub.status === "WARNING";
            const isFail = sub.status === "FAIL";

            return (
              <div
                key={sub.code}
                className="flex flex-col justify-between rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs hover:shadow-md transition-shadow"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex h-6 w-10 items-center justify-center rounded-md bg-[#185C4A] text-xs font-bold text-white shadow-2xs">
                      {sub.num}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${
                        isPass
                          ? "bg-[#EAF3EF] text-[#185C4A] border-[#C2DFD7]"
                          : isWarning
                          ? "bg-[#FDF6E9] text-[#9A6B1A] border-[#F4E1BE]"
                          : isFail
                          ? "bg-[#FBEAE9] text-[#C65D55] border-[#F2C7C4]"
                          : "bg-[#F7F8F4] text-[#78847F] border-[#E3E7DE]"
                      }`}
                    >
                      {sub.status}
                    </span>
                  </div>

                  <h4 className="mt-2.5 text-xs font-bold text-[#26332F] line-clamp-1">
                    {sub.name}
                  </h4>

                  <div className="mt-2 rounded-lg bg-[#F7F8F4] p-2.5 border border-[#E3E7DE] text-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-[#78847F]">Evaluated Marks</span>
                      <span className="font-bold text-[#26332F]">
                        {sub.isEvaluated ? (
                          <>
                            <span className="text-[#185C4A]">{sub.obtained.toFixed(1)}</span>
                            <span className="text-[#78847F] font-normal"> / {sub.max}</span>
                          </>
                        ) : (
                          <span className="font-normal text-[#78847F]">Not Evaluated</span>
                        )}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#78847F]">Readiness</span>
                      <span className="font-semibold text-[#185C4A]">
                        {sub.readinessPct !== null ? `${sub.readinessPct.toFixed(0)}%` : "—"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] pt-1 border-t border-[#E8ECE4]">
                      <span className="text-[#78847F]">Evidence Docs</span>
                      <span className="font-semibold text-[#26332F]">
                        {sub.evidenceCount} linked
                      </span>
                    </div>
                  </div>
                </div>

                {/* TWO CLEAR ACTIONS ON EVERY CARD */}
                <div className="mt-3 pt-2.5 border-t border-[#F1F3ED] flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setUploadSubcriterion({
                        code: sub.code,
                        title: sub.name,
                      })
                    }
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-md border border-[#C2DFD7] bg-[#EAF3EF] py-1.5 text-xs font-semibold text-[#185C4A] hover:bg-[#D4E8E1] transition-colors cursor-pointer"
                    title={`Upload evidence for ${sub.num}`}
                  >
                    <UploadCloud className="h-3.5 w-3.5" />
                    <span>Upload</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const matchedReq = backendRequirements.find(
                        (r) => r.code === sub.code
                      );
                      setDetailSubcriterion({
                        ...sub,
                        requirement: matchedReq,
                      });
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-md border border-[#E3E7DE] bg-white py-1.5 text-xs font-semibold text-[#26332F] hover:bg-[#F7F8F4] transition-colors cursor-pointer"
                    title={`View details for ${sub.num}`}
                  >
                    <Eye className="h-3.5 w-3.5 text-[#78847F]" />
                    <span>Details</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Persistent Disclaimer */}
      <NBADisclaimer />

      {/* 1. Subcriterion Direct Upload Modal */}
      {uploadSubcriterion && (
        <SubcriterionUploadModal
          isOpen={Boolean(uploadSubcriterion)}
          onClose={() => setUploadSubcriterion(null)}
          subcriterionCode={uploadSubcriterion.code}
          subcriterionTitle={uploadSubcriterion.title}
          academicYearId={academicYearId}
          department={department}
          onSuccess={onRefresh}
        />
      )}

      {/* 2. Subcriterion Detail & Evaluation Modal */}
      {detailSubcriterion && (
        <SubcriterionDetailModal
          isOpen={Boolean(detailSubcriterion)}
          onClose={() => setDetailSubcriterion(null)}
          subcriterion={detailSubcriterion}
          requirement={detailSubcriterion.requirement}
          summary={detailSubcriterion.summary}
          documents={documents}
          academicYearId={academicYearId}
          department={department}
          onUploadClick={() => {
            setUploadSubcriterion({
              code: detailSubcriterion.code,
              title: detailSubcriterion.name,
            });
          }}
          onReviewDocClick={(doc) => {
            setReviewDocument(doc);
          }}
          onSuccess={onRefresh}
        />
      )}

      {/* 3. Faculty Review and Approval Modal */}
      {reviewDocument && (
        <FacultyReviewModal
          isOpen={Boolean(reviewDocument)}
          onClose={() => setReviewDocument(null)}
          document={reviewDocument}
          onSuccess={onRefresh}
        />
      )}

      {/* 4. C3 Readiness Summary Modal */}
      {isReadinessModalOpen && (
        <C3ReadinessModal
          isOpen={isReadinessModalOpen}
          onClose={() => setIsReadinessModalOpen(false)}
          analytics={analytics}
          academicYearId={academicYearId}
          department={department}
        />
      )}
    </div>
  );
};
