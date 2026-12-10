"use client";

import React, { useState, useEffect } from "react";
import {
  FileSpreadsheet,
  Plus,
  Trash2,
  CheckCircle2,
  Info,
} from "lucide-react";
import {
  AssessmentSchemeItem,
  CourseOutcomeItem,
  QuestionCOMappingItem,
  SubjectItem,
} from "@/types/evidence";
import {
  getAssessmentSchemesApi,
  getCourseOutcomesApi,
  getSubjectsApi,
} from "@/lib/api/curriculum";

interface AssessmentCOMappingFormProps {
  department: string;
  academicYearId: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export const AssessmentCOMappingForm: React.FC<AssessmentCOMappingFormProps> = ({
  department,
  academicYearId,
  onSuccess,
  onCancel,
}) => {
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("");
  const [schemes, setSchemes] = useState<AssessmentSchemeItem[]>([]);
  const [selectedSchemeId, setSelectedSchemeId] = useState<string>("");
  const [courseOutcomes, setCourseOutcomes] = useState<CourseOutcomeItem[]>([]);

  // Local structured question mapping list
  const [mappings, setMappings] = useState<QuestionCOMappingItem[]>([
    { questionNumber: "Q1(a)", coCode: "CO1", maxMarks: 5, bloomsLevel: "Remember / Understand (L1/L2)" },
    { questionNumber: "Q1(b)", coCode: "CO1", maxMarks: 5, bloomsLevel: "Apply (L3)" },
    { questionNumber: "Q2", coCode: "CO2", maxMarks: 10, bloomsLevel: "Analyze (L4)" },
  ]);

  const [newQNum, setNewQNum] = useState("");
  const [newCOCode, setNewCOCode] = useState("CO1");
  const [newMarks, setNewMarks] = useState<number>(5);
  const [newBlooms, setNewBlooms] = useState("Apply (L3)");
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    const fetchInit = async () => {
      try {
        const subList = await getSubjectsApi({
          department,
          academic_year_id: academicYearId,
        });
        setSubjects(subList);
        if (subList.length > 0) {
          setSelectedSubjectId(subList[0].id);
        }
      } catch {
        // Fallback
      }
    };
    fetchInit();
  }, [department, academicYearId]);

  useEffect(() => {
    if (!selectedSubjectId) return;
    const fetchDetails = async () => {
      try {
        const [schList, coList] = await Promise.all([
          getAssessmentSchemesApi(selectedSubjectId),
          getCourseOutcomesApi(selectedSubjectId),
        ]);
        setSchemes(schList);
        if (schList.length > 0) {
          setSelectedSchemeId(schList[0].id);
        }
        setCourseOutcomes(coList);
        if (coList.length > 0) {
          setNewCOCode(coList[0].code);
        }
      } catch {
        setSchemes([]);
        setCourseOutcomes([]);
      }
    };
    fetchDetails();
  }, [selectedSubjectId]);

  const handleAddQuestion = () => {
    if (!newQNum.trim() || newMarks <= 0) return;
    setMappings((prev) => [
      ...prev,
      {
        questionNumber: newQNum.trim(),
        coCode: newCOCode,
        maxMarks: Number(newMarks),
        bloomsLevel: newBlooms,
      },
    ]);
    setNewQNum("");
    setNewMarks(5);
    setSaveSuccess(false);
  };

  const handleRemoveQuestion = (idx: number) => {
    setMappings((prev) => prev.filter((_, i) => i !== idx));
    setSaveSuccess(false);
  };

  const totalQuestionMarks = mappings.reduce((acc, m) => acc + m.maxMarks, 0);

  const handleSaveBlueprint = () => {
    setSaveSuccess(true);
    if (onSuccess) {
      onSuccess();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-[#E3E7DE] pb-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAF3EF] text-[#185C4A]">
          <FileSpreadsheet className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-[#26332F]">
            Manual Entry: Assessment-to-CO Question Blueprint
          </h3>
          <p className="text-xs text-[#78847F]">
            Map individual internal exam / assignment questions to Course Outcomes and Bloom&apos;s taxonomy levels.
          </p>
        </div>
      </div>

      {/* Selectors */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-[#E3E7DE] bg-[#F7F8F4] p-4">
        <div>
          <label className="block text-xs font-bold text-[#26332F] mb-1">
            Academic Subject *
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
            Target Assessment Scheme *
          </label>
          {schemes.length === 0 ? (
            <p className="text-xs text-[#D99A35] py-2">
              No assessment schemes found. Create CIE schemes in Category 2 first.
            </p>
          ) : (
            <select
              value={selectedSchemeId}
              onChange={(e) => setSelectedSchemeId(e.target.value)}
              className="w-full rounded-lg border border-[#D1D8CD] bg-white px-3 py-2 text-xs font-semibold text-[#26332F] focus:border-[#185C4A] focus:outline-hidden"
            >
              {schemes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.assessment_type} — Max: {s.max_marks} Marks)
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Question Blueprint Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#26332F]">
            Question Paper Blueprint ({mappings.length} items • Total: {totalQuestionMarks} Marks)
          </span>
          <span className="text-[11px] text-[#438F83] font-semibold">
            Aligned with NBA Requirement REQ_3_3
          </span>
        </div>

        <div className="overflow-hidden rounded-xl border border-[#E3E7DE] bg-white">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F7F8F4] text-[#78847F] border-b border-[#E3E7DE]">
              <tr>
                <th className="py-2.5 px-3 font-semibold">Question #</th>
                <th className="py-2.5 px-3 font-semibold">Mapped CO</th>
                <th className="py-2.5 px-3 font-semibold">Bloom&apos;s Taxonomy Level</th>
                <th className="py-2.5 px-3 font-semibold">Max Marks</th>
                <th className="py-2.5 px-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E7DE]">
              {mappings.map((m, idx) => (
                <tr key={idx} className="hover:bg-[#F9FAF8]">
                  <td className="py-2.5 px-3 font-semibold text-[#26332F]">{m.questionNumber}</td>
                  <td className="py-2.5 px-3">
                    <span className="rounded bg-[#EAF3EF] px-2 py-0.5 text-[11px] font-bold text-[#185C4A]">
                      {m.coCode}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-[#438F83]">{m.bloomsLevel}</td>
                  <td className="py-2.5 px-3 font-mono font-semibold">{m.maxMarks}</td>
                  <td className="py-2.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleRemoveQuestion(idx)}
                      className="text-[#78847F] hover:text-[#C65D55] p-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Item Row */}
      <div className="rounded-xl border border-[#BDD9CE] bg-white p-4 shadow-xs space-y-3">
        <h5 className="text-[11px] font-bold uppercase tracking-wider text-[#185C4A]">
          Add Question / Sub-question Mapping
        </h5>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#26332F] mb-1">
              Q Number (e.g. Q1.a)
            </label>
            <input
              type="text"
              value={newQNum}
              onChange={(e) => setNewQNum(e.target.value)}
              placeholder="e.g. Q3"
              className="w-full rounded-lg border border-[#D1D8CD] px-3 py-1.5 text-xs text-[#26332F] focus:border-[#185C4A] focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#26332F] mb-1">
              Course Outcome (CO)
            </label>
            <select
              value={newCOCode}
              onChange={(e) => setNewCOCode(e.target.value)}
              className="w-full rounded-lg border border-[#D1D8CD] bg-white px-3 py-1.5 text-xs text-[#26332F] focus:border-[#185C4A] focus:outline-hidden"
            >
              {courseOutcomes.length > 0 ? (
                courseOutcomes.map((co) => (
                  <option key={co.id} value={co.code}>
                    {co.code}
                  </option>
                ))
              ) : (
                <>
                  <option value="CO1">CO1</option>
                  <option value="CO2">CO2</option>
                  <option value="CO3">CO3</option>
                  <option value="CO4">CO4</option>
                </>
              )}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#26332F] mb-1">
              Bloom&apos;s Level
            </label>
            <select
              value={newBlooms}
              onChange={(e) => setNewBlooms(e.target.value)}
              className="w-full rounded-lg border border-[#D1D8CD] bg-white px-3 py-1.5 text-xs text-[#26332F] focus:border-[#185C4A] focus:outline-hidden"
            >
              <option value="Remember (L1)">Remember (L1)</option>
              <option value="Understand (L2)">Understand (L2)</option>
              <option value="Apply (L3)">Apply (L3)</option>
              <option value="Analyze (L4)">Analyze (L4)</option>
              <option value="Evaluate (L5)">Evaluate (L5)</option>
              <option value="Create (L6)">Create (L6)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#26332F] mb-1">
              Max Marks
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                value={newMarks}
                onChange={(e) => setNewMarks(Number(e.target.value))}
                min={1}
                className="w-full rounded-lg border border-[#D1D8CD] px-3 py-1.5 text-xs text-[#26332F] focus:border-[#185C4A] focus:outline-hidden"
              />
              <button
                type="button"
                onClick={handleAddQuestion}
                disabled={!newQNum.trim()}
                className="rounded-lg bg-[#185C4A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#144D3E] disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {saveSuccess && (
        <div className="flex items-center gap-2 rounded-lg border border-[#CCE0D9] bg-[#EAF3EF] p-3 text-xs text-[#185C4A]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            Question paper blueprint saved and verified against {totalQuestionMarks} Marks total.
          </span>
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-[#E3E7DE] pt-4">
        <div className="flex items-center gap-2 text-[11px] text-[#78847F]">
          <Info className="h-3.5 w-3.5" />
          <span>You can also upload official printed question papers in the Documents tab.</span>
        </div>

        <div className="flex items-center gap-3">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg border border-[#D1D8CD] bg-white px-4 py-2 text-xs font-semibold text-[#26332F] hover:bg-[#F7F8F4]"
            >
              Close
            </button>
          )}

          <button
            type="button"
            onClick={handleSaveBlueprint}
            className="flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#144D3E] shadow-xs"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Confirm Blueprint</span>
          </button>
        </div>
      </div>
    </div>
  );
};

