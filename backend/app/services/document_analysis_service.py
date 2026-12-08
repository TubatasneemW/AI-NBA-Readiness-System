"""
AI-NBA Readiness System — Backend
app/services/document_analysis_service.py

AI Document Analysis & Classification Service.
Inspects extracted document text across Criteria 3, 4, 5, and 6:
  - Identifies document type and academic context
  - Classifies relevant NBA criterion & subcriterion (REQ_3_1 .. REQ_6_5)
  - Invokes ai-service Document Agent / Criterion Agents when available
  - Uses Groq LLM + deterministic rule-based baseline for present/missing items
"""

from __future__ import annotations

import json
import logging
import os
import re
from typing import Any, Dict, List, Optional

import httpx

logger = logging.getLogger(__name__)

_GROQ_BASE_URL = "https://api.groq.com/openai/v1"
_GROQ_MODEL = os.getenv("GROQ_MODEL", "qwen/qwen3.8-27b")
_GROQ_TIMEOUT = 25.0

# Comprehensive Subcriterion Metadata Map across C3, C4, C5, C6 (Jan 2025 Tier-II)
SUBCRITERIA_MAP: Dict[str, Dict[str, Any]] = {
    # Criterion 3 (120 Marks)
    "REQ_3_1": {
        "criterion": "CRITERION_3",
        "title": "Continuous Assessment (3.1)",
        "doc_type": "Continuous Internal Evaluation (CIE) Record",
        "expected_items": ["Internal assessment marks", "CIE question papers", "Assessment rubrics", "Scheme of evaluation"],
        "keywords": ["cie", "internal", "assessment", "test", "quiz", "assignment", "rubric", "scheme", "mid term", "ia"],
    },
    "REQ_3_2": {
        "criterion": "CRITERION_3",
        "title": "Semester End Examination (3.2)",
        "doc_type": "Semester End Examination (SEE) Record",
        "expected_items": ["SEE question papers", "University question paper mapping", "Bloom's taxonomy levels", "Model answer keys"],
        "keywords": ["see", "semester end", "question paper", "bloom", "taxonomy", "model answer", "university exam", "end semester"],
    },
    "REQ_3_3": {
        "criterion": "CRITERION_3",
        "title": "Laboratory Work and Workshop (3.3)",
        "doc_type": "Laboratory Assessment Record",
        "expected_items": ["Lab continuous evaluation marks", "Lab experiment list with COs", "Viva voce records", "Lab observation/record books"],
        "keywords": ["lab assessment", "laboratory work", "workshop", "experiment", "practical", "viva", "observation"],
    },
    "REQ_3_4": {
        "criterion": "CRITERION_3",
        "title": "Industrial Training / Internship (3.4)",
        "doc_type": "Internship / Industrial Training Record",
        "expected_items": ["Internship completion certificates", "Company evaluation sheets", "Student training reports", "Presentation rubrics"],
        "keywords": ["internship", "industrial training", "industry", "stipend", "certificate", "company", "training report"],
    },
    "REQ_3_5": {
        "criterion": "CRITERION_3",
        "title": "Projects Evaluation (3.5)",
        "doc_type": "Capstone / Project Evaluation Record",
        "expected_items": ["Project phase-wise evaluation rubrics", "Project titles with guide allotment", "Plagiarism check reports", "Final project reports"],
        "keywords": ["project", "capstone", "mini project", "guide", "supervisor", "plagiarism", "phase 1", "phase 2"],
    },
    "REQ_3_6": {
        "criterion": "CRITERION_3",
        "title": "Sustainable Development Goals (3.6)",
        "doc_type": "SDG Alignment Evidence",
        "expected_items": ["Project mapping to UN SDGs", "Curriculum SDG alignment matrix", "Environmental/society impact reports"],
        "keywords": ["sdg", "sustainable", "development goals", "environment", "society", "sustainability"],
    },
    "REQ_3_7": {
        "criterion": "CRITERION_3",
        "title": "Course Outcome Attainment (3.7)",
        "doc_type": "Course Outcome (CO) Attainment Sheet",
        "expected_items": ["Direct CO attainment sheets", "Course exit survey summary", "Indirect attainment records", "Consolidated CO attainment values"],
        "keywords": ["co attainment", "course outcome", "direct attainment", "indirect attainment", "exit survey", "target threshold"],
    },
    "REQ_3_8": {
        "criterion": "CRITERION_3",
        "title": "PO/PSO Attainment (3.8)",
        "doc_type": "PO/PSO Attainment & Action Taken Report",
        "expected_items": ["CO-PO correlation matrix", "Overall PO attainment calculation sheets", "PSO attainment records", "Action taken for weak POs"],
        "keywords": ["po attainment", "pso attainment", "program outcome", "correlation matrix", "action taken", "attainment level"],
    },
    # Criterion 4 (150 Marks)
    "REQ_4_1": {
        "criterion": "CRITERION_4",
        "title": "Enrolment Ratio (4.1)",
        "doc_type": "Admission & Enrolment Register",
        "expected_items": ["Sanctioned intake (N)", "First-year admitted count (N1)", "Lateral entry count (N4)", "3-year enrolment summary"],
        "keywords": ["enrolment", "enrollment", "sanctioned intake", "admission", "lateral entry", "n1", "n4", "cay"],
    },
    "REQ_4_2_1": {
        "criterion": "CRITERION_4",
        "title": "Success Rate Without Backlogs (4.2.1)",
        "doc_type": "Graduating Cohort Success Rate (No Backlogs)",
        "expected_items": ["Cohort admitted list", "Students graduated without backlogs", "University result sheets"],
        "keywords": ["success rate", "without backlog", "no backlog", "graduated", "cohort", "pass percentage"],
    },
    "REQ_4_2_2": {
        "criterion": "CRITERION_4",
        "title": "Success Rate in Stipulated Period (4.2.2)",
        "doc_type": "Stipulated Period Graduation Record",
        "expected_items": ["Total admitted in stipulated period", "Graduated with/without backlogs", "Degree award register"],
        "keywords": ["stipulated period", "with backlog", "graduation", "degree award"],
    },
    "REQ_4_3": {
        "criterion": "CRITERION_4",
        "title": "Academic Performance in Third Year (4.3)",
        "doc_type": "Third Year Academic Performance Index (API)",
        "expected_items": ["Mean GPA / CGPA", "Appeared vs successful students", "Third-year university results"],
        "keywords": ["third year", "3rd year", "api", "mean gpa", "cgpa", "sgpa", "v semester", "vi semester"],
    },
    "REQ_4_4": {
        "criterion": "CRITERION_4",
        "title": "Academic Performance in Second Year (4.4)",
        "doc_type": "Second Year Academic Performance Index (API)",
        "expected_items": ["Mean GPA / CGPA", "Appeared vs successful students", "Second-year university results"],
        "keywords": ["second year", "2nd year", "iii semester", "iv semester", "mean gpa"],
    },
    "REQ_4_5": {
        "criterion": "CRITERION_4",
        "title": "Placement, Higher Studies & Entrepreneurship (4.5)",
        "doc_type": "Placement & Higher Studies Record",
        "expected_items": ["Offer letters / placement register", "Higher studies admit letters (GATE/GRE)", "Entrepreneurship registration"],
        "keywords": ["placement", "offer letter", "package", "higher studies", "gate", "gre", "entrepreneurship", "recruiter"],
    },
    "REQ_4_6": {
        "criterion": "CRITERION_4",
        "title": "Professional Activities (4.6)",
        "doc_type": "Professional Societies & Student Achievements",
        "expected_items": ["IEEE/ACM/CSI chapter records", "Technical magazine/newsletter", "Hackathon & competition certificates"],
        "keywords": ["ieee", "acm", "csi", "professional society", "hackathon", "magazine", "newsletter", "symposium"],
    },
    # Criterion 5 (200 Marks)
    "REQ_5_1": {
        "criterion": "CRITERION_5",
        "title": "Student-Faculty Ratio (5.1)",
        "doc_type": "Faculty Roster & SFR Register",
        "expected_items": ["Department faculty list", "Sanctioned student strength", "Appointment & joining letters"],
        "keywords": ["sfr", "student faculty ratio", "student-faculty", "faculty roster", "appointment letter", "total faculty"],
    },
    "REQ_5_2": {
        "criterion": "CRITERION_5",
        "title": "Faculty Cadre Proportion (5.2)",
        "doc_type": "Faculty Cadre Distribution Record",
        "expected_items": ["Professors count (AF1)", "Associate Professors count (AF2)", "Assistant Professors count (AF3)"],
        "keywords": ["cadre", "professor", "associate professor", "assistant professor", "af1", "af2", "af3"],
    },
    "REQ_5_3": {
        "criterion": "CRITERION_5",
        "title": "Faculty Qualification (5.3)",
        "doc_type": "Faculty Qualification & PhD Record",
        "expected_items": ["PhD degree certificates", "M.Tech/ME degree certificates", "Faculty Qualification Index (FQI)"],
        "keywords": ["phd", "ph.d", "qualification", "fqi", "m.tech", "doctoral", "degree certificate"],
    },
    "REQ_5_4": {
        "criterion": "CRITERION_5",
        "title": "Faculty Retention (5.4)",
        "doc_type": "Faculty Retention & Service Register",
        "expected_items": ["Joining and relieving dates", "3-year retention percentage", "Service register"],
        "keywords": ["retention", "relieving", "service register", "tenure", "attrition"],
    },
    "REQ_5_5": {
        "criterion": "CRITERION_5",
        "title": "Innovations in Teaching & Learning (5.5)",
        "doc_type": "Teaching-Learning Innovation Report",
        "expected_items": ["Pedagogical initiatives", "ICT / flipped classroom usage", "E-content / LMS proof"],
        "keywords": ["innovation", "pedagogy", "flipped classroom", "lms", "ict", "teaching learning"],
    },
    "REQ_5_6": {
        "criterion": "CRITERION_5",
        "title": "Faculty as Participants in FDP/STTP (5.6)",
        "doc_type": "FDP / STTP Participation Certificates",
        "expected_items": ["FDP/STTP certificates", "Duration (>= 5 days)", "Organizing institution details"],
        "keywords": ["fdp", "sttp", "faculty development", "workshop attended", "training program"],
    },
    "REQ_5_7": {
        "criterion": "CRITERION_5",
        "title": "Research & Development (5.7)",
        "doc_type": "R&D, Publications, Patents & Consultancy Record",
        "expected_items": ["SCI/Scopus journal publications", "Sponsored research grants", "Patents & consultancy revenue"],
        "keywords": ["publication", "scopus", "ieee", "patent", "funded project", "consultancy", "research", "grant"],
    },
    "REQ_5_8": {
        "criterion": "CRITERION_5",
        "title": "Faculty Performance Appraisal (FPADS) (5.8)",
        "doc_type": "FPADS Appraisal Policy & Records",
        "expected_items": ["Appraisal rubric", "Annual faculty evaluation records", "Management review sign-off"],
        "keywords": ["fpads", "appraisal", "self appraisal", "performance evaluation", "increment"],
    },
    "REQ_5_9": {
        "criterion": "CRITERION_5",
        "title": "Visiting / Adjunct / Emeritus Faculty (5.9)",
        "doc_type": "Visiting / Industry Expert Lecture Record",
        "expected_items": ["Invitation letters", "Lecture schedule & hours", "Industry expert profiles"],
        "keywords": ["visiting faculty", "adjunct", "emeritus", "guest lecture", "industry expert"],
    },
    # Criterion 6 (80 Marks)
    "REQ_6_1": {
        "criterion": "CRITERION_6",
        "title": "Adequate & Well-Equipped Laboratories & Technical Staff (6.1)",
        "doc_type": "Laboratory Equipment & Technical Staff Register",
        "expected_items": ["Lab inventory & stock register", "Equipment specifications & calibration", "Technical staff roster"],
        "keywords": ["equipment", "stock register", "workstation", "gpu", "technical staff", "lab technician", "laboratory"],
    },
    "REQ_6_2": {
        "criterion": "CRITERION_6",
        "title": "Additional Facilities Created (6.2)",
        "doc_type": "Center of Excellence / Additional Facilities Report",
        "expected_items": ["Facility utilization logs", "Student beneficiaries list", "PO/PSO mapping"],
        "keywords": ["additional facility", "center of excellence", "coe", "cloud sandbox", "testbed", "utilization"],
    },
    "REQ_6_3": {
        "criterion": "CRITERION_6",
        "title": "Maintenance & Overall Ambience (6.3)",
        "doc_type": "Lab Maintenance & AMC Log",
        "expected_items": ["Annual maintenance contracts (AMC)", "Preventive maintenance log", "Housekeeping & ambience audit"],
        "keywords": ["maintenance", "amc", "repair", "ambience", "calibration log", "upkeep"],
    },
    "REQ_6_4": {
        "criterion": "CRITERION_6",
        "title": "Project Laboratory (6.4)",
        "doc_type": "Dedicated Project Lab Facility Record",
        "expected_items": ["Dedicated project lab layout", "Equipment/software list", "Student project usage log"],
        "keywords": ["project lab", "capstone lab", "maker space", "innovation lab"],
    },
    "REQ_6_5": {
        "criterion": "CRITERION_6",
        "title": "Safety Measures in Laboratories (6.5)",
        "doc_type": "Laboratory Safety & Compliance Audit",
        "expected_items": ["Fire extinguisher inspection log", "First-aid kit & SOPs", "Electrical safety / PPE checklist"],
        "keywords": ["safety", "fire extinguisher", "first aid", "ppe", "electrical safety", "emergency exit", "sop"],
    },
}

