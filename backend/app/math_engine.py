import math
from typing import Optional
from app.schemas import FinancialMetrics, IndustryCategory, SimulationResult

MAX_NUMERIC_BOUND = 1_000_000_000
MIN_AD_SPEND = 0.01

INDUSTRY_BENCHMARK_CVR: dict[IndustryCategory, float] = {
    IndustryCategory.ECOMMERCE: 2.5,
    IndustryCategory.SAAS: 3.5,
    IndustryCategory.B2B_LEADGEN: 4.0,
    IndustryCategory.LOCAL_SERVICES: 5.5,
    IndustryCategory.FINANCE_INSURANCE: 3.0,
    IndustryCategory.EDUCATION: 3.8,
    IndustryCategory.OTHER: 3.0,
}


def _validate_float(value: object, name: str, *, min_val: float, max_val: float, inclusive_min: bool = True) -> float:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ValueError(f"{name} must be a finite number")
    num = float(value)
    if not math.isfinite(num):
        raise ValueError(f"{name} must be finite")
    if inclusive_min:
        if num < min_val or num > max_val:
            raise ValueError(f"{name} must be between {min_val} and {max_val}")
    else:
        if num <= min_val or num > max_val:
            raise ValueError(f"{name} must be > {min_val} and <= {max_val}")
    return num


def _validate_int(value: object, name: str, *, min_val: int, max_val: int) -> int:
    if isinstance(value, bool):
        raise ValueError(f"{name} must be an integer, not bool")
    if isinstance(value, int):
        num = value
    elif isinstance(value, float) and math.isfinite(value) and value.is_integer():
        num = int(value)
    else:
        raise ValueError(f"{name} must be a whole integer")
    if num < min_val or num > max_val:
        raise ValueError(f"{name} must be between {min_val} and {max_val}")
    return num


def compute_financial_metrics(
    ad_spend: float,
    visitors: int,
    conversions: int,
    industry: IndustryCategory,
) -> FinancialMetrics:
    spend = _validate_float(ad_spend, "ad_spend", min_val=MIN_AD_SPEND, max_val=MAX_NUMERIC_BOUND)
    vis = _validate_int(visitors, "visitors", min_val=1, max_val=MAX_NUMERIC_BOUND)
    conv = _validate_int(conversions, "conversions", min_val=0, max_val=vis)
    if industry not in INDUSTRY_BENCHMARK_CVR:
        raise ValueError(f"Unsupported industry category: {industry!r}")

    benchmark_rate = INDUSTRY_BENCHMARK_CVR[industry]
    conversion_rate = (conv / vis) * 100.0
    cpc = spend / vis
    cpa = (spend / conv) if conv > 0 else None
    benchmark_cpa = cpc / (benchmark_rate / 100.0)

    if conv == 0:
        estimated_monthly_leak = spend
        diagnosis = "Critical Funnel Failure (Zero Conversions)"
    elif conversion_rate >= benchmark_rate:
        estimated_monthly_leak = 0.0
        diagnosis = "Outperforming Benchmark — Upside Optimization"
    else:
        leak_ratio = 1.0 - (conversion_rate / benchmark_rate)
        estimated_monthly_leak = max(0.0, spend * leak_ratio)
        rounded_ratio = round(leak_ratio, 6)
        if rounded_ratio >= 0.5:
            diagnosis = "Severe Conversion Bottleneck (>=50% Ad Spend Leaked)"
        elif rounded_ratio >= 0.25:
            diagnosis = "Moderate Conversion Friction (25–50% Ad Spend Leaked)"
        else:
            diagnosis = "Mild Conversion Drag (<25% Ad Spend Leaked)"

    return FinancialMetrics(
        ad_spend=round(spend, 2),
        visitors=vis,
        conversions=conv,
        cpc=round(cpc, 2),
        cpa=round(cpa, 2) if cpa is not None else None,
        conversion_rate=round(conversion_rate, 2),
        benchmark_rate=benchmark_rate,
        benchmark_cpa=round(benchmark_cpa, 2),
        estimated_monthly_leak=round(estimated_monthly_leak, 2),
        bottleneck_diagnosis=diagnosis,
    )


def simulate_roi_change(
    current_metrics: FinancialMetrics,
    target_conversion_rate: Optional[float] = None,
    new_ad_spend: Optional[float] = None,
    new_visitors: Optional[int] = None,
) -> SimulationResult:
    """Deterministic what-if financial simulator.

    monthly_savings_vs_current is strictly the monthly ad-spend leak reduction
    (positive = less leak, negative = higher leak, 0.0 when both current and
    projected CVR outperform the industry benchmark).
    """
    if target_conversion_rate is None:
        cvr = (current_metrics.conversions / current_metrics.visitors) * 100.0
    else:
        cvr = _validate_float(target_conversion_rate, "target_conversion_rate", min_val=0.0, max_val=100.0)

    spend = (
        _validate_float(new_ad_spend, "new_ad_spend", min_val=MIN_AD_SPEND, max_val=MAX_NUMERIC_BOUND)
        if new_ad_spend is not None
        else current_metrics.ad_spend
    )
    visitors = (
        _validate_int(new_visitors, "new_visitors", min_val=1, max_val=MAX_NUMERIC_BOUND)
        if new_visitors is not None
        else current_metrics.visitors
    )

    projected_conversions = visitors * (cvr / 100.0)
    if projected_conversions > 0:
        raw_cpa = spend / projected_conversions
        if not math.isfinite(raw_cpa):
            raise ValueError("Projected CPA overflowed finite numeric range")
        projected_cpa: Optional[float] = round(raw_cpa, 2)
    else:
        projected_cpa = None

    if cvr >= current_metrics.benchmark_rate:
        projected_leak = 0.0
    else:
        projected_leak = max(0.0, spend * (1.0 - (cvr / current_metrics.benchmark_rate)))

    rounded_projected_leak = round(projected_leak, 2)
    monthly_savings = round(current_metrics.estimated_monthly_leak - rounded_projected_leak, 2)
    implied_cpc = spend / visitors

    assumptions = (
        f"CVR={cvr:.2f}%, Ad Spend=${spend:,.2f}, Visitors={visitors:,}, "
        f"Implied CPC=${implied_cpc:.2f} (current ${current_metrics.cpc:.2f}), "
        f"Industry Benchmark={current_metrics.benchmark_rate:.2f}%"
    )

    return SimulationResult(
        projected_conversions=round(projected_conversions, 2),
        projected_cpa=projected_cpa,
        projected_monthly_leak=rounded_projected_leak,
        monthly_savings_vs_current=monthly_savings,
        assumptions_summary=assumptions,
    )
