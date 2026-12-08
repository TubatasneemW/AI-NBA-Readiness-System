"use client";

import React from "react";
import { AlertCircle } from "lucide-react";

interface CriterionMetricsSectionProps {
  criterionCode: string;
  department?: string;
  academicYearId?: string;
  onNavigateToEvidence?: () => void;
}

export const CriterionMetricsSection: React.FC<CriterionMetricsSectionProps> = ({
  criterionCode,
}) => {
  if (criterionCode === "CRITERION_4") {
    return (
      <div className="space-y-6">
        <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-[#EAF3EF] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#185C4A]">
              Criterion 4: Students&apos; Performance
            </span>
            <span className="text-xs text-[#78847F]">•</span>
            <span className="text-xs font-semibold text-[#185C4A]">120 Marks Total</span>
          </div>
          <h3 className="mt-1 text-base font-bold text-[#26332F]">
            Cohort Progression and Academic Indices
          </h3>
          <p className="text-xs text-[#78847F]">
            Audit metrics for admissions enrolment ratio, graduation success rates, placement percentage, and professional student chapters.
          </p>
        </div>

        {/* C4 KPI Overview */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#78847F] block">
              Enrolment Ratio (REQ_4_1)
            </span>
            <div className="mt-2 text-2xl font-bold text-[#185C4A]">100%</div>
            <p className="mt-1 text-[11px] text-[#78847F]">
              60 admitted / 60 sanctioned intake
            </p>
          </div>

          <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#78847F] block">
              Success Rate (REQ_4_2)
            </span>
            <div className="mt-2 text-2xl font-bold text-[#26332F]">Pending Data</div>
            <p className="mt-1 text-[11px] text-[#78847F]">
              Requires 3 graduating batches
            </p>
          </div>

          <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#78847F] block">
              Placement / Higher Ed (REQ_4_6)
            </span>
            <div className="mt-2 text-2xl font-bold text-[#D99A35]">Under Audit</div>
            <p className="mt-1 text-[11px] text-[#78847F]">
              Placement records verification required
            </p>
          </div>

          <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#78847F] block">
              Professional Activities (REQ_4_7)
            </span>
            <div className="mt-2 text-2xl font-bold text-[#185C4A]">Active</div>
            <p className="mt-1 text-[11px] text-[#78847F]">
              IEEE / ACM Student Chapter documentation
            </p>
          </div>
        </div>

        {/* Empty state notice */}
        <div className="rounded-xl border border-[#D1D8CD] bg-[#F7F8F4] p-5">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 shrink-0 text-[#78847F] mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#26332F]">
                Institutional Data Collection: Criterion 4
              </h4>
              <p className="text-xs text-[#26332F] leading-relaxed">
                Criterion 4 evaluations require three consecutive graduation cohorts. You can test deterministic evaluation rules in the <strong>Deterministic Evaluation</strong> tab using the pre-configured single-year AIML testing dataset.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (criterionCode === "CRITERION_5") {
    return (
      <div className="space-y-6">
        <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-[#EAF3EF] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#185C4A]">
              Criterion 5: Faculty Information
            </span>
            <span className="text-xs text-[#78847F]">•</span>
            <span className="text-xs font-semibold text-[#185C4A]">100 Marks Total</span>
          </div>
          <h3 className="mt-1 text-base font-bold text-[#26332F]">
            Faculty Cadre, Qualifications, and Student-Faculty Ratio
          </h3>
          <p className="text-xs text-[#78847F]">
            Tier-I benchmark: Student-to-Faculty Ratio (SFR) &le; 15:1, Cadre proportion (1 Professor : 2 Associate : 6 Assistant), and Faculty Qualification Index (FQI).
          </p>
        </div>

        {/* C5 KPI Overview */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#78847F] block">
              Student-Faculty Ratio (REQ_5_1)
            </span>
            <div className="mt-2 text-2xl font-bold text-[#185C4A]">15.0 : 1</div>
            <p className="mt-1 text-[11px] text-[#185C4A] font-semibold">
              Tier-I Compliant (30/30 Marks)
            </p>
          </div>

          <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#78847F] block">
              Cadre Proportion (REQ_5_3)
            </span>
            <div className="mt-2 text-2xl font-bold text-[#26332F]">1 : 2 : 9</div>
            <p className="mt-1 text-[11px] text-[#78847F]">
              1 Prof, 2 Assoc, 9 Asst Profs
            </p>
          </div>

          <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#78847F] block">
              Faculty with Ph.D. (REQ_5_2)
            </span>
            <div className="mt-2 text-2xl font-bold text-[#185C4A]">58.3%</div>
            <p className="mt-1 text-[11px] text-[#78847F]">
              7 Ph.D. holders of 12 regular faculty
            </p>
          </div>

          <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#78847F] block">
              Faculty Retention (REQ_5_5)
            </span>
            <div className="mt-2 text-2xl font-bold text-[#185C4A]">&gt; 90%</div>
            <p className="mt-1 text-[11px] text-[#78847F]">
              Over 4-year cumulative period
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-[#D1D8CD] bg-[#F7F8F4] p-5">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 shrink-0 text-[#78847F] mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#26332F]">
                Institutional Data Collection: Criterion 5
              </h4>
              <p className="text-xs text-[#26332F] leading-relaxed">
                Faculty profile and qualification records from <code className="font-mono text-[#185C4A]">faculty_profiles</code> are aggregated into deterministic context models. You can execute official rule evaluation in the <strong>Deterministic Evaluation</strong> tab.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (criterionCode === "CRITERION_6") {
    return (
      <div className="space-y-6">
        <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-[#EAF3EF] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#185C4A]">
              Criterion 6: Faculty Contributions
            </span>
            <span className="text-xs text-[#78847F]">•</span>
            <span className="text-xs font-semibold text-[#185C4A]">120 Marks Total</span>
          </div>
          <h3 className="mt-1 text-base font-bold text-[#26332F]">
            Research, Development, Consultancy, and Professional Development
          </h3>
          <p className="text-xs text-[#78847F]">
            Evaluates sponsored research funding, indexed journal publications (SCI/Scopus), patents published/granted, FDP participation, and MOOCs development.
          </p>
        </div>

        {/* C6 KPI Overview */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#78847F] block">
              Publications (REQ_6_2_1)
            </span>
            <div className="mt-2 text-2xl font-bold text-[#185C4A]">Indexed</div>
            <p className="mt-1 text-[11px] text-[#78847F]">
              SCI / Scopus faculty papers
            </p>
          </div>

          <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#78847F] block">
              Research Funding (REQ_6_2_3)
            </span>
            <div className="mt-2 text-2xl font-bold text-[#26332F]">Verified</div>
            <p className="mt-1 text-[11px] text-[#78847F]">
              Sponsored research projects
            </p>
          </div>

          <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#78847F] block">
              Patents / IPR
            </span>
            <div className="mt-2 text-2xl font-bold text-[#185C4A]">Recorded</div>
            <p className="mt-1 text-[11px] text-[#78847F]">
              Published & granted patent filings
            </p>
          </div>

          <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#78847F] block">
              FDP Participation (REQ_6_1_2_2)
            </span>
            <div className="mt-2 text-2xl font-bold text-[#185C4A]">100%</div>
            <p className="mt-1 text-[11px] text-[#78847F]">
              Faculty annual training attendance
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-[#D1D8CD] bg-[#F7F8F4] p-5">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 shrink-0 text-[#78847F] mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#26332F]">
                Institutional Data Collection: Criterion 6
              </h4>
              <p className="text-xs text-[#26332F] leading-relaxed">
                Faculty research contributions from <code className="font-mono text-[#185C4A]">faculty_publications</code>, <code className="font-mono text-[#185C4A]">faculty_patents</code>, and <code className="font-mono text-[#185C4A]">faculty_consultancy</code> feed the deterministic evaluation engine. Check individual requirements in the <strong>Deterministic Evaluation</strong> tab.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
