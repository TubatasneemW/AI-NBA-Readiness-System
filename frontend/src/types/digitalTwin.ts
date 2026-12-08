export interface RequirementSummary {
  requirement_id: string;
  requirement_code: string;
  title: string;
  max_score: number;
  status: string;
  score_attained?: number | null;
  has_evidence: boolean;
  evidence_count: number;
  last_evaluated_at?: string | null;
  limitations: string[];
}

export interface CriterionReadinessAnalytics {
  criterion_id: string;
  criterion_code: string;
  criterion_name: string;
  max_score: number;
  evaluated_score?: number | null;
  evaluated_requirements?: number;
  total_requirements: number;
  passed_requirements: number;
  warning_requirements: number;
  failed_requirements: number;
  not_applicable_requirements: number;
  unevaluated_requirements: number;
  readiness_percentage?: number | null;
  evidence_availability: number;
  data_completeness: Record<string, unknown>;
  open_gaps: number;
  last_evaluation_timestamp?: string | null;
  limitations: string[];
  requirements: RequirementSummary[];
}

export interface OverallReadiness {
  total_requirements: number;
  passed_requirements: number;
  warning_requirements: number;
  failed_requirements: number;
  not_applicable_requirements: number;
  unevaluated_requirements: number;
  eligible_requirements: number;
  evaluated_requirements?: number;
  evaluated_marks?: number;
  total_max_marks?: number;
  criteria_evaluated?: number;
  total_criteria?: number;
  evaluation_coverage_percentage?: number | null;
  readiness_percentage?: number | null;
  readiness_formula: string;
  is_official_nba_score: boolean;
  readiness_explanation: string;
}

export interface EvaluationSnapshotRecord {
  id: string;
  academic_year_id: string;
  department: string;
  run_number: number;
  overall_readiness: number;
  criteria_evaluated: number;
  total_criteria: number;
  evaluated_marks: number;
  total_marks: number;
  evaluated_requirements: number;
  total_requirements: number;
  created_at: string;
  notes?: string;
}

export interface DataCompletenessSummary {
  faculty_profiles_count: number;
  faculty_qualifications_count: number;
  faculty_publications_count: number;
  subjects_count: number;
  active_subject_assignments_count: number;
  students_count: number;
  course_outcomes_count: number;
  co_po_mappings_count: number;
  assessment_marks_count: number;
  attendance_records_count: number;
  uploaded_documents_count: number;
  validated_documents_count: number;
}

export interface DigitalTwinSnapshotResponse {
  academic_year: string;
  academic_year_id: string;
  department: string;
  generated_at: string;
  overall: OverallReadiness;
  criteria: CriterionReadinessAnalytics[];
  data_completeness: DataCompletenessSummary;
  open_gaps: number;
  overdue_actions: number;
  limitations: string[];
}

