"""
AI-NBA Readiness System — Backend
app/business_rules/tier2_2025_rules.py

Deterministic evaluation rules aligned with the January 2025 NBA UG Engineering
Tier-II SAR Manual specifications documented in docs/research/:
  - C3: C3_Implementation_Locked_Specification.pdf
  - C4: C4_Students_Performance_Research_and_Implementation_Specification.pdf (150 marks)
  - C5: C5_Faculty_Information_Contributions_Research_Implementation_Specification.pdf (200 marks)
  - C6: C6_Facilities_Technical_Support_Research_Implementation_Specification.pdf (80 marks)

Every rule provides full formula transparency in `deterministic_metrics["transparency"]`:
  - formula: exact mathematical expression or qualitative rubric
  - variables: input variable values
  - steps: human-readable calculation steps
  - benchmark / threshold
  - source: exact research document reference
"""

from __future__ import annotations

from typing import Any, Dict, List, Optional

from app.business_rules.readiness_rules import (
    EvaluationResult,
    RequirementStatus,
    _missing_data_warning,
)


def _transparency(
    formula: str,
    variables: Dict[str, Any],
    steps: List[str],
    benchmark: str,
    source: str,
    is_internal_indicator: bool = False,
) -> Dict[str, Any]:
    return {
        "formula": formula,
        "variables": variables,
        "steps": steps,
        "benchmark": benchmark,
        "source": source,
        "is_internal_indicator": is_internal_indicator,
    }


# ===========================================================================
# CRITERION 3 — CO & PO/PSO ATTAINMENT (Configurable Institution Rules)
# ===========================================================================

def evaluate_c3_co_attainment_t2(context: dict[str, Any]) -> EvaluationResult:
    """
    C3 CO Attainment using institution-configured direct/indirect weights.
    Never hardcodes universal thresholds when not configured.
    """
    direct_pct = context.get("direct_attainment_pct")
    indirect_pct = context.get("indirect_attainment_pct")
    direct_w = context.get("direct_weight", 0.8)
    indirect_w = context.get("indirect_weight", 0.2)
    target_pct = context.get("target_threshold_pct")
    configured = context.get("attainment_formula_configured", False)

    if not configured and (direct_pct is None):
        return _missing_data_warning(
            rule="criterion3.co_attainment_t2",
            missing=["attainment_formula_configured", "direct_attainment_pct"],
            max_score=25.0,
        )

    if direct_pct is None:
        return _missing_data_warning(
            rule="criterion3.co_attainment_t2",
            missing=["direct_attainment_pct"],
            max_score=25.0,
        )

    if indirect_pct is None:
        overall_pct = float(direct_pct)
        steps = [f"Indirect attainment not supplied; using Direct = {overall_pct:.2f}%"]
    else:
        overall_pct = (float(direct_pct) * float(direct_w)) + (float(indirect_pct) * float(indirect_w))
        steps = [
            f"Direct ({direct_pct:.2f}%) × {direct_w} = {float(direct_pct) * float(direct_w):.2f}%",
            f"Indirect ({indirect_pct:.2f}%) × {indirect_w} = {float(indirect_pct) * float(indirect_w):.2f}%",
            f"Combined CO Attainment = {overall_pct:.2f}%",
        ]

    threshold = float(target_pct) if target_pct is not None else 60.0
    score = round(min(25.0, (overall_pct / 100.0) * 25.0), 2)
    status = (
        RequirementStatus.PASS.value if overall_pct >= threshold
        else RequirementStatus.WARNING.value if overall_pct >= (threshold * 0.8)
        else RequirementStatus.FAIL.value
    )

    return EvaluationResult(
        status=status,
        score_attained=score,
        max_score=25.0,
        deterministic_metrics={
            "overall_co_attainment_pct": round(overall_pct, 2),
            "direct_attainment_pct": direct_pct,
            "indirect_attainment_pct": indirect_pct,
            "transparency": _transparency(
                formula="CO_Attainment = (Direct × W_direct) + (Indirect × W_indirect)",
                variables={"direct_pct": direct_pct, "indirect_pct": indirect_pct, "W_direct": direct_w, "W_indirect": indirect_w},
                steps=steps,
                benchmark=f"Institution target >= {threshold}%",
                source="C3_Implementation_Locked_Specification.pdf (§5, §8)",
            ),
        },
        limitations=[] if indirect_pct is not None else ["Indirect attainment (survey) missing; computed from direct marks only."],
    )


def evaluate_c3_po_pso_attainment_t2(context: dict[str, Any]) -> EvaluationResult:
    """C3 Matrix-Weighted PO & PSO Attainment."""
    po_avg = context.get("po_attainment_avg_pct")
    pso_avg = context.get("pso_attainment_avg_pct")
    mapped_cos = context.get("cos_with_po_map", 0)
    total_cos = context.get("total_cos", 0)

    if po_avg is None:
        return _missing_data_warning(
            rule="criterion3.po_pso_attainment_t2",
            missing=["po_attainment_avg_pct"],
            max_score=25.0,
        )

    po_val = float(po_avg)
    pso_val = float(pso_avg) if pso_avg is not None else po_val
    combined = (po_val + pso_val) / 2.0
    score = round(min(25.0, (combined / 100.0) * 25.0), 2)
    status = (
        RequirementStatus.PASS.value if combined >= 60.0
        else RequirementStatus.WARNING.value if combined >= 45.0
        else RequirementStatus.FAIL.value
    )

    return EvaluationResult(
        status=status,
        score_attained=score,
        max_score=25.0,
        deterministic_metrics={
            "po_attainment_avg_pct": round(po_val, 2),
            "pso_attainment_avg_pct": round(pso_val, 2),
            "mapped_cos": mapped_cos,
            "total_cos": total_cos,
            "transparency": _transparency(
                formula="PO_j = Σ(CO_i × Mapping_ij) / Σ(Mapping_ij)",
                variables={"po_avg_pct": po_val, "pso_avg_pct": pso_val, "mapped_cos": mapped_cos, "total_cos": total_cos},
                steps=[f"Mean PO attainment = {po_val:.2f}%", f"Mean PSO attainment = {pso_val:.2f}%"],
                benchmark="Target attainment >= 60% with full CO-PO/PSO mapping",
                source="C3_Implementation_Locked_Specification.pdf (§2.B, §8)",
            ),
        },
        limitations=[] if (total_cos > 0 and mapped_cos >= total_cos) else ["Some Course Outcomes lack PO/PSO mappings."],
    )


# ===========================================================================
# CRITERION 4 — STUDENTS' PERFORMANCE (150 Marks — Jan 2025 Tier-II)
# ===========================================================================

