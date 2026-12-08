"use client";

import React from "react";
import { ComingSoonSection } from "@/components/common/ComingSoonSection";
import { Server } from "lucide-react";

export default function SettingsPage() {
  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
  const aiBase = process.env.NEXT_PUBLIC_AI_SERVICE_URL || "http://localhost:8001";

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl font-bold text-[#26332F]">System Configuration & Settings</h2>
        <p className="text-xs text-[#78847F] mt-0.5">
          Backend API endpoints, NBA deterministic rule parameters, and integration diagnostics
        </p>
      </div>

      {/* Integration Diagnostics Card */}
      <div className="rounded-xl border border-[#E3E7DE] bg-white p-6 shadow-xs">
        <h3 className="text-sm font-bold text-[#26332F] flex items-center gap-2">
          <Server className="h-4 w-4 text-[#185C4A]" />
          <span>Active Backend Service Endpoints</span>
        </h3>
        <p className="mt-1 text-xs text-[#78847F]">
          Connected services configured via client-side environment variables
        </p>

        <div className="mt-4 space-y-3 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] p-3">
            <div>
              <span className="font-semibold text-[#26332F]">FastAPI Core Backend</span>
              <p className="text-[11px] text-[#78847F]">REST APIs, PostgreSQL ORM, Deterministic Rules</p>
            </div>
            <code className="rounded bg-white px-2.5 py-1 font-mono text-[11px] text-[#185C4A] border border-[#E3E7DE]">
              {apiBase}
            </code>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] p-3">
            <div>
              <span className="font-semibold text-[#26332F]">AI & RAG Advisory Service</span>
              <p className="text-[11px] text-[#78847F]">Document embedding, gap advisory (Read-Only)</p>
            </div>
            <code className="rounded bg-white px-2.5 py-1 font-mono text-[11px] text-[#438F83] border border-[#E3E7DE]">
              {aiBase}
            </code>
          </div>
        </div>
      </div>

      {/* Rule Tuning and Backups */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ComingSoonSection
          title="Deterministic Rule Threshold Tuning"
          description="Configuration interface to adjust passing thresholds, SFR ratios, and rubric weights as per revised NBA accreditation cycles."
          phase="Phase 2 Feature"
          backendStatusNote="Deterministic rules are currently configured in backend/app/business_rules."
        />

        <ComingSoonSection
          title="Automated PostgreSQL & Evidence Backups"
          description="Initiate manual system snapshots or configure scheduled cron jobs to export encrypted audit trail dumps."
          phase="Phase 2 Feature"
          backendStatusNote="Backend endpoints /api/v1/backups ready for UI hooking in Phase 2."
        />
      </div>
    </div>
  );
}
