"use client";

import React from "react";
import {
  FileText,
  UploadCloud,
  Edit3,
  FolderOpen,
  Calendar,
  Layers,
} from "lucide-react";
import { EvidenceCategorySummary } from "@/types/evidence";
import {
  ProcessingStatusBadge,
  VerificationStatusBadge,
} from "./ProcessingStatusBadge";
import { formatDateTime } from "@/lib/utils/formatting";

interface EvidenceCategoryCardProps {
  category: EvidenceCategorySummary;
  onUploadClick: (category: EvidenceCategorySummary) => void;
  onManualEntryClick: (category: EvidenceCategorySummary) => void;
  onViewDocumentsClick: (category: EvidenceCategorySummary) => void;
}

export const EvidenceCategoryCard: React.FC<EvidenceCategoryCardProps> = ({
  category,
  onUploadClick,
  onManualEntryClick,
  onViewDocumentsClick,
}) => {
  return (
    <div className="flex flex-col justify-between rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs transition-all hover:border-[#BDD9CE] hover:shadow-sm">
      {/* Top Header */}
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EAF3EF] text-[#185C4A]">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-[#26332F] leading-tight">
                {category.title}
              </h4>
              <p className="mt-0.5 text-[11px] font-mono text-[#438F83]">
                {category.mappedRequirementCodes.join(" • ")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 rounded-full bg-[#F7F8F4] border border-[#E3E7DE] px-2.5 py-0.5 text-[11px] font-bold text-[#26332F]">
            <Layers className="h-3 w-3 text-[#78847F]" />
            <span>{category.fileCount} file{category.fileCount !== 1 ? "s" : ""}</span>
          </div>
        </div>

        <p className="mt-3 text-xs text-[#78847F] line-clamp-2 leading-relaxed">
          {category.shortDescription}
        </p>

        {/* Status Indicators Grid */}
        <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg bg-[#F7F8F4] p-2.5 border border-[#E3E7DE]">
          <div>
            <div className="text-[10px] uppercase font-bold tracking-wider text-[#78847F] mb-1">
              Processing Status
            </div>
            <ProcessingStatusBadge status={category.processingStatus} size="sm" />
          </div>

          <div>
            <div className="text-[10px] uppercase font-bold tracking-wider text-[#78847F] mb-1">
              Evidence Status
            </div>
            <VerificationStatusBadge
              status={category.verificationStatus}
              size="sm"
            />
          </div>
        </div>

        {/* Last updated */}
        <div className="mt-3 flex items-center gap-1.5 text-[11px] text-[#78847F]">
          <Calendar className="h-3 w-3 shrink-0" />
          <span>
            Updated:{" "}
            <strong className="text-[#26332F]">
              {category.lastUpdated
                ? formatDateTime(category.lastUpdated)
                : "Not uploaded"}
            </strong>
          </span>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-5 grid grid-cols-3 gap-2 border-t border-[#E3E7DE] pt-3">
        <button
          type="button"
          onClick={() => onUploadClick(category)}
          className="flex items-center justify-center gap-1 rounded-lg bg-[#185C4A] py-1.5 px-2 text-[11px] font-semibold text-white hover:bg-[#144D3E] shadow-xs transition-colors"
          title="Upload evidentiary documents"
        >
          <UploadCloud className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">Upload</span>
        </button>

        <button
          type="button"
          onClick={() => onManualEntryClick(category)}
          disabled={!category.manualEntrySupported}
          className="flex items-center justify-center gap-1 rounded-lg border border-[#D1D8CD] bg-white py-1.5 px-2 text-[11px] font-semibold text-[#26332F] hover:bg-[#F7F8F4] hover:border-[#185C4A] disabled:opacity-40 transition-colors"
          title="Enter curriculum data manually"
        >
          <Edit3 className="h-3.5 w-3.5 shrink-0 text-[#438F83]" />
          <span className="truncate">Manual</span>
        </button>

        <button
          type="button"
          onClick={() => onViewDocumentsClick(category)}
          className="flex items-center justify-center gap-1 rounded-lg border border-[#D1D8CD] bg-white py-1.5 px-2 text-[11px] font-semibold text-[#26332F] hover:bg-[#F7F8F4] transition-colors"
          title="View uploaded files"
        >
          <FolderOpen className="h-3.5 w-3.5 shrink-0 text-[#78847F]" />
          <span className="truncate">Files</span>
        </button>
      </div>
    </div>
  );
};

