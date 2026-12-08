import React from "react";
import { cn } from "@/lib/utils/cn";

export type StatusVariant =
  | "PASS"
  | "WARNING"
  | "FAIL"
  | "NOT_APPLICABLE"
  | "NEEDS_RULE_CLARIFICATION"
  | "UNEVALUATED"
  | "ACTIVE"
  | "PENDING"
  | "REJECTED"
  | "DISABLED"
  | "IDENTIFIED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "HIGH"
  | "MEDIUM"
  | "LOW";

interface StatusBadgeProps {
  status: StatusVariant | string;
  size?: "sm" | "md" | "lg";
  className?: string;
  label?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  size = "md",
  className,
  label,
}) => {
  const norm = (status || "").toUpperCase();

  const getStyle = () => {
    switch (norm) {
      case "PASS":
      case "ACTIVE":
      case "COMPLETED":
        return "bg-[#EAF3EF] text-[#185C4A] border-[#C2DFD7]";
      case "WARNING":
      case "PENDING":
      case "IN_PROGRESS":
      case "MEDIUM":
        return "bg-[#FDF6E9] text-[#9A6B1A] border-[#F4E1BE]";
      case "FAIL":
      case "REJECTED":
      case "DISABLED":
      case "HIGH":
        return "bg-[#FBEAE9] text-[#C65D55] border-[#F2C7C4]";
      case "NOT_APPLICABLE":
      case "LOW":
        return "bg-[#EFEFEF] text-[#616B67] border-[#D8DDD9]";
      case "NEEDS_RULE_CLARIFICATION":
        return "bg-[#E7F3F1] text-[#31776C] border-[#B9DCD6]";
      case "UNEVALUATED":
      default:
        return "bg-[#F1F3ED] text-[#78847F] border-[#D9DFD5]";
    }
  };

  const getLabel = () => {
    if (label) return label;
    switch (norm) {
      case "PASS":
        return "Pass";
      case "WARNING":
        return "Warning";
      case "FAIL":
        return "Fail";
      case "NOT_APPLICABLE":
        return "N/A";
      case "NEEDS_RULE_CLARIFICATION":
        return "Rule Clarification";
      case "UNEVALUATED":
        return "Not Evaluated";
      case "ACTIVE":
        return "Active";
      case "PENDING":
        return "Pending Approval";
      case "REJECTED":
        return "Rejected";
      case "DISABLED":
        return "Disabled";
      case "IDENTIFIED":
        return "Identified";
      case "IN_PROGRESS":
        return "In Progress";
      case "COMPLETED":
        return "Completed";
      default:
        return status;
    }
  };

  const sizeStyles = {
    sm: "px-2 py-0.5 text-xs font-medium",
    md: "px-2.5 py-1 text-xs font-semibold",
    lg: "px-3 py-1.5 text-sm font-semibold",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border tracking-wide uppercase",
        sizeStyles[size],
        getStyle(),
        className
      )}
    >
      <span
        className={cn("h-1.5 w-1.5 rounded-full", {
          "bg-[#185C4A]": norm === "PASS" || norm === "ACTIVE" || norm === "COMPLETED",
          "bg-[#D99A35]": norm === "WARNING" || norm === "PENDING" || norm === "IN_PROGRESS" || norm === "MEDIUM",
          "bg-[#C65D55]": norm === "FAIL" || norm === "REJECTED" || norm === "DISABLED" || norm === "HIGH",
          "bg-[#78847F]": norm === "NOT_APPLICABLE" || norm === "UNEVALUATED" || norm === "LOW",
          "bg-[#438F83]": norm === "NEEDS_RULE_CLARIFICATION",
        })}
      />
      {getLabel()}
    </span>
  );
};

