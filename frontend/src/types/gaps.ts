export type GapSeverity = "HIGH" | "MEDIUM" | "LOW";
export type GapStatus = "IDENTIFIED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

export interface CorrectiveAction {
  id: string;
  gap_id: string;
  title: string;
  description: string;
  assigned_to_user_id?: string | null;
  assigned_to_email?: string | null;
  status: GapStatus;
  priority: GapSeverity;
  due_date?: string | null;
  is_overdue: boolean;
  completion_notes?: string | null;
  completed_at?: string | null;
  created_by_user_id?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Gap {
  id: string;
  requirement_id: string;
  requirement_code?: string | null;
  criterion_id: string;
  criterion_code?: string | null;
  academic_year_id: string;
  academic_year_name?: string | null;
  department: string;
  title: string;
  description: string;
  severity: GapSeverity;
  status: GapStatus;
  responsible_evidence_or_data?: string | null;
  reason?: string | null;
  recommended_action?: string | null;
  created_by_user_id?: string | null;
  created_at: string;
  updated_at: string;
  resolved_at?: string | null;
  actions: CorrectiveAction[];
}

export interface GapCreatePayload {
  requirement_id: string;
  criterion_id: string;
  academic_year_id: string;
  department: string;
  title: string;
  description: string;
  severity?: GapSeverity;
  responsible_evidence_or_data?: string;
  reason?: string;
  recommended_action?: string;
}

export interface GapUpdatePayload {
  title?: string;
  description?: string;
  severity?: GapSeverity;
  status?: GapStatus;
  responsible_evidence_or_data?: string;
  reason?: string;
  recommended_action?: string;
}

export interface GapGeneratePayload {
  academic_year_id: string;
  department: string;
  criterion_id?: string;
}

export interface GapGenerateResponse {
  academic_year_id: string;
  department: string;
  gaps_created: number;
  gaps_existing: number;
  total_open_gaps: number;
  details: string[];
}

export interface CorrectiveActionCreatePayload {
  title: string;
  description: string;
  assigned_to_user_id?: string;
  priority?: GapSeverity;
  due_date?: string;
}

export interface CorrectiveActionUpdatePayload {
  title?: string;
  description?: string;
  assigned_to_user_id?: string;
  priority?: GapSeverity;
  due_date?: string;
  status?: GapStatus;
  completion_notes?: string;
}


