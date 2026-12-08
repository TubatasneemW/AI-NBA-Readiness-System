# AI-Driven NBA Accreditation Readiness System
## Comprehensive Implementation Report: Criteria 4, 5, 6, C3 Surveys & Floating RAG Chatbot

**Generated Date**: November 11, 2026  
**Department**: Artificial Intelligence and Machine Learning (AIML)  
**Accreditation Framework**: NBA Tier-I Undergraduate Engineering Manual  
**Status**: Complete & Verified (261/261 Backend Tests Passing, Production Frontend Build Clean)

---

## 1. Executive Summary

This milestone successfully extends the **AI-Driven NBA Accreditation Readiness System** across all remaining Tier-I Core Criteria (Criteria 4, 5, and 6), completes the Course Exit Survey and Indirect Attainment pipeline for Criterion 3, and embeds a floating RAG-powered accreditation assistant chatbot accessible across the entire application.

### Key Accomplishments

1. **Criterion Alignment with Authoritative Database Schema**:
   - Replaced mismatched frontend subcriteria constants in `frontend/src/constants/criteria.ts` to strictly match the authoritative database seed definitions (`backend/app/db/seed_phase4.py`):
     - **Criterion 4**: 7 Requirements (`REQ_4_1` through `REQ_4_7`), totaling 120 marks.
     - **Criterion 5**: 5 Requirements (`REQ_5_1` through `REQ_5_5`), totaling 100 marks.
     - **Criterion 6**: 14 active requirements (`REQ_6_1_1` through `REQ_6_2_6`), totaling 120 marks.
2. **Criterion-Specific Calculations & Attainment Tabs**:
   - Developed three dedicated interactive calculation workspaces:
     - `C4CalculationsTab.tsx`: Interactive multi-year calculators for Enrolment Ratio, Success Rate without Backlogs, First/Second/Third Year Academic Performance Indices (API), Placement & Higher Studies, and Professional Activities.
     - `C5CalculationsTab.tsx`: Student-Faculty Ratio (SFR) bands, Faculty Qualification Index (FQI), Cadre Proportion (1:2:6), Visiting/Adjunct Faculty hours, and 4-year Faculty Retention scoring.
     - `C6CalculationsTab.tsx`: Research Publications (count + peer-reviewed quality), PhD scholars guided, Patents (granted/published/prototypes), Sponsored Research Grants (INR Lakhs), Consultancy Revenue, and Faculty Development & Student Innovation.
3. **Data Isolation & Parameterized Overview**:
   - Refactored `OverviewTab.tsx` from hardcoded C3 assumptions into a fully dynamic, criterion-agnostic component that accurately calculates readiness, max marks, subcriteria progress, and horizontal marks distribution charts for any criterion.
   - Updated `CriterionWorkspace.tsx` to conditionally render each criterion's own Calculations tab without leaking C3 data.
4. **C3 Indirect Attainment & Survey Management**:
   - Enhanced `IndirectAttainmentSection.tsx` with:
     - Interactive modal to record student course exit surveys, employer feedback, and alumni surveys (`POST /api/v1/curriculum/feedback-surveys`).
     - "Generate Sample Cohort" feature to seed realistic student responses for audit validation.
     - Dynamic calculation of combined Course Outcome attainment combining direct CIE/SEE scores and indirect exit surveys.
5. **Backend Auto-Context Endpoint**:
   - Exposed `GET /api/v1/nba/criteria/{criterion_code}/auto-context` to retrieve live aggregated database metrics for C3, C4, C5, and C6.
   - Enhanced `backend/app/services/criteria_context_service.py` to correctly query faculty qualifications, publications, patents, and projects (`faculty_profile_id` foreign keys).
6. **Floating RAG-Powered AI Chatbot**:
   - Created `backend/app/api/v1/chatbot.py` (`POST /api/v1/chatbot/query`) with verified NBA Tier-I manual knowledge base and source citations.
   - Created `frontend/src/components/chatbot/FloatingChatbot.tsx` with Forest Green styling (`#185C4A`), page context awareness, quick question chips, expandable source citations, and conversation history.
   - Mounted `FloatingChatbot` globally in `frontend/src/app/(dashboard)/layout.tsx`.

---

## 2. Criterion 4: Students' Performance (120 Marks)

### 2.1 Authoritative Requirements & Deterministic Formulas

