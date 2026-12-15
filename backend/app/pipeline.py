from dataclasses import dataclass
from app.cache import StateStore
from app.math_engine import compute_financial_metrics
from app.schemas import AuditRequest, FinancialMetrics, ScrapedPayload
from app.scraper import ResilientScraper, scrape_with_cache


@dataclass(frozen=True)
class PreparedAuditContext:
    request: AuditRequest
    scraped: ScrapedPayload
    cached: bool
    metrics: FinancialMetrics


async def prepare_audit_context(
    store: StateStore,
    scraper: ResilientScraper,
    request: AuditRequest,
) -> PreparedAuditContext:
    """HTTP-agnostic integration of Modules 1 (contracts/cache), 2 (scraper), and 3 (math).

    Computes deterministic financial metrics upfront (fail-fast) before scraping,
    then fetches/caches the canonical scrape and overlays any optional manual screenshot.
    """
    metrics = compute_financial_metrics(
        ad_spend=request.ad_spend,
        visitors=request.visitors,
        conversions=request.conversions,
        industry=request.industry,
    )
    scraped, cached = await scrape_with_cache(
        store=store,
        scraper=scraper,
        url=str(request.url),
        force_refresh=request.force_refresh,
        manual_screenshot_base64=request.manual_screenshot_base64,
    )
    return PreparedAuditContext(
        request=request,
        scraped=scraped,
        cached=cached,
        metrics=metrics,
    )
