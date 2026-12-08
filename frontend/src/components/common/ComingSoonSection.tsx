import React from "react";
import { Clock, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface ComingSoonSectionProps {
  title: string;
  description: string;
  phase?: string;
  backendStatusNote?: string;
  className?: string;
}

export const ComingSoonSection: React.FC<ComingSoonSectionProps> = ({
  title,
  description,
  phase = "Phase 2 Implementation",
  backendStatusNote,
  className,
}) => {
  return (
    <div
      className={cn(
        "rounded-lg border border-dashed border-[#D1D8CD] bg-[#FAFAF8] p-6 text-center",
        className
      )}
    >
      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#EAF3EF] text-[#185C4A]">
        <Clock className="h-5 w-5" />
      </div>
      <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#EAEFEA] px-3 py-0.5 text-[11px] font-semibold text-[#185C4A] uppercase tracking-wider">
        {phase}
      </div>
      <h4 className="mt-2 text-sm font-semibold text-[#26332F]">{title}</h4>
      <p className="mt-1 text-xs text-[#78847F] max-w-md mx-auto leading-relaxed">
        {description}
      </p>
      {backendStatusNote && (
        <div className="mt-4 inline-flex items-center gap-1.5 rounded bg-[#FBF3E8] px-3 py-1.5 text-xs text-[#9A6B1A] border border-[#F4E1BE]">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
          <span>{backendStatusNote}</span>
        </div>
      )}
    </div>
  );
};