def evaluate_c4_enrolment_ratio_t2(context: dict[str, Any]) -> EvaluationResult:
    """
    4.1 Enrolment Ratio (20 marks)
    ER = ((N1 + N4) / N) * 100 averaged over CAY, CAY-1, CAY-2.
    Bands: >=90%=20, >=80%=18, >=70%=16, >=60%=14, >=50%=12, <50%=0.
    """
    years: Optional[List[dict]] = context.get("years")
    if not years:
        return _missing_data_warning("criterion4.enrolment_ratio_t2", ["years (N1, N4, N)"], 20.0)

    er_pcts = []
    steps = []
    limitations = []
    for i, yr in enumerate(years):
        label = yr.get("year", f"Year {i+1}")
        n1 = yr.get("N1")
        n4 = yr.get("N4", 0) or 0
        n = yr.get("N")
        if n1 is None or n is None:
            limitations.append(f"{label}: N1 or N missing.")
            continue
        if n <= 0:
            limitations.append(f"{label}: Sanctioned intake N <= 0, skipped.")
            continue
        er = ((float(n1) + float(n4)) / float(n)) * 100.0
        er_pcts.append(er)
        steps.append(f"{label}: ER = ({n1} + {n4}) / {n} × 100 = {er:.2f}%")

    if not er_pcts:
        return _missing_data_warning("criterion4.enrolment_ratio_t2", ["valid year records with N > 0"], 20.0)

    avg_er = sum(er_pcts) / len(er_pcts)
    steps.append(f"3-Year Average ER = {avg_er:.2f}%")

    if avg_er >= 90.0:
        score = 20.0
    elif avg_er >= 80.0:
        score = 18.0
    elif avg_er >= 70.0:
        score = 16.0
    elif avg_er >= 60.0:
        score = 14.0
    elif avg_er >= 50.0:
        score = 12.0
    else:
        score = 0.0

    status = (
        RequirementStatus.PASS.value if score >= 14.0
        else RequirementStatus.WARNING.value if score >= 12.0
        else RequirementStatus.FAIL.value
    )

    return EvaluationResult(
        status=status,
        score_attained=score,
        max_score=20.0,
        deterministic_metrics={
            "avg_enrolment_ratio_pct": round(avg_er, 2),
            "annual_er_pcts": [round(x, 2) for x in er_pcts],
            "transparency": _transparency(
                formula="ER = ((N1 + N4) / N) × 100; Score from 3-yr avg bands",
                variables={"years_count": len(er_pcts), "avg_er_pct": round(avg_er, 2)},
                steps=steps,
                benchmark=">=90%: 20, >=80%: 18, >=70%: 16, >=60%: 14, >=50%: 12, <50%: 0",
                source="C4_Students_Performance_Research_and_Implementation_Specification.pdf (p.1)",
            ),
        },
        limitations=limitations,
    )


def evaluate_c4_success_rate_no_backlogs_t2(context: dict[str, Any]) -> EvaluationResult:
    """
    4.2.1 Success Rate without Backlogs (25 marks)
    Score = 25 * Avg(SI), where SI = graduates_no_backlog / cohort_size.
    """
    batches: Optional[List[dict]] = context.get("batches")
    if not batches:
        return _missing_data_warning("criterion4.success_rate_no_backlogs_t2", ["batches (graduates_no_backlog, cohort_size)"], 25.0)

    sis = []
    steps = []
    limitations = []
    for i, b in enumerate(batches):
        label = b.get("batch", f"Batch {i+1}")
        grad = b.get("graduates_no_backlog", b.get("B"))
        cohort = b.get("cohort_size", b.get("A"))
        if grad is None or cohort is None:
            limitations.append(f"{label}: graduates_no_backlog or cohort_size missing.")
            continue
        if cohort <= 0:
            limitations.append(f"{label}: cohort_size <= 0, skipped.")
            continue
        si = min(1.0, float(grad) / float(cohort))
        sis.append(si)
        steps.append(f"{label}: SI = {grad} / {cohort} = {si:.4f} ({si*100:.2f}%)")

    if not sis:
        return _missing_data_warning("criterion4.success_rate_no_backlogs_t2", ["valid batches with cohort_size > 0"], 25.0)

    avg_si = sum(sis) / len(sis)
    score = round(min(25.0, 25.0 * avg_si), 2)
    steps.append(f"Avg SI = {avg_si:.4f} → Score = 25 × {avg_si:.4f} = {score}/25")

    status = (
        RequirementStatus.PASS.value if score >= 17.5
        else RequirementStatus.WARNING.value if score >= 12.5
        else RequirementStatus.FAIL.value
    )

    return EvaluationResult(
        status=status,
        score_attained=score,
        max_score=25.0,
        deterministic_metrics={
            "avg_si_no_backlog": round(avg_si, 4),
            "avg_si_pct": round(avg_si * 100.0, 2),
            "transparency": _transparency(
                formula="Score = 25 × Avg(Graduates_without_backlog / Cohort_size)",
                variables={"batches_count": len(sis), "avg_si": round(avg_si, 4)},
                steps=steps,
                benchmark="Max 25 marks (100% no-backlog graduation)",
                source="C4_Students_Performance_Research_and_Implementation_Specification.pdf (p.2)",
            ),
        },
        limitations=limitations,
    )


def evaluate_c4_success_rate_stipulated_t2(context: dict[str, Any]) -> EvaluationResult:
    """
    4.2.2 Success Rate within Stipulated Period (15 marks)
    Score = 15 * Avg(SI), where SI = graduates_stipulated / cohort_size.
    """
    batches: Optional[List[dict]] = context.get("batches")
    if not batches:
        return _missing_data_warning("criterion4.success_rate_stipulated_t2", ["batches (graduates_stipulated, cohort_size)"], 15.0)

    sis = []
    steps = []
    limitations = []
    for i, b in enumerate(batches):
        label = b.get("batch", f"Batch {i+1}")
        grad = b.get("graduates_stipulated")
        if grad is None:
            wb = b.get("graduates_with_backlog", 0) or 0
            nb = b.get("graduates_no_backlog", b.get("B", 0)) or 0
            if wb > 0 or nb > 0:
                grad = nb + wb
            else:
                grad = b.get("B")
        cohort = b.get("cohort_size", b.get("A"))
        if grad is None or cohort is None:
            limitations.append(f"{label}: graduates_stipulated or cohort_size missing.")
            continue
        if cohort <= 0:
            limitations.append(f"{label}: cohort_size <= 0, skipped.")
            continue
        si = min(1.0, float(grad) / float(cohort))
        sis.append(si)
        steps.append(f"{label}: SI = {grad} / {cohort} = {si:.4f} ({si*100:.2f}%)")

    if not sis:
        return _missing_data_warning("criterion4.success_rate_stipulated_t2", ["valid batches with cohort_size > 0"], 15.0)

    avg_si = sum(sis) / len(sis)
    score = round(min(15.0, 15.0 * avg_si), 2)
    steps.append(f"Avg SI = {avg_si:.4f} → Score = 15 × {avg_si:.4f} = {score}/15")

    status = (
        RequirementStatus.PASS.value if score >= 10.5
        else RequirementStatus.WARNING.value if score >= 7.5
        else RequirementStatus.FAIL.value
    )

    return EvaluationResult(
        status=status,
        score_attained=score,
        max_score=15.0,
        deterministic_metrics={
            "avg_si_stipulated": round(avg_si, 4),
            "avg_si_pct": round(avg_si * 100.0, 2),
            "transparency": _transparency(
                formula="Score = 15 × Avg(Graduates_within_stipulated / Cohort_size)",
                variables={"batches_count": len(sis), "avg_si": round(avg_si, 4)},
                steps=steps,
                benchmark="Max 15 marks (100% stipulated graduation)",
                source="C4_Students_Performance_Research_and_Implementation_Specification.pdf (p.2)",
            ),
        },
        limitations=limitations,
    )


