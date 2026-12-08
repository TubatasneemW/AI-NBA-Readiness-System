"use client";

import React, { useState, useEffect } from "react";
import { NBARequirement, DocumentItem } from "@/types/criteria";
import {
  Users,
  Award,
  Layers,
  Clock,
  ShieldCheck,
  Play,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Info,
  Loader2,
  Sparkles,
  BookOpen,
  DollarSign,
  Briefcase,
  FileText,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import {
  triggerRequirementEvaluationApi,
  getCriterionAutoContextApi,
} from "@/lib/api/evaluation";
import { getC5SummaryApi } from "@/lib/api/criteriaData";
import { useAuth } from "@/contexts/AuthContext";
import { isHOD } from "@/lib/auth/authUtils";

interface C5CalculationsTabProps {
  requirements: NBARequirement[];
  documents: DocumentItem[];
  academicYearId?: string;
  department?: string;
  onRefresh?: () => void;
  onNavigateToManualEntry?: () => void;
}

type C5SubTab =
  | "sfr"
  | "cadre"
  | "fqi"
  | "retention"
  | "innovations"
  | "fdp"
  | "rnd"
  | "fpads"
  | "visiting"
  | "eval_runner";

export const C5CalculationsTab: React.FC<C5CalculationsTabProps> = ({
  requirements,
  documents,
  academicYearId,
  department = "AIML",
  onRefresh,
}) => {
  const { user } = useAuth();
  const isHodUser = isHOD(user);

  const [activeSubTab, setActiveSubTab] = useState<C5SubTab>("sfr");
  const [loadingContext, setLoadingContext] = useState<boolean>(true);
  const [evaluatingReq, setEvaluatingReq] = useState<string | null>(null);
  const [evalResult, setEvalResult] = useState<Record<string, any>>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 5.1 SFR State (20 marks)
  const [sfrYears, setSfrYears] = useState([
    { year: "CAY (2026-27)", S: 300, TF: 20 },
    { year: "CAYm1 (2025-26)", S: 300, TF: 19 },
    { year: "CAYm2 (2024-25)", S: 300, TF: 18 },
  ]);

  // 5.2 Cadre Proportion State (20 marks)
  const [cadreData, setCadreData] = useState({
    AF1: 2, // Professors
    AF2: 4, // Associate Professors
    AF3: 14, // Assistant Professors
    RF: 15.0, // Required faculty = S / 20
    S: 300,
  });

  // 5.3 Faculty Qualification State (25 marks)
  const [fqiData, setFqiData] = useState({
    X: 8, // PhD holders
    Y: 12, // MTech/ME holders
    S: 300,
    RF: 15.0,
  });

  // 5.4 Faculty Retention State (25 marks)
  const [retentionData, setRetentionData] = useState({
    baseCohort: 18,
    retainedCount: 16,
    retentionPct: 88.9,
  });

  // 5.5 Innovations in Teaching/Learning (20 marks)
  const [innovationsData, setInnovationsData] = useState({
    scoreWebsite: 4.0, // max 4
    scorePeerReview: 3.5, // max 4
    scoreReproducible: 2.0, // max 2
    scorePedagogy: 8.5, // max 10
    innovationsCount: 6,
  });

  // 5.6 FDP / STTP (15 marks)
  const [fdpData, setFdpData] = useState({
    annualScores: [14.4, 13.8, 15.0],
    sumPoints: 48.0,
    rf: 15.0,
  });

  // 5.7 Research and Development (30 marks)
  const [rndData, setRndData] = useState({
    scorePub: 5.5, // max 6.0
    scorePhd: 3.5, // max 4.0
    sponsoredFundingLakhs: 24.5, // >20L gives 5
    scoreDev: 8.5, // max 10.0
    consultancyLakhs: 14.2, // >10L gives 5
  });

  // 5.8 FPADS (30 marks)
  const [fpadsData, setFpadsData] = useState({
    scoreSystem: 9.0, // max 10
    scoreImplementation: 18.0, // max 20
  });

  // 5.9 Visiting Faculty (10 marks)
  const [visitingData, setVisitingData] = useState({
    provisionExists: true,
    yearlyHours: [52.0, 50.0, 48.0],
  });

  // Fetch backend context on mount
  useEffect(() => {
    let isMounted = true;
    async function fetchContext() {
      try {
        setLoadingContext(true);
        const [contextRes, summaryRes] = await Promise.allSettled([
          getCriterionAutoContextApi("CRITERION_5", department, academicYearId),
          getC5SummaryApi(department, academicYearId),
        ]);

        if (!isMounted) return;

        if (contextRes.status === "fulfilled" && contextRes.value?.context) {
          const ctx = contextRes.value.context;
          if (ctx.years && Array.isArray(ctx.years) && ctx.years.length > 0) {
            setSfrYears(
              ctx.years.map((y: any, i: number) => ({
                year: y.year || `CAYm${i}`,
                S: Number(y.S) || 300,
                TF: Number(y.TF) || 18,
              }))
            );
          }
          if (ctx.AF1 !== undefined) {
            setCadreData({
              AF1: Number(ctx.AF1) || 2,
              AF2: Number(ctx.AF2) || 4,
              AF3: Number(ctx.AF3) || 14,
              RF: Number(ctx.RF) || 15.0,
              S: Number(ctx.S) || 300,
            });
          }
          if (ctx.X !== undefined || ctx.Y !== undefined) {
            setFqiData({
              X: Number(ctx.X) || 8,
              Y: Number(ctx.Y) || 12,
              S: Number(ctx.S) || 300,
              RF: Number(ctx.RF) || 15.0,
            });
          }
          if (ctx.retention_pct !== undefined) {
            setRetentionData({
              baseCohort: Number(ctx.base_cohort_count) || 18,
              retainedCount: Number(ctx.retained_count) || 16,
              retentionPct: Number(ctx.retention_pct) || 88.9,
            });
          }
          if (ctx.sponsored_funding_lakhs !== undefined) {
            setRndData((prev) => ({
              ...prev,
              sponsoredFundingLakhs: Number(ctx.sponsored_funding_lakhs) || prev.sponsoredFundingLakhs,
              consultancyLakhs: Number(ctx.consultancy_lakhs) || prev.consultancyLakhs,
              scorePub: Number(ctx.score_5_7_1_pub) || prev.scorePub,
              scorePhd: Number(ctx.score_5_7_1_phd) || prev.scorePhd,
              scoreDev: Number(ctx.score_5_7_3_dev) || prev.scoreDev,
            }));
          }
        }
      } catch (err) {
        console.warn("Could not fetch C5 auto-context:", err);
      } finally {
        if (isMounted) setLoadingContext(false);
      }
    }
    fetchContext();
    return () => {
      isMounted = false;
    };
  }, [department, academicYearId]);

  // Tier-II Deterministic Derived Calculations
  // 5.1 SFR Score (20m)
  const avgSFR =
    sfrYears.reduce((acc, curr) => acc + curr.S / (curr.TF || 1), 0) / sfrYears.length;
  const sfrScore =
    avgSFR <= 15.0 ? 20.0 : avgSFR <= 17.0 ? 18.0 : avgSFR <= 19.0 ? 16.0 : avgSFR <= 21.0 ? 14.0 : avgSFR <= 23.0 ? 12.0 : avgSFR <= 25.0 ? 10.0 : 0.0;

  // 5.2 Cadre Proportion Score (20m)
  const rf1 = cadreData.RF / 9.0;
  const rf2 = (cadreData.RF * 2.0) / 9.0;
  const rf3 = (cadreData.RF * 6.0) / 9.0;
  const cadreScore =
    cadreData.AF1 === 0 && cadreData.AF2 === 0
      ? 0.0
      : Math.min(
        20.0,
        Math.round(
          (cadreData.AF1 / rf1 + (cadreData.AF2 * 0.6) / rf2 + (cadreData.AF3 * 0.4) / rf3) * 10.0 * 10
        ) / 10
      );

  // 5.3 Faculty Qualification FQ (25m)
  const rawFQ = 2.5 * ((10.0 * fqiData.X + 4.0 * fqiData.Y) / (fqiData.RF || 15.0));
  const fqScore = Math.min(25.0, Math.round(rawFQ * 10) / 10);

  // 5.4 Retention Score (25m)
  const retScore =
    retentionData.retentionPct >= 90.0
      ? 25.0
      : retentionData.retentionPct >= 75.0
        ? 20.0
        : retentionData.retentionPct >= 60.0
          ? 15.0
          : retentionData.retentionPct >= 50.0
            ? 10.0
            : 0.0;

  // 5.5 Innovations Score (20m)
  const innovationsScore = Math.min(
    20.0,
    innovationsData.scoreWebsite +
    innovationsData.scorePeerReview +
    innovationsData.scoreReproducible +
    innovationsData.scorePedagogy
  );

  // 5.6 FDP Score (15m)
  const fdpScore = Math.min(
    15.0,
    Math.round(
      (fdpData.annualScores.reduce((a, b) => a + b, 0) / fdpData.annualScores.length) * 10
    ) / 10
  );

  // 5.7 R&D Score (30m)
  const s572 =
    rndData.sponsoredFundingLakhs > 20
      ? 5.0
      : rndData.sponsoredFundingLakhs >= 16
        ? 4.0
        : rndData.sponsoredFundingLakhs >= 12
          ? 3.0
          : rndData.sponsoredFundingLakhs >= 8
            ? 2.0
            : rndData.sponsoredFundingLakhs >= 4
              ? 1.0
              : 0.0;
  const s574 =
    rndData.consultancyLakhs > 10
      ? 5.0
      : rndData.consultancyLakhs >= 8
        ? 4.0
        : rndData.consultancyLakhs >= 6
          ? 3.0
          : rndData.consultancyLakhs >= 4
            ? 2.0
            : rndData.consultancyLakhs >= 2
              ? 1.0
              : 0.0;
  const rndScore = Math.min(
    30.0,
    Math.round((rndData.scorePub + rndData.scorePhd + s572 + rndData.scoreDev + s574) * 10) / 10
  );

  // 5.8 FPADS Score (30m)
  const fpadsScore = Math.min(30.0, fpadsData.scoreSystem + fpadsData.scoreImplementation);

  // 5.9 Visiting Faculty Score (10m)
  const qualYears = visitingData.yearlyHours.filter((h) => h >= 50.0).length;
  const visitingScore = Math.min(
    10.0,
    (visitingData.provisionExists ? 1.0 : 0.0) + Math.min(9.0, qualYears * 3.0)
  );

  const grandTotal = Math.round(
    (sfrScore + cadreScore + fqScore + retScore + innovationsScore + fdpScore + rndScore + fpadsScore + visitingScore) * 10
  ) / 10;

  // Single Requirement Evaluator
  const handleEvaluate = async (reqId: string, ruleKey: string) => {
    try {
      setEvaluatingReq(reqId);
      setErrorMessage(null);
      const res = await triggerRequirementEvaluationApi(reqId, {
        academic_year_id: academicYearId || "00000000-0000-0000-0000-000000000001",
        department,
        context: {
          years: sfrYears,
          AF1: cadreData.AF1,
          AF2: cadreData.AF2,
          AF3: cadreData.AF3,
          RF: cadreData.RF,
          X: fqiData.X,
          Y: fqiData.Y,
          F: fqiData.RF,
          retention_pct: retentionData.retentionPct,
          base_cohort_count: retentionData.baseCohort,
          retained_count: retentionData.retainedCount,
          score_website: innovationsData.scoreWebsite,
          score_peer_review: innovationsData.scorePeerReview,
          score_reproducible: innovationsData.scoreReproducible,
          score_pedagogy: innovationsData.scorePedagogy,
          years_fdp: fdpData.annualScores.map((s) => ({ sum_points: s * 2.5, RF: fdpData.rf })),
          score_5_7_1_pub: rndData.scorePub,
          score_5_7_1_phd: rndData.scorePhd,
          sponsored_funding_lakhs: rndData.sponsoredFundingLakhs,
          score_5_7_3_dev: rndData.scoreDev,
          consultancy_lakhs: rndData.consultancyLakhs,
          score_system_10: fpadsData.scoreSystem,
          score_implementation_20: fpadsData.scoreImplementation,
          provision_exists: visitingData.provisionExists,
          yearly_hours: visitingData.yearlyHours,
        },
      });
      setEvalResult((prev) => ({ ...prev, [reqId]: res }));
      if (onRefresh) onRefresh();
    } catch (err: any) {
      setErrorMessage(err?.response?.data?.detail || "Evaluation execution failed.");
    } finally {
      setEvaluatingReq(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner with Total Marks & Tier-II Citation */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between p-4 rounded-xl bg-gradient-to-r from-[#185C4A]/10 via-[#438F83]/10 to-[#F7F8F4] border border-[#185C4A]/20 gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold tracking-wide uppercase bg-[#185C4A] text-white">
              NBA Tier-II SAR (Jan 2025)
            </span>
            <span className="text-xs text-[#78847F] font-medium">200 Statutory Marks</span>
          </div>
          <h2 className="text-lg font-bold text-[#26332F] mt-1">
            Criterion 5 — Faculty Information and Contributions
          </h2>
          <p className="text-xs text-[#78847F]">
            SFR (20m), Cadre (20m), Qualification (25m), Retention (25m), Innovations (20m), FDP (15m), R&D (30m), FPADS (30m), Visiting Faculty (10m).
          </p>
        </div>

        <div className="flex items-center gap-3 bg-white px-4 py-2.5 rounded-lg border border-[#E3E7DE] shadow-2xs">
          <div>
            <div className="text-[10px] uppercase font-bold text-[#78847F] tracking-wide">
              Computed C5 Score
            </div>
            <div className="text-xl font-black text-[#185C4A]">
              {grandTotal}{" "}
              <span className="text-xs font-semibold text-[#78847F]">/ 200.0</span>
            </div>
          </div>
          <div className="h-8 w-px bg-[#E3E7DE]" />
          <div className="text-right">
            <div className="text-[10px] uppercase font-bold text-[#78847F]">Status</div>
            <span
              className={cn(
                "inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold",
                grandTotal >= 140
                  ? "bg-emerald-100 text-emerald-800"
                  : grandTotal >= 100
                    ? "bg-amber-100 text-amber-800"
                    : "bg-red-100 text-red-800"
              )}
            >
              {grandTotal >= 140 ? "COMPLIANT" : grandTotal >= 100 ? "NEEDS REVIEW" : "DEFICIENT"}
            </span>
          </div>
        </div>
      </div>

      {/* Subtab Navigation */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#E3E7DE] pb-2">
        {[
          { id: "sfr", label: "5.1 SFR (20m)", icon: Users, score: sfrScore, max: 20 },
          { id: "cadre", label: "5.2 Cadre (20m)", icon: Layers, score: cadreScore, max: 20 },
          { id: "fqi", label: "5.3 Qualification (25m)", icon: Award, score: fqScore, max: 25 },
          { id: "retention", label: "5.4 Retention (25m)", icon: ShieldCheck, score: retScore, max: 25 },
          { id: "innovations", label: "5.5 Innovations (20m)", icon: Sparkles, score: innovationsScore, max: 20 },
          { id: "fdp", label: "5.6 FDP/Training (15m)", icon: BookOpen, score: fdpScore, max: 15 },
          { id: "rnd", label: "5.7 R&D (30m)", icon: DollarSign, score: rndScore, max: 30 },
          { id: "fpads", label: "5.8 FPADS (30m)", icon: FileText, score: fpadsScore, max: 30 },
          { id: "visiting", label: "5.9 Visiting Faculty (10m)", icon: Clock, score: visitingScore, max: 10 },
          { id: "eval_runner", label: "Deterministic Evaluator", icon: Play, score: null, max: null },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id as C5SubTab)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                isActive
                  ? "bg-[#185C4A] text-white shadow-2xs"
                  : "bg-white text-[#26332F] hover:bg-[#F7F8F4] border border-[#E3E7DE]"
              )}
            >
              <Icon className={cn("h-3.5 w-3.5", isActive ? "text-white" : "text-[#185C4A]")} />
              <span>{tab.label}</span>
              {tab.score !== null && (
                <span
                  className={cn(
                    "ml-1 px-1.5 py-0.2 rounded text-[10px] font-bold",
                    isActive ? "bg-white/20 text-white" : "bg-[#185C4A]/10 text-[#185C4A]"
                  )}
                >
                  {tab.score}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Subtab Content */}
      {activeSubTab === "sfr" && (
        <div className="space-y-4">
          <div className="p-4 bg-white rounded-xl border border-[#E3E7DE] shadow-2xs">
            <h3 className="text-sm font-bold text-[#26332F] mb-1">
              5.1 Student-Faculty Ratio (20 Marks)
            </h3>
            <p className="text-xs text-[#78847F] mb-4">
              Tier-II Non-Linear Scoring Bands: &le;15:1 &rarr; 20m, &le;17:1 &rarr; 18m, &le;19:1 &rarr; 16m, &le;21:1 &rarr; 14m, &le;23:1 &rarr; 12m, &le;25:1 &rarr; 10m, &gt;25:1 &rarr; 0m.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">3-Year Rolling Average SFR</div>
                <div className="text-xl font-black text-[#185C4A]">{avgSFR.toFixed(2)}:1</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Computed Score</div>
                <div className="text-xl font-black text-[#185C4A]">{sfrScore} / 20.0</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Band Compliance</div>
                <div className="text-sm font-bold text-emerald-700 mt-1">
                  {avgSFR <= 15 ? "Full Marks (<=15:1)" : avgSFR <= 25 ? "Qualifying Band" : "Deficient (>25:1)"}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F7F8F4] text-[#26332F] border-b border-[#E3E7DE]">
                  <tr>
                    <th className="p-2 font-bold">Academic Year</th>
                    <th className="p-2 font-bold">Enrolled Students (S)</th>
                    <th className="p-2 font-bold">Regular Faculty (TF)</th>
                    <th className="p-2 font-bold">Annual SFR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E7DE]">
                  {sfrYears.map((row, i) => (
                    <tr key={i}>
                      <td className="p-2 font-semibold text-[#26332F]">{row.year}</td>
                      <td className="p-2">{row.S}</td>
                      <td className="p-2">{row.TF}</td>
                      <td className="p-2 font-bold text-[#185C4A]">{(row.S / row.TF).toFixed(2)}:1</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === "cadre" && (
        <div className="space-y-4">
          <div className="p-4 bg-white rounded-xl border border-[#E3E7DE] shadow-2xs">
            <h3 className="text-sm font-bold text-[#26332F] mb-1">
              5.2 Faculty Cadre Proportion (20 Marks)
            </h3>
            <p className="text-xs text-[#78847F] mb-4">
              AICTE Cadre Norms (1:2:6). Formula: [AF1/RF1 + (AF2&times;0.6)/RF2 + (AF3&times;0.4)/RF3] &times; 10. Zero Marks if AF1=0 and AF2=0.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Professors (AF1)</div>
                <div className="text-lg font-bold text-[#185C4A]">{cadreData.AF1} <span className="text-xs text-[#78847F]">req: {rf1.toFixed(1)}</span></div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Assoc. Professors (AF2)</div>
                <div className="text-lg font-bold text-[#185C4A]">{cadreData.AF2} <span className="text-xs text-[#78847F]">req: {rf2.toFixed(1)}</span></div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Asst. Professors (AF3)</div>
                <div className="text-lg font-bold text-[#185C4A]">{cadreData.AF3} <span className="text-xs text-[#78847F]">req: {rf3.toFixed(1)}</span></div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Cadre Score</div>
                <div className="text-xl font-black text-[#185C4A]">{cadreScore} / 20.0</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === "fqi" && (
        <div className="space-y-4">
          <div className="p-4 bg-white rounded-xl border border-[#E3E7DE] shadow-2xs">
            <h3 className="text-sm font-bold text-[#26332F] mb-1">
              5.3 Faculty Qualification (25 Marks)
            </h3>
            <p className="text-xs text-[#78847F] mb-4">
              Formula: FQ = min(25, 2.5 &times; [(10X + 4Y) / F]), where X is Ph.D. holders, Y is M.Tech holders, and F is required faculty (S/20).
            </p>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Ph.D. Holders (X)</div>
                <div className="text-lg font-bold text-[#185C4A]">{fqiData.X} Faculty</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">M.Tech Holders (Y)</div>
                <div className="text-lg font-bold text-[#185C4A]">{fqiData.Y} Faculty</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Required Faculty (F)</div>
                <div className="text-lg font-bold text-[#26332F]">{fqiData.RF}</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Computed FQ Score</div>
                <div className="text-xl font-black text-[#185C4A]">{fqScore} / 25.0</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === "retention" && (
        <div className="space-y-4">
          <div className="p-4 bg-white rounded-xl border border-[#E3E7DE] shadow-2xs">
            <h3 className="text-sm font-bold text-[#26332F] mb-1">
              5.4 Faculty Retention (25 Marks)
            </h3>
            <p className="text-xs text-[#78847F] mb-4">
              Retention rate from base cohort CAYm2: &ge;90% &rarr; 25m, &ge;75% &rarr; 20m, &ge;60% &rarr; 15m, &ge;50% &rarr; 10m, &lt;50% &rarr; 0m.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Base Cohort (CAYm2)</div>
                <div className="text-lg font-bold text-[#26332F]">{retentionData.baseCohort} Faculty</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Retained Faculty</div>
                <div className="text-lg font-bold text-[#185C4A]">{retentionData.retainedCount} ({retentionData.retentionPct.toFixed(1)}%)</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Retention Score</div>
                <div className="text-xl font-black text-[#185C4A]">{retScore} / 25.0</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === "innovations" && (
        <div className="space-y-4">
          <div className="p-4 bg-white rounded-xl border border-[#E3E7DE] shadow-2xs">
            <h3 className="text-sm font-bold text-[#26332F] mb-1">
              5.5 Innovations by Faculty in Teaching & Learning (20 Marks)
            </h3>
            <p className="text-xs text-[#78847F] mb-4">
              Component breakdown: Web Availability (4) + Peer Review (4) + Reproducible (2) + Pedagogy/Critique (10).
            </p>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Web Availability</div>
                <div className="text-lg font-bold text-[#185C4A]">{innovationsData.scoreWebsite} / 4.0</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Peer Review</div>
                <div className="text-lg font-bold text-[#185C4A]">{innovationsData.scorePeerReview} / 4.0</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Reproducible</div>
                <div className="text-lg font-bold text-[#185C4A]">{innovationsData.scoreReproducible} / 2.0</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Pedagogy & Critique</div>
                <div className="text-lg font-bold text-[#185C4A]">{innovationsData.scorePedagogy} / 10.0</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === "fdp" && (
        <div className="space-y-4">
          <div className="p-4 bg-white rounded-xl border border-[#E3E7DE] shadow-2xs">
            <h3 className="text-sm font-bold text-[#26332F] mb-1">
              5.6 Faculty Participation in FDP/Training/STTP (15 Marks)
            </h3>
            <p className="text-xs text-[#78847F] mb-4">
              Annual score = (3 &times; Sum) / (0.5 &times; RF); 3-year average capped at 15 marks.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">3-Year Annual Scores</div>
                <div className="text-sm font-bold text-[#26332F] mt-1">{fdpData.annualScores.join(", ")}</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Computed FDP Score</div>
                <div className="text-xl font-black text-[#185C4A]">{fdpScore} / 15.0</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Required Faculty (RF)</div>
                <div className="text-lg font-bold text-[#26332F]">{fdpData.rf}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === "rnd" && (
        <div className="space-y-4">
          <div className="p-4 bg-white rounded-xl border border-[#E3E7DE] shadow-2xs">
            <h3 className="text-sm font-bold text-[#26332F] mb-1">
              5.7 Research and Development (30 Marks)
            </h3>
            <p className="text-xs text-[#78847F] mb-4">
              5.7.1 Academic Research (10: pub 6 + PhD 4) + 5.7.2 Sponsored (&gt;20L=5) + 5.7.3 Dev (10) + 5.7.4 Consultancy (&gt;10L=5).
            </p>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">5.7.1 Academic (Pub + PhD)</div>
                <div className="text-lg font-bold text-[#185C4A]">{(rndData.scorePub + rndData.scorePhd).toFixed(1)} / 10.0</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">5.7.2 Sponsored ({rndData.sponsoredFundingLakhs}L)</div>
                <div className="text-lg font-bold text-[#185C4A]">{s572} / 5.0</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">5.7.3 Dev Activities</div>
                <div className="text-lg font-bold text-[#185C4A]">{rndData.scoreDev} / 10.0</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">5.7.4 Consultancy ({rndData.consultancyLakhs}L)</div>
                <div className="text-lg font-bold text-[#185C4A]">{s574} / 5.0</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === "fpads" && (
        <div className="space-y-4">
          <div className="p-4 bg-white rounded-xl border border-[#E3E7DE] shadow-2xs">
            <h3 className="text-sm font-bold text-[#26332F] mb-1">
              5.8 Faculty Appraisal & Development System (FPADS) (30 Marks)
            </h3>
            <p className="text-xs text-[#78847F] mb-4">
              Component 1: Defined System (10 Marks) | Component 2: Implementation & Effectiveness (20 Marks).
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Defined Framework</div>
                <div className="text-lg font-bold text-[#185C4A]">{fpadsData.scoreSystem} / 10.0</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Implementation & Effectiveness</div>
                <div className="text-lg font-bold text-[#185C4A]">{fpadsData.scoreImplementation} / 20.0</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Total FPADS Score</div>
                <div className="text-xl font-black text-[#185C4A]">{fpadsScore} / 30.0</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === "visiting" && (
        <div className="space-y-4">
          <div className="p-4 bg-white rounded-xl border border-[#E3E7DE] shadow-2xs">
            <h3 className="text-sm font-bold text-[#26332F] mb-1">
              5.9 Visiting / Adjunct / Emeritus Faculty (10 Marks)
            </h3>
            <p className="text-xs text-[#78847F] mb-4">
              Provision (1 Mark) + 3 marks/year for &ge;50 interaction hours (9 Marks over 3 years).
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Provision in Place</div>
                <div className="text-lg font-bold text-emerald-700">{visitingData.provisionExists ? "Yes (1.0m)" : "No"}</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Interaction Hours (&ge;50h Target)</div>
                <div className="text-sm font-bold text-[#26332F] mt-1">{visitingData.yearlyHours.join("h, ")}h</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Computed Score</div>
                <div className="text-xl font-black text-[#185C4A]">{visitingScore} / 10.0</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === "eval_runner" && (
        <div className="space-y-4">
          <div className="p-4 bg-white rounded-xl border border-[#E3E7DE] shadow-2xs">
            <h3 className="text-sm font-bold text-[#26332F] mb-1">
              Criterion 5 Deterministic Evaluation Runner
            </h3>
            <p className="text-xs text-[#78847F] mb-4">
              Trigger exact Tier-II evaluation rules for all 9 Criterion 5 subcriteria.
            </p>

            {errorMessage && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="space-y-2.5">
              {requirements
                .filter((r) => r.is_active)
                .map((req) => {
                  const result = evalResult[req.id];
                  const isEvaluating = evaluatingReq === req.id;
                  return (
                    <div
                      key={req.id}
                      className="p-3.5 rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] flex flex-col md:flex-row items-start md:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#185C4A]/10 text-[#185C4A]">
                            {req.code}
                          </span>
                          <span className="text-xs font-bold text-[#26332F]">{req.title}</span>
                          <span className="text-xs text-[#78847F]">({req.weightage} Marks)</span>
                        </div>
                        <div className="text-[11px] text-[#78847F] mt-1 font-mono">
                          Rule: {req.evaluation_rule_key}
                        </div>
                        {result && (
                          <div className="mt-2 text-xs font-semibold flex items-center gap-2">
                            <span
                              className={cn(
                                "px-2 py-0.5 rounded text-[10px] font-bold",
                                result.status === "PASS"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : result.status === "WARNING"
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-red-100 text-red-800"
                              )}
                            >
                              {result.status}
                            </span>
                            <span>Score Attained: {result.score_attained} / {result.max_score}</span>
                          </div>
                        )}
                      </div>

                      <button
                        onClick={() => handleEvaluate(req.id, req.evaluation_rule_key)}
                        disabled={isEvaluating}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#185C4A] text-white text-xs font-bold hover:bg-[#124739] disabled:opacity-50 transition-colors cursor-pointer shrink-0"
                      >
                        {isEvaluating ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            <span>Evaluating...</span>
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5" />
                            <span>Run Rule Evaluation</span>
                          </>
                        )}
                      </button>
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
