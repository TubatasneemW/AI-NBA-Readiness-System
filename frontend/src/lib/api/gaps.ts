import { apiClient } from "./client";
import {
  Gap,
  GapCreatePayload,
  GapUpdatePayload,
  GapGeneratePayload,
  GapGenerateResponse,
  CorrectiveAction,
  CorrectiveActionCreatePayload,
  CorrectiveActionUpdatePayload,
} from "@/types/gaps";

/**
 * List gaps with optional filters.
 */
export async function getGapsApi(params?: {
  department?: string;
  status?: string;
  severity?: string;
  criterion_id?: string;
  academic_year_id?: string;
  limit?: number;
  offset?: number;
}): Promise<Gap[]> {
  const response = await apiClient.get<Gap[]>("/gaps", { params });
  return response.data;
}

/**
 * Automatically scan evaluations and generate gaps for FAIL/WARNING statuses.
 * Permitted roles: HOD.
 */
export async function generateGapsApi(
  payload: GapGeneratePayload
): Promise<GapGenerateResponse> {
  const response = await apiClient.post<GapGenerateResponse>(
    "/gaps/generate",
    payload
  );
  return response.data;
}

/**
 * Create a manual gap / inspection finding.
 * Permitted roles: HOD.
 */
export async function createGapApi(
  payload: GapCreatePayload
): Promise<Gap> {
  const response = await apiClient.post<Gap>("/gaps", payload);
  return response.data;
}

/**
 * Update gap status, severity, or recommendations.
 * Permitted roles: HOD.
 */
export async function updateGapApi(
  gapId: string,
  payload: GapUpdatePayload
): Promise<Gap> {
  const response = await apiClient.patch<Gap>(`/gaps/${gapId}`, payload);
  return response.data;
}

/**
 * Create a corrective action item on a gap assigned to faculty.
 * Permitted roles: HOD, or assigned Faculty.
 */
export async function createCorrectiveActionApi(
  gapId: string,
  payload: CorrectiveActionCreatePayload
): Promise<CorrectiveAction> {
  const response = await apiClient.post<CorrectiveAction>(
    `/gaps/${gapId}/actions`,
    payload
  );
  return response.data;
}

/**
 * Update corrective action status and completion notes.
 */
export async function updateCorrectiveActionApi(
  actionId: string,
  payload: CorrectiveActionUpdatePayload
): Promise<CorrectiveAction> {
  const response = await apiClient.patch<CorrectiveAction>(
    `/gaps/actions/${actionId}`,
    payload
  );
  return response.data;
}

/**
 * List overdue corrective actions.
 */
export async function getOverdueActionsApi(
  department?: string
): Promise<CorrectiveAction[]> {
  const response = await apiClient.get<CorrectiveAction[]>("/gaps/actions/overdue", {
    params: { department },
  });
  return response.data;
}
