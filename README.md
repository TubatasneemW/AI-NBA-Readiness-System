# AI-Driven NBA Accreditation Readiness System

An enterprise-grade, accreditation-compliance intelligence platform designed for higher education institutions undergoing **National Board of Accreditation (NBA)** review under the **Manual for UG Engineering Tier II (January 2025 Edition)** (with legacy Tier I 2026 rule compatibility preserved).

The system pairs a **deterministic Python rule-evaluation engine** with a **centralized pgvector RAG pipeline** and **eight specialized AI agents** to audit institutional data, evaluate compliance, highlight accreditation risks, and prepare auditable self-assessment reports (SAR).

---

## Architecture Overview

```
                          ┌──────────────────────────────────────┐
                          │         Web Frontend / Client        │
                          └──────────────────┬───────────────────┘
                                             │ HTTP REST / JWT
                                             ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                               FASTAPI BACKEND SERVICE                                  │
│                                                                                        │
│  ┌──────────────────────────┐   ┌─────────────────────────┐   ┌──────────────────────┐ │
│  │   Auth & RBAC (Deps)     │   │  Academic & Curriculum  │   │   Faculty Profiles   │ │
│  │  (ADMIN, HOD, FACULTY)   │   │  (CO-PO, Marks, Survey) │   │  & Research Records  │ │
│  └─────────────┬────────────┘   └────────────┬────────────┘   └──────────┬───────────┘ │
│                │                             │                           │             │
│                ▼                             ▼                           ▼             │
│  ┌──────────────────────────────────────────────────────────────────────────────────┐  │
│  │                 PostgreSQL Database with pgvector Extension                      │  │
│  │     Single Authoritative Store for Academic Data, Chunk Embeddings & Evidence     │  │
│  └───────────────────────────────────────────┬──────────────────────────────────────┘  │
│                                              │                                         │
│                ┌─────────────────────────────┴─────────────────────────────┐           │
│                ▼                                                           ▼           │
│  ┌───────────────────────────┐                           ┌───────────────────────────┐ │
│  │ Deterministic NBA Engine  │                           │ Database-Backed RAG       │ │
│  │ (Criteria 3, 4, 5, 6)     │                           │ (pgvector similarity)     │ │
│  │ Status: PASS, WARNING,    │                           │ Cosine Distance Search,   │ │
│  │ FAIL, NOT_APPLICABLE,     │                           │ Academic Year & Dept      │ │
│  │ NEEDS_RULE_CLARIFICATION  │                           │ Metadata Filters          │ │
│  └─────────────┬─────────────┘                           └─────────────┬─────────────┘ │
│                │                                                       │               │
│                │ Verified Metrics Dict                                 │ Passages      │
│                └─────────────────────────────┬─────────────────────────┘               │
└──────────────────────────────────────────────┼─────────────────────────────────────────┘
                                               │ HTTP JSON
                                               │ (Forward-Only Payload)
                                               ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                              FASTAPI AI SERVICE & AGENTS                               │
│                                                                                        │
│  ┌──────────────────────────────────────────────────────────────────────────────────┐  │
│  │  Privacy Layer (privacy_utils.py): Strips Phone, Email, PAN, Aadhaar, Bank PII   │  │
│  └───────────────────────────────────────────┬──────────────────────────────────────┘  │
│                                              │ Sanitized Context                       │
│                                              ▼                                         │
│  ┌──────────────────────────────────────────────────────────────────────────────────┐  │
│  │                             Specialized Agent Ensemble                           │  │
│  │  1. Assessment Agent (C3 Scheme)        5. Faculty Agent (C5 Roster & C6 R&D)    │  │
│  │  2. Student Agent (C4 Performance)      6. Compliance Agent (Cross-Criterion)    │  │
│  │  3. Coordinator Agent (C3 Synthesis)    7. Inspection Agent (Audit Readiness)    │  │
│  │  4. Document Agent (RAG Grounding)      8. Report Agent (Accreditation Report)   │  │
│  └───────────────────────────────────────────┬──────────────────────────────────────┘  │
│                                              │ Bounded Prompts (Advisory Only)         │
│                                              ▼                                         │
│  ┌──────────────────────────────────────────────────────────────────────────────────┐  │
│  │  Centralized Model Client (model_client.py) -> Groq API (openai/gpt-oss-20b)     │  │
│  │  ai_drives_compliance = False (AI explains and summarizes; NEVER alters scores)  │  │
│  └──────────────────────────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## Core System Principles

1. **Deterministic Python Source of Truth**: All numeric metrics, percentages, Student-Faculty Ratios (SFR), Faculty Qualification Indices (FQI), success rates, and accreditation marks are computed strictly by deterministic Python functions. AI models never invent, extrapolate, or alter numeric scores.
2. **Advisory Role for AI (`ai_drives_compliance=False`)**: The LLM analyzes and contextualizes verified facts, identifies qualitative evidence gaps, highlights inspection risks, and drafts explanatory audit narratives. It cannot overturn compliance evaluations.
3. **Single Authoritative Document Store (pgvector)**: The PostgreSQL database with `pgvector` is the sole source of truth for accreditation evidence documents, chunk embeddings (384 dimensions), and similarity retrieval. In-memory vector stores are prohibited from acting as secondary document registries.
4. **Ambiguity Resolution Protocol (`NEEDS_RULE_CLARIFICATION`)**: Where the official NBA 2026 Manual leaves formula boundaries, strict inequalities, or double-counting policies undefined (e.g., SFR exactly on band boundaries, funding gaps between ₹1L–₹2L), the system returns `NEEDS_RULE_CLARIFICATION` rather than fabricating arbitrary scores.
5. **Strict PII Minimization**: Prior to forwarding faculty or student rosters to the LLM, `privacy_utils.py` strips all personally identifiable information (phone numbers, personal emails, residential addresses, Aadhaar, PAN, banking details).

---

## NBA Criteria 3, 4, 5 & 6 (Tier II — January 2025 Edition)

| Criterion | Name | Max Marks | Primary Formulas / Requirements |
|---|---|---|---|
| **Criterion 3** | Course Outcomes & Program Outcomes | **120** | Continuous assessment (3.1: 10m), SEE question paper evaluation (3.2: 10m), Lab/workshop conduct (3.3: 10m), Industrial training/internship (3.4: 10m), Projects evaluation (3.5: 20m), Sustainable Development Goals (3.6: 10m), Direct/indirect CO attainment (3.7: 25m), PO/PSO attainment (3.8: 25m). Institutional attainment formula configuration supported. |
| **Criterion 4** | Students' Performance | **150** | Enrolment Ratio $ER = \frac{N_1+N_4}{N}$ averaged over 3 yrs (4.1: 20m); Success Rate without backlogs (4.2.1: 25m) & in stipulated period (4.2.2: 15m); Academic Performance in 3rd Year (4.3: 15m) & 2nd Year (4.4: 15m); Placement, Higher Studies & Entrepreneurship $40 \times \text{Mean}((X+Y+Z)/N)$ with overlap detection (4.5: 40m); Professional activities (4.6: 20m). |
| **Criterion 5** | Faculty Information & Contributions | **200** | Student-Faculty Ratio $SFR = \frac{S}{TF}$ Tier-II bands (5.1: 20m); Cadre Proportion (5.2: 20m); Faculty Qualification $FQ = 2.5 \times \frac{10X+4Y}{F}$ (5.3: 25m); Faculty Retention (5.4: 25m); Innovations in Teaching & Learning (5.5: 20m); FDP/STTP Participation (5.6: 15m); R&D — Publications, PhD, Sponsored Research, Consultancy (5.7: 30m); FPADS Appraisal (5.8: 30m); Visiting/Adjunct Faculty (5.9: 10m). |
| **Criterion 6** | Facilities & Technical Support | **80** | Laboratories, Equipment & Technical Manpower (6.1: 30m); Additional Facilities for Enhanced Learning (6.2: 25m); Laboratory Maintenance & Campus Ambience (6.3: 10m); Project Laboratory Facilities & Utilization (6.4: 5m); Safety Measures in Laboratories (6.5: 10m). |

---

## Specialized AI Agents Ensemble

All eight agents reside in `ai-service/app/agents/` and use `model_client.py` for bounded LLM generation via Groq:

1. **Assessment Agent (`assessment_agent.py`)**: Summarizes Criterion 3 assessment schemes, reports assessment-to-CO coverage, and flags missing rubric records.
2. **Student Agent (`student_agent.py`)**: Explains student academic performance, grade distributions, progression, and placement outcomes without recalculating metrics.
3. **Coordinator Agent (`coordinator_agent.py`)**: Synthesizes verified findings from the Assessment Agent and Student Agent into an auditable Criterion 3 narrative.
4. **Document Agent (`document_agent.py`)**: Answers user queries strictly grounded in passages pre-retrieved from the PostgreSQL/pgvector RAG store with page-level citations.
5. **Faculty Agent (`faculty_agent.py`)**: Explains faculty roster distribution (Criterion 5) and research contributions/patents/grants (Criterion 6) after PII stripping.
6. **Compliance Agent (`compliance_agent.py`)**: Cross-criterion audit agent analyzing system-wide gaps, unresolved threshold warnings, and pending documentation.
7. **Inspection Agent (`inspection_agent.py`)**: Simulates an on-site NBA Visiting Team chair review, evaluating institutional readiness and document verification status.
8. **Report Agent (`report_agent.py`)**: Compiles comprehensive institutional self-assessment reports (SAR) across all evaluated requirements.

---

## Installation & Setup

### Prerequisites

* **Python**: 3.11+ (tested on Python 3.11.9 / 3.12+)
* **Node.js**: 20+ (for the Next.js 16 / React 19 frontend)
* **PostgreSQL**: 14+ with `pgvector` (or use `start_local.py` with SQLite for local demos, or `docker compose up --build`)
* **Operating System**: Windows (PowerShell), macOS, or Linux
* **OCR (Optional)**: Tesseract 5.x for scanned document fallback

### 1. Backend Setup

```powershell
# Navigate to the backend directory
cd AI-NBA-Readiness-System\backend

