import { User } from "@/types/auth";

const TOKEN_KEY = "nba_access_token";
const USER_KEY = "nba_auth_user";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(TOKEN_KEY, token);
}

export function removeStoredToken(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
}

export function getStoredUser(): User | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

export function setStoredUser(user: User): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function removeStoredUser(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(USER_KEY);
}

export function clearAuth(): void {
  removeStoredToken();
  removeStoredUser();
}

export function isHOD(user: User | null): boolean {
  if (!user || !user.roles) return false;
  return user.roles.includes("HOD");
}

export function isFaculty(user: User | null): boolean {
  if (!user || !user.roles) return false;
  return user.roles.includes("FACULTY");
}

export function isPendingApproval(user: User | null): boolean {
  if (!user) return false;
  return user.status === "PENDING";
}

export function isActive(user: User | null): boolean {
  if (!user) return false;
  return user.status === "ACTIVE";
}

