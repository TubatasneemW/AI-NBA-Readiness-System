import React from "react";
import { CheckCircle2, AlertTriangle, HelpCircle, XCircle } from "lucide-react";
import { OverallReadiness } from "@/types/digitalTwin";

interface EvaluationStatusCardProps {
  overall?: OverallReadiness;
}

export const EvaluationStatusCard: React.FC<EvaluationStatusCardProps> = ({ overall }) => {
  const total = overall?.total_requirements ?? 0;
  const passed = overall?.passed_requirements ?? 0;
  const warning = overall?.warning_requirements ?? 0;
  const failed = overall?.failed_requirements ?? 0;
  const unevaluated = overall?.unevaluated_requirements ?? (total - (passed + warning + failed));

  const items = [
    {
      label: "Passed Criteria Requirements",
      count: passed,
      icon: <CheckCircle2 className="h-4 w-4 text-[#185C4A]" />,
      desc: "Fully meet deterministic compliance rules",
      bg: "bg-[#EAF3EF]",
      border: "border-[#C2DFD7]",
      text: "text-[#185C4A]",
    },
    {
      label: "Requirements with Warnings",
      count: warning,
      icon: <AlertTriangle className="h-4 w-4 text-[#D99A35]" />,
      desc: "Borderline thresholds or partial evidence linked",
      bg: "bg-[#FDF6E9]",
      border: "border-[#F4E1BE]",
      text: "text-[#9A6B1A]",
    },
    {
      label: "Requirements Requiring Action (Failed)",
      count: failed,
      icon: <XCircle className="h-4 w-4 text-[#C65D55]" />,
      desc: "Fail benchmark or critical data missing",
      bg: "bg-[#FBEAE9]",
      border: "border-[#F2C7C4]",
      text: "text-[#C65D55]",
    },
    {
      label: "Pending Evaluation Execution",
      count: Math.max(0, unevaluated),
      icon: <HelpCircle className="h-4 w-4 text-[#78847F]" />,
      desc: "No deterministic rule run executed yet",
      bg: "bg-[#F7F8F4]",
      border: "border-[#E3E7DE]",
      text: "text-[#78847F]",
    },
  ];

  return (
    <div className="rounded-xl border border-[#E3E7DE] bg-white p-6 shadow-xs">
      <h3 className="text-sm font-bold text-[#26332F]">Deterministic Evaluation Status</h3>
      <p className="mt-0.5 text-xs text-[#78847F]">
        Automated rule execution results across 36 subcriteria requirements
      </p>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {items.map((item, idx) => (
          <div
            key={idx}
            className={`flex flex-col justify-between rounded-lg border p-4 ${item.bg} ${item.border}`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#26332F]">{item.label}</span>
              {item.icon}
            </div>
            <div className={`mt-3 text-2xl font-bold ${item.text}`}>{item.count}</div>
            <p className="mt-1 text-[11px] text-[#78847F] leading-snug">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

