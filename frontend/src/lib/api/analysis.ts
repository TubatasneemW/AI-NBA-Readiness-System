import { apiClient } from "./client";
import {
  RAGQueryIn,
  RAGQueryOut,
  AIAnalysisTriggerIn,
  AIAnalysisOut,
} from "@/types/analysis";

/**
 * Retrieve semantic RAG chunks for an inspection query.
 * Permitted roles: Any authenticated user.
 */
export async function retrieveChunksApi(
  payload: RAGQueryIn
): Promise<RAGQueryOut> {
  const response = await apiClient.post<RAGQueryOut>(
    "/analysis/retrieve",
    payload
  );
  return response.data;
}

/**
 * Trigger AI-assisted qualitative interpretation and gap recommendations.
 * Permitted roles: HOD.
 * Note: AI findings never set requirement status (ai_drives_compliance is strictly False).
 */
export async function triggerAIAnalysisApi(
  payload: AIAnalysisTriggerIn
): Promise<AIAnalysisOut> {
  const response = await apiClient.post<AIAnalysisOut>(
    "/analysis/ai-analysis",
    payload
  );
  return response.data;
}

