# AI-Driven NBA Accreditation Readiness System
## Frontend Phase 2 Delivery: Evidence Management & Document Processing

**Date of Completion:** November 9, 2026  
**Department Under Initial Evaluation:** Artificial Intelligence and Machine Learning (AIML)  
**Academic Cycle:** AY 2026–2027  
**Build Status:** Clean Production Build (`next build` compiled with 0 errors, `tsc --noEmit` passed, `eslint` 0 errors / 0 warnings)  
**Design Identity Preserved:** Forest Green (`#185C4A`), Muted Teal (`#438F83`), Warm Neutral Workspace (`#F7F8F4`), Light Theme Only  

---

## 1. Executive Summary

Phase 2 builds upon the institutional frontend foundation established in Phase 1 to implement a complete **Evidence Management and Curriculum Data-Capture Workflow**. 

The implementation preserves institutional integrity, ensures that cryptographic document hashes are tracked, provides multi-part drag-and-drop document uploads, enables extracted OCR and vector chunk inspection, provides structured manual curriculum data entry for all 6 Criterion 3 categories, and enforces the strict accreditation boundary: **document upload or processing does NOT automatically verify evidence or grant marks.**

---

## 2. New Files Created

The following 14 modular components, API services, types, and constants were created in `frontend/`:

### Types & Constants
1. `src/types/evidence.ts`
   - Complete TypeScript interfaces for document upload responses, processing status enums, verification status enums, requirement evidence linkages, and curriculum models (Course Outcomes, Assessment Schemes, CO-PO/PSO Mappings, Marks, Attendance, Micro-projects).
2. `src/constants/evidence.ts`
   - Canonical definitions for the 6 C3 evidence-management categories, allowed MIME types (`application/pdf`, `image/png`, `image/jpeg`), file extension whitelist, and the strict 25 MB file limit.

### API Services
3. `src/lib/api/documents.ts`
   - Multipart document upload with upload progress tracking (`POST /api/v1/documents/upload`).
   - Single document metadata retrieval (`GET /api/v1/documents/{id}`).
   - Document listing with status and department filters (`GET /api/v1/documents/`).
   - Binary file streaming and download (`GET /api/v1/documents/{id}/download`).
   - Document version replacement (`POST /api/v1/documents/{id}/replace`).
   - Document lineage version history (`GET /api/v1/documents/{id}/history`).
   - Soft-deletion for HOD/Admin (`DELETE /api/v1/documents/{id}`).
   - Requirement evidence linking (`POST /api/v1/documents/requirements/{req_id}/evidence`).
   - Requirement evidence retrieval (`GET /api/v1/documents/requirements/{req_id}/evidence`).
   - Semantic RAG text chunk retrieval (`POST /api/v1/analysis/retrieve`).
4. `src/lib/api/curriculum.ts`
   - Course Outcome creation and listing (`POST/GET /api/v1/curriculum/subjects/{id}/course-outcomes`).
   - Assessment Scheme creation and listing (`POST/GET /api/v1/curriculum/subjects/{id}/assessment-schemes`).
   - CO-PO and CO-PSO correlation mapping (`POST/GET /api/v1/curriculum/course-outcomes/{id}/po-mappings`, `pso-mappings`).
   - Student marks recording and listing (`POST/GET /api/v1/curriculum/subjects/{id}/marks`).
   - Class attendance recording and calculation (`POST/GET /api/v1/curriculum/subjects/{id}/attendance`).
   - Micro-project recording (`POST/GET /api/v1/curriculum/subjects/{id}/micro-projects`).
   - Academic subjects retrieval (`GET /api/v1/subjects`).

### Reusable Evidence UI Components
5. `src/components/evidence/ProcessingStatusBadge.tsx`
   - Visual badges distinguishing `ProcessingStatus` (`NOT UPLOADED`, `UPLOADED`, `WAITING TO PROCESS`, `PROCESSING`, `PROCESSED`, `PROCESSED_PARTIAL`, `PROCESSING FAILED`) from `VerificationStatus` (`NOT UPLOADED`, `NEEDS REVIEW`, `VERIFIED`, `REJECTED`).