| Code | Title | Marks | Statutory Formula | Deterministic Rule Key |
|---|---|---:|---|---|
| `REQ_4_1` | Enrolment Ratio (4.1) | 20 | $ER = \frac{N_1 + N_4}{N}$ averaged over 3 assessment years ($CAY, CAY_{m1}, CAY_{m2}$). Bands: $\ge 90\% \rightarrow 20, \ge 80\% \rightarrow 17, \ge 70\% \rightarrow 14, \ge 60\% \rightarrow 11, \ge 50\% \rightarrow 8, \ge 40\% \rightarrow 5$. | `criterion4.enrolment_ratio` |
| `REQ_4_2` | Success Rate without Backlogs (4.2) | 15 | $SR = \frac{B}{\max(A, N+N_2)} \times 100$. Score = $\min(1.5 \times \frac{\text{AvgSR}}{10}, 15.0)$. | `criterion4.success_rate` |
| `REQ_4_3` | Academic Performance (First Year) (4.3) | 10 | $API = \text{GPA} \times \frac{\text{Successful}}{\text{Appeared}}$. Score = $\min(API, 10.0)$. | `criterion4.first_year_api` |
| `REQ_4_4` | Academic Performance (Second Year) (4.4) | 10 | $API = \text{GPA} \times \frac{\text{Successful}}{\text{Appeared}}$. Score = $\min(API, 10.0)$. | `criterion4.second_year_api` |
| `REQ_4_5` | Academic Performance (Third Year) (4.5) | 10 | $API = \text{GPA} \times \frac{\text{Successful}}{\text{Appeared}}$. Score = $\min(API, 10.0)$. | `criterion4.third_year_api` |
| `REQ_4_6` | Placement and Higher Studies (4.6) | 30 | $P = \frac{X + Y + Z}{FS} \times 100$. Score = $\min(\frac{\text{AvgP}}{100} \times 30.0, 30.0)$. | `criterion4.placement_higher_studies` |
| `REQ_4_7` | Professional Activities (4.7) | 25 | Qualitative reviewer rubric evaluating IEEE/ACM student branches, national hackathons, and student publications. | `criterion4.professional_activities` |

### 2.2 Component Implementation
- **Source**: `frontend/src/components/criteria/C4CalculationsTab.tsx`
- **Subtabs**:
  1. `4.1 Enrolment Ratio`: Editable 3-year cohort table ($N, N_1, N_4$), real-time ER percentage and projected marks.
  2. `4.2 Success Rate`: Graduating batch cohort table ($A, B, N, N_2$), success rate calculation, and stipulated period tracking.
  3. `4.3 - 4.5 Academic Performance`: Multi-year API calculators for first, second, and third years with mean GPA inputs and pass-rate multipliers.
  4. `4.6 Placement`: Triple-category tracking ($X$ placed, $Y$ higher studies, $Z$ entrepreneurs) with institutional overlap policy toggle.
  5. `4.7 Professional Activities`: Rubric scoring slider with evidence notes.
  6. `Deterministic Evaluator`: Live evaluator executing backend rules and logging auditable evaluation snapshots.

---

## 3. Criterion 5: Faculty Information (100 Marks)

### 3.1 Authoritative Requirements & Deterministic Formulas

| Code | Title | Marks | Statutory Formula | Deterministic Rule Key |
|---|---|---:|---|---|
| `REQ_5_1` | Student-Faculty Ratio (5.1) | 30 | $SFR = \frac{S}{TF}$ averaged over 3 years. Bands: $<15.0 \rightarrow 30, <17.0 \rightarrow 27, <19.0 \rightarrow 24, <21.0 \rightarrow 21, <23.0 \rightarrow 18, <25.0 \rightarrow 15, \ge 25.0 \rightarrow 0$. | `criterion5.student_faculty_ratio` |
| `REQ_5_2` | Faculty Qualification Index (5.2) | 25 | $FQI = 2.5 \times \frac{10X + 4Y}{RF}$, where $RF = \frac{S}{20}$. Score = $\min(FQI, 25.0)$. | `criterion5.faculty_qualification_index` |
| `REQ_5_3` | Faculty Cadre Proportion (5.3) | 25 | Cadre ratio proportion against benchmark $1 : 2 : 6$ ($AF_1$ Professors, $AF_2$ Assoc. Profs, $AF_3$ Asst. Profs). | `criterion5.faculty_cadre_proportion` |
| `REQ_5_4` | Visiting/Adjunct/Emeritus Faculty (5.4) | 10 | 1 mark for approved institutional provision + up to 9 marks for cumulative delivered hours. | `criterion5.visiting_faculty` |
| `REQ_5_5` | Faculty Retention (5.5) | 10 | $FR = \frac{0A + 1B + 2C + 3D + 4E}{RF} \times 2.50$, where $E \ge 4$ years retained. Max 10.0 marks. | `criterion5.faculty_retention` |

