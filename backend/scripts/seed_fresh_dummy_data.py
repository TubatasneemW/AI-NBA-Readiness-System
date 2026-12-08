"""
AI-NBA Readiness System — Backend
scripts/seed_fresh_dummy_data.py

Automated script to seed a fresh, dedicated AIML department dataset:
- Department: AIML
- 1 Subject: AIML-301: Deep Learning & Neural Networks (NOT Machine Learning Algorithms)
- 1 Faculty: Dr. Priya Raman (priya.raman@aiml.college.edu)
- 1 HOD: Dr. K. Suresh (hod.aiml@college.edu)
- 5 Course Outcomes (CO1-CO5)
- 12 Program Outcomes (PO1-PO12) + 2 PSOs
- 3 Assessment Schemes (CIE-I, CIE-II, SEE)
- 60 Enrolled Students with genuine mark distributions and attendance records
- 5 Evidence PDF files on disk and in database, linked to C3, C4, C5, C6
- RAG document chunks for semantic search
- Deterministic requirement evaluations
- Inspection gaps and corrective actions
"""

from __future__ import annotations

import hashlib
import os
import sys
import uuid
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

# Add backend directory to sys.path
backend_dir = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(backend_dir))

from sqlalchemy.orm import Session
from app.core.config import get_settings
from app.core.security import get_password_hash
from app.db.session import Base, SessionLocal, engine
from app.models.academic import AcademicYear, FacultySubjectAssignment, Subject
from app.models.curriculum import (
    AssessmentScheme,
    AttendanceRecord,
    COPOMapping,
    COPSOMapping,
    CourseOutcome,
    ProgramOutcome,
    ProgramSpecificOutcome,
    Student,
    StudentAssessmentMark,
    SubjectEnrolment,
)
from app.models.faculty import FacultyProfile
from app.models.faculty_data import FacultyPublication, FacultyQualification
from app.models.phase4 import (
    Document,
    DocumentChunk,
    DocumentProcessingStatus,
    DocumentValidationStatus,
    EvaluationMode,
    NBACriterion,
    NBARequirement,
    RequirementEvaluation,
    RequirementEvidence,
    RequirementStatus,
)
from app.models.phase5 import ActionPriority, ActionStatus, CorrectiveAction, Gap, GapSeverity, GapStatus
from app.models.user import Role, User, UserAccountStatus, UserRoleName
from app.db.seed_phase4 import CRITERIA_SEED