# Create virtual environment (if not already created)
python -m venv .venv

# Activate virtual environment
.\.venv\Scripts\Activate.ps1

# Install backend dependencies
pip install --upgrade pip
pip install -r requirements.txt

# Seed NBA Criteria 3-6 requirements and accounts (PostgreSQL)
python -m app.db.seed
```

### 2. AI Service Setup

```powershell
# Navigate to the AI service directory
cd AI-NBA-Readiness-System\ai-service

# Install dependencies in dedicated venv (or backend venv)
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

### 3. Frontend Setup

```powershell
cd AI-NBA-Readiness-System\frontend
npm install
```

---

## Environment Variables Configuration

Copy `.env.example` or set the following in your deployment environment:

| Variable | Default Value | Purpose |
|---|---|---|
| `DATABASE_URL` | `postgresql+psycopg2://postgres:postgres@localhost:5432/nba_db` | Primary PostgreSQL database connection string |
| `TEST_DATABASE_URL` | `sqlite:///:memory:` | In-memory SQLite for instantaneous local test suites |
| `SECRET_KEY` | *(Set securely)* | JWT signature secret key |
| `ALGORITHM` | `HS256` | JWT encoding algorithm |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `480` | Access token lifespan (8 hours) |
| `AI_SERVICE_BASE_URL` | `http://localhost:8001` | URL of the running AI agent service |
| `AI_SERVICE_TIMEOUT_SECONDS` | `30.0` | HTTP request timeout for AI analysis requests |
| `GROQ_API_KEY` | *(Set securely)* | Groq Cloud API key for LLM inference |
| `GROQ_BASE_URL` | `https://api.groq.com/openai/v1` | Groq OpenAI-compatible API base URL |
| `GROQ_MODEL` | `qwen/qwen3.8-27b` | Production LLM model identifier |
| `MOCK_LLM` | `true` (local demo) / `false` (prod) | When `true`, returns mock responses without making external API calls |

