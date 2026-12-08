import { apiClient } from "./client";
import {
  AssessmentSchemeCreatePayload,
  AssessmentSchemeItem,
  AttendanceRecordCreatePayload,
  AttendanceRecordItem,
  COPOMappingCreatePayload,
  COPOMappingItem,
  COPSOMappingCreatePayload,
  COPSOMappingItem,
  CourseOutcomeCreatePayload,
  CourseOutcomeItem,
  MicroProjectCreatePayload,
  MicroProjectItem,
  ProgramOutcomeItem,
  ProgramSpecificOutcomeItem,
  StudentAssessmentMarkCreatePayload,
  StudentAssessmentMarkItem,
  StudentCreatePayload,
  StudentItem,
  SubjectItem,
  FeedbackSurveyItem,
  FeedbackSurveyCreatePayload,
} from "@/types/evidence";

/**
 * List subjects with optional filters.
 */
export async function getSubjectsApi(params?: {
  department?: string;
  semester?: number;
  academic_year_id?: string;
}): Promise<SubjectItem[]> {
  const response = await apiClient.get<SubjectItem[]>("/subjects", { params });
  return response.data;
}

/**
 * List Course Outcomes for a subject.
 */
export async function getCourseOutcomesApi(
  subjectId: string
): Promise<CourseOutcomeItem[]> {
  const response = await apiClient.get<CourseOutcomeItem[]>(
    `/subjects/${subjectId}/course-outcomes`
  );
  return response.data;
}

/**
 * Create a new Course Outcome for a subject.
 */
export async function createCourseOutcomeApi(
  subjectId: string,
  payload: CourseOutcomeCreatePayload
): Promise<CourseOutcomeItem> {
  const response = await apiClient.post<CourseOutcomeItem>(
    `/subjects/${subjectId}/course-outcomes`,
    payload
  );
  return response.data;
}

/**
 * List Program Outcomes (POs).
 */
export async function getProgramOutcomesApi(
  department?: string
): Promise<ProgramOutcomeItem[]> {
  const response = await apiClient.get<ProgramOutcomeItem[]>(
    "/program-outcomes",
    { params: { department } }
  );
  return response.data;
}

/**
 * List Program Specific Outcomes (PSOs).
 */
export async function getProgramSpecificOutcomesApi(
  department?: string
): Promise<ProgramSpecificOutcomeItem[]> {
  const response = await apiClient.get<ProgramSpecificOutcomeItem[]>(
    "/program-specific-outcomes",
    { params: { department } }
  );
  return response.data;
}

/**
 * List CO-PO mappings for a Course Outcome.
 */
export async function getCOPOMappingsApi(
  coId: string
): Promise<COPOMappingItem[]> {
  const response = await apiClient.get<COPOMappingItem[]>(
    `/course-outcomes/${coId}/po-mappings`
  );
  return response.data;
}

/**
 * Create CO-PO mapping.
 */
export async function createCOPOMappingApi(
  coId: string,
  payload: COPOMappingCreatePayload
): Promise<COPOMappingItem> {
  const response = await apiClient.post<COPOMappingItem>(
    `/course-outcomes/${coId}/po-mappings`,
    payload
  );
  return response.data;
}

/**
 * List CO-PSO mappings for a Course Outcome.
 */
export async function getCOPSOMappingsApi(
  coId: string
): Promise<COPSOMappingItem[]> {
  const response = await apiClient.get<COPSOMappingItem[]>(
    `/course-outcomes/${coId}/pso-mappings`
  );
  return response.data;
}

/**
 * Create CO-PSO mapping.
 */
export async function createCOPSOMappingApi(
  coId: string,
  payload: COPSOMappingCreatePayload
): Promise<COPSOMappingItem> {
  const response = await apiClient.post<COPSOMappingItem>(
    `/course-outcomes/${coId}/pso-mappings`,
    payload
  );
  return response.data;
}

/**
 * List assessment schemes for a subject.
 */
