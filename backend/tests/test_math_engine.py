import json
import math
from pathlib import Path
import pytest
from app.schemas import IndustryCategory
from app.math_engine import (
    INDUSTRY_BENCHMARK_CVR,
    compute_financial_metrics,
    simulate_roi_change,
)


def test_compute_metrics_underperforming_and_diagnosis_tiers():
    # Severe (>=50% leak): SaaS benchmark = 3.5%, actual = 1.75% -> 50% leak
    severe = compute_financial_metrics(10000.0, 4000, 70, IndustryCategory.SAAS)
    assert severe.conversion_rate == pytest.approx(1.75)
    assert severe.cpa == pytest.approx(142.86, abs=0.01)
    assert severe.benchmark_cpa == pytest.approx(71.43, abs=0.01)
    assert severe.estimated_monthly_leak == pytest.approx(5000.0, abs=0.01)
    assert "Severe" in severe.bottleneck_diagnosis

    # Moderate (25-50% leak): Ecommerce benchmark = 2.5%, actual = 1.5% -> 40% leak
    moderate = compute_financial_metrics(5000.0, 2000, 30, IndustryCategory.ECOMMERCE)
    assert "Moderate" in moderate.bottleneck_diagnosis

    # Mild (<25% leak): Ecommerce benchmark = 2.5%, actual = 2.0% -> 20% leak
    mild = compute_financial_metrics(5000.0, 2000, 40, IndustryCategory.ECOMMERCE)
    assert "Mild" in mild.bottleneck_diagnosis


def test_compute_metrics_zero_conversions_and_outperforming_benchmark():
    zero = compute_financial_metrics(3000.0, 1500, 0, IndustryCategory.ECOMMERCE)
    assert zero.cpa is None
    assert zero.conversion_rate == 0.0
    assert zero.estimated_monthly_leak == pytest.approx(3000.0)
    assert "Zero Conversions" in zero.bottleneck_diagnosis

    # Exact benchmark equality & beating benchmark -> 0 leak
    exact = compute_financial_metrics(5000.0, 2000, 50, IndustryCategory.ECOMMERCE)
    assert exact.estimated_monthly_leak == 0.0
    assert exact.bottleneck_diagnosis == "Outperforming Benchmark — Upside Optimization"

    beating = compute_financial_metrics(5000.0, 2000, 80, IndustryCategory.ECOMMERCE)
    assert beating.estimated_monthly_leak == 0.0
    assert beating.bottleneck_diagnosis == "Outperforming Benchmark — Upside Optimization"


def test_compute_metrics_rejects_invalid_bool_subcent_and_non_finite_inputs():
    for args in [
        (0, 100, 5),
        (0.004, 100, 5),  # sub-cent would round to 0.0
        (math.inf, 100, 5),
        (math.nan, 100, 5),
        (True, 100, 5),
        (1000, True, 0),
        (1000, 0, 0),
        (1000, 100.5, 5),
        (1000, 100, 150),
        (1000, 100, -1),
        (1000, 100, True),
    ]:
        with pytest.raises(ValueError):
            compute_financial_metrics(*args, IndustryCategory.SAAS)


def test_presets_data_matches_deterministic_math_engine_including_diagnosis():
    presets_path = Path(__file__).resolve().parent.parent / "app" / "presets_data.json"
    raw = json.loads(presets_path.read_text(encoding="utf-8"))
    for item in raw:
        fm = item["report"]["financial_metrics"]
        recomputed = compute_financial_metrics(
            ad_spend=fm["ad_spend"],
            visitors=fm["visitors"],
            conversions=fm["conversions"],
            industry=IndustryCategory(item["industry"]),
        )
        assert recomputed.conversion_rate == fm["conversion_rate"]
        assert recomputed.cpc == fm["cpc"]
        assert recomputed.cpa == fm["cpa"]
        assert recomputed.benchmark_rate == fm["benchmark_rate"]
        assert recomputed.benchmark_cpa == fm["benchmark_cpa"]
        assert recomputed.estimated_monthly_leak == fm["estimated_monthly_leak"]
        assert recomputed.bottleneck_diagnosis == fm["bottleneck_diagnosis"]


def test_simulate_roi_change_zero_conversion_and_identity_precision():
    # Zero-conversion audit: cutting ad spend without target_conversion_rate must NOT crash
    zero = compute_financial_metrics(3000.0, 1500, 0, IndustryCategory.ECOMMERCE)
    sim_zero = simulate_roi_change(zero, new_ad_spend=2000.0)
    assert sim_zero.projected_conversions == 0.0
    assert sim_zero.projected_cpa is None
    assert sim_zero.projected_monthly_leak == pytest.approx(2000.0)
    assert sim_zero.monthly_savings_vs_current == pytest.approx(1000.0)
    assert "Implied CPC=" in sim_zero.assumptions_summary

    # Identity simulation on repeating decimal CVR (40 / 3000 = 1.3333...%) has zero phantom drift
    m = compute_financial_metrics(10000.0, 3000, 40, IndustryCategory.SAAS)
    identity = simulate_roi_change(m)
    assert identity.projected_conversions == pytest.approx(40.0)
    assert identity.projected_cpa == pytest.approx(250.0)
    assert identity.projected_monthly_leak == m.estimated_monthly_leak
    assert identity.monthly_savings_vs_current == 0.0


def test_simulate_roi_change_scenarios_integral_float_and_cent_identity():
    m = compute_financial_metrics(10000.0, 4000, 70, IndustryCategory.SAAS)
    sim = simulate_roi_change(m, target_conversion_rate=3.5)
    assert sim.projected_conversions == pytest.approx(140.0)
    assert sim.projected_cpa == pytest.approx(71.43, abs=0.01)
    assert sim.projected_monthly_leak == 0.0
    assert sim.monthly_savings_vs_current == pytest.approx(5000.0, abs=0.01)

    # Integral float from JSON LLM tool call (e.g. 3200.0) is cleanly accepted
    sim_spend = simulate_roi_change(m, new_ad_spend=8000.0, new_visitors=3200.0)  # type: ignore[arg-type]
    assert sim_spend.projected_conversions == pytest.approx(56.0)
    assert round(sim_spend.projected_monthly_leak + sim_spend.monthly_savings_vs_current, 2) == m.estimated_monthly_leak
    assert "Visitors=3,200," in sim_spend.assumptions_summary

    # Worse scenario -> negative savings (higher leak)
    worse = simulate_roi_change(m, new_ad_spend=12000.0)
    assert worse.monthly_savings_vs_current < 0


def test_simulate_roi_change_rejects_invalid_bounds_bool_fractional_and_non_finite():
    m = compute_financial_metrics(5000.0, 2000, 20, IndustryCategory.SAAS)
    for bad_cvr in (-1, 100.1, math.nan, math.inf, True, "3.5"):
        with pytest.raises(ValueError):
            simulate_roi_change(m, target_conversion_rate=bad_cvr)  # type: ignore[arg-type]
    for bad_spend in (0, 0.004, -100, math.nan, math.inf, True, 2_000_000_000):
        with pytest.raises(ValueError):
            simulate_roi_change(m, new_ad_spend=bad_spend)  # type: ignore[arg-type]
    for bad_vis in (0, -5, 100.5, math.nan, math.inf, True, 2_000_000_000):
        with pytest.raises(ValueError):
            simulate_roi_change(m, new_visitors=bad_vis)  # type: ignore[arg-type]


def test_all_industries_have_positive_benchmarks():
    for ind in IndustryCategory:
        assert ind in INDUSTRY_BENCHMARK_CVR
        assert 0 < INDUSTRY_BENCHMARK_CVR[ind] <= 100