---

## Running the Services

### Option A: Local Quickstart (SQLite + Mock LLM, No Docker/Postgres Required)

1. **Start AI Service (Port 8001)**:
   ```powershell
   cd AI-NBA-Readiness-System\ai-service
   $env:MOCK_LLM="true"
   .\.venv\Scripts\uvicorn.exe main:app --host 0.0.0.0 --port 8001
   ```
   * AI Service Health Check: `http://localhost:8001/`

2. **Start Backend Service (Port 8000)** (creates SQLite `nba_local.db`, seeds `hod@nba.edu` / `Hod@12345` and `faculty.aiml@college.edu` / `Password@123`):
   ```powershell
   cd AI-NBA-Readiness-System\backend
   .\.venv\Scripts\python.exe start_local.py
   ```
   * Interactive Swagger API Docs: `http://localhost:8000/docs`
   * OpenAPI JSON Specification: `http://localhost:8000/openapi.json`

3. **Start Frontend App (Port 3000)**:
   ```powershell
   cd AI-NBA-Readiness-System\frontend
   npm run dev
   ```
   * Web Dashboard: `http://localhost:3000`

### Option B: Docker Compose (PostgreSQL + pgvector, Backend, AI Service, Frontend)

```powershell
cd AI-NBA-Readiness-System
docker compose up --build
```

