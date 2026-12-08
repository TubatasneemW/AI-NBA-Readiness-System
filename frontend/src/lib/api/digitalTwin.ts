import { apiClient } from "./client";
import {
  CriterionReadinessAnalytics,
  DataCompletenessSummary,
  DigitalTwinSnapshotResponse,
  EvaluationSnapshotRecord,
} from "@/types/digitalTwin";

export async function getDigitalTwinSnapshotApi(
  department: string,
  academic_year_id: string
): Promise<DigitalTwinSnapshotResponse> {
  const response = await apiClient.get<DigitalTwinSnapshotResponse>("/digital-twin/snapshot", {
    params: { department, academic_year_id },
  });
  return response.data;
}

export async function getDataCompletenessApi(
  department: string,
  academic_year_id: string
): Promise<DataCompletenessSummary> {
  const response = await apiClient.get<DataCompletenessSummary>("/digital-twin/completeness", {
    params: { department, academic_year_id },
  });
  return response.data;
}

export async function getCriterionAnalyticsApi(
  criterion_id_or_code: string,
  department: string,
  academic_year_id: string
): Promise<CriterionReadinessAnalytics> {
  const response = await apiClient.get<CriterionReadinessAnalytics>(
    `/digital-twin/criteria/${criterion_id_or_code}`,
    {
      params: { department, academic_year_id },
    }
  );
  return response.data;
}

export async function getDigitalTwinHistoryApi(
  department: string,
  academic_year_id: string
): Promise<EvaluationSnapshotRecord[]> {
  const response = await apiClient.get<EvaluationSnapshotRecord[]>("/digital-twin/history", {
    params: { department, academic_year_id },
  });
  return response.data;
}

