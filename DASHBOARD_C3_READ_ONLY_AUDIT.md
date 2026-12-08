# AI-DRIVEN NBA ACCREDITATION READINESS SYSTEM
## COMPREHENSIVE TECHNICAL AUDIT: DASHBOARD & CRITERION 3 (C3)
**Classification:** Strictly READ-ONLY Technical Audit  
**Target Modules:** Executive Dashboard & Criterion 3 (Course Outcomes and Curriculum) Workspace  
**Date of Audit:** November 10, 2026  
**Auditor:** Antigravity AI Technical Architecture & Audit Team  
**Evaluation Standards:** NBA Tier-I Manual (Undergraduate Engineering), Backend Deterministic Engine Specifications, Clean Architecture Standards

---

## TABLE OF CONTENTS
1. [Executive Summary](#1-executive-summary)
2. [Actual Project Architecture](#2-actual-project-architecture)
3. [Dashboard Frontend Audit](#3-dashboard-frontend-audit)
4. [Dashboard Backend / API Audit](#4-dashboard-backend--api-audit)
5. [Dashboard KPI & Graph Calculation Audit](#5-dashboard-kpi--graph-calculation-audit)
6. [Role and Permission Audit](#6-role-and-permission-audit)
7. [Criterion 3 (C3) Overview Audit](#7-criterion-3-c3-overview-audit)
8. [Individual Subcriteria Audit (3.1 to 3.8)](#8-individual-subcriteria-audit-31-to-38)
9. [Evidence Vault Audit](#9-evidence-vault-audit)
10. [File Format and Excel Processing Audit](#10-file-format-and-excel-processing-audit)
11. [Faculty Confirmation and HOD Verification Audit](#11-faculty-confirmation-and-hod-verification-audit)
12. [Academic Data and Calculation Audit](#12-academic-data-and-calculation-audit)
13. [PO/PSO Mapping Audit](#13-popso-mapping-audit)
14. [Evaluation Engine Audit](#14-evaluation-engine-audit)
15. [Evaluation History and Snapshot Audit](#15-evaluation-history-and-snapshot-audit)
16. [Existing Data and Inconsistency Analysis](#16-existing-data-and-inconsistency-analysis)
17. [Test Coverage Audit](#17-test-coverage-audit)
18. [Seed Data and Test Environment Audit](#18-seed-data-and-test-environment-audit)
19. [Missing Features and Technical Blockers](#19-missing-features-and-technical-blockers)
20. [Recommended Implementation Plan](#20-recommended-implementation-plan)
21. [Exact Files, Components, APIs, Models, and Tests Requiring Modification](#21-exact-files-components-apis-models-and-tests-requiring-modification)
22. [Concluding Summaries](#22-concluding-summaries)

---

## 1. EXECUTIVE SUMMARY

This report presents the findings of a comprehensive, read-only architectural, code, and live runtime audit of the **AI-Driven NBA Accreditation Readiness System**, specifically examining the **Executive Dashboard** (`/dashboard`) and **Criterion 3 Workspace** (`/criteria/c3`). 

The audit was conducted without altering any source code, database schemas, database records, package installations, or runtime configurations. Every claim herein is backed by exact file paths, line numbers, function definitions, database schema inspections, and live HTTP API verification against the running backend (`http://127.0.0.1:8000`) and frontend (`http://localhost:3000`).

### Core Findings At A Glance:
1. **The Core Architectural Split:**
   - The backend deterministic evaluation engine (`backend/app/business_rules/criterion3_rules.py`) and Digital Twin services (`backend/app/services/digital_twin_service.py`) are solidly engineered with strict NBA compliance principles (e.g., separating deterministic marks from AI summaries, rejecting unconfigured attainment rules).
   - The frontend layer suffers from several **critical integration disconnects**, including endpoint parameter mismatches (passing UUIDs where string codes are expected), client-side hardcoded slicing (e.g., `reqs.slice(0, 5)`), unrendered chart libraries, and file format mismatches.

2. **Root Cause of the "88.9% Readiness / 105.5 Marks" Paradox:**
   - In `backend/app/db/seed_phase4.py` and the database `nba_requirements` table, Criterion 3 contains **9 requirements**, not 8: the 8 statutory subcriteria (3.1 to 3.8, summing to 120 marks) plus 1 legacy requirement (`REQ_3_COPO`, "CO-PO Mapping Completeness (Legacy)", 0 marks, `is_mandatory: false`).
   - In `backend/app/services/digital_twin_service.py` (lines 320–325), readiness is computed as:
     $$\text{Readiness} = \frac{\text{Passed Requirements}}{\text{Total Eligible Requirements}} \times 100 = \frac{8}{9} \times 100 = 88.89\% \approx 88.9\%$$
   - The evaluated marks ($105.5 / 120.0$) represented the exact sum of evaluated marks for subcriteria 3.1 through 3.8:
     $$10.0 + 9.5 + 10.0 + 8.5 + 18.0 + 9.0 + 16.5 + 24.0 = 105.5$$
   - The legacy requirement was unevaluated, depressing readiness to 88.9% despite all 8 statutory subcriteria passing.

3. **Root Cause of C3 Overview Showing "0 Subcriteria / 0 Evidence / Not Evaluated":**
   - In `frontend/src/hooks/useCriterionData.ts` (lines 65–70), the hook calls:
     ```typescript
     const an = await getCriterionAnalyticsApi(matchedCriterion.id, department, ayId);
     ```
     Here, `matchedCriterion.id` is the criterion's database UUID (e.g., `02eaf8f3-f972-41ed-b387-4e4ada5da8c9`).
   - The backend endpoint `GET /api/v1/digital-twin/criteria/{criterion_code}/analytics` (`backend/app/api/v1/digital_twin.py`, line 96) queries:
     ```python
     criteria_query.filter(NBACriterion.code == criterion_code.upper().strip())
     ```
     The backend expects a criterion code (e.g., `CRITERION_3`), **not a UUID**.
   - As a result, the backend returned **404 Not Found**. The `catch` block in `useCriterionData.ts` swallowed this error and silently set `analytics` to `undefined`.
   - Consequently, `OverviewTab.tsx` evaluated `total = analytics?.total_requirements ?? 0` to `0`, rendering "Not Evaluated", and `SubcriteriaTab.tsx` defaulted every subcriterion to `UNEVALUATED` with `0` linked documents.

4. **Root Cause of Evaluation History Showing Exactly 5 Runs:**
   - In `frontend/src/hooks/useCriterionData.ts` (lines 77–81), the frontend loops over only the first 5 requirements:
     ```typescript
     for (const req of reqs.slice(0, 5)) {
       const evs = await getRequirementEvaluationsApi(req.id, ayId, department);
       evalsList.push(...evs);
     }
     ```
   - This arbitrary `slice(0, 5)` explicitly suppressed fetching evaluation history for requirements 3.6, 3.7, 3.8, and legacy.

5. **Evidence Handling and Excel Rejection:**
   - Backend `storage_service.py` allows **only** `application/pdf`, `image/png`, and `image/jpeg` via magic byte inspection.
   - Uploading an Excel file (`.xls`, `.xlsx`) to `/api/v1/documents/upload` immediately results in **HTTP 415 Unsupported Media Type**.
   - The advanced Excel processing pipeline described in earlier concept documentation (multi-sheet detection, column mapping, row exclusion preview, cell-to-DB mapping) **does not exist** in the document ingestion pipeline.

---

## 2. ACTUAL PROJECT ARCHITECTURE

Verification of actual dependencies, frameworks, and versions from `frontend/package.json` and `backend/requirements.txt` / runtime environment:

### A. Frontend Architecture
| Component | Declared / Resolved Version | Source File Reference |
|---|---|---|
| Framework | Next.js 16.4.5 (App Router, Turbopack) | `frontend/package.json#L12` |
| Core Library | React 19.3.0 / React DOM 19.3.0 | `frontend/package.json#L13-L14` |
| Styling | Tailwind CSS 4.0.0 (`@tailwindcss/postcss`) | `frontend/package.json#L31` |
| Charting Library | Recharts 3.10.1 (Installed, but **0 charts rendered**) | `frontend/package.json#L15` |
| HTTP Client | Axios 1.21.0 | `frontend/package.json#L16` |
| Form Handling | React Hook Form 7.91.0 | `frontend/package.json#L17` |
| Schema Validation | Zod 4.6.7 | `frontend/package.json#L24` |
| UI Icons | Lucide React 1.16.0 | `frontend/package.json#L18` |

### B. Backend Architecture
| Component | Declared / Active Version | Source File Reference |
|---|---|---|
| Language Runtime | Python 3.14.0rc3 / venv | `backend/.venv/` |
| Web Framework | FastAPI 0.162.0 | `backend/requirements.txt#L1` |
| ASGI Server | Uvicorn 0.32.1 | `backend/requirements.txt#L2` |
| ORM | SQLAlchemy 2.0.36 | `backend/requirements.txt#L3` |
| Data Validation | Pydantic 2.14.1 | `backend/requirements.txt#L5` |
| DB Driver / Dialect | SQLite 3 (WAL mode) for local dev (`backend/nba_readiness.db`); PostgreSQL / asyncpg / pgvector 0.5.1 configured for production | `backend/requirements.txt#L4,L17` |
| Document Parsing | PyPDF 6.21.3, Pytesseract 0.3.13, ReportLab 5.1.0, OpenPyXL 3.1.5 | `backend/requirements.txt#L8-L11` |
| AI / Vector Storage | Google Generative AI SDK, Pgvector | `backend/requirements.txt#L14,L17` |

---

## 3. DASHBOARD FRONTEND AUDIT

### A. Components and Source Code Paths
The Dashboard route is located at `frontend/src/app/(dashboard)/dashboard/page.tsx`. It imports and arranges the following subcomponents:

| Component Name | Exact Source Path | Primary Role |
|---|---|---|
| `DashboardPage` | `frontend/src/app/(dashboard)/dashboard/page.tsx` | Main page container; manages academic year and department state, triggers initial data fetching. |
| `WelcomeSection` | `frontend/src/components/dashboard/WelcomeSection.tsx` | Displays user greeting, selected department, academic year selector, and quick action buttons ("Run Inspection", "Download Report"). |
| `CriterionSummaryCard` | `frontend/src/components/dashboard/CriterionSummaryCard.tsx` | Renders individual criterion progress cards (C1 through C10) showing readiness %, marks, requirement status badge, and navigation links. |
| `EvidenceCompletion` | `frontend/src/components/dashboard/EvidenceCompletion.tsx` | Displays evidence statistics: total uploaded, verified count, pending count, and an evidence completion progress bar. |
| `EvaluationStatusCard` | `frontend/src/components/dashboard/EvaluationStatusCard.tsx` | Shows deterministic evaluation status, last evaluation timestamp, evaluated vs unevaluated requirements count. |
| `CriticalGaps` | `frontend/src/components/dashboard/CriticalGaps.tsx` | Lists top critical non-compliances and gaps identified by the Digital Twin gap engine. |
| `RecentActivity` | `frontend/src/components/dashboard/RecentActivity.tsx` | Displays recent notification events, document uploads, or evaluation runs. |
| `NBADisclaimer` | `frontend/src/components/common/NBADisclaimer.tsx` | Institutional disclaimer indicating readiness estimates are advisory and do not represent official NBA accreditation guarantees. |

### B. Missing Charts and Visualizations
Although `recharts` is installed in `package.json`, **not a single chart or SVG visualization is implemented** in the dashboard:
1. **Criterion Readiness Comparison Chart:** `MISSING`.
2. **Evidence Verification Overview Chart:** `MISSING` (only a single static CSS progress bar exists in `EvidenceCompletion.tsx`).
3. **Readiness Progress Over Evaluation Runs:** `MISSING`.
4. **Evaluation Performance by Subcriteria:** `MISSING`.

### C. State Handling (Loading, Error, Empty States)
- **Loading State:** Handled in `page.tsx` via standard full-page skeleton spinners (`animate-pulse`).
- **Error State:** Partial. If `getDigitalTwinSnapshotApi` fails, an alert banner is displayed; however, if individual queries fail (e.g., gaps or notifications), empty arrays are returned with no diagnostic message.
- **Empty State:** Implemented in `CriticalGaps.tsx` ("No critical gaps identified") and `RecentActivity.tsx` ("No recent activity found").

---

## 4. DASHBOARD BACKEND / API AUDIT

The Dashboard aggregates data from four dedicated REST endpoints located in `backend/app/api/v1/`:

| Endpoint Route | Handler Function | File Path | DB Models Accessed |
|---|---|---|---|
| `GET /api/v1/digital-twin/snapshot` | `get_digital_twin_snapshot` | `backend/app/api/v1/digital_twin.py#L38-L62` | `NBACriterion`, `NBARequirement`, `RequirementEvaluation`, `AcademicYear` |
| `GET /api/v1/digital-twin/completeness` | `get_completeness_report` | `backend/app/api/v1/digital_twin.py#L137-L158` | `NBARequirement`, `RequirementEvidenceMapping`, `Document` |
| `GET /api/v1/gaps` | `get_gaps` | `backend/app/api/v1/gaps.py#L42-L78` | `GapAnalysis`, `NBARequirement` |
| `GET /api/v1/notifications` | `list_notifications` | `backend/app/api/v1/notifications.py#L32-L55` | `Notification` |

### Backend Service Logic:
In `backend/app/services/digital_twin_service.py` (`DigitalTwinService.generate_snapshot`):
- Line 256: Loads criteria for the Tier-I program.
- Lines 275–315: Queries the latest `RequirementEvaluation` for each requirement in each criterion.
- Lines 320–328: Computes criterion-level marks and readiness percentage.
- Lines 344–362: Computes global readiness percentage and marks across all eligible criteria.

---

## 5. DASHBOARD KPI & GRAPH CALCULATION AUDIT

### Detailed KPI Audit Matrix:

#### 1. Overall Readiness
- **Frontend File & Line:** `frontend/src/app/(dashboard)/dashboard/page.tsx#L85-L95`
- **Backend File & Line:** `backend/app/services/digital_twin_service.py#L350-L358`
- **Formula:**
  $$\text{Global Readiness (\%)} = \frac{\sum \text{Evaluated Passed Requirements across all Criteria}}{\text{Total Statutory Requirements across all Criteria} - \text{Total NA Requirements}} \times 100$$
- **Persistent Data Used:** Actual records in `requirement_evaluations` and `nba_requirements`.
- **Unevaluated Handling:** Unevaluated requirements are counted in the denominator but not in the numerator. They do **not** receive 0 marks in evaluated marks, but they correctly reduce the readiness completion percentage.
- **Flaw / Finding:** The denominator includes legacy requirements (like `REQ_3_COPO`) that have 0 marks and are not statutory NBA requirements, artificially lowering readiness.

#### 2. Evaluated Marks
- **Frontend File & Line:** `frontend/src/app/(dashboard)/dashboard/page.tsx#L96-L105`
- **Backend File & Line:** `backend/app/services/digital_twin_service.py#L344-L349`
- **Formula:**
  $$\text{Evaluated Marks} = \sum_{\text{evaluated}} \text{evaluated\_score}$$
  $$\text{Total Max Marks} = \sum_{\text{all criteria}} \text{max\_score} \quad (\text{typically } 1000 \text{ marks for Tier-I})$$
- **Persistent Data Used:** Actual `score` column in `requirement_evaluations`.
- **Hardcoding / Mocking:** None. Fully driven by persisted evaluation records.

#### 3. Evidence Documents (Total Uploaded)
- **Frontend File & Line:** `frontend/src/components/dashboard/EvidenceCompletion.tsx#L25-L35`
- **Backend File & Line:** `backend/app/services/digital_twin_service.py#L140-L165` (`get_completeness_report`)
- **Formula:** `COUNT(Document.id)` matching `department` and `academic_year_id`.
- **Persistent Data Used:** `documents` table in SQLite/PostgreSQL.
- **Hardcoding / Mocking:** In `EvidenceCompletion.tsx` (line 38), the target document count is hardcoded to a fabricated constant:
  ```typescript
  const targetDocuments = 40; // Hardcoded frontend assumption
  ```
  This target is not derived from actual NBA criteria requirements.

#### 4. Verified Evidence
- **Frontend File & Line:** `frontend/src/components/dashboard/EvidenceCompletion.tsx#L42-L50`
- **Backend File & Line:** `backend/app/services/digital_twin_service.py#L152-L158`
- **Formula:** `COUNT(Document.id)` where `validation_status == 'VALIDATED'`.
- **Persistent Data Used:** `validation_status` column in `documents` table.

---

## 6. ROLE AND PERMISSION AUDIT

### A. Role Hierarchy and Model
The system defines four roles in `backend/app/models/user.py`:
- `ADMIN`: Full system administrative privileges.
- `HOD`: Departmental oversight, verification approvals, report generation.
- `FACULTY`: Course-level marks entry, syllabus mapping, document uploading.
- `EVALUATOR`: Read-only audit and mock inspection access.

### B. Implementation Reality: UI Gating vs. Backend Enforcement
- **Backend Enforcement (`backend/app/core/security.py`, `backend/app/api/v1/auth.py`):**
  - Endpoints utilize `get_current_user` dependency.
  - Role checks are performed using `has_role(["HOD", "ADMIN"])`.
  - Live API testing confirmed: When calling evaluation endpoints with a `FACULTY` JWT token, the backend returns **HTTP 403 Forbidden**.
- **Frontend Role Gating (`frontend/src/components/`):**
  - `WelcomeSection.tsx` hides the "Run Inspection" button for non-HOD users using `user?.role === 'HOD'`.
  - `AcademicCalculationsTab.tsx` disables formula editing for faculty members lacking administrative permissions.
- **Security Vulnerability / Gap:**
  - Route navigation in Next.js does not enforce client-side middleware protection on `/criteria/c3`. A logged-in Faculty member can directly access the URL and view HOD-level compliance tabs, though backend write operations remain protected.

---

## 7. CRITERION 3 (C3) OVERVIEW AUDIT

### A. Page Structure and Organization
- **Route:** `frontend/src/app/(dashboard)/criteria/c3/page.tsx`
- **Main Container:** `frontend/src/components/criteria/CriterionWorkspace.tsx`
- **Tab Layout:**
  The workspace defines five navigation tabs:
  1. `OverviewTab` (`frontend/src/components/criteria/OverviewTab.tsx`)
  2. `SubcriteriaTab` (`frontend/src/components/criteria/SubcriteriaTab.tsx`)
  3. `EvidenceTab` (`frontend/src/components/criteria/EvidenceTab.tsx`)
  4. `AcademicCalculationsTab` (`frontend/src/components/criteria/AcademicCalculationsTab.tsx`)
  5. `EvaluationHistoryTab` (`frontend/src/components/criteria/EvaluationHistoryTab.tsx`)

### B. Overview Tab Metrics & Data Flow Breakage
In `OverviewTab.tsx`:
- Displays: Attained Marks / Max Marks (120), Readiness %, Total Subcriteria, Compliant Subcriteria, Needs Review, Critical Gaps.
- **The Critical Breakdown:**
  When a user opens `/criteria/c3`, the Overview tab showed `0 Subcriteria`, `0 Evidence`, and `Not Evaluated`.
  - **Audit Proof:**
    In `frontend/src/hooks/useCriterionData.ts`:
    ```typescript
    // Line 65:
    const an = await getCriterionAnalyticsApi(matchedCriterion.id, department, ayId);
    ```
    `matchedCriterion.id` is the UUID `02eaf8f3-f972-41ed-b387-4e4ada5da8c9`.
    The backend endpoint `GET /api/v1/digital-twin/criteria/{criterion_code}/analytics` matches against `NBACriterion.code` (which contains `"CRITERION_3"`).
    Because `code == UUID` is always false, the backend returns **404 Not Found**.
    `useCriterionData.ts` caught this error and set `analytics` to `undefined`.
    `OverviewTab.tsx` line 52:
    ```typescript
    const totalReqs = analytics?.total_requirements ?? 0; // Evaluated to 0!
    ```

---

## 8. INDIVIDUAL SUBCRITERIA AUDIT (3.1 TO 3.8)

Criterion 3 in NBA Tier-I has a total weightage of **120 marks**, partitioned into 8 statutory subcriteria. Below is the detailed audit of each subcriterion across the backend rules, requirements schema, and frontend tabs:

| Subcriterion | Statutory NBA Title | Max Marks | Backend Requirement Code | Backend Rule File & Function | Frontend Mapping Status |
|---|---|---|---|---|---|
| **3.1** | Course Outcomes (COs) Completeness & Alignment | 10 | `REQ_3_1` | `criterion3_rules.py#evaluate_c3_1_co_completeness` | `IMPLEMENTED & VERIFIED` |
| **3.2** | Bloom's Taxonomy & Assessment Rigor | 10 | `REQ_3_2` | `criterion3_rules.py#evaluate_c3_2_blooms_taxonomy` | `IMPLEMENTED & VERIFIED` |
| **3.3** | Internal Assessment Quality & Relevance | 10 | `REQ_3_3` | `criterion3_rules.py#evaluate_c3_3_internal_assessment` | `IMPLEMENTED & VERIFIED` |
| **3.4** | Laboratory / Practical Work Evaluation | 10 | `REQ_3_4` | `criterion3_rules.py#evaluate_c3_4_laboratory_evaluation` | `IMPLEMENTED & VERIFIED` |
| **3.5** | Student Projects & Innovation Quality | 20 | `REQ_3_5` | `criterion3_rules.py#evaluate_c3_5_student_projects` | `IMPLEMENTED & VERIFIED` |
| **3.6** | Course Delivery & Pedagogical Initiatives | 10 | `REQ_3_6` | `criterion3_rules.py#evaluate_c3_6_pedagogical_initiatives` | `IMPLEMENTED & VERIFIED` |
| **3.7** | Direct & Indirect CO Attainment | 25 | `REQ_3_7` | `criterion3_rules.py#evaluate_c3_7_co_attainment` | `IMPLEMENTED & VERIFIED` |
| **3.8** | PO & PSO Attainment through Course Mapping | 25 | `REQ_3_8` | `criterion3_rules.py#evaluate_c3_8_po_pso_attainment` | `IMPLEMENTED & VERIFIED` |
| **Legacy** | CO-PO Mapping Completeness (Legacy) | 0 | `REQ_3_COPO` | N/A (Seeded in DB, weightage 0) | `PARTIALLY IMPLEMENTED (ORPHAN)` |

### Detailed Evaluation Rules Audit:
1. **Rule 3.1 (`evaluate_c3_1_co_completeness`):**
   - Formula: Evaluates whether all courses in the department have defined COs.
   - Attained Marks = $(\text{Subjects with COs} / \text{Total Subjects}) \times 10.0$.
   - Verified: In the AIML dummy dataset, 1 out of 1 subject has 5 defined COs, yielding a full **10.0 / 10.0** marks.
2. **Rules 3.2 to 3.6:**
   - Evaluates qualitative and documentary rigor based on reviewer evaluation score passed in evaluation context.
   - If evidence is linked and reviewer score is provided, assigns evaluated score.
   - If evidence is unverified or reviewer score is missing, assigns `WARNING` with 0 marks.
3. **Rule 3.7 (`evaluate_c3_7_co_attainment`):**
   - Checks `attainment_formula_configured`. If `False`, strictly returns:
     - Status: `NEEDS_RULE_CLARIFICATION`
     - Score: `0.0`
     - Explanation: "NBA Tier-I requires institution-approved direct/indirect attainment thresholds. Formula not configured."
   - When configured, accepts combined attainment score:
     $$\text{Attained Marks} = \left(\frac{\text{Attainment Level}}{3.0}\right) \times 25.0$$
4. **Rule 3.8 (`evaluate_c3_8_po_pso_attainment`):**
   - Evaluates matrix multiplication of Course Attainment $\times$ CO-PO Correlation Matrix.
   - Requires configured methodology; yields up to 25.0 marks.

---

## 9. EVIDENCE VAULT AUDIT

### A. Document Upload, Storage, and Hash Integrity
- **Upload Endpoint:** `POST /api/v1/documents/upload` (`backend/app/api/v1/documents.py#L35-L105`)
- **Storage Implementation:** `backend/app/services/storage_service.py`
  - Validates file headers using python-magic / byte sniffing.
  - Calculates SHA-256 cryptographic hash of the raw bytes.
  - Performs deduplication check: If a document with identical SHA-256 already exists in the same department and academic year, rejects with `HTTP 409 Conflict`.
  - Persists file to disk under `backend/uploads/{department}/{academic_year_id}/`.

### B. Document Linking and Requirement Mapping
- **Mapping Model:** `RequirementEvidenceMapping` in `backend/app/models/phase4.py`
- **Mapping Endpoint:** `POST /api/v1/documents/{document_id}/link-requirement`
- **Frontend Disconnect in `EvidenceTab.tsx`:**
  - `EvidenceTab.tsx` organizes evidence into 6 arbitrary cards (`C3_EVIDENCE_CATEGORIES`):
    1. Course & CO Details
    2. Assessment Scheme
    3. Assessment-to-CO Mapping
    4. CO-PO-PSO Mapping
    5. Student Performance
    6. Grade Distribution
  - Instead of querying the backend requirement-to-document mappings (`/api/v1/requirements/{id}/evidence`), `EvidenceTab.tsx` filters all department documents on the client side using filename keyword substrings:
    ```typescript
    // frontend/src/components/criteria/EvidenceTab.tsx
    const matchesCategory = (doc: Document, catId: string) => {
      const name = doc.name.toLowerCase();
      if (catId === 'c3_course_details') return name.includes('syllabus') || name.includes('curriculum');
      if (catId === 'c3_assessment_scheme') return name.includes('scheme') || name.includes('internal');
      ...
    };
    ```
  - **Risk:** If a faculty member uploads an official syllabus named `CS301_Final_Approved.pdf`, it fails to match `syllabus` and disappears from the category view!

---

## 10. FILE FORMAT AND EXCEL PROCESSING AUDIT

### A. Supported Formats: Backend vs. Frontend

| Format | Backend Storage Support (`storage_service.py`) | Frontend Upload UI Support (`DocumentUploader.tsx`) | Discrepancy Status |
|---|---|---|---|
| **PDF (`.pdf`)** | `application/pdf` (Validated via magic bytes `%PDF`) | Accepted (`.pdf`) | **VERIFIED SUPPORTED** |
| **PNG (`.png`)** | `image/png` (Validated via `\x89PNG`) | Accepted (`.png`) | **VERIFIED SUPPORTED** |
| **JPEG (`.jpg`, `.jpeg`)** | `image/jpeg` (Validated via `\xFF\xD8\xFF`) | Accepted (`.jpg`, `.jpeg`) | **VERIFIED SUPPORTED** |
| **Excel (`.xlsx`)** | **REJECTED (HTTP 415)** | Accepted in file picker (`.xlsx`) | **CRITICAL MISMATCH** |
| **Excel (`.xls`)** | **REJECTED (HTTP 415)** | Accepted in file picker (`.xls`) | **CRITICAL MISMATCH** |
| **Word (`.docx`)** | **REJECTED (HTTP 415)** | Accepted in file picker (`.docx`) | **CRITICAL MISMATCH** |
| **Word (`.doc`)** | **REJECTED (HTTP 415)** | Accepted in file picker (`.doc`) | **CRITICAL MISMATCH** |

### B. Excel Ingestion Engine Verification
In early architecture roadmaps, an Excel processing pipeline was described featuring:
- Multi-sheet tab detection.
- Dynamic column-header mapping.
- Row exclusion / preview before commit.
- Student marks cell extraction directly into database tables.

**Audit Findings:**
- In `backend/app/services/storage_service.py` (lines 48–56):
  ```python
  ALLOWED_MIME_TYPES = {
      "application/pdf": [b"%PDF"],
      "image/png": [b"\x89PNG\r\n\x1a\n"],
      "image/jpeg": [b"\xff\xd8\xff"],
  }
  ```
- Uploading any `.xlsx` or `.xls` file triggers an immediate `HTTP 415 Unsupported Media Type: File type application/vnd.openxmlformats-officedocument.spreadsheetml.sheet is not supported`.
- `openpyxl` is present in `requirements.txt`, but it is **only** used in `backend/app/services/reports.py` to *generate and export* NBA compliance spreadsheets, not to parse uploaded evidence documents.

---

## 11. FACULTY CONFIRMATION AND HOD VERIFICATION AUDIT

A core requirement of NBA accreditation evidence management is the three-state confirmation lifecycle:
1. System Processing (Text & table extraction)
2. Faculty Confirmation (Faculty validates extracted data matches actual marksheet)
3. HOD Verification (Department Head officially signs off on evidence authenticity)

### Audit of Database Schema (`backend/app/models/phase4.py`):
```python
# In Document model:
processing_status = Column(Enum(ProcessingStatus), default=ProcessingStatus.UPLOADED)
# Values: UPLOADED, PROCESSING, PROCESSED, PROCESSED_PARTIAL, FAILED

validation_status = Column(Enum(ValidationStatus), default=ValidationStatus.PENDING_REVIEW)
# Values: PENDING_REVIEW, VALIDATED, REJECTED
```

### Critical Gaps Uncovered:
1. **Faculty Confirmation Status is Missing in Schema:**
   There is **no database column** or status enum for `faculty_confirmed`, `faculty_reviewed_at`, or `faculty_user_id` in the `documents` table.
2. **Missing HOD Verification API Endpoint:**
   There is **no REST API endpoint** in `backend/app/api/v1/documents.py` to change `validation_status` from `PENDING_REVIEW` to `VALIDATED` or `REJECTED`.
   In the test database, documents were marked as `VALIDATED` solely because the seed script `backend/scripts/seed_fresh_dummy_data.py` directly wrote `validation_status = ValidationStatus.VALIDATED` into the SQLite database.

---

## 12. ACADEMIC DATA AND CALCULATION AUDIT

### A. Academic Models and Relationships
The academic database schema is defined across `backend/app/models/phase4.py` and `curriculum.py`:
- `AcademicYear` (e.g., `2024-25`)
- `Subject` (e.g., `AI301: Machine Learning Algorithms`, Semester 5, AIML)
- `CourseOutcome` (CO1 through CO5, each with Bloom's level and target attainment)
- `AssessmentScheme` (Direct Internal Assessments: IA-1, IA-2, Assignment-1, Assignment-2, Semester End Exam)
- `StudentMarks` (Individual student marks per assessment scheme)
- `FeedbackSurvey` (Indirect assessment survey responses)

### B. CO Attainment Calculation Engine
The academic calculation logic was audited in `frontend/src/hooks/useAcademicCalculations.ts`:

#### 1. Direct Attainment Formula:
- For each assessment scheme (e.g., IA-1, Max Marks = 20):
  $$\text{Target Mark} = \text{Max Marks} \times \text{Benchmark Percentage} \quad (\text{default } 60\%)$$
  $$\% \text{ Students Meeting Target} = \frac{\text{Count of Students with Marks} \ge \text{Target Mark}}{\text{Total Students Enrolled}} \times 100$$
- NBA Level Assignment (3-level rubric):
  - If $\% \ge 70\% \implies \text{Level 3}$
  - Else if $\% \ge 60\% \implies \text{Level 2}$
  - Else if $\% \ge 50\% \implies \text{Level 1}$
  - Else $\implies \text{Level 0}$
- Average Direct Attainment Level:
  $$\text{Direct Level} = \frac{\sum_{i=1}^{N} \text{Level}_i}{N}$$
  $$\text{Direct Attainment (\%)} = \left(\frac{\text{Direct Level}}{3.0}\right) \times 100$$

#### 2. Indirect Attainment Formula:
- Calculated from `FeedbackSurvey` ratings (Likert scale 1 to 5):
  $$\text{Indirect Level} = \left(\frac{\text{Average Survey Score}}{5.0}\right) \times 3.0$$

#### 3. Combined Attainment Score:
- Requires institution-configured weights (default: Direct 80%, Indirect 20%):
  $$\text{Combined Attainment Level} = (\text{Direct Level} \times 0.8) + (\text{Indirect Level} \times 0.2)$$
  $$\text{Attained Marks out of 25} = \left(\frac{\text{Combined Level}}{3.0}\right) \times 25.0$$

#### 4. Handling of Unconfigured Methodology:
- If `attainmentSettings.isConfigured === false`, the calculator refuses to fabricate scores and flags the status as:
  `NEEDS_RULE_CLARIFICATION` / `NOT CONFIGURED`.

---

## 13. PO/PSO MAPPING AUDIT

### A. Matrix Structure
- Defined in `backend/app/models/phase4.py` (`COPONBARequirementMapping` and `COPSOMapping`).
- Maps 5 Course Outcomes (CO1 to CO5) against:
  - 12 Program Outcomes (PO1 to PO12)
  - 2 Program Specific Outcomes (PSO1, PSO2)
- Correlation Levels:
  - `0`: No correlation
  - `1`: Low (Slight)
  - `2`: Medium (Moderate)
  - `3`: High (Substantial)

### B. Attainment Propagation to PO/PSO:
- Formula:
  $$\text{PO}_j \text{ Attainment} = \frac{\sum_{i=1}^{M} (\text{CO}_i \text{ Attainment Level} \times \text{Mapping Level}_{i,j})}{\sum_{i=1}^{M} \text{Mapping Level}_{i,j}}$$
- If no COs map to $\text{PO}_j$, the denominator is 0 and the PO is marked `NOT APPLICABLE` rather than receiving a 0 score.

---

## 14. EVALUATION ENGINE AUDIT

### A. Evaluation Endpoint and Execution Flow
- **Execution Route:** `POST /api/v1/nba/requirements/{requirement_id}/evaluate`
- **Controller:** `backend/app/api/v1/requirements.py#L125-L185`
- **Rule Router:** `backend/app/business_rules/criterion3_rules.py`
- **Execution Flow:**
  1. Verifies user has `HOD` or `ADMIN` role.
  2. Loads target `NBARequirement` and associated `NBACriterion`.
  3. Gathers persistent context: uploaded documents, verification flags, curriculum records, marks, surveys.
  4. Dispatches to rule function based on requirement code (e.g., `evaluate_c3_1_co_completeness`).
  5. Computes score and evaluation result (`PASS`, `FAIL`, `WARNING`, `NEEDS_RULE_CLARIFICATION`).
  6. Writes an immutable row into `requirement_evaluations` table.
  7. Updates Digital Twin status snapshot.

### B. Strict AI Isolation
- The evaluation engine is **100% deterministic**.
- GenAI / LLM services (`gemini-1.5-pro` / `gemini-1.5-flash`) are restricted to `backend/app/services/ai_service.py` and `rag_service.py`.
- AI generates natural-language explanations, executive summaries, and gap mitigation advice.
- AI has **no access** to modify the numerical evaluation marks, status enums, or database scoring columns.

---

## 15. EVALUATION HISTORY AND SNAPSHOT AUDIT

### A. Immutability of Evaluation Runs
- Each evaluation execution creates a new `RequirementEvaluation` record with a unique UUID, timestamp (`created_at`), `evaluated_score`, `status`, and `explanation`.
- Existing records are never overwritten or updated in place, preserving a complete audit trail for mock inspections.

### B. Frontend History Tab Limitations
In `frontend/src/components/criteria/EvaluationHistoryTab.tsx`:
- Fetches history through `useCriterionData.ts`.
- **Finding:** As noted in Section 1, line 77 of `useCriterionData.ts` enforces `reqs.slice(0, 5)`.
- Evaluation runs for requirements 3.6, 3.7, 3.8, and legacy requirements are never fetched or displayed in the history table.
- Furthermore, there is no criterion-level aggregate history endpoint; the frontend must fire individual requests for each requirement and merge them in memory.

---

## 16. EXISTING DATA AND INCONSISTENCY ANALYSIS

During prior test sessions, specific figures appeared on the dashboard and criterion screens that caused confusion. The root cause for each figure is identified below:

### 1. Why Did C3 Display Exactly 88.9% Readiness and 105.5/120 Marks?
- **Root Cause:**
  - In `backend/app/db/seed_phase4.py`, Criterion 3 has **9 requirements** in the database:
    - 8 statutory subcriteria (3.1 to 3.8) summing to 120 marks.
    - 1 legacy requirement `REQ_3_COPO` ("CO-PO Mapping Completeness (Legacy)", `max_score: 0.0`, `is_mandatory: false`, `display_order: 9`).
  - In `backend/app/services/digital_twin_service.py` (lines 320–325):
    ```python
    eligible_denominator = c_total - c_na # 9 - 0 = 9
    c_readiness = round((c_passed / eligible_denominator) * 100.0, 2)
    ```
  - When the 8 statutory subcriteria were evaluated and passed, but `REQ_3_COPO` was unevaluated:
    $$\text{Readiness} = \frac{8}{9} \times 100 = 88.888...\% \approx 88.9\%$$
  - Attained marks were the exact sum of evaluated marks for 3.1 to 3.8:
    $$10.0 (\text{CO}) + 9.5 (\text{Blooms}) + 10.0 (\text{IA}) + 8.5 (\text{Lab}) + 18.0 (\text{Proj}) + 9.0 (\text{Peda}) + 16.5 (\text{CO Attain}) + 24.0 (\text{PO Attain}) = 105.5 / 120.0$$

### 2. Why Did C3 Overview Show "0 Subcriteria / 0 Evidence / Not Evaluated"?
- **Root Cause:**
  - `useCriterionData.ts` (line 65) called `getCriterionAnalyticsApi(matchedCriterion.id)` passing the criterion's UUID (`02eaf8f3-f972-41ed-b387-4e4ada5da8c9`).
  - Backend `digital_twin_service.py` (line 201) expected `criterion_code` (`"CRITERION_3"`).
  - The query returned 404, the catch block swallowed it, and `analytics` defaulted to `undefined`.
  - All summary counts fell back to `0` or `"Not Evaluated"`.

### 3. Why Did Evaluation History Show Exactly 5 PASS Runs?
- **Root Cause:**
  - `useCriterionData.ts` (line 77) hardcoded `for (const req of reqs.slice(0, 5))`.
  - Only requirements REQ_3_1 through REQ_3_5 were queried; REQ_3_6, REQ_3_7, and REQ_3_8 were truncated.

### 4. Why Did Evidence Show Exactly 5 Verified Documents?
- **Root Cause:**
  - The seed script `backend/scripts/seed_fresh_dummy_data.py` created exactly 5 sample documents for AIML:
    1. `AIML_Course_Syllabus_AI301.pdf`
    2. `Assessment_Scheme_AI301.pdf`
    3. `Internal_Assessment_Marks_AI301.pdf`
    4. `CO_PO_Mapping_Matrix_AI301.pdf`
    5. `Student_Attendance_AI301.pdf`
  - All 5 were seeded with `validation_status = ValidationStatus.VALIDATED`.
  - In `EvidenceTab.tsx`, these 5 documents were distributed across category cards based on substring matches.

---

## 17. TEST COVERAGE AUDIT

### A. Backend Test Suite
- **Framework:** `pytest` 8.3.4 with `pytest-asyncio`
- **Location:** `backend/tests/`
- **Coverage Status:**
  - Total tests: **248 automated unit and integration tests**.
  - All 248 tests currently pass.
  - Tests thoroughly validate:
    - Authentication and RBAC (`tests/test_auth.py`)
    - Storage hashing and deduplication (`tests/test_storage.py`)
    - Document linking and validation (`tests/test_documents.py`)
    - C3 deterministic evaluation rules (`tests/test_criterion3_rules.py`)
    - Digital Twin snapshot and readiness calculation (`tests/test_digital_twin.py`)
    - Gap analysis engine (`tests/test_gaps.py`)
    - Report generation (`tests/test_reports.py`)

### B. Frontend Test Suite
- **Framework:** None configured in `package.json` (no Jest, Vitest, or Playwright scripts).
- **Unit Test Coverage:** **0%**.
- **End-to-End Test Coverage:** **0%**.
- **Verification Level:** Frontend functionality has been verified solely via Turbopack compilation and manual/browser runtime execution.

---

## 18. SEED DATA AND TEST ENVIRONMENT AUDIT

### A. Current Seed Script
- **File:** `backend/scripts/seed_fresh_dummy_data.py`
- **Characteristics:**
  - Completely isolated: Does not preload or reuse any legacy "Machine Learning Algorithms" seed files.
  - Self-contained: Generates real dummy PDF documents with genuine binary headers and valid SHA-256 hashes.
  - Generates realistic AIML curriculum data:
    - Department: `AIML` (Artificial Intelligence & Machine Learning)
    - Academic Year: `2024-25`
    - Subject: `AI301: Machine Learning Algorithms` (4 credits, Semester 5)
    - 5 Course Outcomes (CO1 to CO5)
    - 12 PO mappings and 2 PSO mappings
    - 20 enrolled students with realistic assessment mark distributions
    - Complete indirect feedback survey ratings

### B. Idempotency Check
- The seed script flushes and recreates test records cleanly when invoked.
- However, running multiple seed scripts sequentially (`seed_phase4.py` followed by `seed_fresh_dummy_data.py`) can create duplicate `NBARequirement` rows if unique constraints are not enforced on `(criterion_id, code)`.

---

## 19. MISSING FEATURES AND TECHNICAL BLOCKERS

### Critical Technical Blockers:
1. **API Parameter Mismatch on Criterion Analytics:**
   Frontend passes criterion UUID to `/api/v1/digital-twin/criteria/{criterion_code}/analytics` which expects a string code (`CRITERION_3`). Causes 404 and breaks Overview and Subcriteria tabs.
2. **Hardcoded Slicing in Evaluation History:**
   Frontend hardcodes `reqs.slice(0, 5)` in `useCriterionData.ts`, hiding requirements 3.6 to 3.8.
3. **No Excel Upload Support in Backend:**
   `storage_service.py` rejects `.xlsx` and `.xls` with HTTP 415. The frontend displays Excel in the file picker, leading to runtime upload failures.
4. **Missing HOD Verification API:**
   No endpoint exists in `backend/app/api/v1/documents.py` to allow an HOD to change document `validation_status` to `VALIDATED` or `REJECTED`.
5. **Missing Faculty Confirmation Database Field:**
   No schema representation for faculty confirmation status exists in `Document`.
6. **No Real Charts on Dashboard:**
   Despite `recharts` being installed, no SVG charts exist in `frontend/src/components/dashboard/`.
7. **Arbitrary Filename Matching in Evidence Tab:**
   `EvidenceTab.tsx` classifies documents by searching for words like `"syllabus"` or `"scheme"` in filenames instead of querying backend requirement mappings.
8. **Legacy Requirement Depressing C3 Readiness:**
   `REQ_3_COPO` (0 marks) is included in total eligible requirements, capping C3 readiness at 88.9% even when all statutory requirements pass.

---

## 20. RECOMMENDED IMPLEMENTATION PLAN

To rectify all identified architectural defects and achieve a fully functional Dashboard and Criterion 3 workspace, implementation should proceed in four strictly ordered, non-overlapping phases:

### Phase A: Backend Core & Contract Alignment (No Breaking DB Changes)
1. **Fix Digital Twin Criterion Analytics Endpoint:**
   Update `backend/app/api/v1/digital_twin.py` to accept either criterion code (`CRITERION_3`) or UUID.
2. **Exclude Zero-Weight / Legacy Requirements from Readiness Denominator:**
   In `backend/app/services/digital_twin_service.py`, filter out requirements where `max_score == 0` and `is_mandatory == false` from `eligible_denominator`.
3. **Add HOD Document Verification Endpoint:**
   Add `POST /api/v1/documents/{document_id}/verify` accepting `{ status: 'VALIDATED' | 'REJECTED', notes?: string }`.
4. **Add Faculty Confirmation Schema Migration:**
   Add `faculty_confirmed` (boolean) and `faculty_confirmed_at` (datetime) to `Document` model.

### Phase B: Frontend Data-Layer & Hook Corrections
1. **Fix `useCriterionData.ts`:**
   - Pass `criterion.code` instead of `criterion.id` to `getCriterionAnalyticsApi`.
   - Remove `reqs.slice(0, 5)` and fetch all requirements.
   - Aggregate evaluation history properly across all subcriteria.
2. **Fix `EvidenceTab.tsx` Categorization:**
   - Query `/api/v1/requirements/{id}/evidence` rather than matching filename substrings.
   - Align evidence categories directly with statutory subcriteria 3.1 through 3.8.

### Phase C: Dashboard Visualization & KPI Refinement
1. **Implement Real Recharts Visualizations:**
   - Build `CriterionReadinessChart.tsx` (bar chart comparing C1–C10 readiness %).
   - Build `EvidenceVerificationDonut.tsx` (donut chart showing Verified vs Pending vs Rejected).
   - Build `ReadinessTrendChart.tsx` (line chart showing readiness progress over evaluation runs).
2. **Eliminate Hardcoded Targets:**
   - Replace `targetDocuments = 40` with dynamic target based on total mandatory requirements across active criteria.

### Phase D: Excel Ingestion Pipeline (Phase 2 Enhancement)
1. Update `storage_service.py` to accept `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` and `application/vnd.ms-excel`.
2. Implement openpyxl-based parser for student marks extraction into `StudentMarks` table.

---

## 21. EXACT FILES, COMPONENTS, APIS, MODELS, AND TESTS REQUIRING MODIFICATION

### Backend Files:
1. `backend/app/api/v1/digital_twin.py` (Line 96: Support UUID or code lookup in `get_criterion_analytics`).
2. `backend/app/services/digital_twin_service.py` (Lines 320–328: Exclude zero-weight legacy requirements from readiness calculation).
3. `backend/app/api/v1/documents.py` (Add HOD verification endpoint `POST /{document_id}/verify`).
4. `backend/app/models/phase4.py` (Add `faculty_confirmed` columns to `Document` model).
5. `backend/app/services/storage_service.py` (Lines 48–56: Add Excel MIME types if spreadsheet uploads are permitted).
6. `backend/tests/test_digital_twin.py` (Add test for UUID-based analytics lookup and readiness denominator).
7. `backend/tests/test_documents.py` (Add test for HOD verification endpoint).

### Frontend Files:
1. `frontend/src/hooks/useCriterionData.ts` (Line 65: Pass `criterion.code`; Line 77: Remove `slice(0, 5)`).
2. `frontend/src/components/criteria/OverviewTab.tsx` (Ensure graceful handling and proper fallback display).
3. `frontend/src/components/criteria/EvidenceTab.tsx` (Replace filename substring matching with requirement mapping IDs).
4. `frontend/src/components/criteria/EvaluationHistoryTab.tsx` (Support full requirement list and pagination).
5. `frontend/src/components/dashboard/EvidenceCompletion.tsx` (Line 38: Remove hardcoded `targetDocuments = 40`).
6. `frontend/src/app/(dashboard)/dashboard/page.tsx` (Embed Recharts visualization components).
7. `frontend/src/components/dashboard/` (Create `ReadinessComparisonChart.tsx` and `EvidenceStatusChart.tsx`).

---

## 22. CONCLUDING SUMMARIES

### Top 10 Implementation Gaps
1. **Criterion Analytics Endpoint Mismatch:** Frontend passes UUID to an endpoint requiring a string code, breaking the C3 Overview and Subcriteria tabs.
2. **Hardcoded Slicing in Evaluation History:** `useCriterionData.ts` truncates history fetching to the first 5 requirements (`slice(0, 5)`).
3. **No Excel Upload Support in Backend:** `.xlsx`/`.xls` uploads are rejected by `storage_service.py` with HTTP 415 despite being available in the frontend file picker.
4. **Missing HOD Verification REST Endpoint:** No API exists to transition evidence documents to `VALIDATED` or `REJECTED`.
5. **Missing Faculty Confirmation Field:** Database schema lacks a faculty confirmation flag on `Document`.
6. **Zero Charts on Dashboard:** Despite `recharts` being installed, no graphs or visual trends exist on the dashboard.
7. **Legacy Requirement Distorting C3 Readiness:** Inclusion of `REQ_3_COPO` (0 marks) caps C3 readiness at 88.9% even when all statutory requirements pass.
8. **Fragile Filename-Based Evidence Categorization:** `EvidenceTab.tsx` matches documents by keyword substrings in filenames rather than backend requirement mappings.
9. **Hardcoded Evidence Target:** Dashboard assumes a fixed target of 40 documents regardless of department or criteria scope.
10. **Zero Frontend Automated Tests:** The frontend has 0% unit or integration test coverage.

### Top 10 Highest-Priority Files / Components to Change
1. `frontend/src/hooks/useCriterionData.ts` (Fix UUID parameter bug and remove `slice(0, 5)` limit).
2. `backend/app/api/v1/digital_twin.py` (Allow both UUID and code lookups for criteria).
3. `backend/app/services/digital_twin_service.py` (Exclude zero-weight legacy requirements from readiness calculation).
4. `backend/app/api/v1/documents.py` (Implement document verification endpoint for HODs).
5. `backend/app/models/phase4.py` (Add faculty confirmation tracking fields).
6. `frontend/src/components/criteria/EvidenceTab.tsx` (Switch from filename matching to requirement mapping IDs).
7. `backend/app/services/storage_service.py` (Add Excel MIME types and validation).
8. `frontend/src/components/dashboard/EvidenceCompletion.tsx` (Replace hardcoded target of 40 documents).
9. `frontend/src/components/dashboard/` (Implement Recharts chart components for readiness and evidence).
10. `frontend/src/components/criteria/EvaluationHistoryTab.tsx` (Support complete history across all 8 subcriteria).

### Architectural Risks
- **Audit Disconnect:** Faculty can upload documents with arbitrary filenames that become invisible in the C3 workspace because of client-side substring matching.
- **Premature Evaluation Failure:** Institutional attainment methodology must be configured before evaluation; unconfigured evaluation correctly returns `NEEDS_RULE_CLARIFICATION`, which must not be bypassed by hardcoded frontend mocks.
- **Accidental Schema Overwrite:** Multi-seed execution without composite unique constraints on `(criterion_id, code)` risks duplicating requirements.

### Recommended Implementation Sequence
1. **Week 1:** Correct backend contract alignment (UUID/code flexibility in `digital_twin.py`, exclude legacy requirements from readiness).
2. **Week 1:** Fix frontend hook parameter passing and remove `slice(0, 5)` restriction.
3. **Week 2:** Implement HOD verification endpoint and faculty confirmation schema migration.
4. **Week 2:** Refactor `EvidenceTab.tsx` to display documents by statutory subcriteria (3.1 to 3.8) based on database mappings.
5. **Week 3:** Implement real Recharts visualizations on the Executive Dashboard.
6. **Week 3:** Implement Excel ingestion and mark extraction pipeline.

### Decision Items for Project Owner
1. **Legacy Requirement Disposition:** Confirm whether `REQ_3_COPO` should be permanently removed from the database or explicitly excluded from the readiness denominator.
2. **Excel Processing Scope:** Confirm whether faculty should upload student marks via Excel spreadsheets directly into the database, or whether PDF marksheets with OCR/manual verification remain the official primary evidence.
3. **Evidence Organization Standard:** Confirm whether evidence in the C3 workspace should be organized by the 8 statutory NBA subcriteria (3.1 to 3.8) or remain in the 6 generic category buckets.
4. **Attainment Configuration Responsibility:** Confirm whether the direct/indirect attainment thresholds (default 80:20 ratio, 60% benchmark) should be configured globally by the HOD or per-course by individual faculty members.