---

## Verification & Testing

The system includes comprehensive automated tests covering database models, authentication, role-based access control, document RAG pipelines, deterministic rules, ambiguity handlers, and agent mock evaluations.

### 1. Run Backend Rules & Test Suites

```powershell
cd AI-NBA-Readiness-System\backend
$env:DATABASE_URL="sqlite:///:memory:"
.\.venv\Scripts\pytest.exe tests/test_tier2_2025_rules.py tests/test_nba_2026_rules.py -v
```

To run the full backend suite (requires `psycopg` if `DATABASE_URL` is not overridden to SQLite):

```powershell
$env:DATABASE_URL="sqlite:///:memory:"
.\.venv\Scripts\pytest.exe -v
```

Test coverage breakdown:
* `tests/test_academic.py`: Academic year and subject management
* `tests/test_curriculum.py`: COs, CO-PO mappings, marks, and grade distributions
* `tests/test_faculty_data.py`: Faculty publications, patents, projects, and consultancies
* `tests/test_phase4_requirements.py`: NBA models, constraints, and idempotent seeding
* `tests/test_phase4_documents.py`: Multipart uploads, chunking, and validation lifecycle
* `tests/test_phase4_processing_rag.py`: Vector retrieval, cosine distance, and department filters
* `tests/test_phase4_agent_integration.py`: Agent contract, advisory enforcement, and unavailable handling
* `tests/test_phase5_digital_twin.py`: Simulation and hypothetical score adjustments
* `tests/test_phase5_gaps.py`: Evidence gap analysis and lifecycle management
* `tests/test_phase5_reports.py`: PDF, CSV, and summary report generation
* `tests/test_phase5_notifications.py`: Accreditation notification dispatching
* `tests/test_phase5_backup.py`: Database backup creation and manifest integrity
* `tests/test_tier2_2025_rules.py`: **9 tests** verifying Tier-II (January 2025) C4/C5 deterministic rules
* `tests/test_nba_2026_rules.py`: **32 tests** verifying deterministic rules, boundary ambiguities, context aggregators, and Tier-II seed totals

### 2. Run AI Service Agent Test Suite

```powershell
cd AI-NBA-Readiness-System\ai-service
$env:MOCK_LLM="true"
.\.venv\Scripts\pytest.exe tests/test_c3_workflow_collaboration.py tests/test_agents.py -v
```

### 3. Run Frontend Checks

