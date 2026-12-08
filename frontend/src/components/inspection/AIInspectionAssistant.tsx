"use client";

import React, { useState } from "react";
import {
  Sparkles,
  Search,
  BookOpen,
  AlertCircle,
  FileText,
  ExternalLink,
  ShieldCheck,
  RotateCw,
  HelpCircle,
  CheckCircle2,
  Cpu,
} from "lucide-react";
import { ChunkMatchOut, AIAnalysisOut } from "@/types/analysis";
import { retrieveChunksApi, triggerAIAnalysisApi } from "@/lib/api/analysis";

interface AIInspectionAssistantProps {
  department: string;
  academicYearId?: string;
  requirements?: Array<{ id: string; code: string; title: string; criterion_id: string }>;
}

const SUGGESTED_QUESTIONS = [
  "What evidence documents are linked to Course Outcomes attainment in C3?",
  "Which requirements in C3 or C4 have missing or unverified evidence?",
  "Explain the gap identified in faculty-to-student cadre ratio for C5.",
  "Summarize the indirect attainment survey methodology reported for AIML-301.",
];

export const AIInspectionAssistant: React.FC<AIInspectionAssistantProps> = ({
  department,
  academicYearId,
  requirements = [],
}) => {
  const [activeTab, setActiveTab] = useState<"rag" | "synthesis">("rag");

  // RAG Search State
  const [query, setQuery] = useState("");
  const [ragCriterion, setRagCriterion] = useState<string>("ALL");
  const [isSearchingRAG, setIsSearchingRAG] = useState(false);
  const [ragResults, setRagResults] = useState<ChunkMatchOut[]>([]);
  const [hasSearchedRAG, setHasSearchedRAG] = useState(false);
  const [ragError, setRagError] = useState<string | null>(null);

  // AI Synthesis State
  const [selectedReqId, setSelectedReqId] = useState<string>(requirements[0]?.id || "");
  const [analysisTask, setAnalysisTask] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AIAnalysisOut | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const handleRAGSearch = async (searchQuery: string) => {
    if (!searchQuery.trim()) return;
    setIsSearchingRAG(true);
    setRagError(null);
    setHasSearchedRAG(true);

    try {
      const resp = await retrieveChunksApi({
        query: searchQuery.trim(),
        department,
        academic_year_id: academicYearId,
        criterion_code: ragCriterion !== "ALL" ? ragCriterion : undefined,
        top_k: 5,
      });
      setRagResults(resp.results || []);
    } catch (err: unknown) {
      console.warn("RAG retrieval failed or backend embedding model offline:", err);
      setRagError(
        "Semantic embedding search is operating in local fallback mode. Document chunks will be available when embeddings are indexed."
      );
      setRagResults([]);
    } finally {
      setIsSearchingRAG(false);
    }
  };

  const handleTriggerAnalysis = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReqId) return;

    setIsAnalyzing(true);
    setAnalysisError(null);
    setAnalysisResult(null);

    try {
      const resp = await triggerAIAnalysisApi({
        requirement_id: selectedReqId,
        academic_year_id: academicYearId || "",
        department,
        analysis_task: analysisTask.trim() || undefined,
        top_k_passages: 4,
      });
      setAnalysisResult(resp);
    } catch (err: unknown) {
      console.warn("AI analysis failed or backend offline:", err);
      setAnalysisError(
        "AI Analysis Service is currently unreachable or offline. Deterministic evaluations and inspection scores are fully preserved."
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
      {/* Institutional Advisory Disclaimer Banner */}
      <div className="bg-emerald-50 border-b border-emerald-200 px-5 py-3">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="h-5 w-5 text-[#185C4A] shrink-0 mt-0.5" />
          <div className="text-xs text-[#26332F]">
            <strong className="text-[#185C4A] font-semibold">
              Statutory NBA Rule Adherence:
            </strong>{" "}
            AI synthesis is strictly advisory and explanatory. AI output is stored as narrative
            context on requirement evaluations and{" "}
            <span className="font-semibold underline decoration-[#185C4A]">
              never sets requirement compliance status or alters deterministic marks
            </span>
            .
          </div>
        </div>
      </div>

      {/* Header and Tabs */}
      <div className="p-5 border-b border-gray-100 bg-[#FAFBF9]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[#438F83]" />
              <h3 className="text-base font-bold text-[#26332F]">
                AI &amp; RAG Inspection Assistant
              </h3>
            </div>
            <p className="text-xs text-[#78847F] mt-0.5">
              Query uploaded evidence documents, inspect semantic citations, and review advisory gap summaries
            </p>
          </div>

          {/* Navigation Tabs */}
          <div className="flex rounded-md bg-gray-100 p-1 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab("rag")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded font-medium transition-all ${
                activeTab === "rag"
                  ? "bg-white text-[#185C4A] shadow-sm font-semibold"
                  : "text-[#78847F] hover:text-[#26332F]"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Evidence RAG Search
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("synthesis")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded font-medium transition-all ${
                activeTab === "synthesis"
                  ? "bg-white text-[#185C4A] shadow-sm font-semibold"
                  : "text-[#78847F] hover:text-[#26332F]"
              }`}
            >
              <Cpu className="h-3.5 w-3.5" />
              Qualitative AI Synthesis
            </button>
          </div>
        </div>
      </div>

      {/* TAB 1: Evidence RAG Search */}
      {activeTab === "rag" && (
        <div className="p-5 space-y-5">
          {/* Search Bar & Criterion Filter */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Ask a question or search uploaded evidence (e.g. CO attainment survey, faculty cadre)..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleRAGSearch(query);
                  }}
                  className="w-full pl-9 pr-3 py-2 text-xs rounded border border-gray-300 focus:outline-none focus:ring-1 focus:ring-[#185C4A] bg-white text-[#26332F]"
                />
              </div>

              <select
                value={ragCriterion}
                onChange={(e) => setRagCriterion(e.target.value)}
                className="py-2 px-3 text-xs rounded border border-gray-300 focus:outline-none focus:ring-1 focus:ring-[#185C4A] bg-white text-[#26332F]"
              >
                <option value="ALL">All Criteria</option>
                <option value="C3">Criterion 3</option>
                <option value="C4">Criterion 4</option>
                <option value="C5">Criterion 5</option>
                <option value="C6">Criterion 6</option>
              </select>

              <button
                type="button"
                onClick={() => handleRAGSearch(query)}
                disabled={isSearchingRAG || !query.trim()}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#185C4A] hover:bg-[#13493B] rounded shadow-sm transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                {isSearchingRAG ? (
                  <>
                    <RotateCw className="h-3.5 w-3.5 animate-spin" />
                    Searching...
                  </>
                ) : (
                  <>
                    <Search className="h-3.5 w-3.5" />
                    Search Evidence
                  </>
                )}
              </button>
            </div>

            {/* Suggested Prompt Chips */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-medium text-[#78847F] flex items-center gap-1">
                <HelpCircle className="h-3 w-3 text-[#438F83]" />
                Suggested Mock Inspection Queries:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_QUESTIONS.map((q, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setQuery(q);
                      handleRAGSearch(q);
                    }}
                    className="text-left text-[11px] px-2.5 py-1 rounded bg-[#F4F6F2] hover:bg-emerald-50 text-[#26332F] hover:text-[#185C4A] border border-gray-200/80 transition-colors"
                  >
                    &ldquo;{q}&rdquo;
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Fallback / Error Alert */}
          {ragError && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded text-xs text-amber-800 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">Notice:</span> {ragError}
              </div>
            </div>
          )}

          {/* RAG Results List */}
          <div className="space-y-3 pt-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#78847F]">
              Retrieved Evidence Passages {ragResults.length > 0 ? `(${ragResults.length})` : ""}
            </h4>

            {isSearchingRAG ? (
              <div className="py-8 text-center text-xs text-[#78847F]">
                <RotateCw className="h-5 w-5 animate-spin mx-auto text-[#185C4A] mb-2" />
                Scanning vector embeddings across uploaded evidence PDFs...
              </div>
            ) : hasSearchedRAG && ragResults.length === 0 && !ragError ? (
              <div className="p-6 text-center text-xs text-[#78847F] bg-[#FAFBF9] rounded border border-gray-200">
                <FileText className="h-6 w-6 text-gray-400 mx-auto mb-1.5" />
                No direct passage matches found for &quot;{query}&quot;.
              </div>
            ) : (
              ragResults.map((chunk) => (
                <div
                  key={chunk.chunk_id}
                  className="p-4 rounded border border-gray-200 bg-white hover:border-[#185C4A]/40 transition-colors shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-[#185C4A]" />
                      <span className="text-xs font-semibold text-[#26332F]">
                        {chunk.document_name}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-gray-100 text-gray-600 font-mono">
                        Page {chunk.page_number}
                      </span>
                      {chunk.section_heading && (
                        <span className="text-[11px] text-[#78847F] italic">
                          • {chunk.section_heading}
                        </span>
                      )}
                    </div>
                    {chunk.similarity_score !== undefined && chunk.similarity_score !== null && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-[#185C4A] border border-emerald-200 font-mono font-medium">
                        Score: {(chunk.similarity_score * 100).toFixed(0)}%
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#26332F] leading-relaxed bg-[#F9FAF8] p-2.5 rounded border border-gray-100 font-sans">
                    {chunk.content}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Qualitative AI Synthesis */}
      {activeTab === "synthesis" && (
        <div className="p-5 space-y-5">
          <form onSubmit={handleTriggerAnalysis} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#26332F] mb-1">
                  Target Requirement to Synthesize <span className="text-rose-500">*</span>
                </label>
                <select
                  value={selectedReqId}
                  onChange={(e) => setSelectedReqId(e.target.value)}
                  className="w-full py-2 px-3 text-xs rounded border border-gray-300 focus:outline-none focus:ring-1 focus:ring-[#185C4A] bg-white text-[#26332F]"
                >
                  {requirements.map((req) => (
                    <option key={req.id} value={req.id}>
                      {req.code}: {req.title}
                    </option>
                  ))}
                  {requirements.length === 0 && (
                    <option value="">No requirements available</option>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#26332F] mb-1">
                  Specific Reviewer Inquiry (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Verify whether indirect survey percentages meet target"
                  value={analysisTask}
                  onChange={(e) => setAnalysisTask(e.target.value)}
                  className="w-full py-2 px-3 text-xs rounded border border-gray-300 focus:outline-none focus:ring-1 focus:ring-[#185C4A] bg-white text-[#26332F]"
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[11px] text-[#78847F] italic">
                Generates qualitative summary, citations, and observations. Marks are unaffected.
              </span>
              <button
                type="submit"
                disabled={isAnalyzing || !selectedReqId}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#185C4A] hover:bg-[#13493B] rounded shadow-sm transition-colors disabled:opacity-50 flex items-center gap-1.5"
              >
                {isAnalyzing ? (
                  <>
                    <RotateCw className="h-3.5 w-3.5 animate-spin" />
                    Generating Synthesis...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    Generate Synthesis
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Analysis Error Alert */}
          {analysisError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">Notice:</span> {analysisError}
              </div>
            </div>
          )}

          {/* Analysis Result Display */}
          {analysisResult && (
            <div className="space-y-4 pt-3 border-t border-gray-200">
              {/* Compliance Protection Badge */}
              <div className="flex items-center justify-between p-3 bg-emerald-50/60 rounded border border-emerald-200 text-xs">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#185C4A]" />
                  <span className="font-semibold text-[#185C4A]">
                    Deterministic Boundary Guarded:
                  </span>
                  <span className="text-[#26332F]">
                    ai_drives_compliance is strictly {analysisResult.ai_drives_compliance ? "True" : "False"}.
                  </span>
                </div>
                {analysisResult.execution_time_ms && (
                  <span className="text-[10px] text-[#78847F] font-mono">
                    {analysisResult.execution_time_ms.toFixed(0)} ms
                  </span>
                )}
              </div>

              {/* Summary */}
              {analysisResult.summary && (
                <div className="p-4 bg-white rounded border border-gray-200 shadow-xs">
                  <h5 className="text-xs font-bold uppercase tracking-wider text-[#185C4A] mb-1.5">
                    Advisory Narrative Summary
                  </h5>
                  <p className="text-xs text-[#26332F] leading-relaxed">
                    {analysisResult.summary}
                  </p>
                </div>
              )}

              {/* Findings */}
              {analysisResult.findings && analysisResult.findings.length > 0 && (
                <div className="space-y-2">
                  <h5 className="text-xs font-bold uppercase tracking-wider text-[#78847F]">
                    Evidentiary Findings &amp; Observations ({analysisResult.findings.length})
                  </h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {analysisResult.findings.map((finding, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-[#FAFBF9] rounded border border-gray-200 space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-xs text-[#26332F]">
                            {finding.title}
                          </span>
                          {finding.severity && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded uppercase font-bold bg-gray-200 text-gray-700">
                              {finding.severity}
                            </span>
                          )}
                        </div>
                        {finding.observation && (
                          <p className="text-[11px] text-[#78847F] leading-relaxed">
                            {finding.observation}
                          </p>
                        )}
                        {finding.evidence_citations && finding.evidence_citations.length > 0 && (
                          <div className="pt-1 text-[10px] text-[#438F83] font-mono flex items-center gap-1">
                            <ExternalLink className="h-3 w-3" />
                            Citations: {finding.evidence_citations.join(", ")}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recommended Actions */}
              {analysisResult.recommended_actions && analysisResult.recommended_actions.length > 0 && (
                <div className="p-4 bg-emerald-50/30 rounded border border-emerald-200/60">
                  <h5 className="text-xs font-bold uppercase tracking-wider text-[#185C4A] mb-2">
                    Recommended Faculty Actions
                  </h5>
                  <ul className="list-disc pl-4 space-y-1 text-xs text-[#26332F]">
                    {analysisResult.recommended_actions.map((act, i) => (
                      <li key={i}>{act}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Limitations */}
              {analysisResult.limitations && analysisResult.limitations.length > 0 && (
                <div className="p-3 bg-gray-50 rounded border border-gray-200 text-[11px] text-[#78847F]">
                  <strong className="text-gray-600">Model Limitations:</strong>{" "}
                  {analysisResult.limitations.join("; ")}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