# Preserve backward compatibility alias
C3_SUBCRITERIA_MAP = {k: v for k, v in SUBCRITERIA_MAP.items() if k.startswith("REQ_3_")}


def classify_document_subcriterion(
    document_name: str,
    extracted_text: str,
    selected_subcriterion: Optional[str] = None,
) -> tuple[str, str, List[str]]:
    """
    Classify the primary subcriterion, criterion code, and top-3 suggested subcriteria
    from document filename and extracted text.
    Returns (primary_subcriterion, detected_criterion, suggested_subcriteria).
    """
    combined = f"{document_name} {extracted_text[:4000]}".lower()
    scores: Dict[str, int] = {}

    for code, meta in SUBCRITERIA_MAP.items():
        score = 0
        for kw in meta["keywords"]:
            if kw in combined:
                score += 2 if kw in document_name.lower() else 1
        if score > 0:
            scores[code] = score

    ranked = [k for k, _ in sorted(scores.items(), key=lambda x: x[1], reverse=True)]

    if selected_subcriterion and selected_subcriterion in SUBCRITERIA_MAP:
        primary = selected_subcriterion
        suggested = [primary] + [c for c in ranked if c != primary][:2]
    elif ranked:
        primary = ranked[0]
        suggested = ranked[:3]
    else:
        primary = selected_subcriterion or "REQ_3_1"
        suggested = [primary]

    detected_criterion = SUBCRITERIA_MAP.get(primary, {}).get("criterion", "CRITERION_3")
    return primary, detected_criterion, suggested


