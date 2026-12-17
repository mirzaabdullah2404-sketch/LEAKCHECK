import asyncio
from dataclasses import dataclass
import uuid
from app.agent import CROAuditAgent
from app.cache import StateStore
from app.math_engine import compute_financial_metrics
from app.schemas import (
    AuditRequest,
    AuditResponse,
    ChatRequest,
    ChatResponse,
    FinancialMetrics,
    ScrapedPayload,
)
from app.scraper import ResilientScraper, scrape_with_cache
from app.scraper_utils import assert_business_url


class SessionNotFoundError(LookupError):
    pass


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
    """HTTP-agnostic integration of Modules 1 (contracts/cache), 2 (scraper), and 3 (math)."""
    assert_business_url(str(request.url))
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


async def run_full_audit(
    store: StateStore,
    scraper: ResilientScraper,
    agent: CROAuditAgent,
    request: AuditRequest,
) -> AuditResponse:
    """End-to-end Modules 1 -> 2 -> 3 -> 4 pipeline."""
    ctx = await prepare_audit_context(store=store, scraper=scraper, request=request)
    report = await agent.generate_audit_report(
        scraped=ctx.scraped,
        metrics=ctx.metrics,
        industry=request.industry,
        manual_screenshot_provided=bool(request.manual_screenshot_base64),
    )
    session_id = uuid.uuid4().hex
    # Avoid duplicating WebP screenshot blob in sessions table (already in scrape_cache)
    await asyncio.to_thread(
        store.save_session,
        session_id,
        report,
        None,
    )
    return AuditResponse(
        session_id=session_id,
        report=report,
        cached=ctx.cached,
        scrape_tier=ctx.scraped.source_tier,
        screenshot_base64=ctx.scraped.compressed_webp_base64,
    )


async def run_consultant_turn(
    store: StateStore,
    agent: CROAuditAgent,
    request: ChatRequest,
) -> ChatResponse:
    """End-to-end Module 1 (session/history) + Module 5 (closed-book consultant)."""
    session = await asyncio.to_thread(store.get_session, request.session_id)
    if session is None:
        raise SessionNotFoundError(f"Session '{request.session_id}' was not found or has expired.")
    report, _ = session

    history = await asyncio.to_thread(store.get_chat_history, request.session_id, 10)
    chat_response = await agent.answer_consultant_query(
        report=report,
        history=history,
        user_query=request.user_query,
    )
    if not chat_response.refused:
        await asyncio.to_thread(
            store.append_chat_exchange,
            request.session_id,
            request.user_query,
            chat_response.answer,
        )
    return chat_response