6. `src/components/evidence/DocumentUploader.tsx`
   - Drag-and-drop multi-file uploader with file type validation, size checking (max 25 MB), individual upload progress bars, remove file before upload, and duplicate SHA-256 detection alert.
7. `src/components/evidence/EvidenceCategoryCard.tsx`
   - Category card displaying category title, short description, file counter, dual status badges (Processing vs. Verification), last updated date, and 3 action triggers ("Upload", "Manual", "Vault").
8. `src/components/evidence/CategoryDocumentsList.tsx`
   - Interactive evidence vault table with filename search, status filtering, SHA-256 hash inspection, version badges, direct file download, and modal triggers for Preview, History, and Requirement Linking.
9. `src/components/evidence/ExtractionPreviewModal.tsx`
   - Text extraction and RAG chunk inspection modal querying backend embeddings and displaying extracted page numbers, similarity scores, and full OCR/native text passages.
10. `src/components/evidence/DocumentHistoryModal.tsx`
    - Full version lineage timeline displaying ancestor versions (v1, v2, etc.), individual file download buttons, SHA-256 hashes, and a file replacement trigger.
11. `src/components/evidence/EvidenceRequirementLinkingModal.tsx`
    - Modal linking documents to specific NBA requirements (`REQ_3_1` through `REQ_3_COPO`) with primary evidence designation and relevance justification note.

### Manual Curriculum Data Entry Forms
12. `src/components/evidence/forms/CourseCODetailsForm.tsx`
    - Form for registering Course Outcomes (CO Code, Blooms taxonomy level, description) directly into the curriculum database.
13. `src/components/evidence/forms/AssessmentSchemeForm.tsx`
    - Form for configuring CIE-I, CIE-II, CIE-LAB, and SEE examination structures with maximum marks and weightages.
14. `src/components/evidence/forms/COPOPSOMappingForm.tsx`
    - Matrix interface for mapping Course Outcomes to Program Outcomes (POs 1–12) and Program-Specific Outcomes (PSOs 1–2) with correlation levels 1 (Low), 2 (Medium), 3 (High).
15. `src/components/evidence/forms/AssessmentCOMappingForm.tsx`
    - Structured question paper blueprint capturing question-wise CO alignment, Bloom's level distribution, and mark weightages backing REQ_3_2 and REQ_3_3.
16. `src/components/evidence/forms/StudentPerformanceForm.tsx`
    - Dual sub-tab form for recording individual student assessment test marks (with absent flag) and class attendance records.
17. `src/components/evidence/forms/GradeDistributionForm.tsx`
    - Form with Recharts histogram displaying S, A, B, C, D, E, F grade distributions, pass percentages, and threshold attainment calculation against configurable NBA targets.

---

## 3. Modified Files

The following Phase 1 files were updated to integrate Phase 2 capabilities:

1. `src/components/criteria/EvidenceTab.tsx`
   - Completely replaced placeholder section with full evidence category dashboard, category deep-dive views, vault explorer, upload modals, and manual entry forms.
2. `src/components/criteria/CriterionWorkspace.tsx`
   - Updated interface to pass `academicYearId`, `department`, and `onRefresh` callback to `EvidenceTab`.
3. `src/hooks/useCriterionData.ts`
   - Added active `academicYearId` state extraction and returned it along with `department` and `refresh` function.
4. `src/app/(dashboard)/criteria/c3/page.tsx`
   - Passed `academicYearId`, `department`, and `refresh` into `CriterionWorkspace`.
5. `src/app/(dashboard)/criteria/c4/page.tsx`
   - Passed updated props into `CriterionWorkspace`.
6. `src/app/(dashboard)/criteria/c5/page.tsx`
   - Passed updated props into `CriterionWorkspace`.
7. `src/app/(dashboard)/criteria/c6/page.tsx`
   - Passed updated props into `CriterionWorkspace`.
