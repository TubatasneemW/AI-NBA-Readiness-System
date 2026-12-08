"use client";

import React from "react";
import { useAuth } from "@/contexts/AuthContext";
import { StatusBadge } from "@/components/common/StatusBadge";
import { formatDateTime } from "@/lib/utils/formatting";
import {
  Mail,
  BadgeCheck,
  Calendar,
  Shield,
  Phone,
} from "lucide-react";

export default function ProfilePage() {
  const { user } = useAuth();
  const profile = user?.faculty_profile;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl font-bold text-[#26332F]">Faculty Account Profile</h2>
        <p className="text-xs text-[#78847F] mt-0.5">
          Academic credentials, department affiliation, and NBA inspection access roles
        </p>
      </div>

      {/* Main Profile Card */}
      <div className="rounded-xl border border-[#E3E7DE] bg-white p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#185C4A] text-2xl font-bold text-white shadow-sm">
            {profile?.full_name?.charAt(0) || user?.email?.charAt(0) || "U"}
          </div>

          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-bold text-[#26332F]">
                {profile?.full_name || "Faculty Member"}
              </h3>
              <StatusBadge status={user?.status || "ACTIVE"} size="sm" />
            </div>

            <p className="text-xs text-[#438F83] font-semibold mt-0.5">
              {profile?.designation || "Faculty Member"} • {profile?.department || "Department of AIML"}
            </p>

            <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-[#78847F]">
              <span className="flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-[#438F83]" />
                {user?.email}
              </span>
              <span className="flex items-center gap-1.5">
                <BadgeCheck className="h-3.5 w-3.5 text-[#438F83]" />
                ID: <strong>{profile?.faculty_id || "AIML-FAC"}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Details Grid */}
        <div className="mt-6 border-t border-[#E3E7DE] pt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] p-3.5">
            <div className="flex items-center gap-2 text-[#78847F]">
              <Shield className="h-4 w-4 text-[#185C4A]" />
              <span className="font-semibold uppercase tracking-wider text-[10px]">
                Assigned RBAC Roles
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {user?.roles?.map((role) => (
                <span
                  key={role}
                  className="rounded bg-[#EAF3EF] px-2 py-0.5 font-bold text-[#185C4A] text-[11px] border border-[#C2DFD7]"
                >
                  {role}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] p-3.5">
            <div className="flex items-center gap-2 text-[#78847F]">
              <Phone className="h-4 w-4 text-[#185C4A]" />
              <span className="font-semibold uppercase tracking-wider text-[10px]">
                Official Contact
              </span>
            </div>
            <div className="mt-2 text-xs font-semibold text-[#26332F]">
              {profile?.contact_number || "Not Registered"}
            </div>
          </div>

          <div className="rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] p-3.5">
            <div className="flex items-center gap-2 text-[#78847F]">
              <Calendar className="h-4 w-4 text-[#185C4A]" />
              <span className="font-semibold uppercase tracking-wider text-[10px]">
                Registered Timestamp
              </span>
            </div>
            <div className="mt-2 text-xs font-semibold text-[#26332F]">
              {formatDateTime(user?.created_at)}
            </div>
          </div>

          <div className="rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] p-3.5">
            <div className="flex items-center gap-2 text-[#78847F]">
              <Calendar className="h-4 w-4 text-[#185C4A]" />
              <span className="font-semibold uppercase tracking-wider text-[10px]">
                Last Login Event
              </span>
            </div>
            <div className="mt-2 text-xs font-semibold text-[#26332F]">
              {formatDateTime(user?.last_login)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