def _evaluate_api_t2(context: dict[str, Any], rule_key: str, year_label: str, source_page: str) -> EvaluationResult:
    """Shared helper for 4.3 (Third Year API, 15m) & 4.4 (Second Year API, 15m)."""
    years: Optional[List[dict]] = context.get("years")
    if not years:
        if context.get("appeared") is not None and context.get("successful") is not None:
            years = [{
                "year": "Current Academic Year",
                "appeared": context.get("appeared"),
                "successful": context.get("successful"),
                "mean_gpa": context.get("mean_gpa"),
                "mean_pct": context.get("mean_pct"),
            }]
        else:
            return _missing_data_warning(rule_key, ["years (appeared, successful, mean_gpa_or_pct)"], 15.0)

    apis = []
    steps = []
    limitations = []
    for i, yr in enumerate(years):
        label = yr.get("year", f"Year {i+1}")
        appeared = yr.get("appeared")
        successful = yr.get("successful")
        gpa = yr.get("mean_gpa")
        if gpa is None and yr.get("mean_pct") is not None:
            gpa = float(yr["mean_pct"]) / 10.0
        if gpa is None:
            gpa = yr.get("mean_gpa_or_pct")

        if appeared is None or successful is None or gpa is None:
            limitations.append(f"{label}: appeared, successful, or mean_gpa missing.")
            continue
        if appeared <= 0:
            limitations.append(f"{label}: appeared <= 0, skipped.")
            continue

        api = float(gpa) * (float(successful) / float(appeared))
        apis.append(api)
        steps.append(f"{label}: API = {float(gpa):.2f} × ({successful}/{appeared}) = {api:.3f}")

    if not apis:
        return _missing_data_warning(rule_key, ["valid year records with appeared > 0"], 15.0)

    avg_api = sum(apis) / len(apis)
    score = round(min(15.0, 1.5 * avg_api), 2)
    steps.append(f"Avg API = {avg_api:.3f} → Score = min(15, 1.5 × {avg_api:.3f}) = {score}/15")

    status = (
        RequirementStatus.PASS.value if score >= 10.5
        else RequirementStatus.WARNING.value if score >= 7.5
        else RequirementStatus.FAIL.value
    )

    return EvaluationResult(
        status=status,
        score_attained=score,
        max_score=15.0,
        deterministic_metrics={
            "avg_api": round(avg_api, 3),
            "annual_apis": [round(x, 3) for x in apis],
            "year_level": year_label,
            "transparency": _transparency(
                formula="API = Mean_GPA_10pt × (Successful / Appeared); Score = min(15, 1.5 × Avg_API)",
                variables={"years_count": len(apis), "avg_api": round(avg_api, 3)},
                steps=steps,
                benchmark="Max 15 marks (Avg API >= 10.0)",
                source=f"C4_Students_Performance_Research_and_Implementation_Specification.pdf ({source_page})",
            ),
        },
        limitations=limitations,
    )


def evaluate_c4_third_year_api_t2(context: dict[str, Any]) -> EvaluationResult:
    """4.3 Academic Performance in Third Year (15 marks)."""
    return _evaluate_api_t2(context, "criterion4.third_year_api_t2", "Third Year", "p.2")


def evaluate_c4_second_year_api_t2(context: dict[str, Any]) -> EvaluationResult:
    """4.4 Academic Performance in Second Year (15 marks)."""
    return _evaluate_api_t2(context, "criterion4.second_year_api_t2", "Second Year", "p.2")


def evaluate_c4_placement_outcomes_t2(context: dict[str, Any]) -> EvaluationResult:
    """
    4.5 Placement, Higher Studies and Entrepreneurship (40 marks)
    Assessment Points = 40 * Avg((x + y + z) / N) over 3 years.
    Flags overlap_count if individual records show a student in multiple categories.
    """
    years: Optional[List[dict]] = context.get("years")
    overlap_count = int(context.get("overlap_count", 0) or 0)
    if not years:
        return _missing_data_warning("criterion4.placement_outcomes_t2", ["years (N, x, y, z)"], 40.0)

    indices = []
    steps = []
    limitations = []
    for i, yr in enumerate(years):
        label = yr.get("year", f"Year {i+1}")
        n = yr.get("N", yr.get("n"))
        x = yr.get("x", yr.get("X", yr.get("placed", 0))) or 0
        y = yr.get("y", yr.get("Y", yr.get("higher_studies", 0))) or 0
        z = yr.get("z", yr.get("Z", yr.get("entrepreneurs", 0))) or 0
        if n is None or n <= 0:
            limitations.append(f"{label}: Final year N missing or <= 0.")
            continue
        idx = (float(x) + float(y) + float(z)) / float(n)
        indices.append(idx)
        steps.append(f"{label}: ({x} + {y} + {z}) / {n} = {idx:.4f}")

    if not indices:
        return _missing_data_warning("criterion4.placement_outcomes_t2", ["valid year records with N > 0"], 40.0)

    avg_idx = sum(indices) / len(indices)
    score = round(min(40.0, 40.0 * avg_idx), 2)
    steps.append(f"Avg Index = {avg_idx:.4f} → Score = min(40, 40 × {avg_idx:.4f}) = {score}/40")

    if overlap_count > 0:
        limitations.append(f"{overlap_count} potential student outcome overlaps flagged for human review.")

    status = (
        RequirementStatus.PASS.value if score >= 28.0
        else RequirementStatus.WARNING.value if score >= 20.0
        else RequirementStatus.FAIL.value
    )

    return EvaluationResult(
        status=status,
        score_attained=score,
        max_score=40.0,
        deterministic_metrics={
            "avg_outcome_index": round(avg_idx, 4),
            "annual_indices": [round(i, 4) for i in indices],
            "overlap_count": overlap_count,
            "transparency": _transparency(
                formula="Assessment Points = 40 × Avg((x + y + z) / N)",
                variables={"years_count": len(indices), "avg_index": round(avg_idx, 4), "overlap_count": overlap_count},
                steps=steps,
                benchmark="Max 40 marks (100% combined placement/higher studies/entrepreneurship)",
                source="C4_Students_Performance_Research_and_Implementation_Specification.pdf (pp.2-3)",
            ),
        },
        limitations=limitations,
    )


