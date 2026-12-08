export type UserRole = "FACULTY" | "HOD";

export type AccountStatus = "PENDING" | "ACTIVE" | "INACTIVE" | "DISABLED" | "REJECTED";

export interface FacultyProfile {
  id: string;
  faculty_id: string;
  full_name: string;
  designation: string;
  department: string;
  contact_number?: string | null;
}

export interface User {
  id: string;
  email: string;
  status: AccountStatus;
  roles: string[];
  created_at: string;
  last_login?: string | null;
  faculty_profile?: FacultyProfile | null;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

export interface FacultyRegisterRequest {
  email: string;
  password: string;
  faculty_id: string;
  full_name: string;
  designation: string;
  department: string;
  contact_number?: string;
}

export interface UserListResponse {
  total: number;
  items: User[];
}

