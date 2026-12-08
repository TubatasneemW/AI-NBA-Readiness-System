# AI & RAG Integration Report

**Project:** AI-Driven NBA Accreditation Readiness System  
**Subtitle:** A Digital Twin for Virtual NBA Inspection  
**Date:** 2026-11-09  

---

## 1. Architecture Overview

The AI and RAG (Retrieval-Augmented Generation) integration follows a **strict advisory-only architecture** where AI output informs human interpretation but **never drives compliance decisions**.

```
┌──────────────────────────────────────────────────┐
│           Frontend (Next.js)                     │
│  ┌─────────────────────────────────────────────┐ │
│  │  AIInspectionAssistant.tsx                  │ │
│  │  ┌─────────────────┐  ┌──────────────────┐ │ │
│  │  │ Evidence RAG     │  │ Qualitative AI   │ │ │
│  │  │ Search Tab       │  │ Synthesis Tab    │ │ │
│  │  └─────────────────┘  └──────────────────┘ │ │
│  └─────────────────────────────────────────────┘ │
│          │                      │                │
│          ▼                      ▼                │
│  POST /analysis/retrieve    POST /analysis/      │
│                             ai-analysis          │
└──────────────────────────────────────────────────┘
                    │
                    ▼
┌──────────────────────────────────────────────────┐
│           Backend (FastAPI)                      │
│  ┌─────────────────────────────────────────────┐ │
│  │  /api/v1/analysis.py                        │ │
│  │  ai_drives_compliance = False (HARDCODED)   │ │
│  │                                             │ │
│  │  retrieve → vector similarity search        │ │
│  │  ai-analysis → LLM synthesis + citations    │ │
│  └─────────────────────────────────────────────┘ │
│          │                      │                │
│          ▼                      ▼                │
│  document_chunks table     RequirementEvaluation │
│  (pgvector / JSON)         .ai_interpretation    │
│                            .ai_findings          │
│                            (advisory only)       │
└──────────────────────────────────────────────────┘
```

---

## 2. Backend Endpoints

### 2.1 RAG Retrieval: `POST /api/v1/analysis/retrieve`

**Purpose:** Semantic search across uploaded evidence document chunks.

| Field | Type | Description |
|---|---|---|
| `query` | string | Natural language search query |
| `top_k` | int (optional) | Number of top results to return (default: 5) |
| `department` | string (optional) | Filter by department |
| `academic_year_id` | string (optional) | Filter by academic year |
| `criterion_code` | string (optional) | Filter by criterion (C3, C4, C5, C6) |

**Response (`RAGQueryOut`):**
```json
{
  "query": "CO attainment survey methodology",
  "results": [
    {
      "chunk_id": "uuid",
      "document_id": "uuid",
      "document_name": "AIML301_Course_Handout.pdf",
      "page_number": 1,
      "section_heading": "Course Outcome Handout",
      "content": "Target attainment benchmark is ratified...",
      "similarity_score": 0.87
    }
  ],
  "total": 3,
  "embedding_available": true
}
```

**Fallback:** When the embedding model is offline or vector index is not populated, the frontend displays a graceful notice:  
*"Semantic embedding search is operating in local fallback mode."*

### 2.2 AI Analysis: `POST /api/v1/analysis/ai-analysis`

**Purpose:** Generate qualitative interpretation, observations, and recommendations for a specific requirement.

| Field | Type | Description |
|---|---|---|
| `requirement_id` | string | Target NBA requirement UUID |
| `academic_year_id` | string | Academic year scope |
| `department` | string | Department scope |
| `analysis_task` | string (optional) | Specific reviewer inquiry |
| `top_k_passages` | int (optional) | Number of passages to retrieve for context |

**Response (`AIAnalysisOut`):**
```json
{
  "request_id": "uuid",
  "correlation_id": "uuid",
  "criterion_code": "CRITERION_3",
  "status": "completed",
  "summary": "Advisory narrative summary...",
  "findings": [
    {
      "category": "Evidence",
      "title": "CO attainment documentation complete",
      "observation": "...",
      "severity": "LOW",
      "evidence_citations": ["doc_name.pdf p.3"],
      "recommendation": "..."
    }
  ],
  "recommended_actions": ["Upload indirect survey data"],
  "confidence_score": 0.85,
  "limitations": ["Limited to indexed documents only"],
  "execution_time_ms": 1240,
  "error": null,
  "ai_drives_compliance": false
}
```

---

## 3. Frontend Integration

### 3.1 Evidence RAG Search Tab

- **Search bar** with criterion filter (ALL / C3 / C4 / C5 / C6).
- **Suggested Questions** as clickable chips for common mock inspection queries.
- **Results display** with document name, page number, section heading, similarity score, and content excerpt.
- **Offline fallback** message when embeddings are not indexed.

### 3.2 Qualitative AI Synthesis Tab

- **Requirement selector** dropdown populated from backend criteria data.
- **Optional reviewer inquiry** text input for specific investigation tasks.
- **Results display** with:
  - Deterministic boundary guard showing `ai_drives_compliance = false`.
  - Advisory narrative summary.
  - Evidentiary findings with severity and citations.
  - Recommended faculty actions.
  - Model limitations disclosure.

---

## 4. Safety Boundaries

### 4.1 Backend Enforcement

| Control | Implementation |
|---|---|
| `ai_drives_compliance` | Hardcoded to `False` in `backend/app/api/v1/analysis.py` — cannot be set via API or configuration |
| AI interpretation storage | Written to `RequirementEvaluation.ai_interpretation` and `.ai_findings` as advisory context only |
| Status determination | Only the deterministic evaluation engine sets `RequirementEvaluation.status` |
| No marks manipulation | AI output never modifies `score_attained` or `max_score` |

### 4.2 Frontend Enforcement

| Control | Location |
|---|---|
| Statutory disclaimer banner | Top of `AIInspectionAssistant.tsx`: *"AI synthesis is strictly advisory..."* |
| Compliance guard display | AI Synthesis results show: *"ai_drives_compliance is strictly False"* |
| Summary modal disclaimer | `InspectionSummaryModal.tsx`: *"INTERNAL NBA READINESS ASSESSMENT — NOT AN OFFICIAL NBA ACCREDITATION RESULT."* |
| Tab labeling | Tab is explicitly labeled "Qualitative AI Synthesis" (not "AI Evaluation") |

---

## 5. Data Flow Integrity

```
Evidence Documents → Upload API → Document Storage → Text Extraction
     → Chunk Indexing → document_chunks table → Vector Embeddings

User Query → /analysis/retrieve → Chunk Similarity Search → Passages

User Request → /analysis/ai-analysis → RAG Context + LLM
     → Advisory Interpretation → Stored on RequirementEvaluation
     → NEVER modifies status, score_attained, or max_score
```

---

## 6. Verification Status

| Test | Status |
|---|---|
| Frontend API client type safety | ✅ TypeScript types match backend schemas |
| Frontend lint (0 errors) | ✅ Passed |
| Frontend build (all routes) | ✅ Passed including `/virtual-inspection` |
| Backend tests (247 tests) | ✅ All passing |
| `ai_drives_compliance` enforcement | ✅ Hardcoded `False` in source |
| Graceful offline fallback | ✅ RAG and AI synthesis handle errors with user-visible notices |