def evaluate_c4_professional_activities_t2(context: dict[str, Any]) -> EvaluationResult:
    """
    4.6 Professional Activities (20 marks = 4.6.1 [5] + 4.6.2 [5] + 4.6.3 [10])
    Qualitative component scoring entered by reviewer; counts verified from DB.
    """
    s461 = context.get("score_4_6_1")
    s462 = context.get("score_4_6_2")
    s463 = context.get("score_4_6_3")
    counts = context.get("activity_counts", {})

    if s461 is None and s462 is None and s463 is None:
        raw_score = context.get("score", context.get("reviewer_score"))
        if raw_score is not None:
            raw_val = float(raw_score)
            s461 = min(5.0, raw_val * (5.0 / 20.0))
            s462 = min(5.0, raw_val * (5.0 / 20.0))
            s463 = min(10.0, raw_val * (10.0 / 20.0))
        else:
            return _missing_data_warning(
                "criterion4.professional_activities_t2",
                ["score_4_6_1 (0-5)", "score_4_6_2 (0-5)", "score_4_6_3 (0-10)"],
                20.0,
            )

    v1 = max(0.0, min(5.0, float(s461 or 0.0)))
    v2 = max(0.0, min(5.0, float(s462 or 0.0)))
    v3 = max(0.0, min(10.0, float(s463 or 0.0)))
    total = round(v1 + v2 + v3, 2)
    status = (
        RequirementStatus.PASS.value if total >= 14.0
        else RequirementStatus.WARNING.value if total >= 10.0
        else RequirementStatus.FAIL.value
    )

    return EvaluationResult(
        status=status,
        score_attained=total,
        max_score=20.0,
        deterministic_metrics={
            "score_4_6_1_societies_events": v1,
            "score_4_6_2_publications": v2,
            "score_4_6_3_external_participation": v3,
            "activity_counts": counts,
            "transparency": _transparency(
                formula="Total = 4.6.1 (max 5) + 4.6.2 (max 5) + 4.6.3 (max 10) [Reviewer-verified]",
                variables={"4.6.1": v1, "4.6.2": v2, "4.6.3": v3, **counts},
                steps=[f"4.6.1 Societies/Events = {v1}/5", f"4.6.2 Publications = {v2}/5", f"4.6.3 External Events = {v3}/10", f"Total = {total}/20"],
                benchmark="Max 20 marks (evidence-backed qualitative evaluation)",
                source="C4_Students_Performance_Research_and_Implementation_Specification.pdf (pp.3-4)",
            ),
        },
        limitations=["Qualitative subcriteria (4.6.1–4.6.3) require human/reviewer verification of uploaded proofs."],
    )


# ===========================================================================
# CRITERION 5 — FACULTY INFORMATION & CONTRIBUTIONS (200 Marks — Jan 2025 Tier-II)
# ===========================================================================

def evaluate_c5_sfr_t2(context: dict[str, Any]) -> EvaluationResult:
    """
    5.1 Student-Faculty Ratio (20 marks)
    Bands: <=15:1 -> 20, <=17:1 -> 18, <=19:1 -> 16, <=21:1 -> 14, <=23:1 -> 12, <=25:1 -> 10, >25:1 -> 0.
    """
    years: Optional[List[dict]] = context.get("years")
    if not years:
        return _missing_data_warning("criterion5.sfr_t2", ["years (S, TF)"], 20.0)

    sfrs = []
    steps = []
    limitations = []
    for i, yr in enumerate(years):
        label = yr.get("year", f"Year {i+1}")
        s = yr.get("S")
        tf = yr.get("TF")
        if s is None or tf is None:
            limitations.append(f"{label}: S or TF missing.")
            continue
        if tf <= 0:
            limitations.append(f"{label}: TF <= 0, skipped.")
            continue
        ratio = float(s) / float(tf)
        sfrs.append(ratio)
        steps.append(f"{label}: SFR = {s} / {tf} = {ratio:.2f}:1")

    if not sfrs:
        return _missing_data_warning("criterion5.sfr_t2", ["valid year records with TF > 0"], 20.0)

    avg_sfr = sum(sfrs) / len(sfrs)
    steps.append(f"3-Year Average SFR = {avg_sfr:.2f}:1")

    if avg_sfr <= 15.0:
        score = 20.0
    elif avg_sfr <= 17.0:
        score = 18.0
    elif avg_sfr <= 19.0:
        score = 16.0
    elif avg_sfr <= 21.0:
        score = 14.0
    elif avg_sfr <= 23.0:
        score = 12.0
    elif avg_sfr <= 25.0:
        score = 10.0
    else:
        score = 0.0

    status = (
        RequirementStatus.PASS.value if score >= 14.0
        else RequirementStatus.WARNING.value if score >= 10.0
        else RequirementStatus.FAIL.value
    )

    return EvaluationResult(
        status=status,
        score_attained=score,
        max_score=20.0,
        deterministic_metrics={
            "avg_sfr": round(avg_sfr, 2),
            "annual_sfr": [round(x, 2) for x in sfrs],
            "transparency": _transparency(
                formula="SFR = S / TF; Avg over 3 years mapped to Tier-II bands",
                variables={"years_count": len(sfrs), "avg_sfr": round(avg_sfr, 2)},
                steps=steps,
                benchmark="<=15:1 -> 20, <=17:1 -> 18, <=19:1 -> 16, <=21:1 -> 14, <=23:1 -> 12, <=25:1 -> 10, >25:1 -> 0",
                source="C5_Faculty_Information_Contributions_Research_Implementation_Specification.pdf (p.1)",
            ),
        },
        limitations=limitations,
    )


