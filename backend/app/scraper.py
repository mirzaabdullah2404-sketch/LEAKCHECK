import asyncio
import os
import time
from typing import Optional
import httpx
from playwright.async_api import Browser, Playwright, Route, async_playwright
from app.schemas import ScrapedPayload
from app.scraper_utils import (
    SSRFError,
    assert_public_url,
    compress_base64_image_to_webp,
    compress_image_to_webp_base64,
    detect_bot_block,
    prune_html_to_text,
)


class ScrapeError(RuntimeError):
    pass


DEFAULT_USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)

TRACKER_DOMAINS = (
    "googletagmanager.com",
    "google-analytics.com",
    "doubleclick.net",
    "connect.facebook.net",
    "facebook.com/tr",
    "hotjar.com",
    "clarity.ms",
    "segment.io",
    "mixpanel.com",
    "tiktok.com/i18n/pixel",
)

POPUP_DISMISS_SELECTORS = (
    "button:has-text('Accept all')",
    "button:has-text('Accept All')",
    "button:has-text('Accept')",
    "button:has-text('Got it')",
    "button:has-text('Dismiss')",
    "button[aria-label*='Close' i]",
    "button[aria-label*='close' i]",
)


class ResilientScraper:
    def __init__(self, max_concurrency: int = 2) -> None:
        self._semaphore = asyncio.Semaphore(max_concurrency)
        self._playwright: Optional[Playwright] = None
        self._browser: Optional[Browser] = None

    @property
    def browser_ready(self) -> bool:
        return self._browser is not None and self._browser.is_connected()

    async def start(self) -> None:
        if self.browser_ready:
            return
        self._playwright = await async_playwright().start()
        self._browser = await self._playwright.chromium.launch(
            headless=True,
            args=[
                "--no-sandbox",
                "--disable-setuid-sandbox",
                "--disable-dev-shm-usage",
                "--disable-blink-features=AutomationControlled",
            ],
        )

    async def stop(self) -> None:
        if self._browser is not None:
            await self._browser.close()
            self._browser = None
        if self._playwright is not None:
            await self._playwright.stop()
            self._playwright = None

    async def _preflight_check(self, url: str) -> None:
        headers = {"User-Agent": DEFAULT_USER_AGENT}
        async with httpx.AsyncClient(
            timeout=5.0,
            follow_redirects=False,
            headers=headers,
        ) as client:
            current_url = url
            for _ in range(6):
                await asyncio.to_thread(assert_public_url, current_url)
                try:
                    resp = await client.head(current_url)
                    if resp.status_code == 405:
                        resp = await client.get(current_url)
                except httpx.RequestError as exc:
                    raise ScrapeError(f"Pre-flight network error for {current_url}: {exc}") from exc

                if resp.is_redirect and resp.headers.get("location"):
                    next_url = str(resp.next_request.url) if resp.next_request else resp.headers["location"]
                    current_url = next_url
                    continue
                return
            raise ScrapeError("Too many redirects (>5) during pre-flight check.")

    async def _tier1_playwright(self, url: str) -> ScrapedPayload:
        if not self.browser_ready:
            await self.start()
        assert self._browser is not None

        async with self._semaphore:
            t0 = time.perf_counter()
            context = await self._browser.new_context(
                viewport={"width": 1280, "height": 800},
                user_agent=DEFAULT_USER_AGENT,
                locale="en-US",
                ignore_https_errors=False,
            )
            await context.add_init_script(
                "Object.defineProperty(navigator, 'webdriver', { get: () => undefined });"
            )
            page = await context.new_page()

            async def _intercept(route: Route) -> None:
                req = route.request
                if req.resource_type in ("media", "websocket", "eventsource"):
                    await route.abort()
                    return
                lower_url = req.url.lower()
                if any(domain in lower_url for domain in TRACKER_DOMAINS):
                    await route.abort()
                    return
                await route.continue_()

            await page.route("**/*", _intercept)

            try:
                response = await page.goto(url, wait_until="domcontentloaded", timeout=18000)
                status = response.status if response else 200
                try:
                    await page.wait_for_load_state("networkidle", timeout=2500)
                except Exception:
                    await page.wait_for_timeout(1200)

                # Best-effort popup/cookie dismissal
                await page.keyboard.press("Escape")
                for selector in POPUP_DISMISS_SELECTORS:
                    try:
                        loc = page.locator(selector).first
                        if await loc.is_visible(timeout=200):
                            await loc.click(timeout=500)
                            break
                    except Exception:
                        continue

                title = await page.title()
                html = await page.content()
                final_url = page.url
                pruned = await asyncio.to_thread(prune_html_to_text, html)

                if detect_bot_block(status, title, pruned):
                    raise ScrapeError(f"Tier 1 blocked or empty DOM (status={status}, title={title!r})")

                raw_png = await page.screenshot(type="png", full_page=True)
                webp_b64 = await asyncio.to_thread(compress_image_to_webp_base64, raw_png)
                elapsed_ms = int((time.perf_counter() - t0) * 1000)

                return ScrapedPayload(
                    url=url,
                    final_url=final_url,
                    pruned_dom_text=pruned,
                    compressed_webp_base64=webp_b64,
                    load_time_ms=elapsed_ms,
                    source_tier="playwright",
                    visual_available=True,
                    warnings=[],
                )
            except ScrapeError:
                raise
            except Exception as exc:
                raise ScrapeError(f"Tier 1 Playwright error: {exc}") from exc
            finally:
                await context.close()

    async def _tier2_jina(self, url: str) -> ScrapedPayload:
        t0 = time.perf_counter()
        headers = {"Accept": "text/plain", "User-Agent": DEFAULT_USER_AGENT}
        jina_key = os.getenv("JINA_API_KEY", "").strip()
        if jina_key:
            headers["Authorization"] = f"Bearer {jina_key}"

        async with httpx.AsyncClient(timeout=12.0, follow_redirects=True, max_redirects=5) as client:
            try:
                resp = await client.get(f"https://r.jina.ai/{url}", headers=headers)
            except httpx.RequestError as exc:
                raise ScrapeError(f"Tier 2 Jina request error: {exc}") from exc

        text = resp.text.strip()
        if detect_bot_block(resp.status_code, "", text):
            raise ScrapeError(f"Tier 2 Jina returned blocked/empty content (status={resp.status_code})")

        if len(text) > 5500:
            text = text[:5500] + "\n[TRUNCATED]"
        elapsed_ms = int((time.perf_counter() - t0) * 1000)
        return ScrapedPayload(
            url=url,
            final_url=url,
            pruned_dom_text=text,
            compressed_webp_base64=None,
            load_time_ms=elapsed_ms,
            source_tier="jina",
            visual_available=False,
            warnings=["Visual inspection unavailable (Tier 2 text fallback)"],
        )

    async def _tier3_httpx(self, url: str) -> ScrapedPayload:
        t0 = time.perf_counter()
        headers = {
            "User-Agent": DEFAULT_USER_AGENT,
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9",
        }
        async with httpx.AsyncClient(timeout=8.0, follow_redirects=True, max_redirects=5) as client:
            try:
                resp = await client.get(url, headers=headers)
            except httpx.RequestError as exc:
                raise ScrapeError(f"Tier 3 HTTPX request error: {exc}") from exc

        pruned = await asyncio.to_thread(prune_html_to_text, resp.text)
        if detect_bot_block(resp.status_code, "", pruned):
            raise ScrapeError(f"Tier 3 HTTPX returned blocked/empty content (status={resp.status_code})")

        elapsed_ms = int((time.perf_counter() - t0) * 1000)
        return ScrapedPayload(
            url=url,
            final_url=str(resp.url),
            pruned_dom_text=pruned,
            compressed_webp_base64=None,
            load_time_ms=elapsed_ms,
            source_tier="httpx",
            visual_available=False,
            warnings=["Visual inspection unavailable (Tier 3 static fallback)"],
        )

    async def scrape(
        self, url: str, manual_screenshot_base64: Optional[str] = None
    ) -> ScrapedPayload:
        await asyncio.to_thread(assert_public_url, url)
        await self._preflight_check(url)

        errors: list[str] = []
        payload: Optional[ScrapedPayload] = None

        for tier_name, tier_fn in (
            ("Tier 1 (Playwright)", self._tier1_playwright),
            ("Tier 2 (Jina Reader)", self._tier2_jina),
            ("Tier 3 (HTTPX)", self._tier3_httpx),
        ):
            try:
                payload = await tier_fn(url)
                break
            except SSRFError:
                raise
            except ScrapeError as exc:
                errors.append(f"{tier_name}: {exc}")

        if payload is None:
            raise ScrapeError("All 3 scraping tiers failed. Details: " + " | ".join(errors))

        if manual_screenshot_base64:
            webp_b64 = await asyncio.to_thread(
                compress_base64_image_to_webp, manual_screenshot_base64
            )
            warnings = [
                w for w in payload.warnings if "Visual inspection unavailable" not in w
            ]
            warnings.append("Using user-supplied screenshot for visual inspection.")
            payload = payload.model_copy(
                update={
                    "compressed_webp_base64": webp_b64,
                    "visual_available": True,
                    "warnings": warnings,
                }
            )

        return payload
