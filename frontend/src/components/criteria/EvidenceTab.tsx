"use client";

import React, { useState, useMemo } from "react";
import { DocumentItem, NBARequirement } from "@/types/criteria";
import {
  UploadCloud,
  FileText,
  RefreshCw,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  X,
  Search,
  Filter,
  Download,
  Eye,
  Link2,
  Trash2,
  History,
  FileSpreadsheet,
  FileCheck,
  Layers,
  Clock,
  XCircle,
  FileQuestion,
  ChevronDown,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { NBA_CONSTANTS } from "@/constants/nbaData";
import { formatDateTime, formatFileSize } from "@/lib/utils/formatting";
import { ProcessingStatusBadge } from "../evidence/ProcessingStatusBadge";
import { DocumentUploader } from "../evidence/DocumentUploader";
import { ExtractionPreviewModal } from "../evidence/ExtractionPreviewModal";
import { DocumentHistoryModal } from "../evidence/DocumentHistoryModal";
import { DocumentVerificationModal } from "../evidence/DocumentVerificationModal";
import { DocumentConfirmationModal } from "../evidence/DocumentConfirmationModal";
import { DocumentMultiLinkModal } from "../evidence/DocumentMultiLinkModal";
import { ExcelIngestionModal } from "../evidence/ExcelIngestionModal";
import { CourseCODetailsForm } from "../evidence/forms/CourseCODetailsForm";
import { AssessmentSchemeForm } from "../evidence/forms/AssessmentSchemeForm";
import { AssessmentCOMappingForm } from "../evidence/forms/AssessmentCOMappingForm";
import { COPOPSOMappingForm } from "../evidence/forms/COPOPSOMappingForm";
import { StudentPerformanceForm } from "../evidence/forms/StudentPerformanceForm";
import { GradeDistributionForm } from "../evidence/forms/GradeDistributionForm";
import { downloadDocumentApi, softDeleteDocumentApi } from "@/lib/api/documents";

interface EvidenceTabProps {
  criterionTitle: string;
  criterionCode?: string;
  documents?: DocumentItem[];
  requirements?: NBARequirement[];
  academicYearId?: string;
  department?: string;
  onRefresh?: () => void;
}

export const EvidenceTab: React.FC<EvidenceTabProps> = ({
  criterionTitle,
  criterionCode = "CRITERION_3",
  documents = [],
  requirements = [],
  academicYearId = NBA_CONSTANTS.DEFAULT_ACADEMIC_YEAR_ID,
  department = NBA_CONSTANTS.DEFAULT_DEPARTMENT,
  onRefresh,
}) => {
  const { user } = useAuth();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSubcriterion, setSelectedSubcriterion] = useState<string>("ALL");
  const [selectedFileType, setSelectedFileType] = useState<string>("ALL");
  const [selectedProcessing, setSelectedProcessing] = useState<string>("ALL");
  const [selectedConfirmation, setSelectedConfirmation] = useState<string>("ALL");
  const [selectedVerification, setSelectedVerification] = useState<string>("ALL");

  // Modals state
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isManualEntryOpen, setIsManualEntryOpen] = useState(false);
  const [manualFormType, setManualFormType] = useState<string>("course_co");
  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);
  const [historyDoc, setHistoryDoc] = useState<DocumentItem | null>(null);
  const [verifyDoc, setVerifyDoc] = useState<DocumentItem | null>(null);
  const [confirmDoc, setConfirmDoc] = useState<DocumentItem | null>(null);
  const [linkDoc, setLinkDoc] = useState<DocumentItem | null>(null);
  const [excelDoc, setExcelDoc] = useState<DocumentItem | null>(null);

  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const isHodOrAdmin =
    Boolean(user?.roles?.includes("HOD"));

  const handleRefresh = async () => {
    if (onRefresh) {
      setIsRefreshing(true);
      await Promise.resolve(onRefresh());
      setTimeout(() => setIsRefreshing(false), 500);
    }
  };

  const handleDownload = async (doc: DocumentItem) => {
    setDownloadingId(doc.id);
    setActionError(null);
    try {
      await downloadDocumentApi(doc.id, doc.original_filename);
    } catch {
      setActionError(`Download failed for ${doc.original_filename}. Storage file may be missing.`);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDelete = async (doc: DocumentItem) => {
    if (!window.confirm(`Are you sure you want to soft-delete '${doc.original_filename}'?`)) {
      return;
    }
    setDeletingId(doc.id);
    setActionError(null);
    setActionSuccess(null);
    try {
      await softDeleteDocumentApi(doc.id);
      setActionSuccess(`Document '${doc.original_filename}' soft-deleted. Metadata preserved in audit history.`);
      if (onRefresh) onRefresh();
    } catch (err: unknown) {
      let msg = "Failed to soft-delete document.";
      if (typeof err === "object" && err !== null && "response" in err) {
        const resp = (err as { response?: { data?: { detail?: string } } }).response;
        if (resp?.data?.detail) msg = resp.data.detail;
      }
      setActionError(msg);
    } finally {
      setDeletingId(null);
    }
  };

  // Four Summary Counts
  const totalCount = documents.filter((d) => !d.is_deleted).length;
  const processedCount = documents.filter(
    (d) =>
      !d.is_deleted &&
      (d.processing_status === "PROCESSED" || d.processing_status === "PROCESSED_PARTIAL")
  ).length;
  const awaitingConfirmationCount = documents.filter(
    (d) =>
      !d.is_deleted &&
      (!d.faculty_confirmation_status || d.faculty_confirmation_status === "AWAITING_CONFIRMATION")
  ).length;
  const verifiedCount = documents.filter(
    (d) =>
      !d.is_deleted &&
      (d.hod_verification_status === "VERIFIED" || d.validation_status === "VALIDATED")
  ).length;

  // Filtered Documents
  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      if (doc.is_deleted) return false;

      // Text search
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesName = doc.original_filename.toLowerCase().includes(query);
        const matchesHash = doc.sha256_hash.toLowerCase().includes(query);
        if (!matchesName && !matchesHash) return false;
      }

      // Subcriterion filter (e.g. REQ_3_1)
      if (selectedSubcriterion !== "ALL") {
        if (selectedSubcriterion === "UNLINKED") {
          if (doc.linked_requirement_codes && doc.linked_requirement_codes.length > 0) return false;
        } else {
          if (!doc.linked_requirement_codes || !doc.linked_requirement_codes.includes(selectedSubcriterion)) {
            return false;
          }
        }
      }

      // File type filter
      if (selectedFileType !== "ALL") {
        const lowerName = doc.original_filename.toLowerCase();
        if (selectedFileType === "PDF" && !lowerName.endsWith(".pdf")) return false;
        if (selectedFileType === "EXCEL" && !lowerName.endsWith(".xlsx") && !lowerName.endsWith(".xls")) return false;
        if (selectedFileType === "IMAGE" && !lowerName.endsWith(".png") && !lowerName.endsWith(".jpg") && !lowerName.endsWith(".jpeg")) return false;
      }

      // Processing filter
      if (selectedProcessing !== "ALL") {
        if (doc.processing_status !== selectedProcessing) return false;
      }

      // Confirmation filter
      if (selectedConfirmation !== "ALL") {
        const status = doc.faculty_confirmation_status || "AWAITING_CONFIRMATION";
        if (status !== selectedConfirmation) return false;
      }

      // Verification filter
      if (selectedVerification !== "ALL") {
        const status = doc.hod_verification_status || (doc.validation_status === "VALIDATED" ? "VERIFIED" : "PENDING_VERIFICATION");
        if (status !== selectedVerification) return false;
      }

      return true;
    });
  }, [
    documents,
    searchQuery,
    selectedSubcriterion,
    selectedFileType,
    selectedProcessing,
    selectedConfirmation,
    selectedVerification,
  ]);

  const activeRequirements = requirements.filter(
    (r) => !(r.weightage === 0 && !r.is_mandatory && r.code.toUpperCase().includes("COPO"))
  );

  return (
    <div className="space-y-6">
      {/* Evidence Vault Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[#E3E7DE] bg-white p-5 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#185C4A]">
            <Layers className="h-4 w-4" />
            <span>NBA Evidence Management System • {criterionCode}</span>
            {isHodOrAdmin && (
              <span className="flex items-center gap-1 rounded bg-[#EAF3EF] px-2 py-0.5 text-[10px] text-[#185C4A] border border-[#BDD9CE]">
                <ShieldCheck className="h-3 w-3" />
                HOD Scrutiny Mode
              </span>
            )}
          </div>
          <h3 className="text-base font-bold text-[#26332F] mt-0.5">
            Evidence Vault & Academic Repository • {criterionTitle}
          </h3>
          <p className="mt-1 text-xs text-[#78847F]">
            Cryptographically sealed files backing Criterion 3 subcriteria (3.1 to 3.8). Multi-stage verification pipeline.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-1.5 rounded-lg border border-[#D1D8CD] bg-white px-3 py-2 text-xs font-semibold text-[#26332F] hover:bg-[#F7F8F4] transition-colors"
            title="Refresh documents and processing statuses"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin text-[#185C4A]" : "text-[#78847F]"}`} />
            <span>Refresh Vault</span>
          </button>

          <button
            type="button"
            onClick={() => setIsManualEntryOpen(true)}
            className="flex items-center gap-1.5 rounded-lg border border-[#185C4A] bg-[#EAF3EF] px-3.5 py-2 text-xs font-semibold text-[#185C4A] hover:bg-[#CCE0D9] transition-colors"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Manual Entry</span>
          </button>

          <button
            type="button"
            onClick={() => setIsUploadOpen(true)}
            className="flex items-center gap-1.5 rounded-lg bg-[#185C4A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#144D3E] shadow-xs transition-colors"
          >
            <UploadCloud className="h-4 w-4" />
            <span>Upload Document</span>
          </button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Documents */}
        <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-[#78847F]">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Documents</span>
            <Layers className="h-4 w-4 text-[#185C4A]" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-bold text-[#26332F]">{totalCount}</span>
            <p className="mt-0.5 text-[11px] text-[#78847F]">Active files in C3 vault</p>
          </div>
        </div>

        {/* Processed Documents */}
        <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-[#78847F]">
            <span className="text-xs font-semibold uppercase tracking-wider">Processed</span>
            <CheckCircle2 className="h-4 w-4 text-[#185C4A]" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-bold text-[#185C4A]">{processedCount}</span>
            <span className="text-xs text-[#78847F] ml-1">of {totalCount}</span>
            <p className="mt-0.5 text-[11px] text-[#78847F]">OCR & RAG indexed</p>
          </div>
        </div>

        {/* Awaiting Confirmation */}
        <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-[#78847F]">
            <span className="text-xs font-semibold uppercase tracking-wider">Awaiting Confirmation</span>
            <AlertTriangle className="h-4 w-4 text-[#D99A35]" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-bold text-[#9A6B1A]">{awaitingConfirmationCount}</span>
            <p className="mt-0.5 text-[11px] text-[#78847F]">Pending faculty review</p>
          </div>
        </div>

        {/* Verified by HOD */}
        <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-[#78847F]">
            <span className="text-xs font-semibold uppercase tracking-wider">Verified by HOD</span>
            <ShieldCheck className="h-4 w-4 text-[#185C4A]" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-bold text-[#185C4A]">{verifiedCount}</span>
            <span className="text-xs text-[#78847F] ml-1">of {totalCount}</span>
            <p className="mt-0.5 text-[11px] text-[#78847F]">Formally audited by HOD</p>
          </div>
        </div>
      </div>

      {actionError && (
        <div className="flex items-center gap-2 rounded-lg border border-[#F1C8C4] bg-[#F9ECEB] p-3 text-xs text-[#C65D55]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {actionSuccess && (
        <div className="flex items-center gap-2 rounded-lg border border-[#CCE0D9] bg-[#EAF3EF] p-3 text-xs text-[#185C4A]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {/* Multi-Filter Bar */}
      <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search bar */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#78847F]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search documents by name or SHA-256 hash..."
              className="w-full rounded-lg border border-[#D1D8CD] py-2 pl-9 pr-3 text-xs text-[#26332F] focus:border-[#185C4A] focus:outline-hidden"
            />
          </div>

          {/* Subcriterion Filter */}
          <div className="w-full md:w-56">
            <select
              value={selectedSubcriterion}
              onChange={(e) => setSelectedSubcriterion(e.target.value)}
              className="w-full rounded-lg border border-[#D1D8CD] bg-white px-3 py-2 text-xs text-[#26332F] focus:border-[#185C4A]"
            >
              <option value="ALL">All Subcriteria (3.1 - 3.8)</option>
              {activeRequirements.map((req) => (
                <option key={req.code} value={req.code}>
                  {req.code}: {req.title.substring(0, 24)}...
                </option>
              ))}
              <option value="UNLINKED">Unlinked Documents</option>
            </select>
          </div>
        </div>

        {/* Second row of secondary filters */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#F1F3ED] text-xs">
          <span className="text-[#78847F] font-semibold flex items-center gap-1">
            <Filter className="h-3.5 w-3.5" />
            <span>Filters:</span>
          </span>

          {/* File Type */}
          <select
            value={selectedFileType}
            onChange={(e) => setSelectedFileType(e.target.value)}
            className="rounded-md border border-[#D1D8CD] bg-white px-2 py-1 text-xs text-[#26332F]"
          >
            <option value="ALL">All File Types</option>
            <option value="PDF">PDF Documents</option>
            <option value="EXCEL">Excel Workbooks (.xlsx)</option>
            <option value="IMAGE">Images (PNG/JPG)</option>
          </select>

          {/* Processing Status */}
          <select
            value={selectedProcessing}
            onChange={(e) => setSelectedProcessing(e.target.value)}
            className="rounded-md border border-[#D1D8CD] bg-white px-2 py-1 text-xs text-[#26332F]"
          >
            <option value="ALL">All Processing</option>
            <option value="PROCESSED">Processed</option>
            <option value="PROCESSING">Processing</option>
            <option value="UPLOADED">Waiting</option>
            <option value="FAILED">Failed</option>
          </select>

          {/* Faculty Confirmation */}
          <select
            value={selectedConfirmation}
            onChange={(e) => setSelectedConfirmation(e.target.value)}
            className="rounded-md border border-[#D1D8CD] bg-white px-2 py-1 text-xs text-[#26332F]"
          >
            <option value="ALL">All Confirmations</option>
            <option value="CONFIRMED">Faculty Confirmed</option>
            <option value="AWAITING_CONFIRMATION">Awaiting Confirmation</option>
            <option value="NEEDS_CORRECTION">Needs Correction</option>
          </select>

          {/* HOD Verification */}
          <select
            value={selectedVerification}
            onChange={(e) => setSelectedVerification(e.target.value)}
            className="rounded-md border border-[#D1D8CD] bg-white px-2 py-1 text-xs text-[#26332F]"
          >
            <option value="ALL">All Verifications</option>
            <option value="VERIFIED">HOD Verified</option>
            <option value="PENDING_VERIFICATION">Pending Verification</option>
            <option value="REJECTED">HOD Rejected</option>
          </select>

          {(selectedSubcriterion !== "ALL" ||
            selectedFileType !== "ALL" ||
            selectedProcessing !== "ALL" ||
            selectedConfirmation !== "ALL" ||
            selectedVerification !== "ALL" ||
            searchQuery) && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedSubcriterion("ALL");
                setSelectedFileType("ALL");
                setSelectedProcessing("ALL");
                setSelectedConfirmation("ALL");
                setSelectedVerification("ALL");
              }}
              className="text-xs text-[#C65D55] hover:underline cursor-pointer ml-auto"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Main Documents Table */}
      {filteredDocuments.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#D1D8CD] bg-white p-12 text-center">
          <Layers className="mx-auto h-10 w-10 text-[#78847F]" />
          <h4 className="mt-3 text-sm font-bold text-[#26332F]">
            No Evidence Documents Found
          </h4>
          <p className="mt-1 text-xs text-[#78847F] max-w-sm mx-auto">
            {documents.length === 0
              ? "No documents have been uploaded to Criterion 3 yet. Use the 'Upload Document' button above to upload PDF syllabi, exam papers, or Excel marksheets."
              : "No documents match your active filter criteria. Try resetting filters."}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#E3E7DE] bg-white shadow-xs">
          <div className="p-3 bg-[#F7F8F4] border-b border-[#E3E7DE] flex items-center justify-between text-xs text-[#78847F]">
            <span className="font-semibold text-[#26332F]">
              Showing {filteredDocuments.length} of {documents.length} Evidence Documents
            </span>
            <span>Cryptographically sealed under SHA-256</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E3E7DE] bg-[#FDFDFD] text-[#78847F]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Document & Hash</th>
                  <th className="py-3 px-3 font-semibold">Linked Subcriteria</th>
                  <th className="py-3 px-3 font-semibold">Size</th>
                  <th className="py-3 px-3 font-semibold">Processing</th>
                  <th className="py-3 px-3 font-semibold">Faculty Confirmation</th>
                  <th className="py-3 px-3 font-semibold">HOD Verification</th>
                  <th className="py-3 px-3 font-semibold">Uploaded</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E7DE]">
                {filteredDocuments.map((doc) => {
                  const isExcel =
                    doc.original_filename.toLowerCase().endsWith(".xlsx") ||
                    doc.original_filename.toLowerCase().endsWith(".xls");
                  const isConfirmed = doc.faculty_confirmation_status === "CONFIRMED";
                  const isNeedsCorrection = doc.faculty_confirmation_status === "NEEDS_CORRECTION";
                  const isVerified =
                    doc.hod_verification_status === "VERIFIED" ||
                    doc.validation_status === "VALIDATED";
                  const isRejected =
                    doc.hod_verification_status === "REJECTED" ||
                    doc.validation_status === "REJECTED";

                  // Self-verification check
                  const isCurrentUploader = user?.id && doc.uploaded_by_user_id === user.id;

                  return (
                    <tr key={doc.id} className="hover:bg-[#F9FAF8] transition-colors">
                      {/* Document Name & SHA-256 */}
                      <td className="py-3 px-4 max-w-xs">
                        <div className="flex items-start gap-2">
                          {isExcel ? (
                            <FileSpreadsheet className="h-4 w-4 text-[#185C4A] shrink-0 mt-0.5" />
                          ) : (
                            <FileText className="h-4 w-4 text-[#185C4A] shrink-0 mt-0.5" />
                          )}
                          <div className="overflow-hidden">
                            <p className="font-semibold text-[#26332F] truncate" title={doc.original_filename}>
                              {doc.original_filename}
                            </p>
                            <p className="font-mono text-[10px] text-[#78847F] truncate">
                              SHA: {doc.sha256_hash.substring(0, 16)}...
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Linked Subcriteria Badges */}
                      <td className="py-3 px-3">
                        {doc.linked_requirement_codes && doc.linked_requirement_codes.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {doc.linked_requirement_codes.map((code) => (
                              <span
                                key={code}
                                className="rounded bg-[#EAF3EF] border border-[#C2DFD7] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#185C4A]"
                              >
                                {code.replace("REQ_", "")}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-[11px] text-[#78847F] italic">Unlinked</span>
                        )}
                      </td>

                      {/* File Size */}
                      <td className="py-3 px-3 text-[#78847F] whitespace-nowrap">
                        {formatFileSize(doc.file_size_bytes)}
                      </td>

                      {/* Processing Status */}
                      <td className="py-3 px-3">
                        <ProcessingStatusBadge status={doc.processing_status} size="sm" />
                      </td>

                      {/* Faculty Confirmation Status */}
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold border ${
                            isConfirmed
                              ? "bg-[#EAF3EF] text-[#185C4A] border-[#C2DFD7]"
                              : isNeedsCorrection
                              ? "bg-[#FDF6E9] text-[#9A6B1A] border-[#F4E1BE]"
                              : "bg-[#F7F8F4] text-[#78847F] border-[#E3E7DE]"
                          }`}
                        >
                          {isConfirmed ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : isNeedsCorrection ? (
                            <AlertTriangle className="h-3 w-3" />
                          ) : (
                            <Clock className="h-3 w-3" />
                          )}
                          <span>
                            {isConfirmed
                              ? "Confirmed"
                              : isNeedsCorrection
                              ? "Correction Req."
                              : "Awaiting"}
                          </span>
                        </span>
                      </td>

                      {/* HOD Verification Status */}
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold border ${
                            isVerified
                              ? "bg-[#EAF3EF] text-[#185C4A] border-[#C2DFD7]"
                              : isRejected
                              ? "bg-[#FBEAE9] text-[#C65D55] border-[#F2C7C4]"
                              : "bg-[#F7F8F4] text-[#78847F] border-[#E3E7DE]"
                          }`}
                        >
                          {isVerified ? (
                            <ShieldCheck className="h-3 w-3" />
                          ) : isRejected ? (
                            <XCircle className="h-3 w-3" />
                          ) : (
                            <Clock className="h-3 w-3" />
                          )}
                          <span>
                            {isVerified
                              ? "Verified"
                              : isRejected
                              ? "Rejected"
                              : "Pending"}
                          </span>
                        </span>
                      </td>

                      {/* Uploaded At */}
                      <td className="py-3 px-3 text-[#78847F] whitespace-nowrap">
                        {formatDateTime(doc.created_at)}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {/* Excel Ingestion Action */}
                          {isExcel && (
                            <button
                              type="button"
                              onClick={() => setExcelDoc(doc)}
                              className="rounded p-1.5 text-[#185C4A] hover:bg-[#EAF3EF] transition-colors"
                              title="Ingest & Parse Excel Spreadsheet Data"
                            >
                              <FileSpreadsheet className="h-3.5 w-3.5" />
                            </button>
                          )}

                          {/* Preview Extracted Text / OCR */}
                          <button
                            type="button"
                            onClick={() => setPreviewDoc(doc)}
                            className="rounded p-1.5 text-[#78847F] hover:bg-[#F0F4F2] hover:text-[#185C4A] transition-colors"
                            title="Preview extracted OCR/RAG text chunks"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>

                          {/* Download */}
                          <button
                            type="button"
                            onClick={() => handleDownload(doc)}
                            disabled={downloadingId === doc.id}
                            className="rounded p-1.5 text-[#78847F] hover:bg-[#F0F4F2] hover:text-[#185C4A] transition-colors"
                            title="Download document"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </button>

                          {/* Link Subcriteria */}
                          <button
                            type="button"
                            onClick={() => setLinkDoc(doc)}
                            className="rounded p-1.5 text-[#78847F] hover:bg-[#F0F4F2] hover:text-[#185C4A] transition-colors"
                            title="Associate with NBA subcriteria"
                          >
                            <Link2 className="h-3.5 w-3.5" />
                          </button>

                          {/* Faculty Confirm */}
                          <button
                            type="button"
                            onClick={() => setConfirmDoc(doc)}
                            className="rounded p-1.5 text-[#78847F] hover:bg-[#EAF3EF] hover:text-[#185C4A] transition-colors"
                            title="Faculty Attestation / Confirmation"
                          >
                            <FileCheck className="h-3.5 w-3.5" />
                          </button>

                          {/* HOD Verify */}
                          {isHodOrAdmin && (
                            <button
                              type="button"
                              onClick={() => setVerifyDoc(doc)}
                              disabled={Boolean(isCurrentUploader)}
                              className={`rounded p-1.5 transition-colors ${
                                isCurrentUploader
                                  ? "text-gray-300 cursor-not-allowed"
                                  : "text-[#185C4A] hover:bg-[#EAF3EF]"
                              }`}
                              title={
                                isCurrentUploader
                                  ? "Self-verification prohibited by NBA audit rules"
                                  : "HOD Verification & Scrutiny"
                              }
                            >
                              <ShieldCheck className="h-3.5 w-3.5" />
                            </button>
                          )}

                          {/* Version Lineage History */}
                          <button
                            type="button"
                            onClick={() => setHistoryDoc(doc)}
                            className="rounded p-1.5 text-[#78847F] hover:bg-[#F0F4F2] hover:text-[#185C4A] transition-colors"
                            title="View version lineage"
                          >
                            <History className="h-3.5 w-3.5" />
                          </button>

                          {/* Soft Delete (HOD or Admin) */}
                          {isHodOrAdmin && (
                            <button
                              type="button"
                              onClick={() => handleDelete(doc)}
                              disabled={deletingId === doc.id}
                              className="rounded p-1.5 text-[#78847F] hover:bg-[#F9ECEB] hover:text-[#C65D55] transition-colors"
                              title="Soft-delete document"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      {isUploadOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-xl border border-[#E3E7DE] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E3E7DE] pb-3 mb-4">
              <div className="flex items-center gap-2">
                <UploadCloud className="h-5 w-5 text-[#185C4A]" />
                <h3 className="text-sm font-bold text-[#26332F]">
                  Upload Criterion 3 Evidence Document
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsUploadOpen(false)}
                className="rounded p-1 text-[#78847F] hover:bg-[#F7F8F4] hover:text-[#26332F]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <DocumentUploader
              academicYearId={academicYearId}
              department={department}
              categoryTitle="Criterion 3 Evidence"
              onUploadComplete={() => {
                setIsUploadOpen(false);
                handleRefresh();
              }}
              onCancel={() => setIsUploadOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Manual Entry Modal */}
      {isManualEntryOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-[#E3E7DE] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E3E7DE] pb-3 mb-4">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-[#185C4A]" />
                <h3 className="text-sm font-bold text-[#26332F]">
                  Manual Academic Data Entry
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsManualEntryOpen(false)}
                className="rounded p-1 text-[#78847F] hover:bg-[#F7F8F4] hover:text-[#26332F]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Entity selector tabs */}
            <div className="mb-4 flex flex-wrap gap-2 border-b border-[#E3E7DE] pb-3">
              {[
                { id: "course_co", label: "Course & CO Details" },
                { id: "assessment_scheme", label: "Assessment Schemes" },
                { id: "co_mapping", label: "Question-CO Mapping" },
                { id: "copo_pso", label: "CO-PO-PSO Matrix" },
                { id: "student_perf", label: "Student Marks" },
                { id: "grade_dist", label: "Grade Distribution" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setManualFormType(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    manualFormType === tab.id
                      ? "bg-[#185C4A] text-white"
                      : "bg-[#F7F8F4] text-[#78847F] hover:text-[#26332F]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {manualFormType === "course_co" && (
              <CourseCODetailsForm
                department={department}
                academicYearId={academicYearId}
                onSuccess={() => {
                  handleRefresh();
                  setIsManualEntryOpen(false);
                }}
                onCancel={() => setIsManualEntryOpen(false)}
              />
            )}

            {manualFormType === "assessment_scheme" && (
              <AssessmentSchemeForm
                department={department}
                academicYearId={academicYearId}
                onSuccess={() => {
                  handleRefresh();
                  setIsManualEntryOpen(false);
                }}
                onCancel={() => setIsManualEntryOpen(false)}
              />
            )}

            {manualFormType === "co_mapping" && (
              <AssessmentCOMappingForm
                department={department}
                academicYearId={academicYearId}
                onSuccess={() => {
                  handleRefresh();
                  setIsManualEntryOpen(false);
                }}
                onCancel={() => setIsManualEntryOpen(false)}
              />
            )}

            {manualFormType === "copo_pso" && (
              <COPOPSOMappingForm
                department={department}
                academicYearId={academicYearId}
                onSuccess={() => {
                  handleRefresh();
                  setIsManualEntryOpen(false);
                }}
                onCancel={() => setIsManualEntryOpen(false)}
              />
            )}

            {manualFormType === "student_perf" && (
              <StudentPerformanceForm
                department={department}
                academicYearId={academicYearId}
                onSuccess={() => {
                  handleRefresh();
                  setIsManualEntryOpen(false);
                }}
                onCancel={() => setIsManualEntryOpen(false)}
              />
            )}

            {manualFormType === "grade_dist" && (
              <GradeDistributionForm
                department={department}
                academicYearId={academicYearId}
                onSuccess={() => {
                  handleRefresh();
                  setIsManualEntryOpen(false);
                }}
                onCancel={() => setIsManualEntryOpen(false)}
              />
            )}
          </div>
        </div>
      )}

      {/* Extracted Text Preview Modal */}
      <ExtractionPreviewModal
        document={previewDoc}
        isOpen={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
      />

      {/* Document History Modal */}
      <DocumentHistoryModal
        document={historyDoc}
        isOpen={Boolean(historyDoc)}
        onClose={() => setHistoryDoc(null)}
        onVersionUploaded={handleRefresh}
      />

      {/* HOD Verification Modal */}
      <DocumentVerificationModal
        document={verifyDoc}
        isOpen={Boolean(verifyDoc)}
        onClose={() => setVerifyDoc(null)}
        onSuccess={handleRefresh}
      />

      {/* Faculty Confirmation Modal */}
      <DocumentConfirmationModal
        document={confirmDoc}
        isOpen={Boolean(confirmDoc)}
        onClose={() => setConfirmDoc(null)}
        onSuccess={handleRefresh}
      />

      {/* Multi-Requirement Linking Modal */}
      <DocumentMultiLinkModal
        document={linkDoc}
        requirements={requirements}
        isOpen={Boolean(linkDoc)}
        onClose={() => setLinkDoc(null)}
        onSuccess={handleRefresh}
      />

      {/* Excel Ingestion Modal */}
      <ExcelIngestionModal
        document={excelDoc}
        isOpen={Boolean(excelDoc)}
        onClose={() => setExcelDoc(null)}
        onSuccess={handleRefresh}
      />
    </div>
  );
};
