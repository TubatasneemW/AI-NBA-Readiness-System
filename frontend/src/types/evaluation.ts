import { EvaluationStatus } from "./criteria";

export interface EvaluationTriggerRequest {
  academic_year_id: string;
  department: string;
  context: Record<string, unknown>;
  notes?: string;
}

export interface RequirementEvaluationOut {
  id: string;
  requirement_id: string;
  academic_year_id: string;
  department: string;
  status: EvaluationStatus;
  score_attained: number;
  max_score: number;
  mode: string;
  deterministic_metrics?: Record<string, unknown> | null;
  limitations?: string[] | null;
  ai_interpretation?: string | null;
  ai_findings?: Record<string, unknown> | null;
  ai_confidence?: number | null;
  notes?: string | null;
  evaluated_at: string;
}

export type AttainmentMethodologyStatus =
  | "NOT_CONFIGURED"
  | "NEEDS_RULE_CLARIFICATION"
  | "CONFIGURED";

export interface AttainmentSettings {
  isConfigured: boolean;
  benchmarkPercentage: number; // e.g. 60% marks required per student
  targetStudentAttainmentPct: number; // e.g. 70% of students must cross benchmark
  directWeightagePct: number; // e.g. 80% direct
  indirectWeightagePct: number; // e.g. 20% indirect
  methodologyDocumentReference?: string;
}

export interface ComponentAttainmentBreakdown {
  assessmentSchemeId: string;
  assessmentName: string; // e.g., "CIE-I", "CIE-II", "SEE"
  maxMarks: number;
  weightage: number;
  studentCount: number;
  studentsMeetingBenchmark: number;
  percentageMeetingBenchmark: number;
  attainmentLevel: number; // 0: <50%, 1: 50-59%, 2: 60-69%, 3: >=70%
}

export interface COAttainmentRow {
  coId: string;
  coCode: string;
  coDescription: string;
  totalStudentsAssessed: number;
  componentBreakdowns: ComponentAttainmentBreakdown[];
  directAttainmentPercentage: number;
  directAttainmentLevel: number; // Scale 1–3
  indirectAttainmentPercentage: number | null;
  indirectAttainmentLevel: number | null;
  combinedAttainmentScore: number | null;
  status: "CALCULATED" | "NEEDS_RULE_CLARIFICATION" | "INSUFFICIENT_DATA";
}

export interface COPOMappingDetail {
  coId: string;
  coCode: string;
  targetId: string; // PO id or PSO id
  targetCode: string; // e.g. "PO1", "PSO1"
  targetTitle?: string;
  targetDescription?: string;
  correlationLevel: number; // 1, 2, 3 or 0
  mappingRationale?: string | null;
}

export interface PreflightInputItem {
  key: string;
  label: string;
  present: boolean;
  value?: unknown;
}

export interface RequirementPreflightCheck {
  requirementId: string;
  requirementCode: string;
  requirementTitle: string;
  weightage: number;
  evaluationRuleKey: string;
  ready: boolean;
  canEvaluate: boolean; // false if user is not HOD/Admin or critical data missing
  status: EvaluationStatus;
  inputs: PreflightInputItem[];
  missingInputs: string[];
  requiresClarification: boolean;
  clarificationReason?: string;
  suggestedAction: string;
  constructedContext: Record<string, unknown>;
}

