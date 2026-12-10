import { apiClient } from "./client";
import { EvaluationTriggerRequest, RequirementEvaluationOut } from "@/types/evaluation";

/**
 * Trigger deterministic rule evaluation for an NBA requirement.
 * Endpoint: POST /api/v1/nba/requirements/{id}/evaluate
 * Permitted roles: HOD.
 */
export async function triggerRequirementEvaluationApi(
  requirementId: string,
  payload: EvaluationTriggerRequest
): Promise<RequirementEvaluationOut> {
  const response = await apiClient.post<RequirementEvaluationOut>(
    `/nba/requirements/${requirementId}/evaluate`,
    payload
  );
  return response.data;
}

/**
 * Fetch historical evaluations for an NBA requirement.
 * Endpoint: GET /api/v1/nba/requirements/{id}/evaluations
 * Permitted roles: Any authenticated user.
 */
export async function getRequirementEvaluationsApi(
  requirementId: string,
  academicYearId?: string,
  department?: string,
  limit: number = 20
): Promise<RequirementEvaluationOut[]> {
  const response = await apiClient.get<RequirementEvaluationOut[]>(
    `/nba/requirements/${requirementId}/evaluations`,
    {
      params: {
        academic_year_id: academicYearId,
        department,
        limit,
      },
    }
  );
  return response.data;
}

/**
 * Fetch live aggregated auto-context for an NBA criterion.
 * Endpoint: GET /api/v1/nba/criteria/{criterion_code}/auto-context
 */
export async function getCriterionAutoContextApi(
  criterionCode: string,
  department: string = "Computer Science & Engineering",
  academicYearId?: string
): Promise<{ criterion_code: string; department: string; context: Record<string, unknown> }> {
  const response = await apiClient.get<{
    criterion_code: string;
    department: string;
    context: Record<string, unknown>;
  }>(`/nba/criteria/${criterionCode}/auto-context`, {
    params: {
      department,
      academic_year_id: academicYearId,
    },
  });
  return response.data;
}

