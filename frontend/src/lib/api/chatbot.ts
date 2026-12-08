import { apiClient } from "./client";

export interface ChatMessageItem {
  role: "user" | "assistant";
  content: string;
}

export interface SourceCitationItem {
  title: string;
  section?: string;
  snippet: string;
  document_name?: string;
  page_number?: number;
  criterion?: string;
}

export interface ChatQueryRequestPayload {
  message: string;
  criterion_context?: string;
  history?: ChatMessageItem[];
}

export interface ChatQueryResponsePayload {
  answer: string;
  sources: SourceCitationItem[];
  criterion_context?: string;
  model_used?: string | null;
  is_live_llm?: boolean;
}

/**
 * Ask the NBA AI Chatbot a question.
 * Endpoint: POST /api/v1/chatbot/query
 */
export async function queryChatbotApi(
  payload: ChatQueryRequestPayload
): Promise<ChatQueryResponsePayload> {
  const response = await apiClient.post<ChatQueryResponsePayload>(
    "/chatbot/query",
    payload
  );
  return response.data;
}
