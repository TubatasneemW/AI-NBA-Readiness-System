import React from "react";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface NBADisclaimerProps {
  className?: string;
  compact?: boolean;
}

export const NBADisclaimer: React.FC<NBADisclaimerProps> = ({
  className,
  compact = false,
}) => {
  if (compact) {
    return (
      <div
        className={cn(
          "flex items-center gap-2 text-xs text-[#78847F] bg-[#F1F3ED] px-3 py-1.5 rounded-md border border-[#E3E7DE]",
          className
        )}
      >
        <Info className="h-3.5 w-3.5 text-[#438F83] shrink-0" />
        <span>
          <strong>Note:</strong> These are internal readiness estimates, not an official NBA score.
        </span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex items-start gap-3 p-3.5 rounded-lg border border-[#E3E7DE] bg-[#F8FAF7] text-[#26332F]",
        className
      )}
    >
      <div className="p-1 rounded-md bg-[#EAF3EF] text-[#185C4A] shrink-0 mt-0.5">
        <Info className="h-4 w-4" />
      </div>
      <div className="text-xs leading-relaxed text-[#78847F]">
        <span className="font-semibold text-[#26332F]">
          Disclaimer:
        </span>{" "}
        The scores and percentages shown here are internal estimates based on your uploaded evidence and department records. They are meant to help you prepare — they are not an official NBA accreditation result.
      </div>
    </div>
  );
};

