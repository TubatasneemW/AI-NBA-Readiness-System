"use client";

import React, { useState, useEffect } from "react";
import {
  GitMerge,
  Plus,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import {
  COPOMappingItem,
  COPSOMappingItem,
  CourseOutcomeItem,
  ProgramOutcomeItem,
  ProgramSpecificOutcomeItem,
  SubjectItem,
} from "@/types/evidence";
import {
  createCOPOMappingApi,
  createCOPSOMappingApi,
  getCOPOMappingsApi,
  getCOPSOMappingsApi,
  getCourseOutcomesApi,
  getProgramOutcomesApi,
  getProgramSpecificOutcomesApi,
  getSubjectsApi,
} from "@/lib/api/curriculum";

interface COPOPSOMappingFormProps {
  department: string;
  academicYearId: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export const COPOPSOMappingForm: React.FC<COPOPSOMappingFormProps> = ({
  department,
  academicYearId,
  onSuccess,
  onCancel,
}) => {
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("");
  const [courseOutcomes, setCourseOutcomes] = useState<CourseOutcomeItem[]>([]);
  const [selectedCOId, setSelectedCOId] = useState<string>("");

  const [pos, setPos] = useState<ProgramOutcomeItem[]>([]);
  const [psos, setPsos] = useState<ProgramSpecificOutcomeItem[]>([]);

  const [targetType, setTargetType] = useState<"PO" | "PSO">("PO");
  const [selectedTargetId, setSelectedTargetId] = useState<string>("");
  const [correlationLevel, setCorrelationLevel] = useState<number>(3); // 1, 2, or 3

  const [existingPOMappings, setExistingPOMappings] = useState<COPOMappingItem[]>([]);
  const [existingPSOMappings, setExistingPSOMappings] = useState<COPSOMappingItem[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  // Load subjects, POs, PSOs
  useEffect(() => {
    const init = async () => {
      setIsLoading(true);
      try {
        const [subList, poList, psoList] = await Promise.all([
          getSubjectsApi({ department, academic_year_id: academicYearId }),
          getProgramOutcomesApi(department),
          getProgramSpecificOutcomesApi(department),
        ]);
        setSubjects(subList);
        if (subList.length > 0) {
          setSelectedSubjectId(subList[0].id);
        }
        setPos(poList);
        setPsos(psoList);
      } catch {
        // Fallback
      } finally {
        setIsLoading(false);
      }
    };
    init();
  }, [department, academicYearId]);

  // Load COs when subject changes
  useEffect(() => {
    if (!selectedSubjectId) return;
    const fetchCOs = async () => {
      try {
        const list = await getCourseOutcomesApi(selectedSubjectId);
        setCourseOutcomes(list);
        if (list.length > 0) {
          setSelectedCOId(list[0].id);
        } else {
          setSelectedCOId("");
        }
      } catch {
        setCourseOutcomes([]);
        setSelectedCOId("");
      }
    };
    fetchCOs();
  }, [selectedSubjectId]);

  // Load mappings when CO changes
  const loadMappings = async (coId: string) => {
    if (!coId) {
      setExistingPOMappings([]);
      setExistingPSOMappings([]);
      return;
    }
    try {
      const [poMap, psoMap] = await Promise.all([
        getCOPOMappingsApi(coId),
        getCOPSOMappingsApi(coId),
      ]);
      setExistingPOMappings(poMap);
      setExistingPSOMappings(psoMap);
    } catch {
      setExistingPOMappings([]);
      setExistingPSOMappings([]);
    }
  };

  useEffect(() => {
    if (selectedCOId) {
      loadMappings(selectedCOId);
    }
  }, [selectedCOId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCOId || !selectedTargetId) {
      setSubmitError("Please select both a Course Outcome and a Target (PO or PSO).");
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    setSubmitSuccess(null);

    try {
      if (targetType === "PO") {
        await createCOPOMappingApi(selectedCOId, {
          program_outcome_id: selectedTargetId,
          correlation_level: correlationLevel,
        });
        setSubmitSuccess("CO-to-PO correlation mapping saved successfully.");
      } else {
        await createCOPSOMappingApi(selectedCOId, {
          program_specific_outcome_id: selectedTargetId,
          correlation_level: correlationLevel,
        });
        setSubmitSuccess("CO-to-PSO correlation mapping saved successfully.");
      }

      await loadMappings(selectedCOId);
      if (onSuccess) {
        onSuccess();
      }
    } catch (err: unknown) {
      let msg = "Failed to save CO mapping.";
      if (typeof err === "object" && err !== null && "response" in err) {
        const resp = (err as { response?: { data?: { detail?: string } } }).response;
        if (resp?.data?.detail) {
          msg = resp.data.detail;
        }
      }
      setSubmitError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-[#E3E7DE] pb-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAF3EF] text-[#185C4A]">
          <GitMerge className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-[#26332F]">
            Manual Entry: CO-PO-PSO Correlation Mapping
          </h3>
          <p className="text-xs text-[#78847F]">
            Map Course Outcomes to Program Outcomes (POs 1–12) and PSOs with correlation levels 1, 2, or 3.
          </p>
        </div>
      </div>

      {submitError && (
        <div className="flex items-center gap-2 rounded-lg border border-[#F1C8C4] bg-[#F9ECEB] p-3 text-xs text-[#C65D55]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      {submitSuccess && (
        <div className="flex items-center gap-2 rounded-lg border border-[#CCE0D9] bg-[#EAF3EF] p-3 text-xs text-[#185C4A]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{submitSuccess}</span>
        </div>
      )}

      {/* Selectors Row */}
      {isLoading ? (
        <div className="py-8 flex flex-col items-center justify-center rounded-xl border border-[#E3E7DE] bg-[#F7F8F4] text-xs text-[#78847F]">
          <Loader2 className="h-5 w-5 animate-spin text-[#185C4A] mb-2" />
          <span>Loading curriculum mappings...</span>
        </div>
      ) : (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-[#E3E7DE] bg-[#F7F8F4] p-4">
        <div>
          <label className="block text-xs font-bold text-[#26332F] mb-1">
            Subject *
          </label>
          <select
            value={selectedSubjectId}
            onChange={(e) => setSelectedSubjectId(e.target.value)}
            className="w-full rounded-lg border border-[#D1D8CD] bg-white px-3 py-2 text-xs font-semibold text-[#26332F] focus:border-[#185C4A] focus:outline-hidden"
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} — {s.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#26332F] mb-1">
            Select Course Outcome (CO) *
          </label>
          {courseOutcomes.length === 0 ? (
            <p className="text-xs text-[#D99A35] py-2">
              No Course Outcomes registered. Add COs first in Category 1.
            </p>
          ) : (
            <select
              value={selectedCOId}
              onChange={(e) => setSelectedCOId(e.target.value)}
              className="w-full rounded-lg border border-[#D1D8CD] bg-white px-3 py-2 text-xs font-semibold text-[#26332F] focus:border-[#185C4A] focus:outline-hidden"
            >
              {courseOutcomes.map((co) => (
                <option key={co.id} value={co.id}>
                  {co.code} — {co.description.substring(0, 50)}...
                </option>
              ))}
            </select>
          )}
        </div>
      </div>
      )}

      {/* Existing Mappings View */}
      {selectedCOId && (
        <div>
          <span className="text-xs font-bold text-[#26332F] block mb-2">
            Active Correlation Mappings for Selected CO
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* PO Mappings */}
            <div className="rounded-lg border border-[#E3E7DE] bg-white p-3 shadow-2xs">
              <h5 className="text-[11px] font-bold uppercase tracking-wider text-[#185C4A] mb-2">
                Program Outcomes (PO Mappings: {existingPOMappings.length})
              </h5>
              {existingPOMappings.length === 0 ? (
                <p className="text-xs text-[#78847F]">No PO mappings recorded.</p>
              ) : (
                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                  {existingPOMappings.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between text-xs py-1 px-2 rounded bg-[#F7F8F4]"
                    >
                      <span className="font-semibold text-[#26332F]">
                        {m.program_outcome?.code || "PO"}
                      </span>
                      <span className="rounded bg-[#EAF3EF] px-1.5 py-0.5 text-[10px] font-bold text-[#185C4A]">
                        Level {m.correlation_level}{" "}
                        ({m.correlation_level === 3 ? "High" : m.correlation_level === 2 ? "Med" : "Low"})
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* PSO Mappings */}
            <div className="rounded-lg border border-[#E3E7DE] bg-white p-3 shadow-2xs">
              <h5 className="text-[11px] font-bold uppercase tracking-wider text-[#438F83] mb-2">
                Program-Specific Outcomes (PSO Mappings: {existingPSOMappings.length})
              </h5>
              {existingPSOMappings.length === 0 ? (
                <p className="text-xs text-[#78847F]">No PSO mappings recorded.</p>
              ) : (
                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                  {existingPSOMappings.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between text-xs py-1 px-2 rounded bg-[#F7F8F4]"
                    >
                      <span className="font-semibold text-[#26332F]">
                        {m.program_specific_outcome?.code || "PSO"}
                      </span>
                      <span className="rounded bg-[#EAF3EF] px-1.5 py-0.5 text-[10px] font-bold text-[#185C4A]">
                        Level {m.correlation_level}{" "}
                        ({m.correlation_level === 3 ? "High" : m.correlation_level === 2 ? "Med" : "Low"})
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add New Mapping Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-[#BDD9CE] bg-white p-5 shadow-xs"
      >
        <h4 className="text-xs font-bold uppercase tracking-wider text-[#185C4A]">
          Record New Correlation Link
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#26332F] mb-1">
              Target Type *
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setTargetType("PO");
                  setSelectedTargetId(pos[0]?.id || "");
                }}
                className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors border ${
                  targetType === "PO"
                    ? "bg-[#185C4A] text-white border-[#185C4A]"
                    : "bg-white text-[#78847F] border-[#D1D8CD]"
                }`}
              >
                PO (1–12)
              </button>
              <button
                type="button"
                onClick={() => {
                  setTargetType("PSO");
                  setSelectedTargetId(psos[0]?.id || "");
                }}
                className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors border ${
                  targetType === "PSO"
                    ? "bg-[#185C4A] text-white border-[#185C4A]"
                    : "bg-white text-[#78847F] border-[#D1D8CD]"
                }`}
              >
                PSO (1–2)
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#26332F] mb-1">
              Select Outcome *
            </label>
            <select
              value={selectedTargetId}
              onChange={(e) => setSelectedTargetId(e.target.value)}
              className="w-full rounded-lg border border-[#D1D8CD] bg-white px-3 py-2 text-xs text-[#26332F] focus:border-[#185C4A] focus:outline-hidden"
              required
            >
              <option value="">-- Select {targetType} --</option>
              {targetType === "PO"
                ? pos.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} — {p.description.substring(0, 45)}...
                    </option>
                  ))
                : psos.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} — {p.description.substring(0, 45)}...
                    </option>
                  ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#26332F] mb-1">
              Correlation Level *
            </label>
            <select
              value={correlationLevel}
              onChange={(e) => setCorrelationLevel(Number(e.target.value))}
              className="w-full rounded-lg border border-[#D1D8CD] bg-white px-3 py-2 text-xs text-[#26332F] focus:border-[#185C4A] focus:outline-hidden"
            >
              <option value={3}>Level 3 (High Correlation)</option>
              <option value={2}>Level 2 (Medium Correlation)</option>
              <option value={1}>Level 1 (Low Correlation)</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg border border-[#D1D8CD] bg-white px-4 py-2 text-xs font-semibold text-[#26332F] hover:bg-[#F7F8F4]"
            >
              Cancel
            </button>
          )}

          <button
            type="submit"
            disabled={isSubmitting || !selectedCOId || !selectedTargetId}
            className="flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#144D3E] disabled:opacity-50 transition-colors shadow-xs"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Saving Mapping...</span>
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                <span>Save Mapping</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