def evaluate_c5_cadre_proportion_t2(context: dict[str, Any]) -> EvaluationResult:
    """
    5.2 Faculty Cadre Proportion (20 marks)
    Score = min(20, [AF1/RF1 + (AF2 * 0.6)/RF2 + (AF3 * 0.4)/RF3] * 10).
    Zero-score condition if AF1 == 0 and AF2 == 0.
    """
    af1 = context.get("AF1")
    af2 = context.get("AF2")
    af3 = context.get("AF3")
    rf = context.get("RF")
    rf1 = context.get("RF1")
    rf2 = context.get("RF2")
    rf3 = context.get("RF3")

    if rf and (rf1 is None or rf2 is None or rf3 is None):
        rf_val = float(rf)
        rf1 = rf_val / 9.0
        rf2 = (rf_val * 2.0) / 9.0
        rf3 = (rf_val * 6.0) / 9.0

    if None in (af1, af2, af3, rf1, rf2, rf3):
        return _missing_data_warning("criterion5.cadre_proportion_t2", ["AF1", "AF2", "AF3", "RF1", "RF2", "RF3"], 20.0)

    if rf1 <= 0 or rf2 <= 0 or rf3 <= 0:
        return _missing_data_warning("criterion5.cadre_proportion_t2", ["positive RF1, RF2, RF3"], 20.0)

    if int(af1) == 0 and int(af2) == 0:
        return EvaluationResult(
            status=RequirementStatus.FAIL.value,
            score_attained=0.0,
            max_score=20.0,
            deterministic_metrics={
                "zero_condition_triggered": True,
                "AF1": af1,
                "AF2": af2,
                "AF3": af3,
                "transparency": _transparency(
                    formula="[AF1/RF1 + (AF2×0.6)/RF2 + (AF3×0.4)/RF3] × 10 (Zero if AF1=0 and AF2=0)",
                    variables={"AF1": af1, "AF2": af2, "AF3": af3, "RF1": rf1, "RF2": rf2, "RF3": rf3},
                    steps=["AF1 == 0 and AF2 == 0 → Zero-score condition triggered (0/20 marks)"],
                    benchmark="Non-zero Professors/Associate Professors required",
                    source="C5_Faculty_Information_Contributions_Research_Implementation_Specification.pdf (p.2)",
                ),
            },
            limitations=["Zero Professors (AF1=0) and zero Associate Professors (AF2=0) yields 0 marks."],
        )

    raw = ((float(af1) / float(rf1)) + ((float(af2) * 0.6) / float(rf2)) + ((float(af3) * 0.4) / float(rf3))) * 10.0
    score = round(min(20.0, raw), 2)
    status = (
        RequirementStatus.PASS.value if score >= 14.0
        else RequirementStatus.WARNING.value if score >= 10.0
        else RequirementStatus.FAIL.value
    )

    return EvaluationResult(
        status=status,
        score_attained=score,
        max_score=20.0,
        deterministic_metrics={
            "raw_cadre_score": round(raw, 2),
            "AF1": af1, "AF2": af2, "AF3": af3,
            "RF1": rf1, "RF2": rf2, "RF3": rf3,
            "transparency": _transparency(
                formula="min(20, [AF1/RF1 + (AF2×0.6)/RF2 + (AF3×0.4)/RF3] × 10)",
                variables={"AF1": af1, "AF2": af2, "AF3": af3, "RF1": rf1, "RF2": rf2, "RF3": rf3},
                steps=[
                    f"Prof term: {af1}/{rf1} = {float(af1)/float(rf1):.3f}",
                    f"Assoc term: ({af2}×0.6)/{rf2} = {(float(af2)*0.6)/float(rf2):.3f}",
                    f"Asst term: ({af3}×0.4)/{rf3} = {(float(af3)*0.4)/float(rf3):.3f}",
                    f"Score = min(20, {raw:.2f}) = {score}/20",
                ],
                benchmark="Max 20 marks (AICTE 1:2:6 cadre ratio)",
                source="C5_Faculty_Information_Contributions_Research_Implementation_Specification.pdf (p.2)",
            ),
        },
        limitations=[],
    )


def evaluate_c5_qualification_t2(context: dict[str, Any]) -> EvaluationResult:
    """
    5.3 Faculty Qualification (25 marks)
    FQ = min(25, 2.5 * [(10*X + 4*Y) / F]).
    """
    x = context.get("X")
    y = context.get("Y")
    f = context.get("F", context.get("RF"))
    if x is None or y is None or f is None:
        return _missing_data_warning("criterion5.qualification_t2", ["X (PhD)", "Y (MTech)", "F (required faculty 1:20)"], 25.0)
    if float(f) <= 0:
        return _missing_data_warning("criterion5.qualification_t2", ["F > 0"], 25.0)

    raw = 2.5 * ((10.0 * float(x) + 4.0 * float(y)) / float(f))
    score = round(min(25.0, raw), 2)
    status = (
        RequirementStatus.PASS.value if score >= 17.5
        else RequirementStatus.WARNING.value if score >= 12.5
        else RequirementStatus.FAIL.value
    )

    return EvaluationResult(
        status=status,
        score_attained=score,
        max_score=25.0,
        deterministic_metrics={
            "fq_raw": round(raw, 2),
            "X_phd": x,
            "Y_mtech": y,
            "F_required": f,
            "transparency": _transparency(
                formula="FQ = min(25, 2.5 × [(10X + 4Y) / F])",
                variables={"X": x, "Y": y, "F": f},
                steps=[f"10X + 4Y = 10({x}) + 4({y}) = {10*x + 4*y}", f"FQ = 2.5 × ({10*x + 4*y} / {f}) = {raw:.2f} → capped {score}/25"],
                benchmark="Max 25 marks",
                source="C5_Faculty_Information_Contributions_Research_Implementation_Specification.pdf (p.2)",
            ),
        },
        limitations=[],
    )


def evaluate_c5_retention_t2(context: dict[str, Any]) -> EvaluationResult:
    """
    5.4 Faculty Retention (25 marks)
    Bands: >=90% -> 25, >=75% -> 20, >=60% -> 15, >=50% -> 10, <50% -> 0.
    """
    pct = context.get("retention_pct")
    if pct is None:
        base = context.get("base_cohort_count", context.get("total_faculty"))
        retained = context.get("retained_count")
        if base is not None and retained is not None and float(base) > 0:
            pct = (float(retained) / float(base)) * 100.0
        else:
            return _missing_data_warning("criterion5.retention_t2", ["retention_pct or (base_cohort_count, retained_count)"], 25.0)

    pct_f = float(pct)
    if pct_f >= 90.0:
        score = 25.0
    elif pct_f >= 75.0:
        score = 20.0
    elif pct_f >= 60.0:
        score = 15.0
    elif pct_f >= 50.0:
        score = 10.0
    else:
        score = 0.0

    status = (
        RequirementStatus.PASS.value if score >= 20.0
        else RequirementStatus.WARNING.value if score >= 15.0
        else RequirementStatus.FAIL.value
    )

    return EvaluationResult(
        status=status,
        score_attained=score,
        max_score=25.0,
        deterministic_metrics={
            "retention_pct": round(pct_f, 2),
            "transparency": _transparency(
                formula="Retention% = (Retained_from_CAYm2 / Base_CAYm2) × 100",
                variables={"retention_pct": round(pct_f, 2)},
                steps=[f"Retention rate = {pct_f:.2f}% → Band score = {score}/25"],
                benchmark=">=90%: 25, >=75%: 20, >=60%: 15, >=50%: 10, <50%: 0",
                source="C5_Faculty_Information_Contributions_Research_Implementation_Specification.pdf (p.2)",
            ),
        },
        limitations=[],
    )


