import base64
import io
from unittest.mock import AsyncMock, patch
import pytest
from PIL import Image
from app.schemas import ScrapedPayload
from app.scraper import ResilientScraper, ScrapeError


def _tiny_png_b64() -> str:
    img = Image.new("RGB", (64, 64), color="green")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return base64.b64encode(buf.getvalue()).decode("ascii")


@pytest.mark.asyncio
async def test_waterfall_escalates_from_playwright_to_jina():
    scraper = ResilientScraper()
    jina_payload = ScrapedPayload(
        url="https://example.com",
        final_url="https://example.com",
        pruned_dom_text="A" * 300,
        compressed_webp_base64=None,
        load_time_ms=600,
        source_tier="jina",
        visual_available=False,
        warnings=["Visual inspection unavailable (Tier 2 text fallback)"],
    )
    with patch("app.scraper.assert_public_url"), \
         patch.object(scraper, "_preflight_check", new=AsyncMock()), \
         patch.object(scraper, "_tier1_playwright", new=AsyncMock(side_effect=ScrapeError("Cloudflare 403"))), \
         patch.object(scraper, "_tier2_jina", new=AsyncMock(return_value=jina_payload)):
        result = await scraper.scrape("https://example.com")
        assert result.source_tier == "jina"
        assert result.visual_available is False


@pytest.mark.asyncio
async def test_waterfall_applies_manual_screenshot_when_tier2_has_no_visual():
    scraper = ResilientScraper()
    jina_payload = ScrapedPayload(
        url="https://example.com",
        final_url="https://example.com",
        pruned_dom_text="A" * 300,
        compressed_webp_base64=None,
        load_time_ms=500,
        source_tier="jina",
        visual_available=False,
        warnings=["Visual inspection unavailable (Tier 2 text fallback)"],
    )
    with patch("app.scraper.assert_public_url"), \
         patch.object(scraper, "_preflight_check", new=AsyncMock()), \
         patch.object(scraper, "_tier1_playwright", new=AsyncMock(side_effect=ScrapeError("Blocked"))), \
         patch.object(scraper, "_tier2_jina", new=AsyncMock(return_value=jina_payload)):
        result = await scraper.scrape("https://example.com", manual_screenshot_base64=_tiny_png_b64())
        assert result.source_tier == "jina"
        assert result.visual_available is True
        assert result.compressed_webp_base64 is not None


@pytest.mark.asyncio
async def test_waterfall_escalates_all_the_way_to_tier3_httpx():
    scraper = ResilientScraper()
    httpx_payload = ScrapedPayload(
        url="https://example.com",
        final_url="https://example.com",
        pruned_dom_text="B" * 300,
        compressed_webp_base64=None,
        load_time_ms=250,
        source_tier="httpx",
        visual_available=False,
        warnings=["Visual inspection unavailable (Tier 3 static fallback)"],
    )
    with patch("app.scraper.assert_public_url"), \
         patch.object(scraper, "_preflight_check", new=AsyncMock()), \
         patch.object(scraper, "_tier1_playwright", new=AsyncMock(side_effect=ScrapeError("T1 fail"))), \
         patch.object(scraper, "_tier2_jina", new=AsyncMock(side_effect=ScrapeError("T2 fail"))), \
         patch.object(scraper, "_tier3_httpx", new=AsyncMock(return_value=httpx_payload)):
        result = await scraper.scrape("https://example.com")
        assert result.source_tier == "httpx"


@pytest.mark.asyncio
async def test_waterfall_raises_structured_error_when_all_tiers_fail():
    scraper = ResilientScraper()
    with patch("app.scraper.assert_public_url"), \
         patch.object(scraper, "_preflight_check", new=AsyncMock()), \
         patch.object(scraper, "_tier1_playwright", new=AsyncMock(side_effect=ScrapeError("T1 fail"))), \
         patch.object(scraper, "_tier2_jina", new=AsyncMock(side_effect=ScrapeError("T2 fail"))), \
         patch.object(scraper, "_tier3_httpx", new=AsyncMock(side_effect=ScrapeError("T3 fail"))):
        with pytest.raises(ScrapeError, match="All 3 scraping tiers failed"):
            await scraper.scrape("https://example.com")
