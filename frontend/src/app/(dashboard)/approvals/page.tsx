"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { isHOD } from "@/lib/auth/authUtils";
import { getPendingUsersApi, approveUserApi, rejectUserApi } from "@/lib/api/users";
import { User } from "@/types/auth";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { formatDateTime } from "@/lib/utils/formatting";
import { getErrorMessage } from "@/lib/api/client";
import {
  UserCheck,
  UserX,
  Clock,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Building2,
  Mail,
  BadgeCheck,
} from "lucide-react";

export default function ApprovalsPage() {
  const { user } = useAuth();
  const [pendingUsers, setPendingUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const userIsHod = isHOD(user);

  const loadPending = useCallback(async () => {
    if (!userIsHod) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await getPendingUsersApi();
      setPendingUsers(data);
    } catch (err) {
      setErrorMsg(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [userIsHod]);

  useEffect(() => {
    loadPending();
  }, [loadPending]);

  const handleApprove = async (userId: string) => {
    setActionLoading(userId);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await approveUserApi(userId);
      setSuccessMsg("Faculty account approved successfully and granted active access.");
      setPendingUsers((prev) => prev.filter((u) => u.id !== userId));
    } catch (err) {
      setErrorMsg(getErrorMessage(err));
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (userId: string) => {
    if (!confirm("Are you sure you want to reject this faculty registration request?")) {
      return;
    }
    setActionLoading(userId);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await rejectUserApi(userId);
      setSuccessMsg("Faculty registration request has been rejected.");
      setPendingUsers((prev) => prev.filter((u) => u.id !== userId));
    } catch (err) {
      setErrorMsg(getErrorMessage(err));
    } finally {
      setActionLoading(null);
    }
  };

  if (!userIsHod) {
    return (
      <div className="rounded-xl border border-[#F2C7C4] bg-[#FFFBFB] p-8 text-center max-w-lg mx-auto mt-12">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FBEAE9] text-[#C65D55]">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h3 className="mt-3 text-base font-bold text-[#26332F]">Access Restricted</h3>
        <p className="mt-2 text-xs text-[#78847F] leading-relaxed">
          Faculty registration review and approval privileges are restricted to Head of Department (HOD) and Administrator accounts.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-[#26332F]">Faculty Registration Approvals</h2>
          <p className="text-xs text-[#78847F] mt-0.5">
            Review and authorize newly registered department faculty before audit portal access
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-[#F4E1BE] bg-[#FDF6E9] px-3 py-1.5 text-xs text-[#9A6B1A] font-semibold">
          <Clock className="h-4 w-4" />
          <span>{pendingUsers.length} Pending Review</span>
        </div>
      </div>

      {successMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-[#C2DFD7] bg-[#EAF3EF] p-3 text-xs text-[#185C4A]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-[#F2C7C4] bg-[#FBEAE9] p-3 text-xs text-[#C65D55]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="py-12 flex justify-center">
          <LoadingSpinner label="Fetching pending registrations..." size="lg" />
        </div>
      ) : pendingUsers.length === 0 ? (
        <div className="rounded-xl border border-[#E3E7DE] bg-white p-12 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EAF3EF] text-[#185C4A]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-sm font-bold text-[#26332F]">
            No Pending Faculty Registrations
          </h3>
          <p className="mt-1 text-xs text-[#78847F] max-w-sm mx-auto">
            All department faculty registrations have been reviewed and processed.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pendingUsers.map((pUser) => {
            const profile = pUser.faculty_profile;
            const isProcessing = actionLoading === pUser.id;

            return (
              <div
                key={pUser.id}
                className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold text-[#26332F]">
                        {profile?.full_name || "Faculty Applicant"}
                      </h4>
                      <div className="text-xs text-[#438F83] font-semibold">
                        {profile?.designation || "Assistant Professor"}
                      </div>
                    </div>
                    <span className="rounded-full bg-[#FDF6E9] px-2 py-0.5 text-[10px] font-bold text-[#9A6B1A] border border-[#F4E1BE]">
                      PENDING
                    </span>
                  </div>

                  <div className="mt-4 space-y-1.5 text-xs text-[#78847F] border-t border-[#F1F3ED] pt-3">
                    <div className="flex items-center gap-2">
                      <Mail className="h-3.5 w-3.5 text-[#438F83]" />
                      <span>{pUser.email}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <BadgeCheck className="h-3.5 w-3.5 text-[#438F83]" />
                      <span>Faculty ID: <strong>{profile?.faculty_id || "N/A"}</strong></span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Building2 className="h-3.5 w-3.5 text-[#438F83]" />
                      <span>{profile?.department || "Department of AIML"}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-[#9EABA5]">
                      <Clock className="h-3.5 w-3.5" />
                      <span>Submitted: {formatDateTime(pUser.created_at)}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-end gap-2 border-t border-[#E3E7DE] pt-3">
                  <button
                    type="button"
                    onClick={() => handleReject(pUser.id)}
                    disabled={isProcessing}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#F2C7C4] bg-[#FFFBFB] px-3 py-1.5 text-xs font-semibold text-[#C65D55] hover:bg-[#FBEAE9] disabled:opacity-50 transition-colors"
                  >
                    <UserX className="h-3.5 w-3.5" />
                    <span>Reject</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApprove(pUser.id)}
                    disabled={isProcessing}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[#124739] disabled:opacity-50 transition-colors"
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    <span>{isProcessing ? "Approving..." : "Approve & Activate"}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

