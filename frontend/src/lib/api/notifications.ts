import { apiClient } from "./client";
import { NotificationItem, NotificationListResponse } from "@/types/notifications";

export async function getNotificationsApi(
  unreadOnly = false
): Promise<NotificationListResponse> {
  const response = await apiClient.get<NotificationListResponse>("/notifications", {
    params: { unread_only: unreadOnly },
  });
  return response.data;
}

export async function markNotificationAsReadApi(
  notification_id: string
): Promise<NotificationItem> {
  const response = await apiClient.patch<NotificationItem>(
    `/notifications/${notification_id}/read`
  );
  return response.data;
}

export async function markAllNotificationsAsReadApi(): Promise<{ marked_read_count: number }> {
  const response = await apiClient.post<{ marked_read_count: number }>(
    "/notifications/mark-all-read"
  );
  return response.data;
}

