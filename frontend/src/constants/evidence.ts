import { EvidenceCategoryConfig } from "@/types/evidence";

export const C3_EVIDENCE_CATEGORIES: EvidenceCategoryConfig[] = [
  {
    id: "course_co_details",
    title: "1. Course & CO Details",
    shortDescription:
      "Syllabus copy, approved Course Outcomes (COs), Bloom's taxonomy mapping, and course articulation matrix.",
    mappedRequirementCodes: ["REQ_3_1", "REQ_3_7"],
    mandatory: true,
    manualEntrySupported: true,
    notes: "Directly populates Course Outcomes in the academic curriculum database.",
  },
  {
    id: "assessment_scheme",
    title: "2. Assessment Scheme",
    shortDescription:
      "Continuous Internal Evaluation (CIE-I, CIE-II) and Semester End Examination (SEE) schemes, max marks, and weightages.",
    mappedRequirementCodes: ["REQ_3_1", "REQ_3_2"],
    mandatory: true,
    manualEntrySupported: true,
    notes: "Defines evaluation structures against which student marks are captured.",
  },
  {
    id: "assessment_co_mapping",
    title: "3. Assessment-to-CO Mapping",
    shortDescription:
      "Question paper blueprint, question-wise CO tagging, Bloom's level distribution, and marking rubrics.",
    mappedRequirementCodes: ["REQ_3_1", "REQ_3_2"],
    mandatory: true,
    manualEntrySupported: true,
    notes: "Supports evidence for question paper academic rigor and direct CO relevance.",
  },
  {
    id: "copo_pso_mapping",
    title: "4. CO-PO-PSO Mapping",
    shortDescription:
      "Correlation matrix aligning Course Outcomes with 12 Program Outcomes (POs) and Program-Specific Outcomes (PSOs).",
    mappedRequirementCodes: ["REQ_3_8", "REQ_3_COPO"],
    mandatory: true,
    manualEntrySupported: true,
    notes: "1=Low, 2=Medium, 3=High correlation levels recorded directly into database.",
  },
  {
    id: "student_performance",
    title: "5. Student Performance",
    shortDescription:
      "Enrolled student rosters, internal test marks, laboratory evaluations, attendance records, and micro-project scores.",
    mappedRequirementCodes: ["REQ_3_1", "REQ_3_7"],
    mandatory: true,
    manualEntrySupported: true,
    notes: "Stores student test marks, attendance percentages, and micro-project achievements.",
  },
  {
    id: "grade_distribution",
    title: "6. Grade Distribution",
    shortDescription:
      "Final course grade tallies, pass percentages, statistical attainment breakdown, and university SEE mark registers.",
    mappedRequirementCodes: ["REQ_3_2", "REQ_3_7"],
    mandatory: true,
    manualEntrySupported: true,
    notes: "Aggregates overall class performance and grade ranges for threshold attainment calculation.",
  },
];

export const ALLOWED_EVIDENCE_MIME_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
];

export const ALLOWED_EVIDENCE_EXTENSIONS = [".pdf", ".png", ".jpg", ".jpeg"];

export const MAX_EVIDENCE_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB (strictly enforced by backend)
export const MAX_EVIDENCE_FILE_SIZE_MB = 25;

