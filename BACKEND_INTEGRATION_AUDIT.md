# Backend Integration Audit & API Specifications
**AI-Driven NBA Accreditation Readiness System: Digital Twin for Virtual NBA Inspection**  
**Audit Scope:** Read-Only Technical Inspection of Backend Architecture, APIs, Database Models, and Integration Readiness  
**Target Manual:** NBA Manual for UG Engineering Tier-I (2026 Edition)  
**Deliverable:** `BACKEND_INTEGRATION_AUDIT.md`  
**Date:** November 2026  

---

## Table of Contents
- [Section A: Backend Architecture & Technology Stack](#section-a-backend-architecture--technology-stack)
  - [1. System Topology & Dual-Service Model](#1-system-topology--dual-service-model)
  - [2. Component & Directory Layout](#2-component--directory-layout)
  - [3. Dependencies & Compatibility Matrix](#3-dependencies--compatibility-matrix)
  - [4. Core Architectural Principles](#4-core-architectural-principles)
- [Section B: Complete API Inventory](#section-b-complete-api-inventory)
  - [1. Root & Health Probe Endpoints](#1-root--health-probe-endpoints)
  - [2. Authentication & User Profile Endpoints](#2-authentication--user-profile-endpoints)
  - [3. User Management & Administrative Endpoints](#3-user-management--administrative-endpoints)
  - [4. Academic Years, Subjects & Faculty Assignment Endpoints](#4-academic-years-subjects--faculty-assignment-endpoints)
  - [5. Curriculum, Outcomes, Assessments & Students Endpoints](#5-curriculum-outcomes-assessments--students-endpoints)
  - [6. Faculty Achievement & Career Data Layer Endpoints](#6-faculty-achievement--career-data-layer-endpoints)
  - [7. NBA Criteria, Requirements & Deterministic Evaluation Endpoints](#7-nba-criteria-requirements--deterministic-evaluation-endpoints)
  - [8. Evidence Documents, Storage & Linkage Endpoints](#8-evidence-documents-storage--linkage-endpoints)
  - [9. RAG Retrieval & AI Advisory Analysis Endpoints](#9-rag-retrieval--ai-advisory-analysis-endpoints)
  - [10. Digital Twin & Readiness Analytics Endpoints](#10-digital-twin--readiness-analytics-endpoints)
  - [11. Gap Analysis & Corrective Actions Endpoints](#11-gap-analysis--corrective-actions-endpoints)
  - [12. Reporting & Export Endpoints](#12-reporting--export-endpoints)
  - [13. In-App Persistent Notifications Endpoints](#13-in-app-persistent-notifications-endpoints)
  - [14. System Backup & Restore Endpoints](#14-system-backup--restore-endpoints)
  - [15. Dedicated AI Microservice Endpoints (Port 8001)](#15-dedicated-ai-microservice-endpoints-port-8001)
- [Section C: Authentication, Authorization & RBAC Details](#section-c-authentication-authorization--rbac-details)
  - [1. JWT Token Life Cycle & Cryptographic Scheme](#1-jwt-token-life-cycle--cryptographic-scheme)
  - [2. Role Matrix & Granular Permission Hierarchy](#2-role-matrix--granular-permission-hierarchy)
  - [3. Ownership & Subject-Level Access Controls](#3-ownership--subject-level-access-controls)
  - [4. Administrator Academic Write Lockout](#4-administrator-academic-write-lockout)
- [Section D: Database Models & Entity-Relationship Schema](#section-d-database-models--entity-relationship-schema)
  - [1. Entity Breakdown by Migration Domain](#1-entity-breakdown-by-migration-domain)
  - [2. Entity Relationship Diagram (ERD)](#2-entity-relationship-diagram-erd)
  - [3. pgvector Shim & SQLite Fallback Mechanism](#3-pgvector-shim--sqlite-fallback-mechanism)
- [Section E: Frontend Integration Requirements](#section-e-frontend-integration-requirements)
  - [1. Pilot Scope (1 AIML Subject, 1 Faculty, 1 HOD)](#1-pilot-scope-1-aiml-subject-1-faculty-1-hod)
  - [2. Form Payloads, Types & Validation Specifications](#2-form-payloads-types--validation-specifications)
  - [3. CORS, Headers & Media Handling Requirements](#3-cors-headers--media-handling-requirements)
  - [4. Deterministic Scoring Visualizations](#4-deterministic-scoring-visualizations)
- [Section F: Existing Working Functionality](#section-f-existing-working-functionality)
- [Section G: Incomplete, Fragile or Unavailable Functionality](#section-g-incomplete-fragile-or-unavailable-functionality)
- [Section H: Missing APIs Required for Complete Frontend Workflows](#section-h-missing-apis-required-for-complete-frontend-workflows)
- [Section I: Recommended Frontend Integration Sequence](#section-i-recommended-frontend-integration-sequence)
- [Executive Summary of Findings](#executive-summary-of-findings)

---

## Section A: Backend Architecture & Technology Stack

### 1. System Topology & Dual-Service Model

The system implements a decoupled dual-service microservice architecture separating deterministic business operations from qualitative generative AI workflows:

```
                            ┌──────────────────────────────────────────┐
                            │    Vite + React / TypeScript Frontend    │
                            │         (Port 5173 / Port 3000)          │
                            └────────────────────┬─────────────────────┘
                                                 │ HTTP REST / Bearer JWT
                                                 ▼
┌─────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                       CORE BACKEND SERVICE (FastAPI)                                    │
│                                           Port 8000 / Prefix: /api/v1                                   │
│                                                                                                         │
│  ┌────────────────────────┐  ┌────────────────────────┐  ┌───────────────────────┐  ┌─────────────────┐ │
│  │ Auth & RBAC Security   │  │ Academic & Curriculum  │  │ Faculty Career Data   │  │ Digital Twin    │ │
│  │ (JWT, BCrypt, Deps)    │  │ (CO-PO, Marks, Surveys)│  │ (9 Sub-domains, Crud) │  │ Service Engine  │ │
│  └───────────┬────────────┘  └───────────┬────────────┘  └───────────┬───────────┘  └────────┬────────┘ │
│              │                           │                           │                       │          │
│              ▼                           ▼                           ▼                       ▼          │
│  ┌───────────────────────────────────────────────────────────────────────────────────────────────────┐  │
│  │                               PostgreSQL 14+ with pgvector Extension                              │  │
│  │               (authoritative store: relational entities, chunk embeddings, evidence files)        │  │
│  └───────────────────────────────────────────────┬───────────────────────────────────────────────────┘  │
│                                                  │                                                      │
│              ┌───────────────────────────────────┴───────────────────────────────────┐                  │
│              ▼                                                                       ▼                  │
│  ┌───────────────────────────────────────┐                       ┌───────────────────────────────────┐  │
│  │ Deterministic NBA Rule Engine         │                       │ PostgreSQL Document Store & RAG   │  │
│  │ (Criteria C3, C4, C5, C6)             │                       │ - Recursive chunker               │  │
│  │ PASS | WARNING | FAIL | NOT_APPLICABLE│                       │ - Cosine distance retrieval       │  │
│  │ NEEDS_RULE_CLARIFICATION              │                       │ - Metadata filtering              │  │
│  └───────────────────┬───────────────────┘                       └───────────────────┬───────────────┘  │
│                      │                                                               │                  │
│                      │ Verified Context Metrics Dict                                 │ Passages         │
│                      └───────────────────────────────┬───────────────────────────────┘                  │
└──────────────────────────────────────────────────────┼──────────────────────────────────────────────────┘
                                                       │ HTTP JSON (Outbound Client: agent_client.py)
                                                       │ Forward-only, privacy-sanitized payload
                                                       ▼
┌─────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                       AI AGENT SERVICE (FastAPI)                                        │
│                                           Port 8001 / Stateless                                         │
│                                                                                                         │
│  ┌───────────────────────────────────────────────────────────────────────────────────────────────────┐  │
│  │ Privacy Scrubber (privacy_utils.py): Filters PAN, Aadhaar, phone numbers, personal emails, bank   │  │
│  └───────────────────────────────────────────────────┬───────────────────────────────────────────────┘  │
│                                                      │ Sanitized Context                                │
│                                                      ▼                                                  │
│  ┌───────────────────────────────────────────────────────────────────────────────────────────────────┐  │
│  │ Eight Bounded Advisory Agents:                                                                    │  │
│  │ 1. Assessment Agent (C3)    3. Coordinator Agent (C3)  5. Faculty Agent (C5/C6)  7. Inspection    │  │
│  │ 2. Student Agent (C4)       4. Document Agent (RAG)    6. Compliance Agent (Cross)8. Report Agent │  │
│  └───────────────────────────────────────────────────┬───────────────────────────────────────────────┘  │
│                                                      │ Prompt Templates (Strict Factuality)             │
│                                                      ▼                                                  │
│  ┌───────────────────────────────────────────────────────────────────────────────────────────────────┐  │
│  │ Model Client (Groq Cloud API -> openai/gpt-oss-20b or Offline Mock Mode MOCK_LLM=true)            │  │
│  │ INVARIANT: ai_drives_compliance = False (AI NEVER calculates or overrides numeric scores)         │  │
│  └───────────────────────────────────────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

### 2. Component & Directory Layout

```
AI-NBA-Readiness-System/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── v1/
│   │   │   │   ├── analysis.py           # RAG retrieval & AI advisory endpoints
│   │   │   │   ├── auth.py               # Registration, login, /me
│   │   │   │   ├── backups.py            # System archive & restore
│   │   │   │   ├── curriculum.py         # Students, COs, POs, Marks, Attendance
│   │   │   │   ├── digital_twin.py       # Readiness snapshot & completeness APIs
│   │   │   │   ├── documents.py          # Upload, streaming download, evidence links
│   │   │   │   ├── faculty_data.py       # 9 sub-domain career/achievement CRUDs
│   │   │   │   ├── gaps.py               # Gaps & corrective action tracking
│   │   │   │   ├── health.py             # Liveness and DB readiness probes
│   │   │   │   ├── notifications.py      # In-app isolated notifications
│   │   │   │   ├── reports.py            # PDF & Excel streaming generators
│   │   │   │   ├── requirements.py       # NBA criteria & deterministic evaluation
│   │   │   │   ├── router.py             # Aggregated API router
│   │   │   │   ├── subjects.py           # Academic years, subjects, assignments
│   │   │   │   └── users.py              # User approval, status & roles
│   │   │   └── deps.py                   # Dependency injection: DB, JWT, RBAC
│   │   ├── business_rules/
│   │   │   ├── criterion3_rules.py       # C3: Outcome-based assessment rules
│   │   │   ├── criterion4_rules.py       # C4: Student performance rules
│   │   │   ├── criterion5_rules.py       # C5: Faculty info rules (SFR, FQI, Cadre)
│   │   │   ├── criterion6_rules.py       # C6: Contributions rules (R&D, Patents)
│   │   │   └── readiness_rules.py        # Central rule registry & execution
│   │   ├── core/
│   │   │   ├── config.py                 # Pydantic BaseSettings (.env resolver)
│   │   │   └── security.py               # BCrypt hashing & PyJWT token utilities
│   │   ├── db/
│   │   │   ├── seed.py                   # Idempotent admin, HOD, and roles seed
│   │   │   ├── seed_phase4.py            # NBA C3-C6 Criteria & Requirements seed
│   │   │   └── session.py                # SQLAlchemy engine & session factory
│   │   ├── models/                       # SQLAlchemy 2.0 ORM entities
│   │   ├── schemas/                      # Pydantic v2 validation contracts
│   │   ├── services/                     # Business logic, storage, RAG, reports
│   │   └── main.py                       # Application factory, middleware & root
│   ├── migrations/                       # 5 Alembic revision scripts
│   ├── requirements.txt                  # Backend Python dependencies
│   └── tests/                            # 247 passing pytest test cases
├── ai-service/
│   ├── app/
│   │   ├── agents/                       # 8 specialized AI agents
│   │   ├── rag/                          # Text extractor, chunker, vector store
│   │   ├── services/                     # model_client.py, metrics_service.py
│   │   └── utils/                        # privacy_utils.py (PII scrubber)
│   ├── main.py                           # AI service FastAPI entry point
│   ├── requirements.txt                  # AI service Python dependencies
│   └── tests/test_agents.py              # 15 passing agent tests
└── frontend/                             # Target directory for new frontend build
```

### 3. Dependencies & Compatibility Matrix

| Dependency Group | Key Packages & Versions | Python Compatibility Notes |
|---|---|---|
| **Web Framework** | `fastapi==0.162.0`, `uvicorn[standard]==0.32.1` | Asynchronous ASGI framework; supports Python 3.12 through 3.14. |
| **Validation** | `pydantic==2.14.1`, `pydantic-settings==2.16.1` | Pydantic v2 with native Rust core (`pydantic-core`). |
| **Database & ORM** | `sqlalchemy==2.0.36`, `psycopg[binary]==3.3.6`, `alembic==1.14.0`, `pgvector==0.5.1` | SQLAlchemy 2.0 mapped_column API; psycopg v3 binary wheels. |
| **Security & Auth** | `bcrypt==5.0.0`, `pyjwt==2.15.1`, `email-validator==2.3.0` | Secure password hashing, HS256 JWT claims. |
| **Document & OCR** | `python-multipart==0.0.32`, `pypdf==6.21.3`, `pillow==13.0.0`, `pytesseract==0.3.13` | PDF text extraction via `pypdf`; OCR requires system `tesseract` binary. |
| **Report Generation** | `openpyxl==3.1.5`, `reportlab==5.1.0` | Excel spreadsheet compilation with CSV/formula injection sanitization; PDF canvas layout. |
| **AI & HTTP Client** | `httpx==0.27.2`, `openai` (in ai-service), `scikit-learn`, `numpy` | Outbound HTTP calls between backend and AI service. |

### 4. Core Architectural Principles

1. **Deterministic Python Source of Truth**: All numeric metrics, marks, ratios (SFR, FQI, Cadre Proportion), and compliance evaluations are computed strictly by deterministic Python functions. AI models never invent, extrapolate, or alter numeric scores.
2. **Advisory Role for AI (`ai_drives_compliance=False`)**: The LLM analyzes and contextualizes verified facts, identifies qualitative evidence gaps, highlights inspection risks, and drafts explanatory audit narratives. It cannot overturn compliance evaluations.
3. **Single Authoritative Document Store (pgvector)**: PostgreSQL with `pgvector` is the sole source of truth for accreditation evidence documents, chunk embeddings (384 dimensions), and similarity retrieval.
4. **Ambiguity Resolution Protocol (`NEEDS_RULE_CLARIFICATION`)**: Where the official NBA 2026 Manual leaves formula boundaries, strict inequalities, or double-counting policies undefined, the system returns `NEEDS_RULE_CLARIFICATION` rather than fabricating arbitrary scores.
5. **Strict PII Minimization**: Prior to forwarding faculty or student rosters to the LLM, `privacy_utils.py` strips all personally identifiable information (phone numbers, personal emails, residential addresses, Aadhaar, PAN, banking details).

---

## Section B: Complete API Inventory

The backend exposes **106 distinct REST API endpoints** mounted under prefix `/api/v1` (plus the root identification endpoint). The AI microservice exposes **10 companion endpoints** on port 8001.

### 1. Root & Health Probe Endpoints

| Method | Endpoint | Auth | Roles | Request Body / Params | Response Structure | Actual Status | Dependencies & Limitations |
|---|---|---|---|---|---|---|---|
| `GET` | `/` | None | Public | None | `{"name": str, "version": str, "environment": str, "docs_url": str, "redoc_url": str}` | **Working** | None |
| `GET` | `/api/v1/health` | None | Public | None | `{"status": "ok", "service": str, "version": str, "environment": str}` | **Working** | Lightweight liveness probe; does not query DB. |
| `GET` | `/api/v1/health/db` | None | Public | None | `{"status": "ok"\|"error", "detail": str}` | **Working** | Executes `SELECT 1`. No credentials leaked in error. |

### 2. Authentication & User Profile Endpoints

| Method | Endpoint | Auth | Roles | Request Body / Params | Response Structure | Actual Status | Dependencies & Limitations |
|---|---|---|---|---|---|---|---|
| `POST` | `/api/v1/auth/register` | None | Public | `FacultyRegisterRequest`: email, password (min 8), faculty_id, full_name, designation, department, contact_number | `UserResponse` (HTTP 201) | **Working** | Creates user in `PENDING` status. Role assignment prohibited. Prevents duplicate email and faculty_id. |
| `POST` | `/api/v1/auth/login` | None | Public | `LoginRequest`: email, password | `TokenResponse`: access_token, token_type ("bearer"), expires_in (seconds) | **Working** | Blocks non-`ACTIVE` accounts (PENDING: 403, REJECTED: 403, DISABLED: 403). Returns JWT with user UUID & roles. |
| `GET` | `/api/v1/auth/me` | Bearer JWT | Any Active User | None | `UserResponse`: id, email, status, roles, created_at, last_login, faculty_profile | **Working** | Resolves user from `sub` claim. Checks active status. |

### 3. User Management & Administrative Endpoints

| Method | Endpoint | Auth | Roles | Request Body / Params | Response Structure | Actual Status | Dependencies & Limitations |
|---|---|---|---|---|---|---|---|
| `GET` | `/api/v1/users/pending` | Bearer JWT | HOD, ADMIN | None | `List[UserResponse]` | **Working** | Lists all accounts with `status == "PENDING"`. |
| `POST` | `/api/v1/users/{user_id}/approve` | Bearer JWT | HOD, ADMIN | Path: `user_id` (UUID) | `UserResponse` | **Working** | Transitions status to `ACTIVE`, assigns `FACULTY` role in transaction. Fails if status != PENDING. |
| `POST` | `/api/v1/users/{user_id}/reject` | Bearer JWT | HOD, ADMIN | Path: `user_id` (UUID) | `UserResponse` | **Working** | Transitions status to `REJECTED`. Fails if status != PENDING. |
| `GET` | `/api/v1/users` | Bearer JWT | ADMIN | Query: `status` (Optional[UserAccountStatus]), `role` (Optional[UserRoleName]) | `UserListResponse`: total, items (`List[UserResponse]`) | **Working** | Admin user directory search with filtering. |
| `PATCH` | `/api/v1/users/{user_id}/status` | Bearer JWT | ADMIN | Path: `user_id` (UUID)<br>Body: `UserStatusUpdateRequest`: `status` (PENDING, ACTIVE, REJECTED, DISABLED) | `UserResponse` | **Working** | Enables/disables any account. |
| `POST` | `/api/v1/users/{user_id}/roles/hod` | Bearer JWT | ADMIN | Path: `user_id` (UUID) | `UserResponse` | **Working** | Grants `HOD` role while preserving `FACULTY` role. |
| `DELETE` | `/api/v1/users/{user_id}/roles/hod` | Bearer JWT | ADMIN | Path: `user_id` (UUID) | `UserResponse` | **Working** | Revokes `HOD` role while preserving `FACULTY` role. |

### 4. Academic Years, Subjects & Faculty Assignment Endpoints

| Method | Endpoint | Auth | Roles | Request Body / Params | Response Structure | Actual Status | Dependencies & Limitations |
|---|---|---|---|---|---|---|---|
| `GET` | `/api/v1/academic-years` | Bearer JWT | Any Active User | None | `List[AcademicYearResponse]` | **Working** | Ordered by name descending. |
| `POST` | `/api/v1/academic-years` | Bearer JWT | HOD, ADMIN | `AcademicYearCreate`: name (e.g. "2026-27"), start_date, end_date, is_active | `AcademicYearResponse` (HTTP 201) | **Working** | Validates `end_date > start_date`. Unique constraint on `name`. |
| `GET` | `/api/v1/subjects` | Bearer JWT | Any Active User | Query: `department` (Optional[str]), `semester` (Optional[int]), `academic_year_id` (Optional[UUID]) | `List[SubjectResponse]` | **Working** | Filterable by department, semester, academic year. |
| `POST` | `/api/v1/subjects` | Bearer JWT | HOD, ADMIN | `SubjectCreate`: code, name, semester (1-10), academic_year_id, department, credits | `SubjectResponse` (HTTP 201) | **Working** | Enforces unique constraint on `(code, academic_year_id)`. |
| `POST` | `/api/v1/subjects/{subject_id}/assignments` | Bearer JWT | HOD, ADMIN | Path: `subject_id` (UUID)<br>Body: `SubjectAssignmentCreate`: `faculty_profile_id` (Optional[UUID]) or `faculty_id` (Optional[str]) | `SubjectAssignmentResponse` (HTTP 201) | **Working** | Assigns faculty to subject. Rejects duplicate active assignments (409 Conflict). |
| `GET` | `/api/v1/faculty/{faculty_id}/subjects` | Bearer JWT | HOD, ADMIN, or Self | Path: `faculty_id` (Profile UUID or employee string ID) | `List[SubjectAssignmentResponse]` | **Working** | Enforces ownership: only HOD, Admin, or target faculty member may view. |

### 5. Curriculum, Outcomes, Assessments & Students Endpoints

| Method | Endpoint | Auth | Roles | Request Body / Params | Response Structure | Actual Status | Dependencies & Limitations |
|---|---|---|---|---|---|---|---|
| `POST` | `/api/v1/students` | Bearer JWT | HOD, ADMIN | `StudentCreate`: usn, full_name, email, department, current_semester, academic_year_id | `StudentResponse` (HTTP 201) | **Working** | Enforces uppercase USN and uniqueness. |
| `GET` | `/api/v1/students` | Bearer JWT | Any Active User | Query: `department` (Optional[str]), `academic_year_id` (Optional[UUID]) | `List[StudentResponse]` | **Working** | Ordered by USN ascending. |
| `GET` | `/api/v1/students/{id}` | Bearer JWT | Any Active User | Path: `id` (UUID) | `StudentResponse` | **Working** | Returns student record. |
| `POST` | `/api/v1/subjects/{subject_id}/enrolments` | Bearer JWT | Assigned Faculty, HOD (Admin blocked) | Path: `subject_id` (UUID)<br>Body: `SubjectEnrolmentCreate`: student_id, academic_year_id | `SubjectEnrolmentResponse` (HTTP 201) | **Working** | **Admin Lockout**: System Administrators explicitly blocked with 403 Forbidden. Enforces unique constraint `(student_id, subject_id, academic_year_id)`. |
| `GET` | `/api/v1/subjects/{subject_id}/enrolments` | Bearer JWT | Assigned Faculty, HOD, ADMIN | Path: `subject_id` (UUID) | `List[SubjectEnrolmentResponse]` | **Working** | Verifies caller assignment or HOD/Admin privilege. |
| `POST` | `/api/v1/program-outcomes` | Bearer JWT | HOD, ADMIN | `ProgramOutcomeCreate`: code (e.g. "PO1"), description, department, academic_year_id | `ProgramOutcomeResponse` (HTTP 201) | **Working** | Enforces unique `(code, department)`. |
| `GET` | `/api/v1/program-outcomes` | Bearer JWT | Any Active User | Query: `department` (Optional[str]) | `List[ProgramOutcomeResponse]` | **Working** | Ordered by code ascending. |
| `POST` | `/api/v1/program-specific-outcomes` | Bearer JWT | HOD, ADMIN | `ProgramSpecificOutcomeCreate`: code (e.g. "PSO1"), description, department, academic_year_id | `ProgramSpecificOutcomeResponse` (HTTP 201) | **Working** | Enforces unique `(code, department)`. |
| `GET` | `/api/v1/program-specific-outcomes` | Bearer JWT | Any Active User | Query: `department` (Optional[str]) | `List[ProgramSpecificOutcomeResponse]` | **Working** | Ordered by code ascending. |
| `POST` | `/api/v1/subjects/{subject_id}/course-outcomes` | Bearer JWT | Assigned Faculty, HOD (Admin blocked) | Path: `subject_id` (UUID)<br>Body: `CourseOutcomeCreate`: code (e.g. "CO1"), description | `CourseOutcomeResponse` (HTTP 201) | **Working** | Admin blocked with 403. Enforces unique `(code, subject_id)`. |
| `GET` | `/api/v1/subjects/{subject_id}/course-outcomes` | Bearer JWT | Any Active User | Path: `subject_id` (UUID) | `List[CourseOutcomeResponse]` | **Working** | Lists COs for subject. |
| `POST` | `/api/v1/course-outcomes/{co_id}/po-mappings` | Bearer JWT | Assigned Faculty, HOD (Admin blocked) | Path: `co_id` (UUID)<br>Body: `COPOMappingCreate`: program_outcome_id, correlation_level (1, 2, or 3) | `COPOMappingResponse` (HTTP 201) | **Working** | CheckConstraint on correlation_level in (1, 2, 3). Rejects duplicate mapping. |
| `GET` | `/api/v1/course-outcomes/{co_id}/po-mappings` | Bearer JWT | Any Active User | Path: `co_id` (UUID) | `List[COPOMappingResponse]` | **Working** | Lists PO mappings for CO. |
| `POST` | `/api/v1/course-outcomes/{co_id}/pso-mappings` | Bearer JWT | Assigned Faculty, HOD (Admin blocked) | Path: `co_id` (UUID)<br>Body: `COPSOMappingCreate`: program_specific_outcome_id, correlation_level (1, 2, or 3) | `COPSOMappingResponse` (HTTP 201) | **Working** | CheckConstraint on correlation_level in (1, 2, 3). Rejects duplicate mapping. |
| `GET` | `/api/v1/course-outcomes/{co_id}/pso-mappings` | Bearer JWT | Any Active User | Path: `co_id` (UUID) | `List[COPSOMappingResponse]` | **Working** | Lists PSO mappings for CO. |
| `POST` | `/api/v1/subjects/{subject_id}/assessment-schemes` | Bearer JWT | Assigned Faculty, HOD (Admin blocked) | Path: `subject_id` (UUID)<br>Body: `AssessmentSchemeCreate`: name ("CIE-I"), assessment_type ("CIE-I", "CIE-II", "SEE"), max_marks (>0), weightage | `AssessmentSchemeResponse` (HTTP 201) | **Working** | Unique `(subject_id, name)`. |
| `GET` | `/api/v1/subjects/{subject_id}/assessment-schemes` | Bearer JWT | Any Active User | Path: `subject_id` (UUID) | `List[AssessmentSchemeResponse]` | **Working** | Lists assessment schemes for subject. |
| `POST` | `/api/v1/subjects/{subject_id}/marks` | Bearer JWT | Assigned Faculty, HOD (Admin blocked) | Path: `subject_id` (UUID)<br>Body: `StudentAssessmentMarkCreate`: student_id, assessment_scheme_id, marks_obtained, is_absent | `StudentAssessmentMarkResponse` (HTTP 201) | **Working** | Validates `marks_obtained <= max_marks`. Rejects duplicate mark entries. |
| `GET` | `/api/v1/subjects/{subject_id}/marks` | Bearer JWT | Assigned Faculty, HOD, ADMIN | Path: `subject_id` (UUID)<br>Query: `assessment_scheme_id` (Optional[UUID]) | `List[StudentAssessmentMarkResponse]` | **Working** | Read access permitted to assigned faculty and HOD/Admin. |
| `POST` | `/api/v1/subjects/{subject_id}/attendance` | Bearer JWT | Assigned Faculty, HOD (Admin blocked) | Path: `subject_id` (UUID)<br>Body: `AttendanceRecordCreate`: student_id, academic_year_id, classes_held, classes_attended | `AttendanceRecordResponse` (HTTP 201) | **Working** | Validates `classes_attended <= classes_held`. Auto-calculates attendance percentage. |
| `GET` | `/api/v1/subjects/{subject_id}/attendance` | Bearer JWT | Assigned Faculty, HOD, ADMIN | Path: `subject_id` (UUID) | `List[AttendanceRecordResponse]` | **Working** | Lists attendance records for subject. |
| `POST` | `/api/v1/subjects/{subject_id}/micro-projects` | Bearer JWT | Assigned Faculty, HOD (Admin blocked) | Path: `subject_id` (UUID)<br>Body: `MicroProjectCreate`: student_id, academic_year_id, title, description, guide_faculty_id, marks_obtained, max_marks, status, document_reference | `MicroProjectResponse` (HTTP 201) | **Working** | Links student micro-projects with faculty guides. |
| `GET` | `/api/v1/subjects/{subject_id}/micro-projects` | Bearer JWT | Assigned Faculty, HOD, ADMIN | Path: `subject_id` (UUID) | `List[MicroProjectResponse]` | **Working** | Lists micro-projects for subject. |
| `POST` | `/api/v1/feedback-surveys` | Bearer JWT | Any Active User | `FeedbackSurveyCreate`: survey_type, academic_year_id, subject_id, student_id, stakeholder_type, rating (1.0 to 5.0), comments | `FeedbackSurveyResponse` (HTTP 201) | **Working** | CheckConstraint on `rating >= 1.0 AND rating <= 5.0`. |
| `GET` | `/api/v1/feedback-surveys` | Bearer JWT | HOD, ADMIN | Query: `subject_id` (Optional[UUID]), `academic_year_id` (Optional[UUID]) | `List[FeedbackSurveyResponse]` | **Working** | Restricted to departmental management. |

### 6. Faculty Achievement & Career Data Layer Endpoints

All endpoints enforce ownership checking via `verify_faculty_owner_or_admin`: accessible by the profile owner, department HOD, or Administrator. Soft-deletion is applied on all DELETE operations.

| Sub-domain | Methods & Endpoints | Auth & Permissions | Request Payload | Response Schema | Actual Status |
|---|---|---|---|---|---|
| **Qualifications** | `GET /api/v1/faculty/{faculty_id}/qualifications`<br>`POST /api/v1/faculty/{faculty_id}/qualifications`<br>`DELETE /api/v1/faculty/qualifications/{id}` | Bearer JWT<br>(Owner, HOD, Admin) | `FacultyQualificationCreate`: degree, field_of_study, institution, university, year_of_passing, grade_or_percentage, document_reference | `FacultyQualificationResponse`<br>DELETE returns HTTP 204 | **Working** |
| **Experience** | `GET /api/v1/faculty/{faculty_id}/experience`<br>`POST /api/v1/faculty/{faculty_id}/experience`<br>`DELETE /api/v1/faculty/experience/{id}` | Bearer JWT<br>(Owner, HOD, Admin) | `FacultyExperienceCreate`: designation, organization, experience_type, start_date, end_date, is_current, roles_and_responsibilities, document_reference | `FacultyExperienceResponse`<br>DELETE returns HTTP 204 | **Working** |
| **Certificates** | `GET /api/v1/faculty/{faculty_id}/certificates`<br>`POST /api/v1/faculty/{faculty_id}/certificates`<br>`POST /api/v1/faculty/certificates/{id}/replace`<br>`GET /api/v1/faculty/certificates/{id}/history`<br>`DELETE /api/v1/faculty/certificates/{id}` | Bearer JWT<br>(Owner, HOD, Admin) | `FacultyCertificateCreate`: title, issuing_organization, issue_date, expiry_date, credential_id, document_reference<br>`replace` payload: `FacultyCertificateReplace` | `FacultyCertificateResponse`<br>History returns `List[FacultyCertificateResponse]`<br>DELETE returns HTTP 204 | **Working** (Versioning implemented: parent_id lineage, version increment). |
| **Publications** | `GET /api/v1/faculty/{faculty_id}/publications`<br>`POST /api/v1/faculty/{faculty_id}/publications`<br>`DELETE /api/v1/faculty/publications/{id}` | Bearer JWT<br>(Owner, HOD, Admin) | `FacultyPublicationCreate`: title, journal_or_conference_name, publication_type, publication_date, volume, issue, pages, doi_or_url, is_indexed, indexing_details, impact_factor, document_reference | `FacultyPublicationResponse`<br>DELETE returns HTTP 204 | **Working** |
| **Patents** | `GET /api/v1/faculty/{faculty_id}/patents`<br>`POST /api/v1/faculty/{faculty_id}/patents`<br>`DELETE /api/v1/faculty/patents/{id}` | Bearer JWT<br>(Owner, HOD, Admin) | `FacultyPatentCreate`: title, application_number, country, filing_date, grant_date, status ("Filed", "Published", "Granted"), patent_number, document_reference | `FacultyPatentResponse`<br>DELETE returns HTTP 204 | **Working** |
| **Trainings / FDPs** | `GET /api/v1/faculty/{faculty_id}/trainings`<br>`POST /api/v1/faculty/{faculty_id}/trainings`<br>`DELETE /api/v1/faculty/trainings/{id}` | Bearer JWT<br>(Owner, HOD, Admin) | `FacultyTrainingCreate`: title, program_type ("FDP", "STTP", "Workshop"), organized_by, location, start_date, end_date, duration_days, role ("Participant", "Resource Person", "Coordinator"), document_reference | `FacultyTrainingResponse`<br>DELETE returns HTTP 204 | **Working** |
| **Research Projects** | `GET /api/v1/faculty/{faculty_id}/projects`<br>`POST /api/v1/faculty/{faculty_id}/projects`<br>`DELETE /api/v1/faculty/projects/{id}` | Bearer JWT<br>(Owner, HOD, Admin) | `FacultyProjectCreate`: title, funding_agency, amount, start_date, end_date, status ("Sanctioned", "Ongoing", "Completed"), role ("PI", "Co-PI"), sanction_letter_reference, document_reference | `FacultyProjectResponse`<br>DELETE returns HTTP 204 | **Working** |
| **Consultancies** | `GET /api/v1/faculty/{faculty_id}/consultancies`<br>`POST /api/v1/faculty/{faculty_id}/consultancies`<br>`DELETE /api/v1/faculty/consultancies/{id}` | Bearer JWT<br>(Owner, HOD, Admin) | `FacultyConsultancyCreate`: project_title, client_organization, amount, start_date, end_date, status, document_reference | `FacultyConsultancyResponse`<br>DELETE returns HTTP 204 | **Working** |
| **Contributions** | `GET /api/v1/faculty/{faculty_id}/contributions`<br>`POST /api/v1/faculty/{faculty_id}/contributions`<br>`DELETE /api/v1/faculty/contributions/{id}` | Bearer JWT<br>(Owner, HOD, Admin) | `FacultyContributionCreate`: contribution_type, description, start_date, end_date, document_reference | `FacultyContributionResponse`<br>DELETE returns HTTP 204 | **Working** |

### 7. NBA Criteria, Requirements & Deterministic Evaluation Endpoints

| Method | Endpoint | Auth | Roles | Request Body / Params | Response Structure | Actual Status | Dependencies & Limitations |
|---|---|---|---|---|---|---|---|
| `GET` | `/api/v1/nba/criteria` | Bearer JWT | Any Active User | Query: `is_active` (Optional[bool]) | `List[NBACriterionOut]` | **Working** | Lists C3, C4, C5, C6 with official max marks. |
| `GET` | `/api/v1/nba/criteria/{criterion_id}` | Bearer JWT | Any Active User | Path: `criterion_id` (UUID) | `NBACriterionOut` | **Working** | Returns criterion metadata. |
| `GET` | `/api/v1/nba/criteria/{criterion_id}/requirements` | Bearer JWT | Any Active User | Path: `criterion_id` (UUID) | `List[NBARequirementOut]` | **Working** | Lists all sub-requirements ordered by display order. |
| `GET` | `/api/v1/nba/requirements/{requirement_id}` | Bearer JWT | Any Active User | Path: `requirement_id` (UUID) | `NBARequirementOut` | **Working** | Returns requirement definition and evaluation rule key. |
| `POST` | `/api/v1/nba/requirements/{requirement_id}/evaluate` | Bearer JWT | HOD, ADMIN | Path: `requirement_id` (UUID)<br>Body: `EvaluationTriggerRequest`: academic_year_id, department, context (dict), notes | `RequirementEvaluationOut` (HTTP 201) | **Working (Requires client context)** | **CRITICAL INTEGRATION LIMITATION**: The endpoint executes `evaluate_requirement(req.evaluation_rule_key, body.context)`. It does NOT auto-aggregate context from the DB; the caller must supply the context dictionary. If empty, returns `WARNING` (missing keys). |
| `GET` | `/api/v1/nba/requirements/{requirement_id}/evaluations` | Bearer JWT | Any Active User | Path: `requirement_id` (UUID)<br>Query: `department` (Optional[str]), `academic_year_id` (Optional[UUID]), `limit` (default 20) | `List[RequirementEvaluationOut]` | **Working** | Immutable audit history ordered by `evaluated_at` descending. |

### 8. Evidence Documents, Storage & Linkage Endpoints

| Method | Endpoint | Auth | Roles | Request Body / Params | Response Structure | Actual Status | Dependencies & Limitations |
|---|---|---|---|---|---|---|---|
| `POST` | `/api/v1/documents/upload` | Bearer JWT | Any Active User | Form Multipart: `file` (UploadFile), Query: `academic_year_id` (UUID), `department` (str) | `DocumentUploadResponse` (HTTP 201): document_id, original_filename, file_size_bytes, mime_type, sha256_hash, is_duplicate, processing_status, message | **Working** | Magic-byte MIME detection (PDF, PNG, JPEG). Max 25 MB. Enqueues background text extraction and chunking. |
| `GET` | `/api/v1/documents/` | Bearer JWT | Any Active User (Self), HOD/Admin (All) | Query: `department`, `academic_year_id`, `processing_status`, `limit` | `List[DocumentOut]` | **Working** | Non-HOD/Admin restricted to their own uploads. Never leaks filesystem paths. |
| `GET` | `/api/v1/documents/{document_id}` | Bearer JWT | Uploader, HOD, Admin | Path: `document_id` (UUID) | `DocumentOut` | **Working** | Document metadata lookup. |
| `GET` | `/api/v1/documents/{document_id}/download` | Bearer JWT | Uploader, HOD, Admin | Path: `document_id` (UUID) | `StreamingResponse` (binary octet stream) with `Content-Disposition` | **Working** | Path traversal verified against storage root. Streams in 64 KB chunks. |
| `DELETE` | `/api/v1/documents/{document_id}` | Bearer JWT | HOD, ADMIN | Path: `document_id` (UUID) | `DocumentSoftDeleteOut`: document_id, is_deleted (True), message | **Working** | Sets `is_deleted = True`, preserves metadata. File retained for audit. |
| `GET` | `/api/v1/documents/{document_id}/history` | Bearer JWT | Uploader, HOD, Admin | Path: `document_id` (UUID) | `List[DocumentOut]` | **Working** | Traverses `parent_document_id` lineage to root and returns all versions. |
| `POST` | `/api/v1/documents/{document_id}/replace` | Bearer JWT | Uploader, HOD, Admin | Path: `document_id` (UUID)<br>Form Multipart: `file` (UploadFile) | `DocumentUploadResponse` (HTTP 201) | **Working** | Creates new version (`version = old.version + 1`), sets `old.is_current = False`. Enqueues background processing. |
| `POST` | `/api/v1/documents/requirements/{requirement_id}/evidence` | Bearer JWT | HOD, ADMIN | Path: `requirement_id` (UUID)<br>Body: `RequirementEvidenceLinkIn`: document_id, is_primary, relevance_note | `RequirementEvidenceOut` (HTTP 201) | **Working** | Associates document as evidence. Rejects duplicate links. Does NOT alter evaluation status. |
| `GET` | `/api/v1/documents/requirements/{requirement_id}/evidence` | Bearer JWT | Any Active User | Path: `requirement_id` (UUID) | `List[RequirementEvidenceOut]` | **Working** | Lists all documents linked to a requirement. |

### 9. RAG Retrieval & AI Advisory Analysis Endpoints

| Method | Endpoint | Auth | Roles | Request Body / Params | Response Structure | Actual Status | Dependencies & Limitations |
|---|---|---|---|---|---|---|---|
| `POST` | `/api/v1/analysis/retrieve` | Bearer JWT | Any Active User | `RAGQueryIn`: query (min 3 chars), top_k (1-20), department, academic_year_id, criterion_code | `RAGQueryOut`: query, results (`List[ChunkMatchOut]`), total, embedding_available | **Working** | Cosine similarity search on PostgreSQL (`<=>`); fallback scan on SQLite. Excludes soft-deleted docs. |
| `POST` | `/api/v1/analysis/ai-analysis` | Bearer JWT | HOD, ADMIN | `AIAnalysisTriggerIn`: requirement_id, academic_year_id, department, analysis_task, top_k_passages (1-10) | `AIAnalysisOut`: request_id, correlation_id, criterion_code, status, summary, findings, recommended_actions, confidence_score, limitations, execution_time_ms, error, `ai_drives_compliance=False` | **Working (Advisory)** | Retrieves RAG passages, invokes AI agent service via `agent_client.py`. Attaches qualitative summary to latest evaluation. Never overrides deterministic status. |

### 10. Digital Twin & Readiness Analytics Endpoints

| Method | Endpoint | Auth | Roles | Request Body / Params | Response Structure | Actual Status | Dependencies & Limitations |
|---|---|---|---|---|---|---|---|
| `GET` | `/api/v1/digital-twin/snapshot` | Bearer JWT | Any Active User | Query: `department` (min 2 chars), `academic_year_id` (Optional[UUID]), `criterion_code` (Optional[str]) | `DigitalTwinSnapshotResponse`: academic_year, academic_year_id, department, generated_at, overall (`OverallReadiness`), criteria (`List[CriterionReadinessAnalytics]`), data_completeness, open_gaps, overdue_actions, limitations | **Working** | Computes real-time readiness deterministically from active database records: `readiness_percentage = (passed_reqs / (total_reqs - na_reqs)) * 100`. |
| `GET` | `/api/v1/digital-twin/completeness` | Bearer JWT | Any Active User | Query: `department`, `academic_year_id` | `DataCompletenessSummary`: faculty_profiles_count, qualifications, publications, subjects, assignments, students, COs, CO-PO mappings, marks, attendance, uploaded_documents, validated_documents | **Working** | Queries table counts across all department entities. |
| `GET` | `/api/v1/digital-twin/criteria/{criterion_code}` | Bearer JWT | Any Active User | Path: `criterion_code` (e.g. "CRITERION_3")<br>Query: `department`, `academic_year_id` | `CriterionReadinessAnalytics`: total_requirements, passed, warning, failed, na, unevaluated, readiness_percentage, evidence_availability, requirements summary list | **Working** | Deep-dive analytics for a single criterion. |

### 11. Gap Analysis & Corrective Actions Endpoints

| Method | Endpoint | Auth | Roles | Request Body / Params | Response Structure | Actual Status | Dependencies & Limitations |
|---|---|---|---|---|---|---|---|
| `POST` | `/api/v1/gaps/generate` | Bearer JWT | HOD, ADMIN | `GapGenerateRequest`: academic_year_id, department, criterion_id (Optional[UUID]) | `GapGenerateResponse` (HTTP 201): academic_year_id, department, gaps_created, gaps_existing, total_open_gaps, details | **Working** | Scans latest evaluations: creates gaps for `FAIL` (High severity) and `WARNING` (Medium severity). Creates gaps for unevaluated items with no evidence (Low severity). Auto-resolves open gaps if latest evaluation is `PASS`. |
| `GET` | `/api/v1/gaps` | Bearer JWT | Any Active User | Query: `academic_year_id`, `department`, `criterion_id`, `status`, `severity`, `offset`, `limit` | `List[GapOut]` | **Working** | Filterable gap list. Includes nested list of corrective actions. |
| `POST` | `/api/v1/gaps` | Bearer JWT | HOD, ADMIN | `GapCreateRequest`: requirement_id, criterion_id, academic_year_id, department, title, description, severity, reason, recommended_action | `GapOut` (HTTP 201) | **Working** | Manual gap creation by management. |
| `GET` | `/api/v1/gaps/{gap_id}` | Bearer JWT | Any Active User | Path: `gap_id` (UUID) | `GapOut` | **Working** | Retrieves gap by ID with actions. |
| `PATCH` | `/api/v1/gaps/{gap_id}` | Bearer JWT | HOD, ADMIN | Path: `gap_id` (UUID)<br>Body: `GapUpdateRequest`: title, description, severity, status, reason, recommended_action | `GapOut` | **Working** | Modifies gap status or details. |
| `GET` | `/api/v1/gaps/actions/overdue` | Bearer JWT | Any Active User | Query: `department` (Optional[str]) | `List[CorrectiveActionOut]` | **Working** | Identifies actions where `status IN ('IDENTIFIED', 'IN_PROGRESS') AND due_date < NOW()`. |
| `POST` | `/api/v1/gaps/{gap_id}/actions` | Bearer JWT | Any Active User | Path: `gap_id` (UUID)<br>Body: `CorrectiveActionCreateRequest`: title, description, assigned_to_user_id, priority, due_date | `CorrectiveActionOut` (HTTP 201) | **Working** | Creates trackable corrective action. Assigned faculty or HOD/Admin. |
| `PATCH` | `/api/v1/gaps/actions/{action_id}` | Bearer JWT | Assignee or HOD/Admin | Path: `action_id` (UUID)<br>Body: `CorrectiveActionUpdateRequest`: title, description, assigned_to_user_id, priority, due_date, status, completion_notes | `CorrectiveActionOut` | **Working** | **Granular RBAC**: Faculty assignee can update status and completion notes; HOD/Admin can update all fields including reassignment. |

### 12. Reporting & Export Endpoints

| Method | Endpoint | Auth | Roles | Request Body / Params | Response Structure | Actual Status | Dependencies & Limitations |
|---|---|---|---|---|---|---|---|
| `GET` | `/api/v1/reports/excel` | Bearer JWT | Any Active User | Query: `department`, `academic_year_id` | Binary `.xlsx` stream (`Response`), MIME: `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` | **Working** | Generates 4-sheet workbook: Summary, Criteria Matrix, Gaps & Actions, Evidence Inventory. **Formula injection protection enabled** (prepends single quote to cells beginning with `=`, `+`, `-`, `@`, `\t`, `\r`). |
| `GET` | `/api/v1/reports/pdf` | Bearer JWT | Any Active User | Query: `department`, `academic_year_id` | Binary `.pdf` stream (`Response`), MIME: `application/pdf` | **Working** | Uses `reportlab` to compile executive summary, criteria breakdown tables, completeness audits, and disclaimers. |

### 13. In-App Persistent Notifications Endpoints

| Method | Endpoint | Auth | Roles | Request Body / Params | Response Structure | Actual Status | Dependencies & Limitations |
|---|---|---|---|---|---|---|---|
| `GET` | `/api/v1/notifications` | Bearer JWT | Any Active User | Query: `unread_only` (bool), `offset` (int), `limit` (int) | `NotificationListResponse`: unread_count, total_count, notifications (`List[NotificationOut]`) | **Working** | **Strict Recipient Isolation**: Users can query only their own notifications. |
| `PATCH` | `/api/v1/notifications/{notification_id}/read` | Bearer JWT | Any Active User | Path: `notification_id` (UUID) | `NotificationOut` | **Working** | Marks notification read. Fails with 404 if notification belongs to another user. |
| `POST` | `/api/v1/notifications/read-all` | Bearer JWT | Any Active User | None | `{"marked_read_count": int}` | **Working** | Batch marks all unread notifications for current user as read. |

### 14. System Backup & Restore Endpoints

| Method | Endpoint | Auth | Roles | Request Body / Params | Response Structure | Actual Status | Dependencies & Limitations |
|---|---|---|---|---|---|---|---|
| `POST` | `/api/v1/backups` | Bearer JWT | ADMIN | `BackupCreateRequest`: backup_type ("FULL", "DATA_ONLY", "DOCUMENTS_ONLY"), notes | `BackupRecordOut` (HTTP 201) | **Working** | Bundles DB state and uploaded documents into a zip archive with SHA-256 manifest. |
| `GET` | `/api/v1/backups` | Bearer JWT | ADMIN | None | `List[BackupRecordOut]` | **Working** | Lists all created system backups. |
| `POST` | `/api/v1/backups/{backup_identifier}/validate` | Bearer JWT | ADMIN | Path: `backup_identifier` (str) | `BackupValidationResponse`: is_valid, archive_exists, checksum_valid, security_checks_passed, errors | **Working** | Validates checksum, manifest, and executes directory traversal checks against zip entries. |
| `POST` | `/api/v1/backups/{backup_identifier}/restore` | Bearer JWT | ADMIN | Path: `backup_identifier` (str)<br>Body: `RestoreRequest`: dry_run (bool), confirm_destructive_acknowledged (bool), notes | `RestoreResponse`: backup_identifier, status, dry_run, message, inspected_files_count, errors | **Working** | Requires explicit `confirm_destructive_acknowledged=True` to execute real restore. |

### 15. Dedicated AI Microservice Endpoints (Port 8001)

These endpoints reside on the secondary AI service (`ai-service/main.py`). They are invoked by the backend HTTP client (`agent_client.py`) or can be probed directly:

| Method | Endpoint | Auth | Request Body | Response Structure | Agent Invoked | Limitations & Status |
|---|---|---|---|---|---|---|
| `GET` | `/` | None | None | `{"message": str, "status": "ok", "version": "2.0.0"}` | None | **Working** (Health check). |
| `POST` | `/criterion3/analyze` | None (Optional Bearer) | `CriterionRequest`: `{"data": {...}}` | `{"criterion": "Criterion 3", "analysis": str}` | Assessment, Student, Coordinator Agents | **Working with limitation**: Currently returns unstructured markdown narrative rather than structured JSON findings. |
| `POST` | `/criterion4/analyze` | None (Optional Bearer) | `CriterionRequest`: `{"data": {...}}` | `{"criterion": "Criterion 4", "analysis": str}` | Student Agent | **Working in AI service**; backend `agent_client.py` defaults to `None` (UNAVAILABLE) unless registered. |
| `POST` | `/criterion5/analyze` | None (Optional Bearer) | `CriterionRequest`: `{"data": {...}}` | `{"criterion": "Criterion 5", "analysis": str}` | Faculty Agent | **Working in AI service**; backend `agent_client.py` defaults to `None` (UNAVAILABLE) unless registered. |
| `POST` | `/criterion6/analyze` | None (Optional Bearer) | `CriterionRequest`: `{"data": {...}}` | `{"criterion": "Criterion 6", "analysis": str}` | Faculty Agent | **Working in AI service**; backend `agent_client.py` defaults to `None` (UNAVAILABLE) unless registered. |
| `POST` | `/compliance/analyze` | None (Optional Bearer) | `CriterionRequest`: `{"data": {...}}` | `{"analysis_type": "compliance", "analysis": str}` | Compliance Agent | **Working in AI service**. |
| `POST` | `/inspection/analyze` | None (Optional Bearer) | `CriterionRequest`: `{"data": {...}}` | `{"analysis_type": "inspection_readiness", "analysis": str}` | Inspection Agent | **Working in AI service**; outputs evaluator cockpit narrative. No dedicated backend route exists. |
| `POST` | `/report/generate` | None (Optional Bearer) | `CriterionRequest`: `{"data": {...}}` | `{"analysis_type": "report", "report": str}` | Report Agent | **Working in AI service**. |
| `POST` | `/document/query` | None (Optional Bearer) | `DocumentQueryRequest`: query, passages (list), criterion_filter, top_k | `{"answer": str, "citations": list}` | Document Agent | **Working in AI service**. Answers strictly grounded in supplied passages. |
| `POST` | `/document/extract` | None (Optional Bearer) | `EntityExtractionRequest`: document_text, target_criterion | `{"target_criterion": str, "extracted_entities": dict}` | Document Agent | **Working in AI service**. Extracts structured metadata from text. |

---

## Section C: Authentication, Authorization & RBAC Details

### 1. JWT Token Life Cycle & Cryptographic Scheme

- **Algorithm**: `HS256` symmetric signing.
- **Key Configuration**: Read from `JWT_SECRET_KEY` in environment variables.
- **Token Lifespan**: Configured via `ACCESS_TOKEN_EXPIRE_MINUTES` (defaults to 1,440 minutes / 24 hours in `config.py`; 480 minutes / 8 hours in `README.md`).
- **Token Payload Claims**:
  ```json
  {
    "sub": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
    "roles": ["FACULTY", "HOD"],
    "exp": 1731234567,
    "iat": 1731148167
  }
  ```
- **Authentication Scheme**: Standard HTTP Bearer header (`Authorization: Bearer <token>`).
- **Validation Flow (`app/api/deps.py`)**:
  1. Extracts token from `Authorization` header.
  2. Decodes token with `decode_access_token()`; catches `ExpiredSignatureError` (401) and `PyJWTError` (401).
  3. Parses `sub` into `uuid.UUID`.
  4. Queries `User` entity from database. If not found -> 401 Unauthorized.
  5. Validates `user.status == "ACTIVE"`. If status is `PENDING`, `REJECTED`, or `DISABLED` -> 403 Forbidden.

### 2. Role Matrix & Granular Permission Hierarchy

The system defines three formal roles in `UserRoleName`: `ADMIN`, `HOD`, and `FACULTY`. A user may hold multiple roles simultaneously (e.g. an HOD typically possesses both `HOD` and `FACULTY`).

| Functional Domain | Permitted Roles | Enforcement Mechanism |
|---|---|---|
| **Public Registration** | Unauthenticated | Public endpoint (`/auth/register`), assigns `PENDING` status. |
| **Login & Profile (`/me`)** | Any Active User | `get_current_user` dependency. |
| **Pending User Approvals** | `HOD`, `ADMIN` | `require_roles(HOD, ADMIN)` dependency. |
| **System Admin Settings & Roles** | `ADMIN` only | `require_roles(ADMIN)` dependency. |
| **Academic Year & Subject Creation**| `HOD`, `ADMIN` | `require_roles(HOD, ADMIN)` dependency. |
| **Faculty Subject Assignment** | `HOD`, `ADMIN` | `require_roles(HOD, ADMIN)` dependency. |
| **Curriculum Academic Record Writes**| `HOD`, Assigned `FACULTY` | `verify_subject_faculty_or_admin(..., require_write_permission=True)` |
| **Curriculum Academic Record Reads** | `HOD`, `ADMIN`, Assigned `FACULTY` | `verify_subject_faculty_or_admin(..., require_write_permission=False)` |
| **Faculty Achievement CRUD** | Profile Owner, `HOD`, `ADMIN` | `verify_faculty_owner_or_admin(faculty_id, user, db)` |
| **Evidence Document Upload** | Any Active User (own dept) | `get_current_user` + department check. |
| **Evidence Validation & Deletion** | `HOD`, `ADMIN` | `require_roles(HOD, ADMIN)` dependency. |
| **Evidence Linkage to Requirements**| `HOD`, `ADMIN` | `require_roles(HOD, ADMIN)` dependency. |
| **Deterministic Evaluation Trigger**| `HOD`, `ADMIN` | `require_roles(HOD, ADMIN)` dependency. |
| **Gap Generation & Manual Gaps** | `HOD`, `ADMIN` | `require_roles(HOD, ADMIN)` dependency. |
| **Corrective Action Modification** | Action Assignee (status/notes); `HOD`/`ADMIN` (all fields) | Ownership & role branching in `gap_service.py`. |
| **Notification Read/Query** | Isolated to Target User | `user_id == current_user.id` filter in DB queries. |
| **Backup Creation & Restoration** | `ADMIN` only | `require_roles(ADMIN)` dependency. |

### 3. Ownership & Subject-Level Access Controls

To protect faculty autonomy and academic integrity, the system implements row-level ownership checks:
- **Faculty Achievements**: An academic faculty member can only query, create, update, or soft-delete records belonging to their own `FacultyProfile.id`. HODs and Admins can view and manage any faculty record within the department.
- **Subject-Level Scoping**: A faculty member cannot manipulate student enrolments, course outcomes, assessment schemes, or marks for a subject unless an active record exists in `faculty_subject_assignments` linking `(subject_id, faculty_profile_id, is_active=True)`.

### 4. Administrator Academic Write Lockout

A notable security and institutional integrity rule is coded into `backend/app/api/deps.py`:
```python
if user.has_role(UserRoleName.ADMIN.value):
    if require_write_permission:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrators do not have academic data editing permissions for subjects. "
                   "Academic records must be managed by assigned faculty or the department HOD.",
        )
    return subject
```
**Impact on Frontend Development**: A user signed in exclusively as `ADMIN` cannot add Course Outcomes, create Assessment Schemes, record Student Marks, enter Attendance, or enrol students into subjects. The frontend UI must either disable these action buttons for pure Admins or inform the user that these tasks require HOD or Assigned Faculty credentials.

---

## Section D: Database Models & Entity-Relationship Schema

### 1. Entity Breakdown by Migration Domain

The database schema is managed via 5 Alembic migrations creating 21 tables:

| Domain | Tables | Primary Keys & Indexes | Foreign Keys & Cascades |
|---|---|---|---|
| **Auth & Users** | `users`<br>`roles`<br>`user_roles` | `users.id` (UUID)<br>`roles.id` (Integer)<br>`users.email` (Unique)<br>`roles.name` (Unique) | `user_roles.user_id` -> `users.id` (CASCADE)<br>`user_roles.role_id` -> `roles.id` (CASCADE) |
| **Faculty Profile**| `faculty_profiles` | `id` (UUID)<br>`faculty_id` (Unique)<br>`user_id` (Unique) | `user_id` -> `users.id` (CASCADE) |
| **Academic** | `academic_years`<br>`subjects`<br>`faculty_subject_assignments` | `academic_years.id` (UUID)<br>`academic_years.name` (Unique)<br>`subjects.id` (UUID)<br>Unique `(code, academic_year_id)` | `subjects.academic_year_id` -> `academic_years.id` (RESTRICT)<br>`faculty_subject_assignments.faculty_profile_id` -> `faculty_profiles.id` (CASCADE)<br>`faculty_subject_assignments.subject_id` -> `subjects.id` (CASCADE) |
| **Curriculum & Outcomes** | `students`<br>`subject_enrolments`<br>`program_outcomes`<br>`program_specific_outcomes`<br>`course_outcomes`<br>`co_po_mappings`<br>`co_pso_mappings`<br>`assessment_schemes`<br>`student_assessment_marks`<br>`attendance_records`<br>`micro_projects`<br>`feedback_surveys` | `students.usn` (Unique)<br>Unique `(student, subject, year)`<br>Unique `(co, po)`<br>Unique `(student, assessment)`<br>Unique `(student, subject, year)` | All academic entities maintain foreign key constraints linking to `subjects.id`, `students.id`, `academic_years.id`, with appropriate CASCADE or RESTRICT rules. |
| **Faculty Achievements** | `faculty_qualifications`<br>`faculty_experiences`<br>`faculty_certificates`<br>`faculty_publications`<br>`faculty_patents`<br>`faculty_trainings`<br>`faculty_projects`<br>`faculty_consultancies`<br>`faculty_contributions` | All tables: `id` (UUID)<br>Soft deletion index `is_deleted` | All tables: `faculty_profile_id` -> `faculty_profiles.id` (CASCADE) |
| **Phase 4 NBA & RAG** | `nba_criteria`<br>`nba_requirements`<br>`requirement_evaluations`<br>`documents`<br>`requirement_evidence`<br>`document_chunks` | `nba_criteria.code` (Unique)<br>`nba_requirements.code` (Unique)<br>`documents.stored_filename` (Unique)<br>`documents.sha256_hash` (Indexed)<br>`document_chunks.embedding` (Vector 384) | `nba_requirements.criterion_id` -> `nba_criteria.id` (CASCADE)<br>`requirement_evaluations.requirement_id` -> `nba_requirements.id` (CASCADE)<br>`requirement_evidence.requirement_id` -> `nba_requirements.id` (CASCADE)<br>`requirement_evidence.document_id` -> `documents.id` (CASCADE)<br>`document_chunks.document_id` -> `documents.id` (CASCADE) |
| **Phase 5 Digital Twin & Gaps** | `nba_gaps`<br>`nba_corrective_actions`<br>`notifications`<br>`system_backup_records` | `nba_gaps.id` (UUID)<br>`nba_corrective_actions.id` (UUID)<br>`notifications.id` (UUID)<br>`system_backup_records.backup_identifier` (Unique) | `nba_gaps.requirement_id` -> `nba_requirements.id`<br>`nba_corrective_actions.gap_id` -> `nba_gaps.id` (CASCADE)<br>`notifications.user_id` -> `users.id` (CASCADE) |

### 2. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    users ||--o{ user_roles : has
    roles ||--o{ user_roles : assigned
    users ||--o| faculty_profiles : owns
    academic_years ||--o{ subjects : contains
    academic_years ||--o{ students : enrolled_in
    faculty_profiles ||--o{ faculty_subject_assignments : teaches
    subjects ||--o{ faculty_subject_assignments : assigned_to

    faculty_profiles ||--o{ faculty_qualifications : possesses
    faculty_profiles ||--o{ faculty_experiences : has
    faculty_profiles ||--o{ faculty_certificates : earns
    faculty_profiles ||--o{ faculty_publications : authors
    faculty_profiles ||--o{ faculty_patents : files
    faculty_profiles ||--o{ faculty_trainings : attends
    faculty_profiles ||--o{ faculty_projects : conducts
    faculty_profiles ||--o{ faculty_consultancies : performs
    faculty_profiles ||--o{ faculty_contributions : contributes

    subjects ||--o{ course_outcomes : defines
    course_outcomes ||--o{ co_po_mappings : maps_to
    program_outcomes ||--o{ co_po_mappings : receives
    course_outcomes ||--o{ co_pso_mappings : maps_to
    program_specific_outcomes ||--o{ co_pso_mappings : receives

    subjects ||--o{ assessment_schemes : specifies
    students ||--o{ subject_enrolments : joins
    subjects ||--o{ subject_enrolments : includes
    students ||--o{ student_assessment_marks : scores
    assessment_schemes ||--o{ student_assessment_marks : graded_in

    nba_criteria ||--o{ nba_requirements : groups
    nba_requirements ||--o{ requirement_evaluations : evaluated_as
    documents ||--o{ requirement_evidence : provides
    nba_requirements ||--o{ requirement_evidence : substantiated_by
    documents ||--o{ document_chunks : parsed_into

    nba_requirements ||--o{ nba_gaps : flagged_by
    nba_gaps ||--o{ nba_corrective_actions : resolved_by
    users ||--o{ notifications : receives
```

### 3. pgvector Shim & SQLite Fallback Mechanism

In `backend/app/models/phase4.py`, the `_make_vector_column(384)` function implements a dialect-aware column descriptor:
- When connecting to **PostgreSQL**, it uses native `pgvector.sqlalchemy.Vector(384)`, enabling hardware-accelerated cosine distance queries (`DocumentChunk.embedding.cosine_distance(...)`).
- When running against **SQLite** (e.g. during pytest execution), it dynamically switches the column type to `sqlalchemy.JSON`, permitting in-memory testing without a live PostgreSQL instance.

---

## Section E: Frontend Integration Requirements

### 1. Pilot Scope (1 AIML Subject, 1 Faculty, 1 HOD)

As specified in project requirements, initial frontend testing is strictly constrained to:
- **Department**: Artificial Intelligence & Machine Learning (or Computer Science & Engineering).
- **Users**: 1 Head of Department (HOD) and 1 Academic Faculty Member.
- **Subject**: 1 AIML Subject (e.g. `AI601` - Artificial Intelligence & Machine Learning Fundamentals).
- **Expansion Readiness**: The frontend architecture must not hard-code single-subject or single-user views. Multi-tenancy, department filters, and dynamic academic year pickers must be native components.
- **No Data Preloading**: Do not assume any pre-existing Machine Learning Algorithms demo data. All testing data will be generated cleanly via frontend forms after UI deployment.

### 2. Form Payloads, Types & Validation Specifications

| Form / Component | Target API Endpoint | Frontend Validation Rules |
|---|---|---|
| **Faculty Registration Form** | `POST /api/v1/auth/register` | Email: valid format.<br>Password: min 8 characters.<br>Faculty ID: alphanumeric, 1-50 chars.<br>Name, Designation, Department: non-empty string. |
| **Login Form** | `POST /api/v1/auth/login` | Email & Password required.<br>Store Bearer token securely in HTTP/localStorage context. |
| **Academic Year Form** | `POST /api/v1/academic-years` | Name format: `YYYY-YY` (e.g. "2026-27").<br>Start Date < End Date. |
| **Subject Form** | `POST /api/v1/subjects` | Code: max 30 chars.<br>Semester: integer 1 to 10.<br>Credits: positive float (e.g. 3.0 or 4.0). |
| **Course Outcome Form** | `POST /api/v1/subjects/{id}/course-outcomes` | Code: `CO1`, `CO2`, etc.<br>Description: min 5 chars. |
| **CO-PO Mapping Matrix** | `POST /api/v1/course-outcomes/{id}/po-mappings` | Correlation Level select dropdown: 1 (Low), 2 (Medium), 3 (High). |
| **Assessment Marks Entry** | `POST /api/v1/subjects/{id}/marks` | Marks Obtained: float $\ge 0$ and $\le$ AssessmentScheme Max Marks.<br>Absent toggle (boolean). |
| **Document Upload Modal** | `POST /api/v1/documents/upload` | File formats: `.pdf`, `.png`, `.jpg`, `.jpeg`.<br>Size: $\le 25\text{ MB}$.<br>Academic Year and Department parameters. |
| **Evaluation Trigger Action**| `POST /api/v1/nba/requirements/{id}/evaluate` | Must send structured `context` payload. (See Section G for details). |
| **Corrective Action Modal** | `POST /api/v1/gaps/{id}/actions` | Title (min 3 chars), Description (min 5 chars), Priority (`HIGH`, `MEDIUM`, `LOW`), optional Due Date. |

### 3. CORS, Headers & Media Handling Requirements

- **CORS Allowed Origins**: Backend `config.py` allows `http://localhost:3000` and `http://localhost:5173`. Any frontend development server on port 5173 or 3000 is permitted without preflight blockage.
- **Request Headers**: All authenticated endpoints require `Authorization: Bearer <access_token>`.
- **File Uploads**: Must use `multipart/form-data`.
- **File Downloads**: Backend returns binary streams with `Content-Disposition: attachment; filename="..."`. Frontend must consume these as Blobs (`window.URL.createObjectURL(blob)`).

### 4. Deterministic Scoring Visualizations

- **Compliance Status Badges**: The frontend must render distinct badges for each deterministic status:
  - `PASS`: Green (Success)
  - `WARNING`: Amber (Warning / Attention Required)
  - `FAIL`: Red (Danger / Non-Compliant)
  - `NOT_APPLICABLE`: Gray (Secondary)
  - `NEEDS_RULE_CLARIFICATION`: Purple or Orange (Institutional Ambiguity)
- **Official NBA Disclaimers**: In compliance with backend specifications, the UI must display this persistent disclaimer beneath all readiness dials and percentage cards:
  > *"Readiness percentages and composite marks are computed by internal deterministic rules for self-assessment purposes. They do not constitute official NBA accreditation marks, which require formal committee inspection."*

---

## Section F: Existing Working Functionality

The read-only audit confirmed that the following modules are fully implemented, structurally sound, and tested with passing automated suites:

1. **Service Architecture & Configuration**:
   - Environment-driven settings with Pydantic v2.
   - Dual-probe health system (`/health` and `/health/db`).
   - CORS middleware configured for React/Vite development ports.
2. **User Authentication & RBAC**:
   - BCrypt password hashing and PyJWT token generation.
   - Public faculty registration with approval gating (`PENDING` -> `ACTIVE`).
   - HOD approval/rejection endpoints with transactional role assignment.
   - Comprehensive administrative user management endpoints.
3. **Curriculum & Academic Structure**:
   - Academic Year and Subject management with unique constraints.
   - Faculty subject assignments with duplicate prevention.
   - Students, Enrolments, Course Outcomes, Program Outcomes, and PSOs.
   - CO-PO and CO-PSO correlation mapping matrices (1, 2, 3).
   - Assessment Schemes (CIE-I, CIE-II, SEE) and student mark tracking with max mark constraints.
   - Student attendance logging with automatic percentage computation.
   - Micro-projects and stakeholder feedback survey collection.
4. **Faculty Career Achievement Layer**:
   - Comprehensive CRUD across 9 sub-domains: Qualifications, Experiences, Certificates (with version history), Publications, Patents, FDPs/Trainings, Research Projects, Consultancies, and Contributions.
   - Soft-deletion and auditing (`is_deleted`, `deleted_at`, `updated_by`) enforced everywhere.
5. **NBA Deterministic Evaluation Engine (2026 Tier-I Edition)**:
   - Criteria 3, 4, 5, and 6 rule sets in `app/business_rules/`.
   - Exact mathematical models for SFR ($S/TF$ across bands 15 to 25), FQI ($2.5 \times (10X + 4Y)/RF$), Cadre Proportion, Success Rate without backlogs, Academic Performance Indices, and R&D metrics.
   - Ambiguity resolution protocol returning `NEEDS_RULE_CLARIFICATION` for borderline values.
6. **Evidence Document Storage & Processing**:
   - Multipart file upload with binary magic-byte MIME validation (PDF, PNG, JPEG) and 25 MB limit.
   - SHA-256 deduplication and secure UUID disk storage preventing path traversal.
   - Streaming download endpoints preserving original file names.
   - Document version replacement with parent lineage tracking.
   - Background text extraction via `pypdf` and fallback OCR detection.
7. **Vector RAG Pipeline**:
   - Document chunking with recursive sliding window (600 chars, 100 overlap).
   - 384-dimensional embedding integration with PostgreSQL `pgvector` cosine similarity retrieval.
8. **Digital Twin & Department Readiness**:
   - Real-time aggregation of readiness snapshots across active DB entities.
   - Data completeness summary querying entity counts.
9. **Gap Analysis & Remediation Tracking**:
   - Automatic gap generation from `FAIL` and `WARNING` evaluations.
   - Corrective action assignment with priority, due date, and overdue detection.
   - Auto-resolution of gaps when a subsequent evaluation achieves `PASS`.
10. **Reports & Exports**:
    - Excel workbook generation (`.xlsx`) with formula injection sanitization.
    - PDF report generation (`.pdf`) via `reportlab`.
11. **Notifications & System Backups**:
    - Persistent in-app user-isolated notifications.
    - Full system backup archive creation (.zip) with SHA-256 checksums and restore dry-runs.

---

## Section G: Incomplete, Fragile or Unavailable Functionality

During deep inspection of backend code, several critical discrepancies, missing endpoints, and fragile implementations were detected:

### 1. Document Validation Status Cannot Be Modified via API (High Priority)
- **Finding**: In `backend/app/models/phase4.py`, the `Document` model includes `validation_status` (`PENDING_REVIEW`, `VALIDATED`, `REJECTED`), `validated_by_user_id`, and `validated_at`. The module docstring in `app/api/v1/documents.py` explicitly advertises: `Validate: HOD or ADMIN`.
- **Reality**: Inspecting `documents.py` reveals **NO endpoint exists** to update `validation_status`! There is no `PATCH /api/v1/documents/{id}/validate` or similar route.
- **Impact**: All documents remain permanently in `PENDING_REVIEW` unless modified directly in the database. Furthermore, in `digital_twin_service.py`, `validated_documents_count` will always report `0`.

### 2. Runtime Schema Bug in `criteria_context_service.py` (High Priority)
- **Finding**: `criteria_context_service.py` aggregates database records into context dictionaries for Criteria 5 and 6. In lines 181, 258, 264, 276, and 287, the queries write:
  ```python
  FacultyQualification.faculty_id.in_(faculty_ids)
  FacultyPublication.faculty_id.in_(faculty_ids)
  FacultyPatent.faculty_id.in_(faculty_ids)
  FacultyProject.faculty_id.in_(faculty_ids)
  FacultyConsultancy.faculty_id.in_(faculty_ids)
  ```
- **Reality**: Inspecting `app/models/faculty_data.py`, all faculty achievement models define the foreign key column as **`faculty_profile_id`**, NOT `faculty_id`!
- **Impact**: If `get_c5_context` or `get_c6_context` is executed in a department that contains faculty records, it will immediately crash with:
  `AttributeError: type object 'FacultyQualification' has no attribute 'faculty_id'`. (The existing test only passed because the test database was empty).

### 3. Evaluation Trigger Does Not Auto-Aggregate DB Context (High Priority)
- **Finding**: The endpoint `POST /api/v1/nba/requirements/{requirement_id}/evaluate` expects `body.context: dict[str, Any]`.
- **Reality**: The endpoint simply passes `body.context` to `evaluate_requirement(req.evaluation_rule_key, body.context)`. It does not invoke any context aggregator from the database.
- **Impact**: If the frontend triggers an evaluation with an empty body `{}` (which is intuitive for an automated evaluation trigger), the rule engine returns `status: "WARNING"` stating missing context keys. The frontend must either construct the entire mathematical context itself or a backend aggregator endpoint must be introduced.

### 4. `_CRITERION_ENDPOINTS` in `agent_client.py` Defaults C4, C5, C6 to None (Medium Priority)
- **Finding**: In `backend/app/services/agent_client.py`, lines 120-125:
  ```python
  _CRITERION_ENDPOINTS: dict[str, Optional[str]] = {
      "CRITERION_3": "/criterion3/analyze",
      "CRITERION_4": None,
      "CRITERION_5": None,
      "CRITERION_6": None,
  }
  ```
- **Reality**: Even though `ai-service/main.py` implements `/criterion4/analyze`, `/criterion5/analyze`, and `/criterion6/analyze`, calling `POST /api/v1/analysis/ai-analysis` for C4, C5, or C6 returns `status: "UNAVAILABLE"` by default, unless `enable_all_criteria_endpoints()` is called.

### 5. AI Service C3 Output is Unstructured Markdown Text (Medium Priority)
- **Finding**: When `agent_client.py` calls the AI Service at `/criterion3/analyze`, the AI service returns:
  `{"criterion": "Criterion 3", "analysis": "<long markdown text>"}`.
- **Reality**: Because this response is unstructured prose, `agent_client.py` wraps the entire string into a single fallback finding: `AgentFinding(category="OBSERVATION", description=raw_text)`. Structured citations and discrete finding cards are not available until the AI service returns a structured schema.

### 6. No Dedicated Virtual NBA Inspection Endpoint in Backend (High Priority)
- **Finding**: The AI service defines `/inspection/analyze` which calculates verification ratios and runs `run_virtual_inspection_audit`.
- **Reality**: There is no router in `backend/app/api/v1` exposing Virtual NBA Inspection directly to the frontend client. The frontend has access to `/digital-twin/snapshot`, but no endpoint that produces the formal `PASS`, `FAIL`, or `INCOMPLETE` inspection verdict based on configured criteria and verified evidence.

---

## Section H: Missing APIs That Frontend Development May Require

To deliver a polished and seamless user experience for the frontend application, the following endpoints are identified as missing from the backend and should be considered for implementation:

| Priority | Proposed Endpoint | Proposed Method | Description & Purpose |
|---|---|---|---|
| **Critical** | `/api/v1/documents/{document_id}/validate` | `PATCH` | Allows HOD or Admin to mark an evidence document as `VALIDATED` or `REJECTED`, updating `validated_by_user_id` and `validated_at`. Without this, documents cannot be officially verified. |
| **Critical** | `/api/v1/nba/requirements/{requirement_id}/evaluate-auto` | `POST` | Allows the frontend to trigger a requirement evaluation where the backend automatically queries the database, aggregates the context, and executes the deterministic rule. |
| **High** | `/api/v1/inspection/audit` | `POST` | Evaluates departmental readiness against configured requirements and produces a top-level virtual inspection verdict of strictly `PASS`, `FAIL`, or `INCOMPLETE`. |
| **High** | `/api/v1/curriculum/subjects/{subject_id}/marks/bulk` | `POST` | Enables spreadsheet-style bulk mark entry for an entire class roster in a single HTTP transaction rather than individual student requests. |
| **Medium** | `/api/v1/documents/requirements/{req_id}/evidence/{evidence_id}`| `DELETE` | Unlinks an evidence document from an NBA requirement. Currently, once linked via `POST`, evidence cannot be unlinked via API. |
| **Medium** | `/api/v1/curriculum/subjects/{subject_id}/attendance/bulk` | `POST` | Enables bulk attendance entry for all enrolled students in a subject. |
| **Low** | `/api/v1/curriculum/attainment/calculate` | `POST` | Calculates direct and indirect CO attainment percentages across CIE and SEE marks based on an institutional formula. |

---

## Section I: Recommended Frontend Integration Sequence

To ensure stable incremental development, the new frontend (to be created in `frontend/`) should be built and integrated in the following sequence:

```mermaid
flowchart TD
    Step1["Step 1: Core Shell, Auth & Role State<br>(Login, Session, Route Guards, /me)"]
    Step2["Step 2: Department Setup & Pilot Roster<br>(Academic Year, 1 AIML Subject, Faculty Profile)"]
    Step3["Step 3: Curriculum & Classroom Data Layer<br>(Student Enrolment, COs, Assessment Scheme, Marks)"]
    Step4["Step 4: Evidence Locker & Document Management<br>(Upload, Preview, Versioning, Requirement Linking)"]
    Step5["Step 5: Deterministic Evaluation & NBA Matrix<br>(Criteria 3-6 Tables, Status Badges, Scoring Visuals)"]
    Step6["Step 6: Digital Twin Cockpit & Virtual Inspection<br>(Readiness Snapshot, Evidence Dials, Completeness Audit)"]
    Step7["Step 7: Gap Management & Remediation<br>(Identified Gaps, Corrective Actions, Overdue Tracker)"]
    Step8["Step 8: AI Advisory Copilot & Grounded RAG<br>(Evidence Q&A, Advisory Summaries, Citations)"]
    Step9["Step 9: Governance, Reports & Export<br>(Excel Matrix, PDF Summary, User Notifications)"]

    Step1 --> Step2 --> Step3 --> Step4 --> Step5 --> Step6 --> Step7 --> Step8 --> Step9
```

### Detailed Phase Milestones:

1. **Step 1: Auth & Role Architecture**:
   - Establish Axios/Fetch HTTP interceptors with Bearer token injection.
   - Implement Login view (`/auth/login`) and Current User profile fetch (`/auth/me`).
   - Store role context (`ADMIN`, `HOD`, `FACULTY`).
   - Implement route guards handling `status != ACTIVE` and Admin academic write lockouts.
2. **Step 2: Pilot Scope Setup (1 Subject, 1 Faculty, 1 HOD)**:
   - Configure active Academic Year (`/academic-years`).
   - Verify HOD user and Faculty member profile (`/faculty/{id}/qualifications`, etc.).
   - Create single AIML test subject (`/subjects`) and assign the faculty member (`/subjects/{id}/assignments`).
3. **Step 3: Curriculum & Classroom Records**:
   - Enrol test students into the AIML subject.
   - Define Course Outcomes (CO1 to CO5) and map to Program Outcomes (POs).
   - Define Assessment Schemes (CIE-I, CIE-II, SEE) and record student marks and attendance.
4. **Step 4: Evidence Locker & Requirement Linking**:
   - Build file upload component (`/documents/upload`) with drag-and-drop and progress bar.
   - Implement document table with download streaming (`/documents/{id}/download`) and version replacement.
   - Build evidence linkage modal (`/documents/requirements/{id}/evidence`).
5. **Step 5: NBA Requirements & Deterministic Rules**:
   - Display Criteria C3, C4, C5, C6 requirement hierarchies (`/nba/criteria`, `/nba/criteria/{id}/requirements`).
   - Build evaluation trigger card and display evaluation history with status badges (`PASS`, `WARNING`, `FAIL`, `NEEDS_RULE_CLARIFICATION`).
6. **Step 6: Digital Twin Dashboard**:
   - Connect to `/digital-twin/snapshot` and `/digital-twin/completeness`.
   - Render department readiness score dial, category breakdown bars, and data completeness cards.
   - Render official disclaimer banner.
7. **Step 7: Gap Analysis & Remediation Workflow**:
   - Trigger gap generation (`/gaps/generate`) and display categorized gap list.
   - Implement Corrective Action drawer (`/gaps/{id}/actions`) with assignee selection, priority, and overdue indicators (`/gaps/actions/overdue`).
8. **Step 8: AI Advisory Copilot & Grounded RAG**:
   - Build semantic search interface (`/analysis/retrieve`) to query document chunks.
   - Implement advisory analysis card (`/analysis/ai-analysis`) clearly marking outputs as non-binding qualitative explanations.
9. **Step 9: Executive Reports & Notifications**:
   - Add one-click export buttons for Excel (`/reports/excel`) and PDF (`/reports/pdf`).
   - Implement in-app notification dropdown (`/notifications`) with mark-as-read actions.

---

## Executive Summary of Findings

1. **Backend Maturity**: The backend is a mature, well-architected FastAPI service with 247 passing automated tests, clear separation of concerns, and robust role-based access control.
2. **Deterministic Compliance Engine**: All numerical formulas for NBA Criteria 3, 4, 5, and 6 adhere strictly to the **NBA Manual for UG Engineering Tier-I (2026 Edition)**. The system guarantees that AI models never alter numeric scores or assign accreditation marks.
3. **Identified Blockers for Frontend Developers**:
   - **Document Validation**: There is currently no API endpoint to change a document's validation status from `PENDING_REVIEW` to `VALIDATED`.
   - **Evaluation Context**: The evaluation endpoint requires the client to supply the context dictionary; there is no auto-evaluating API that queries DB models directly.
   - **Admin Academic Write Restrictions**: Pure `ADMIN` users are explicitly forbidden with HTTP 403 from creating or editing course outcomes, marks, attendance, or enrolments. The frontend must guide users accordingly.
   - **Criteria Context Query Bug**: `criteria_context_service.py` uses incorrect foreign key attribute names (`faculty_id` instead of `faculty_profile_id`), which will throw `AttributeError` once faculty data is populated.
4. **Readiness for Frontend Build**: With these specific integration characteristics documented, the team can confidently begin clean-slate frontend development in `frontend/` without surprises or broken integration paths.