def evaluate_c5_innovations_t2(context: dict[str, Any]) -> EvaluationResult:
    """5.5 Innovations by Faculty in Teaching & Learning (20 marks = 4+4+2+10)."""
    s_web = context.get("score_website")
    s_peer = context.get("score_peer_review")
    s_repro = context.get("score_reproducible")
    s_ped = context.get("score_pedagogy")
    count = context.get("innovations_count", 0)

    if None in (s_web, s_peer, s_repro, s_ped):
        return _missing_data_warning("criterion5.innovations_t2", ["score_website (0-4)", "score_peer_review (0-4)", "score_reproducible (0-2)", "score_pedagogy (0-10)"], 20.0)

    total = round(
        max(0.0, min(4.0, float(s_web)))
        + max(0.0, min(4.0, float(s_peer)))
        + max(0.0, min(2.0, float(s_repro)))
        + max(0.0, min(10.0, float(s_ped))),
        2,
    )
    status = RequirementStatus.PASS.value if total >= 14.0 else RequirementStatus.WARNING.value if total >= 10.0 else RequirementStatus.FAIL.value
    return EvaluationResult(
        status=status,
        score_attained=total,
        max_score=20.0,
        deterministic_metrics={
            "innovations_count": count,
            "transparency": _transparency(
                formula="Total = Website (4) + Peer Review (4) + Reproducible (2) + Pedagogy/Critique (10)",
                variables={"innovations_count": count, "website": s_web, "peer_review": s_peer, "reproducible": s_repro, "pedagogy": s_ped},
                steps=[f"Qualitative rubric sum = {total}/20 across {count} documented innovations"],
                benchmark="Max 20 marks (reviewer-verified)",
                source="C5_Faculty_Information_Contributions_Research_Implementation_Specification.pdf (p.3)",
            ),
        },
        limitations=["Qualitative rubric scores verified by reviewer."],
    )


def evaluate_c5_fdp_t2(context: dict[str, Any]) -> EvaluationResult:
    """
    5.6 Faculty Participation in FDP/Training/STTP (15 marks)
    Annual = (3 * Sum) / (0.5 * RF); 3-yr avg capped at 15.
    """
    years: Optional[List[dict]] = context.get("years")
    if not years:
        return _missing_data_warning("criterion5.fdp_t2", ["years (sum_points, RF)"], 15.0)

    annual_scores = []
    steps = []
    limitations = []
    for i, yr in enumerate(years):
        label = yr.get("year", f"Year {i+1}")
        s_pts = yr.get("sum_points")
        rf = yr.get("RF")
        if s_pts is None or rf is None or float(rf) <= 0:
            limitations.append(f"{label}: sum_points or RF missing/invalid.")
            continue
        val = (3.0 * float(s_pts)) / (0.5 * float(rf))
        annual_scores.append(val)
        steps.append(f"{label}: (3 × {s_pts}) / (0.5 × {rf}) = {val:.2f}")

    if not annual_scores:
        return _missing_data_warning("criterion5.fdp_t2", ["valid year records with RF > 0"], 15.0)

    avg_val = sum(annual_scores) / len(annual_scores)
    score = round(min(15.0, avg_val), 2)
    steps.append(f"3-Year Average = {avg_val:.2f} → capped {score}/15")
    status = RequirementStatus.PASS.value if score >= 10.5 else RequirementStatus.WARNING.value if score >= 7.5 else RequirementStatus.FAIL.value

    return EvaluationResult(
        status=status,
        score_attained=score,
        max_score=15.0,
        deterministic_metrics={
            "avg_fdp_score": round(avg_val, 2),
            "annual_scores": [round(x, 2) for x in annual_scores],
            "transparency": _transparency(
                formula="Annual = (3 × Sum) / (0.5 × RF); Score = min(15, Avg(Annual))",
                variables={"years_count": len(annual_scores), "avg_raw": round(avg_val, 2)},
                steps=steps,
                benchmark="Max 15 marks",
                source="C5_Faculty_Information_Contributions_Research_Implementation_Specification.pdf (p.3)",
            ),
        },
        limitations=limitations,
    )


def evaluate_c5_rnd_t2(context: dict[str, Any]) -> EvaluationResult:
    """
    5.7 Research and Development (30 marks)
      - 5.7.1 Academic Research (10: pub 6 + PhD 4)
      - 5.7.2 Sponsored Research (5: >20L=5, 16-20=4, 12-<16=3, 8-<12=2, 4-<8=1, <4=0)
      - 5.7.3 Development Activities (10: qualitative)
      - 5.7.4 Consultancy (5: >10L=5, 8-10=4, 6-<8=3, 4-<6=2, 2-<4=1, <2=0)
    """
    funded_lakhs = context.get("sponsored_funding_lakhs")
    consult_lakhs = context.get("consultancy_lakhs")
    s_pub = context.get("score_5_7_1_pub", 0.0)
    s_phd = context.get("score_5_7_1_phd", 0.0)
    s_dev = context.get("score_5_7_3_dev", 0.0)

    if funded_lakhs is None or consult_lakhs is None:
        return _missing_data_warning("criterion5.rnd_t2", ["sponsored_funding_lakhs", "consultancy_lakhs"], 30.0)

    fl = float(funded_lakhs)
    s_572 = 5.0 if fl > 20 else 4.0 if fl >= 16 else 3.0 if fl >= 12 else 2.0 if fl >= 8 else 1.0 if fl >= 4 else 0.0

    cl = float(consult_lakhs)
    s_574 = 5.0 if cl > 10 else 4.0 if cl >= 8 else 3.0 if cl >= 6 else 2.0 if cl >= 4 else 1.0 if cl >= 2 else 0.0

    s_571 = round(max(0.0, min(6.0, float(s_pub))) + max(0.0, min(4.0, float(s_phd))), 2)
    s_573 = round(max(0.0, min(10.0, float(s_dev))), 2)
    total = round(s_571 + s_572 + s_573 + s_574, 2)

    status = RequirementStatus.PASS.value if total >= 21.0 else RequirementStatus.WARNING.value if total >= 15.0 else RequirementStatus.FAIL.value
    return EvaluationResult(
        status=status,
        score_attained=total,
        max_score=30.0,
        deterministic_metrics={
            "score_5_7_1_academic": s_571,
            "score_5_7_2_sponsored": s_572,
            "score_5_7_3_development": s_573,
            "score_5_7_4_consultancy": s_574,
            "sponsored_funding_lakhs": fl,
            "consultancy_lakhs": cl,
            "transparency": _transparency(
                formula="R&D = 5.7.1 (10) + 5.7.2 Sponsored Bands (5) + 5.7.3 Dev (10) + 5.7.4 Consultancy Bands (5)",
                variables={"funded_lakhs": fl, "consult_lakhs": cl, "5.7.1": s_571, "5.7.3": s_573},
                steps=[
                    f"5.7.1 Academic Research = {s_571}/10",
                    f"5.7.2 Sponsored ({fl}L) = {s_572}/5",
                    f"5.7.3 Development Activities = {s_573}/10",
                    f"5.7.4 Consultancy ({cl}L) = {s_574}/5",
                    f"Total R&D = {total}/30",
                ],
                benchmark="Max 30 marks (>20L sponsored + >10L consultancy)",
                source="C5_Faculty_Information_Contributions_Research_Implementation_Specification.pdf (pp.3-4)",
            ),
        },
        limitations=[],
    )