8. `src/constants/nbaData.ts`
   - Added `DEFAULT_ACADEMIC_YEAR_ID`.

---

## 4. Implemented Workflows

### 4.1. C3 Evidence-Management Categories
Six dedicated evidence streams are fully operational:
1. **Course & CO Details**: Syllabus copy, Course Outcomes, and delivery plan tracking.
2. **Assessment Scheme**: CIE-I, CIE-II, Lab tests, and SEE weightage schemes.
3. **Assessment-to-CO Mapping**: Question-level blueprints with Bloom's taxonomy tagging.
4. **CO-PO-PSO Mapping**: Outcome correlation matrix (1=Low, 2=Medium, 3=High).
5. **Student Performance**: Continuous internal test marks and attendance records.
6. **Grade Distribution**: End-semester grade distributions and threshold attainment calculations.

### 4.2. Drag-and-Drop Multi-File Upload Workflow
- Faculty or HOD can drag and drop or browse multiple files simultaneously.
- Client validates file type against allowed formats: **PDF, PNG, JPEG** (as enforced by backend magic-byte inspection).
- Size limit of 25 MB per file is checked client-side before transmission.
- Individual upload progress bars display live upload percentages.
- Backend computes SHA-256 hash and duplicate detection is surfaced immediately to the user.
- Files enter the backend queue with initial status `WAITING TO PROCESS`.

### 4.3. Document Processing Status Workflow
- Document states are tracked across two independent dimensions:
  - **Processing Pipeline:** `NOT UPLOADED` &rarr; `WAITING TO PROCESS` &rarr; `PROCESSING` &rarr; `PROCESSED` (or `PROCESSED_PARTIAL` if native PDF text was extracted but OCR was absent, or `PROCESSING FAILED`).
  - **Accreditation Verification:** `NOT UPLOADED` &rarr; `NEEDS REVIEW` (`PENDING_REVIEW`) &rarr; `VERIFIED` (`VALIDATED`) or `REJECTED`.
- A manual or automated "Refresh Vault" action polls the backend to reflect background processing completion.

### 4.4. Extraction Preview & RAG Chunks Inspection
- Faculty and HOD can click the "Eye" preview icon on any document.
- The modal queries backend endpoint `POST /api/v1/analysis/retrieve` using document metadata.
- Extracted text chunks, page numbers, section headings, and semantic similarity scores are displayed in a clean, searchable reader.
- Graceful degradation notes if vector embeddings are offline (falls back to recency/keyword matching).

### 4.5. Version Lineage & Replacement Workflow
- The "History" icon opens a modal walking the entire ancestor tree via `GET /api/v1/documents/{id}/history`.
- Displays version badges (`v1`, `v2`, `v3`), timestamps, file sizes, and SHA-256 hashes.
- Each version has its own verified file download button (`GET /api/v1/documents/{id}/download`).
- An "Upload New Version" button triggers `POST /api/v1/documents/{id}/replace`, marking the older version as non-current while maintaining historical lineage.

### 4.6. Evidence-to-NBA-Requirement Mapping
- The "Link" icon opens the association modal.
- Users choose the target NBA Requirement (`REQ_3_1` through `REQ_3_COPO`).
- Toggle specifies whether the document is "Primary Documentary Evidence".
- Optional compliance justification note (up to 500 characters) can be provided.
- HOD/Admin authorization restriction is clearly indicated in the UI.

### 4.7. Manual Curriculum Data Entry
- For each category, clicking "Enter Manually" opens a dedicated modal with validation:
  - **Course Outcomes:** Validates CO code and descriptions, checks duplicates, commits to backend.
  - **Assessment Schemes:** Captures CIE/SEE types, maximum marks, and percentage weightages.
  - **CO-PO-PSO Mappings:** Maps COs to POs 1–12 and PSOs 1–2 with correlation level dropdowns.
  - **Question Blueprints:** Generates question-wise CO mapping with Bloom's levels and total mark verification.
  - **Student Marks & Attendance:** Allows recording student test scores (with absent detection) and class attendance percentages.
  - **Grade Distribution:** Analyzes grade counts, renders a Recharts bar chart histogram, and calculates whether the &ge;60% NBA attainment threshold target is met.

