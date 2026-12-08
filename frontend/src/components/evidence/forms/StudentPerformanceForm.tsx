"use client";

import React, { useState, useEffect } from "react";
import {
  GraduationCap,
  Plus,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Clock,
  Award,
} from "lucide-react";
import {
  AssessmentSchemeItem,
  StudentAssessmentMarkItem,
  StudentItem,
  SubjectItem,
} from "@/types/evidence";
import {
  getAssessmentSchemesApi,
  getStudentMarksApi,
  getStudentsApi,
  getSubjectsApi,
  recordAttendanceApi,
  recordStudentMarkApi,
} from "@/lib/api/curriculum";

interface StudentPerformanceFormProps {
  department: string;
  academicYearId: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export const StudentPerformanceForm: React.FC<StudentPerformanceFormProps> = ({
  department,
  academicYearId,
  onSuccess,
  onCancel,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<"marks" | "attendance">("marks");
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("");
  const [schemes, setSchemes] = useState<AssessmentSchemeItem[]>([]);
  const [selectedSchemeId, setSelectedSchemeId] = useState<string>("");
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");

  // Marks state
  const [marksObtained, setMarksObtained] = useState<number>(38);
  const [isAbsent, setIsAbsent] = useState<boolean>(false);
  const [existingMarks, setExistingMarks] = useState<StudentAssessmentMarkItem[]>([]);

  // Attendance state
  const [classesHeld, setClassesHeld] = useState<number>(45);
  const [classesAttended, setClassesAttended] = useState<number>(40);

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  useEffect(() => {
    const fetchInit = async () => {
      setIsLoading(true);
      try {
        const [subList, stuList] = await Promise.all([
          getSubjectsApi({ department, academic_year_id: academicYearId }),
          getStudentsApi({ department, academic_year_id: academicYearId }),
        ]);
        setSubjects(subList);
        if (subList.length > 0) {
          setSelectedSubjectId(subList[0].id);
        }
        setStudents(stuList);
        if (stuList.length > 0) {
          setSelectedStudentId(stuList[0].id);
        }
      } catch {
        // Fallback
      } finally {
        setIsLoading(false);
      }
    };
    fetchInit();
  }, [department, academicYearId]);

  // Load schemes & marks when subject changes
  const loadSubjectData = async (subjectId: string, schemeId?: string) => {
    if (!subjectId) return;
    try {
      const schList = await getAssessmentSchemesApi(subjectId);
      setSchemes(schList);
      const activeScheme = schemeId || (schList.length > 0 ? schList[0].id : "");
      setSelectedSchemeId(activeScheme);

      const mList = await getStudentMarksApi(subjectId, activeScheme || undefined);
      setExistingMarks(mList);
    } catch {
      setSchemes([]);
      setExistingMarks([]);
    }
  };

  useEffect(() => {
    if (selectedSubjectId) {
      loadSubjectData(selectedSubjectId);
    }
  }, [selectedSubjectId]);

  const handleSchemeChange = async (schemeId: string) => {
    setSelectedSchemeId(schemeId);
    try {
      const mList = await getStudentMarksApi(selectedSubjectId, schemeId || undefined);
      setExistingMarks(mList);
    } catch {
      setExistingMarks([]);
    }
  };

  const handleMarksSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubjectId || !selectedSchemeId || !selectedStudentId) {
      setSubmitError("Please select subject, assessment scheme, and student.");
      return;
    }

    const scheme = schemes.find((s) => s.id === selectedSchemeId);
    if (scheme && marksObtained > scheme.max_marks && !isAbsent) {
      setSubmitError(
        `Marks obtained (${marksObtained}) cannot exceed maximum marks (${scheme.max_marks}).`
      );
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    setSubmitSuccess(null);

    try {
      await recordStudentMarkApi(selectedSubjectId, {
        student_id: selectedStudentId,
        assessment_scheme_id: selectedSchemeId,
        marks_obtained: isAbsent ? 0 : marksObtained,
        is_absent: isAbsent,
      });

      setSubmitSuccess("Student assessment mark recorded successfully.");
      await loadSubjectData(selectedSubjectId, selectedSchemeId);
      if (onSuccess) {
        onSuccess();
      }
    } catch (err: unknown) {
      let msg = "Failed to record student mark.";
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

  const handleAttendanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubjectId || !selectedStudentId) {
      setSubmitError("Please select subject and student.");
      return;
    }

    if (classesAttended > classesHeld) {
      setSubmitError("Classes attended cannot exceed total classes held.");
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    setSubmitSuccess(null);

    try {
      await recordAttendanceApi(selectedSubjectId, {
        student_id: selectedStudentId,
        academic_year_id: academicYearId,
        classes_held: classesHeld,
        classes_attended: classesAttended,
      });

      setSubmitSuccess("Attendance record saved successfully.");
      if (onSuccess) {
        onSuccess();
      }
    } catch (err: unknown) {
      let msg = "Failed to record student attendance.";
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

  const currentScheme = schemes.find((s) => s.id === selectedSchemeId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-[#E3E7DE] pb-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAF3EF] text-[#185C4A]">
          <GraduationCap className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-[#26332F]">
            Manual Entry: Student Performance & Continuous Evaluation
          </h3>
          <p className="text-xs text-[#78847F]">
            Capture CIE marks, test scores, and attendance records for AIML subject students.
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

      {isLoading && (
        <div className="flex items-center gap-2 text-xs text-[#78847F] bg-[#F7F8F4] p-3 rounded-lg border border-[#E3E7DE]">
          <Loader2 className="h-4 w-4 animate-spin text-[#185C4A]" />
          <span>Loading student rosters and enrolled subjects...</span>
        </div>
      )}

      {/* Sub-tab Switcher: Marks vs Attendance */}
      <div className="flex border-b border-[#E3E7DE] space-x-4">
        <button
          type="button"
          onClick={() => setActiveSubTab("marks")}
          className={`flex items-center gap-1.5 pb-2.5 text-xs font-semibold border-b-2 transition-all ${
            activeSubTab === "marks"
              ? "border-[#185C4A] text-[#185C4A]"
              : "border-transparent text-[#78847F] hover:text-[#26332F]"
          }`}
        >
          <Award className="h-4 w-4" />
          <span>Internal Assessment Marks</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("attendance")}
          className={`flex items-center gap-1.5 pb-2.5 text-xs font-semibold border-b-2 transition-all ${
            activeSubTab === "attendance"
              ? "border-[#185C4A] text-[#185C4A]"
              : "border-transparent text-[#78847F] hover:text-[#26332F]"
          }`}
        >
          <Clock className="h-4 w-4" />
          <span>Attendance Records</span>
        </button>
      </div>

      {/* Selectors */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-xl border border-[#E3E7DE] bg-[#F7F8F4] p-4">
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

        {activeSubTab === "marks" && (
          <div>
            <label className="block text-xs font-bold text-[#26332F] mb-1">
              Assessment Scheme *
            </label>
            <select
              value={selectedSchemeId}
              onChange={(e) => handleSchemeChange(e.target.value)}
              className="w-full rounded-lg border border-[#D1D8CD] bg-white px-3 py-2 text-xs font-semibold text-[#26332F] focus:border-[#185C4A] focus:outline-hidden"
            >
              {schemes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} (Max: {s.max_marks})
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-xs font-bold text-[#26332F] mb-1">
            Student (USN) *
          </label>
          {students.length === 0 ? (
            <p className="text-xs text-[#D99A35] py-2">
              No students enrolled yet. Add students via student database.
            </p>
          ) : (
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="w-full rounded-lg border border-[#D1D8CD] bg-white px-3 py-2 text-xs font-semibold text-[#26332F] focus:border-[#185C4A] focus:outline-hidden"
            >
              {students.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.usn} — {st.full_name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Marks Form */}
      {activeSubTab === "marks" && (
        <form
          onSubmit={handleMarksSubmit}
          className="space-y-4 rounded-xl border border-[#BDD9CE] bg-white p-5 shadow-xs"
        >
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#185C4A]">
            Record Marks for Student
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#26332F] mb-1">
                Marks Obtained (Out of {currentScheme?.max_marks || 50}) *
              </label>
              <input
                type="number"
                step="0.5"
                min={0}
                max={currentScheme?.max_marks || 100}
                disabled={isAbsent}
                value={marksObtained}
                onChange={(e) => setMarksObtained(Number(e.target.value))}
                className="w-full rounded-lg border border-[#D1D8CD] px-3 py-2 text-xs text-[#26332F] focus:border-[#185C4A] focus:outline-hidden disabled:bg-[#F7F8F4]"
                required={!isAbsent}
              />
            </div>

            <div className="flex items-center pt-6">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#26332F]">
                <input
                  type="checkbox"
                  checked={isAbsent}
                  onChange={(e) => setIsAbsent(e.target.checked)}
                  className="h-4 w-4 rounded border-[#D1D8CD] text-[#185C4A] focus:ring-[#185C4A]"
                />
                <span>Student was ABSENT for this examination</span>
              </label>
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
              disabled={isSubmitting || !selectedStudentId || !selectedSchemeId}
              className="flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#144D3E] disabled:opacity-50 transition-colors shadow-xs"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Recording Mark...</span>
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" />
                  <span>Record Mark</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* Attendance Form */}
      {activeSubTab === "attendance" && (
        <form
          onSubmit={handleAttendanceSubmit}
          className="space-y-4 rounded-xl border border-[#BDD9CE] bg-white p-5 shadow-xs"
        >
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#185C4A]">
            Record Class Attendance
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#26332F] mb-1">
                Total Classes Held *
              </label>
              <input
                type="number"
                min={1}
                value={classesHeld}
                onChange={(e) => setClassesHeld(Number(e.target.value))}
                className="w-full rounded-lg border border-[#D1D8CD] px-3 py-2 text-xs text-[#26332F] focus:border-[#185C4A] focus:outline-hidden"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#26332F] mb-1">
                Classes Attended *
              </label>
              <input
                type="number"
                min={0}
                max={classesHeld}
                value={classesAttended}
                onChange={(e) => setClassesAttended(Number(e.target.value))}
                className="w-full rounded-lg border border-[#D1D8CD] px-3 py-2 text-xs text-[#26332F] focus:border-[#185C4A] focus:outline-hidden"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#26332F] mb-1">
                Calculated Percentage
              </label>
              <div className="rounded-lg border border-[#D1D8CD] bg-[#F7F8F4] px-3 py-2 text-xs font-bold text-[#185C4A]">
                {classesHeld > 0
                  ? `${((classesAttended / classesHeld) * 100).toFixed(1)}%`
                  : "0%"}
              </div>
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
              disabled={isSubmitting || !selectedStudentId}
              className="flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#144D3E] disabled:opacity-50 transition-colors shadow-xs"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Saving Attendance...</span>
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" />
                  <span>Save Attendance</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* Existing recorded marks table */}
      {existingMarks.length > 0 && (
        <div className="space-y-2">
          <span className="text-xs font-bold text-[#26332F]">
            Recorded Marks for Selected Scheme ({existingMarks.length} records)
          </span>
          <div className="overflow-hidden rounded-lg border border-[#E3E7DE] bg-white">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F8F4] text-[#78847F] border-b border-[#E3E7DE]">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Student USN</th>
                  <th className="py-2.5 px-3 font-semibold">Student Name</th>
                  <th className="py-2.5 px-3 font-semibold">Marks Obtained</th>
                  <th className="py-2.5 px-3 font-semibold">Max</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E7DE]">
                {existingMarks.map((m) => (
                  <tr key={m.id} className="hover:bg-[#F9FAF8]">
                    <td className="py-2 px-3 font-mono font-semibold text-[#26332F]">
                      {m.student?.usn || "USN"}
                    </td>
                    <td className="py-2 px-3">{m.student?.full_name || "Student"}</td>
                    <td className="py-2 px-3 font-mono font-bold text-[#185C4A]">
                      {m.is_absent ? "0.0" : m.marks_obtained}
                    </td>
                    <td className="py-2 px-3 font-mono text-[#78847F]">{m.max_marks}</td>
                    <td className="py-2 px-3">
                      {m.is_absent ? (
                        <span className="rounded bg-[#F9ECEB] px-1.5 py-0.5 text-[10px] font-bold text-[#C65D55]">
                          ABSENT
                        </span>
                      ) : (
                        <span className="rounded bg-[#EAF3EF] px-1.5 py-0.5 text-[10px] font-bold text-[#185C4A]">
                          PRESENT
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

