# Dummy Data & Testing Report

**Project:** AI-Driven NBA Accreditation Readiness System  
**Subtitle:** A Digital Twin for Virtual NBA Inspection  
**Date:** 2026-11-09  

---

## 1. Fresh Dummy Data Specification

### 1.1 Scope Compliance

| Rule | Status |
|---|---|
| Department: AIML | ✅ |
| One AIML subject (NOT "Machine Learning Algorithms") | ✅ AIML-301: Deep Learning & Neural Networks |
| One Faculty member | ✅ Dr. Priya Raman (priya.raman@aiml.college.edu) |
| One HOD | ✅ Dr. K. Suresh (hod.aiml@college.edu) |
| No reuse of existing ML Algorithms dataset | ✅ Completely fresh data |
| All records marked as TEST DATA | ✅ Evidence PDFs contain `[TEST DATA - MOCK NBA INSPECTION]` |
| Reusable architecture for multi-subject expansion | ✅ All models are generic, linked by `subject_id` and `department` |

### 1.2 Seed Script

**Location:** `backend/scripts/seed_fresh_dummy_data.py`  
**Execution:** `python scripts/seed_fresh_dummy_data.py`  
**Database:** Works with both SQLite (`sqlite:///./nba_readiness.db`) and PostgreSQL.  
**Idempotent:** Yes — safe to run multiple times without duplicating data.

---

## 2. Seeded Data Inventory

### 2.1 Users & Authentication

| User | Email | Password | Roles | Faculty ID |
|---|---|---|---|---|
| Dr. Priya Raman | `priya.raman@aiml.college.edu` | `Password@123` | FACULTY | AIML-FAC-014 |
| Dr. K. Suresh | `hod.aiml@college.edu` | `Password@123` | HOD, FACULTY | AIML-HOD-001 |

### 2.2 Academic Data

| Entity | Count | Details |
|---|---|---|
| Academic Year | 1 | 2026-2027 (active) |
| Subject | 1 | AIML-301: Deep Learning & Neural Networks (Sem 5, Credits 4.0) |
| Course Outcomes | 5 | CO1–CO5 covering DNN fundamentals through ethical AI deployment |
| Program Outcomes | 12 | PO1–PO12 as per NBA Graduate Attributes |
| Program-Specific Outcomes | 2 | PSO1 (AI Model Engineering), PSO2 (Autonomous Systems) |
| CO-PO Mappings | 18 | Realistic 1/2/3 correlation levels |
| CO-PSO Mappings | 9 | Realistic correlation levels |
| Assessment Schemes | 3 | CIE-I (50M, 20%), CIE-II (50M, 20%), SEE (100M, 60%) |
| Students | 60 | USNs 1MS24AI001–1MS24AI060, Semester 5 |
| Subject Enrolments | 60 | All students enrolled in AIML-301 |
| Student Assessment Marks | 180 | 60 students × 3 assessments with realistic distributions |
| Attendance Records | 60 | 48 classes held, 77%–98% attendance range |

### 2.3 Assessment Mark Distribution

- **Deterministic seed:** `random.seed(42)` for reproducible marks.
- **Performance split:** ~83% high performers (scoring ≥60% benchmark), ~17% below threshold.
- **CIE-I marks:** High: 31.0–48.0/50; Low: 18.0–28.0/50.
- **CIE-II marks:** High: 32.0–49.0/50; Low: 20.0–29.0/50.
- **SEE marks:** High: 62.0–96.0/100; Low: 40.0–58.0/100.

### 2.4 Faculty Profile Data

| Data | Value |
|---|---|
| Qualification | Ph.D. in CS&E, IISc Bangalore (2018, Distinction) |
| Publication | "Robust Deep Attention Networks for Medical Image Segmentation" — IEEE TMI, SCI Q1 |
| Designation | Associate Professor |
| Department | AIML |

### 2.5 Evidence Documents

