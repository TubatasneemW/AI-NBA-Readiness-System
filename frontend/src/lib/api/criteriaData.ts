import { apiClient } from "./client";

export interface C3AttainmentRequest {
  department?: string;
  academic_year_id?: string;
  subject_id?: string;
  target_threshold_pct?: number;
  direct_weight?: number;
  indirect_weight?: number;
}

export interface C3AttainmentResponse {
  department: string;
  subject: {
    id: string;
    code: string;
    name: string;
    semester: number;
    credits: number;
  } | null;
  parameters: {
    target_threshold_pct: number;
    direct_weight: number;
    indirect_weight: number;
  };
  total_students_assessed: number;
  co_attainment: Record<string, unknown>;
  po_pso_attainment: Record<string, unknown>;
}

export interface C4SummaryResponse {
  department: string;
  academic_year_id?: string;
  rule_evaluations: Record<string, unknown>;
  cohort_metrics: Record<string, unknown>[];
  placement_records_count: number;
  professional_activities: Record<string, unknown>[];
  chart_series: {
    enrolment_trend: { year: string; ratio_pct: number }[];
    placement_trend: { year: string; placement_index: number }[];
  };
}

export interface C5SummaryResponse {
  department: string;
  academic_year_id?: string;
  total_criterion5_marks: number;
  max_criterion5_marks: number;
  rule_evaluations: Record<string, unknown>;
  annual_metrics: Record<string, unknown>[];
  innovations: Record<string, unknown>[];
  development_activities: Record<string, unknown>[];
  visiting_interactions: Record<string, unknown>[];
  appraisal_records: Record<string, unknown>[];
  chart_series: {
    sfr_trend: { year: string; sfr: number }[];
    fqi_breakdown: { phd: number; pg: number; other: number };
  };
}

export interface C6SummaryResponse {
  department: string;
  academic_year_id?: string;
  operational_indicators: Record<string, unknown>;
  laboratories: Array<{
    id?: string;
    name: string;
    student_capacity?: number;
    major_equipment_count?: number;
    technical_staff_name?: string;
    [key: string]: unknown;
  }>;
  equipment: Record<string, unknown>[];
  technical_staff: Record<string, unknown>[];
  additional_facilities: Record<string, unknown>[];
  maintenance_records: Record<string, unknown>[];
  project_labs: Record<string, unknown>[];
  safety_records: Record<string, unknown>[];
  chart_series: {
    equipment_status: { working: number; repair_needed: number; decommissioned: number };
    lab_utilization: { lab_name: string; hours_per_week: number }[];
  };
}

// ---------------------------------------------------------------------------
// Criterion 3 Endpoints
// ---------------------------------------------------------------------------

export async function calculateC3AttainmentApi(
  payload: C3AttainmentRequest = {}
): Promise<C3AttainmentResponse> {
  const res = await apiClient.post<C3AttainmentResponse>(
    "/criteria-data/c3/calculate-attainment",
    payload
  );
  return res.data;
}

export async function importC3MarksCsvApi(
  file: File,
  department: string = "AIML"
): Promise<{ success: boolean; imported: number; skipped_duplicates: number; errors: string[] }> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await apiClient.post(
    `/criteria-data/c3/import-marks-csv?department=${encodeURIComponent(department)}`,
    formData,
    { headers: { "Content-Type": "multipart/form-data" } }
  );
  return res.data;
}

// ---------------------------------------------------------------------------
// Criterion 4 Endpoints
// ---------------------------------------------------------------------------

export async function getC4SummaryApi(
  department: string = "AIML",
  academicYearId?: string
): Promise<C4SummaryResponse> {
  const params: Record<string, string> = { department };
  if (academicYearId) params.academic_year_id = academicYearId;
  const res = await apiClient.get<C4SummaryResponse>("/criteria-data/c4/summary", { params });
  return res.data;
}

export async function createC4CohortMetricApi(data: Record<string, unknown>): Promise<Record<string, unknown>> {
  const res = await apiClient.post("/criteria-data/c4/cohort-metrics", data);
  return res.data;
}

export async function deleteC4CohortMetricApi(itemId: string): Promise<Record<string, unknown>> {
  const res = await apiClient.delete(`/criteria-data/c4/cohort-metrics/${itemId}`);
  return res.data;
}

