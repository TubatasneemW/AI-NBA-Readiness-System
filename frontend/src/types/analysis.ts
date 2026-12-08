export interface ChunkMatchOut {
  chunk_id: string;
  document_id: string;
  document_name: string;
  page_number: number;
  section_heading?: string | null;
  content: string;
  similarity_score?: number | null;
}

export interface RAGQueryIn {
  query: string;
  top_k?: number;
  department?: string;
  academic_year_id?: string;
  criterion_code?: string;
}

export interface RAGQueryOut {
  query: string;
  results: ChunkMatchOut[];
  total: number;
  embedding_available: boolean;
}

export interface AIFindingItem {
  category?: string;
  title: string;
  observation?: string;
  severity?: string;
  evidence_citations?: string[];
  recommendation?: string;
}

export interface AIAnalysisTriggerIn {
  requirement_id: string;
  academic_year_id: string;
  department: string;
  analysis_task?: string;
  top_k_passages?: number;
}

export interface AIAnalysisOut {
  request_id: string;
  correlation_id: string;
  criterion_code: string;
  status: string;
  summary?: string | null;
  findings: AIFindingItem[];
  recommended_actions: string[];
  confidence_score?: number | null;
  limitations: string[];
  execution_time_ms?: number | null;
  error?: string | null;
  ai_drives_compliance: boolean; // ALWAYS false
}

