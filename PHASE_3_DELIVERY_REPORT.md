# Phase 3 Delivery Report: Academic Calculations and Deterministic Criterion Evaluation

**System:** AI-Driven NBA Accreditation Readiness System (Virtual NBA Inspection Digital Twin)  
**Phase:** Phase 3 — Academic Calculations and Deterministic Criterion Evaluation  
**Status:** Completed & Programmatically Verified  
**Target Environment:** Frontend (`frontend/`) connecting to FastAPI Backend (`backend/app/`)  
**Design Identity:** Institutional Forest Green (`#185C4A`), Muted Teal (`#438F83`), Warm Neutral (`#F7F8F4`), Light Theme Only  
**Testing Scope:** Department of AIML • 1 Core Subject • Single Faculty • HOD Verification  

---

## 1. Executive Summary

Phase 3 implements the complete academic calculation suite and deterministic criterion evaluation workflow for the AI-Driven NBA Accreditation Readiness System. The system prioritizes **Criterion 3 (Course Outcomes and Program Outcomes, 120 Marks)** while establishing a shared evaluation architecture across **Criterion 4 (Students' Performance, 120 Marks)**, **Criterion 5 (Faculty Information, 100 Marks)**, and **Criterion 6 (Faculty Contributions, 120 Marks)**.

### Core Architectural Principles Maintained
1. **Zero Backend Modifications:** The FastAPI backend and Python business rule files (`criterion3_rules.py`, `criterion4_rules.py`, `criterion5_rules.py`, `criterion6_rules.py`, `readiness_rules.py`) remain completely untouched.
2. **Strict Determinism Without LLM Marking:** Numeric NBA marks are calculated deterministically in strict compliance with the NBA UG Tier-I Manual (2026 Edition). AI models are strictly barred from inventing marks, modifying threshold rules, or bypassing accreditation guardrails.
3. **No Fabricated Calculations or Fake Data:** When institutional calculation methodologies are unconfigured, or when student exit surveys are absent, the system displays official **`NEEDS_RULE_CLARIFICATION`** or **`INSUFFICIENT_DATA`** states rather than hallucinating passing scores.
4. **Rigorous RBAC (Faculty vs. HOD):** Faculty members can inspect data completeness, enter/correct marks, preview pre-flight checks, and review calculated attainments. Official evaluation execution (`POST /api/v1/nba/requirements/{id}/evaluate`) is strictly gated to authenticated **HOD** or **ADMIN** accounts.

---

## 2. Deliverables & File Changes Summary

| Category | File | Description |
| :--- | :--- | :--- |
| **Types** | [`frontend/src/types/evaluation.ts`](file:///c:/dev/AI-NBA-Readiness-System/frontend/src/types/evaluation.ts) | TypeScript contracts for `EvaluationTriggerRequest`, `RequirementEvaluationOut`, `COAttainmentRow`, `AttainmentSettings`, `RequirementPreflightCheck`, and `COPOMappingDetail`. |
| **Types** | [`frontend/src/types/evidence.ts`](file:///c:/dev/AI-NBA-Readiness-System/frontend/src/types/evidence.ts) | Extended with `FeedbackSurveyItem` and `FeedbackSurveyCreatePayload`. |
| **API Client** | [`frontend/src/lib/api/evaluation.ts`](file:///c:/dev/AI-NBA-Readiness-System/frontend/src/lib/api/evaluation.ts) | API client for `POST /api/v1/nba/requirements/{id}/evaluate` and `GET /api/v1/nba/requirements/{id}/evaluations`. |
| **API Client** | [`frontend/src/lib/api/curriculum.ts`](file:///c:/dev/AI-NBA-Readiness-System/frontend/src/lib/api/curriculum.ts) | Added `getFeedbackSurveysApi` and `recordFeedbackSurveyApi` endpoints. |
| **State & Calculations Hook** | [`frontend/src/hooks/useAcademicCalculations.ts`](file:///c:/dev/AI-NBA-Readiness-System/frontend/src/hooks/useAcademicCalculations.ts) | Central reactive hook aggregating subjects, COs, assessment schemes, student marks, attendances, POs/PSOs, mappings, exit surveys, and pre-flight evaluation checks. |
| **Calculation UI** | [`frontend/src/components/calculations/COAttainmentCalculator.tsx`](file:///c:/dev/AI-NBA-Readiness-System/frontend/src/components/calculations/COAttainmentCalculator.tsx) | Direct CO attainment calculation table, component weightage breakdown, and institutional threshold configuration modal. |
| **Calculation UI** | [`frontend/src/components/calculations/DirectAttainmentSection.tsx`](file:///c:/dev/AI-NBA-Readiness-System/frontend/src/components/calculations/DirectAttainmentSection.tsx) | Student marks KPI cards, pass/benchmark ratios, and marks distribution histogram using Recharts. |
| **Calculation UI** | [`frontend/src/components/calculations/IndirectAttainmentSection.tsx`](file:///c:/dev/AI-NBA-Readiness-System/frontend/src/components/calculations/IndirectAttainmentSection.tsx) | Course exit survey analysis with transparent `INSUFFICIENT_DATA / NOT CONFIGURED` guardrail handling. |
| **Calculation UI** | [`frontend/src/components/calculations/COPOAttainmentMatrix.tsx`](file:///c:/dev/AI-NBA-Readiness-System/frontend/src/components/calculations/COPOAttainmentMatrix.tsx) | 12 POs + 2 PSOs interactive correlation table (Levels 1, 2, 3, -) with clickable justification drawer. |
| **Calculation UI** | [`frontend/src/components/calculations/CriterionMetricsSection.tsx`](file:///c:/dev/AI-NBA-Readiness-System/frontend/src/components/calculations/CriterionMetricsSection.tsx) | Cohort progression, Student-Faculty Ratio (SFR), and Faculty Research contribution metric dashboards for C4, C5, and C6. |
| **Evaluation UI** | [`frontend/src/components/evaluation/RequirementEvaluationRunner.tsx`](file:///c:/dev/AI-NBA-Readiness-System/frontend/src/components/evaluation/RequirementEvaluationRunner.tsx) | Reusable pre-flight audit checklist, context JSON inspector, role-gated evaluation trigger, and execution runner. |
| **Evaluation UI** | [`frontend/src/components/evaluation/EvaluationResultCard.tsx`](file:///c:/dev/AI-NBA-Readiness-System/frontend/src/components/evaluation/EvaluationResultCard.tsx) | Visual display of attained marks, status badges, deterministic metric breakdowns, and audit limitation notes. |
| **Workspace Tab** | [`frontend/src/components/criteria/AcademicCalculationsTab.tsx`](file:///c:/dev/AI-NBA-Readiness-System/frontend/src/components/criteria/AcademicCalculationsTab.tsx) | Unified workspace tab integrated into Criterion 3, Criterion 4, Criterion 5, and Criterion 6 workspaces. |
| **Workspace Tab** | [`frontend/src/components/criteria/EvaluationHistoryTab.tsx`](file:///c:/dev/AI-NBA-Readiness-System/frontend/src/components/criteria/EvaluationHistoryTab.tsx) | Historical evaluation audit trail with side-by-side run comparison diff. |
| **Workspace Root** | [`frontend/src/components/criteria/CriterionWorkspace.tsx`](file:///c:/dev/AI-NBA-Readiness-System/frontend/src/components/criteria/CriterionWorkspace.tsx) | Integrated `calculations` tab navigation into the primary criterion workspace layout. |

---

## 3. Detailed Component & Workflow Architecture

### 3.1 C3 Academic Data Retrieval & Scope Management
- **Single AIML Subject Focus:** Testing scope is bounded to the logged-in faculty/HOD department (`AIML`) and selected subject. A subject selector dropdown allows inspecting active curriculum records while avoiding multi-department clutter.
- **Empty States Without Fabrication:** If no Course Outcomes, Assessment Schemes, or Student Marks have been entered, the interface renders explicit empty state cards with direct action buttons linking to manual entry forms in the Evidence Vault.
- **Reactive Data Aggregation:** All curriculum entities are loaded directly from backend REST endpoints (`/subjects`, `/subjects/{id}/course-outcomes`, `/subjects/{id}/assessment-schemes`, `/subjects/{id}/marks`, `/subjects/{id}/attendance`, `/feedback-surveys`).

### 3.2 CO Attainment Calculator & Institutional Rule Clarification Guardrail
- **Backend Rule Contract:** Backend rule `criterion3.co_attainment_tools` (REQ_3_7, 25 Marks) checks the context boolean `attainment_formula_configured`:
  - When `False`: The rule deterministically outputs `NEEDS_RULE_CLARIFICATION`:
    > *"NBA Tier-I requires each institution to configure and approve its specific direct and indirect CO attainment calculation methodology. Set attainment_formula_configured=True with verified institutional thresholds."*
- **Frontend Attainment Banner:**
  - Displays a prominent amber `NEEDS_RULE_CLARIFICATION` alert explaining why marks cannot be awarded arbitrarily without documented departmental approval.
  - HOD users are provided with a dedicated modal to review and ratify institutional benchmarks:
    - **Student Target Benchmark:** e.g., 60% marks in a component.
    - **Cohort Attainment Target:** e.g., 70% of students scoring above benchmark for Level 3.
    - **Component Weightings:** 80% Direct Assessment + 20% Indirect Assessment.
- **Attainment Level Scale (Tier-I Standard):**
  - **Level 3 (Substantial):** &ge; 70% of assessed students score at or above benchmark.
  - **Level 2 (Moderate):** 60% – 69.9% of assessed students score at or above benchmark.
  - **Level 1 (Slight):** 50% – 59.9% of assessed students score at or above benchmark.
  - **Level 0 (Unattained):** &lt; 50% of assessed students score at or above benchmark.

### 3.3 Direct and Indirect Attainment Analysis
- **Direct Attainment:**
  - Aggregates recorded student marks across CIE-I, CIE-II, and SEE schemes.
  - Displays unique students assessed, passing percentage (&ge; 40%), benchmark percentage (&ge; 60%), and a marks distribution histogram.
- **Indirect Attainment:**
  - Evaluates student exit surveys from `GET /api/v1/curriculum/feedback-surveys`.
  - When 0 surveys exist, the system renders an explicit `INSUFFICIENT DATA / NOT CONFIGURED` notice. It does not fabricate hypothetical 4-star ratings or assume indirect compliance.
- **Combined Attainment Formula:**
  - Explicitly displayed: $\text{Overall CO Attainment} = (w_{\text{direct}} \times \text{Level}_{\text{direct}}) + (w_{\text{indirect}} \times \text{Level}_{\text{indirect}})$.
  - Scaled to the 25-mark requirement maximum: $(\text{Level}_{\text{combined}} / 3.0) \times 25.0$.

### 3.4 CO-PO-PSO Articulation Matrix & Attainment Visualization
- **Matrix Dimension:** Rows = Course Outcomes (CO1..CO5); Columns = PO1 through PO12 + PSO1, PSO2.
- **Correlation Badges:**
  - Level 3 (Substantial): Forest Green (`#185C4A`) badge.
  - Level 2 (Moderate): Muted Teal (`#438F83`) badge.
  - Level 1 (Slight): Warm Amber (`#D99A35`) badge.
  - Level 0 (None): Neutral grey dash (`-`).
- **Interactive Click Inspection:** Clicking any cell opens a slide-over modal showing:
  - Course Outcome statement and Bloom's taxonomy level.
  - Program Outcome / PSO title and graduate attribute statement.
  - Correlation level and mapping rationale / justification recorded in the database.
- **PO Attainment Status (REQ_3_8, 25 Marks):** In accordance with backend rule `criterion3.po_pso_attainment`, numerical PO attainment is gated behind institutional methodology ratification.

### 3.5 Deterministic Evaluation Execution & Pre-Flight Check
- **Endpoint:** `POST /api/v1/nba/requirements/{id}/evaluate`
- **Payload Construction:** The frontend dynamically constructs the exact `context` dictionary expected by each rule:
  - `REQ_3_1` (`continuous_assessment`): `{"total_subjects": int, "subjects_with_cos": int}`
  - `REQ_3_COPO` (`copo_mapping_completeness`): `{"total_cos": int, "cos_with_po_map": int}`
  - `REQ_3_7` (`co_attainment_tools`): `{"attainment_formula_configured": bool, "attainment_score": float}`
  - `REQ_3_8` (`po_pso_attainment`): `{"attainment_formula_configured": bool, "attainment_score": float}`
  - Qualitative rubric rules (`REQ_3_2` to `REQ_3_6`): `{"reviewer_score": float}`
  - C4/C5/C6 rules: cohort intake, Student-Faculty Ratio parameters, research funding.
- **Pre-Flight Audit Checklist:**
  - Checks presence of linked evidence documents, academic inputs, and rule configuration status.
  - Context inspector allows viewing the raw JSON payload before submission.
- **Permission Enforcement:**
  - **Faculty:** Evaluate button is disabled with notice: *"HOD or Admin authorization required to trigger evaluation."*
  - **HOD:** Evaluate button is enabled. HOD can optionally attach audit notes before triggering the rule.

### 3.6 Evaluation History Audit Trail & Side-by-Side Comparison
- **Endpoint:** `GET /api/v1/nba/requirements/{id}/evaluations`
- **Features:**
  - Displays full evaluation history without fabrication.
  - Displays score attained, maximum score, evaluation mode (`DETERMINISTIC`), status badge, evaluator, and timestamp.
  - **Side-by-Side Comparison:** Users can click "Compare" on two historical runs to inspect score deltas, metric shifts, and limitation differences side by side.

### 3.7 Shared Framework for Criteria C4, C5, C6
- **C4 (Students' Performance, 120 Marks):** Enrolment ratio (REQ_4_1), graduation success rate (REQ_4_2), placement & higher education (REQ_4_6), and professional activities (REQ_4_7).
- **C5 (Faculty Information, 100 Marks):** Student-Faculty Ratio &le; 15:1 (REQ_5_1), Faculty Cadre Proportion (REQ_5_3), and Ph.D. qualification index (REQ_5_2).
- **C6 (Faculty Contributions, 120 Marks):** Indexed publications (REQ_6_2_1), sponsored research grants (REQ_6_2_3), and FDP participation (REQ_6_1_2_2).
- The same `RequirementEvaluationRunner` is reused across all criteria, ensuring architectural consistency.

---

## 4. Verification and Quality Assurance

The implementation was programmatically verified across the entire frontend workspace:

```bash
# 1. TypeScript Static Typecheck
cd frontend; npx tsc --noEmit
# Result: Exit code 0, 0 type errors.

# 2. ESLint Code Quality Verification
cd frontend; npm run lint
# Result: Exit code 0, 0 errors, 0 warnings.

# 3. Next.js Production Build & Static Page Generation
cd frontend; npm run build
# Result: Exit code 0.
# Compiled successfully in 7.5s
# All 13 routes prerendered as static content:
#   ○ /
#   ○ /_not-found
#   ○ /approvals
#   ○ /criteria/c3
#   ○ /criteria/c4
#   ○ /criteria/c5
#   ○ /criteria/c6
#   ○ /dashboard
#   ○ /login
#   ○ /notifications
#   ○ /profile
#   ○ /register
#   ○ /settings
```

---

## 5. Next Steps for Phase 4

With Phase 1 (Foundation & Layout), Phase 2 (Evidence Management & Extraction), and Phase 3 (Academic Calculations & Deterministic Evaluation) fully completed and verified, the foundation is ready for:

1. **Virtual NBA Inspection Engine (Phase 4):**
   - Mock peer-team evaluation round orchestration.
   - Aggregate criterion readiness scoring ($C_3, C_4, C_5, C_6$).
   - Generation of comprehensive virtual inspection audit reports (`PASS`, `WARNING`, `FAIL`).
2. **AI & RAG Synthesis Integration:**
   - Qualitative justification synthesis using backend RAG retrieval for qualitative rubrics (`REQ_3_2`, `REQ_3_5`, `REQ_3_6`).
   - Digital Twin gap analysis recommendations.

