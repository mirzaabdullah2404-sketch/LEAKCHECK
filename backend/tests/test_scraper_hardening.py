import base64
import io
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch
import httpx
import pytest
from PIL import Image
from app.schemas import ScrapedPayload
from app.scraper import (
    InvalidManualScreenshotError,
    ResilientScraper,
    ScrapeError,
    apply_manual_screenshot,
)
from app.scraper_utils import SSRFError


def _png_bytes(width: int = 1280, height: int = 900) -> bytes:
    img = Image.new("RGB", (width, height), color=(40, 80, 160))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def _png_b64() -> str:
    return base64.b64encode(_png_bytes(64, 64)).decode("ascii")


def _make_fake_playwright_stack(*, status: int = 200, html: str = "", title: str = "Acme", scroll_height: int = 3500):
    captured_routes = []
    fake_page = MagicMock()
    fake_page.url = "https://example.com/lp"
    fake_page.title = AsyncMock(return_value=title)
    fake_page.content = AsyncMock(return_value=html or f"<html><body><h1>{title}</h1><p>{'Valid copy ' * 40}</p></body></html>")
    fake_page.goto = AsyncMock(return_value=SimpleNamespace(status=status))
    fake_page.wait_for_load_state = AsyncMock()
    fake_page.wait_for_timeout = AsyncMock()
    fake_page.keyboard = SimpleNamespace(press=AsyncMock())
    fake_page.evaluate = AsyncMock(return_value=scroll_height)
    fake_page.screenshot = AsyncMock(return_value=_png_bytes(1280, min(scroll_height, 2400)))

    fake_loc = MagicMock()
    fake_loc.first = fake_loc
    fake_loc.is_visible = AsyncMock(return_value=False)
    fake_loc.click = AsyncMock()
    fake_page.locator = MagicMock(return_value=fake_loc)

    async def _route(_pattern, handler):
        captured_routes.append(handler)

    fake_page.route = AsyncMock(side_effect=_route)

    fake_context = MagicMock()
    fake_context.add_init_script = AsyncMock()
    fake_context.new_page = AsyncMock(return_value=fake_page)
    fake_context.close = AsyncMock()

    fake_browser = MagicMock()
    fake_browser.is_connected = MagicMock(return_value=True)
    fake_browser.new_context = AsyncMock(return_value=fake_context)
    fake_browser.close = AsyncMock()

    fake_pw = MagicMock()
    fake_pw.chromium = SimpleNamespace(launch=AsyncMock(return_value=fake_browser))
    fake_pw.stop = AsyncMock()

    return fake_pw, fake_browser, fake_context, fake_page, captured_routes


@pytest.mark.asyncio
async def test_tier1_playwright_full_flow_route_interception_and_bounded_clip():
    fake_pw, fake_browser, fake_context, fake_page, routes = _make_fake_playwright_stack(scroll_height=2400)
    scraper = ResilientScraper()

    with patch("app.scraper.async_playwright") as mock_apw, \
         patch("app.scraper.assert_public_url") as mock_ssrf:
        mock_apw.return_value.start = AsyncMock(return_value=fake_pw)

        await scraper.start()
        assert scraper.browser_ready is True

        payload = await scraper._tier1_playwright("https://example.com/lp")
        assert payload.source_tier == "playwright"
        assert payload.visual_available is True
        assert payload.compressed_webp_base64 is not None
        # Verify bounded clip was passed
        clip_arg = fake_page.screenshot.call_args.kwargs["clip"]
        assert clip_arg == {"x": 0, "y": 0, "width": 1280, "height": 2400}
        fake_context.close.assert_awaited_once()

        # Exercise the registered route interceptor directly
        assert len(routes) == 1
        interceptor = routes[0]

        async def _run_route(url: str, resource_type: str = "document"):
            route = MagicMock()
            route.request = SimpleNamespace(url=url, resource_type=resource_type)
            route.abort = AsyncMock()
            route.continue_ = AsyncMock()
            await interceptor(route)
            return route

        assert (await _run_route("https://example.com/video.mp4", "media")).abort.await_count == 1
        assert (await _run_route("data:image/png;base64,abc", "image")).continue_.await_count == 1
        assert (await _run_route("file:///etc/passwd", "document")).abort.await_count == 1
        assert (await _run_route("https://www.googletagmanager.com/gtm.js", "script")).abort.await_count == 1
        assert (await _run_route("https://example.com/app.js", "script")).continue_.await_count == 1

        # Private IP target in interceptor is aborted
        mock_ssrf.side_effect = SSRFError("private")
        assert (await _run_route("http://127.0.0.1/secret", "xhr")).abort.await_count == 1

        await scraper.stop()
        assert scraper.browser_ready is False


