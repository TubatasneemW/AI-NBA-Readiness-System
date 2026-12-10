"use client";

import React, { useState } from "react";
import { NBARequirement, DocumentItem } from "@/types/criteria";
import { createGapApi } from "@/lib/api/gaps";
import { retrieveChunksApi } from "@/lib/api/analysis";
import { ChunkMatchOut } from "@/types/analysis";
import {
  MessageSquarePlus,
  Search,
  Shield,
  UserCheck,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface MockInspectionTeamSectionProps {
  requirements: NBARequirement[];
  documents?: DocumentItem[];
  department: string;
  academicYearId: string;
  isHOD?: boolean;
  onFindingCreated: () => void;
}

interface ReviewerPersona {
  id: string;
  name: string;
  designation: string;
  specialty: string;
  focusCriteria: string[];
}

const MOCK_REVIEWERS: ReviewerPersona[] = [
  {
    id: "rev-1",
    name: "Prof. Arvind Sharma (Simulated)",
    designation: "Senior Peer Reviewer — Curriculum & Pedagogy",
    specialty: "Outcome-Based Education & CO-PO Articulation",
    focusCriteria: ["CRITERION_3"],
  },
  {
    id: "rev-2",
    name: "Dr. Meenakshi Sundaram (Simulated)",
    designation: "Peer Team Member — Faculty & Student Systems",
    specialty: "Faculty Cadre, SFR, R&D and Student Outcomes",
    focusCriteria: ["CRITERION_4", "CRITERION_5", "CRITERION_6"],
  },
];

export const MockInspectionTeamSection: React.FC<MockInspectionTeamSectionProps> = ({
  requirements,
  department,
  academicYearId,
  onFindingCreated,
}) => {
  const [selectedReviewerId, setSelectedReviewerId] = useState<string>(MOCK_REVIEWERS[0].id);
  const [selectedReqId, setSelectedReqId] = useState<string>(requirements[0]?.id || "");
  const [isSearchingChunks, setIsSearchingChunks] = useState(false);
  const [retrievedChunks, setRetrievedChunks] = useState<ChunkMatchOut[]>([]);
  const [showObservationModal, setShowObservationModal] = useState(false);

  // Observation form fields
  const [obsTitle, setObsTitle] = useState("");
  const [obsDesc, setObsDesc] = useState("");
  const [obsSeverity, setObsSeverity] = useState<"HIGH" | "MEDIUM" | "LOW">("MEDIUM");
  const [obsRecommendation, setObsRecommendation] = useState("");
  const [isSubmittingFinding, setIsSubmittingFinding] = useState(false);

  const selectedReviewer = MOCK_REVIEWERS.find((r) => r.id === selectedReviewerId) || MOCK_REVIEWERS[0];
  const selectedReq = requirements.find((r) => r.id === selectedReqId) || requirements[0];

  const handleInspectPassages = async () => {
    if (!selectedReq) return;
    setIsSearchingChunks(true);
    try {
      const res = await retrieveChunksApi({
        query: `${selectedReq.title} ${selectedReq.description || ""}`,
        top_k: 5,
        department,
        academic_year_id: academicYearId,
      });
      setRetrievedChunks(res.results);
    } catch {
      setRetrievedChunks([]);
    } finally {
      setIsSearchingChunks(false);
    }
  };

  const handleCreateObservation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReq || !obsTitle.trim() || !obsDesc.trim()) return;

    setIsSubmittingFinding(true);
    try {
      await createGapApi({
        requirement_id: selectedReq.id,
        criterion_id: selectedReq.criterion_id,
        academic_year_id: academicYearId,
        department,
        title: `[${selectedReviewer.name.split(" ")[1]}] ${obsTitle.trim()}`,
        description: `${obsDesc.trim()}\n\nObserver: ${selectedReviewer.name} (${selectedReviewer.designation})`,
        severity: obsSeverity,
        recommended_action: obsRecommendation.trim() || undefined,
      });

      setShowObservationModal(false);
      setObsTitle("");
      setObsDesc("");
      setObsRecommendation("");
      onFindingCreated();
    } catch (err: unknown) {
      alert("Failed to record observation: " + (err instanceof Error ? err.message : "Unknown error"));
    } finally {
      setIsSubmittingFinding(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Reviewer Persona Selector */}
      <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-[#EAF3EF] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#185C4A]">
                Simulation Mode
              </span>
              <span className="text-xs text-[#78847F]">•</span>
              <span className="text-xs font-semibold text-[#78847F]">
                Mock Inspection Workflow
              </span>
            </div>
            <h3 className="mt-1 text-sm font-bold text-[#26332F]">
              Simulated Peer Reviewer Panel
            </h3>
            <p className="text-xs text-[#78847F]">
              Review requirements, verify evidence documents, inspect extracted RAG passages, and record audit observations.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {MOCK_REVIEWERS.map((rev) => (
              <button
                key={rev.id}
                type="button"
                onClick={() => setSelectedReviewerId(rev.id)}
                className={cn(
                  "flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-all text-left",
                  selectedReviewerId === rev.id
                    ? "border-[#185C4A] bg-[#EAF3EF] text-[#185C4A] shadow-xs"
                    : "border-[#E3E7DE] bg-white text-[#78847F] hover:bg-[#F7F8F4]"
                )}
              >
                <UserCheck className="h-4 w-4 shrink-0" />
                <div>
                  <div className="font-bold text-[#26332F]">{rev.name}</div>
                  <div className="text-[10px] text-[#78847F]">{rev.specialty}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Audit Inspection Card */}
      {selectedReq && (
        <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E3E7DE]">
            <div>
              <label htmlFor="checkpoint-select" className="text-[10px] font-bold uppercase tracking-wider text-[#78847F]">
                Active Audit Checkpoint
              </label>
              <select
                id="checkpoint-select"
                value={selectedReqId}
                onChange={(e) => {
                  setSelectedReqId(e.target.value);
                  setRetrievedChunks([]);
                }}
                className="mt-1 block rounded-lg border border-[#D1D8CD] bg-white px-3 py-1.5 text-xs font-bold text-[#26332F] focus:border-[#185C4A] focus:outline-none"
              >
                {requirements.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.code} — {r.title} ({r.weightage} Marks)
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleInspectPassages}
                disabled={isSearchingChunks}
                className="flex items-center gap-1.5 rounded-lg border border-[#185C4A] bg-white px-3 py-1.5 text-xs font-semibold text-[#185C4A] hover:bg-[#EAF3EF] transition-colors"
              >
                <Search className="h-3.5 w-3.5" />
                <span>{isSearchingChunks ? "Searching Evidence..." : "Inspect Evidence Passages"}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowObservationModal(true)}
                className="flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[#13493B] transition-colors"
              >
                <MessageSquarePlus className="h-3.5 w-3.5" />
                <span>Record Reviewer Observation</span>
              </button>
            </div>
          </div>

          {/* Requirement Info */}
          <div className="rounded-lg bg-[#F7F8F4] p-3 text-xs space-y-1">
            <div className="font-bold text-[#26332F]">{selectedReq.title}</div>
            <div className="text-[11px] text-[#78847F]">{selectedReq.description || "No official description recorded."}</div>
            {selectedReq.is_mandatory && (
              <div className="pt-1 text-[10px] font-semibold text-[#C65D55]">Required checkpoint</div>
            )}
          </div>

          {/* Retrieved Evidence Chunks */}
          {retrievedChunks.length > 0 && (
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between text-xs font-bold text-[#26332F]">
                <span>Matching passages from your documents ({retrievedChunks.length})</span>
                <span className="text-[11px] text-[#78847F]">AI-matched</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {retrievedChunks.map((chunk) => (
                  <div
                    key={chunk.chunk_id}
                    className="rounded-lg border border-[#E3E7DE] bg-white p-3 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#185C4A] truncate max-w-[200px]" title={chunk.document_name}>
                        {chunk.document_name}
                      </span>
                      <span className="text-[10px] text-[#78847F]">Page {chunk.page_number}</span>
                    </div>
                    {chunk.section_heading && (
                      <div className="text-[10px] font-semibold text-[#438F83] uppercase">
                        {chunk.section_heading}
                      </div>
                    )}
                    <p className="text-[11px] text-[#26332F] bg-[#F7F8F4] p-2 rounded border border-[#E3E7DE] line-clamp-4">
                      {chunk.content}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Record Observation Modal */}
      {showObservationModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={handleCreateObservation}
            className="w-full max-w-lg rounded-xl border border-[#E3E7DE] bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#E3E7DE] pb-3">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-[#185C4A]" />
                <h4 className="text-sm font-bold text-[#26332F]">
                  Record Inspection Observation
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setShowObservationModal(false)}
                className="text-xs text-[#78847F] hover:text-[#26332F]"
              >
                ✕
              </button>
            </div>

            <div className="text-xs space-y-3">
              <div>
                <span className="font-semibold text-[#78847F] block uppercase text-[10px]">
                  Reviewer Persona
                </span>
                <span className="font-bold text-[#26332F]">
                  {selectedReviewer.name} ({selectedReviewer.designation})
                </span>
              </div>

              <div>
                <label className="font-semibold text-[#26332F] block">
                  Observation Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Missing indirect exit survey records for CO attainment verification"
                  value={obsTitle}
                  onChange={(e) => setObsTitle(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D1D8CD] p-2 text-xs focus:border-[#185C4A] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-[#26332F] block">
                    Severity *
                  </label>
                  <select
                    value={obsSeverity}
                    onChange={(e) => setObsSeverity(e.target.value as "HIGH" | "MEDIUM" | "LOW")}
                    className="mt-1 w-full rounded-lg border border-[#D1D8CD] p-2 text-xs focus:border-[#185C4A] focus:outline-none"
                  >
                    <option value="HIGH">High (Critical Gap)</option>
                    <option value="MEDIUM">Medium (Audit Concern)</option>
                    <option value="LOW">Low (Minor Advisory)</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-[#78847F] block">
                    Associated Checkpoint
                  </label>
                  <input
                    type="text"
                    disabled
                    value={selectedReq?.code || ""}
                    className="mt-1 w-full rounded-lg border border-[#D1D8CD] bg-[#F7F8F4] p-2 text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-[#26332F] block">
                  Detailed Finding & Reviewer Observation *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Describe the specific discrepancy, missing evidentiary artifact, or compliance concern..."
                  value={obsDesc}
                  onChange={(e) => setObsDesc(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D1D8CD] p-2 text-xs focus:border-[#185C4A] focus:outline-none"
                />
              </div>

              <div>
                <label className="font-semibold text-[#26332F] block">
                  Suggested Corrective Action / Recommendation
                </label>
                <textarea
                  rows={2}
                  placeholder="Recommended remedial action to be taken by faculty before the official inspection..."
                  value={obsRecommendation}
                  onChange={(e) => setObsRecommendation(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D1D8CD] p-2 text-xs focus:border-[#185C4A] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#E3E7DE]">
              <button
                type="button"
                onClick={() => setShowObservationModal(false)}
                className="rounded-lg border border-[#D1D8CD] px-3 py-1.5 text-xs font-semibold text-[#78847F] hover:bg-[#F7F8F4]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmittingFinding}
                className="rounded-lg bg-[#185C4A] px-4 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[#13493B]"
              >
                {isSubmittingFinding ? "Recording..." : "Record Observation"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
