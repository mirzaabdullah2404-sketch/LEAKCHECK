import asyncio
import base64
import io
import sqlite3
import time
from unittest.mock import AsyncMock, patch
import pytest
from PIL import Image
from pydantic import ValidationError
from app.cache import StateStore, normalize_url
from app.pipeline import prepare_audit_context
from app.schemas import AuditRequest, IndustryCategory, ScrapedPayload
from app.scraper import InvalidManualScreenshotError, ResilientScraper


def _tiny_png_b64() -> str:
    img = Image.new("RGB", (64, 64), color="purple")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return base64.b64encode(buf.getvalue()).decode("ascii")


@pytest.mark.asyncio
async def test_m1_m2_m3_end_to_end_cache_math_force_refresh_and_manual_screenshot(tmp_path):
    store = StateStore(str(tmp_path / "integration.db"))
    scraper = ResilientScraper()
    scraped_sample = ScrapedPayload(
        url="https://creativerealm.vercel.app/portfolio",
        final_url="https://creativerealm.vercel.app/portfolio",
        pruned_dom_text="Creative Realm Designs — Selected Case Studies " * 10,
        compressed_webp_base64=None,
        load_time_ms=420,
        source_tier="jina",
        visual_available=False,
        warnings=["Visual inspection unavailable (Tier 2 text fallback)"],
    )

    with patch.object(scraper, "scrape", new=AsyncMock(return_value=scraped_sample)) as mock_scrape:
        req1 = AuditRequest(
            url="creativerealm.vercel.app/portfolio?utm_source=meta&fbclid=123",
            ad_spend=6000.0,
            visitors=1500,
            conversions=24,
            industry=IndustryCategory.B2B_LEADGEN,
            manual_screenshot_base64=_tiny_png_b64(),
        )
        ctx1 = await prepare_audit_context(store, scraper, req1)
        assert ctx1.cached is False
        # Canonical URL (no tracking params) was passed into scraper.scrape()
        mock_scrape.assert_awaited_with("https://creativerealm.vercel.app/portfolio")
        assert ctx1.metrics.estimated_monthly_leak == 3600.0
        assert ctx1.metrics.cpa == 250.0
        assert ctx1.scraped.visual_available is True

        # Second request reuses canonical scrape without leaking req1's manual screenshot
        req2 = AuditRequest(
            url="https://creativerealm.vercel.app/portfolio",
            ad_spend=6000.0,
            visitors=1500,
            conversions=0,
            industry=IndustryCategory.B2B_LEADGEN,
        )
        ctx2 = await prepare_audit_context(store, scraper, req2)
        assert ctx2.cached is True
        assert mock_scrape.await_count == 1
        assert ctx2.metrics.estimated_monthly_leak == 6000.0
        assert ctx2.metrics.cpa is None
        assert ctx2.scraped.visual_available is False

        # force_refresh=True bypasses cache
        req3 = AuditRequest(
            url="https://creativerealm.vercel.app/portfolio",
            ad_spend=6000.0,
            visitors=1500,
            conversions=24,
            industry=IndustryCategory.B2B_LEADGEN,
            force_refresh=True,
        )
        ctx3 = await prepare_audit_context(store, scraper, req3)
        assert ctx3.cached is False
        assert mock_scrape.await_count == 2


@pytest.mark.asyncio
async def test_m1_m2_m3_singleflight_deduplicates_concurrent_cache_misses(tmp_path):
    store = StateStore(str(tmp_path / "sf.db"))
    scraper = ResilientScraper()
    call_count = 0

    async def slow_scrape(url: str) -> ScrapedPayload:
        nonlocal call_count
        call_count += 1
        await asyncio.sleep(0.05)
        return ScrapedPayload(
            url=url,
            final_url=url,
            pruned_dom_text="Slow landing page " * 20,
            compressed_webp_base64=None,
            load_time_ms=50,
            source_tier="jina",
            visual_available=False,
        )

    with patch.object(scraper, "scrape", side_effect=slow_scrape):
        req_a = AuditRequest(
            url="https://example.com/lp?utm_source=a",
            ad_spend=2000,
            visitors=1000,
            conversions=10,
            industry=IndustryCategory.SAAS,
        )
        req_b = AuditRequest(
            url="https://example.com/lp?utm_source=b",
            ad_spend=2000,
            visitors=1000,
            conversions=10,
            industry=IndustryCategory.SAAS,
        )
        ctx_a, ctx_b = await asyncio.gather(
            prepare_audit_context(store, scraper, req_a),
            prepare_audit_context(store, scraper, req_b),
        )
        assert call_count == 1
        assert {ctx_a.cached, ctx_b.cached} == {False, True}


@pytest.mark.asyncio
async def test_m1_m2_m3_rejects_credential_urls_bad_screenshot_and_recovers_corrupt_cache(tmp_path):
    with pytest.raises(ValidationError, match="embedded credentials"):
        AuditRequest(
            url="https://user:pass@example.com/private",
            ad_spend=1000,
            visitors=500,
            conversions=10,
            industry=IndustryCategory.SAAS,
        )

    db_path = tmp_path / "corrupt.db"
    store = StateStore(str(db_path))
    scraper = ResilientScraper()

    # Inject a corrupted JSON row into scrape_cache -> should self-heal as cache miss
    conn = sqlite3.connect(str(db_path))
    conn.execute(
        "INSERT INTO scrape_cache (normalized_url, payload_json, expires_at) VALUES (?, ?, ?)",
        (normalize_url("https://example.com/corrupt"), "{not valid schema}", time.time() + 3600),
    )
    conn.commit()
    conn.close()
    assert store.get_cached_scrape("https://example.com/corrupt") is None

    req_bad_img = AuditRequest(
        url="https://example.com/corrupt",
        ad_spend=1000,
        visitors=500,
        conversions=10,
        industry=IndustryCategory.SAAS,
        manual_screenshot_base64="not-valid-base64!!!",
    )
    with patch.object(scraper, "scrape", new=AsyncMock()) as mock_never:
        with pytest.raises(InvalidManualScreenshotError):
            await prepare_audit_context(store, scraper, req_bad_img)
        assert mock_never.await_count == 0