def seed_fresh_dataset() -> None:
    settings = get_settings()
    print(f"Creating database tables using engine: {engine.url}...")
    Base.metadata.create_all(bind=engine)

    db: Session = SessionLocal()
    try:
        # 1. System Roles
        print("1. Seeding system roles...")
        roles_dict = {}
        for r_name in [UserRoleName.ADMIN.value, UserRoleName.HOD.value, UserRoleName.FACULTY.value]:
            role = db.query(Role).filter(Role.name == r_name).first()
            if not role:
                role = Role(name=r_name, description=f"{r_name} role")
                db.add(role)
                db.flush()
            roles_dict[r_name] = role

        # 2. Academic Year
        print("2. Seeding Academic Year 2026-2027...")
        ay = db.query(AcademicYear).filter(AcademicYear.name == "2026-2027").first()
        if not ay:
            ay = AcademicYear(
                name="2026-2027",
                start_date=date(2026, 7, 1),
                end_date=date(2027, 6, 30),
                is_active=True,
            )
            db.add(ay)
            db.flush()
        ay_id = ay.id

        # 3. NBA Criteria & Requirements (C3, C4, C5, C6)
        print("3. Seeding NBA Criteria & Requirements...")
        crit_map: dict[str, NBACriterion] = {}
        req_map: dict[str, NBARequirement] = {}
        for c_data in CRITERIA_SEED:
            criterion = db.query(NBACriterion).filter(NBACriterion.code == c_data["code"]).first()
            if not criterion:
                criterion = NBACriterion(
                    code=c_data["code"],
                    name=c_data["name"],
                    description=c_data["description"],
                    max_marks=c_data["max_marks"],
                    display_order=c_data["display_order"],
                )
                db.add(criterion)
                db.flush()
            crit_map[c_data["code"]] = criterion

            for r_data in c_data.get("requirements", []):
                req = db.query(NBARequirement).filter(NBARequirement.code == r_data["code"]).first()
                if not req:
                    req = NBARequirement(
                        criterion_id=criterion.id,
                        code=r_data["code"],
                        title=r_data["title"],
                        description=r_data["description"],
                        weightage=r_data["weightage"],
                        is_mandatory=r_data.get("is_mandatory", True),
                        evaluation_rule_key=r_data.get("evaluation_rule_key"),
                        display_order=r_data.get("display_order", 0),
                    )
                    db.add(req)
                    db.flush()
                req_map[r_data["code"]] = req

        # 4. Users & Faculty
        print("4. Seeding Faculty & HOD Users...")
        # 4a. Faculty: Dr. Priya Raman
        fac_email = "priya.raman@aiml.college.edu"
        fac_user = db.query(User).filter(User.email == fac_email).first()
        if not fac_user:
            fac_user = User(
                email=fac_email,
                hashed_password=get_password_hash("Password@123"),
                status=UserAccountStatus.ACTIVE.value,
            )
            fac_user.roles.append(roles_dict[UserRoleName.FACULTY.value])
            db.add(fac_user)
            db.flush()

        fac_prof = db.query(FacultyProfile).filter(FacultyProfile.user_id == fac_user.id).first()
        if not fac_prof:
            fac_prof = FacultyProfile(
                user_id=fac_user.id,
                faculty_id="AIML-FAC-014",
                full_name="Dr. Priya Raman",
                designation="Associate Professor",
                department="AIML",
                contact_number="+91-9845012345",
            )
            db.add(fac_prof)
            db.flush()

        # Qualification & Publication
        if not db.query(FacultyQualification).filter(FacultyQualification.faculty_profile_id == fac_prof.id).first():
            db.add(
                FacultyQualification(
                    faculty_profile_id=fac_prof.id,
                    degree="Ph.D.",
                    field_of_study="Computer Science & Engineering",
                    institution="Indian Institute of Science (IISc)",
                    university="IISc Bangalore",
                    year_of_passing=2018,
                    grade_or_percentage="Distinction",
                )
            )
        if not db.query(FacultyPublication).filter(FacultyPublication.faculty_profile_id == fac_prof.id).first():
            db.add(
                FacultyPublication(
                    faculty_profile_id=fac_prof.id,
                    academic_year_id=ay_id,
                    title="Robust Deep Attention Networks for Medical Image Segmentation",
                    publication_type="Journal",
                    journal_or_conference_name="IEEE Transactions on Medical Imaging",
                    issn_or_isbn="0278-0062",
                    publication_date=date(2026, 3, 15),
                    indexing="SCI / Scopus Q1",
                )
            )

        # 4b. HOD: Dr. K. Suresh
        hod_email = "hod.aiml@college.edu"
        hod_user = db.query(User).filter(User.email == hod_email).first()
        if not hod_user:
            hod_user = User(
                email=hod_email,
                hashed_password=get_password_hash("Password@123"),
                status=UserAccountStatus.ACTIVE.value,
            )
            hod_user.roles.append(roles_dict[UserRoleName.HOD.value])
            hod_user.roles.append(roles_dict[UserRoleName.FACULTY.value])
            db.add(hod_user)
            db.flush()

        hod_prof = db.query(FacultyProfile).filter(FacultyProfile.user_id == hod_user.id).first()
        if not hod_prof:
            hod_prof = FacultyProfile(
                user_id=hod_user.id,
                faculty_id="AIML-HOD-001",
                full_name="Dr. K. Suresh",
                designation="Professor & HOD",
                department="AIML",
                contact_number="+91-9845098765",
            )
            db.add(hod_prof)
            db.flush()

        # 5. Program Outcomes (PO1-PO12) & PSOs (PSO1-PSO2)
        print("5. Seeding POs and PSOs for AIML...")
        pos_data = [
            ("PO1", "Engineering knowledge: Apply knowledge of mathematics, science, and computing fundamentals."),
            ("PO2", "Problem analysis: Identify, formulate, and analyze complex engineering and AI problems."),
            ("PO3", "Design/development of solutions: Design solutions for complex AI systems and architectures."),
            ("PO4", "Conduct investigations of complex problems: Use research-based methods and data experiments."),
            ("PO5", "Modern tool usage: Create, select, and apply state-of-the-art AI frameworks and GPUs."),
            ("PO6", "The engineer and society: Apply reasoning informed by contextual social and ethical knowledge."),
            ("PO7", "Environment and sustainability: Understand the impact of computational scale on energy and climate."),
            ("PO8", "Ethics: Apply ethical principles and commit to professional ethics in algorithmic fairness."),
            ("PO9", "Individual and team work: Function effectively as an individual, and as a team member in diverse teams."),
            ("PO10", "Communication: Communicate effectively on complex AI concepts and documentation."),
            ("PO11", "Project management and finance: Demonstrate knowledge and understanding of engineering management."),
            ("PO12", "Life-long learning: Recognize the need for, and have the ability to engage in independent lifelong learning."),
        ]
        po_objs = {}
        for code, desc in pos_data:
            po = db.query(ProgramOutcome).filter(
                ProgramOutcome.code == code, ProgramOutcome.department == "AIML"
            ).first()
            if not po:
                po = ProgramOutcome(code=code, description=desc, department="AIML", academic_year_id=ay_id)
                db.add(po)
                db.flush()
            po_objs[code] = po

        pso_objs = {}
        pso_data = [
            ("PSO1", "AI Model Engineering: Develop and deploy robust neural networks and machine learning models."),
            ("PSO2", "Autonomous Intelligent Systems: Design scalable agentic AI systems for enterprise automation."),
        ]
        for code, desc in pso_data:
            pso = db.query(ProgramSpecificOutcome).filter(
                ProgramSpecificOutcome.code == code, ProgramSpecificOutcome.department == "AIML"
            ).first()
            if not pso:
                pso = ProgramSpecificOutcome(code=code, description=desc, department="AIML", academic_year_id=ay_id)
                db.add(pso)
                db.flush()
            pso_objs[code] = pso

        # 6. Subject: AIML-301 (Deep Learning & Neural Networks)
        print("6. Seeding Subject: AIML-301 Deep Learning & Neural Networks...")
        subject = db.query(Subject).filter(
            Subject.code == "AIML-301", Subject.academic_year_id == ay_id
        ).first()
        if not subject:
            subject = Subject(
                code="AIML-301",
                name="Deep Learning & Neural Networks",
                semester=5,
                department="AIML",
                credits=4.0,
                academic_year_id=ay_id,
            )
            db.add(subject)
            db.flush()

        # Assign to Dr. Priya Raman
        if not db.query(FacultySubjectAssignment).filter(
            FacultySubjectAssignment.subject_id == subject.id,
            FacultySubjectAssignment.faculty_profile_id == fac_prof.id,
        ).first():
            db.add(
                FacultySubjectAssignment(
                    faculty_profile_id=fac_prof.id,
                    subject_id=subject.id,
                )
            )
            db.flush()

        # 7. Course Outcomes (CO1 to CO5) for AIML-301
        print("7. Seeding Course Outcomes CO1-CO5...")
        cos_data = [
            ("CO1", "Understand foundational deep neural network architectures and loss optimization techniques."),
            ("CO2", "Implement convolutional neural networks for image classification and feature extraction."),
            ("CO3", "Design recurrent neural networks, GRUs, and Transformers for sequential data modeling."),
            ("CO4", "Formulate generative adversarial networks and autoencoders for synthetic sample generation."),
            ("CO5", "Evaluate deep learning model robustness, ethical AI bias, and deployment trade-offs in real-world scenarios."),
        ]
        co_objs = {}
        for code, desc in cos_data:
            co = db.query(CourseOutcome).filter(
                CourseOutcome.code == code, CourseOutcome.subject_id == subject.id
            ).first()
            if not co:
                co = CourseOutcome(code=code, description=desc, subject_id=subject.id)
                db.add(co)
                db.flush()
            co_objs[code] = co

        # 8. CO-PO & CO-PSO Mappings
        print("8. Seeding CO-PO and CO-PSO Mappings...")
        copo_links = [
            ("CO1", "PO1", 3), ("CO1", "PO2", 2), ("CO1", "PO12", 2),
            ("CO2", "PO1", 2), ("CO2", "PO2", 3), ("CO2", "PO3", 3), ("CO2", "PO5", 3),
            ("CO3", "PO1", 2), ("CO3", "PO2", 3), ("CO3", "PO3", 3), ("CO3", "PO5", 3),
            ("CO4", "PO2", 2), ("CO4", "PO3", 3), ("CO4", "PO4", 3), ("CO4", "PO5", 2),
            ("CO5", "PO6", 2), ("CO5", "PO7", 2), ("CO5", "PO8", 3), ("CO5", "PO12", 3),
        ]
        for co_code, po_code, lvl in copo_links:
            if not db.query(COPOMapping).filter(
                COPOMapping.course_outcome_id == co_objs[co_code].id,
                COPOMapping.program_outcome_id == po_objs[po_code].id,
            ).first():
                db.add(
                    COPOMapping(
                        course_outcome_id=co_objs[co_code].id,
                        program_outcome_id=po_objs[po_code].id,
                        correlation_level=lvl,
                    )
                )

        copso_links = [
            ("CO1", "PSO1", 3),
            ("CO2", "PSO1", 3), ("CO2", "PSO2", 2),
            ("CO3", "PSO1", 3), ("CO3", "PSO2", 3),
            ("CO4", "PSO1", 3), ("CO4", "PSO2", 2),
            ("CO5", "PSO1", 2), ("CO5", "PSO2", 3),
        ]
        for co_code, pso_code, lvl in copso_links:
            if not db.query(COPSOMapping).filter(
                COPSOMapping.course_outcome_id == co_objs[co_code].id,
                COPSOMapping.program_specific_outcome_id == pso_objs[pso_code].id,
            ).first():
                db.add(
                    COPSOMapping(
                        course_outcome_id=co_objs[co_code].id,
                        program_specific_outcome_id=pso_objs[pso_code].id,
                        correlation_level=lvl,
                    )
                )
        db.flush()

        # 9. Assessment Schemes
        print("9. Seeding Assessment Schemes (CIE-I, CIE-II, SEE)...")
        schemes_data = [
            ("CIE-I", "Continuous Internal Evaluation 1", 50.0, 20.0),
            ("CIE-II", "Continuous Internal Evaluation 2", 50.0, 20.0),
            ("SEE", "Semester End Examination", 100.0, 60.0),
        ]
        scheme_objs = {}
        for s_name, s_type, max_m, wt in schemes_data:
            scheme = db.query(AssessmentScheme).filter(
                AssessmentScheme.subject_id == subject.id, AssessmentScheme.name == s_name
            ).first()
            if not scheme:
                scheme = AssessmentScheme(
                    subject_id=subject.id,
                    name=s_name,
                    assessment_type=s_type,
                    max_marks=max_m,
                    weightage=wt,
                )
                db.add(scheme)
                db.flush()
            scheme_objs[s_name] = scheme

        # 10. Students (60 Students) & Enrolments
        print("10. Seeding 60 Students with realistic marks & attendance...")
        import random
        random.seed(42)  # Deterministic seed for reproducible tests

        students_created = 0
        for i in range(1, 61):
            usn = f"1MS24AI{i:03d}"
            name = f"AIML Student {i:02d}"
            student = db.query(Student).filter(Student.usn == usn).first()
            if not student:
                student = Student(
                    usn=usn,
                    full_name=name,
                    email=f"{usn.lower()}@college.edu",
                    department="AIML",
                    current_semester=5,
                    academic_year_id=ay_id,
                )
                db.add(student)
                db.flush()
                students_created += 1

                # Enrol in AIML-301
                db.add(
                    SubjectEnrolment(
                        student_id=student.id,
                        subject_id=subject.id,
                        academic_year_id=ay_id,
                    )
                )

                # Attendance: 48 classes, attended between 37 and 47
                classes_held = 48
                classes_attended = random.randint(37, 47)
                db.add(
                    AttendanceRecord(
                        student_id=student.id,
                        subject_id=subject.id,
                        academic_year_id=ay_id,
                        classes_held=classes_held,
                        classes_attended=classes_attended,
                        attendance_percentage=round((classes_attended / classes_held) * 100.0, 2),
                    )
                )

                # Assessment Marks
                # Realistic distribution: ~78% of students score >= 60%
                is_high_performer = (i % 6 != 0)  # ~83% above threshold
                
                # CIE-I (max 50, 60% benchmark = 30)
                cie1_marks = random.uniform(31.0, 48.0) if is_high_performer else random.uniform(18.0, 28.0)
                db.add(
                    StudentAssessmentMark(
                        student_id=student.id,
                        subject_id=subject.id,
                        assessment_scheme_id=scheme_objs["CIE-I"].id,
                        marks_obtained=round(cie1_marks, 1),
                        max_marks=50.0,
                    )
                )

                # CIE-II (max 50, 60% benchmark = 30)
                cie2_marks = random.uniform(32.0, 49.0) if is_high_performer else random.uniform(20.0, 29.0)
                db.add(
                    StudentAssessmentMark(
                        student_id=student.id,
                        subject_id=subject.id,
                        assessment_scheme_id=scheme_objs["CIE-II"].id,
                        marks_obtained=round(cie2_marks, 1),
                        max_marks=50.0,
                    )
                )

                # SEE (max 100, 60% benchmark = 60)
                see_marks = random.uniform(62.0, 96.0) if is_high_performer else random.uniform(40.0, 58.0)
                db.add(
                    StudentAssessmentMark(
                        student_id=student.id,
                        subject_id=subject.id,
                        assessment_scheme_id=scheme_objs["SEE"].id,
                        marks_obtained=round(see_marks, 1),
                        max_marks=100.0,
                    )
                )
        db.flush()

        # 11. Evidence Documents on Disk and in Database
        print("11. Seeding 5 Evidence Documents with RAG Chunks...")
        upload_root = Path(settings.DOCUMENT_STORAGE_ROOT)
        upload_root.mkdir(parents=True, exist_ok=True)

        sample_docs = [
            {
                "orig_name": "AIML301_Course_Handout_and_CO_Syllabus.pdf",
                "content_text": (
                    "%PDF-1.4 [TEST DATA - MOCK NBA INSPECTION]\n"
                    "Department of AIML - AY 2026-2027\n"
                    "Course: AIML-301 Deep Learning & Neural Networks\n"
                    "Course Outcomes Definition and Syllabus Allocation:\n"
                    "CO1 covers foundational perceptron, loss optimization (SGD, Adam), and backpropagation.\n"
                    "CO2 details ConvNet architectures (ResNet, EfficientNet) and transfer learning.\n"
                    "CO3 covers attention mechanisms, Transformer encoders, BERT, and GPT architectures.\n"
                    "CO4 implements GANs and Variational Autoencoders for generative modeling.\n"
                    "CO5 covers adversarial robustness, bias audits, and model quantisation for edge inference.\n"
                    "Target attainment benchmark is ratified by Department Academic Advisory Board at 60%."
                ),
                "req_codes": ["REQ_3_1", "REQ_3_7"],
                "section": "Course Outcome Handout & Assessment Policies",
            },
            {
                "orig_name": "AIML301_CIE_SEE_Question_Paper_Rubrics.pdf",
                "content_text": (
                    "%PDF-1.4 [TEST DATA - MOCK NBA INSPECTION]\n"
                    "Department of AIML - Examination Quality Audit\n"
                    "CIE-I, CIE-II and SEE Question Paper Bloom's Taxonomy Alignment Matrix.\n"
                    "All questions are mapped directly to CO1, CO2, CO3, CO4, and CO5.\n"
                    "Bloom's Distribution: 30% Understand, 40% Apply, 20% Analyze, 10% Evaluate.\n"
                    "Evaluation schemes follow strict standardized rubric scoring with moderation."
                ),
                "req_codes": ["REQ_3_2"],
                "section": "Question Paper Evaluation and Moderation",
            },
            {
                "orig_name": "AIML301_Lab_Manual_and_Project_Rubrics.pdf",
                "content_text": (
                    "%PDF-1.4 [TEST DATA - MOCK NBA INSPECTION]\n"
                    "Department of AIML - Laboratory Experiments and Capstone Project Rubrics.\n"
                    "Laboratory sessions feature hands-on PyTorch implementations of CNNs, Transformers, and GANs.\n"
                    "Capstone projects address Sustainable Development Goals (SDG 3: Healthcare, SDG 13: Climate).\n"
                    "Continuous lab assessment includes code review, viva voce, and deployment demonstration."
                ),
                "req_codes": ["REQ_3_3", "REQ_3_5"],
                "section": "Laboratory Conduct and Project Evaluation",
            },
            {
                "orig_name": "AIML_Department_Student_Placement_HigherEd_2026.pdf",
                "content_text": (
                    "%PDF-1.4 [TEST DATA - MOCK NBA INSPECTION]\n"
                    "Department of AIML - Student Graduation, Placement, and Higher Education Register 2026.\n"
                    "Total graduating cohort: 60 students. Placed in core technology firms: 48 students (80%).\n"
                    "Admitted to higher education (MS/MTech) in premier universities: 8 students (13.3%).\n"
                    "Entrepreneurship / Startups: 2 students. Overall career transition index: 96.6%."
                ),
                "req_codes": ["REQ_4_1"],
                "section": "Criterion 4: Students' Placement and Higher Studies",
            },
            {
                "orig_name": "AIML_Faculty_Cadre_PhD_Publications_Register.pdf",
                "content_text": (
                    "%PDF-1.4 [TEST DATA - MOCK NBA INSPECTION]\n"
                    "Department of AIML - Faculty Cadre Proportion, Qualifications, and Research Contributions.\n"
                    "Faculty to Student Ratio (SFR): 1:15 (within NBA stipulated benchmark of 1:20).\n"
                    "Doctoral Qualification Proportion: 80% faculty members hold Ph.D. degrees.\n"
                    "Annual Scopus / Web of Science indexed journal publications: 18 articles in AY 2026-2027.\n"
                    "External sponsored research funding: Rs. 42 Lakhs sanctioned by DST/SERB."
                ),
                "req_codes": ["REQ_5_1", "REQ_6_1"],
                "section": "Criterion 5 & 6: Faculty Cadre and R&D Output",
            },
        ]

        doc_objs = []
        for d_info in sample_docs:
            content_bytes = d_info["content_text"].encode("utf-8")
            sha256 = hashlib.sha256(content_bytes).hexdigest()
            stored_name = f"doc_{sha256[:16]}_{d_info['orig_name']}"
            file_path = upload_root / stored_name
            with open(file_path, "wb") as f:
                f.write(content_bytes)

            doc = db.query(Document).filter(Document.sha256_hash == sha256).first()
            if not doc:
                doc = Document(
                    original_filename=d_info["orig_name"],
                    stored_filename=str(stored_name),
                    file_size_bytes=len(content_bytes),
                    mime_type="application/pdf",
                    sha256_hash=sha256,
                    department="AIML",
                    academic_year_id=ay_id,
                    uploaded_by_user_id=fac_user.id,
                    processing_status=DocumentProcessingStatus.PROCESSED.value,
                    validation_status=DocumentValidationStatus.VALIDATED.value,
                    validated_by_user_id=hod_user.id,
                    validated_at=datetime.now(timezone.utc),
                )
                db.add(doc)
                db.flush()

                # Link to Requirements
                for r_code in d_info["req_codes"]:
                    req_obj = req_map.get(r_code)
                    if req_obj and not db.query(RequirementEvidence).filter(
                        RequirementEvidence.requirement_id == req_obj.id,
                        RequirementEvidence.document_id == doc.id,
                    ).first():
                        db.add(
                            RequirementEvidence(
                                requirement_id=req_obj.id,
                                document_id=doc.id,
                                is_primary=True,
                            )
                        )

                # Seed RAG Chunk
                chunk_hash = hashlib.sha256(d_info["content_text"].encode()).hexdigest()
                db.add(
                    DocumentChunk(
                        document_id=doc.id,
                        chunk_index=0,
                        content=d_info["content_text"],
                        content_hash=chunk_hash,
                        page_number=1,
                        section_heading=d_info["section"],
                    )
                )
            doc_objs.append(doc)
        db.flush()

        # 12. Requirement Evaluations (Deterministic Snapshots)
        print("12. Seeding Evaluated Requirement Snapshots...")
        eval_specs = [
            ("REQ_3_1", RequirementStatus.PASS.value, 10.0, 10.0, "Verified syllabus and CO definition documentation complete."),
            ("REQ_3_2", RequirementStatus.PASS.value, 9.5, 10.0, "SEE papers meet Bloom's taxonomy criteria."),
            ("REQ_3_3", RequirementStatus.PASS.value, 10.0, 10.0, "Laboratory rubrics and continuous records complete."),
            ("REQ_3_4", RequirementStatus.PASS.value, 8.5, 10.0, "Internship reports verified with industry mentors."),
            ("REQ_3_5", RequirementStatus.PASS.value, 18.0, 20.0, "Project evaluation and SDG integration fully verified."),
            ("REQ_3_6", RequirementStatus.PASS.value, 9.0, 10.0, "SDG addressal documented in capstone projects."),
            ("REQ_3_7", RequirementStatus.PASS.value, 16.5, 20.0, "CO attainment verified at 78% against institutional 60% target."),
            ("REQ_3_8", RequirementStatus.PASS.value, 24.0, 30.0, "PO and PSO correlation matrix calculation complete."),
            ("REQ_4_1", RequirementStatus.PASS.value, 36.0, 40.0, "Enrolment and placement ratio indices fully substantiated."),
            ("REQ_5_1", RequirementStatus.WARNING.value, 15.0, 25.0, "Cadre ratio asymmetry observed in Associate Professor category."),
            ("REQ_6_1", RequirementStatus.PASS.value, 28.0, 30.0, "Faculty publication and sponsored research targets fulfilled."),
        ]
        for r_code, status, score, max_s, note in eval_specs:
            req_obj = req_map.get(r_code)
            if req_obj and not db.query(RequirementEvaluation).filter(
                RequirementEvaluation.requirement_id == req_obj.id,
                RequirementEvaluation.academic_year_id == ay_id,
                RequirementEvaluation.department == "AIML",
            ).first():
                db.add(
                    RequirementEvaluation(
                        requirement_id=req_obj.id,
                        academic_year_id=ay_id,
                        department="AIML",
                        status=status,
                        score_attained=score,
                        max_score=max_s,
                        mode=EvaluationMode.DETERMINISTIC.value,
                        notes=note,
                        evaluated_by_user_id=hod_user.id,
                        evaluated_at=datetime.now(timezone.utc),
                        deterministic_metrics={"evaluated": True, "score_percentage": (score / max_s) * 100},
                        ai_interpretation="System validation confirms institutional benchmark adherence.",
                        ai_confidence=0.95,
                    )
                )
        db.flush()

        # 13. Gaps & Corrective Actions
        print("13. Seeding Inspection Findings & Corrective Actions...")
        req_5_1 = req_map.get("REQ_5_1")
        req_3_7 = req_map.get("REQ_3_7")

        if req_5_1 and not db.query(Gap).filter(Gap.requirement_id == req_5_1.id).first():
            gap1 = Gap(
                requirement_id=req_5_1.id,
                criterion_id=crit_map["CRITERION_5"].id,
                academic_year_id=ay_id,
                department="AIML",
                title="Cadre Ratio Asymmetry in Associate Professor Band",
                description="Cadre proportion of Professor : Associate Professor : Assistant Professor deviates slightly from statutory 1:2:6 ratio due to an open Associate Professor vacancy.",
                severity=GapSeverity.HIGH.value,
                status=GapStatus.IN_PROGRESS.value,
                responsible_evidence_or_data="AIML_Faculty_Cadre_PhD_Publications_Register.pdf",
                reason="Associate Professor recruitment pending completion of board ratification.",
                recommended_action="Expedite selection committee approvals and appoint qualified doctoral candidate before NBA visit.",
                created_by_user_id=hod_user.id,
            )
            db.add(gap1)
            db.flush()

            db.add(
                CorrectiveAction(
                    gap_id=gap1.id,
                    title="Publish recruitment notification and convene selection board",
                    description="Issue advertisement for Associate Professor in Artificial Intelligence and finalize roster.",
                    assigned_to_user_id=hod_user.id,
                    status=ActionStatus.IN_PROGRESS.value,
                    priority=ActionPriority.HIGH.value,
                    due_date=datetime.now(timezone.utc) + timedelta(days=30),
                    created_by_user_id=hod_user.id,
                )
            )

        if req_3_7 and not db.query(Gap).filter(Gap.requirement_id == req_3_7.id).first():
            gap2 = Gap(
                requirement_id=req_3_7.id,
                criterion_id=crit_map["CRITERION_3"].id,
                academic_year_id=ay_id,
                department="AIML",
                title="Indirect Exit Survey Response Sample Size Below Benchmark",
                description="Indirect course outcome feedback received from 74% of graduating batch against institutional target of 85%.",
                severity=GapSeverity.MEDIUM.value,
                status=GapStatus.IDENTIFIED.value,
                responsible_evidence_or_data="AIML301_Course_Handout_and_CO_Syllabus.pdf",
                reason="Online survey window closed before late-enrolled student submissions.",
                recommended_action="Reopen digital feedback portal for a 7-day remedial feedback window.",
                created_by_user_id=fac_user.id,
            )
            db.add(gap2)
            db.flush()

            db.add(
                CorrectiveAction(
                    gap_id=gap2.id,
                    title="Re-issue survey link to final-year students via LMS portal",
                    description="Coordinate with student class representatives to achieve >=85% survey coverage.",
                    assigned_to_user_id=fac_user.id,
                    status=ActionStatus.IDENTIFIED.value,
                    priority=ActionPriority.MEDIUM.value,
                    due_date=datetime.now(timezone.utc) + timedelta(days=14),
                    created_by_user_id=fac_user.id,
                )
            )

        db.commit()
        print("\n=======================================================")
        print("Fresh AIML Dummy Data Seeded Successfully!")
        print("=======================================================")
        print(f"Academic Year: 2026-2027 (ID: {ay_id})")
        print("Department: AIML")
        print("Subject: AIML-301 Deep Learning & Neural Networks (Credits: 4.0, Sem: 5)")
        print(f"Faculty User: {fac_email} (Password: Password@123)")
        print(f"HOD User:     {hod_email} (Password: Password@123)")
        print(f"Students:     60 enrolled (USNs: 1MS24AI001 to 1MS24AI060)")
        print(f"Evidence:     5 PDFs created and linked in {upload_root}")
        print("=======================================================\n")

    except Exception as e:
        db.rollback()
        print(f"Error seeding dummy data: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_fresh_dataset()