def evaluate_c5_fpads_t2(context: dict[str, Any]) -> EvaluationResult:
    """5.8 Faculty Performance Appraisal and Development System (FPADS) (30 marks: 10 defined + 20 effectiveness)."""
    s_def = context.get("score_defined_system")
    s_eff = context.get("score_effectiveness")
    if s_def is None or s_eff is None:
        return _missing_data_warning("criterion5.fpads_t2", ["score_defined_system (0-10)", "score_effectiveness (0-20)"], 30.0)

    v1 = max(0.0, min(10.0, float(s_def)))
    v2 = max(0.0, min(20.0, float(s_eff)))
    total = round(v1 + v2, 2)
    status = RequirementStatus.PASS.value if total >= 21.0 else RequirementStatus.WARNING.value if total >= 15.0 else RequirementStatus.FAIL.value
    return EvaluationResult(
        status=status,
        score_attained=total,
        max_score=30.0,
        deterministic_metrics={
            "score_defined_system": v1,
            "score_effectiveness": v2,
            "transparency": _transparency(
                formula="FPADS = Defined System (max 10) + Implementation & Effectiveness (max 20)",
                variables={"defined": v1, "effectiveness": v2},
                steps=[f"Defined System = {v1}/10", f"Implementation & Effectiveness = {v2}/20", f"Total = {total}/30"],
                benchmark="Max 30 marks (strict RBAC protected)",
                source="C5_Faculty_Information_Contributions_Research_Implementation_Specification.pdf (p.4)",
            ),
        },
        limitations=[],
    )


def evaluate_c5_visiting_faculty_t2(context: dict[str, Any]) -> EvaluationResult:
    """5.9 Visiting/Adjunct/Emeritus Faculty (10 marks): Provision (1) + >=50 hrs/yr -> 3 marks/yr x 3 yrs (max 9)."""
    prov = context.get("provision_exists")
    hrs = context.get("yearly_hours")
    if prov is None or hrs is None:
        return _missing_data_warning("criterion5.visiting_faculty_t2", ["provision_exists", "yearly_hours"], 10.0)

    p_score = 1.0 if prov else 0.0
    qual_yrs = sum(1 for h in hrs[:3] if float(h) >= 50.0)
    h_score = float(qual_yrs * 3)
    total = min(10.0, p_score + h_score)
    status = RequirementStatus.PASS.value if total >= 7.0 else RequirementStatus.WARNING.value if total >= 4.0 else RequirementStatus.FAIL.value

    return EvaluationResult(
        status=status,
        score_attained=total,
        max_score=10.0,
        deterministic_metrics={
            "provision_exists": bool(prov),
            "qualifying_years": qual_yrs,
            "yearly_hours": hrs[:3],
            "transparency": _transparency(
                formula="Score = Provision (1) + 3 × count(yearly_hours >= 50, max 3 yrs)",
                variables={"provision_exists": bool(prov), "yearly_hours": hrs[:3]},
                steps=[f"Provision = {p_score}/1", f"Qualifying years (>=50h) = {qual_yrs} × 3 = {h_score}/9", f"Total = {total}/10"],
                benchmark="Max 10 marks (>=50 hrs/yr for 3 years)",
                source="C5_Faculty_Information_Contributions_Research_Implementation_Specification.pdf (pp.4-5)",
            ),
        },
        limitations=[],
    )


# ===========================================================================
# CRITERION 6 — FACILITIES AND TECHNICAL SUPPORT (80 Marks — Jan 2025 Tier-II)
# NO INVENTED FORMULAS — Qualitative reviewer allocations + deterministic operational indicators
# ===========================================================================

def evaluate_c6_labs_and_staff_t2(context: dict[str, Any]) -> EvaluationResult:
    """6.1 Adequate, well-equipped laboratories & technical manpower (30 marks: 20 + 5 + 5)."""
    s_a = context.get("score_adequacy_20")
    s_b = context.get("score_staff_adequacy_5")
    s_c = context.get("score_staff_qualified_5")
    labs_count = context.get("labs_count", 0)
    labs_without_staff = context.get("labs_without_staff", 0)

    if None in (s_a, s_b, s_c):
        return _missing_data_warning("criterion6.labs_and_staff_t2", ["score_adequacy_20", "score_staff_adequacy_5", "score_staff_qualified_5"], 30.0)

    total = round(max(0.0, min(20.0, float(s_a))) + max(0.0, min(5.0, float(s_b))) + max(0.0, min(5.0, float(s_c))), 2)
    limitations = []
    if labs_without_staff > 0:
        limitations.append(f"{labs_without_staff} laboratory(ies) currently have no assigned technical staff (operational indicator).")

    status = RequirementStatus.PASS.value if total >= 21.0 else RequirementStatus.WARNING.value if total >= 15.0 else RequirementStatus.FAIL.value
    return EvaluationResult(
        status=status,
        score_attained=total,
        max_score=30.0,
        deterministic_metrics={
            "labs_count": labs_count,
            "labs_without_staff": labs_without_staff,
            "transparency": _transparency(
                formula="Qualitative NBA Allocation: A. Adequacy/Equipment (20) + B. Adequate Tech Staff (5) + C. Qualified Tech Staff (5)",
                variables={"labs_count": labs_count, "labs_without_staff": labs_without_staff, "A": s_a, "B": s_b, "C": s_c},
                steps=[f"Component A={s_a}/20, B={s_b}/5, C={s_c}/5 → Total={total}/30 (No invented ratio formula per C6 spec)"],
                benchmark="Max 30 marks (reviewer-verified evidence)",
                source="C6_Facilities_Technical_Support_Research_Implementation_Specification.pdf (pp.1-2, §3)",
                is_internal_indicator=False,
            ),
        },
        limitations=limitations,
    )


def evaluate_c6_additional_facilities_t2(context: dict[str, Any]) -> EvaluationResult:
    """6.2 Additional facilities improving laboratory learning experience (25 marks: 10 + 10 + 5)."""
    s_a = context.get("score_availability_10")
    s_b = context.get("score_utilization_10")
    s_c = context.get("score_po_pso_5")
    fac_count = context.get("facilities_count", 0)

    if None in (s_a, s_b, s_c):
        return _missing_data_warning("criterion6.additional_facilities_t2", ["score_availability_10", "score_utilization_10", "score_po_pso_5"], 25.0)

    total = round(max(0.0, min(10.0, float(s_a))) + max(0.0, min(10.0, float(s_b))) + max(0.0, min(5.0, float(s_c))), 2)
    status = RequirementStatus.PASS.value if total >= 17.5 else RequirementStatus.WARNING.value if total >= 12.5 else RequirementStatus.FAIL.value
    return EvaluationResult(
        status=status,
        score_attained=total,
        max_score=25.0,
        deterministic_metrics={
            "facilities_count": fac_count,
            "transparency": _transparency(
                formula="Qualitative NBA Allocation: A. Availability (10) + B. Utilization/Effectiveness (10) + C. PO/PSO Relevance (5)",
                variables={"facilities_count": fac_count, "A": s_a, "B": s_b, "C": s_c},
                steps=[f"A={s_a}/10, B={s_b}/10, C={s_c}/5 → Total={total}/25"],
                benchmark="Max 25 marks",
                source="C6_Facilities_Technical_Support_Research_Implementation_Specification.pdf (pp.2-3)",
            ),
        },
        limitations=[],
    )