export async function getAssessmentSchemesApi(
  subjectId: string
): Promise<AssessmentSchemeItem[]> {
  const response = await apiClient.get<AssessmentSchemeItem[]>(
    `/subjects/${subjectId}/assessment-schemes`
  );
  return response.data;
}

/**
 * Create assessment scheme for a subject.
 */
export async function createAssessmentSchemeApi(
  subjectId: string,
  payload: AssessmentSchemeCreatePayload
): Promise<AssessmentSchemeItem> {
  const response = await apiClient.post<AssessmentSchemeItem>(
    `/subjects/${subjectId}/assessment-schemes`,
    payload
  );
  return response.data;
}

/**
 * List students.
 */
export async function getStudentsApi(params?: {
  department?: string;
  academic_year_id?: string;
}): Promise<StudentItem[]> {
  const response = await apiClient.get<StudentItem[]>("/students", { params });
  return response.data;
}

/**
 * Create student (HOD / Admin only).
 */
export async function createStudentApi(
  payload: StudentCreatePayload
): Promise<StudentItem> {
  const response = await apiClient.post<StudentItem>("/students", payload);
  return response.data;
}

/**
 * List student marks for a subject.
 */
export async function getStudentMarksApi(
  subjectId: string,
  assessmentSchemeId?: string
): Promise<StudentAssessmentMarkItem[]> {
  const response = await apiClient.get<StudentAssessmentMarkItem[]>(
    `/subjects/${subjectId}/marks`,
    { params: { assessment_scheme_id: assessmentSchemeId } }
  );
  return response.data;
}

/**
 * Record student assessment mark.
 */
export async function recordStudentMarkApi(
  subjectId: string,
  payload: StudentAssessmentMarkCreatePayload
): Promise<StudentAssessmentMarkItem> {
  const response = await apiClient.post<StudentAssessmentMarkItem>(
    `/subjects/${subjectId}/marks`,
    payload
  );
  return response.data;
}

/**
 * List attendance records for a subject.
 */
export async function getAttendanceRecordsApi(
  subjectId: string
): Promise<AttendanceRecordItem[]> {
  const response = await apiClient.get<AttendanceRecordItem[]>(
    `/subjects/${subjectId}/attendance`
  );
  return response.data;
}

/**
 * Record student attendance.
 */
export async function recordAttendanceApi(
  subjectId: string,
  payload: AttendanceRecordCreatePayload
): Promise<AttendanceRecordItem> {
  const response = await apiClient.post<AttendanceRecordItem>(
    `/subjects/${subjectId}/attendance`,
    payload
  );
  return response.data;
}

/**
 * List micro-projects for a subject.
 */
export async function getMicroProjectsApi(
  subjectId: string
): Promise<MicroProjectItem[]> {
  const response = await apiClient.get<MicroProjectItem[]>(
    `/subjects/${subjectId}/micro-projects`
  );
  return response.data;
}

/**
 * Record micro-project.
 */
export async function recordMicroProjectApi(
  subjectId: string,
  payload: MicroProjectCreatePayload
): Promise<MicroProjectItem> {
  const response = await apiClient.post<MicroProjectItem>(
    `/subjects/${subjectId}/micro-projects`,
    payload
  );
  return response.data;
}

/**
 * List feedback surveys (indirect assessment data for C3).
 */
export async function getFeedbackSurveysApi(params?: {
  subject_id?: string;
  academic_year_id?: string;
}): Promise<FeedbackSurveyItem[]> {
  const response = await apiClient.get<FeedbackSurveyItem[]>("/feedback-surveys", {
    params,
  });
  return response.data;
}

/**
 * Record feedback survey.
 */
export async function recordFeedbackSurveyApi(
  payload: FeedbackSurveyCreatePayload
): Promise<FeedbackSurveyItem> {
  const response = await apiClient.post<FeedbackSurveyItem>(
    "/feedback-surveys",
    payload
  );
  return response.data;
}


