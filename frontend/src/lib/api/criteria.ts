import { apiClient } from "./client";
import {
  DocumentItem,
  NBACriterion,
  NBARequirement,
  RequirementEvaluation,
} from "@/types/criteria";

export async function getCriteriaApi(): Promise<NBACriterion[]> {
  const response = await apiClient.get<NBACriterion[]>("/nba/criteria");
  return response.data;
}

export async function getCriterionApi(criterion_id: string): Promise<NBACriterion> {
  const response = await apiClient.get<NBACriterion>(`/nba/criteria/${criterion_id}`);
  return response.data;
}

export async function getRequirementsApi(criterion_id: string): Promise<NBARequirement[]> {
  const response = await apiClient.get<NBARequirement[]>(
    `/nba/criteria/${criterion_id}/requirements`
  );
  return response.data;
}

export async function getRequirementEvaluationsApi(
  requirement_id: string,
  academic_year_id?: string,
  department?: string
): Promise<RequirementEvaluation[]> {
  const response = await apiClient.get<RequirementEvaluation[]>(
    `/nba/requirements/${requirement_id}/evaluations`,
    {
      params: { academic_year_id, department },
    }
  );
  return response.data;
}

export async function getDocumentsApi(params?: {
  academic_year_id?: string;
  department?: string;
  validation_status?: string;
}): Promise<DocumentItem[]> {
  const response = await apiClient.get<DocumentItem[]>("/documents", { params });
  return response.data;
}

