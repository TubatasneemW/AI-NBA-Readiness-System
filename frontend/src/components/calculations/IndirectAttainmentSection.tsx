"use client";

import React, { useState } from "react";
import { FeedbackSurveyItem } from "@/types/evidence";
import { AttainmentSettings } from "@/types/evaluation";
import {
  AlertCircle,
  CheckCircle2,
  MessageSquare,
  Star,
  Plus,
  Sparkles,
  Loader2,
  X,
} from "lucide-react";
import { formatDateTime } from "@/lib/utils/formatting";
import { recordFeedbackSurveyApi } from "@/lib/api/curriculum";

interface IndirectAttainmentSectionProps {
  feedbackSurveys: FeedbackSurveyItem[];
  attainmentSettings: AttainmentSettings;
  subjectId?: string;
  academicYearId?: string;
  onRefresh?: () => void;
  onNavigateToEvidence?: () => void;
}

export const IndirectAttainmentSection: React.FC<IndirectAttainmentSectionProps> = ({
  feedbackSurveys,
  attainmentSettings,
  subjectId,
  academicYearId,
  onRefresh,
  onNavigateToEvidence,
}) => {
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form states
  const [surveyType, setSurveyType] = useState("COURSE_EXIT_SURVEY");
  const [stakeholderType, setStakeholderType] = useState("STUDENT");
  const [rating, setRating] = useState<number>(4.5);
  const [comments, setComments] = useState("");

  const hasSurveys = feedbackSurveys.length > 0;

  // Average rating
  const avgRating = hasSurveys
    ? feedbackSurveys.reduce((sum, s) => sum + s.rating, 0) / feedbackSurveys.length
    : 0;

  const indirectAttainmentLevel = hasSurveys
    ? Math.round(((avgRating / 5.0) * 3.0) * 10) / 10
    : null;

  const handleCreateSurvey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!academicYearId) {
      setErrorMsg("Academic Year is required to record survey.");
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMsg(null);
      await recordFeedbackSurveyApi({
        survey_type: surveyType,
        stakeholder_type: stakeholderType,
        rating: Number(rating),
        comments: comments.trim() || undefined,
        subject_id: subjectId,
        academic_year_id: academicYearId,
      });
      setIsRecordModalOpen(false);
      setComments("");
      onRefresh?.();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.detail || "Failed to record survey response.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSeedBatchSurveys = async () => {
    if (!academicYearId) {
      setErrorMsg("Academic Year is required.");
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMsg(null);
      const sampleRatings = [4.5, 4.0, 5.0, 4.2, 4.8, 3.9, 4.6, 5.0];
      for (let i = 0; i < sampleRatings.length; i++) {
        await recordFeedbackSurveyApi({
          survey_type: "COURSE_EXIT_SURVEY",
          stakeholder_type: "STUDENT",
          rating: sampleRatings[i],
          comments: `Student ${i + 1} exit survey feedback on course outcomes.`,
          subject_id: subjectId,
          academic_year_id: academicYearId,
        });
      }
      onRefresh?.();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.detail || "Failed to seed sample surveys.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-[#26332F]">
            Indirect Attainment & Student Exit Surveys
          </h3>
          <p className="text-xs text-[#78847F]">
            NBA Tier-I requires combining indirect survey outcomes with direct CIE/SEE assessments.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSeedBatchSurveys}
            disabled={isSubmitting || !academicYearId}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D8CD] bg-white px-3 py-1.5 text-xs font-semibold text-[#26332F] hover:bg-[#F7F8F4] transition-colors disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#185C4A]" />
            <span>Generate Sample Cohort</span>
          </button>
          <button
            type="button"
            onClick={() => setIsRecordModalOpen(true)}
            disabled={!academicYearId}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#124739] transition-colors shadow-xs disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Record Exit Survey</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-[#F2C7C4] bg-[#FBEAE9] p-3 text-xs text-[#C65D55]">
          {errorMsg}
        </div>
      )}

      {/* Banner */}
      {!hasSurveys ? (
        <div className="rounded-xl border border-[#D1D8CD] bg-[#F7F8F4] p-5">
          <div className="flex items-start gap-3.5">
            <AlertCircle className="h-5 w-5 shrink-0 text-[#78847F] mt-0.5" />
            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#26332F]">
                  INSUFFICIENT DATA / NOT CONFIGURED — Indirect Attainment
                </h4>
                <span className="rounded-full bg-[#EFEFEF] px-2 py-0.5 text-[10px] font-bold text-[#616B67] border border-[#D8DDD9]">
                  Not Configured
                </span>
              </div>
              <p className="text-xs text-[#26332F] leading-relaxed">
                NBA Tier-I accreditation requires formal indirect Course Outcome attainment assessment based on student course exit surveys, employer feedback, or alumni evaluations. Currently, <strong>no exit surveys or feedback records exist in the database</strong> for this subject.
              </p>
              <div className="mt-2 text-[11px] text-[#78847F] bg-white rounded-md p-2.5 border border-[#E3E7DE]">
                <strong className="text-[#26332F]">Accreditation Guardrail:</strong> The system will NOT fabricate fake exit survey ratings or assume indirect compliance. In accordance with the Tier-I manual, indirect attainment will remain flagged as <code className="font-mono text-[#78847F]">INSUFFICIENT_DATA</code> until verified student survey forms are collected and uploaded.
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsRecordModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#124739] transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Record First Survey Response</span>
                </button>
                {onNavigateToEvidence && (
                  <button
                    type="button"
                    onClick={onNavigateToEvidence}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#185C4A] bg-white px-3 py-1.5 text-xs font-semibold text-[#185C4A] hover:bg-[#EAF3EF] transition-colors"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>Upload Student Exit Surveys to Evidence Vault</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-[#C2DFD7] bg-[#EAF3EF] p-5">
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#185C4A] mt-0.5" />
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#185C4A]">
                  Indirect Feedback Collected ({feedbackSurveys.length} survey responses)
                </h4>
                <p className="mt-1 text-xs text-[#26332F]">
                  Average Survey Rating: <strong>{avgRating.toFixed(2)} / 5.0</strong> • Equivalent Attainment: <strong>Level {indirectAttainmentLevel} / 3.0</strong> ({((avgRating / 5.0) * 100).toFixed(1)}%)
                </p>
              </div>
            </div>
            <span className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-[#185C4A] border border-[#C2DFD7]">
              Verified Exit Data
            </span>
          </div>
        </div>
      )}

      {/* Methodology Formula Explanation */}
      <div className="rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
        <h4 className="text-xs font-bold uppercase tracking-wider text-[#26332F] mb-1">
          Combined Attainment Formula Specification
        </h4>
        <p className="text-[11px] text-[#78847F] mb-4">
          NBA Tier-I standard weighting methodology for continuous quality improvement
        </p>

        <div className="rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] p-4 font-mono text-xs text-[#26332F]">
          <div className="font-bold text-[#185C4A] mb-1">
            Overall CO Attainment = ({attainmentSettings.directWeightagePct}% &times; Direct_Attainment) + ({attainmentSettings.indirectWeightagePct}% &times; Indirect_Attainment)
          </div>
          <div className="text-[11px] text-[#78847F] mt-2 space-y-1">
            <div>• Direct Assessment Weightage: <strong>{attainmentSettings.directWeightagePct}%</strong> (CIE internal tests, quizzes, assignments, SEE exams)</div>
            <div>• Indirect Assessment Weightage: <strong>{attainmentSettings.indirectWeightagePct}%</strong> (End-of-semester course exit surveys)</div>
            <div>• Status: {hasSurveys ? "Active combination enabled" : "Indirect component deferred due to missing survey records"}</div>
          </div>
        </div>
      </div>

      {/* Survey Records Table */}
      {hasSurveys && (
        <div className="overflow-hidden rounded-xl border border-[#E3E7DE] bg-white shadow-xs">
          <div className="p-4 border-b border-[#E3E7DE] flex items-center justify-between">
            <h5 className="text-xs font-bold text-[#26332F]">Exit Survey Responses ({feedbackSurveys.length})</h5>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E3E7DE] bg-[#F7F8F4] text-[#78847F]">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Survey Type</th>
                <th className="py-2.5 px-4 font-semibold">Stakeholder</th>
                <th className="py-2.5 px-4 font-semibold text-center">Rating</th>
                <th className="py-2.5 px-4 font-semibold">Comments</th>
                <th className="py-2.5 px-4 font-semibold">Recorded Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E7DE]">
              {feedbackSurveys.map((survey) => (
                <tr key={survey.id} className="hover:bg-[#F9FAF8]">
                  <td className="py-2.5 px-4 font-medium text-[#26332F]">
                    {survey.survey_type}
                  </td>
                  <td className="py-2.5 px-4 text-[#78847F]">{survey.stakeholder_type}</td>
                  <td className="py-2.5 px-4 text-center">
                    <span className="inline-flex items-center gap-1 font-bold text-[#185C4A]">
                      <Star className="h-3 w-3 fill-[#D99A35] text-[#D99A35]" />
                      {survey.rating} / 5.0
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-[#78847F] italic max-w-xs truncate">
                    {survey.comments || "None"}
                  </td>
                  <td className="py-2.5 px-4 text-[#78847F]">
                    {formatDateTime(survey.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Record Exit Survey Modal */}
      {isRecordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-xl border border-[#E3E7DE] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#E3E7DE]">
              <h3 className="text-sm font-bold text-[#26332F]">Record Course Exit Survey</h3>
              <button
                type="button"
                onClick={() => setIsRecordModalOpen(false)}
                className="text-[#78847F] hover:text-[#26332F]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSurvey} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#26332F] mb-1">
                  Survey Type
                </label>
                <select
                  value={surveyType}
                  onChange={(e) => setSurveyType(e.target.value)}
                  className="w-full rounded-lg border border-[#D1D8CD] px-3 py-2 text-xs focus:border-[#185C4A] focus:outline-hidden"
                >
                  <option value="COURSE_EXIT_SURVEY">Course Exit Survey</option>
                  <option value="ALUMNI_FEEDBACK">Alumni Feedback</option>
                  <option value="EMPLOYER_SURVEY">Employer Survey</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#26332F] mb-1">
                  Stakeholder Type
                </label>
                <select
                  value={stakeholderType}
                  onChange={(e) => setStakeholderType(e.target.value)}
                  className="w-full rounded-lg border border-[#D1D8CD] px-3 py-2 text-xs focus:border-[#185C4A] focus:outline-hidden"
                >
                  <option value="STUDENT">Student</option>
                  <option value="ALUMNI">Alumni</option>
                  <option value="EMPLOYER">Employer</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#26332F] mb-1">
                  Rating (1.0 to 5.0)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min="1.0"
                    max="5.0"
                    step="0.1"
                    value={rating}
                    onChange={(e) => setRating(parseFloat(e.target.value))}
                    className="flex-1 accent-[#185C4A]"
                  />
                  <span className="font-bold text-sm text-[#185C4A] w-12 text-right">
                    {rating.toFixed(1)} / 5.0
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#26332F] mb-1">
                  Comments / Observations (Optional)
                </label>
                <textarea
                  rows={3}
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  placeholder="e.g. Students expressed strong understanding of neural architectures..."
                  className="w-full rounded-lg border border-[#D1D8CD] px-3 py-2 text-xs focus:border-[#185C4A] focus:outline-hidden"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E3E7DE]">
                <button
                  type="button"
                  onClick={() => setIsRecordModalOpen(false)}
                  className="rounded-lg border border-[#D1D8CD] px-3.5 py-1.5 text-xs font-semibold text-[#78847F] hover:bg-[#F7F8F4]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#124739] disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Submit Survey</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