---

## 5. Integrated Backend Endpoints

The following 22 backend endpoints are fully integrated into Phase 2:

| # | HTTP Method | Endpoint | Authorization | Feature / Purpose |
|---|---|---|---|---|
| 1 | `POST` | `/api/v1/documents/upload` | Any active user | Multipart upload with SHA-256 generation |
| 2 | `GET` | `/api/v1/documents/` | Any active user | List active documents with status/dept filters |
| 3 | `GET` | `/api/v1/documents/{id}` | Uploader / HOD / Admin | Get document metadata |
| 4 | `GET` | `/api/v1/documents/{id}/download` | Uploader / HOD / Admin | Stream binary file download |
| 5 | `POST` | `/api/v1/documents/{id}/replace` | Uploader / HOD / Admin | Upload new document version in lineage |
| 6 | `GET` | `/api/v1/documents/{id}/history` | Uploader / HOD / Admin | Retrieve full version history lineage |
| 7 | `DELETE` | `/api/v1/documents/{id}` | HOD / Admin | Soft-delete document |
| 8 | `POST` | `/api/v1/documents/requirements/{req_id}/evidence` | HOD / Admin | Link document to NBA requirement |
| 9 | `GET` | `/api/v1/documents/requirements/{req_id}/evidence` | Any active user | List evidence linked to requirement |
| 10 | `POST` | `/api/v1/analysis/retrieve` | Any active user | Semantic RAG chunk query for preview |
| 11 | `GET` | `/api/v1/subjects` | Any active user | Retrieve department subjects |
| 12 | `GET` | `/api/v1/curriculum/subjects/{id}/course-outcomes` | Any active user | List COs for subject |
| 13 | `POST` | `/api/v1/curriculum/subjects/{id}/course-outcomes` | Faculty / HOD / Admin | Create new Course Outcome |
| 14 | `GET` | `/api/v1/curriculum/program-outcomes` | Any active user | List department POs (1–12) |
| 15 | `GET` | `/api/v1/curriculum/program-specific-outcomes` | Any active user | List department PSOs (1–2) |
| 16 | `GET` | `/api/v1/curriculum/course-outcomes/{id}/po-mappings` | Any active user | List CO-PO mappings |
| 17 | `POST` | `/api/v1/curriculum/course-outcomes/{id}/po-mappings` | Faculty / HOD / Admin | Create CO-PO correlation mapping |
| 18 | `GET` | `/api/v1/curriculum/course-outcomes/{id}/pso-mappings` | Any active user | List CO-PSO mappings |
| 19 | `POST` | `/api/v1/curriculum/course-outcomes/{id}/pso-mappings` | Faculty / HOD / Admin | Create CO-PSO correlation mapping |
| 20 | `GET` | `/api/v1/curriculum/subjects/{id}/assessment-schemes` | Any active user | List assessment schemes |
| 21 | `POST` | `/api/v1/curriculum/subjects/{id}/assessment-schemes` | Faculty / HOD / Admin | Create assessment scheme |
| 22 | `POST` | `/api/v1/curriculum/subjects/{id}/marks` | Faculty / HOD / Admin | Record student test marks |

---

## 6. Identified Missing Backend Capabilities & Limitations

1. **Document Validation Status Endpoint is Missing:**
   - The backend `Document` model possesses a `validation_status` column (`PENDING_REVIEW`, `VALIDATED`, `REJECTED`).
   - However, **no endpoint exists** (such as `PATCH /api/v1/documents/{id}/validate`) to transition this status.
   - *Frontend Handling:* Documents display their actual backend status (`PENDING_REVIEW`), and a clear institutional notification explains to the HOD that verification status modification is pending backend implementation.
