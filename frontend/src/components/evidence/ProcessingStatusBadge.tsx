import React from "react";
import { cn } from "@/lib/utils/cn";
import {
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  FileQuestion,
  Loader2,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { EvidenceVerificationStatus, ProcessingStatus } from "@/types/evidence";

interface ProcessingStatusBadgeProps {
  status: ProcessingStatus | string;
  size?: "sm" | "md";
}

export const ProcessingStatusBadge: React.FC<ProcessingStatusBadgeProps> = ({
  status,
  size = "md",
}) => {
  const normStatus = (status || "NOT UPLOADED").toUpperCase();

  let label = normStatus;
  let bgClass = "bg-[#F7F8F4] text-[#78847F] border-[#E3E7DE]";
  let Icon = FileQuestion;

  switch (normStatus) {
    case "NOT UPLOADED":
      label = "Not Uploaded";
      bgClass = "bg-[#F7F8F4] text-[#78847F] border-[#E3E7DE]";
      Icon = FileQuestion;
      break;
    case "UPLOADED":
    case "WAITING TO PROCESS":
      label = "Waiting to Process";
      bgClass = "bg-[#F0F4F2] text-[#438F83] border-[#CCE0D9]";
      Icon = Clock;
      break;
    case "PROCESSING":
      label = "Processing (OCR/RAG)";
      bgClass = "bg-[#EAF3EF] text-[#185C4A] border-[#BDD9CE]";
      Icon = Loader2;
      break;
    case "PROCESSED":
      label = "Processed";
      bgClass = "bg-[#EAF3EF] text-[#185C4A] border-[#9CC4B6]";
      Icon = CheckCircle2;
      break;
    case "PROCESSED_PARTIAL":
      label = "Processed (OCR Fallback)";
      bgClass = "bg-[#FBF4E8] text-[#D99A35] border-[#F2DDB8]";
      Icon = AlertTriangle;
      break;
    case "FAILED":
    case "PROCESSING FAILED":
      label = "Processing Failed";
      bgClass = "bg-[#F9ECEB] text-[#C65D55] border-[#F1C8C4]";
      Icon = XCircle;
      break;
    default:
      label = normStatus;
      bgClass = "bg-[#F7F8F4] text-[#78847F] border-[#E3E7DE]";
      Icon = FileQuestion;
  }

  const isSpinning = normStatus === "PROCESSING";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border font-semibold tracking-wide",
        size === "sm" ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-xs",
        bgClass
      )}
    >
      <Icon
        className={cn(
          size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5",
          isSpinning && "animate-spin"
        )}
      />
      <span>{label}</span>
    </span>
  );
};

interface VerificationStatusBadgeProps {
  status: EvidenceVerificationStatus | string;
  size?: "sm" | "md";
}

export const VerificationStatusBadge: React.FC<VerificationStatusBadgeProps> = ({
  status,
  size = "md",
}) => {
  const normStatus = (status || "NOT UPLOADED").toUpperCase();

  let label = normStatus;
  let bgClass = "bg-[#F7F8F4] text-[#78847F] border-[#E3E7DE]";
  let Icon = FileQuestion;

  switch (normStatus) {
    case "NOT UPLOADED":
      label = "Not Uploaded";
      bgClass = "bg-[#F7F8F4] text-[#78847F] border-[#E3E7DE]";
      Icon = FileQuestion;
      break;
    case "PENDING_REVIEW":
    case "NEEDS REVIEW":
    case "NEEDS_REVIEW":
      label = "Needs Review";
      bgClass = "bg-[#FBF4E8] text-[#D99A35] border-[#F2DDB8]";
      Icon = Clock;
      break;
    case "VALIDATED":
    case "VERIFIED":
      label = "Verified";
      bgClass = "bg-[#EAF3EF] text-[#185C4A] border-[#9CC4B6]";
      Icon = ShieldCheck;
      break;
    case "REJECTED":
      label = "Rejected";
      bgClass = "bg-[#F9ECEB] text-[#C65D55] border-[#F1C8C4]";
      Icon = ShieldAlert;
      break;
    default:
      label = normStatus;
      bgClass = "bg-[#F7F8F4] text-[#78847F] border-[#E3E7DE]";
      Icon = FileQuestion;
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border font-semibold tracking-wide",
        size === "sm" ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-xs",
        bgClass
      )}
    >
      <Icon className={size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5"} />
      <span>{label}</span>
    </span>
  );
};

