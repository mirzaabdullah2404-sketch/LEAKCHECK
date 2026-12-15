import base64
import io
from unittest.mock import AsyncMock, patch
import httpx
import pytest
from PIL import Image
from app.cache import StateStore
from app.schemas import ScrapedPayload
from app.scraper import (
    FALLBACK_CACHE_TTL_SECONDS,
    PLAYWRIGHT_CACHE_TTL_SECONDS,
    InvalidManualScreenshotError,
    ResilientScraper,
    ScrapeError,
    scrape_with_cache,
)
from app.scraper_utils import SSRFError


def _tiny_png_b64(color: str = "green") -> str:
    img = Image.new("RGB", (64, 64), color=color)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return base64.b64encode(buf.getvalue()).decode("ascii")


@pytest.mark.asyncio
async def test_preflight_handles_relative_redirect_405_and_blocks_private_redirect():
    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/start":
            return httpx.Response(302, headers={"Location": "/final"})
        if request.url.path == "/final" and request.method == "HEAD":
            return httpx.Response(405)
        if request.url.path == "/final" and request.method == "GET":
            return httpx.Response(200, text="ok")
        if request.url.path == "/evil":
            return httpx.Response(302, headers={"Location": "http://127.0.0.1/admin"})
        return httpx.Response(404)

    scraper = ResilientScraper(http_transport=httpx.MockTransport(handler))
    with patch("app.scraper.assert_public_url", side_effect=lambda u: (_ for _ in ()).throw(SSRFError("blocked")) if "127.0.0.1" in u else None):
        final = await scraper._preflight_check("https://example.com/start")
        assert final == "https://example.com/final"

        with pytest.raises(SSRFError, match="blocked"):
            await scraper._preflight_check("https://example.com/evil")


@pytest.mark.asyncio
async def test_preflight_waf_network_error_soft_continues_to_waterfall():
    def failing_handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("WAF reset", request=request)

    scraper = ResilientScraper(http_transport=httpx.MockTransport(failing_handler))
    jina_payload = ScrapedPayload(
        url="https://waf.example.com",
        final_url="https://waf.example.com",
        pruned_dom_text="A" * 300,
        compressed_webp_base64=None,
        load_time_ms=400,
        source_tier="jina",
        visual_available=False,
        warnings=["Visual inspection unavailable (Tier 2 text fallback)"],
    )
    with patch("app.scraper.assert_public_url"), \
         patch.object(scraper, "_tier1_playwright", new=AsyncMock(side_effect=ScrapeError("Cloudflare 403"))), \
         patch.object(scraper, "_tier2_jina", new=AsyncMock(return_value=jina_payload)):
        result = await scraper.scrape("https://waf.example.com")
        assert result.source_tier == "jina"


@pytest.mark.asyncio
async def test_tier2_jina_detects_http200_error_and_tier3_blocks_redirect_ssrf():
    def handler(request: httpx.Request) -> httpx.Response:
        if "r.jina.ai" in str(request.url):
            return httpx.Response(200, text="Warning: Target URL returned error 403: Forbidden " + "X" * 300)
        if request.url.path == "/redir":
            return httpx.Response(302, headers={"Location": "http://169.254.169.254/latest/meta-data/"})
        return httpx.Response(200, text="<html><body><h1>Landing</h1><p>" + "Copy " * 80 + "</p></body></html>")

    scraper = ResilientScraper(http_transport=httpx.MockTransport(handler))

    with pytest.raises(ScrapeError, match="blocked/empty"):
        await scraper._tier2_jina("https://example.com")

    with patch("app.scraper.assert_public_url", side_effect=lambda u: (_ for _ in ()).throw(SSRFError("metadata")) if "169.254.169.254" in u else None):
        with pytest.raises(SSRFError, match="metadata"):
            await scraper._tier3_httpx("https://example.com/redir")

    with patch("app.scraper.assert_public_url"):
        res = await scraper._tier3_httpx("https://example.com/ok")
        assert res.source_tier == "httpx"
        assert "Landing" in res.pruned_dom_text


@pytest.mark.asyncio
async def test_scrape_with_cache_isolates_manual_screenshot_and_uses_adaptive_ttl(tmp_path):
    store = StateStore(str(tmp_path / "m1_m2.db"))
    scraper = ResilientScraper()
    canonical_tier2 = ScrapedPayload(
        url="https://example.com/lp",
        final_url="https://example.com/lp",
        pruned_dom_text="Headline and value prop " * 20,
        compressed_webp_base64=None,
        load_time_ms=500,
        source_tier="jina",
        visual_available=False,
        warnings=["Visual inspection unavailable (Tier 2 text fallback)"],
    )

    with patch.object(scraper, "scrape", new=AsyncMock(return_value=canonical_tier2)) as mock_scrape, \
         patch.object(store, "set_cached_scrape", wraps=store.set_cached_scrape) as mock_set:
        # User A provides a private manual screenshot
        res_a, cached_a = await scrape_with_cache(
            store, scraper, "https://example.com/lp?utm_source=google",
            manual_screenshot_base64=_tiny_png_b64("red"),
        )
        assert cached_a is False
        assert res_a.visual_available is True
        assert res_a.compressed_webp_base64 is not None
        # Adaptive TTL: degraded Tier 2 uses shorter 10-minute TTL
        assert mock_set.call_args[0][2] == FALLBACK_CACHE_TTL_SECONDS

        # User B audits the same URL WITHOUT a manual screenshot -> cache hit, NO leak of User A's image!
        res_b, cached_b = await scrape_with_cache(store, scraper, "https://example.com/lp")
        assert cached_b is True
        assert mock_scrape.await_count == 1
        assert res_b.visual_available is False
        assert res_b.compressed_webp_base64 is None

    # Invalid manual screenshot fails fast BEFORE calling scraper.scrape()
    with patch.object(scraper, "scrape", new=AsyncMock()) as mock_never:
        with pytest.raises(InvalidManualScreenshotError, match="Invalid manual screenshot"):
            await scrape_with_cache(store, scraper, "https://example.com/new", manual_screenshot_base64="bad!!!")
        assert mock_never.await_count == 0


@pytest.mark.asyncio
async def test_scrape_with_cache_uses_2h_ttl_for_playwright(tmp_path):
    store = StateStore(str(tmp_path / "m1_m2_pw.db"))
    scraper = ResilientScraper()
    pw_payload = ScrapedPayload(
        url="https://example.com",
        final_url="https://example.com",
        pruned_dom_text="A" * 300,
        compressed_webp_base64=_tiny_png_b64("blue"),
        load_time_ms=1200,
        source_tier="playwright",
        visual_available=True,
        warnings=[],
    )
    with patch.object(scraper, "scrape", new=AsyncMock(return_value=pw_payload)), \
         patch.object(store, "set_cached_scrape", wraps=store.set_cached_scrape) as mock_set:
        _, cached = await scrape_with_cache(store, scraper, "https://example.com")
        assert cached is False
        assert mock_set.call_args[0][2] == PLAYWRIGHT_CACHE_TTL_SECONDS
