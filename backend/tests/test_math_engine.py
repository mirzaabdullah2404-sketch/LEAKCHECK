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


def test_compute_metrics_underperforming_saas():
    # SaaS benchmark = 3.5%. Actual CVR = 1.75% (half of benchmark) -> 50% spend leak
    m = compute_financial_metrics(
        ad_spend=10000.0,
        visitors=4000,
        conversions=70,
        industry=IndustryCategory.SAAS,
    )
    assert m.conversion_rate == pytest.approx(1.75)
    assert m.benchmark_rate == pytest.approx(3.5)
    assert m.cpc == pytest.approx(2.5)
    assert m.cpa == pytest.approx(142.86, abs=0.01)
    assert m.benchmark_cpa == pytest.approx(71.43, abs=0.01)
    assert m.estimated_monthly_leak == pytest.approx(5000.0, abs=0.01)
    assert "Severe" in m.bottleneck_diagnosis


def test_compute_metrics_zero_conversions_flags_full_spend_leak():
    m = compute_financial_metrics(
        ad_spend=3000.0,
        visitors=1500,
        conversions=0,
        industry=IndustryCategory.ECOMMERCE,
    )
    assert m.cpa is None
    assert m.conversion_rate == 0.0
    assert m.estimated_monthly_leak == pytest.approx(3000.0)
    assert "Zero Conversions" in m.bottleneck_diagnosis


def test_compute_metrics_beating_benchmark_zero_leak():
    m = compute_financial_metrics(
        ad_spend=5000.0,
        visitors=2000,
        conversions=80,
        industry=IndustryCategory.ECOMMERCE,
    )
    assert m.estimated_monthly_leak == 0.0
    assert "Outperforming Benchmark" in m.bottleneck_diagnosis


def test_compute_metrics_rejects_invalid_inputs():
    with pytest.raises(ValueError):
        compute_financial_metrics(0, 100, 5, IndustryCategory.SAAS)
    with pytest.raises(ValueError):
        compute_financial_metrics(math.inf, 100, 5, IndustryCategory.SAAS)
    with pytest.raises(ValueError):
        compute_financial_metrics(1000, 0, 0, IndustryCategory.SAAS)
    with pytest.raises(ValueError):
        compute_financial_metrics(1000, 100, 150, IndustryCategory.SAAS)
    with pytest.raises(ValueError):
        compute_financial_metrics(1000, 100, -1, IndustryCategory.SAAS)


def test_presets_data_matches_deterministic_math_engine():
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


def test_simulate_roi_change_hitting_benchmark_and_spend_reduction():
    m = compute_financial_metrics(10000.0, 4000, 70, IndustryCategory.SAAS)
    sim = simulate_roi_change(m, target_conversion_rate=3.5)
    assert sim.projected_conversions == pytest.approx(140.0)
    assert sim.projected_cpa == pytest.approx(71.43, abs=0.01)
    assert sim.projected_monthly_leak == 0.0
    assert sim.monthly_savings_vs_current == pytest.approx(5000.0, abs=0.01)

    sim_spend = simulate_roi_change(m, new_ad_spend=8000.0, new_visitors=3200)
    assert sim_spend.projected_conversions == pytest.approx(56.0)
    assert sim_spend.projected_monthly_leak == pytest.approx(4000.0, abs=0.01)
    assert sim_spend.monthly_savings_vs_current == pytest.approx(1000.0, abs=0.01)


def test_simulate_roi_change_invalid_bounds_and_non_finite():
    m = compute_financial_metrics(5000.0, 2000, 20, IndustryCategory.SAAS)
    for bad_cvr in (0, -1, 100.1, math.nan, math.inf):
        with pytest.raises(ValueError):
            simulate_roi_change(m, target_conversion_rate=bad_cvr)
    for bad_spend in (0, -100, math.nan, math.inf):
        with pytest.raises(ValueError):
            simulate_roi_change(m, new_ad_spend=bad_spend)
    with pytest.raises(ValueError):
        simulate_roi_change(m, new_visitors=0)


def test_all_industries_have_positive_benchmarks():
    for ind in IndustryCategory:
        assert ind in INDUSTRY_BENCHMARK_CVR
        assert 0 < INDUSTRY_BENCHMARK_CVR[ind] <= 100
