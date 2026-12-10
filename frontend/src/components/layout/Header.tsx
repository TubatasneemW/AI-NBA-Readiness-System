"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, ChevronRight, User as UserIcon } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { getNotificationsApi } from "@/lib/api/notifications";

export const Header: React.FC = () => {
  const pathname = usePathname();
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState<number>(0);

  useEffect(() => {
    let isMounted = true;
    async function fetchUnread() {
      try {
        const res = await getNotificationsApi(true);
        if (isMounted) {
          setUnreadCount(res.unread_count || 0);
        }
      } catch {
        // Silently handle if unauthenticated or network failure
      }
    }
    fetchUnread();
    return () => {
      isMounted = false;
    };
  }, [pathname]);

  const getPageInfo = () => {
    if (pathname === "/dashboard") {
      return { title: "Dashboard", category: "Overview" };
    }
    if (pathname === "/criteria/c3") {
      return {
        title: "Criterion 3: Teaching-Learning & Assessment",
        category: "Accreditation Criteria",
      };
    }
    if (pathname === "/criteria/c4") {
      return {
        title: "Criterion 4: Students' Performance",
        category: "Accreditation Criteria",
      };
    }
    if (pathname === "/criteria/c5") {
      return {
        title: "Criterion 5: Faculty Information & Contributions",
        category: "Accreditation Criteria",
      };
    }
    if (pathname === "/criteria/c6") {
      return {
        title: "Criterion 6: Facilities & Technical Support",
        category: "Accreditation Criteria",
      };
    }
    if (pathname === "/approvals") {
      return {
        title: "Faculty Approvals",
        category: "HOD",
      };
    }
    if (pathname === "/notifications") {
      return { title: "Notifications", category: "Account" };
    }
    if (pathname === "/profile") {
      return { title: "My Profile", category: "Account" };
    }
    if (pathname === "/settings") {
      return { title: "Settings", category: "Account" };
    }
    if (pathname === "/virtual-inspection") {
      return { title: "Inspection Simulator", category: "Overview" };
    }
    return { title: "NBA Readiness Portal", category: "Portal" };
  };

  const { title, category } = getPageInfo();

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-[#E3E7DE] bg-white px-6 shadow-xs">
      {/* Title & Breadcrumbs */}
      <div className="flex flex-col">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#78847F]">
          <span>Home</span>
          <ChevronRight className="h-3 w-3 text-[#9EABA5]" />
          <span>{category}</span>
        </div>
        <h1 className="text-base font-bold text-[#26332F]">{title}</h1>
      </div>

      {/* Header Right: Department context, notifications, user avatar */}
      <div className="flex items-center gap-4">
        {/* Context badge */}
        <div className="hidden md:flex items-center gap-2 rounded-md border border-[#E3E7DE] bg-[#F7F8F4] px-3 py-1.5 text-xs">
          <span className="font-semibold text-[#185C4A]">
            {user?.faculty_profile?.department?.replace("Computer Science & Engineering", "CSE") || "CSE"}
          </span>
          <span className="text-[#9EABA5]">•</span>
          <span className="text-[#78847F]">AY 2026–27</span>
        </div>

        {/* Notifications Icon with Badge */}
        <Link
          href="/notifications"
          className="relative flex h-9 w-9 items-center justify-center rounded-md border border-[#E3E7DE] text-[#26332F] hover:bg-[#F7F8F4] transition-colors"
          title="View Notifications"
        >
          <Bell className="h-4 w-4 text-[#26332F]" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#C65D55] text-[10px] font-bold text-white shadow-xs">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Link>

        {/* User Role Indicator & Avatar */}
        <Link
          href="/profile"
          className="flex items-center gap-2.5 rounded-md border border-[#E3E7DE] p-1.5 pr-3 hover:bg-[#F7F8F4] transition-colors"
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#185C4A] text-xs font-bold text-white">
            {user?.faculty_profile?.full_name?.charAt(0) || <UserIcon className="h-3.5 w-3.5" />}
          </div>
          <div className="hidden sm:flex flex-col text-left">
            <span className="text-xs font-semibold text-[#26332F] leading-tight">
              {user?.faculty_profile?.full_name || user?.email?.split("@")[0] || "User"}
            </span>
            <span className="text-[10px] font-medium text-[#438F83] uppercase tracking-wider leading-tight">
              {user?.roles?.includes("HOD")
                ? "HOD"
                : "Faculty"}
            </span>
          </div>
        </Link>
      </div>
    </header>
  );
};

