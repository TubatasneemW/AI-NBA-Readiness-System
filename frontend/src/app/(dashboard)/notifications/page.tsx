"use client";

import React, { useEffect, useState, useCallback } from "react";
import { getNotificationsApi, markNotificationAsReadApi, markAllNotificationsAsReadApi } from "@/lib/api/notifications";
import { NotificationItem } from "@/types/notifications";
import { formatDateTime } from "@/lib/utils/formatting";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { getErrorMessage } from "@/lib/api/client";
import {
  Bell,
  CheckCheck,
  Check,
  AlertCircle,
  FileText,
  ShieldAlert,
} from "lucide-react";

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filterUnreadOnly, setFilterUnreadOnly] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await getNotificationsApi(filterUnreadOnly);
      setNotifications(res.notifications || []);
      setUnreadCount(res.unread_count || 0);
    } catch (err) {
      setErrorMsg(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filterUnreadOnly]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkAsRead = async (id: string) => {
    try {
      await markNotificationAsReadApi(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      setErrorMsg(getErrorMessage(err));
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsAsReadApi();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (err) {
      setErrorMsg(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#26332F]">System Notifications</h2>
          <p className="text-xs text-[#78847F] mt-0.5">
            Audit logs, approval alerts, evidence reviews, and evaluation notifications
          </p>
        </div>

        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E3E7DE] bg-white px-3 py-1.5 text-xs font-semibold text-[#26332F] shadow-2xs hover:bg-[#F7F8F4] transition-colors"
            >
              <CheckCheck className="h-4 w-4 text-[#185C4A]" />
              <span>Mark All as Read</span>
            </button>
          )}

          <div className="inline-flex rounded-lg border border-[#E3E7DE] bg-white p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setFilterUnreadOnly(false)}
              className={`rounded-md px-3 py-1 font-semibold transition-colors ${
                !filterUnreadOnly
                  ? "bg-[#185C4A] text-white"
                  : "text-[#78847F] hover:text-[#26332F]"
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterUnreadOnly(true)}
              className={`rounded-md px-3 py-1 font-semibold transition-colors ${
                filterUnreadOnly
                  ? "bg-[#185C4A] text-white"
                  : "text-[#78847F] hover:text-[#26332F]"
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-[#F2C7C4] bg-[#FBEAE9] p-3 text-xs text-[#C65D55]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="py-12 flex justify-center">
          <LoadingSpinner label="Loading notifications..." size="lg" />
        </div>
      ) : notifications.length === 0 ? (
        <div className="rounded-xl border border-[#E3E7DE] bg-white p-12 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F7F8F4] text-[#78847F]">
            <Bell className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-sm font-bold text-[#26332F]">No Notifications</h3>
          <p className="mt-1 text-xs text-[#78847F] max-w-sm mx-auto">
            {filterUnreadOnly
              ? "You have caught up with all active notifications."
              : "No system communications recorded in this cycle."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((item) => (
            <div
              key={item.id}
              className={`flex items-start justify-between gap-4 rounded-xl border p-4 shadow-xs transition-colors ${
                item.is_read
                  ? "border-[#E3E7DE] bg-white text-[#78847F]"
                  : "border-[#C2DFD7] bg-[#F9FCFB] text-[#26332F]"
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`mt-0.5 rounded-lg p-2 ${
                    item.is_read
                      ? "bg-[#F7F8F4] text-[#78847F]"
                      : "bg-[#EAF3EF] text-[#185C4A]"
                  }`}
                >
                  {item.notification_type === "GAP" ? (
                    <ShieldAlert className="h-4 w-4 text-[#C65D55]" />
                  ) : item.notification_type === "EVALUATION" ? (
                    <FileText className="h-4 w-4 text-[#185C4A]" />
                  ) : (
                    <Bell className="h-4 w-4 text-[#438F83]" />
                  )}
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-bold text-[#26332F]">{item.title}</h4>
                    {!item.is_read && (
                      <span className="h-2 w-2 rounded-full bg-[#185C4A]" />
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#78847F] leading-relaxed">
                    {item.message}
                  </p>
                  <div className="mt-2 text-[10px] text-[#9EABA5]">
                    {formatDateTime(item.created_at)}
                  </div>
                </div>
              </div>

              {!item.is_read && (
                <button
                  type="button"
                  onClick={() => handleMarkAsRead(item.id)}
                  title="Mark as read"
                  className="rounded-lg border border-[#E3E7DE] bg-white p-1.5 text-xs text-[#78847F] hover:bg-[#F7F8F4] hover:text-[#185C4A] shrink-0"
                >
                  <Check className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

