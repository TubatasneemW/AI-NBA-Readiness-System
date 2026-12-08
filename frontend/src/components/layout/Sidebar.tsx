"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  GraduationCap,
  ChevronDown,
  ChevronRight,
  Bell,
  User,
  Settings,
  LogOut,
  UserCheck,
  Building2,
  FileText,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { isHOD } from "@/lib/auth/authUtils";
import { cn } from "@/lib/utils/cn";

export const Sidebar: React.FC = () => {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [criteriaOpen, setCriteriaOpen] = useState(
    pathname.startsWith("/criteria")
  );

  const userIsHod = isHOD(user);

  const criteriaItems = [
    {
      code: "C3",
      name: "Teaching-Learning & Assessment",
      href: "/criteria/c3",
      marks: "120M",
    },
    {
      code: "C4",
      name: "Students' Performance",
      href: "/criteria/c4",
      marks: "120M",
    },
    {
      code: "C5",
      name: "Faculty Information",
      href: "/criteria/c5",
      marks: "100M",
    },
    {
      code: "C6",
      name: "Faculty Contributions",
      href: "/criteria/c6",
      marks: "120M",
    },
  ];

  return (
    <aside className="fixed left-0 top-0 bottom-0 z-40 flex w-64 flex-col bg-[#185C4A] text-white shadow-xl">
      {/* Brand & Institution Header */}
      <div className="flex h-16 items-center gap-3 border-b border-[#21735D] px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-md bg-white/10 text-white font-bold ring-1 ring-white/20">
          <GraduationCap className="h-5 w-5 text-emerald-200" />
        </div>
        <div className="flex flex-col">
          <span className="text-sm font-bold tracking-tight text-white">
            NBA Twin Readiness
          </span>
          <span className="text-[10px] font-medium tracking-wide text-emerald-200/80 uppercase">
            Accreditation Portal
          </span>
        </div>
      </div>

      {/* Department & Academic Year Badge */}
      <div className="bg-[#13493B] px-5 py-2.5 border-b border-[#21735D]">
        <div className="flex items-center gap-2">
          <Building2 className="h-3.5 w-3.5 text-emerald-300" />
          <span className="text-xs font-semibold text-white">Dept. of AIML</span>
        </div>
        <div className="mt-0.5 text-[11px] text-emerald-200/70 pl-5.5">
          AY 2026–2027 • Tier-I UG
        </div>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {/* Dashboard */}
        <Link
          href="/dashboard"
          className={cn(
            "flex items-center gap-3 rounded-md px-3 py-2 text-xs font-medium transition-colors",
            pathname === "/dashboard"
              ? "bg-[#21735D] text-white shadow-sm font-semibold"
              : "text-white/85 hover:bg-white/10 hover:text-white"
          )}
        >
          <LayoutDashboard className="h-4 w-4" />
          <span>Dashboard</span>
        </Link>

        {/* Expandable Criteria Section */}
        <div>
          <button
            type="button"
            onClick={() => setCriteriaOpen((prev) => !prev)}
            className={cn(
              "flex w-full items-center justify-between rounded-md px-3 py-2 text-xs font-medium transition-colors",
              pathname.startsWith("/criteria")
                ? "bg-[#1B6451] text-white font-semibold"
                : "text-white/85 hover:bg-white/10 hover:text-white"
            )}
          >
            <div className="flex items-center gap-3">
              <FileText className="h-4 w-4" />
              <span>Criteria Workspace</span>
            </div>
            {criteriaOpen ? (
              <ChevronDown className="h-3.5 w-3.5 text-emerald-300" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 text-emerald-300" />
            )}
          </button>

          {criteriaOpen && (
            <div className="mt-1 ml-4 space-y-0.5 border-l border-emerald-500/30 pl-3">
              {criteriaItems.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.code}
                    href={item.href}
                    className={cn(
                      "flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs transition-colors",
                      isActive
                        ? "bg-[#21735D] text-white font-semibold"
                        : "text-white/75 hover:bg-white/10 hover:text-white"
                    )}
                  >
                    <span className="truncate">
                      <strong className="mr-1.5 text-emerald-200">{item.code}:</strong>
                      {item.name}
                    </span>
                    <span className="text-[10px] text-emerald-300/80 font-mono">
                      {item.marks}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Virtual NBA Inspection Simulator */}
        <Link
          href="/virtual-inspection"
          className={cn(
            "flex items-center gap-3 rounded-md px-3 py-2 text-xs font-medium transition-colors",
            pathname === "/virtual-inspection"
              ? "bg-[#21735D] text-white shadow-sm font-semibold"
              : "text-white/85 hover:bg-white/10 hover:text-white"
          )}
        >
          <ShieldCheck className="h-4 w-4 text-emerald-300" />
          <div className="flex flex-1 items-center justify-between">
            <span>Virtual Inspection</span>
            <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-200 uppercase tracking-wide">
              Simulator
            </span>
          </div>
        </Link>

        {/* HOD Specific: Faculty Approvals */}
        {userIsHod && (
          <Link
            href="/approvals"
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-xs font-medium transition-colors",
              pathname === "/approvals"
                ? "bg-[#21735D] text-white shadow-sm font-semibold"
                : "text-white/85 hover:bg-white/10 hover:text-white"
            )}
          >
            <UserCheck className="h-4 w-4 text-emerald-300" />
            <div className="flex flex-1 items-center justify-between">
              <span>Faculty Approvals</span>
              <span className="rounded bg-[#D99A35] px-1.5 py-0.2 text-[10px] font-bold text-white uppercase">
                HOD
              </span>
            </div>
          </Link>
        )}

        {/* Notifications */}
        <Link
          href="/notifications"
          className={cn(
            "flex items-center gap-3 rounded-md px-3 py-2 text-xs font-medium transition-colors",
            pathname === "/notifications"
              ? "bg-[#21735D] text-white shadow-sm font-semibold"
              : "text-white/85 hover:bg-white/10 hover:text-white"
          )}
        >
          <Bell className="h-4 w-4" />
          <span>Notifications</span>
        </Link>

        {/* Profile */}
        <Link
          href="/profile"
          className={cn(
            "flex items-center gap-3 rounded-md px-3 py-2 text-xs font-medium transition-colors",
            pathname === "/profile"
              ? "bg-[#21735D] text-white shadow-sm font-semibold"
              : "text-white/85 hover:bg-white/10 hover:text-white"
          )}
        >
          <User className="h-4 w-4" />
          <span>My Profile</span>
        </Link>

        {/* Settings */}
        <Link
          href="/settings"
          className={cn(
            "flex items-center gap-3 rounded-md px-3 py-2 text-xs font-medium transition-colors",
            pathname === "/settings"
              ? "bg-[#21735D] text-white shadow-sm font-semibold"
              : "text-white/85 hover:bg-white/10 hover:text-white"
          )}
        >
          <Settings className="h-4 w-4" />
          <span>Settings</span>
        </Link>
      </nav>

      {/* User Info & Logout Footer */}
      <div className="border-t border-[#21735D] bg-[#124739] p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#438F83] text-xs font-bold text-white">
              {user?.faculty_profile?.full_name?.charAt(0) || user?.email?.charAt(0) || "U"}
            </div>
            <div className="flex flex-col overflow-hidden">
              <span className="truncate text-xs font-semibold text-white">
                {user?.faculty_profile?.full_name || user?.email || "Academic User"}
              </span>
              <span className="text-[10px] text-emerald-200/80 capitalize">
                {user?.roles?.join(", ") || "Faculty"}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            title="Log Out"
            className="rounded p-1.5 text-emerald-200/80 hover:bg-white/10 hover:text-white transition-colors"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
