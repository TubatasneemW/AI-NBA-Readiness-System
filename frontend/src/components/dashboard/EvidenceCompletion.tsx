import React from "react";
import { FileCheck, FileClock, FileQuestion, Layers } from "lucide-react";
import { DataCompletenessSummary } from "@/types/digitalTwin";

interface EvidenceCompletionProps {
  dataCompleteness?: DataCompletenessSummary;
}

export const EvidenceCompletion: React.FC<EvidenceCompletionProps> = ({
  dataCompleteness,
}) => {
  const uploaded = dataCompleteness?.uploaded_documents_count ?? 0;
  const validated = dataCompleteness?.validated_documents_count ?? 0;
  const pendingReview = Math.max(0, uploaded - validated);
  // Benchmark targets: an accredited department typically maintains ~40 core proof documents across C3-C6
  const targetDocuments = 40;
  const missingEvidence = Math.max(0, targetDocuments - uploaded);
  const completionPercentage = Math.min(100, Math.round((validated / targetDocuments) * 100));

  return (
    <div className="rounded-xl border border-[#E3E7DE] bg-white p-6 shadow-xs">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-[#26332F]">Evidence Document Completion</h3>
          <p className="mt-0.5 text-xs text-[#78847F]">
            Audit verification status of uploaded documentary evidence across all criteria
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-lg font-bold text-[#185C4A]">{completionPercentage}%</span>
          <span className="text-xs text-[#78847F]">of baseline target</span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-[#EAEFEA]">
        <div
          className="h-full rounded-full bg-[#185C4A] transition-all duration-500"
          style={{ width: `${completionPercentage}%` }}
        />
      </div>

      {/* Metric Cards */}
      <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] p-3">
          <div className="flex items-center gap-2 text-xs text-[#78847F]">
            <Layers className="h-4 w-4 text-[#438F83]" />
            <span>Total Uploaded</span>
          </div>
          <div className="mt-1 text-lg font-bold text-[#26332F]">{uploaded}</div>
        </div>

        <div className="rounded-lg border border-[#C2DFD7] bg-[#EAF3EF] p-3">
          <div className="flex items-center gap-2 text-xs text-[#185C4A]">
            <FileCheck className="h-4 w-4 text-[#185C4A]" />
            <span className="font-semibold">Verified Proofs</span>
          </div>
          <div className="mt-1 text-lg font-bold text-[#185C4A]">{validated}</div>
        </div>

        <div className="rounded-lg border border-[#F4E1BE] bg-[#FDF6E9] p-3">
          <div className="flex items-center gap-2 text-xs text-[#9A6B1A]">
            <FileClock className="h-4 w-4 text-[#D99A35]" />
            <span className="font-semibold">Pending Review</span>
          </div>
          <div className="mt-1 text-lg font-bold text-[#9A6B1A]">{pendingReview}</div>
        </div>

        <div className="rounded-lg border border-[#F2C7C4] bg-[#FBEAE9] p-3">
          <div className="flex items-center gap-2 text-xs text-[#C65D55]">
            <FileQuestion className="h-4 w-4 text-[#C65D55]" />
            <span className="font-semibold">Missing Gap Target</span>
          </div>
          <div className="mt-1 text-lg font-bold text-[#C65D55]">{missingEvidence}</div>
        </div>
      </div>
    </div>
  );
};

