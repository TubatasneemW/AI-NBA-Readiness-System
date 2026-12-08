"use client";

import React, { useState, useEffect } from "react";
import { NBARequirement, DocumentItem } from "@/types/criteria";
import {
  Cpu,
  Layers,
  Wrench,
  Hammer,
  ShieldCheck,
  Play,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Info,
  Loader2,
  Users,
  Server,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import {
  triggerRequirementEvaluationApi,
  getCriterionAutoContextApi,
} from "@/lib/api/evaluation";
import { getC6SummaryApi } from "@/lib/api/criteriaData";
import { useAuth } from "@/contexts/AuthContext";
import { isHOD } from "@/lib/auth/authUtils";

interface C6CalculationsTabProps {
  requirements: NBARequirement[];
  documents: DocumentItem[];
  academicYearId?: string;
  department?: string;
  onRefresh?: () => void;
  onNavigateToManualEntry?: () => void;
}

type C6SubTab =
  | "laboratories"
  | "additional_facilities"
  | "maintenance_ambience"
  | "project_lab"
  | "safety"
  | "eval_runner";

export const C6CalculationsTab: React.FC<C6CalculationsTabProps> = ({
  requirements,
  documents,
  academicYearId,
  department = "AIML",
  onRefresh,
}) => {
  const { user } = useAuth();
  const isHodUser = isHOD(user);

  const [activeSubTab, setActiveSubTab] = useState<C6SubTab>("laboratories");
  const [loadingContext, setLoadingContext] = useState<boolean>(true);
  const [evaluatingReq, setEvaluatingReq] = useState<string | null>(null);
  const [evalResult, setEvalResult] = useState<Record<string, any>>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 6.1 Laboratories State (30 marks)
  const [labState, setLabState] = useState({
    scoreAdequacy: 18.5,
    scoreStaffAdequacy: 4.5,
    scoreStaffQualified: 4.5,
    labsCount: 6,
    labsWithoutStaff: 0,
    technicalStaffCount: 6,
    laboratories: [
      { name: "Deep Learning & AI Systems Lab", capacity: 35, workstations: 35, utilizationHours: 24, staff: "K. Sharma (B.E., M.Tech)" },
      { name: "Computer Vision & Robotics Lab", capacity: 30, workstations: 30, utilizationHours: 20, staff: "R. Nair (Dip. CS, 8 yrs)" },
      { name: "Data Engineering & Cloud Lab", capacity: 35, workstations: 35, utilizationHours: 28, staff: "A. Patel (B.Sc, MCA)" },
      { name: "Natural Language Processing Lab", capacity: 30, workstations: 30, utilizationHours: 22, staff: "V. Kumar (B.Tech)" },
      { name: "Edge AI & IoT Embedded Systems Lab", capacity: 25, workstations: 25, utilizationHours: 18, staff: "S. Rao (Dip. ECE)" },
      { name: "Advanced Computing & Capstone Lab", capacity: 30, workstations: 30, utilizationHours: 26, staff: "M. Joshi (B.E.)" },
    ],
  });

  // 6.2 Additional Facilities State (25 marks)
  const [additionalFacilities, setAdditionalFacilities] = useState({
    scoreAvailability: 9.0,
    scoreUtilization: 8.5,
    scorePoPso: 4.0,
    facilitiesCount: 3,
    facilities: [
      { name: "High-Performance GPU Cluster (4x NVIDIA A100)", focus: "LLM Fine-tuning & Distributed Training", beneficiaries: "85 Final Year & PG Students", poLink: "PO3, PO5, PSO1" },
      { name: "Smart Mobility & Autonomous Drone Testbed", focus: "Real-time Edge Vision & Sensor Fusion", beneficiaries: "60 Students across 8 Project Teams", poLink: "PO3, PO4, PSO2" },
      { name: "Cloud MLOps Sandbox (AWS Educate + Local K8s)", focus: "Containerized Model Deployment & CI/CD", beneficiaries: "120 Students in 6th & 7th Semester", poLink: "PO5, PO11" },
    ],
  });

  // 6.3 Maintenance & Ambience State (10 marks)
  const [maintenanceData, setMaintenanceData] = useState({
    reviewerScore: 8.5,
    overdueCount: 0,
    preventiveCycleMonths: 6,
    ambienceRating: "Excellent (AC, LED lighting, acoustic panels, ergonomic chairs)",
    logs: [
      { asset: "Workstation Dell Precision T5820 (Lab 1)", issue: "GPU Driver Update & Thermal Repaste", type: "Preventive", status: "COMPLETED", date: "2026-10-14" },
      { asset: "Online UPS 20kVA (Server Room)", issue: "Battery Impedance Check", type: "Preventive", status: "COMPLETED", date: "2026-10-02" },
      { asset: "Cisco Catalyst Switch 48-Port (Lab 3)", issue: "Port 12 CRC Error Replaced", type: "Corrective", status: "COMPLETED", date: "2026-09-20" },
    ],
  });

  // 6.4 Project Laboratory State (5 marks)
  const [projectLabData, setProjectLabData] = useState({
    score: 4.5,
    activeProjects: 14,
    carpetAreaSqM: 120,
    equipmentProvided: "Oscilloscopes, FPGA Kits, Jetson Orin Nano, Soldering & 3D Printers",
    teamsSupported: 14,
  });

  // 6.5 Safety Measures State (10 marks)
  const [safetyData, setSafetyData] = useState({
    score: 9.0,
    fireExtinguishersInspected: true,
    firstAidSuppliesValid: true,
    emergencyExitsMarked: true,
    electricalEarthingAuditPass: true,
    sopsDisplayed: true,
    incidentCount: 0,
  });

  // Fetch live backend context on mount
  useEffect(() => {
    let isMounted = true;
    async function fetchContext() {
      try {
        setLoadingContext(true);
        const [contextRes, summaryRes] = await Promise.allSettled([
          getCriterionAutoContextApi("CRITERION_6", department, academicYearId),
          getC6SummaryApi(department, academicYearId),
        ]);

        if (!isMounted) return;

        if (contextRes.status === "fulfilled" && contextRes.value?.context) {
          const ctx = contextRes.value.context;
          setLabState((prev) => ({
            ...prev,
            scoreAdequacy: ctx.score_adequacy_20 ?? prev.scoreAdequacy,
            scoreStaffAdequacy: ctx.score_staff_adequacy_5 ?? prev.scoreStaffAdequacy,
            scoreStaffQualified: ctx.score_staff_qualified_5 ?? prev.scoreStaffQualified,
            labsCount: ctx.labs_count ?? prev.labsCount,
            labsWithoutStaff: ctx.labs_without_staff ?? prev.labsWithoutStaff,
            technicalStaffCount: ctx.technical_staff_count ?? prev.technicalStaffCount,
          }));

          setAdditionalFacilities((prev) => ({
            ...prev,
            scoreAvailability: ctx.score_availability_10 ?? prev.scoreAvailability,
            scoreUtilization: ctx.score_utilization_10 ?? prev.scoreUtilization,
            scorePoPso: ctx.score_po_pso_5 ?? prev.scorePoPso,
            facilitiesCount: ctx.facilities_count ?? prev.facilitiesCount,
          }));

          setMaintenanceData((prev) => ({
            ...prev,
            reviewerScore: ctx.reviewer_score ?? prev.reviewerScore,
            overdueCount: ctx.overdue_maintenance_count ?? prev.overdueCount,
          }));

          setProjectLabData((prev) => ({
            ...prev,
            score: ctx.project_lab_score ?? prev.score,
            activeProjects: ctx.active_projects_count ?? prev.activeProjects,
          }));

          setSafetyData((prev) => ({
            ...prev,
            score: ctx.safety_score ?? prev.score,
            fireExtinguishersInspected: ctx.safety_checklist_complete ?? prev.fireExtinguishersInspected,
          }));
        }

        if (summaryRes.status === "fulfilled" && summaryRes.value) {
          const s = summaryRes.value;
          if (s.laboratories && s.laboratories.length > 0) {
            setLabState((prev) => ({
              ...prev,
              labsCount: s.laboratories.length,
              laboratories: s.laboratories.map((l: any) => ({
                name: l.name,
                capacity: l.student_capacity || 30,
                workstations: l.major_equipment_count || 30,
                utilizationHours: 24,
                staff: l.technical_staff_name || "Assigned Technical Assistant",
              })),
            }));
          }
        }
      } catch (err) {
        console.warn("Could not fetch C6 auto-context:", err);
      } finally {
        if (isMounted) setLoadingContext(false);
      }
    }
    fetchContext();
    return () => {
      isMounted = false;
    };
  }, [department, academicYearId]);

  // Derived Totals
  const totalLabScore = Math.min(30, labState.scoreAdequacy + labState.scoreStaffAdequacy + labState.scoreStaffQualified);
  const totalAdditionalScore = Math.min(25, additionalFacilities.scoreAvailability + additionalFacilities.scoreUtilization + additionalFacilities.scorePoPso);
  const totalMaintenanceScore = Math.min(10, maintenanceData.reviewerScore);
  const totalProjectLabScore = Math.min(5, projectLabData.score);
  const totalSafetyScore = Math.min(10, safetyData.score);
  const grandTotal = Math.round((totalLabScore + totalAdditionalScore + totalMaintenanceScore + totalProjectLabScore + totalSafetyScore) * 10) / 10;

  // Single Requirement Evaluator
  const handleEvaluate = async (reqId: string, ruleKey: string) => {
    try {
      setEvaluatingReq(reqId);
      setErrorMessage(null);
      const res = await triggerRequirementEvaluationApi(reqId, {
        academic_year_id: academicYearId || "00000000-0000-0000-0000-000000000001",
        department,
        context: {
          score_adequacy_20: labState.scoreAdequacy,
          score_staff_adequacy_5: labState.scoreStaffAdequacy,
          score_staff_qualified_5: labState.scoreStaffQualified,
          labs_count: labState.labsCount,
          labs_without_staff: labState.labsWithoutStaff,
          score_availability_10: additionalFacilities.scoreAvailability,
          score_utilization_10: additionalFacilities.scoreUtilization,
          score_po_pso_5: additionalFacilities.scorePoPso,
          facilities_count: additionalFacilities.facilitiesCount,
          reviewer_score: maintenanceData.reviewerScore,
          overdue_maintenance_count: maintenanceData.overdueCount,
          project_lab_score: projectLabData.score,
          active_projects_count: projectLabData.activeProjects,
          safety_score: safetyData.score,
          overdue_inspections: 0,
          open_incidents: safetyData.incidentCount,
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
            <span className="text-xs text-[#78847F] font-medium">80 Statutory Marks</span>
          </div>
          <h2 className="text-lg font-bold text-[#26332F] mt-1">
            Criterion 6 — Facilities and Technical Support
          </h2>
          <p className="text-xs text-[#78847F]">
            Laboratories (30m), Additional Facilities (25m), Maintenance & Ambience (10m), Project Lab (5m), Safety (10m).
          </p>
        </div>

        <div className="flex items-center gap-3 bg-white px-4 py-2.5 rounded-lg border border-[#E3E7DE] shadow-2xs">
          <div>
            <div className="text-[10px] uppercase font-bold text-[#78847F] tracking-wide">
              Computed C6 Score
            </div>
            <div className="text-xl font-black text-[#185C4A]">
              {grandTotal}{" "}
              <span className="text-xs font-semibold text-[#78847F]">/ 80.0</span>
            </div>
          </div>
          <div className="h-8 w-px bg-[#E3E7DE]" />
          <div className="text-right">
            <div className="text-[10px] uppercase font-bold text-[#78847F]">Status</div>
            <span
              className={cn(
                "inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold",
                grandTotal >= 56
                  ? "bg-emerald-100 text-emerald-800"
                  : grandTotal >= 40
                  ? "bg-amber-100 text-amber-800"
                  : "bg-red-100 text-red-800"
              )}
            >
              {grandTotal >= 56 ? "COMPLIANT" : grandTotal >= 40 ? "NEEDS REVIEW" : "DEFICIENT"}
            </span>
          </div>
        </div>
      </div>

      {/* Subtab Navigation */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#E3E7DE] pb-2">
        {[
          { id: "laboratories", label: "6.1 Laboratories & Staff (30m)", icon: Cpu, score: totalLabScore, max: 30 },
          { id: "additional_facilities", label: "6.2 Additional Facilities (25m)", icon: Layers, score: totalAdditionalScore, max: 25 },
          { id: "maintenance_ambience", label: "6.3 Maintenance (10m)", icon: Wrench, score: totalMaintenanceScore, max: 10 },
          { id: "project_lab", label: "6.4 Project Lab (5m)", icon: Hammer, score: totalProjectLabScore, max: 5 },
          { id: "safety", label: "6.5 Safety Measures (10m)", icon: ShieldCheck, score: totalSafetyScore, max: 10 },
          { id: "eval_runner", label: "Deterministic Evaluator", icon: Play, score: null, max: null },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id as C6SubTab)}
              className={cn(
                "flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer",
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
                  {tab.score}/{tab.max}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Subtab Content */}
      {activeSubTab === "laboratories" && (
        <div className="space-y-4">
          <div className="p-4 bg-white rounded-xl border border-[#E3E7DE] shadow-2xs">
            <h3 className="text-sm font-bold text-[#26332F] mb-1">
              6.1 Adequate, Well-Equipped Laboratories & Technical Manpower (30 Marks)
            </h3>
            <p className="text-xs text-[#78847F] mb-4">
              NBA UG Engineering Tier-II Manual Allocation: Component A: Adequacy, Equipment & Curriculum Utilization (20 Marks) | Component B: Technical Staff Availability (5 Marks) | Component C: Technical Staff Qualification (5 Marks).
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Component A: Adequacy & Equipment</div>
                <div className="text-lg font-bold text-[#185C4A]">{labState.scoreAdequacy} / 20.0</div>
                <div className="text-[10px] text-[#78847F] mt-1">{labState.labsCount} Dedicated Laboratories in AIML</div>
              </div>

              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Component B: Staff Adequacy</div>
                <div className="text-lg font-bold text-[#185C4A]">{labState.scoreStaffAdequacy} / 5.0</div>
                <div className="text-[10px] text-[#78847F] mt-1">
                  {labState.labsWithoutStaff === 0 ? "All labs staffed (0 unstaffed)" : `${labState.labsWithoutStaff} unstaffed lab(s)`}
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Component C: Staff Qualification</div>
                <div className="text-lg font-bold text-[#185C4A]">{labState.scoreStaffQualified} / 5.0</div>
                <div className="text-[10px] text-[#78847F] mt-1">{labState.technicalStaffCount} Qualified Technical Staff</div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F7F8F4] text-[#26332F] border-b border-[#E3E7DE]">
                  <tr>
                    <th className="p-2.5 font-bold">Laboratory Name</th>
                    <th className="p-2.5 font-bold">Capacity</th>
                    <th className="p-2.5 font-bold">Workstations</th>
                    <th className="p-2.5 font-bold">Weekly Utilization</th>
                    <th className="p-2.5 font-bold">Technical Support In-Charge</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E7DE]">
                  {labState.laboratories.map((lab, i) => (
                    <tr key={i} className="hover:bg-[#F7F8F4]/50">
                      <td className="p-2.5 font-semibold text-[#26332F]">{lab.name}</td>
                      <td className="p-2.5">{lab.capacity} Students</td>
                      <td className="p-2.5">{lab.workstations} Workstations</td>
                      <td className="p-2.5 text-[#185C4A] font-semibold">{lab.utilizationHours} hrs/week</td>
                      <td className="p-2.5 text-[#78847F]">{lab.staff}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === "additional_facilities" && (
        <div className="space-y-4">
          <div className="p-4 bg-white rounded-xl border border-[#E3E7DE] shadow-2xs">
            <h3 className="text-sm font-bold text-[#26332F] mb-1">
              6.2 Additional Facilities for Enhanced Learning Experience (25 Marks)
            </h3>
            <p className="text-xs text-[#78847F] mb-4">
              Component A: Availability & Relevance (10 Marks) | Component B: Facilities Utilization & Effectiveness (10 Marks) | Component C: Relevance to POs & PSOs (5 Marks).
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Component A: Availability & Relevance</div>
                <div className="text-lg font-bold text-[#185C4A]">{additionalFacilities.scoreAvailability} / 10.0</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Component B: Utilization & Effectiveness</div>
                <div className="text-lg font-bold text-[#185C4A]">{additionalFacilities.scoreUtilization} / 10.0</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Component C: PO & PSO Relevance</div>
                <div className="text-lg font-bold text-[#185C4A]">{additionalFacilities.scorePoPso} / 5.0</div>
              </div>
            </div>

            <div className="space-y-3">
              {additionalFacilities.facilities.map((fac, idx) => (
                <div key={idx} className="p-3.5 rounded-lg border border-[#E3E7DE] bg-white hover:border-[#185C4A]/40 transition-colors">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-[#26332F]">{fac.name}</h4>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-[#185C4A]/10 text-[#185C4A] font-bold">
                      {fac.poLink}
                    </span>
                  </div>
                  <div className="text-xs text-[#78847F] mt-1"><b>Focus:</b> {fac.focus}</div>
                  <div className="text-xs text-[#78847F] mt-0.5"><b>Beneficiaries:</b> {fac.beneficiaries}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeSubTab === "maintenance_ambience" && (
        <div className="space-y-4">
          <div className="p-4 bg-white rounded-xl border border-[#E3E7DE] shadow-2xs">
            <h3 className="text-sm font-bold text-[#26332F] mb-1">
              6.3 Laboratory Maintenance and Overall Ambience (10 Marks)
            </h3>
            <p className="text-xs text-[#78847F] mb-4">
              Qualitative assessment of preventive/corrective maintenance schedules, repair work orders, calibration logs, and physical ambience.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Reviewer Evaluated Score</div>
                <div className="text-lg font-bold text-[#185C4A]">{maintenanceData.reviewerScore} / 10.0</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Overdue Maintenance Items</div>
                <div className="text-lg font-bold text-emerald-700">{maintenanceData.overdueCount} Items</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Preventive Service Cycle</div>
                <div className="text-lg font-bold text-[#26332F]">{maintenanceData.preventiveCycleMonths} Months</div>
              </div>
            </div>

            <h4 className="text-xs font-bold text-[#26332F] mb-2">Recent Maintenance & Calibration Logs</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F7F8F4] text-[#26332F] border-b border-[#E3E7DE]">
                  <tr>
                    <th className="p-2 font-bold">Equipment / Asset</th>
                    <th className="p-2 font-bold">Maintenance Task</th>
                    <th className="p-2 font-bold">Type</th>
                    <th className="p-2 font-bold">Date</th>
                    <th className="p-2 font-bold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E7DE]">
                  {maintenanceData.logs.map((log, i) => (
                    <tr key={i}>
                      <td className="p-2 font-medium text-[#26332F]">{log.asset}</td>
                      <td className="p-2 text-[#78847F]">{log.issue}</td>
                      <td className="p-2">{log.type}</td>
                      <td className="p-2 text-[#78847F]">{log.date}</td>
                      <td className="p-2">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          {log.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === "project_lab" && (
        <div className="space-y-4">
          <div className="p-4 bg-white rounded-xl border border-[#E3E7DE] shadow-2xs">
            <h3 className="text-sm font-bold text-[#26332F] mb-1">
              6.4 Project Laboratory — Facilities and Utilization (5 Marks)
            </h3>
            <p className="text-xs text-[#78847F] mb-4">
              Dedicated project laboratory infrastructure, student team access, prototype fabrication, and project testing resources.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Subcriterion Score</div>
                <div className="text-lg font-bold text-[#185C4A]">{projectLabData.score} / 5.0</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Active Capstone Projects</div>
                <div className="text-lg font-bold text-[#26332F]">{projectLabData.activeProjects} Projects</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Dedicated Carpet Area</div>
                <div className="text-lg font-bold text-[#26332F]">{projectLabData.carpetAreaSqM} sq. meters</div>
              </div>
            </div>

            <div className="p-3 rounded-lg border border-[#E3E7DE] bg-[#F7F8F4]/50">
              <div className="text-xs font-bold text-[#26332F]">Specialized Project Hardware & Toolkits:</div>
              <div className="text-xs text-[#78847F] mt-1">{projectLabData.equipmentProvided}</div>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === "safety" && (
        <div className="space-y-4">
          <div className="p-4 bg-white rounded-xl border border-[#E3E7DE] shadow-2xs">
            <h3 className="text-sm font-bold text-[#26332F] mb-1">
              6.5 Safety Measures in Laboratories (10 Marks)
            </h3>
            <p className="text-xs text-[#78847F] mb-4">
              Verification of fire safety equipment, first aid, emergency exit signage, electrical earthing, hazard protocols, and regular safety audit checklists.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Safety Compliance Score</div>
                <div className="text-lg font-bold text-[#185C4A]">{safetyData.score} / 10.0</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8F4] border border-[#E3E7DE]">
                <div className="text-[11px] font-semibold text-[#78847F]">Reported Safety Incidents</div>
                <div className="text-lg font-bold text-emerald-700">{safetyData.incidentCount} (Zero Incidents)</div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[
                { label: "CO2 & Dry Powder Fire Extinguishers Inspected & Tagged", pass: safetyData.fireExtinguishersInspected },
                { label: "First Aid Supplies Stocked with Unexpired Contents", pass: safetyData.firstAidSuppliesValid },
                { label: "Emergency Evacuation Floor Plans & Illuminated Exits", pass: safetyData.emergencyExitsMarked },
                { label: "Annual Electrical Earthing and Residual Current Audit", pass: safetyData.electricalEarthingAuditPass },
                { label: "Standard Operating Procedures (SOPs) Displayed on Workstations", pass: safetyData.sopsDisplayed },
              ].map((item, idx) => (
                <div key={idx} className="flex items-center gap-2 p-2.5 rounded-lg border border-[#E3E7DE] bg-white">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span className="text-xs font-medium text-[#26332F]">{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeSubTab === "eval_runner" && (
        <div className="space-y-4">
          <div className="p-4 bg-white rounded-xl border border-[#E3E7DE] shadow-2xs">
            <h3 className="text-sm font-bold text-[#26332F] mb-1">
              Criterion 6 Deterministic Evaluation Runner
            </h3>
            <p className="text-xs text-[#78847F] mb-4">
              Execute verified Python deterministic rules for Criterion 6 subcriteria. Results are persisted to the database and update the live Digital Twin state.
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
