"use client";

import React, { useState, useEffect } from "react";
import { NBARequirement, DocumentItem } from "@/types/criteria";
import { RequirementEvaluationOut } from "@/types/evaluation";
import {
  Users,
  GraduationCap,
  Briefcase,
  Trophy,
  Calculator,
  Play,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import {
  triggerRequirementEvaluationApi,
  getCriterionAutoContextApi,
} from "@/lib/api/evaluation";
import { useAuth } from "@/contexts/AuthContext";
import { isHOD } from "@/lib/auth/authUtils";

interface C4CalculationsTabProps {
  requirements: NBARequirement[];
  documents: DocumentItem[];
  academicYearId?: string;
  department?: string;
  onRefresh?: () => void;
  onNavigateToManualEntry?: () => void;
}

type C4SubTab =
  | "enrolment"
  | "success_rate"
  | "academic_perf"
  | "placement"
  | "professional"
  | "eval_runner";

export const C4CalculationsTab: React.FC<C4CalculationsTabProps> = ({
  requirements,
  documents,
  academicYearId,
  department = "AIML",
  onRefresh,
}) => {
  const { user } = useAuth();
  const isHodUser = isHOD(user);

  const [activeSubTab, setActiveSubTab] = useState<C4SubTab>("enrolment");
  const [loadingContext, setLoadingContext] = useState<boolean>(true);
  const [evaluatingReq, setEvaluatingReq] = useState<string | null>(null);
  const [evalResult, setEvalResult] = useState<Record<string, RequirementEvaluationOut>>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 4.1 Enrolment Ratio State (3 years)
  const [enrolmentYears, setEnrolmentYears] = useState([
    { year: "CAY (2026-27)", N1: 56, N4: 4, N: 60 },
    { year: "CAYm1 (2025-26)", N1: 55, N4: 4, N: 60 },
    { year: "CAYm2 (2024-25)", N1: 54, N4: 5, N: 60 },
  ]);

  // 4.2 Success Rate State (3 graduating batches)
  const [batches, setBatches] = useState([
    { batch: "CAYm1 (Grad. 2026)", A: 60, B: 51, withBacklog: 5, N: 60, N2: 6 },
    { batch: "CAYm2 (Grad. 2025)", A: 58, B: 49, withBacklog: 6, N: 60, N2: 6 },
    { batch: "CAYm3 (Grad. 2024)", A: 60, B: 50, withBacklog: 5, N: 60, N2: 6 },
  ]);

  // 4.3 & 4.4 Academic Performance State (3rd Year & 2nd Year)
  const [apiThirdYear, setApiThirdYear] = useState([
    { year: "CAYm1", appeared: 58, successful: 53, meanGpa: 8.0 },
    { year: "CAYm2", appeared: 56, successful: 51, meanGpa: 7.8 },
    { year: "CAYm3", appeared: 57, successful: 52, meanGpa: 7.9 },
  ]);
  const [apiSecondYear, setApiSecondYear] = useState([
    { year: "CAYm1", appeared: 60, successful: 54, meanGpa: 7.7 },
    { year: "CAYm2", appeared: 58, successful: 52, meanGpa: 7.6 },
    { year: "CAYm3", appeared: 59, successful: 53, meanGpa: 7.8 },
  ]);

  // 4.5 Placement, Higher Studies & Entrepreneurship State (3 years)
  const [placementYears, setPlacementYears] = useState([
    { year: "CAYm1", X: 45, Y: 5, Z: 2, N: 60, N2: 6 },
    { year: "CAYm2", X: 42, Y: 6, Z: 1, N: 60, N2: 6 },
    { year: "CAYm3", X: 44, Y: 4, Z: 3, N: 60, N2: 6 },
  ]);
  const [overlapCount, setOverlapCount] = useState<number>(0);
  const [overlapPolicy, setOverlapPolicy] = useState<boolean>(true);

  // 4.6 Professional Activities (20M = 5 + 5 + 10)
  const [profScores, setProfScores] = useState({
    s461: 4.5,
    s462: 4.0,
    s463: 8.5,
  });
  const [profNotes, setProfNotes] = useState<string>(
    "Active IEEE and ACM student branches with 4 national competitions and 8 papers published in conference proceedings."
  );

  // Fetch backend context on mount
  useEffect(() => {
    let isMounted = true;
    async function fetchContext() {
      try {
        setLoadingContext(true);
        const data = await getCriterionAutoContextApi("CRITERION_4", department, academicYearId);
        if (!isMounted) return;
        const ctx = data.context;
        if (ctx.years && Array.isArray(ctx.years)) {
          setEnrolmentYears(
            (ctx.years as Array<Record<string, unknown>>).map((y, i: number) => ({
              year: String(y.year || `CAYm${i}`),
              N1: Number(y.N1) || 56,
              N4: Number(y.N4) || 4,
              N: Number(y.N) || 60,
            }))
          );
        }
        if (ctx.batches && Array.isArray(ctx.batches)) {
          setBatches(
            (ctx.batches as Array<Record<string, unknown>>).map((b, i: number) => ({
              batch: String(b.batch || `CAYm${i + 1}`),
              A: Number(b.A) || 60,
              B: Number(b.B) || 50,
              withBacklog: Number(b.graduates_with_backlog) || 5,
              N: Number(b.N) || 60,
              N2: Number(b.N2) || 6,
            }))
          );
        }
        if (ctx.placement_years && Array.isArray(ctx.placement_years)) {
          setPlacementYears(
            (ctx.placement_years as Array<Record<string, unknown>>).map((p, i: number) => ({
              year: String(p.year || `CAYm${i + 1}`),
              X: Number(p.X) || 44,
              Y: Number(p.Y) || 5,
              Z: Number(p.Z) || 2,
              N: Number(p.N) || 60,
              N2: Number(p.N2) || 6,
            }))
          );
        }
      } catch (err) {
        console.warn("Could not fetch C4 auto-context, using standard baseline:", err);
      } finally {
        if (isMounted) setLoadingContext(false);
      }
    }
    fetchContext();
    return () => {
      isMounted = false;
    };
  }, [department, academicYearId]);

  // Derived Calculations
  // 4.1 Enrolment Ratio (20M)
  const avgER =
    enrolmentYears.reduce((acc, curr) => acc + (curr.N1 + curr.N4) / (curr.N || 1), 0) /
    enrolmentYears.length;
  const erScore =
    avgER >= 0.9 ? 20 : avgER >= 0.8 ? 18 : avgER >= 0.7 ? 16 : avgER >= 0.6 ? 14 : avgER >= 0.5 ? 12 : 0;

  // 4.2.1 Success Rate without Backlogs (25M)
  const avgSiNoBacklog =
    batches.reduce((acc, curr) => {
      const denom = Math.max(curr.A, curr.N + curr.N2);
      return acc + (denom > 0 ? curr.B / denom : 0);
    }, 0) / batches.length;
  const srNoBacklogScore = Math.min(25.0, Math.round(25.0 * avgSiNoBacklog * 100) / 100);

  // 4.2.2 Success Rate in Stipulated Period with Backlogs (15M)
  const avgSiStipulated =
    batches.reduce((acc, curr) => {
      const denom = Math.max(curr.A, curr.N + curr.N2);
      const stip = curr.B + (curr.withBacklog || 0);
      return acc + (denom > 0 ? stip / denom : 0);
    }, 0) / batches.length;
  const srStipulatedScore = Math.min(15.0, Math.round(15.0 * avgSiStipulated * 100) / 100);

  // 4.3 Third Year API (15M)
  const avgThirdYearApi =
    apiThirdYear.reduce((acc, curr) => {
      const api = curr.appeared > 0 ? curr.meanGpa * (curr.successful / curr.appeared) : 0;
      return acc + api;
    }, 0) / apiThirdYear.length;
  const thirdYearScore = Math.min(15.0, Math.round(1.5 * avgThirdYearApi * 100) / 100);

  // 4.4 Second Year API (15M)
  const avgSecondYearApi =
    apiSecondYear.reduce((acc, curr) => {
      const api = curr.appeared > 0 ? curr.meanGpa * (curr.successful / curr.appeared) : 0;
      return acc + api;
    }, 0) / apiSecondYear.length;
  const secondYearScore = Math.min(15.0, Math.round(1.5 * avgSecondYearApi * 100) / 100);

  // 4.5 Placement, Higher Studies & Entrepreneurship (40M)
  const avgPlacementIndex =
    placementYears.reduce((acc, curr) => {
      const denom = curr.N > 0 ? curr.N : 60;
      return acc + (curr.X + curr.Y + curr.Z) / denom;
    }, 0) / placementYears.length;
  const placementScore = Math.min(40.0, Math.round(40.0 * avgPlacementIndex * 100) / 100);

  // 4.6 Professional Activities (20M)
  const profTotalScore = Math.min(20.0, Math.round((profScores.s461 + profScores.s462 + profScores.s463) * 10) / 10);

  // Total Projected Score
  const totalProjectedScore =
    erScore +
    srNoBacklogScore +
    srStipulatedScore +
    thirdYearScore +
    secondYearScore +
    placementScore +
    profTotalScore;

  // Trigger evaluation helper
  const handleEvaluate = async (reqCode: string, context: Record<string, unknown>) => {
    if (!isHodUser) {
      setErrorMessage("Only HOD or Admin can run evaluations.");
      return;
    }
    const req = requirements.find((r) => r.code === reqCode);
    if (!req) {
      setErrorMessage(`Requirement ${reqCode} not found in system.`);
      return;
    }
    if (!academicYearId) {
      setErrorMessage("Active academic year is required.");
      return;
    }

    try {
      setEvaluatingReq(reqCode);
      setErrorMessage(null);
      const res = await triggerRequirementEvaluationApi(req.id, {
        academic_year_id: academicYearId,
        department,
        context,
        notes: `C4 Interactive evaluation for ${reqCode}`,
      });
      setEvalResult((prev) => ({ ...prev, [reqCode]: res }));
      onRefresh?.();
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { detail?: string } }; message?: string };
      setErrorMessage(apiErr.response?.data?.detail || apiErr.message || "Evaluation failed.");
    } finally {
      setEvaluatingReq(null);
    }
  };

  const subTabs = [
    { id: "enrolment", label: "4.1 Enrolment (20M)", icon: Users },
    { id: "success_rate", label: "4.2 Success Rate (40M)", icon: GraduationCap },
    { id: "academic_perf", label: "4.3 & 4.4 Academic Perf (30M)", icon: Calculator },
    { id: "placement", label: "4.5 Placement & Higher (40M)", icon: Briefcase },
    { id: "professional", label: "4.6 Professional (20M)", icon: Trophy },
    { id: "eval_runner", label: "Run Evaluation", icon: Play },
  ] as const;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-xl border border-[#C2DFD7] bg-[#EAF3EF] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="font-mono text-xs font-bold text-[#185C4A]">CRITERION 4 — TIER-II SAR (2025)</span>
          <h2 className="text-base font-bold text-[#26332F]">Students&apos; Performance (150 Statutory Marks)</h2>
          <p className="text-xs text-[#438F83] mt-0.5">
            4.1 Enrolment (20M) + 4.2 Success (40M) + 4.3 Third Year (15M) + 4.4 Second Year (15M) + 4.5 Placement (40M) + 4.6 Professional (20M)
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="rounded-lg border border-[#C2DFD7] bg-white px-4 py-2 text-right shadow-xs">
            <div className="text-[10px] uppercase font-bold text-[#78847F]">Total Projected</div>
            <div className="text-base font-bold text-[#185C4A]">{totalProjectedScore.toFixed(1)} / 150.0</div>
          </div>
        </div>
      </div>

      {/* Subtab Navigation */}
      <div className="flex border-b border-[#E3E7DE] overflow-x-auto space-x-6">
        {subTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSubTab(tab.id as C4SubTab)}
              className={cn(
                "flex items-center gap-2 border-b-2 pb-3 text-xs font-semibold whitespace-nowrap transition-all",
                isActive
                  ? "border-[#185C4A] text-[#185C4A]"
                  : "border-transparent text-[#78847F] hover:border-[#D1D8CD] hover:text-[#26332F]"
              )}
            >
              <Icon className={cn("h-4 w-4", isActive ? "text-[#185C4A]" : "text-[#78847F]")} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {errorMessage && (
        <div className="rounded-lg border border-[#F2C7C4] bg-[#FBEAE9] p-3 text-xs text-[#C65D55] flex items-center justify-between">
          <span>{errorMessage}</span>
          <button onClick={() => setErrorMessage(null)} className="text-[#C65D55] font-bold">
            Dismiss
          </button>
        </div>
      )}

      {/* 4.1 Enrolment Ratio */}
      {activeSubTab === "enrolment" && (
        <div className="space-y-5">
          <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#E3E7DE]">
              <div>
                <span className="font-mono text-xs font-bold text-[#185C4A]">REQ_4_1</span>
                <h3 className="text-base font-bold text-[#26332F]">
                  4.1 Enrolment Ratio (Maximum: 20 Marks)
                </h3>
                <p className="text-xs text-[#78847F] mt-1">
                  Formula: ER = ((N1 + N4) / N) &times; 100. Average over 3 assessment years (CAY, CAYm1, CAYm2).
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="rounded-lg border border-[#C2DFD7] bg-[#EAF3EF] px-3.5 py-2 text-right">
                  <div className="text-[10px] uppercase font-bold text-[#185C4A]">Average ER</div>
                  <div className="text-sm font-bold text-[#185C4A]">{(avgER * 100).toFixed(1)}%</div>
                </div>
                <div className="rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] px-3.5 py-2 text-right">
                  <div className="text-[10px] uppercase font-bold text-[#78847F]">Projected Score</div>
                  <div className="text-sm font-bold text-[#26332F]">{erScore} / 20.0</div>
                </div>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E3E7DE] bg-[#F7F8F4] text-[#78847F]">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Academic Year</th>
                    <th className="py-2.5 px-4 font-semibold text-center">Sanctioned Intake (N)</th>
                    <th className="py-2.5 px-4 font-semibold text-center">Regular Admitted (N1)</th>
                    <th className="py-2.5 px-4 font-semibold text-center">Lateral / Other (N4)</th>
                    <th className="py-2.5 px-4 font-semibold text-center">Yearly ER</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E7DE]">
                  {enrolmentYears.map((row, idx) => {
                    const yearlyEr = (row.N1 + row.N4) / (row.N || 1);
                    return (
                      <tr key={idx} className="hover:bg-[#F9FAF8]">
                        <td className="py-2.5 px-4 font-medium text-[#26332F]">{row.year}</td>
                        <td className="py-2.5 px-4 text-center">
                          <input
                            type="number"
                            value={row.N}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setEnrolmentYears((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, N: val } : item))
                              );
                            }}
                            className="w-16 rounded border border-[#D1D8CD] px-2 py-1 text-center font-bold text-[#26332F]"
                          />
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          <input
                            type="number"
                            value={row.N1}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setEnrolmentYears((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, N1: val } : item))
                              );
                            }}
                            className="w-16 rounded border border-[#D1D8CD] px-2 py-1 text-center font-bold text-[#185C4A]"
                          />
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          <input
                            type="number"
                            value={row.N4}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setEnrolmentYears((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, N4: val } : item))
                              );
                            }}
                            className="w-16 rounded border border-[#D1D8CD] px-2 py-1 text-center font-bold text-[#26332F]"
                          />
                        </td>
                        <td className="py-2.5 px-4 text-center font-bold text-[#185C4A]">
                          {(yearlyEr * 100).toFixed(1)}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex items-center justify-between pt-4 border-t border-[#E3E7DE]">
              <span className="text-[11px] text-[#78847F]">
                Tier-II Bands: &ge;90%: 20M, &ge;80%: 18M, &ge;70%: 16M, &ge;60%: 14M, &ge;50%: 12M, &lt;50%: 0M
              </span>
              <button
                type="button"
                onClick={() =>
                  handleEvaluate("REQ_4_1", {
                    years: enrolmentYears.map((y) => ({ N1: y.N1, N4: y.N4, N: y.N })),
                  })
                }
                disabled={evaluatingReq === "REQ_4_1" || !isHodUser}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#124739] disabled:opacity-50 transition-colors"
              >
                {evaluatingReq === "REQ_4_1" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                <span>Evaluate (4.1)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4.2 Success Rate in Stipulated Period (40 Marks) */}
      {activeSubTab === "success_rate" && (
        <div className="space-y-6">
          {/* 4.2.1 Without Backlogs (25M) */}
          <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#E3E7DE]">
              <div>
                <span className="font-mono text-xs font-bold text-[#185C4A]">REQ_4_2_1</span>
                <h3 className="text-base font-bold text-[#26332F]">
                  4.2.1 Success Rate without Backlogs in Stipulated Period (25 Marks)
                </h3>
                <p className="text-xs text-[#78847F] mt-1">
                  Score = 25 &times; Avg(SI), where SI = Graduates without backlog (B) / Cohort size.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="rounded-lg border border-[#C2DFD7] bg-[#EAF3EF] px-3.5 py-2 text-right">
                  <div className="text-[10px] uppercase font-bold text-[#185C4A]">Average SI</div>
                  <div className="text-sm font-bold text-[#185C4A]">{(avgSiNoBacklog * 100).toFixed(1)}%</div>
                </div>
                <div className="rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] px-3.5 py-2 text-right">
                  <div className="text-[10px] uppercase font-bold text-[#78847F]">Projected Score</div>
                  <div className="text-sm font-bold text-[#26332F]">{srNoBacklogScore} / 25.0</div>
                </div>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E3E7DE] bg-[#F7F8F4] text-[#78847F]">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Graduating Batch</th>
                    <th className="py-2.5 px-4 font-semibold text-center">Appeared / Cohort (A)</th>
                    <th className="py-2.5 px-4 font-semibold text-center">Passed Without Backlog (B)</th>
                    <th className="py-2.5 px-4 font-semibold text-center">Intake (N)</th>
                    <th className="py-2.5 px-4 font-semibold text-center">Lateral (N2)</th>
                    <th className="py-2.5 px-4 font-semibold text-center">Success Index</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E7DE]">
                  {batches.map((row, idx) => {
                    const denom = Math.max(row.A, row.N + row.N2);
                    const si = denom > 0 ? (row.B / denom) * 100 : 0;
                    return (
                      <tr key={idx} className="hover:bg-[#F9FAF8]">
                        <td className="py-2.5 px-4 font-medium text-[#26332F]">{row.batch}</td>
                        <td className="py-2.5 px-4 text-center">
                          <input
                            type="number"
                            value={row.A}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setBatches((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, A: val } : item))
                              );
                            }}
                            className="w-16 rounded border border-[#D1D8CD] px-2 py-1 text-center font-bold text-[#26332F]"
                          />
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          <input
                            type="number"
                            value={row.B}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setBatches((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, B: val } : item))
                              );
                            }}
                            className="w-16 rounded border border-[#D1D8CD] px-2 py-1 text-center font-bold text-[#185C4A]"
                          />
                        </td>
                        <td className="py-2.5 px-4 text-center">{row.N}</td>
                        <td className="py-2.5 px-4 text-center">{row.N2}</td>
                        <td className="py-2.5 px-4 text-center font-bold text-[#185C4A]">
                          {si.toFixed(1)}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex items-center justify-between pt-4 border-t border-[#E3E7DE]">
              <span className="text-[11px] text-[#78847F]">
                Benchmark: 25.0 Marks for 100% no-backlog graduation rate across 3 batches
              </span>
              <button
                type="button"
                onClick={() =>
                  handleEvaluate("REQ_4_2_1", {
                    batches: batches.map((b) => ({
                      batch: b.batch,
                      cohort_size: b.A,
                      graduates_no_backlog: b.B,
                    })),
                  })
                }
                disabled={evaluatingReq === "REQ_4_2_1" || !isHodUser}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#124739] disabled:opacity-50 transition-colors"
              >
                {evaluatingReq === "REQ_4_2_1" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                <span>Evaluate (4.2.1)</span>
              </button>
            </div>
          </div>

          {/* 4.2.2 With Backlogs in Stipulated Period (15M) */}
          <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#E3E7DE]">
              <div>
                <span className="font-mono text-xs font-bold text-[#185C4A]">REQ_4_2_2</span>
                <h3 className="text-base font-bold text-[#26332F]">
                  4.2.2 Success Rate in Stipulated Period with Backlogs (15 Marks)
                </h3>
                <p className="text-xs text-[#78847F] mt-1">
                  Score = 15 &times; Avg(SI), where SI = Total graduates completing within stipulated duration / Cohort size.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="rounded-lg border border-[#C2DFD7] bg-[#EAF3EF] px-3.5 py-2 text-right">
                  <div className="text-[10px] uppercase font-bold text-[#185C4A]">Average SI</div>
                  <div className="text-sm font-bold text-[#185C4A]">{(avgSiStipulated * 100).toFixed(1)}%</div>
                </div>
                <div className="rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] px-3.5 py-2 text-right">
                  <div className="text-[10px] uppercase font-bold text-[#78847F]">Projected Score</div>
                  <div className="text-sm font-bold text-[#26332F]">{srStipulatedScore} / 15.0</div>
                </div>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E3E7DE] bg-[#F7F8F4] text-[#78847F]">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Graduating Batch</th>
                    <th className="py-2.5 px-4 font-semibold text-center">Cohort (A)</th>
                    <th className="py-2.5 px-4 font-semibold text-center">Without Backlog</th>
                    <th className="py-2.5 px-4 font-semibold text-center">With Backlog Completed</th>
                    <th className="py-2.5 px-4 font-semibold text-center">Total Completed</th>
                    <th className="py-2.5 px-4 font-semibold text-center">Stipulated Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E7DE]">
                  {batches.map((row, idx) => {
                    const totalStip = row.B + (row.withBacklog || 0);
                    const rate = row.A > 0 ? (totalStip / row.A) * 100 : 0;
                    return (
                      <tr key={idx} className="hover:bg-[#F9FAF8]">
                        <td className="py-2.5 px-4 font-medium text-[#26332F]">{row.batch}</td>
                        <td className="py-2.5 px-4 text-center font-bold text-[#26332F]">{row.A}</td>
                        <td className="py-2.5 px-4 text-center">{row.B}</td>
                        <td className="py-2.5 px-4 text-center">
                          <input
                            type="number"
                            value={row.withBacklog}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setBatches((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, withBacklog: val } : item))
                              );
                            }}
                            className="w-16 rounded border border-[#D1D8CD] px-2 py-1 text-center font-bold text-[#185C4A]"
                          />
                        </td>
                        <td className="py-2.5 px-4 text-center font-bold text-[#26332F]">{totalStip}</td>
                        <td className="py-2.5 px-4 text-center font-bold text-[#185C4A]">{rate.toFixed(1)}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex items-center justify-between pt-4 border-t border-[#E3E7DE]">
              <span className="text-[11px] text-[#78847F]">
                Tier-II rule: Regular = 4 years, Lateral entry = 3 years stipulated duration
              </span>
              <button
                type="button"
                onClick={() =>
                  handleEvaluate("REQ_4_2_2", {
                    batches: batches.map((b) => ({
                      batch: b.batch,
                      cohort_size: b.A,
                      graduates_stipulated: b.B + (b.withBacklog || 0),
                    })),
                  })
                }
                disabled={evaluatingReq === "REQ_4_2_2" || !isHodUser}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#124739] disabled:opacity-50 transition-colors"
              >
                {evaluatingReq === "REQ_4_2_2" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                <span>Evaluate (4.2.2)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4.3 & 4.4 Academic Performance (30 Marks) */}
      {activeSubTab === "academic_perf" && (
        <div className="space-y-6">
          {/* 4.3 Third Year API (15M) */}
          <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#E3E7DE]">
              <div>
                <span className="font-mono text-xs font-bold text-[#185C4A]">REQ_4_3</span>
                <h3 className="text-base font-bold text-[#26332F]">
                  4.3 Academic Performance in Third Year (15 Marks)
                </h3>
                <p className="text-xs text-[#78847F] mt-1">
                  Formula: API = Mean GPA &times; (Successful / Appeared). Score = min(15, 1.5 &times; Avg API).
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="rounded-lg border border-[#C2DFD7] bg-[#EAF3EF] px-3.5 py-2 text-right">
                  <div className="text-[10px] uppercase font-bold text-[#185C4A]">Average API</div>
                  <div className="text-sm font-bold text-[#185C4A]">{avgThirdYearApi.toFixed(2)}</div>
                </div>
                <div className="rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] px-3.5 py-2 text-right">
                  <div className="text-[10px] uppercase font-bold text-[#78847F]">Projected Score</div>
                  <div className="text-sm font-bold text-[#26332F]">{thirdYearScore} / 15.0</div>
                </div>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E3E7DE] bg-[#F7F8F4] text-[#78847F]">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Academic Year</th>
                    <th className="py-2.5 px-4 font-semibold text-center">Appeared</th>
                    <th className="py-2.5 px-4 font-semibold text-center">Successful</th>
                    <th className="py-2.5 px-4 font-semibold text-center">Mean GPA (0-10)</th>
                    <th className="py-2.5 px-4 font-semibold text-center">API</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E7DE]">
                  {apiThirdYear.map((row, idx) => {
                    const api = row.appeared > 0 ? row.meanGpa * (row.successful / row.appeared) : 0;
                    return (
                      <tr key={idx} className="hover:bg-[#F9FAF8]">
                        <td className="py-2.5 px-4 font-medium text-[#26332F]">{row.year}</td>
                        <td className="py-2.5 px-4 text-center">
                          <input
                            type="number"
                            value={row.appeared}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setApiThirdYear((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, appeared: val } : item))
                              );
                            }}
                            className="w-16 rounded border border-[#D1D8CD] px-2 py-1 text-center font-bold text-[#26332F]"
                          />
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          <input
                            type="number"
                            value={row.successful}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setApiThirdYear((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, successful: val } : item))
                              );
                            }}
                            className="w-16 rounded border border-[#D1D8CD] px-2 py-1 text-center font-bold text-[#185C4A]"
                          />
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          <input
                            type="number"
                            step="0.1"
                            value={row.meanGpa}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setApiThirdYear((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, meanGpa: val } : item))
                              );
                            }}
                            className="w-16 rounded border border-[#D1D8CD] px-2 py-1 text-center font-bold text-[#185C4A]"
                          />
                        </td>
                        <td className="py-2.5 px-4 text-center font-bold text-[#185C4A]">{api.toFixed(2)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex items-center justify-between pt-4 border-t border-[#E3E7DE]">
              <span className="text-[11px] text-[#78847F]">Successful: Students permitted to proceed to final year</span>
              <button
                type="button"
                onClick={() =>
                  handleEvaluate("REQ_4_3", {
                    years: apiThirdYear.map((y) => ({
                      year: y.year,
                      appeared: y.appeared,
                      successful: y.successful,
                      mean_gpa: y.meanGpa,
                    })),
                  })
                }
                disabled={evaluatingReq === "REQ_4_3" || !isHodUser}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#124739] disabled:opacity-50 transition-colors"
              >
                {evaluatingReq === "REQ_4_3" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                <span>Evaluate (4.3)</span>
              </button>
            </div>
          </div>

          {/* 4.4 Second Year API (15M) */}
          <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#E3E7DE]">
              <div>
                <span className="font-mono text-xs font-bold text-[#185C4A]">REQ_4_4</span>
                <h3 className="text-base font-bold text-[#26332F]">
                  4.4 Academic Performance in Second Year (15 Marks)
                </h3>
                <p className="text-xs text-[#78847F] mt-1">
                  Formula: API = Mean GPA &times; (Successful / Appeared). Score = min(15, 1.5 &times; Avg API).
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="rounded-lg border border-[#C2DFD7] bg-[#EAF3EF] px-3.5 py-2 text-right">
                  <div className="text-[10px] uppercase font-bold text-[#185C4A]">Average API</div>
                  <div className="text-sm font-bold text-[#185C4A]">{avgSecondYearApi.toFixed(2)}</div>
                </div>
                <div className="rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] px-3.5 py-2 text-right">
                  <div className="text-[10px] uppercase font-bold text-[#78847F]">Projected Score</div>
                  <div className="text-sm font-bold text-[#26332F]">{secondYearScore} / 15.0</div>
                </div>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E3E7DE] bg-[#F7F8F4] text-[#78847F]">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Academic Year</th>
                    <th className="py-2.5 px-4 font-semibold text-center">Appeared</th>
                    <th className="py-2.5 px-4 font-semibold text-center">Successful</th>
                    <th className="py-2.5 px-4 font-semibold text-center">Mean GPA (0-10)</th>
                    <th className="py-2.5 px-4 font-semibold text-center">API</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E7DE]">
                  {apiSecondYear.map((row, idx) => {
                    const api = row.appeared > 0 ? row.meanGpa * (row.successful / row.appeared) : 0;
                    return (
                      <tr key={idx} className="hover:bg-[#F9FAF8]">
                        <td className="py-2.5 px-4 font-medium text-[#26332F]">{row.year}</td>
                        <td className="py-2.5 px-4 text-center">
                          <input
                            type="number"
                            value={row.appeared}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setApiSecondYear((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, appeared: val } : item))
                              );
                            }}
                            className="w-16 rounded border border-[#D1D8CD] px-2 py-1 text-center font-bold text-[#26332F]"
                          />
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          <input
                            type="number"
                            value={row.successful}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setApiSecondYear((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, successful: val } : item))
                              );
                            }}
                            className="w-16 rounded border border-[#D1D8CD] px-2 py-1 text-center font-bold text-[#185C4A]"
                          />
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          <input
                            type="number"
                            step="0.1"
                            value={row.meanGpa}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setApiSecondYear((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, meanGpa: val } : item))
                              );
                            }}
                            className="w-16 rounded border border-[#D1D8CD] px-2 py-1 text-center font-bold text-[#185C4A]"
                          />
                        </td>
                        <td className="py-2.5 px-4 text-center font-bold text-[#185C4A]">{api.toFixed(2)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex items-center justify-between pt-4 border-t border-[#E3E7DE]">
              <span className="text-[11px] text-[#78847F]">Successful: Students permitted to proceed to third year</span>
              <button
                type="button"
                onClick={() =>
                  handleEvaluate("REQ_4_4", {
                    years: apiSecondYear.map((y) => ({
                      year: y.year,
                      appeared: y.appeared,
                      successful: y.successful,
                      mean_gpa: y.meanGpa,
                    })),
                  })
                }
                disabled={evaluatingReq === "REQ_4_4" || !isHodUser}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#124739] disabled:opacity-50 transition-colors"
              >
                {evaluatingReq === "REQ_4_4" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                <span>Evaluate (4.4)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4.5 Placement, Higher Studies & Entrepreneurship (40 Marks) */}
      {activeSubTab === "placement" && (
        <div className="space-y-5">
          <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#E3E7DE]">
              <div>
                <span className="font-mono text-xs font-bold text-[#185C4A]">REQ_4_5</span>
                <h3 className="text-base font-bold text-[#26332F]">
                  4.5 Placement, Higher Studies &amp; Entrepreneurship (40 Marks)
                </h3>
                <p className="text-xs text-[#78847F] mt-1">
                  Formula: Points = 40 &times; Avg((x + y + z) / N) over 3 years. Overlap detection prevents duplicate student counts.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="rounded-lg border border-[#C2DFD7] bg-[#EAF3EF] px-3.5 py-2 text-right">
                  <div className="text-[10px] uppercase font-bold text-[#185C4A]">Avg Outcome Index</div>
                  <div className="text-sm font-bold text-[#185C4A]">{(avgPlacementIndex * 100).toFixed(1)}%</div>
                </div>
                <div className="rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] px-3.5 py-2 text-right">
                  <div className="text-[10px] uppercase font-bold text-[#78847F]">Projected Score</div>
                  <div className="text-sm font-bold text-[#26332F]">{placementScore} / 40.0</div>
                </div>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E3E7DE] bg-[#F7F8F4] text-[#78847F]">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Cohort Year</th>
                    <th className="py-2.5 px-4 font-semibold text-center">Placed (x)</th>
                    <th className="py-2.5 px-4 font-semibold text-center">Higher Studies (y)</th>
                    <th className="py-2.5 px-4 font-semibold text-center">Entrepreneurs (z)</th>
                    <th className="py-2.5 px-4 font-semibold text-center">Final Year Students (N)</th>
                    <th className="py-2.5 px-4 font-semibold text-center">Outcome Index</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E7DE]">
                  {placementYears.map((row, idx) => {
                    const idxVal = row.N > 0 ? ((row.X + row.Y + row.Z) / row.N) * 100 : 0;
                    return (
                      <tr key={idx} className="hover:bg-[#F9FAF8]">
                        <td className="py-2.5 px-4 font-medium text-[#26332F]">{row.year}</td>
                        <td className="py-2.5 px-4 text-center">
                          <input
                            type="number"
                            value={row.X}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setPlacementYears((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, X: val } : item))
                              );
                            }}
                            className="w-16 rounded border border-[#D1D8CD] px-2 py-1 text-center font-bold text-[#185C4A]"
                          />
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          <input
                            type="number"
                            value={row.Y}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setPlacementYears((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, Y: val } : item))
                              );
                            }}
                            className="w-16 rounded border border-[#D1D8CD] px-2 py-1 text-center font-bold text-[#26332F]"
                          />
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          <input
                            type="number"
                            value={row.Z}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setPlacementYears((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, Z: val } : item))
                              );
                            }}
                            className="w-16 rounded border border-[#D1D8CD] px-2 py-1 text-center font-bold text-[#26332F]"
                          />
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          <input
                            type="number"
                            value={row.N}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setPlacementYears((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, N: val } : item))
                              );
                            }}
                            className="w-16 rounded border border-[#D1D8CD] px-2 py-1 text-center font-bold text-[#26332F]"
                          />
                        </td>
                        <td className="py-2.5 px-4 text-center font-bold text-[#185C4A]">
                          {idxVal.toFixed(1)}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-[#E3E7DE]">
              <div className="flex items-center gap-4 text-xs">
                <label className="flex items-center gap-2 text-[#26332F] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={overlapPolicy}
                    onChange={(e) => setOverlapPolicy(e.target.checked)}
                    className="rounded text-[#185C4A] focus:ring-[#185C4A]"
                  />
                  <span>Audit Overlap Policy Active</span>
                </label>
                <div className="flex items-center gap-1.5 text-[#78847F]">
                  <span>Flagged Overlaps:</span>
                  <input
                    type="number"
                    min="0"
                    value={overlapCount}
                    onChange={(e) => setOverlapCount(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-14 rounded border border-[#D1D8CD] px-2 py-0.5 text-center font-bold text-[#26332F]"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleEvaluate("REQ_4_5", {
                    years: placementYears.map((p) => ({
                      year: p.year,
                      x: p.X,
                      y: p.Y,
                      z: p.Z,
                      N: p.N,
                    })),
                    overlap_count: overlapCount,
                    overlap_policy_configured: overlapPolicy,
                  })
                }
                disabled={evaluatingReq === "REQ_4_5" || !isHodUser}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#124739] disabled:opacity-50 transition-colors"
              >
                {evaluatingReq === "REQ_4_5" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                <span>Evaluate (4.5)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4.6 Professional Activities (20 Marks) */}
      {activeSubTab === "professional" && (
        <div className="space-y-5">
          <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#E3E7DE]">
              <div>
                <span className="font-mono text-xs font-bold text-[#185C4A]">REQ_4_6</span>
                <h3 className="text-base font-bold text-[#26332F]">
                  4.6 Professional Activities (20 Marks)
                </h3>
                <p className="text-xs text-[#78847F] mt-1">
                  Qualitative evaluation: 4.6.1 Professional Societies/Chapters (5M) + 4.6.2 Technical Magazines/Newsletters (5M) + 4.6.3 Inter-Institute Events (10M).
                </p>
              </div>
              <div className="rounded-lg border border-[#C2DFD7] bg-[#EAF3EF] px-3.5 py-2 text-right">
                <div className="text-[10px] uppercase font-bold text-[#185C4A]">Total Score</div>
                <div className="text-sm font-bold text-[#185C4A]">{profTotalScore.toFixed(1)} / 20.0</div>
              </div>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* 4.6.1 */}
                <div className="rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] p-3.5">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-bold text-[#26332F]">4.6.1 Societies &amp; Chapters</span>
                    <span className="font-bold text-[#185C4A]">{profScores.s461} / 5.0</span>
                  </div>
                  <p className="text-[11px] text-[#78847F] mb-3">IEEE, ACM, CSI chapters and student engineering events organized.</p>
                  <input
                    type="range"
                    min="0"
                    max="5"
                    step="0.5"
                    value={profScores.s461}
                    onChange={(e) => setProfScores((prev) => ({ ...prev, s461: parseFloat(e.target.value) }))}
                    className="w-full accent-[#185C4A]"
                  />
                </div>

                {/* 4.6.2 */}
                <div className="rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] p-3.5">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-bold text-[#26332F]">4.6.2 Magazines &amp; Newsletters</span>
                    <span className="font-bold text-[#185C4A]">{profScores.s462} / 5.0</span>
                  </div>
                  <p className="text-[11px] text-[#78847F] mb-3">Publication of technical magazines, newsletters, and department digests.</p>
                  <input
                    type="range"
                    min="0"
                    max="5"
                    step="0.5"
                    value={profScores.s462}
                    onChange={(e) => setProfScores((prev) => ({ ...prev, s462: parseFloat(e.target.value) }))}
                    className="w-full accent-[#185C4A]"
                  />
                </div>

                {/* 4.6.3 */}
                <div className="rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] p-3.5">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-bold text-[#26332F]">4.6.3 Inter-Institute Events</span>
                    <span className="font-bold text-[#185C4A]">{profScores.s463} / 10.0</span>
                  </div>
                  <p className="text-[11px] text-[#78847F] mb-3">Student participation in external competitions, hackathons, and prizes won.</p>
                  <input
                    type="range"
                    min="0"
                    max="10"
                    step="0.5"
                    value={profScores.s463}
                    onChange={(e) => setProfScores((prev) => ({ ...prev, s463: parseFloat(e.target.value) }))}
                    className="w-full accent-[#185C4A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#26332F] mb-1">
                  Reviewer Notes / Evidence Justification
                </label>
                <textarea
                  rows={3}
                  value={profNotes}
                  onChange={(e) => setProfNotes(e.target.value)}
                  className="w-full rounded-lg border border-[#D1D8CD] px-3 py-2 text-xs focus:border-[#185C4A] focus:outline-hidden"
                />
              </div>
            </div>

            <div className="mt-4 flex items-center justify-end pt-4 border-t border-[#E3E7DE]">
              <button
                type="button"
                onClick={() =>
                  handleEvaluate("REQ_4_6", {
                    score_4_6_1: profScores.s461,
                    score_4_6_2: profScores.s462,
                    score_4_6_3: profScores.s463,
                    score: profTotalScore,
                    notes: profNotes,
                  })
                }
                disabled={evaluatingReq === "REQ_4_6" || !isHodUser}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#124739] disabled:opacity-50 transition-colors"
              >
                {evaluatingReq === "REQ_4_6" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                <span>Evaluate (4.6)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Evaluation Runner */}
      {activeSubTab === "eval_runner" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-[#26332F]">Evaluate Criterion 4 Requirements (150 marks)</h3>
            <p className="text-xs text-[#78847F] mt-1">
              Run the official evaluation for any Criterion 4 requirement. Results are saved automatically.
            </p>

            <div className="mt-4 divide-y divide-[#E3E7DE] border border-[#E3E7DE] rounded-lg overflow-hidden">
              {requirements
                .filter((r) => r.code.startsWith("REQ_4_"))
                .map((req) => {
                  const isRunning = evaluatingReq === req.code;
                  const res = evalResult[req.code];
                  return (
                    <div key={req.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F9FAF8]">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#185C4A]">{req.code}</span>
                          <span className="text-xs text-[#78847F]">•</span>
                          <span className="text-xs font-semibold text-[#26332F]">{req.weightage} Marks</span>
                        </div>
                        <h4 className="text-xs font-bold text-[#26332F] mt-0.5">{req.title}</h4>
                      </div>

                      <div className="flex items-center gap-3">
                        {res && (
                          <div className="flex items-center gap-1.5 text-xs font-bold">
                            <span
                              className={cn(
                                "rounded-full px-2 py-0.5 text-[10px]",
                                res.status === "PASS"
                                  ? "bg-[#EAF3EF] text-[#185C4A]"
                                  : res.status === "WARNING"
                                  ? "bg-[#FDF6E9] text-[#9A6B1A]"
                                  : "bg-[#FBEAE9] text-[#C65D55]"
                              )}
                            >
                              {res.status}
                            </span>
                            <span className="text-[#185C4A]">
                              {res.score_attained} / {res.max_score}
                            </span>
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            if (req.code === "REQ_4_1") {
                              handleEvaluate("REQ_4_1", {
                                years: enrolmentYears.map((y) => ({ N1: y.N1, N4: y.N4, N: y.N })),
                              });
                            } else if (req.code === "REQ_4_2_1") {
                              handleEvaluate("REQ_4_2_1", {
                                batches: batches.map((b) => ({
                                  batch: b.batch,
                                  cohort_size: b.A,
                                  graduates_no_backlog: b.B,
                                })),
                              });
                            } else if (req.code === "REQ_4_2_2") {
                              handleEvaluate("REQ_4_2_2", {
                                batches: batches.map((b) => ({
                                  batch: b.batch,
                                  cohort_size: b.A,
                                  graduates_stipulated: b.B + (b.withBacklog || 0),
                                })),
                              });
                            } else if (req.code === "REQ_4_3") {
                              handleEvaluate("REQ_4_3", {
                                years: apiThirdYear.map((y) => ({
                                  year: y.year,
                                  appeared: y.appeared,
                                  successful: y.successful,
                                  mean_gpa: y.meanGpa,
                                })),
                              });
                            } else if (req.code === "REQ_4_4") {
                              handleEvaluate("REQ_4_4", {
                                years: apiSecondYear.map((y) => ({
                                  year: y.year,
                                  appeared: y.appeared,
                                  successful: y.successful,
                                  mean_gpa: y.meanGpa,
                                })),
                              });
                            } else if (req.code === "REQ_4_5") {
                              handleEvaluate("REQ_4_5", {
                                years: placementYears.map((p) => ({
                                  year: p.year,
                                  x: p.X,
                                  y: p.Y,
                                  z: p.Z,
                                  N: p.N,
                                })),
                                overlap_count: overlapCount,
                                overlap_policy_configured: overlapPolicy,
                              });
                            } else if (req.code === "REQ_4_6") {
                              handleEvaluate("REQ_4_6", {
                                score_4_6_1: profScores.s461,
                                score_4_6_2: profScores.s462,
                                score_4_6_3: profScores.s463,
                                score: profTotalScore,
                                notes: profNotes,
                              });
                            }
                          }}
                          disabled={isRunning || !isHodUser}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#124739] disabled:opacity-50"
                        >
                          {isRunning ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Play className="h-3.5 w-3.5" />
                          )}
                          <span>Evaluate</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
