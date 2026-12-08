import { apiClient } from "./client";
import { User } from "@/types/auth";

export async function getPendingUsersApi(): Promise<User[]> {
  const response = await apiClient.get<User[]>("/users/pending");
  return response.data;
}

export async function approveUserApi(userId: string): Promise<User> {
  const response = await apiClient.post<User>(`/users/${userId}/approve`);
  return response.data;
}

export async function rejectUserApi(userId: string): Promise<User> {
  const response = await apiClient.post<User>(`/users/${userId}/reject`);
  return response.data;
}

