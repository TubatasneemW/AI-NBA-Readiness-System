"use client";

import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  BookOpen,
  Plus,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { CourseOutcomeItem, SubjectItem } from "@/types/evidence";
import {
  createCourseOutcomeApi,
  getCourseOutcomesApi,
  getSubjectsApi,
} from "@/lib/api/curriculum";

const coSchema = z.object({
  code: z
    .string()
    .min(2, "Code must be at least 2 characters (e.g., CO1)")
    .max(20, "Code max 20 characters"),
  description: z
    .string()
    .min(10, "Description must be at least 10 characters long"),
});

type COFormData = z.infer<typeof coSchema>;

interface CourseCODetailsFormProps {
  department: string;
  academicYearId: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export const CourseCODetailsForm: React.FC<CourseCODetailsFormProps> = ({
  department,
  academicYearId,
  onSuccess,
  onCancel,
}) => {
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("");
  const [existingCOs, setExistingCOs] = useState<CourseOutcomeItem[]>([]);
  const [isLoadingSubjects, setIsLoadingSubjects] = useState(true);
  const [isLoadingCOs, setIsLoadingCOs] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<COFormData>({
    resolver: zodResolver(coSchema),
    defaultValues: {
      code: "",
      description: "",
    },
  });

  // Load subjects for department & year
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

  // Load COs when subject changes
  const loadCOs = async (subjectId: string) => {
    if (!subjectId) return;
    setIsLoadingCOs(true);
    try {
      const cos = await getCourseOutcomesApi(subjectId);
      setExistingCOs(cos);
    } catch {
      setExistingCOs([]);
    } finally {
      setIsLoadingCOs(false);
    }
  };

  useEffect(() => {
    if (selectedSubjectId) {
      loadCOs(selectedSubjectId);
    }
  }, [selectedSubjectId]);

  const onSubmit = async (data: COFormData) => {
    if (!selectedSubjectId) {
      setSubmitError("Please select an academic subject first.");
      return;
    }

    setSubmitError(null);
    setSubmitSuccess(null);

    try {
      await createCourseOutcomeApi(selectedSubjectId, {
        code: data.code.toUpperCase().trim(),
        description: data.description.trim(),
      });

      setSubmitSuccess(`Course Outcome '${data.code.toUpperCase()}' registered successfully.`);
      reset();
      await loadCOs(selectedSubjectId);
      if (onSuccess) {
        onSuccess();
      }
    } catch (err: unknown) {
      let msg = "Failed to save Course Outcome.";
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
          <BookOpen className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-[#26332F]">
            Manual Entry: Course & Course Outcomes (COs)
          </h3>
          <p className="text-xs text-[#78847F]">
            Directly register course curriculum outcomes for Tier-I Criterion 3 evaluation.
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
          Target Academic Subject *
        </label>
        {isLoadingSubjects ? (
          <div className="flex items-center gap-2 text-xs text-[#78847F]">
            <Loader2 className="h-4 w-4 animate-spin text-[#185C4A]" />
            <span>Loading subjects...</span>
          </div>
        ) : subjects.length === 0 ? (
          <p className="text-xs text-[#D99A35]">
            No subjects found for department {department}. Please configure an AIML subject first.
          </p>
        ) : (
          <select
            value={selectedSubjectId}
            onChange={(e) => setSelectedSubjectId(e.target.value)}
            className="w-full rounded-lg border border-[#D1D8CD] bg-white px-3 py-2 text-xs font-semibold text-[#26332F] focus:border-[#185C4A] focus:outline-hidden"
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} — {s.name} (Semester {s.semester}, {s.credits} Credits)
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Existing COs List */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold text-[#26332F]">
            Registered Course Outcomes ({existingCOs.length})
          </span>
          {isLoadingCOs && (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#185C4A]" />
          )}
        </div>

        {existingCOs.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#D1D8CD] p-4 text-center text-xs text-[#78847F]">
            No Course Outcomes registered yet for this subject. Use the form below to add them.
          </div>
        ) : (
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {existingCOs.map((co) => (
              <div
                key={co.id}
                className="flex items-start gap-2.5 rounded-lg border border-[#E3E7DE] bg-white p-3 shadow-2xs"
              >
                <span className="rounded bg-[#EAF3EF] px-2 py-0.5 text-xs font-bold text-[#185C4A] shrink-0">
                  {co.code}
                </span>
                <p className="text-xs text-[#26332F] leading-relaxed">
                  {co.description}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add New CO Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 rounded-xl border border-[#BDD9CE] bg-white p-5 shadow-xs">
        <h4 className="text-xs font-bold uppercase tracking-wider text-[#185C4A]">
          Add New Course Outcome
        </h4>

        <div>
          <label className="block text-xs font-semibold text-[#26332F] mb-1">
            CO Code *
          </label>
          <input
            type="text"
            placeholder="e.g., CO1, CO2"
            {...register("code")}
            className="w-full rounded-lg border border-[#D1D8CD] px-3 py-2 text-xs text-[#26332F] uppercase focus:border-[#185C4A] focus:outline-hidden"
          />
          {errors.code && (
            <p className="mt-1 text-[11px] text-[#C65D55]">{errors.code.message}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#26332F] mb-1">
            Course Outcome Description *
          </label>
          <textarea
            rows={3}
            placeholder="e.g., Formulate and implement supervised machine learning algorithms to solve regression and classification problems."
            {...register("description")}
            className="w-full rounded-lg border border-[#D1D8CD] p-2.5 text-xs text-[#26332F] focus:border-[#185C4A] focus:outline-hidden"
          />
          {errors.description && (
            <p className="mt-1 text-[11px] text-[#C65D55]">
              {errors.description.message}
            </p>
          )}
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
                <span>Saving CO...</span>
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                <span>Save Course Outcome</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