2. **Allowed File Formats Strictly Limited to PDF, PNG, and JPEG:**
   - The backend `storage_service.py` uses magic-byte detection and throws HTTP 415 `MimeTypeError` for `.xls`, `.xlsx`, `.doc`, `.docx`.
   - *Frontend Handling:* The uploader strictly restricts file selection to PDF, PNG, and JPEG (max 25 MB) and prevents users from uploading Excel or Word files that would crash or get rejected by the backend storage service.
3. **Question-Level Database Schema Absence:**
   - While the backend supports `AssessmentScheme` (e.g. CIE-I max 50 marks), it does not have a dedicated question-level DB table for individual questions (Q1.a, Q1.b).
   - *Frontend Handling:* The frontend provides an interactive Question Blueprint Builder backing REQ_3_2 and REQ_3_3, which can be reviewed and supplemented with uploaded question paper PDFs.
4. **Single AIML Subject Testing Scope:**
   - As per project specifications, testing data is scoped to one AIML subject and department without preloading dummy machine learning data.

---

## 7. Verification and Testing Results

All required verification commands were executed in `c:\dev\AI-NBA-Readiness-System\frontend\`:

1. **TypeScript Typecheck (`npx tsc --noEmit`):**
   - **Result:** `0 errors` (Passed cleanly).
2. **ESLint (`npm run lint`):**
   - **Result:** `0 errors, 0 warnings` (All unused imports, variables, and hook dependencies resolved).
3. **Production Build (`npm run build`):**
   - **Result:** Success (`Exit code 0`).
   - **Compiled Routes:**
     - `○ /` (Root redirect)
     - `○ /login`
     - `○ /register`
     - `○ /dashboard`
     - `○ /criteria/c3` (Criterion 3 Workspace + Phase 2 Evidence Vault)
     - `○ /criteria/c4`
     - `○ /criteria/c5`
     - `○ /criteria/c6`
     - `○ /approvals`
     - `○ /notifications`
     - `○ /profile`
     - `○ /settings`
     - `○ /_not-found`

---

## 8. Visual Verification Steps

To manually inspect Phase 2 in the browser:

1. Start frontend development server:
   ```bash
   cd c:\dev\AI-NBA-Readiness-System\frontend
   npm run dev
   ```
2. Navigate to `http://localhost:3000/criteria/c3`.
3. Click the **"Evidence Vault"** tab:
   - Verify the 6 Category Cards: *Course & CO Details*, *Assessment Scheme*, *Assessment-to-CO Mapping*, *CO-PO-PSO Mapping*, *Student Performance*, and *Grade Distribution*.
   - Check the dual status badges: Processing Status (e.g., "Not Uploaded", "Processed") and Evidence Status (e.g., "Needs Review").
4. Click **"Upload"** on any category card:
   - Drag and drop a test PDF or PNG file.
   - Observe the live progress bar and file size.
   - Click "Upload Evidence" to test upload.
5. Click **"Manual"** on any category card:
   - Test adding a Course Outcome (e.g., `CO1` - "Formulate machine learning models").
   - Test adding an Assessment Scheme (e.g., `CIE-I`, max 50 marks, 25% weightage).
   - Test CO-PO mapping (e.g., `CO1` to `PO1` at Level 3).
   - Test Grade Distribution: adjust counts and observe the Recharts histogram updates in real time.
6. Click **"Vault"** on any category card:
   - Inspect the filtered documents list.
   - Click the "Eye" icon to preview extracted text chunks.
   - Click the "History" icon to view the version lineage.
   - Click the "Link" icon to associate the document with an NBA requirement.

---

## 9. Recommended Next Phase

With the Phase 2 Evidence Management & Document Processing complete:
- **Phase 3:** Deterministic NBA Readiness Evaluation Engine & Virtual Inspection Twin.
- Implementation of the automated rule evaluation runner (`POST /api/v1/nba/requirements/{id}/evaluate`), marks aggregation dashboards, gap identification workflows, and Virtual Inspection PASS / FAIL / INCOMPLETE audit simulator.