| # | Filename | Linked Requirements | Section |
|---|---|---|---|
| 1 | `AIML301_Course_Handout_and_CO_Syllabus.pdf` | REQ_3_1, REQ_3_7 | Course Outcome Handout & Assessment Policies |
| 2 | `AIML301_CIE_SEE_Question_Paper_Rubrics.pdf` | REQ_3_2 | Question Paper Evaluation and Moderation |
| 3 | `AIML301_Lab_Manual_and_Project_Rubrics.pdf` | REQ_3_3, REQ_3_5 | Laboratory Conduct and Project Evaluation |
| 4 | `AIML_Department_Student_Placement_HigherEd_2026.pdf` | REQ_4_1 | Criterion 4: Students' Placement and Higher Studies |
| 5 | `AIML_Faculty_Cadre_PhD_Publications_Register.pdf` | REQ_5_1, REQ_6_1 | Criterion 5 & 6: Faculty Cadre and R&D Output |

All documents:
- Stored as files in `documents/uploads/` directory.
- Registered in `documents` table with SHA-256 hashes.
- Processing status: `PROCESSED`.
- Validation status: `VALIDATED` (validated by HOD user).
- Linked to NBA requirements via `requirement_evidence` table.
- RAG chunks indexed in `document_chunks` table.

### 2.6 Requirement Evaluations

| Requirement | Status | Score | Max | Note |
|---|---|---|---|---|
| REQ_3_1 (Continuous Assessment) | PASS | 10.0 | 10.0 | Syllabus and CO documentation complete |
| REQ_3_2 (SEE Papers) | PASS | 9.5 | 10.0 | Bloom's taxonomy alignment verified |
| REQ_3_3 (Lab/Workshop) | PASS | 10.0 | 10.0 | Laboratory rubrics complete |
| REQ_3_4 (Internship) | PASS | 8.5 | 10.0 | Industry mentorship reports verified |
| REQ_3_5 (Projects) | PASS | 18.0 | 20.0 | SDG integration in capstone projects |
| REQ_3_6 (SDGs) | PASS | 9.0 | 10.0 | SDG addressal documented |
| REQ_3_7 (CO Attainment) | PASS | 16.5 | 20.0 | 78% attainment against 60% target |
| REQ_3_8 (PO/PSO Attainment) | PASS | 24.0 | 30.0 | Correlation matrix calculation complete |
| REQ_4_1 (Placement) | PASS | 36.0 | 40.0 | 96.6% career transition index |
| REQ_5_1 (Faculty Cadre) | WARNING | 15.0 | 25.0 | Cadre asymmetry in Assoc. Prof band |
| REQ_6_1 (Research) | PASS | 28.0 | 30.0 | Publication and funding targets met |

All evaluations are `DETERMINISTIC` mode with `evaluated_by_user_id` pointing to HOD.

### 2.7 Inspection Gaps & Corrective Actions

| Gap | Severity | Status | Corrective Action |
|---|---|---|---|
| Cadre Ratio Asymmetry in Associate Professor Band | HIGH | IN_PROGRESS | Publish recruitment notification and convene selection board (Due: 30 days) |
| Indirect Exit Survey Response Sample Size Below Benchmark | MEDIUM | IDENTIFIED | Re-issue survey link to final-year students via LMS (Due: 14 days) |

---

## 3. Seed Execution Log

```
Fresh AIML Dummy Data Seeded Successfully!
=======================================================
Academic Year: 2026-2027
Department: AIML
Subject: AIML-301 Deep Learning & Neural Networks (Credits: 4.0, Sem: 5)
Faculty User: priya.raman@aiml.college.edu (Password: Password@123)
HOD User:     hod.aiml@college.edu (Password: Password@123)
Students:     60 enrolled (USNs: 1MS24AI001 to 1MS24AI060)
Evidence:     5 PDFs created and linked in documents/uploads
=======================================================
```

---

## 4. Testing Summary

### 4.1 Backend Tests

```
247 tests passed (exit code 0)
No regressions after session.py SQLite enhancement
```

### 4.2 Frontend Verification

```
✓ npm run lint → 0 errors, 0 warnings
✓ npm run build → 14 routes prerendered (exit code 0)
✓ TypeScript type check → 0 errors
```

### 4.3 Seed Idempotency

The seed script was tested with re-execution — all records check for existence before insertion, ensuring no duplicate data on re-run.