def _invoke_ai_service_entity_extraction(
    extracted_text: str,
    criterion_label: str,
) -> Optional[Dict[str, Any]]:
    """
    Attempt to invoke the ai-service Document Agent (/document/extract) for structured entity extraction.
    Fails gracefully if ai-service is unavailable.
    """
    from app.core.config import get_settings
    base_url = getattr(get_settings(), "AI_SERVICE_BASE_URL", "http://localhost:8001").rstrip("/")
    try:
        with httpx.Client(timeout=12.0) as client:
            resp = client.post(
                f"{base_url}/document/extract",
                json={
                    "document_text": extracted_text[:3500],
                    "target_criterion": criterion_label,
                },
            )
            if resp.status_code == 200:
                return resp.json()
    except Exception as exc:
        logger.debug("ai-service /document/extract unavailable: %s", exc)
    return None


def _rule_based_analysis(
    document_name: str,
    extracted_text: str,
    mime_type: str,
    primary_subcriterion: str,
    detected_criterion: str,
    suggested_subcriteria: List[str],
) -> Dict[str, Any]:
    """
    Deterministic rule-based document analyzer.
    Extracts structural facts from document content without fabricating scores.
    """
    text_lower = extracted_text.lower()
    meta = SUBCRITERIA_MAP.get(primary_subcriterion, {
        "criterion": detected_criterion,
        "title": primary_subcriterion,
        "doc_type": "Institutional Accreditation Evidence",
        "expected_items": ["Supporting evidence", "Department verification"],
        "keywords": ["assessment", "evaluation", "marks", "student"],
    })

    is_readable = len(extracted_text.strip()) > 25
    kw_hits = [kw for kw in meta["keywords"] if kw in text_lower or kw in document_name.lower()]
    is_relevant = len(kw_hits) > 0 or ("sheet" in text_lower and "marks" in text_lower) or is_readable

    has_usn = bool(re.search(r"\b(usn|roll|reg|1[a-z]{2}\d{2}[a-z]{2}\d{3})\b", text_lower))
    has_marks = bool(re.search(r"\b(marks|score|total|grade|max|obtained|\d{1,3}/\d{1,3})\b", text_lower))
    assessment_records_found = has_usn or has_marks or "worksheet:" in text_lower

    present_items: List[str] = []
    missing_items: List[str] = []
    for item in meta["expected_items"]:
        item_words = [w.lower() for w in item.split() if len(w) > 3]
        if any(w in text_lower for w in item_words):
            present_items.append(item)
        else:
            missing_items.append(item)

    if not present_items and is_readable:
        present_items.append("Readable institutional text extracted")

    issues: List[str] = []
    if not is_readable:
        issues.append("Document text could not be extracted cleanly; re-upload or OCR inspection required.")
    if not kw_hits:
        issues.append(f"Low keyword overlap with {meta['title']}; verify correct subcriterion.")
    if missing_items:
        issues.append(f"Missing {len(missing_items)} expected supporting component(s).")

    recommendations: List[str] = []
    if missing_items:
        recommendations.append(f"Ensure evidence covers: {', '.join(missing_items[:2])}.")
    else:
        recommendations.append("All expected structural components detected; ready for subcriterion evaluation.")

    # Detect academic year mention
    ay_match = re.search(r"(20\d{2}\s*[-–]\s*20?\d{2})", extracted_text)
    academic_context = f"{detected_criterion} | AY {ay_match.group(1)}" if ay_match else detected_criterion

    summary = (
        f"Analyzed '{document_name}' ({mime_type.split('/')[-1].upper()}) as {meta['doc_type']}. "
        f"Mapped to {meta['title']} ({detected_criterion}). "
        f"Detected {len(present_items)} present item(s) and {len(missing_items)} missing item(s)."
    )

    return {
        "summary": summary,
        "document_type": meta["doc_type"],
        "academic_context": academic_context,
        "detected_criterion": detected_criterion,
        "document_readable": is_readable,
        "is_relevant": is_relevant,
        "assessment_records_found": assessment_records_found,
        "required_information_present": present_items,
        "missing_information": missing_items,
        "potential_issues": issues,
        "recommendations": recommendations,
        "suggested_subcriteria": suggested_subcriteria,
        "extracted_highlights": [
            f"Extracted {len(extracted_text.split())} words across {max(1, len(extracted_text.splitlines()))} lines.",
            f"Matched keywords: {', '.join(kw_hits[:5]) if kw_hits else 'General institutional content'}.",
        ],
        "agent_invoked": "Deterministic Document Analyzer",
    }


