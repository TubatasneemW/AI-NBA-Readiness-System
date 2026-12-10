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
        <h2 className="text-xl font-bold text-[#26332F]">Settings</h2>
        <p className="text-xs text-[#78847F] mt-0.5">
          System status and connection details
        </p>
      </div>

      {/* Integration Diagnostics Card */}
      <div className="rounded-xl border border-[#E3E7DE] bg-white p-6 shadow-xs">
        <h3 className="text-sm font-bold text-[#26332F] flex items-center gap-2">
          <Server className="h-4 w-4 text-[#185C4A]" />
          <span>Connected Services</span>
        </h3>
        <p className="mt-1 text-xs text-[#78847F]">
          Services this app is currently connected to
        </p>

        <div className="mt-4 space-y-3 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] p-3">
            <div>
              <span className="font-semibold text-[#26332F]">FastAPI Core Backend</span>
              <p className="text-[11px] text-[#78847F]">Main data & evaluation service</p>
            </div>
            <code className="rounded bg-white px-2.5 py-1 font-mono text-[11px] text-[#185C4A] border border-[#E3E7DE]">
              {apiBase}
            </code>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] p-3">
            <div>
              <span className="font-semibold text-[#26332F]">AI Assistant Service</span>
              <p className="text-[11px] text-[#78847F]">Document analysis and gap suggestions (read-only)</p>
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
          title="Adjust Evaluation Settings"
          description="Change passing thresholds and scoring weights when NBA rules are updated."
          phase="Coming soon"
          backendStatusNote="Evaluation rules are managed by the system administrator."
        />

        <ComingSoonSection
          title="Data Backups"
          description="Download a backup of all your data or schedule automatic backups."
          phase="Coming soon"
          backendStatusNote="Backup support is being prepared."
        />
      </div>
    </div>
  );
}
