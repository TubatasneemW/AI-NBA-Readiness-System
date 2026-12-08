"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { FloatingChatbot } from "@/components/chatbot/FloatingChatbot";
import { Clock, LogOut } from "lucide-react";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, isLoading, isAuthenticated, isPending, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login");
    }
  }, [user, isLoading, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F7F8F4] flex items-center justify-center">
        <LoadingSpinner label="Authenticating session and loading institutional twin..." size="lg" />
      </div>
    );
  }

  // Pending faculty guard
  if (isPending) {
    return (
      <div className="min-h-screen bg-[#F7F8F4] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-[#F4E1BE] bg-white p-8 shadow-md text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FDF6E9] text-[#D99A35]">
            <Clock className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-[#26332F]">
            Account Pending HOD Approval
          </h2>
          <p className="mt-2 text-xs text-[#78847F] leading-relaxed">
            Your faculty registration for <strong>Department of AIML</strong> is currently in{" "}
            <span className="font-semibold text-[#9A6B1A]">PENDING</span> status. To protect confidential academic audit records, access to the dashboard is held until your Department HOD approves your account.
          </p>
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-2 rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] px-4 py-2 text-xs font-semibold text-[#26332F] hover:bg-[#EAEFEA]"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated && !user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#F7F8F4]">
      {/* Persistent Forest-Green Sidebar */}
      <Sidebar />

      {/* Main Workspace Area (offset by sidebar width 64 = 16rem = 256px) */}
      <div className="flex flex-1 flex-col pl-64 min-h-screen">
        <Header />
        <main className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto space-y-6">
          {children}
        </main>
      </div>

      {/* Persistent Floating RAG-Powered AI Chatbot */}
      <FloatingChatbot />
    </div>
  );
}

