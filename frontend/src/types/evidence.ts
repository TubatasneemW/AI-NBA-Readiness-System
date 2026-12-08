import { DocumentItem } from "./criteria";

export type EvidenceCategoryType =
  | "course_co_details"
  | "assessment_scheme"
  | "assessment_co_mapping"
  | "copo_pso_mapping"
  | "student_performance"
  | "grade_distribution";

export type ProcessingStatus =
  | "NOT UPLOADED"
  | "UPLOADED"
  | "WAITING TO PROCESS"
  | "PROCESSING"
  | "PROCESSED"
  | "PROCESSED_PARTIAL"
  | "PROCESSING FAILED";

export type EvidenceVerificationStatus =
  | "NOT UPLOADED"
  | "NEEDS REVIEW"
  | "VERIFIED"
  | "REJECTED";

export interface EvidenceCategoryConfig {
  id: EvidenceCategoryType;
  title: string;
  shortDescription: string;
  mappedRequirementCodes: string[];
  mandatory: boolean;
  manualEntrySupported: boolean;
  notes?: string;
}

export interface EvidenceCategorySummary extends EvidenceCategoryConfig {
  fileCount: number;
  processingStatus: ProcessingStatus;
  verificationStatus: EvidenceVerificationStatus;
  lastUpdated: string | null;
  documents: DocumentItem[];
}

export interface DocumentUploadResponse {
  document_id: string;
  original_filename: string;
  file_size_bytes: number;
  mime_type: string;
  sha256_hash: string;
  is_duplicate: boolean;
  processing_status: string;
  message: string;
}

export interface DocumentSoftDeleteResponse {
  document_id: string;
  is_deleted: boolean;
  message: string;
}

export interface RequirementEvidenceLinkPayload {
  document_id: string;
  is_primary?: boolean;
  relevance_note?: string;
}

export interface RequirementEvidenceItem {
  id: string;
  requirement_id: string;
  document_id: string;
  is_primary: boolean;
  relevance_note?: string | null;
  linked_at: string;
  document?: DocumentItem;
}

export interface ChunkMatchItem {
  chunk_id: string;
  document_id: string;
  document_name: string;
  page_number: number;
  section_heading?: string | null;
  content: string;
  similarity_score?: number | null;
}

export interface RAGQueryResult {
  query: string;
  results: ChunkMatchItem[];
  total: number;
  embedding_available: boolean;
}

// Curriculum & Manual Entry Types
export interface SubjectItem {
  id: string;
  code: string;
  name: string;
  semester: number;
  academic_year_id: string;
  department: string;
  credits: number;
}

export interface CourseOutcomeItem {
  id: string;
  code: string;
  description: string;
  subject_id: string;
  created_at: string;
}

export interface CourseOutcomeCreatePayload {
  code: string;
  description: string;
}

export interface ProgramOutcomeItem {
  id: string;
  code: string;
  description: string;
  department: string;
  academic_year_id?: string | null;
  created_at: string;
}

export interface ProgramSpecificOutcomeItem {
  id: string;
  code: string;
  description: string;
  department: string;
  academic_year_id?: string | null;
  created_at: string;
}

export interface COPOMappingItem {
  id: string;
  course_outcome_id: string;
  program_outcome_id: string;
  correlation_level: number;
  program_outcome?: ProgramOutcomeItem;
}

export interface COPOMappingCreatePayload {
  program_outcome_id: string;
  correlation_level: number;
}

export interface COPSOMappingItem {
  id: string;
  course_outcome_id: string;
  program_specific_outcome_id: string;
  correlation_level: number;
  program_specific_outcome?: ProgramSpecificOutcomeItem;
}

export interface COPSOMappingCreatePayload {
  program_specific_outcome_id: string;
  correlation_level: number;
}

export interface AssessmentSchemeItem {
  id: string;
  subject_id: string;
  name: string;
  assessment_type: string;
  max_marks: number;
  weightage?: number | null;
  created_at: string;
}

export interface AssessmentSchemeCreatePayload {
  name: string;
  assessment_type: string;
  max_marks: number;
  weightage?: number;
}

export interface StudentItem {
  id: string;
  usn: string;
  full_name: string;
  email?: string | null;
  department: string;
  current_semester: number;
  academic_year_id: string;
  created_at: string;
}

export interface StudentCreatePayload {
  usn: string;
  full_name: string;
  email?: string;
  department: string;
  current_semester: number;
  academic_year_id: string;
}

export interface StudentAssessmentMarkItem {
  id: string;
  student_id: string;
  subject_id: string;
  assessment_scheme_id: string;
  marks_obtained: number;
  max_marks: number;
  is_absent: boolean;
  created_at: string;
  student?: StudentItem;
  assessment_scheme?: AssessmentSchemeItem;
}

export interface StudentAssessmentMarkCreatePayload {
  student_id: string;
  assessment_scheme_id: string;
  marks_obtained: number;
  is_absent?: boolean;
}

export interface AttendanceRecordItem {
  id: string;
  student_id: string;
  subject_id: string;
  academic_year_id: string;
  classes_held: number;
  classes_attended: number;
  attendance_percentage: number;
  created_at: string;
  student?: StudentItem;
}

export interface AttendanceRecordCreatePayload {
  student_id: string;
  academic_year_id: string;
  classes_held: number;
  classes_attended: number;
}

export interface MicroProjectItem {
  id: string;
  subject_id: string;
  student_id: string;
  academic_year_id: string;
  guide_faculty_id?: string | null;
  title: string;
  description?: string | null;
  marks_obtained?: number | null;
  max_marks?: number | null;
  status: string;
  document_reference?: string | null;
  created_at: string;
  student?: StudentItem;
}

export interface MicroProjectCreatePayload {
  student_id: string;
  academic_year_id: string;
  title: string;
  description?: string;
  guide_faculty_id?: string;
  marks_obtained?: number;
  max_marks?: number;
  status?: string;
  document_reference?: string;
}

// Local Assessment-to-CO question mapping schema (for client-side structured capture backing REQ_3_3)
export interface QuestionCOMappingItem {
  questionNumber: string;
  coCode: string;
  maxMarks: number;
  bloomsLevel: string;
}

// Grade distribution summary
export interface GradeDistributionSummary {
  gradeRange: string;
  gradeLabel: string;
  studentCount: number;
  percentage: number;
}

// Feedback and Exit Surveys (backing indirect attainment in C3)
export interface FeedbackSurveyItem {
  id: string;
  survey_type: string;
  academic_year_id: string;
  subject_id?: string | null;
  student_id?: string | null;
  stakeholder_type: string;
  rating: number;
  comments?: string | null;
  created_at: string;
}

export interface FeedbackSurveyCreatePayload {
  survey_type: string;
  academic_year_id: string;
  subject_id?: string;
  student_id?: string;
  stakeholder_type: string;
  rating: number;
  comments?: string;
}


