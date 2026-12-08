"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  ArrowRight,
  ArrowLeft,
  Check,
  AlertCircle,
  Table,
} from "lucide-react";
import { DocumentItem } from "@/types/criteria";
import {
  getDocumentWorksheetsApi,
  previewExcelWorksheetApi,
  validateExcelWorksheetApi,
  commitExcelWorksheetApi,
} from "@/lib/api/documents";
import { getSubjectsApi, getAssessmentSchemesApi } from "@/lib/api/curriculum";
import { SubjectItem, AssessmentSchemeItem } from "@/types/evidence";

interface ExcelIngestionModalProps {
  document: DocumentItem | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

type Step = "SELECT_SHEET" | "PREVIEW" | "MAPPING" | "VALIDATE" | "COMMIT_SUCCESS";

export const ExcelIngestionModal: React.FC<ExcelIngestionModalProps> = ({
  document,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [currentStep, setCurrentStep] = useState<Step>("SELECT_SHEET");
  const [worksheets, setWorksheets] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState<string>("");

  // Preview state
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [previewData, setPreviewData] = useState<{
    sheet_name: string;
    total_rows: number;
    columns: string[];
    sample_rows: Record<string, unknown>[];
    detected_types: Record<string, string>;
  } | null>(null);

  // Mapping state
  const [mappingType, setMappingType] = useState<"student_marks" | "co_po_mapping">("student_marks");
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("");
  const [assessmentSchemes, setAssessmentSchemes] = useState<AssessmentSchemeItem[]>([]);
  const [selectedSchemeId, setSelectedSchemeId] = useState<string>("");
  const [maxMarks, setMaxMarks] = useState<number>(20);

  // Column mappings
  const [usnColumn, setUsnColumn] = useState<string>("");
  const [nameColumn, setNameColumn] = useState<string>("");
  const [marksColumn, setMarksColumn] = useState<string>("");
  const [coColumn, setCoColumn] = useState<string>("");
  const [poColumn, setPoColumn] = useState<string>("");
  const [levelColumn, setLevelColumn] = useState<string>("");

  // Validation state
  const [isValidating, setIsValidating] = useState(false);
  const [validationResult, setValidationResult] = useState<{
    mapping_type: string;
    sheet_name: string;
    total_rows: number;
    accepted_count: number;
    excluded_count: number;
    invalid_count: number;
    errors: { row: number; reasons: string[] }[];
    valid_preview: Record<string, unknown>[];
  } | null>(null);

  // Commit state
  const [isCommitting, setIsCommitting] = useState(false);
  const [commitResult, setCommitResult] = useState<{
    committed_count: number;
    message: string;
  } | null>(null);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Load worksheets and subjects on open
  useEffect(() => {
    if (isOpen && document) {
      setCurrentStep("SELECT_SHEET");
      setErrorMsg(null);
      setPreviewData(null);
      setValidationResult(null);
      setCommitResult(null);

      // Fetch worksheets
      getDocumentWorksheetsApi(document.id)
        .then((res) => {
          setWorksheets(res.worksheets || []);
          if (res.worksheets && res.worksheets.length > 0) {
            setSelectedSheet(res.worksheets[0]);
          }
        })
        .catch((err) => {
          setErrorMsg("Failed to read worksheets from workbook. Ensure file is a valid .xlsx spreadsheet.");
        });

      // Fetch subjects for academic selection
      getSubjectsApi({ department: document.department, academic_year_id: document.academic_year_id })
        .then((subList) => {
          setSubjects(subList || []);
          if (subList && subList.length > 0) {
            setSelectedSubjectId(subList[0].id);
          }
        })
        .catch(() => {});
    }
  }, [isOpen, document]);

  // Fetch assessment schemes when subject changes
  useEffect(() => {
    if (selectedSubjectId) {
      getAssessmentSchemesApi(selectedSubjectId)
        .then((schemes) => {
          setAssessmentSchemes(schemes || []);
          if (schemes && schemes.length > 0) {
            setSelectedSchemeId(schemes[0].id);
            setMaxMarks(schemes[0].max_marks || 20);
          }
        })
        .catch(() => {});
    }
  }, [selectedSubjectId]);

  if (!isOpen || !document) return null;

  // Auto-guess columns from column names
  const handleAutoGuessColumns = (cols: string[]) => {
    for (const col of cols) {
      const lower = col.toLowerCase();
      if (!usnColumn && (lower.includes("usn") || lower.includes("roll") || lower.includes("reg") || lower.includes("id"))) {
        setUsnColumn(col);
      } else if (!nameColumn && (lower.includes("name") || lower.includes("student"))) {
        setNameColumn(col);
      } else if (!marksColumn && (lower.includes("mark") || lower.includes("score") || lower.includes("total") || lower.includes("obtained"))) {
        setMarksColumn(col);
      } else if (!coColumn && (lower.includes("co") || lower.includes("course outcome"))) {
        setCoColumn(col);
      } else if (!poColumn && (lower.includes("po") || lower.includes("pso") || lower.includes("program outcome"))) {
        setPoColumn(col);
      } else if (!levelColumn && (lower.includes("level") || lower.includes("correlation") || lower.includes("weight") || lower.includes("val"))) {
        setLevelColumn(col);
      }
    }
  };

  // Step 1 -> Step 2: Fetch Preview
  const handleLoadPreview = async () => {
    if (!selectedSheet) {
      setErrorMsg("Please select a worksheet.");
      return;
    }
    setIsLoadingPreview(true);
    setErrorMsg(null);
    try {
      const data = await previewExcelWorksheetApi(document.id, {
        sheet_name: selectedSheet,
        max_rows: 5,
      });
      setPreviewData(data);
      handleAutoGuessColumns(data.columns);
      setCurrentStep("PREVIEW");
    } catch (err: unknown) {
      let msg = "Failed to preview worksheet.";
      if (typeof err === "object" && err !== null && "response" in err) {
        const resp = (err as { response?: { data?: { detail?: string } } }).response;
        if (resp?.data?.detail) msg = resp.data.detail;
      }
      setErrorMsg(msg);
    } finally {
      setIsLoadingPreview(false);
    }
  };

  // Step 3 -> Step 4: Validate Data
  const handleValidate = async () => {
    setErrorMsg(null);
    const colMapping: Record<string, string> = {};

    if (mappingType === "student_marks") {
      if (!usnColumn || !marksColumn) {
        setErrorMsg("Please map at least USN/ID and Marks Obtained columns.");
        return;
      }
      colMapping["usn"] = usnColumn;
      if (nameColumn) colMapping["student_name"] = nameColumn;
      colMapping["marks_obtained"] = marksColumn;
    } else {
      if (!coColumn || !poColumn || !levelColumn) {
        setErrorMsg("Please map Course Outcome, Program Outcome, and Correlation Level columns.");
        return;
      }
      colMapping["course_outcome"] = coColumn;
      colMapping["program_outcome"] = poColumn;
      colMapping["correlation_level"] = levelColumn;
    }

    setIsValidating(true);
    try {
      const result = await validateExcelWorksheetApi(document.id, {
        sheet_name: selectedSheet,
        mapping_type: mappingType,
        column_mapping: colMapping,
        subject_id: selectedSubjectId || undefined,
        assessment_scheme_id: selectedSchemeId || undefined,
        max_marks: maxMarks,
      });
      setValidationResult(result);
      setCurrentStep("VALIDATE");
    } catch (err: unknown) {
      let msg = "Validation failed.";
      if (typeof err === "object" && err !== null && "response" in err) {
        const resp = (err as { response?: { data?: { detail?: string } } }).response;
        if (resp?.data?.detail) msg = resp.data.detail;
      }
      setErrorMsg(msg);
    } finally {
      setIsValidating(false);
    }
  };

  // Step 4 -> Step 5: Commit Data
  const handleCommit = async () => {
    if (!validationResult || validationResult.accepted_count === 0) {
      setErrorMsg("No valid rows available to commit.");
      return;
    }

    const colMapping: Record<string, string> = {};
    if (mappingType === "student_marks") {
      colMapping["usn"] = usnColumn;
      if (nameColumn) colMapping["student_name"] = nameColumn;
      colMapping["marks_obtained"] = marksColumn;
    } else {
      colMapping["course_outcome"] = coColumn;
      colMapping["program_outcome"] = poColumn;
      colMapping["correlation_level"] = levelColumn;
    }

    setIsCommitting(true);
    setErrorMsg(null);
    try {
      const result = await commitExcelWorksheetApi(document.id, {
        sheet_name: selectedSheet,
        mapping_type: mappingType,
        column_mapping: colMapping,
        subject_id: selectedSubjectId || undefined,
        assessment_scheme_id: selectedSchemeId || undefined,
        max_marks: maxMarks,
      });
      setCommitResult({
        committed_count: result.committed_count,
        message: result.message,
      });
      setCurrentStep("COMMIT_SUCCESS");
      if (onSuccess) {
        onSuccess();
      }
    } catch (err: unknown) {
      let msg = "Failed to commit worksheet data.";
      if (typeof err === "object" && err !== null && "response" in err) {
        const resp = (err as { response?: { data?: { detail?: string } } }).response;
        if (resp?.data?.detail) msg = resp.data.detail;
      }
      setErrorMsg(msg);
    } finally {
      setIsCommitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="h-[90vh] w-full max-w-3xl flex flex-col rounded-xl border border-[#E3E7DE] bg-white shadow-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E3E7DE] px-6 py-4 bg-[#F7F8F4]">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="h-5 w-5 text-[#185C4A]" />
            <div>
              <h3 className="text-sm font-bold text-[#26332F]">
                Excel Academic Ingestion Pipeline
              </h3>
              <p className="text-[11px] text-[#78847F]">
                Document: <span className="font-semibold text-[#26332F]">{document.original_filename}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[#78847F] hover:bg-white hover:text-[#26332F]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Step Progress Indicator */}
        <div className="border-b border-[#E3E7DE] bg-[#FDFDFD] px-6 py-2.5">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className={currentStep === "SELECT_SHEET" ? "text-[#185C4A]" : "text-[#78847F]"}>
              1. Worksheet
            </span>
            <span className="text-[#D1D8CD]">→</span>
            <span className={currentStep === "PREVIEW" ? "text-[#185C4A]" : "text-[#78847F]"}>
              2. Preview
            </span>
            <span className="text-[#D1D8CD]">→</span>
            <span className={currentStep === "MAPPING" ? "text-[#185C4A]" : "text-[#78847F]"}>
              3. Column Mapping
            </span>
            <span className="text-[#D1D8CD]">→</span>
            <span className={currentStep === "VALIDATE" ? "text-[#185C4A]" : "text-[#78847F]"}>
              4. Validation
            </span>
            <span className="text-[#D1D8CD]">→</span>
            <span className={currentStep === "COMMIT_SUCCESS" ? "text-[#185C4A]" : "text-[#78847F]"}>
              5. Completed
            </span>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {errorMsg && (
            <div className="flex items-center gap-2 rounded-lg border border-[#F1C8C4] bg-[#F9ECEB] p-3 text-xs text-[#C65D55]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* STEP 1: Select Worksheet */}
          {currentStep === "SELECT_SHEET" && (
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-[#26332F]">
                Step 1: Select Worksheet to Ingest
              </h4>
              <p className="text-xs text-[#78847F]">
                The workbook contains {worksheets.length} worksheet(s). Select the sheet containing student assessment marks or CO-PO correlation matrices.
              </p>

              {worksheets.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#78847F]">
                  <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#185C4A] mb-2" />
                  Reading workbook structure...
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {worksheets.map((sheet) => (
                    <button
                      key={sheet}
                      type="button"
                      onClick={() => setSelectedSheet(sheet)}
                      className={`flex items-center gap-3 rounded-lg border p-3.5 text-left transition-all ${
                        selectedSheet === sheet
                          ? "border-[#185C4A] bg-[#EAF3EF] text-[#185C4A] ring-1 ring-[#185C4A]"
                          : "border-[#E3E7DE] bg-white text-[#26332F] hover:bg-[#F7F8F4]"
                      }`}
                    >
                      <Table className="h-4 w-4 text-[#185C4A] shrink-0" />
                      <span className="font-semibold text-xs truncate">{sheet}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STEP 2: Preview Worksheet */}
          {currentStep === "PREVIEW" && previewData && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-[#26332F]">
                    Step 2: Preview & Verify Data Structure
                  </h4>
                  <p className="text-xs text-[#78847F]">
                    Sheet: <span className="font-semibold text-[#185C4A]">{previewData.sheet_name}</span> • Total Rows:{" "}
                    <span className="font-bold text-[#26332F]">{previewData.total_rows}</span> • Columns:{" "}
                    <span className="font-bold text-[#26332F]">{previewData.columns.length}</span>
                  </p>
                </div>
              </div>

              {/* Table Sample */}
              <div className="overflow-x-auto rounded-lg border border-[#E3E7DE] max-h-60">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F7F8F4] border-b border-[#E3E7DE] text-[#78847F]">
                    <tr>
                      {previewData.columns.map((col) => (
                        <th key={col} className="p-2.5 font-semibold whitespace-nowrap">
                          {col}
                          <span className="block text-[10px] font-mono text-[#438F83]">
                            {previewData.detected_types[col] || "string"}
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3E7DE]">
                    {previewData.sample_rows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-[#F9FAF8]">
                        {previewData.columns.map((col) => (
                          <td key={col} className="p-2.5 whitespace-nowrap text-[#26332F]">
                            {String(row[col] ?? "")}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* STEP 3: Mapping Configuration */}
          {currentStep === "MAPPING" && previewData && (
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-[#26332F]">
                Step 3: Academic Schema & Column Mapping
              </h4>

              {/* Target Schema Selector */}
              <div className="rounded-lg border border-[#E3E7DE] p-3.5 bg-[#F7F8F4] space-y-3">
                <label className="block text-xs font-bold text-[#26332F]">
                  Target Academic Data Entity:
                </label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 text-xs font-semibold text-[#26332F] cursor-pointer">
                    <input
                      type="radio"
                      name="mappingType"
                      checked={mappingType === "student_marks"}
                      onChange={() => setMappingType("student_marks")}
                      className="text-[#185C4A]"
                    />
                    Student Assessment Marks (CIE / SEE / Assignments)
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold text-[#26332F] cursor-pointer">
                    <input
                      type="radio"
                      name="mappingType"
                      checked={mappingType === "co_po_mapping"}
                      onChange={() => setMappingType("co_po_mapping")}
                      className="text-[#185C4A]"
                    />
                    CO-PO / CO-PSO Correlation Matrix
                  </label>
                </div>
              </div>

              {/* Target Academic Details for Marks */}
              {mappingType === "student_marks" && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#78847F] mb-1">Subject</label>
                    <select
                      value={selectedSubjectId}
                      onChange={(e) => setSelectedSubjectId(e.target.value)}
                      className="w-full rounded-lg border border-[#D1D8CD] bg-white p-2 text-xs text-[#26332F]"
                    >
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.code}: {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#78847F] mb-1">Assessment Scheme</label>
                    <select
                      value={selectedSchemeId}
                      onChange={(e) => {
                        setSelectedSchemeId(e.target.value);
                        const match = assessmentSchemes.find((sc) => sc.id === e.target.value);
                        if (match) setMaxMarks(match.max_marks);
                      }}
                      className="w-full rounded-lg border border-[#D1D8CD] bg-white p-2 text-xs text-[#26332F]"
                    >
                      {assessmentSchemes.map((sc) => (
                        <option key={sc.id} value={sc.id}>
                          {sc.name} (Max {sc.max_marks})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#78847F] mb-1">Max Marks</label>
                    <input
                      type="number"
                      value={maxMarks}
                      onChange={(e) => setMaxMarks(Number(e.target.value))}
                      className="w-full rounded-lg border border-[#D1D8CD] bg-white p-2 text-xs text-[#26332F]"
                    />
                  </div>
                </div>
              )}

              {/* Column Selectors */}
              <div className="space-y-3 pt-2 border-t border-[#E3E7DE]">
                <h5 className="text-xs font-bold uppercase tracking-wider text-[#185C4A]">
                  Spreadsheet Column Bindings
                </h5>

                {mappingType === "student_marks" ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#26332F] mb-1">
                        Student USN / Roll No <span className="text-[#C65D55]">*</span>
                      </label>
                      <select
                        value={usnColumn}
                        onChange={(e) => setUsnColumn(e.target.value)}
                        className="w-full rounded-lg border border-[#D1D8CD] bg-white p-2 text-xs text-[#26332F]"
                      >
                        <option value="">-- Select Column --</option>
                        {previewData.columns.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#26332F] mb-1">
                        Student Name (Optional)
                      </label>
                      <select
                        value={nameColumn}
                        onChange={(e) => setNameColumn(e.target.value)}
                        className="w-full rounded-lg border border-[#D1D8CD] bg-white p-2 text-xs text-[#26332F]"
                      >
                        <option value="">-- Select Column --</option>
                        {previewData.columns.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#26332F] mb-1">
                        Marks Obtained <span className="text-[#C65D55]">*</span>
                      </label>
                      <select
                        value={marksColumn}
                        onChange={(e) => setMarksColumn(e.target.value)}
                        className="w-full rounded-lg border border-[#D1D8CD] bg-white p-2 text-xs text-[#26332F]"
                      >
                        <option value="">-- Select Column --</option>
                        {previewData.columns.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#26332F] mb-1">
                        Course Outcome (e.g. CO1) <span className="text-[#C65D55]">*</span>
                      </label>
                      <select
                        value={coColumn}
                        onChange={(e) => setCoColumn(e.target.value)}
                        className="w-full rounded-lg border border-[#D1D8CD] bg-white p-2 text-xs text-[#26332F]"
                      >
                        <option value="">-- Select Column --</option>
                        {previewData.columns.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#26332F] mb-1">
                        Program Outcome (e.g. PO1) <span className="text-[#C65D55]">*</span>
                      </label>
                      <select
                        value={poColumn}
                        onChange={(e) => setPoColumn(e.target.value)}
                        className="w-full rounded-lg border border-[#D1D8CD] bg-white p-2 text-xs text-[#26332F]"
                      >
                        <option value="">-- Select Column --</option>
                        {previewData.columns.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#26332F] mb-1">
                        Correlation Level (1-3) <span className="text-[#C65D55]">*</span>
                      </label>
                      <select
                        value={levelColumn}
                        onChange={(e) => setLevelColumn(e.target.value)}
                        className="w-full rounded-lg border border-[#D1D8CD] bg-white p-2 text-xs text-[#26332F]"
                      >
                        <option value="">-- Select Column --</option>
                        {previewData.columns.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 4: Validation Summary */}
          {currentStep === "VALIDATE" && validationResult && (
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-[#26332F]">
                Step 4: Worksheet Validation Audit
              </h4>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] p-3">
                  <div className="text-[10px] uppercase font-bold text-[#78847F]">Total Rows</div>
                  <div className="text-lg font-bold text-[#26332F]">{validationResult.total_rows}</div>
                </div>
                <div className="rounded-lg border border-[#C2DFD7] bg-[#EAF3EF] p-3">
                  <div className="text-[10px] uppercase font-bold text-[#185C4A]">Accepted Rows</div>
                  <div className="text-lg font-bold text-[#185C4A]">{validationResult.accepted_count}</div>
                </div>
                <div className="rounded-lg border border-[#F4E1BE] bg-[#FDF6E9] p-3">
                  <div className="text-[10px] uppercase font-bold text-[#9A6B1A]">Excluded / Blank</div>
                  <div className="text-lg font-bold text-[#9A6B1A]">{validationResult.excluded_count}</div>
                </div>
                <div className="rounded-lg border border-[#F2C7C4] bg-[#FBEAE9] p-3">
                  <div className="text-[10px] uppercase font-bold text-[#C65D55]">Invalid Rows</div>
                  <div className="text-lg font-bold text-[#C65D55]">{validationResult.invalid_count}</div>
                </div>
              </div>

              {/* Errors List if any */}
              {validationResult.errors.length > 0 && (
                <div className="space-y-2">
                  <h5 className="text-xs font-bold text-[#C65D55] flex items-center gap-1.5">
                    <AlertTriangle className="h-4 w-4" />
                    <span>Row Validation Discrepancies ({validationResult.errors.length})</span>
                  </h5>
                  <div className="max-h-40 overflow-y-auto rounded-lg border border-[#F2C7C4] bg-[#FDF8F7] p-3 text-xs space-y-1">
                    {validationResult.errors.map((err, idx) => (
                      <div key={idx} className="flex gap-2 text-[#C65D55]">
                        <span className="font-mono font-bold">Row {err.row}:</span>
                        <span>{err.reasons.join(", ")}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Valid Preview */}
              {validationResult.valid_preview.length > 0 && (
                <div className="space-y-2">
                  <h5 className="text-xs font-bold text-[#185C4A] flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Valid Records Sample Ready to Commit</span>
                  </h5>
                  <div className="overflow-x-auto rounded-lg border border-[#CCE0D9] max-h-40">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#EAF3EF] border-b border-[#CCE0D9] text-[#185C4A]">
                        <tr>
                          {Object.keys(validationResult.valid_preview[0] || {}).map((k) => (
                            <th key={k} className="p-2 font-semibold capitalize">{k}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E3E7DE]">
                        {validationResult.valid_preview.slice(0, 5).map((row, i) => (
                          <tr key={i}>
                            {Object.values(row).map((val, j) => (
                              <td key={j} className="p-2">{String(val ?? "")}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 5: Success Screen */}
          {currentStep === "COMMIT_SUCCESS" && commitResult && (
            <div className="py-8 text-center space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EAF3EF] text-[#185C4A]">
                <Check className="h-6 w-6" />
              </div>
              <h4 className="text-base font-bold text-[#26332F]">
                Academic Data Ingestion Completed!
              </h4>
              <p className="text-xs text-[#78847F] max-w-md mx-auto">
                Successfully committed <strong className="text-[#185C4A]">{commitResult.committed_count}</strong> records into the institutional database. This evidence is now registered and available for CO attainment and deterministic scoring.
              </p>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between border-t border-[#E3E7DE] px-6 py-4 bg-[#F7F8F4]">
          <div>
            {currentStep !== "SELECT_SHEET" && currentStep !== "COMMIT_SUCCESS" && (
              <button
                type="button"
                onClick={() => {
                  if (currentStep === "PREVIEW") setCurrentStep("SELECT_SHEET");
                  else if (currentStep === "MAPPING") setCurrentStep("PREVIEW");
                  else if (currentStep === "VALIDATE") setCurrentStep("MAPPING");
                }}
                className="flex items-center gap-1.5 rounded-lg border border-[#D1D8CD] px-3.5 py-2 text-xs font-semibold text-[#78847F] hover:bg-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            {currentStep === "COMMIT_SUCCESS" ? (
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-[#185C4A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#144D3E]"
              >
                Close & Return to Vault
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-[#D1D8CD] px-4 py-2 text-xs font-semibold text-[#78847F] hover:bg-white"
                >
                  Cancel
                </button>

                {currentStep === "SELECT_SHEET" && (
                  <button
                    type="button"
                    onClick={handleLoadPreview}
                    disabled={isLoadingPreview || !selectedSheet}
                    className="flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#144D3E] shadow-xs disabled:opacity-50"
                  >
                    {isLoadingPreview ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ArrowRight className="h-3.5 w-3.5" />
                    )}
                    <span>Preview Sheet</span>
                  </button>
                )}

                {currentStep === "PREVIEW" && (
                  <button
                    type="button"
                    onClick={() => setCurrentStep("MAPPING")}
                    className="flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#144D3E] shadow-xs"
                  >
                    <span>Configure Schema Mapping</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}

                {currentStep === "MAPPING" && (
                  <button
                    type="button"
                    onClick={handleValidate}
                    disabled={isValidating}
                    className="flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#144D3E] shadow-xs disabled:opacity-50"
                  >
                    {isValidating ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Check className="h-3.5 w-3.5" />
                    )}
                    <span>Validate Worksheet Rows</span>
                  </button>
                )}

                {currentStep === "VALIDATE" && (
                  <button
                    type="button"
                    onClick={handleCommit}
                    disabled={isCommitting || !validationResult || validationResult.accepted_count === 0}
                    className="flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#144D3E] shadow-xs disabled:opacity-50"
                  >
                    {isCommitting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    <span>Commit {validationResult?.accepted_count ?? 0} Records</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