@pytest.mark.asyncio
async def test_tier1_playwright_startup_failure_and_bot_block_escalate_as_scrape_error():
    scraper = ResilientScraper()
    with patch("app.scraper.async_playwright") as mock_apw:
        mock_apw.return_value.start = AsyncMock(side_effect=RuntimeError("No chromium"))
        with pytest.raises(ScrapeError, match="startup error"):
            await scraper._tier1_playwright("https://example.com")

    # Bot-blocked 403 page + context.close() error suppressed
    fake_pw, _, fake_context, _, _ = _make_fake_playwright_stack(status=403, title="Just a moment...")
    fake_context.close = AsyncMock(side_effect=RuntimeError("already dead"))
    with patch("app.scraper.async_playwright") as mock_apw, \
         patch("app.scraper.assert_public_url"):
        mock_apw.return_value.start = AsyncMock(return_value=fake_pw)
        with pytest.raises(ScrapeError, match="blocked or empty"):
            await scraper._tier1_playwright("https://example.com")


@pytest.mark.asyncio
async def test_tier2_jina_with_api_key_truncation_and_request_error(monkeypatch):
    monkeypatch.setenv("JINA_API_KEY", "test-jina-token")
    captured_auth = []

    def handler(request: httpx.Request) -> httpx.Response:
        captured_auth.append(request.headers.get("authorization"))
        if "fail" in str(request.url):
            raise httpx.ReadTimeout("timeout", request=request)
        return httpx.Response(200, text="Useful marketing copy. " * 400)

    scraper = ResilientScraper(http_transport=httpx.MockTransport(handler))
    res = await scraper._tier2_jina("https://example.com/long")
    assert captured_auth[0] == "Bearer test-jina-token"
    assert res.source_tier == "jina"
    assert len(res.pruned_dom_text) <= 5500
    assert "[...MIDDLE TRUNCATED...]" in res.pruned_dom_text or res.pruned_dom_text.endswith("[TRUNCATED]")

    with pytest.raises(ScrapeError, match="Tier 2 Jina request error"):
        await scraper._tier2_jina("https://fail.example.com")


@pytest.mark.asyncio
async def test_tier3_httpx_redirect_limit_and_request_error_and_all_tiers_fail():
    def loop_handler(request: httpx.Request) -> httpx.Response:
        if "err" in str(request.url):
            raise httpx.ConnectError("refused", request=request)
        return httpx.Response(302, headers={"Location": "/loop"})

    scraper = ResilientScraper(http_transport=httpx.MockTransport(loop_handler))
    with patch("app.scraper.assert_public_url"):
        with pytest.raises(ScrapeError, match="exceeded max redirects"):
            await scraper._tier3_httpx("https://example.com/loop")
        with pytest.raises(ScrapeError, match="Tier 3 HTTPX request error"):
            await scraper._tier3_httpx("https://err.example.com")

    # All 3 tiers fail in scrape()
    with patch("app.scraper.assert_public_url"), \
         patch.object(scraper, "_preflight_check", new=AsyncMock(return_value="https://example.com")), \
         patch.object(scraper, "_tier1_playwright", new=AsyncMock(side_effect=ScrapeError("T1"))), \
         patch.object(scraper, "_tier2_jina", new=AsyncMock(side_effect=ScrapeError("T2"))), \
         patch.object(scraper, "_tier3_httpx", new=AsyncMock(side_effect=ScrapeError("T3"))):
        with pytest.raises(ScrapeError, match="All 3 scraping tiers failed"):
            await scraper.scrape("example.com")


def test_apply_manual_screenshot_helper_valid_and_invalid():
    base_payload = ScrapedPayload(
        url="https://example.com",
        final_url="https://example.com",
        pruned_dom_text="A" * 200,
        compressed_webp_base64=None,
        load_time_ms=300,
        source_tier="jina",
        visual_available=False,
        warnings=["Visual inspection unavailable (Tier 2 text fallback)"],
    )
    updated = apply_manual_screenshot(base_payload, _png_b64())
    assert updated.visual_available is True
    assert updated.compressed_webp_base64 is not None
    assert any("user-supplied screenshot" in w for w in updated.warnings)

    with pytest.raises(InvalidManualScreenshotError):
        apply_manual_screenshot(base_payload, "not-base64!!!")
