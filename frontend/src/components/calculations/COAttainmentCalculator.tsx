"use client";

import React, { useState } from "react";
import {
  COAttainmentRow,
  AttainmentSettings,
} from "@/types/evaluation";
import {
  SubjectItem,
  CourseOutcomeItem,
  AssessmentSchemeItem,
  StudentAssessmentMarkItem,
  FeedbackSurveyItem,
} from "@/types/evidence";
import { StatusBadge } from "@/components/common/StatusBadge";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  Info,
  Settings2,
  Sliders,
} from "lucide-react";

interface COAttainmentCalculatorProps {
  subject: SubjectItem | null;
  subjects: SubjectItem[];
  onSelectSubject: (subjectId: string) => void;
  courseOutcomes: CourseOutcomeItem[];
  assessmentSchemes: AssessmentSchemeItem[];
  studentMarks: StudentAssessmentMarkItem[];
  feedbackSurveys: FeedbackSurveyItem[];
  coAttainmentRows: COAttainmentRow[];
  averageAttainmentScore: number;
  attainmentSettings: AttainmentSettings;
  onUpdateSettings: (settings: AttainmentSettings) => void;
  isHOD: boolean;
  onNavigateToManualEntry?: () => void;
}

export const COAttainmentCalculator: React.FC<COAttainmentCalculatorProps> = ({
  subject,
  subjects,
  onSelectSubject,
  courseOutcomes,
  assessmentSchemes,
  studentMarks,
  coAttainmentRows,
  averageAttainmentScore,
  attainmentSettings,
  onUpdateSettings,
  isHOD,
  onNavigateToManualEntry,
}) => {
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [expandedCoId, setExpandedCoId] = useState<string | null>(null);

  // Local state for configuration adjustments
  const [benchmarkPct, setBenchmarkPct] = useState(attainmentSettings.benchmarkPercentage);
  const [targetStudentPct, setTargetStudentPct] = useState(attainmentSettings.targetStudentAttainmentPct);
  const [directWeight, setDirectWeight] = useState(attainmentSettings.directWeightagePct);
  const [indirectWeight, setIndirectWeight] = useState(attainmentSettings.indirectWeightagePct);

  const handleSaveSettings = () => {
    onUpdateSettings({
      isConfigured: true,
      benchmarkPercentage: benchmarkPct,
      targetStudentAttainmentPct: targetStudentPct,
      directWeightagePct: directWeight,
      indirectWeightagePct: indirectWeight,
    });
    setShowConfigModal(false);
  };

  const handleResetToUnconfigured = () => {
    onUpdateSettings({
      ...attainmentSettings,
      isConfigured: false,
    });
    setShowConfigModal(false);
  };

  const toggleExpand = (coId: string) => {
    setExpandedCoId(expandedCoId === coId ? null : coId);
  };

  return (
    <div className="space-y-6">
      {/* Scope and Subject Header */}
      <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-[#EAF3EF] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#185C4A]">
                Testing Scope: Single AIML Subject
              </span>
              <span className="text-xs text-[#78847F]">•</span>
              <span className="text-xs font-medium text-[#78847F]">
                AY 2026–2027 Cycle
              </span>
            </div>
            <h3 className="mt-1 text-base font-bold text-[#26332F]">
              Course Outcome (CO) Attainment Calculator
            </h3>
            <p className="text-xs text-[#78847F]">
              Direct calculation based on continuous internal evaluations (CIE), semester exams (SEE), and exit surveys.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex flex-col">
              <label htmlFor="subject-select" className="text-[10px] font-bold uppercase text-[#78847F]">
                Active AIML Subject
              </label>
              <select
                id="subject-select"
                value={subject?.id || ""}
                onChange={(e) => onSelectSubject(e.target.value)}
                className="mt-0.5 rounded-lg border border-[#D1D8CD] bg-white px-3 py-1.5 text-xs font-semibold text-[#26332F] focus:border-[#185C4A] focus:outline-none"
              >
                {subjects.length === 0 ? (
                  <option value="">No Subjects Found</option>
                ) : (
                  subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} - {s.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowConfigModal(true)}
              className="mt-4 flex items-center gap-1.5 rounded-lg border border-[#D1D8CD] bg-[#F7F8F4] px-3 py-2 text-xs font-semibold text-[#185C4A] hover:bg-[#EAF3EF] transition-colors"
            >
              <Settings2 className="h-4 w-4 text-[#438F83]" />
              <span>{attainmentSettings.isConfigured ? "Attainment Rules" : "Configure Rules"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Attainment Rule Status Banner */}
      {!attainmentSettings.isConfigured ? (
        <div className="rounded-xl border border-[#F4E1BE] bg-[#FDF6E9] p-5">
          <div className="flex items-start gap-3.5">
            <AlertTriangle className="h-5 w-5 shrink-0 text-[#9A6B1A] mt-0.5" />
            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#9A6B1A]">
                  NEEDS RULE CLARIFICATION — NBA Requirement REQ_3_7 / REQ_3_8
                </h4>
                <StatusBadge status="NEEDS_RULE_CLARIFICATION" size="sm" />
              </div>
              <p className="text-xs text-[#26332F] leading-relaxed">
                NBA Tier-I accreditation guidelines require every institution to officially define, approve, and document its specific direct and indirect Course Outcome attainment methodology (including benchmark target percentages, attainment levels 1–3, and direct/indirect weight distribution).
              </p>
              <div className="mt-2 text-[11px] text-[#78847F] bg-white/70 rounded-md p-2.5 border border-[#F4E1BE]">
                <strong className="text-[#26332F]">Deterministic Rule Guardrail:</strong> Backend rule <code className="font-mono text-[#185C4A]">criterion3.co_attainment_tools</code> returns status <code className="font-mono text-[#9A6B1A]">NEEDS_RULE_CLARIFICATION</code> whenever unconfigured. Attainment marks cannot be fabricated or awarded arbitrarily without documented departmental approval.
              </div>
              {isHOD ? (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setShowConfigModal(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[#13493B]"
                  >
                    <Sliders className="h-3.5 w-3.5" />
                    <span>Ratify Departmental Attainment Thresholds (HOD Action)</span>
                  </button>
                </div>
              ) : (
                <p className="pt-1 text-[11px] text-[#78847F] italic">
                  Note: As Faculty, you can preview the formula below. Formal ratification of institutional thresholds must be approved by the HOD.
                </p>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-[#C2DFD7] bg-[#EAF3EF] p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#185C4A] mt-0.5" />
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#185C4A]">
                    Institutional Attainment Methodology Ratified
                  </h4>
                  <span className="rounded bg-white px-2 py-0.5 text-[10px] font-bold text-[#185C4A] border border-[#C2DFD7]">
                    Active Formula
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#26332F]">
                  Target Benchmark: <strong>{attainmentSettings.benchmarkPercentage}% marks</strong> • Target Student Ratio: <strong>{attainmentSettings.targetStudentAttainmentPct}% meeting benchmark</strong> • Direct Weight: <strong>{attainmentSettings.directWeightagePct}%</strong> • Indirect Weight: <strong>{attainmentSettings.indirectWeightagePct}%</strong>
                </p>
              </div>
            </div>
            {isHOD && (
              <button
                type="button"
                onClick={() => setShowConfigModal(true)}
                className="text-xs font-semibold text-[#185C4A] underline hover:text-[#13493B]"
              >
                Modify Benchmarks
              </button>
            )}
          </div>
        </div>
      )}

      {/* Assessment Schemes Component Overview */}
      <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#26332F]">
              Curriculum Assessment Components ({assessmentSchemes.length})
            </h4>
            <p className="text-[11px] text-[#78847F]">
              Evaluation components recorded for {subject?.name || "the selected subject"}
            </p>
          </div>
          {onNavigateToManualEntry && (
            <button
              type="button"
              onClick={onNavigateToManualEntry}
              className="text-xs font-semibold text-[#438F83] hover:underline"
            >
              + Add / Edit Assessment Schemes
            </button>
          )}
        </div>

        {assessmentSchemes.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#D1D8CD] p-6 text-center">
            <FileSpreadsheet className="mx-auto h-8 w-8 text-[#78847F]" />
            <div className="mt-2 text-xs font-bold text-[#26332F]">
              No Assessment Schemes Configured
            </div>
            <p className="mt-0.5 text-xs text-[#78847F]">
              Continuous assessment schemes (CIE-I, CIE-II, SEE) have not been entered for this subject.
            </p>
            {onNavigateToManualEntry && (
              <button
                type="button"
                onClick={onNavigateToManualEntry}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#13493B]"
              >
                Enter Assessment Schemes
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            {assessmentSchemes.map((scheme) => {
              const count = studentMarks.filter(
                (m) => m.assessment_scheme_id === scheme.id
              ).length;
              return (
                <div
                  key={scheme.id}
                  className="rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] p-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#26332F]">{scheme.name}</span>
                    <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#185C4A] border border-[#E3E7DE]">
                      Wt: {scheme.weightage}%
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[#78847F]">
                    <span>Max Marks:</span>
                    <span className="font-semibold text-[#26332F]">{scheme.max_marks}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[#78847F]">
                    <span>Recorded Marks:</span>
                    <span className="font-semibold text-[#185C4A]">{count} entries</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* CO Attainment Table */}
      <div className="rounded-xl border border-[#E3E7DE] bg-white shadow-xs overflow-hidden">
        <div className="p-5 border-b border-[#E3E7DE] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#26332F]">
              Course Outcome Attainment Matrix
            </h4>
            <p className="text-[11px] text-[#78847F]">
              Evaluated across {courseOutcomes.length} defined Course Outcome(s)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#78847F]">Attainment Benchmark:</span>
            <span className="rounded bg-[#F7F8F4] px-2 py-0.5 text-xs font-bold text-[#185C4A] border border-[#E3E7DE]">
              &ge;{attainmentSettings.benchmarkPercentage}% marks
            </span>
          </div>
        </div>

        {courseOutcomes.length === 0 ? (
          <div className="p-8 text-center">
            <Award className="mx-auto h-8 w-8 text-[#78847F]" />
            <h5 className="mt-2 text-xs font-bold text-[#26332F]">
              No Course Outcomes Found
            </h5>
            <p className="mt-1 text-xs text-[#78847F]">
              Course Outcomes have not yet been registered for this subject.
            </p>
            {onNavigateToManualEntry && (
              <button
                type="button"
                onClick={onNavigateToManualEntry}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#13493B]"
              >
                Define Course Outcomes
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E3E7DE] bg-[#F7F8F4] text-[#78847F]">
                <tr>
                  <th className="py-3 px-4 font-semibold">CO Code</th>
                  <th className="py-3 px-4 font-semibold">Course Outcome Statement</th>
                  <th className="py-3 px-4 font-semibold text-center">Students Assessed</th>
                  <th className="py-3 px-4 font-semibold text-center">Direct Attainment (Level 0–3)</th>
                  <th className="py-3 px-4 font-semibold text-center">Indirect Attainment</th>
                  <th className="py-3 px-4 font-semibold text-center">Combined Score (Max 25)</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-center">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E7DE]">
                {coAttainmentRows.map((row) => {
                  const isExpanded = expandedCoId === row.coId;
                  return (
                    <React.Fragment key={row.coId}>
                      <tr className="hover:bg-[#F9FAF8] transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-[#185C4A]">
                          {row.coCode}
                        </td>
                        <td className="py-3 px-4 max-w-sm">
                          <div className="line-clamp-2 text-[#26332F]">{row.coDescription}</div>
                        </td>
                        <td className="py-3 px-4 text-center font-medium text-[#26332F]">
                          {row.totalStudentsAssessed}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {row.totalStudentsAssessed > 0 ? (
                            <div className="inline-flex flex-col items-center">
                              <span className="font-bold text-[#185C4A]">
                                Level {row.directAttainmentLevel} / 3.0
                              </span>
                              <span className="text-[10px] text-[#78847F]">
                                ({row.directAttainmentPercentage}% attainment)
                              </span>
                            </div>
                          ) : (
                            <span className="text-[#78847F] italic">No marks entered</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {row.indirectAttainmentLevel !== null ? (
                            <div className="inline-flex flex-col items-center">
                              <span className="font-semibold text-[#438F83]">
                                Level {row.indirectAttainmentLevel} / 3.0
                              </span>
                              <span className="text-[10px] text-[#78847F]">
                                ({row.indirectAttainmentPercentage}%)
                              </span>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] text-[#78847F] bg-[#F1F3ED] px-2 py-0.5 rounded border border-[#D9DFD5]">
                              INSUFFICIENT DATA
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-[#185C4A]">
                          {attainmentSettings.isConfigured ? (
                            row.combinedAttainmentScore !== null ? (
                              `${row.combinedAttainmentScore} / 25.0`
                            ) : (
                              "N/A"
                            )
                          ) : (
                            <span className="text-[#9A6B1A] font-semibold text-[11px]">
                              Rule Clarification Needed
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge status={row.status} size="sm" />
                        </td>
                        <td className="py-3 px-4 text-center">
                          <button
                            type="button"
                            onClick={() => toggleExpand(row.coId)}
                            className="rounded p-1 text-[#78847F] hover:bg-[#EAF3EF] hover:text-[#185C4A] transition-colors"
                            aria-label={isExpanded ? "Collapse breakdown" : "Expand breakdown"}
                          >
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                          </button>
                        </td>
                      </tr>

                      {/* Expandable Component Breakdown */}
                      {isExpanded && (
                        <tr className="bg-[#F7F8F4]">
                          <td colSpan={8} className="p-4">
                            <div className="rounded-lg border border-[#E3E7DE] bg-white p-4">
                              <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#E3E7DE]">
                                <span className="text-xs font-bold text-[#185C4A]">
                                  Assessment Breakdown for {row.coCode}
                                </span>
                                <span className="text-[11px] text-[#78847F]">
                                  Target: &ge;{attainmentSettings.benchmarkPercentage}% marks
                                </span>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                {row.componentBreakdowns.map((comp) => (
                                  <div
                                    key={comp.assessmentSchemeId}
                                    className="rounded border border-[#E3E7DE] p-2.5 text-[11px] space-y-1"
                                  >
                                    <div className="font-bold text-[#26332F]">
                                      {comp.assessmentName} (Max: {comp.maxMarks})
                                    </div>
                                    <div className="flex justify-between text-[#78847F]">
                                      <span>Assessed Students:</span>
                                      <span className="font-semibold text-[#26332F]">{comp.studentCount}</span>
                                    </div>
                                    <div className="flex justify-between text-[#78847F]">
                                      <span>Meeting Target:</span>
                                      <span className="font-semibold text-[#185C4A]">
                                        {comp.studentsMeetingBenchmark} ({comp.percentageMeetingBenchmark}%)
                                      </span>
                                    </div>
                                    <div className="flex justify-between text-[#78847F]">
                                      <span>Attainment Level:</span>
                                      <span className="font-bold text-[#185C4A]">
                                        Level {comp.attainmentLevel}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer Summary */}
        <div className="bg-[#F7F8F4] p-4 border-t border-[#E3E7DE] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-[#438F83]" />
            <span className="text-[#78847F]">
              NBA Tier-I direct attainment: Level 3 (&ge;70% students), Level 2 (60–69%), Level 1 (50–59%), Level 0 (&lt;50%).
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-semibold text-[#26332F]">Overall CO Attainment Score:</span>
            <span className="rounded-lg bg-[#185C4A] px-3 py-1 font-bold text-white shadow-xs">
              {attainmentSettings.isConfigured ? `${averageAttainmentScore} / 25.0` : "Needs Clarification"}
            </span>
          </div>
        </div>
      </div>

      {/* Configuration Modal */}
      {showConfigModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-xl border border-[#E3E7DE] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E3E7DE] pb-3">
              <div className="flex items-center gap-2">
                <Sliders className="h-5 w-5 text-[#185C4A]" />
                <h3 className="text-sm font-bold text-[#26332F]">
                  Institutional Attainment Methodology Configuration
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowConfigModal(false)}
                className="text-xs text-[#78847F] hover:text-[#26332F]"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <div className="rounded-lg bg-[#F7F8F4] p-3 border border-[#E3E7DE] text-[#26332F]">
                <p className="leading-relaxed">
                  Per NBA Manual 2026 Tier-I, attainment calculations require explicit institutional thresholds. Configuring these parameters removes the <code>NEEDS_RULE_CLARIFICATION</code> guardrail for REQ_3_7 and REQ_3_8.
                </p>
              </div>

              <div>
                <label className="font-semibold text-[#26332F] block">
                  Student Target Mark Threshold (% of Max Marks in component)
                </label>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="number"
                    min={40}
                    max={80}
                    value={benchmarkPct}
                    onChange={(e) => setBenchmarkPct(Number(e.target.value))}
                    disabled={!isHOD}
                    className="w-24 rounded-lg border border-[#D1D8CD] p-2 font-mono text-xs focus:border-[#185C4A] focus:outline-none"
                  />
                  <span className="text-[#78847F]">% (Standard: 60%)</span>
                </div>
              </div>

              <div>
                <label className="font-semibold text-[#26332F] block">
                  Student Attainment Threshold (% of students required for Level 3)
                </label>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="number"
                    min={50}
                    max={90}
                    value={targetStudentPct}
                    onChange={(e) => setTargetStudentPct(Number(e.target.value))}
                    disabled={!isHOD}
                    className="w-24 rounded-lg border border-[#D1D8CD] p-2 font-mono text-xs focus:border-[#185C4A] focus:outline-none"
                  />
                  <span className="text-[#78847F]">% (Standard: 70%)</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-[#26332F] block">
                    Direct Assessment Weightage
                  </label>
                  <div className="mt-1 flex items-center gap-2">
                    <input
                      type="number"
                      min={60}
                      max={90}
                      value={directWeight}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setDirectWeight(val);
                        setIndirectWeight(100 - val);
                      }}
                      disabled={!isHOD}
                      className="w-20 rounded-lg border border-[#D1D8CD] p-2 font-mono text-xs focus:border-[#185C4A] focus:outline-none"
                    />
                    <span className="text-[#78847F]">%</span>
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-[#26332F] block">
                    Indirect Assessment Weightage
                  </label>
                  <div className="mt-1 flex items-center gap-2">
                    <input
                      type="number"
                      value={indirectWeight}
                      disabled
                      className="w-20 rounded-lg border border-[#D1D8CD] bg-[#F7F8F4] p-2 font-mono text-xs"
                    />
                    <span className="text-[#78847F]">%</span>
                  </div>
                </div>
              </div>

              {!isHOD && (
                <div className="rounded-lg bg-[#FBEAE9] p-3 text-[#C65D55] text-[11px]">
                  <strong>Role Limitation:</strong> Only HOD or Institutional Admin can save official threshold changes.
                </div>
              )}
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-[#E3E7DE] pt-4">
              {isHOD && (
                <button
                  type="button"
                  onClick={handleResetToUnconfigured}
                  className="text-xs font-semibold text-[#C65D55] hover:underline"
                >
                  Reset to Unconfigured
                </button>
              )}
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => setShowConfigModal(false)}
                  className="rounded-lg border border-[#D1D8CD] px-3 py-1.5 text-xs font-semibold text-[#78847F] hover:bg-[#F7F8F4]"
                >
                  Cancel
                </button>
                {isHOD && (
                  <button
                    type="button"
                    onClick={handleSaveSettings}
                    className="rounded-lg bg-[#185C4A] px-4 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[#13493B]"
                  >
                    Save & Ratify Thresholds
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
