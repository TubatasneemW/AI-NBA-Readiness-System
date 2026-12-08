export type EvaluationStatus =
  | "PASS"
  | "WARNING"
  | "FAIL"
  | "NOT_APPLICABLE"
  | "NEEDS_RULE_CLARIFICATION"
  | "UNEVALUATED";

export interface NBACriterion {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  max_marks: number;
  guideline_version: string;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface NBARequirement {
  id: string;
  criterion_id: string;
  code: string;
  title: string;
  description?: string | null;
  weightage: number;
  is_mandatory: boolean;
  evaluation_rule_key: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
}

export interface RequirementEvaluation {
  id: string;
  requirement_id: string;
  academic_year_id: string;
  department: string;
  status: EvaluationStatus;
  score_attained: number;
  max_score: number;
  mode: string;
  deterministic_metrics?: Record<string, unknown> | null;
  limitations?: string[] | null;
  ai_interpretation?: string | null;
  ai_findings?: Record<string, unknown> | null;
  ai_confidence?: number | null;
  notes?: string | null;
  evaluated_at: string;
}

export interface DocumentItem {
  id: string;
  original_filename: string;
  file_size_bytes: number;
  mime_type: string;
  sha256_hash: string;
  department: string;
  academic_year_id: string;
  version: number;
  is_current: boolean;
  parent_document_id?: string | null;
  uploaded_by_user_id?: string | null;
  is_deleted: boolean;
  processing_status: string;
  faculty_confirmation_status?: string;
  faculty_confirmed_by_id?: string | null;
  faculty_confirmed_at?: string | null;
  faculty_confirmation_notes?: string | null;
  hod_verification_status?: string;
  verification_remarks?: string | null;
  rejection_reason?: string | null;
  validation_status: string;
  validated_by_user_id?: string | null;
  validated_at?: string | null;
  linked_requirement_ids?: string[];
  linked_requirement_codes?: string[];
  ai_analysis?: {
    summary?: string;
    document_readable?: boolean;
    is_relevant?: boolean;
    assessment_records_found?: boolean;
    required_information_present?: string[];
    missing_information?: string[];
    potential_issues?: string[];
    recommendations?: string[];
    suggested_subcriteria?: string[];
    extracted_highlights?: string[];
  } | null;
  ai_analyzed_at?: string | null;
  created_at: string;
  updated_at: string;
}

