import { apiClient } from "./client";
import { FacultyRegisterRequest, LoginRequest, TokenResponse, User } from "@/types/auth";

export async function loginApi(payload: LoginRequest): Promise<TokenResponse> {
  const response = await apiClient.post<TokenResponse>("/auth/login", payload);
  return response.data;
}

export async function registerFacultyApi(payload: FacultyRegisterRequest): Promise<User> {
  const response = await apiClient.post<User>("/auth/register", payload);
  return response.data;
}

export async function getCurrentUserApi(): Promise<User> {
  const response = await apiClient.get<User>("/auth/me");
  return response.data;
}

