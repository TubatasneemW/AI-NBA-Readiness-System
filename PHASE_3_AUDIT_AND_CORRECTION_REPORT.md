# Phase 3 Audit and Correction Report

**Project:** AI-Driven NBA Accreditation Readiness System: A Digital Twin for Virtual NBA Inspection  
**Audit Target:** Phase 3 Implementation (Academic Calculations & Deterministic Criterion Evaluation)  
**Audit Conducted Against:**
1. NBA Manual for UG Engineering Tier I — 2026 Edition (Annexure VII, Criteria 3, 4, 5, 6)
2. FastAPI Backend Rule Engine (`criterion3_rules.py`, `criterion4_rules.py`, `criterion5_rules.py`, `criterion6_rules.py`, `readiness_rules.py`)
3. Data Aggregator Service (`backend/app/services/criteria_context_service.py`)
4. Seed Schema (`backend/app/db/seed_phase4.py`)
5. Frontend Implementation (`frontend/src/hooks/useAcademicCalculations.ts`, calculation components, and evaluation runner)

---

## 1. Audit Findings: Formula Applicability & Statutory vs. Institutional Policies

### 1.1 Course Outcome Attainment Formula (REQ_3_7, 25 Marks)
- **Previous Statement in Delivery Report:** The Phase 3 delivery report referenced Level 3 ($\ge 70\%$), Level 2 ($60-69\%$), Level 1 ($50-59\%$), a 60% student benchmark, and an 80% Direct / 20% Indirect combination as official NBA standards.
- **Audit Verification Against NBA Manual & Backend Rules:**
  - **Statutory Finding:** The official NBA Tier-I Manual does **not** hardcode a single statutory numerical percentage or fixed 80/20 ratio for all Indian institutions. Instead, NBA Tier-I Annexure VII explicitly requires each accredited engineering program to define, document, and ratify its **own institutional attainment benchmarks** and direct/indirect assessment formula.
  - **Backend Rule Contract:** Backend rule `criterion3.co_attainment_tools` explicitly checks `attainment_formula_configured: bool`.
    - If `False`: Evaluates to `NEEDS_RULE_CLARIFICATION` with message: *"NBA Tier-I requires each institution to configure and approve its specific direct and indirect CO attainment calculation methodology. Set attainment_formula_configured=True with verified institutional thresholds."*
  - **Required Correction:**
    - The 60% mark target, 70% cohort benchmark, and 80/20 weightages must be labeled strictly as **"Institutional / Departmental Attainment Policy Parameters"**, **not** statutory universal NBA mandates.
    - When unconfigured, the system must not assign marks or pass status; it must remain in `NEEDS_RULE_CLARIFICATION`.

### 1.2 Program Outcome and PSO Attainment (REQ_3_8, 25 Marks)
- **Backend Rule Contract:** Backend rule `criterion3.po_pso_attainment` similarly gates numerical PO attainment on `attainment_formula_configured: bool`.
- **Audit Finding:** Without approved institutional target levels, numerical PO attainment cannot be declared. The CO-PO correlation matrix (Levels 1, 2, 3) reflects qualitative curriculum mapping completeness, but final numerical attainment calculation strictly requires the ratified institutional benchmark.

### 1.3 Criterion 4: Students' Performance (120 Marks)
- **Rule Definitions & Schemas in `criterion4_rules.py`:**
  - `REQ_4_1` (`criterion4.enrolment_ratio`, 20 marks): Expects `{"years": [{"N1": int, "N4": int, "N": int}]}`. Bands: $\ge 90\% \to 20$, $\ge 80\% \to 17$, $\ge 70\% \to 14$, $\ge 60\% \to 11$, $\ge 50\% \to 8$, $\ge 40\% \to 5$, else $0$.
  - `REQ_4_2` (`criterion4.success_rate`, 15 marks): Expects `{"batches": [{"A": int, "B": int, "N": int, "N2": int}]}` where $A$ = completed without backlogs, $B$ = appeared, $N$ = sanctioned intake, $N_2$ = lateral entry.
  - `REQ_4_3`, `REQ_4_4`, `REQ_4_5` (`criterion4.first_year_api`, `second_year_api`, `third_year_api`, 10 marks each): Expects `{"mean_cgpa": float}` or API.
  - `REQ_4_6` (`criterion4.placement_higher_studies`, 30 marks): Expects `{"overlap_policy_configured": bool, "years": [{"X": int, "Y": int, "Z": int, "FS": int, "N": int, "N2": int}]}`.
    - **Guardrail:** If `overlap_policy_configured` is `False`, returns `NEEDS_RULE_CLARIFICATION` to avoid double-counting students in both placement and higher education.
  - `REQ_4_7` (`criterion4.professional_activities`, 25 marks): Expects `{"reviewer_score": float}` (Qualitative rubric).

