"use client";

import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  FileCheck2,
  Plus,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Percent,
} from "lucide-react";
import { AssessmentSchemeItem, SubjectItem } from "@/types/evidence";
import {
  createAssessmentSchemeApi,
  getAssessmentSchemesApi,
  getSubjectsApi,
} from "@/lib/api/curriculum";

const schemeSchema = z.object({
  name: z.string().min(1, "Assessment name is required").max(50),
  assessment_type: z.string().min(1, "Assessment type is required").max(50),
  max_marks: z.number().gt(0, "Max marks must be greater than 0"),
  weightage: z
    .number()
    .min(0, "Weightage must be >= 0")
    .max(100, "Weightage cannot exceed 100%")
    .optional(),
});

type SchemeFormData = z.infer<typeof schemeSchema>;

interface AssessmentSchemeFormProps {
  department: string;
  academicYearId: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export const AssessmentSchemeForm: React.FC<AssessmentSchemeFormProps> = ({
  department,
  academicYearId,
  onSuccess,
  onCancel,
}) => {
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("");
  const [schemes, setSchemes] = useState<AssessmentSchemeItem[]>([]);
  const [isLoadingSubjects, setIsLoadingSubjects] = useState(true);
  const [isLoadingSchemes, setIsLoadingSchemes] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SchemeFormData>({
    resolver: zodResolver(schemeSchema),
    defaultValues: {
      name: "",
      assessment_type: "CIE-I",
      max_marks: 50,
      weightage: 25,
    },
  });

  useEffect(() => {
    const fetchSubjects = async () => {
      setIsLoadingSubjects(true);
      try {
        const list = await getSubjectsApi({
          department,
          academic_year_id: academicYearId,
        });
        setSubjects(list);
        if (list.length > 0) {
          setSelectedSubjectId(list[0].id);
        }
      } catch {
        setSubjects([]);
      } finally {
        setIsLoadingSubjects(false);
      }
    };
    fetchSubjects();
  }, [department, academicYearId]);

  const loadSchemes = async (subjectId: string) => {
    if (!subjectId) return;
    setIsLoadingSchemes(true);
    try {
      const data = await getAssessmentSchemesApi(subjectId);
      setSchemes(data);
    } catch {
      setSchemes([]);
    } finally {
      setIsLoadingSchemes(false);
    }
  };

  useEffect(() => {
    if (selectedSubjectId) {
      loadSchemes(selectedSubjectId);
    }
  }, [selectedSubjectId]);

  const onSubmit = async (data: SchemeFormData) => {
    if (!selectedSubjectId) {
      setSubmitError("Please select an academic subject.");
      return;
    }

    setSubmitError(null);
    setSubmitSuccess(null);

    try {
      await createAssessmentSchemeApi(selectedSubjectId, {
        name: data.name.trim(),
        assessment_type: data.assessment_type.trim(),
        max_marks: data.max_marks,
        weightage: data.weightage,
      });

      setSubmitSuccess(`Assessment Scheme '${data.name}' recorded successfully.`);
      reset();
      await loadSchemes(selectedSubjectId);
      if (onSuccess) {
        onSuccess();
      }
    } catch (err: unknown) {
      let msg = "Failed to save Assessment Scheme.";
      if (typeof err === "object" && err !== null && "response" in err) {
        const resp = (err as { response?: { data?: { detail?: string } } }).response;
        if (resp?.data?.detail) {
          msg = resp.data.detail;
        }
      }
      setSubmitError(msg);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-[#E3E7DE] pb-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAF3EF] text-[#185C4A]">
          <FileCheck2 className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-[#26332F]">
            Manual Entry: Assessment Evaluation Scheme
          </h3>
          <p className="text-xs text-[#78847F]">
            Configure CIE-I, CIE-II, Lab tests, and SEE weightage schemes for Criterion 3.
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

      {/* Subject Selector */}
      <div className="rounded-xl border border-[#E3E7DE] bg-[#F7F8F4] p-4">
        <label className="block text-xs font-bold text-[#26332F] mb-1.5">
          Select Academic Subject *
        </label>
        {isLoadingSubjects ? (
          <div className="flex items-center gap-2 text-xs text-[#78847F]">
            <Loader2 className="h-4 w-4 animate-spin text-[#185C4A]" />
            <span>Loading subjects...</span>
          </div>
        ) : (
          <select
            value={selectedSubjectId}
            onChange={(e) => setSelectedSubjectId(e.target.value)}
            className="w-full rounded-lg border border-[#D1D8CD] bg-white px-3 py-2 text-xs font-semibold text-[#26332F] focus:border-[#185C4A] focus:outline-hidden"
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} — {s.name} (Semester {s.semester})
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Registered Schemes Table */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold text-[#26332F]">
            Registered Assessment Schemes ({schemes.length})
          </span>
          {isLoadingSchemes && (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#185C4A]" />
          )}
        </div>

        {schemes.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#D1D8CD] p-4 text-center text-xs text-[#78847F]">
            No evaluation schemes registered yet for this subject.
          </div>
        ) : (
          <div className="overflow-hidden rounded-lg border border-[#E3E7DE] bg-white">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F8F4] text-[#78847F] border-b border-[#E3E7DE]">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Scheme Name</th>
                  <th className="py-2.5 px-3 font-semibold">Type</th>
                  <th className="py-2.5 px-3 font-semibold">Max Marks</th>
                  <th className="py-2.5 px-3 font-semibold">Weightage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E7DE]">
                {schemes.map((s) => (
                  <tr key={s.id} className="hover:bg-[#F9FAF8]">
                    <td className="py-2.5 px-3 font-semibold text-[#26332F]">{s.name}</td>
                    <td className="py-2.5 px-3 text-[#438F83]">{s.assessment_type}</td>
                    <td className="py-2.5 px-3 font-mono">{s.max_marks}</td>
                    <td className="py-2.5 px-3 text-[#78847F]">
                      {s.weightage !== null && s.weightage !== undefined
                        ? `${s.weightage}%`
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add New Scheme Form */}
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4 rounded-xl border border-[#BDD9CE] bg-white p-5 shadow-xs"
      >
        <h4 className="text-xs font-bold uppercase tracking-wider text-[#185C4A]">
          Add Assessment Scheme
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#26332F] mb-1">
              Assessment Name *
            </label>
            <input
              type="text"
              placeholder="e.g., CIE-I (Internal Assessment)"
              {...register("name")}
              className="w-full rounded-lg border border-[#D1D8CD] px-3 py-2 text-xs text-[#26332F] focus:border-[#185C4A] focus:outline-hidden"
            />
            {errors.name && (
              <p className="mt-1 text-[11px] text-[#C65D55]">{errors.name.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#26332F] mb-1">
              Assessment Type *
            </label>
            <select
              {...register("assessment_type")}
              className="w-full rounded-lg border border-[#D1D8CD] bg-white px-3 py-2 text-xs text-[#26332F] focus:border-[#185C4A] focus:outline-hidden"
            >
              <option value="CIE-I">CIE-I (Continuous Internal Evaluation 1)</option>
              <option value="CIE-II">CIE-II (Continuous Internal Evaluation 2)</option>
              <option value="CIE-LAB">CIE-LAB (Laboratory Practical Test)</option>
              <option value="ASSIGNMENT">Assignment / Seminar</option>
              <option value="SEE">SEE (Semester End Examination)</option>
            </select>
            {errors.assessment_type && (
              <p className="mt-1 text-[11px] text-[#C65D55]">
                {errors.assessment_type.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#26332F] mb-1">
              Maximum Marks *
            </label>
            <input
              type="number"
              step="1"
              placeholder="e.g., 50"
              {...register("max_marks", { valueAsNumber: true })}
              className="w-full rounded-lg border border-[#D1D8CD] px-3 py-2 text-xs text-[#26332F] focus:border-[#185C4A] focus:outline-hidden"
            />
            {errors.max_marks && (
              <p className="mt-1 text-[11px] text-[#C65D55]">{errors.max_marks.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#26332F] mb-1">
              Attainment Weightage (%) (Optional)
            </label>
            <div className="relative">
              <input
                type="number"
                step="0.5"
                placeholder="e.g., 25"
                {...register("weightage", { valueAsNumber: true })}
                className="w-full rounded-lg border border-[#D1D8CD] px-3 py-2 text-xs text-[#26332F] focus:border-[#185C4A] focus:outline-hidden"
              />
              <Percent className="absolute right-3 top-2.5 h-3.5 w-3.5 text-[#78847F]" />
            </div>
            {errors.weightage && (
              <p className="mt-1 text-[11px] text-[#C65D55]">
                {errors.weightage.message}
              </p>
            )}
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
            disabled={isSubmitting || !selectedSubjectId}
            className="flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#144D3E] disabled:opacity-50 transition-colors shadow-xs"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Saving Scheme...</span>
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                <span>Save Scheme</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