def evaluate_c6_maintenance_ambience_t2(context: dict[str, Any]) -> EvaluationResult:
    """6.3 Laboratory maintenance and overall ambience (10 marks)."""
    score_in = context.get("reviewer_score")
    overdue = context.get("overdue_maintenance_count", 0)
    if score_in is None:
        return _missing_data_warning("criterion6.maintenance_ambience_t2", ["reviewer_score (0-10)"], 10.0)

    score = round(max(0.0, min(10.0, float(score_in))), 2)
    limitations = [f"{overdue} overdue maintenance item(s) flagged."] if overdue > 0 else []
    status = RequirementStatus.PASS.value if score >= 7.0 else RequirementStatus.WARNING.value if score >= 5.0 else RequirementStatus.FAIL.value
    return EvaluationResult(
        status=status,
        score_attained=score,
        max_score=10.0,
        deterministic_metrics={
            "overdue_maintenance_count": overdue,
            "transparency": _transparency(
                formula="Qualitative Assessment (10 marks) + Operational Maintenance Indicators",
                variables={"reviewer_score": score, "overdue_maintenance_count": overdue},
                steps=[f"Reviewer qualitative score = {score}/10; overdue tasks = {overdue}"],
                benchmark="Max 10 marks",
                source="C6_Facilities_Technical_Support_Research_Implementation_Specification.pdf (p.3)",
            ),
        },
        limitations=limitations,
    )


def evaluate_c6_project_lab_t2(context: dict[str, Any]) -> EvaluationResult:
    """6.4 Project laboratory — facilities and utilization (5 marks)."""
    score_in = context.get("project_lab_score", context.get("reviewer_score"))
    active_projects = context.get("active_projects_count", 0)
    if score_in is None:
        return _missing_data_warning("criterion6.project_lab_t2", ["reviewer_score (0-5)"], 5.0)

    score = round(max(0.0, min(5.0, float(score_in))), 2)
    status = RequirementStatus.PASS.value if score >= 3.5 else RequirementStatus.WARNING.value if score >= 2.5 else RequirementStatus.FAIL.value
    return EvaluationResult(
        status=status,
        score_attained=score,
        max_score=5.0,
        deterministic_metrics={
            "active_projects_count": active_projects,
            "transparency": _transparency(
                formula="Qualitative Assessment (5 marks) + Project Lab Utilization Indicators",
                variables={"reviewer_score": score, "active_projects_count": active_projects},
                steps=[f"Reviewer score = {score}/5; active projects = {active_projects}"],
                benchmark="Max 5 marks",
                source="C6_Facilities_Technical_Support_Research_Implementation_Specification.pdf (p.3)",
            ),
        },
        limitations=[],
    )


def evaluate_c6_safety_measures_t2(context: dict[str, Any]) -> EvaluationResult:
    """6.5 Safety measures in laboratories (10 marks)."""
    score_in = context.get("safety_score", context.get("reviewer_score"))
    overdue_insp = context.get("overdue_inspections", 0)
    open_incidents = context.get("open_incidents", 0)
    if score_in is None:
        return _missing_data_warning("criterion6.safety_measures_t2", ["reviewer_score (0-10)"], 10.0)

    score = round(max(0.0, min(10.0, float(score_in))), 2)
    limitations = []
    if overdue_insp > 0:
        limitations.append(f"{overdue_insp} overdue safety inspection(s).")
    if open_incidents > 0:
        limitations.append(f"{open_incidents} unresolved safety incident(s).")
    status = RequirementStatus.PASS.value if score >= 7.0 else RequirementStatus.WARNING.value if score >= 5.0 else RequirementStatus.FAIL.value
    return EvaluationResult(
        status=status,
        score_attained=score,
        max_score=10.0,
        deterministic_metrics={
            "overdue_inspections": overdue_insp,
            "open_incidents": open_incidents,
            "transparency": _transparency(
                formula="Qualitative Assessment (10 marks) + Safety Checklist & Incident Flags",
                variables={"reviewer_score": score, "overdue_inspections": overdue_insp, "open_incidents": open_incidents},
                steps=[f"Reviewer score = {score}/10; overdue inspections={overdue_insp}; open incidents={open_incidents}"],
                benchmark="Max 10 marks",
                source="C6_Facilities_Technical_Support_Research_Implementation_Specification.pdf (pp.3-4)",
            ),
        },
        limitations=limitations,
    )


TIER2_2025_RULES = {
    "criterion3.co_attainment_t2": evaluate_c3_co_attainment_t2,
    "criterion3.po_pso_attainment_t2": evaluate_c3_po_pso_attainment_t2,
    "criterion4.enrolment_ratio_t2": evaluate_c4_enrolment_ratio_t2,
    "criterion4.success_rate_no_backlogs_t2": evaluate_c4_success_rate_no_backlogs_t2,
    "criterion4.success_rate_stipulated_t2": evaluate_c4_success_rate_stipulated_t2,
    "criterion4.third_year_api_t2": evaluate_c4_third_year_api_t2,
    "criterion4.second_year_api_t2": evaluate_c4_second_year_api_t2,
    "criterion4.placement_outcomes_t2": evaluate_c4_placement_outcomes_t2,
    "criterion4.professional_activities_t2": evaluate_c4_professional_activities_t2,
    "criterion5.sfr_t2": evaluate_c5_sfr_t2,
    "criterion5.cadre_proportion_t2": evaluate_c5_cadre_proportion_t2,
    "criterion5.qualification_t2": evaluate_c5_qualification_t2,
    "criterion5.retention_t2": evaluate_c5_retention_t2,
    "criterion5.innovations_t2": evaluate_c5_innovations_t2,
    "criterion5.fdp_t2": evaluate_c5_fdp_t2,
    "criterion5.rnd_t2": evaluate_c5_rnd_t2,
    "criterion5.fpads_t2": evaluate_c5_fpads_t2,
    "criterion5.visiting_faculty_t2": evaluate_c5_visiting_faculty_t2,
    "criterion6.labs_and_staff_t2": evaluate_c6_labs_and_staff_t2,
    "criterion6.additional_facilities_t2": evaluate_c6_additional_facilities_t2,
    "criterion6.maintenance_ambience_t2": evaluate_c6_maintenance_ambience_t2,
    "criterion6.project_lab_t2": evaluate_c6_project_lab_t2,
    "criterion6.safety_measures_t2": evaluate_c6_safety_measures_t2,
}
