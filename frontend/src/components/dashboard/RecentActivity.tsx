import React from "react";
import { Clock, Bell, FileText, CheckCircle2 } from "lucide-react";
import { NotificationItem } from "@/types/notifications";
import { formatDateTime } from "@/lib/utils/formatting";

interface RecentActivityProps {
  notifications?: NotificationItem[];
}

export const RecentActivity: React.FC<RecentActivityProps> = ({ notifications = [] }) => {
  return (
    <div className="rounded-xl border border-[#E3E7DE] bg-white p-6 shadow-xs flex flex-col h-full">
      <div className="flex items-center justify-between pb-3 border-b border-[#E3E7DE]">
        <div>
          <h3 className="text-sm font-bold text-[#26332F]">Recent System Activity</h3>
          <p className="mt-0.5 text-xs text-[#78847F]">
            Audit log events, approvals, evaluation triggers & HOD notifications
          </p>
        </div>
        <Clock className="h-4 w-4 text-[#438F83]" />
      </div>

      <div className="mt-4 flex-1">
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="p-2.5 rounded-full bg-[#F7F8F4] text-[#78847F] mb-2">
              <Bell className="h-5 w-5" />
            </div>
            <p className="text-xs font-semibold text-[#26332F]">No Recent Activity Recorded</p>
            <p className="text-[11px] text-[#78847F] mt-0.5 max-w-xs">
              System actions, document uploads, and evaluation runs will appear in this timeline.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.slice(0, 5).map((item) => (
              <div
                key={item.id}
                className="flex items-start gap-3 rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] p-3 text-xs"
              >
                <div className="mt-0.5 rounded p-1 bg-white border border-[#E3E7DE] text-[#185C4A]">
                  {item.notification_type === "APPROVAL" ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <FileText className="h-3.5 w-3.5" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#26332F] truncate">{item.title}</span>
                    <span className="text-[10px] text-[#78847F] shrink-0">
                      {formatDateTime(item.created_at)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#78847F] line-clamp-2">
                    {item.message}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