export async function createC4StudentOutcomeApi(data: Record<string, unknown>): Promise<Record<string, unknown>> {
  const res = await apiClient.post("/criteria-data/c4/student-outcomes", data);
  return res.data;
}

export async function createC4ProfessionalActivityApi(data: Record<string, unknown>): Promise<Record<string, unknown>> {
  const res = await apiClient.post("/criteria-data/c4/professional-activities", data);
  return res.data;
}

export async function importC4OutcomesCsvApi(
  file: File,
  academicYear: string = "2025-26",
  batchGraduationYear: number = 2026
): Promise<{ success: boolean; imported: number; duplicates_skipped: number; overlap_resolved: number; errors: string[] }> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await apiClient.post(
    `/criteria-data/c4/import-outcomes-csv?academic_year=${encodeURIComponent(academicYear)}&batch_graduation_year=${batchGraduationYear}`,
    formData,
    { headers: { "Content-Type": "multipart/form-data" } }
  );
  return res.data;
}

// ---------------------------------------------------------------------------
// Criterion 5 Endpoints
// ---------------------------------------------------------------------------

export async function getC5SummaryApi(
  department: string = "AIML",
  academicYearId?: string
): Promise<C5SummaryResponse> {
  const params: Record<string, string> = { department };
  if (academicYearId) params.academic_year_id = academicYearId;
  const res = await apiClient.get<C5SummaryResponse>("/criteria-data/c5/summary", { params });
  return res.data;
}

export async function createC5AnnualMetricApi(data: Record<string, unknown>): Promise<Record<string, unknown>> {
  const res = await apiClient.post("/criteria-data/c5/annual-metrics", data);
  return res.data;
}

export async function createC5TeachingInnovationApi(data: Record<string, unknown>): Promise<Record<string, unknown>> {
  const res = await apiClient.post("/criteria-data/c5/innovations", data);
  return res.data;
}

export async function createC5DevelopmentActivityApi(data: Record<string, unknown>): Promise<Record<string, unknown>> {
  const res = await apiClient.post("/criteria-data/c5/development-activities", data);
  return res.data;
}

export async function createC5AppraisalRecordApi(data: Record<string, unknown>): Promise<Record<string, unknown>> {
  const res = await apiClient.post("/criteria-data/c5/appraisals", data);
  return res.data;
}

export async function createC5VisitingFacultyInteractionApi(data: Record<string, unknown>): Promise<Record<string, unknown>> {
  const res = await apiClient.post("/criteria-data/c5/visiting-interactions", data);
  return res.data;
}

// ---------------------------------------------------------------------------
// Criterion 6 Endpoints
// ---------------------------------------------------------------------------

export async function getC6SummaryApi(
  department: string = "AIML",
  academicYearId?: string
): Promise<C6SummaryResponse> {
  const params: Record<string, string> = { department };
  if (academicYearId) params.academic_year_id = academicYearId;
  const res = await apiClient.get<C6SummaryResponse>("/criteria-data/c6/summary", { params });
  return res.data;
}

export async function createC6LaboratoryApi(data: Record<string, unknown>): Promise<Record<string, unknown>> {
  const res = await apiClient.post("/criteria-data/c6/laboratories", data);
  return res.data;
}

export async function createC6EquipmentAssetApi(data: Record<string, unknown>): Promise<Record<string, unknown>> {
  const res = await apiClient.post("/criteria-data/c6/equipment", data);
  return res.data;
}

export async function createC6TechnicalStaffApi(data: Record<string, unknown>): Promise<Record<string, unknown>> {
  const res = await apiClient.post("/criteria-data/c6/technical-staff", data);
  return res.data;
}

export async function createC6AdditionalFacilityApi(data: Record<string, unknown>): Promise<Record<string, unknown>> {
  const res = await apiClient.post("/criteria-data/c6/additional-facilities", data);
  return res.data;
}

export async function createC6MaintenanceRecordApi(data: Record<string, unknown>): Promise<Record<string, unknown>> {
  const res = await apiClient.post("/criteria-data/c6/maintenance", data);
  return res.data;
}

export async function createC6ProjectLabRecordApi(data: Record<string, unknown>): Promise<Record<string, unknown>> {
  const res = await apiClient.post("/criteria-data/c6/project-labs", data);
  return res.data;
}

export async function createC6SafetyRecordApi(data: Record<string, unknown>): Promise<Record<string, unknown>> {
  const res = await apiClient.post("/criteria-data/c6/safety", data);
  return res.data;
}