```powershell
cd AI-NBA-Readiness-System\frontend
npx tsc --noEmit
npm run lint
npm run build
```

### 4. Verification Matrix

| Component | Status | Verification Details |
|---|---|---|
| **SQLite (Local / In-Memory)** | **VERIFIED** | Rules & seed tests (`9/9` Tier-II 2025 + `32/32` rules/seed tests) and local `start_local.py` server verified. |
| **Offline Mock LLM** | **VERIFIED** | 7-agent C3 workflow collaboration (`9/9`) and AI service endpoints verified with `MOCK_LLM=true`. |
| **Frontend (Next.js 16 / React 19)** | **VERIFIED** | TypeScript (`tsc --noEmit`), ESLint (`npm run lint`), and local dev server (`http://localhost:3000`) verified. |
| **NBA Tier-II 2025 Deterministic Rules** | **VERIFIED** | Criteria 3, 4, 5, 6 aligned with `seed_phase4.py` and `tier2_2025_rules.py`. |
| **Live PostgreSQL & pgvector** | **NOT VERIFIED** | Requires running PostgreSQL (`pgvector/pgvector:pg16` via Docker) and `psycopg[binary]`. |
| **Live Groq API** | **NOT VERIFIED** | Requires valid `GROQ_API_KEY` in `.env` with `MOCK_LLM=false` and network access. |

---

## Project Structure

```
AI-NBA-Readiness-System/
├── backend/
│   ├── app/
│   │   ├── api/v1/                   # FastAPI REST route handlers
│   │   ├── business_rules/           # Deterministic NBA calculation rules
│   │   │   ├── readiness_rules.py    # Rule registry & EvaluationResult dataclass
│   │   │   ├── tier2_2025_rules.py   # NBA Tier-II (Jan 2025) C3-C6 rules
│   │   │   ├── criterion3_rules.py   # CO-PO attainment & continuous assessment
│   │   │   ├── criterion4_rules.py   # ER, SR, API, placement
│   │   │   ├── criterion5_rules.py   # SFR, FQI, Cadre, retention
│   │   │   └── criterion6_rules.py   # Professional dev & R&D
│   │   ├── core/                     # Configuration, settings & security
│   │   ├── db/                       # SQLAlchemy session & seed scripts (seed_phase4.py)
│   │   ├── models/                   # ORM data models (academic, faculty, phase4, phase5, criteria_data)
│   │   └── services/                 # RAG, readiness, gap, digital twin, and context services
│   ├── tests/                        # Automated pytest unit & integration tests
│   ├── start_local.py                # One-command SQLite local dev launcher
│   ├── Dockerfile
│   └── requirements.txt              # Backend Python dependencies
├── ai-service/
│   ├── app/
│   │   ├── agents/                   # Eight specialized accreditation AI agents
│   │   ├── services/
│   │   │   ├── c3_workflow_orchestrator.py # 7-agent collaboration orchestrator
│   │   │   ├── metrics_service.py    # Deterministic analytics helper functions
│   │   │   └── model_client.py       # Centralized Groq API client with mock fallback
│   │   └── utils/
│   │       └── privacy_utils.py      # PII sanitization utilities
│   ├── tests/                        # Automated agent & workflow test suites
│   ├── main.py                       # AI Service FastAPI application entry point
│   ├── Dockerfile
│   └── requirements.txt              # AI Service dependencies
├── frontend/
│   ├── src/                          # Next.js 16 App Router pages, components & API clients
│   ├── Dockerfile
│   └── package.json                  # Frontend dependencies & scripts
├── docker-compose.yml                # Full-stack Docker orchestration (db, backend, ai-service, frontend)
├── nba_documents/                    # Working rulebook & official NBA manual
└── README.md                         # System documentation & architectural reference
```

---

## License & Compliance

Developed for institutional accreditation preparation following official National Board of Accreditation (NBA) guidelines. All calculated figures and criteria interpretations must be verified by the institutional Internal Quality Assurance Cell (IQAC) prior to official SAR submission.
