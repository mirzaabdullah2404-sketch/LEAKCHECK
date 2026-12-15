import math
from typing import Optional
from app.schemas import FinancialMetrics, IndustryCategory, SimulationResult

INDUSTRY_BENCHMARK_CVR: dict[IndustryCategory, float] = {
    IndustryCategory.ECOMMERCE: 2.5,
    IndustryCategory.SAAS: 3.5,
    IndustryCategory.B2B_LEADGEN: 4.0,
    IndustryCategory.LOCAL_SERVICES: 5.5,
    IndustryCategory.FINANCE_INSURANCE: 3.0,
    IndustryCategory.EDUCATION: 3.8,
    IndustryCategory.OTHER: 3.0,
}


def compute_financial_metrics(
    ad_spend: float,
    visitors: int,
    conversions: int,
    industry: IndustryCategory,
) -> FinancialMetrics:
    if not math.isfinite(ad_spend) or ad_spend <= 0:
        raise ValueError("ad_spend must be a finite number greater than 0")
    if visitors <= 0:
        raise ValueError("visitors must be greater than 0")
    if conversions < 0 or conversions > visitors:
        raise ValueError("conversions must be between 0 and visitors")

    benchmark_rate = INDUSTRY_BENCHMARK_CVR[industry]
    conversion_rate = (conversions / visitors) * 100.0
    cpc = ad_spend / visitors
    cpa = (ad_spend / conversions) if conversions > 0 else None
    benchmark_cpa = cpc / (benchmark_rate / 100.0)

    if conversions == 0:
        estimated_monthly_leak = ad_spend
        diagnosis = "Critical Funnel Failure (Zero Conversions)"
    elif conversion_rate >= benchmark_rate:
        estimated_monthly_leak = 0.0
        diagnosis = "Outperforming Benchmark — Focus on Upside Optimization"
    else:
        leak_ratio = 1.0 - (conversion_rate / benchmark_rate)
        estimated_monthly_leak = max(0.0, ad_spend * leak_ratio)
        rounded_ratio = round(leak_ratio, 6)
        if rounded_ratio >= 0.5:
            diagnosis = "Severe Conversion Bottleneck (>=50% Ad Spend Leaked)"
        elif rounded_ratio >= 0.25:
            diagnosis = "Moderate Conversion Friction (25–50% Ad Spend Leaked)"
        else:
            diagnosis = "Mild Conversion Drag (<25% Ad Spend Leaked)"

    return FinancialMetrics(
        ad_spend=round(ad_spend, 2),
        visitors=visitors,
        conversions=conversions,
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
    cvr = (
        target_conversion_rate
        if target_conversion_rate is not None
        else current_metrics.conversion_rate
    )
    spend = new_ad_spend if new_ad_spend is not None else current_metrics.ad_spend
    visitors = new_visitors if new_visitors is not None else current_metrics.visitors

    if not math.isfinite(cvr) or cvr <= 0 or cvr > 100:
        raise ValueError("target_conversion_rate must be finite and between 0 (exclusive) and 100")
    if not math.isfinite(spend) or spend <= 0:
        raise ValueError("new_ad_spend must be a finite number greater than 0")
    if visitors <= 0:
        raise ValueError("new_visitors must be greater than 0")

    projected_conversions = visitors * (cvr / 100.0)
    projected_cpa = spend / projected_conversions if projected_conversions > 0 else None

    if cvr >= current_metrics.benchmark_rate:
        projected_leak = 0.0
    else:
        projected_leak = max(0.0, spend * (1.0 - (cvr / current_metrics.benchmark_rate)))

    monthly_savings = current_metrics.estimated_monthly_leak - projected_leak

    assumptions = (
        f"CVR={cvr:.2f}%, Ad Spend=${spend:,.2f}, Visitors={visitors:,} "
        f"(Industry Benchmark={current_metrics.benchmark_rate:.2f}%)"
    )

    return SimulationResult(
        projected_conversions=round(projected_conversions, 2),
        projected_cpa=round(projected_cpa, 2) if projected_cpa is not None else None,
        projected_monthly_leak=round(projected_leak, 2),
        monthly_savings_vs_current=round(monthly_savings, 2),
        assumptions_summary=assumptions,
    )