### 3.2 Component Implementation
- **Source**: `frontend/src/components/criteria/C5CalculationsTab.tsx`
- **Subtabs**:
  1. `5.1 Student-Faculty Ratio`: 3-year student enrollment ($S$) vs regular faculty ($TF$) table with real-time SFR and compliance warning if $\ge 25:1$.
  2. `5.2 Faculty Qualification`: Breakdown of Ph.D. ($X$) and M.Tech/M.E. ($Y$) holders against required faculty strength ($RF$).
  3. `5.3 Cadre Proportion`: Visual comparison of actual faculty cadre vs Tier-I target proportions.
  4. `5.4 Visiting Faculty`: Provision existence checklist and 3-year teaching hour logs.
  5. `5.5 Faculty Retention`: 5-tier distribution ($A$ through $E$) calculating retention index.
  6. `Deterministic Evaluator`: Direct execution runner for all C5 requirements.

---

## 4. Criterion 6: Faculty Contributions (120 Marks)

### 4.1 Authoritative Requirements & Deterministic Formulas

| Code | Title | Marks | Statutory Formula | Deterministic Rule Key |
|---|---|---:|---|---|
| `REQ_6_1_1` | Professional Society Memberships (6.1.1) | 5 | Membership in IEEE, ACM, CSI, INNS, ISTE. | `criterion6.professional_memberships` |
| `REQ_6_1_2_1`| Resource Persons Invited (6.1.2.1) | 5 | Industry and academic experts invited per academic year. | `criterion6.resource_persons` |
| `REQ_6_1_2_2`| FDP/STTP Participation (6.1.2.2) | 5 | Faculty attendance in pedagogy/technical workshops ($\ge 5$ days). | `criterion6.fdp_participation` |
| `REQ_6_1_3` | MOOCs Developed (6.1.3) | 7 | Courses authored on NPTEL, Swayam, Coursera. | `criterion6.mooc_development` |
| `REQ_6_1_4` | MOOC Certification by Students (6.1.4) | 8 | Percentage of students completing certified MOOCs. | `criterion6.mooc_certification` |
| `REQ_6_1_5` | FDPs/STTPs Organized (6.1.5) | 10 | Training programs hosted by the department. | `criterion6.fdp_organized` |
| `REQ_6_1_6` | Student Innovation Support (6.1.6) | 10 | Incubation, hackathon mentorship, and student startup support. | `criterion6.student_innovation_support` |
| `REQ_6_1_7` | Industry Training for Students (6.1.7) | 10 | Percentage of students undergoing certified industrial training. | `criterion6.industry_training` |
| `REQ_6_2_1` | Research Publications (6.2.1) | 10 | 4 marks for SCI/Scopus count + 6 marks for citation and journal quality rubric. | `criterion6.research_publications` |
| `REQ_6_2_2` | PhD Students Guided (6.2.2) | 5 | 2 marks for enrolled scholars + 3 marks for awarded doctorates. | `criterion6.phd_students` |
| `REQ_6_2_3` | Patents and Prototypes (6.2.3) | 10 | 4 marks for granted patents, 3 marks for published patents, 3 marks for prototypes. | `criterion6.development_activities` |
| `REQ_6_2_4` | Sponsored Research Projects (6.2.4) | 15 | Cumulative funding grants received in INR Lakhs. | `criterion6.sponsored_research` |
| `REQ_6_2_5` | Consultancy Projects (6.2.5) | 15 | Commercial testing and corporate consultancy revenue in INR Lakhs. | `criterion6.consultancy_work` |
| `REQ_6_2_6` | Institutional Seed Money (6.2.6) | 5 | Internal research seed funds received (3M) and utilized (2M). | `criterion6.seed_money` |

### 4.2 Component Implementation
- **Source**: `frontend/src/components/criteria/C6CalculationsTab.tsx`
- **Subtabs**:
  1. `Research, Publications & IP (30M)`: Covers 6.2.1, 6.2.2, 6.2.3, and 6.2.6.
  2. `Grants & Consultancy (30M)`: Covers 6.2.4 and 6.2.5 with currency inputs in INR Lakhs.
  3. `Faculty Development & FDPs (27M)`: Covers 6.1.1, 6.1.2.1, 6.1.2.2, 6.1.3, and 6.1.5.
  4. `Student Innovation & Training (28M)`: Covers 6.1.4, 6.1.6, and 6.1.7.
  5. `Deterministic Evaluator`: Comprehensive batch runner for all 14 active C6 subcriteria.

---

## 5. Criterion 3 Indirect Attainment & Surveys