def analyze_document_content(
    document_name: str,
    extracted_text: str,
    mime_type: str,
    selected_subcriterion: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Main entry point for AI Document Analysis:
      1. Auto-classifies criterion & subcriterion across C3, C4, C5, C6.
      2. Invokes ai-service Document Agent (/document/extract) when available.
      3. Enriches with Groq LLM analysis (falling back cleanly to rule-based analysis).
    """
    primary_sub, detected_criterion, suggested = classify_document_subcriterion(
        document_name=document_name,
        extracted_text=extracted_text,
        selected_subcriterion=selected_subcriterion,
    )
    meta = SUBCRITERIA_MAP.get(primary_sub, {
        "criterion": detected_criterion,
        "title": primary_sub,
        "doc_type": "Institutional Evidence",
        "expected_items": ["Supporting evidence"],
        "keywords": ["evidence"],
    })

    baseline = _rule_based_analysis(
        document_name=document_name,
        extracted_text=extracted_text,
        mime_type=mime_type,
        primary_subcriterion=primary_sub,
        detected_criterion=detected_criterion,
        suggested_subcriteria=suggested,
    )

    if len(extracted_text.strip()) < 20:
        return baseline

    # Invoke ai-service Document Agent for entity extraction
    agent_entities = _invoke_ai_service_entity_extraction(
        extracted_text=extracted_text,
        criterion_label=detected_criterion.replace("_", " ").title(),
    )
    if agent_entities and isinstance(agent_entities, dict):
        baseline["agent_invoked"] = "ai-service Document Agent"
        if isinstance(agent_entities.get("entities"), dict):
            baseline["extracted_highlights"].append(
                f"Agent entities: {', '.join(list(agent_entities['entities'].keys())[:4])}"
            )

    # Enrich with Groq LLM if configured
    groq_key = os.getenv("GROQ_API_KEY", "").strip()
    if not groq_key:
        try:
            from app.core.config import get_settings
            groq_key = (get_settings().GROQ_API_KEY or "").strip()
        except Exception:
            pass

    if not groq_key:
        return baseline

    prompt = f"""/no_think
You are the Document Intelligence & Evidence Verification Agent for NBA Tier-II Accreditation (Jan 2025 SAR Manual).
Analyze this document for subcriterion {primary_sub} — {meta['title']} ({detected_criterion}).

DOCUMENT NAME: {document_name}
DOCUMENT TYPE: {mime_type}
EXTRACTED TEXT (first 2500 chars):
\"\"\"
{extracted_text[:2500]}
\"\"\"

Return ONLY valid JSON matching this schema:
{{
  "summary": "2 concise sentences summarizing the document and its fit for {meta['title']}",
  "document_type": "Short document type label",
  "academic_context": "Detected department/subject/academic year context",
  "document_readable": true,
  "is_relevant": true,
  "assessment_records_found": true,
  "required_information_present": ["2-4 concrete items present"],
  "missing_information": ["1-3 items missing for {primary_sub}"],
  "potential_issues": ["1-2 issues or empty list if none"],
  "recommendations": ["1-2 concrete next actions"],
  "suggested_subcriteria": {json.dumps(suggested)},
  "extracted_highlights": ["2-3 factual highlights from the text"]
}}"""

    try:
        with httpx.Client(timeout=_GROQ_TIMEOUT) as client:
            resp = client.post(
                f"{_GROQ_BASE_URL}/chat/completions",
                json={
                    "model": _GROQ_MODEL,
                    "messages": [
                        {"role": "system", "content": "Output valid JSON only."},
                        {"role": "user", "content": prompt},
                    ],
                    "max_tokens": 700,
                    "temperature": 0.2,
                },
                headers={
                    "Authorization": f"Bearer {groq_key}",
                    "Content-Type": "application/json",
                },
            )
            resp.raise_for_status()

        raw_content = resp.json()["choices"][0]["message"]["content"].strip()
        if raw_content.startswith("```"):
            raw_content = re.sub(r"^```(?:json)?\s*", "", raw_content)
            raw_content = re.sub(r"\s*```$", "", raw_content)

        parsed = json.loads(raw_content)
        return {
            "summary": parsed.get("summary", baseline["summary"]),
            "document_type": parsed.get("document_type", baseline["document_type"]),
            "academic_context": parsed.get("academic_context", baseline["academic_context"]),
            "detected_criterion": detected_criterion,
            "document_readable": bool(parsed.get("document_readable", True)),
            "is_relevant": bool(parsed.get("is_relevant", True)),
            "assessment_records_found": bool(parsed.get("assessment_records_found", baseline["assessment_records_found"])),
            "required_information_present": parsed.get("required_information_present", baseline["required_information_present"]),
            "missing_information": parsed.get("missing_information", baseline["missing_information"]),
            "potential_issues": parsed.get("potential_issues", baseline["potential_issues"]),
            "recommendations": parsed.get("recommendations", baseline["recommendations"]),
            "suggested_subcriteria": parsed.get("suggested_subcriteria", suggested),
            "extracted_highlights": parsed.get("extracted_highlights", baseline["extracted_highlights"]),
            "agent_invoked": f"{baseline['agent_invoked']} + Groq LLM",
        }
    except Exception as exc:
        logger.warning("Groq document analysis fallback (%s): %s", type(exc).__name__, exc)
        return baseline
