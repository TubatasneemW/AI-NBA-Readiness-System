"""
Unit tests for NBA Tier-II 2025 deterministic evaluation rules.
Verifies exact formula implementations and boundary conditions matching docs/research/.
"""

import pytest
from app.business_rules.readiness_rules import RequirementStatus
from app.business_rules.tier2_2025_rules import (
    evaluate_c3_co_attainment_t2,
    evaluate_c3_po_pso_attainment_t2,
    evaluate_c4_enrolment_ratio_t2,
    evaluate_c4_success_rate_no_backlogs_t2,
    evaluate_c4_success_rate_stipulated_t2,
    evaluate_c4_second_year_api_t2,
    evaluate_c4_third_year_api_t2,
    evaluate_c4_placement_outcomes_t2,
    evaluate_c5_sfr_t2,
    evaluate_c5_qualification_t2,
    evaluate_c5_cadre_proportion_t2,
    evaluate_c5_retention_t2,
    evaluate_c5_rnd_t2,
    evaluate_c5_fdp_t2,
    evaluate_c5_visiting_faculty_t2,
)


def test_c4_enrolment_ratio_t2():
    # >= 90% gives 20 marks
    res = evaluate_c4_enrolment_ratio_t2({"years": [
        {"N1": 56, "N4": 4, "N": 60},
        {"N1": 55, "N4": 4, "N": 60},
        {"N1": 54, "N4": 5, "N": 60},
    ]})
    assert res.status == RequirementStatus.PASS.value
    assert res.score_attained == 20.0
    assert "transparency" in res.deterministic_metrics
    assert "formula" in res.deterministic_metrics["transparency"]


def test_c4_success_rate_no_backlogs_t2():
    # 25 * mean(B/A)
    res = evaluate_c4_success_rate_no_backlogs_t2({"batches": [
        {"A": 60, "B": 54},
        {"A": 60, "B": 51},
        {"A": 60, "B": 48},
    ]})
    assert res.status in (RequirementStatus.PASS.value, RequirementStatus.WARNING.value)
    assert 0 <= res.score_attained <= 25.0
    assert res.score_attained == pytest.approx(21.25, 0.01)


def test_c4_success_rate_stipulated_t2():
    # 15 * mean((B-backlog)/A)
    res = evaluate_c4_success_rate_stipulated_t2({"batches": [
        {"A": 60, "B": 58},
        {"A": 60, "B": 56},
        {"A": 60, "B": 54},
    ]})
    assert 0 <= res.score_attained <= 15.0


def test_c4_placement_outcomes_t2():
    # 40 * (X + Y + Z)/N
    res = evaluate_c4_placement_outcomes_t2({"years": [
        {"X": 45, "Y": 5, "Z": 2, "N": 60},
        {"X": 42, "Y": 6, "Z": 1, "N": 60},
        {"X": 44, "Y": 4, "Z": 3, "N": 60},
    ]})
    assert res.status == RequirementStatus.PASS.value
    assert 0 <= res.score_attained <= 40.0
    assert res.score_attained > 30.0


def test_c5_sfr_t2():
    # SFR <= 15: 20 marks, <=21: 14 marks
    res_20m = evaluate_c5_sfr_t2({"years": [
        {"S": 300, "TF": 20},
        {"S": 300, "TF": 20},
        {"S": 300, "TF": 20},
    ]})
    assert res_20m.score_attained == 20.0

    res_14m = evaluate_c5_sfr_t2({"years": [
        {"S": 300, "TF": 15},
        {"S": 300, "TF": 15},
        {"S": 300, "TF": 15},
    ]})
    assert res_14m.score_attained == 14.0  # SFR = 20, band <=21:1 gives 14.0


def test_c5_qualification_t2():
    # 2.5 * (10*X + 4*Y)/RF (capped at 25)
    res = evaluate_c5_qualification_t2({"X": 8, "Y": 12, "RF": 15.0})
    assert 0 <= res.score_attained <= 25.0
    assert "transparency" in res.deterministic_metrics


def test_c5_cadre_proportion_t2():
    # (AF1 / (RF/9)) * 12.5 + (AF2 / (2*RF/9)) * 7.5 + (AF3 / (6*RF/9)) * 5.0 (capped at 20)
    res = evaluate_c5_cadre_proportion_t2({
        "AF1": 2,  # Profs
        "AF2": 4,  # Assoc Profs
        "AF3": 12, # Asst Profs
        "RF": 15.0,
    })
    assert res.score_attained == 20.0  # fully met


def test_c5_retention_t2():
    # >= 90% retained for >=3 years gives 25 marks
    res = evaluate_c5_retention_t2({
        "retained_count": 14,
        "total_faculty": 15,
    })
    assert res.score_attained == 25.0
    assert res.status == RequirementStatus.PASS.value


def test_c5_rnd_and_fdp():
    res_rnd = evaluate_c5_rnd_t2({
        "score_5_7_1_pub": 6.0,
        "score_5_7_1_phd": 4.0,
        "sponsored_funding_lakhs": 25.0,
        "score_5_7_3_dev": 10.0,
        "consultancy_lakhs": 15.0,
    })
    assert res_rnd.score_attained == 30.0

    res_fdp = evaluate_c5_fdp_t2({
        "years": [
            {"sum_points": 50, "RF": 15.0},
            {"sum_points": 50, "RF": 15.0},
            {"sum_points": 50, "RF": 15.0},
        ]
    })
    assert res_fdp.score_attained == 15.0