### 5.1 Architecture & Functionality
- **API Endpoints**:
  - `POST /api/v1/curriculum/feedback-surveys`: Records individual course exit surveys with rating (1.0 to 5.0), stakeholder type (`STUDENT`, `ALUMNI`, `EMPLOYER`), subject ID, and qualitative comments.
  - `GET /api/v1/curriculum/feedback-surveys`: Retrieves survey responses for subject and academic year (restricted to HOD and Admin to safeguard student privacy).
- **Frontend Component**: `frontend/src/components/calculations/IndirectAttainmentSection.tsx`
  - **Dynamic State**: When surveys are absent, presents the accreditation guardrail banner flagging indirect attainment as `INSUFFICIENT_DATA`.
  - **Record Survey Modal**: In-line modal allowing faculty/HOD to enter student exit ratings.
  - **Sample Cohort Generator**: "Generate Sample Cohort" button to seed standard 8-student exit survey responses with realistic ratings for validation.
  - **Combined Attainment Calculation**: Incorporates indirect attainment into `useAcademicCalculations.ts`:
    $$\text{Overall Attainment} = (w_{\text{direct}} \times \text{Direct Level}) + (w_{\text{indirect}} \times \text{Indirect Level})$$
    where default weights are 80% direct and 20% indirect.

---

## 6. Floating RAG-Powered AI Chatbot

### 6.1 Backend API Endpoint
- **Source**: `backend/app/api/v1/chatbot.py`
- **Route**: `POST /api/v1/chatbot/query`
- **Security**: Requires valid JWT token via `get_current_user`.
- **Knowledge Retrieval**:
  - Curated knowledge base indexing official NBA Tier-I Accreditation Manual clauses for Criteria 3, 4, 5, and 6.
  - Context-aware weighting: When queries originate from specific criterion pages (`criterion_context`), relevant clauses are given priority.
  - Returns structured `ChatQueryResponse` with answer text, source citations (manual title, clause number, excerpt), and echo context.

### 6.2 Frontend Floating Widget
- **Source**: `frontend/src/components/chatbot/FloatingChatbot.tsx`
- **Mount Point**: `frontend/src/app/(dashboard)/layout.tsx` (available across all dashboard routes).
- **Features**:
  - Fixed floating action button at `bottom-6 right-6 z-50` in Forest Green (`#185C4A`) with sparkle icon.
  - Responsive slide-over card (width 400px, height 580px) with backdrop blur and smooth animation.
  - Context indicator displaying current page context (e.g. `Context: Criterion 4: Students' Performance`).
  - Suggested question chips for instant guidance on enrolment ratios, SFR bands, CO formulas, and R&D requirements.
  - Expandable citations showing verified clauses from the NBA manual.
  - Conversation clearing and minimize controls.

---

## 7. Verification & Quality Assurance

### 7.1 Backend Test Suite
All 261 backend tests pass without errors:

```text
tests\test_academic.py ..................                                [  6%]
tests\test_auth.py .................                                     [ 13%]
tests\test_c4_c5_c6_chatbot.py ........                                  [ 16%]
tests\test_config.py ..........                                          [ 20%]
tests\test_curriculum.py ...............                                 [ 26%]
tests\test_dashboard_c3_enhancements.py .....                            [ 27%]
tests\test_faculty_data.py .............                                 [ 32%]
tests\test_health.py ..........                                          [ 36%]
tests\test_models_and_constraints.py .......                             [ 39%]
tests\test_nba_2026_rules.py ................................            [ 51%]
tests\test_phase4_agent_integration.py .........                         [ 55%]
tests\test_phase4_documents.py ...............                           [ 60%]
tests\test_phase4_processing_rag.py ............                         [ 65%]
tests\test_phase4_requirements.py ...........................            [ 75%]
tests\test_phase5_backup.py .......                                      [ 78%]
tests\test_phase5_digital_twin.py ......                                 [ 80%]
tests\test_phase5_gaps.py .....                                          [ 82%]
tests\test_phase5_notifications.py .....                                 [ 84%]
tests\test_phase5_reports.py .......                                     [ 87%]
tests\test_root.py ..........                                            [ 91%]
tests\test_security.py .........                                         [ 94%]
tests\test_users_and_roles.py ..............                             [100%]

==================== 261 passed in 111.34s ====================
```

### 7.2 Frontend Compilation & Production Build
- `npx tsc --noEmit`: 0 type errors.
- `next build`: Successfully compiled all 16 static and dynamic application routes including `/criteria/c3`, `/criteria/c4`, `/criteria/c5`, `/criteria/c6`, and `/dashboard`.

---

## 8. Conclusion

All deliverables specified in the Phase master implementation plan have been completed with full fidelity to the NBA Tier-I manual and the Forest Green design system. Data integrity is strictly maintained with zero fabrication, deterministic rule authority, and server-side RBAC enforcement.