### 1.4 Criterion 5: Faculty Information (100 Marks)
- **Rule Definitions & Schemas in `criterion5_rules.py`:**
  - `REQ_5_1` (`criterion5.student_faculty_ratio`, 30 marks): Expects `{"years": [{"S": int, "TF": int}]}`.
    - **Strict Boundary Guardrail:** If SFR is an exact integer boundary (e.g. exactly 15.0, 17.0, 19.0, 21.0, 23.0, 25.0), the backend rule returns `NEEDS_RULE_CLARIFICATION` because the manual defines strict inequalities ($<15, <17$).
    - If SFR $> 25$, rule evaluates to `FAIL` (0.0 marks).
  - `REQ_5_2` (`criterion5.faculty_qualification_index`, 25 marks): Expects `{"X": int, "Y": int, "S": int}` where $X = \text{PhD faculty}$, $Y = \text{MTech faculty}$, $S = \text{students}$, required faculty $RF = S/20$. Formula: $\text{FQI} = 2.5 \times \frac{10X + 4Y}{RF}$, capped at 25.0.
  - `REQ_5_3` (`criterion5.faculty_cadre_proportion`, 25 marks): Expects `{"AF1": int, "AF2": int, "AF3": int, "S": int}` where AF1 = Professors, AF2 = Assoc. Professors, AF3 = Asst. Professors.
    - **Zero Cadre Guardrail:** If AF1 = 0 and AF2 = 0, score is strictly 0.0 (`FAIL`).
  - `REQ_5_5` (`criterion5.faculty_retention`, 10 marks): Expects `{"boundary_resolved": bool, "A": int, "B": int, "C": int, "D": int, "E": int, "S": int}`. If `boundary_resolved` is False, returns `NEEDS_RULE_CLARIFICATION`.

### 1.5 Criterion 6: Faculty Contributions (120 Marks)
- **Rule Definitions & Schemas in `criterion6_rules.py`:**
  - `REQ_6_1_1` (`criterion6.professional_memberships`, 5 marks): Expects `{"reviewer_score": float}`.
  - `REQ_6_1_2_1` (`criterion6.resource_persons`, 5 marks): Expects `{"yearly_count": list[int]}`. If average is exactly 2.0 or 3.0, returns `NEEDS_RULE_CLARIFICATION`.
  - `REQ_6_1_5` (`criterion6.fdp_organized`, 10 marks): Expects `{"programs": [{"duration_days": int, "year": int}]}`. Programs with duration $< 5$ days are strictly excluded by the Python filter.
  - `REQ_6_2_3` (`criterion6.sponsored_research`, 20 marks): Expects `{"total_grant_lakhs": float, "boundary_resolved": bool}`.

---

## 2. API Contract Verification: `POST /api/v1/nba/requirements/{id}/evaluate`

- **Endpoint:** `POST /api/v1/nba/requirements/{id}/evaluate`
- **Request Body:**
  ```json
  {
    "academic_year_id": "UUID",
    "department": "AIML",
    "context": {
      /* Rule-specific key-values */
    },
    "notes": "Optional audit notes"
  }
  ```
- **Backend RBAC Verification:**
  - In `backend/app/api/v1/requirements.py`, line 140:
    ```python
    current_user=Depends(require_roles(UserRoleName.HOD.value, UserRoleName.ADMIN.value))
    ```
  - **Faculty Authorization Test:** If an authenticated faculty user invokes this endpoint, FastAPI strictly responds with `HTTP 403 Forbidden` (`{"detail": "Insufficient permissions. Required role: HOD or ADMIN"}`).
  - **HOD Authorization Test:** When called by an authenticated HOD, the endpoint calls `evaluate_requirement(req.evaluation_rule_key, body.context)`, records a persistent row in `requirement_evaluations`, and returns HTTP 201 with full evaluation output.

---

## 3. Evaluation History Verification: `GET /api/v1/nba/requirements/{id}/evaluations`

- **Endpoint:** `GET /api/v1/nba/requirements/{id}/evaluations?academic_year_id={id}&department={dept}&limit=20`
- **Authentication:** Any authenticated user (Faculty, HOD, Admin) can read history.
- **Persistence Verification:** Returns real stored records from `requirement_evaluations` sorted by `evaluated_at DESC`. No historical records are fabricated or faked in the frontend.

---

## 4. Frontend Corrections Applied

1. **Attainment Label Clarification:**
   - Updated attainment calculator headings and configuration modals to clearly state: *"Institutional Attainment Policy (Institution-Specific Implementation of NBA UG Tier-I Annexure VII Guidelines)"*.
   - Clearly distinguished statutory manual guidelines from internal departmental benchmarks (60% student benchmark, 70% Level 3 target, 80/20 weights).
2. **Context Payload Alignment in `useAcademicCalculations.ts`:**
   - Ensured `buildPreflightCheck` constructs context dictionaries matching the exact keys required by `criterion4_rules.py` (`batches`, `overlap_policy_configured`), `criterion5_rules.py` (`AF1`, `AF2`, `AF3`, `boundary_resolved`), and `criterion6_rules.py` (`boundary_resolved`, `programs`).
3. **Empty Data Guardrails:**
   - Ensured zero student exit surveys strictly trigger `INSUFFICIENT_DATA / NOT CONFIGURED` rather than calculating simulated indirect scores.
   - Guarded against unconfigured formulas by showing `NEEDS_RULE_CLARIFICATION`.

