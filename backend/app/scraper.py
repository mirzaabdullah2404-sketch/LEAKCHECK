import asyncio
import os
import time
from typing import Any, Optional
from urllib.parse import urljoin, urlparse
import httpx
try:
    from playwright.async_api import Browser, Playwright, Route, async_playwright
except ImportError:  # Serverless environments without Chromium (e.g. Vercel)
    Browser = Any  # type: ignore[misc, assignment]
    Playwright = Any  # type: ignore[misc, assignment]
    Route = Any  # type: ignore[misc, assignment]
    async_playwright = None  # type: ignore[assignment]
from app.cache import StateStore, normalize_url
from app.schemas import ScrapedPayload
from app.scraper_utils import (
    MAX_MANUAL_IMAGE_BYTES,
    NonBusinessPageError,
    SSRFError,
    assert_business_url,
    assert_public_url,
    compress_base64_image_to_webp,
    compress_image_to_webp_base64,
    detect_bot_block,
    prune_html_to_text,
    prune_markdown_with_inventory,
)


class ScrapeError(RuntimeError):
    pass


class InvalidManualScreenshotError(ValueError):
    pass


DEFAULT_USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)

MAX_REDIRECT_HOPS = 5
MAX_SUBREQUESTS_PER_PAGE = 80
MAX_TIER2_BYTES = 2 * 1024 * 1024  # 2 MiB
MAX_TIER3_BYTES = 5 * 1024 * 1024  # 5 MiB

PLAYWRIGHT_CACHE_TTL_SECONDS = 7200  # 2 hours for full visual scrape
FALLBACK_CACHE_TTL_SECONDS = 600     # 10 minutes for degraded Tier 2/3 text-only scrape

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

# Scoped to cookie/consent/modal containers so primary page CTAs are never accidentally clicked
POPUP_DISMISS_SELECTORS = (
    "[id*='cookie' i] button:has-text('Accept')",
    "[class*='cookie' i] button:has-text('Accept')",
    "[class*='consent' i] button:has-text('Accept')",
    "[role='dialog'] button[aria-label*='Close' i]",
    "[role='dialog'] button:has-text('Dismiss')",
    "[role='dialog'] button:has-text('Got it')",
)


def _normalize_input_url(url: str) -> str:
    cleaned = url.strip()
    if cleaned and "://" not in cleaned:
        cleaned = f"https://{cleaned}"
    return cleaned


async def _read_bounded_text(resp: httpx.Response, max_bytes: int) -> str:
    chunks: list[bytes] = []
    total = 0
    async for chunk in resp.aiter_bytes():
        total += len(chunk)
        if total > max_bytes:
            chunks.append(chunk[: max(0, max_bytes - (total - len(chunk)))])
            break
        chunks.append(chunk)
    raw = b"".join(chunks)
    encoding = resp.encoding or "utf-8"
    return raw.decode(encoding, errors="replace")


def apply_manual_screenshot(
    payload: ScrapedPayload, manual_screenshot_base64: str
) -> ScrapedPayload:
    try:
        webp_b64 = compress_base64_image_to_webp(manual_screenshot_base64)
    except ValueError as exc:
        raise InvalidManualScreenshotError(f"Invalid manual screenshot: {exc}") from exc

    warnings = [w for w in payload.warnings if "Visual inspection unavailable" not in w]
    warnings.append("Using user-supplied screenshot for visual inspection.")
    return payload.model_copy(
        update={
            "compressed_webp_base64": webp_b64,
            "visual_available": True,
            "warnings": warnings,
        }
    )


class ResilientScraper:
    def __init__(
        self,
        max_concurrency: int = 2,
        http_transport: Optional[httpx.AsyncBaseTransport] = None,
    ) -> None:
        self._semaphore = asyncio.Semaphore(max_concurrency)
        self._lifecycle_lock = asyncio.Lock()
        self._inflight_scrapes: dict[str, asyncio.Task[ScrapedPayload]] = {}
        self._playwright: Optional[Playwright] = None
        self._browser: Optional[Browser] = None
        self._http_transport = http_transport

    @property
    def browser_ready(self) -> bool:
        return self._browser is not None and self._browser.is_connected()

    async def start(self) -> None:
        if async_playwright is None:
            return
        async with self._lifecycle_lock:
            if self.browser_ready:
                return
            await self._cleanup_locked()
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
        async with self._lifecycle_lock:
            await self._cleanup_locked()

    async def _cleanup_locked(self) -> None:
        if self._browser is not None:
            try:
                await self._browser.close()
            except Exception:
                pass
            self._browser = None
        if self._playwright is not None:
            try:
                await self._playwright.stop()
            except Exception:
                pass
            self._playwright = None

    def _new_http_client(self, *, timeout: float, headers: dict[str, str]) -> httpx.AsyncClient:
        kwargs: dict = {
            "timeout": timeout,
            "follow_redirects": False,
            "headers": headers,
        }
        if self._http_transport is not None:
            kwargs["transport"] = self._http_transport
        return httpx.AsyncClient(**kwargs)

    async def _preflight_check(self, url: str) -> str:
        """Validate SSRF along up to 5 redirect hops.

        SSRFError is always fatal; transient/WAF network errors return the last
        validated URL so the 3-tier waterfall can still run.
        """
        headers = {"User-Agent": DEFAULT_USER_AGENT}
        current_url = url
        async with self._new_http_client(timeout=5.0, headers=headers) as client:
            for _ in range(MAX_REDIRECT_HOPS + 1):
                await asyncio.to_thread(assert_public_url, current_url)
                try:
                    resp = await client.head(current_url)
                    if resp.status_code == 405:
                        async with client.stream("GET", current_url) as get_resp:
                            status_is_redirect = get_resp.is_redirect
                            location = get_resp.headers.get("location")
                    else:
                        status_is_redirect = resp.is_redirect
                        location = resp.headers.get("location")
                except httpx.RequestError:
                    # WAF/Cloudflare tarpit or TLS reset on bare httpx HEAD: soft-continue to waterfall
                    return current_url

                if status_is_redirect and location:
                    current_url = urljoin(current_url, location)
                    continue
                return current_url
            raise ScrapeError("Too many redirects (>5) during pre-flight check.")

    async def _tier1_playwright(self, url: str) -> ScrapedPayload:
        if async_playwright is None:
            raise ScrapeError("Tier 1 Playwright unavailable in serverless runtime.")
        if not self.browser_ready:
            try:
                await self.start()
            except Exception as exc:
                raise ScrapeError(f"Tier 1 Playwright startup error: {exc}") from exc
        assert self._browser is not None

        t0 = time.perf_counter()
        validated_hosts: dict[str, bool] = {}
        subrequest_count = 0

        async with self._semaphore:
            context = None
            try:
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
                    nonlocal subrequest_count
                    req = route.request
                    if req.resource_type in ("media", "websocket", "eventsource"):
                        await route.abort()
                        return
                    subrequest_count += 1
                    if subrequest_count > MAX_SUBREQUESTS_PER_PAGE:
                        await route.abort()
                        return
                    req_url = req.url
                    parsed = urlparse(req_url)
                    if parsed.scheme in ("data", "blob", "about"):
                        await route.continue_()
                        return
                    if parsed.scheme not in ("http", "https"):
                        await route.abort()
                        return
                    lower_url = req_url.lower()
                    if any(domain in lower_url for domain in TRACKER_DOMAINS):
                        await route.abort()
                        return
                    host_key = (parsed.hostname or "").lower()
                    if host_key not in validated_hosts:
                        try:
                            await asyncio.to_thread(assert_public_url, req_url)
                            validated_hosts[host_key] = True
                        except SSRFError:
                            validated_hosts[host_key] = False
                    if not validated_hosts[host_key]:
                        await route.abort()
                        return
                    await route.continue_()

                await page.route("**/*", _intercept)

                response = await page.goto(url, wait_until="domcontentloaded", timeout=18000)
                status = response.status if response else 200
                try:
                    await page.wait_for_load_state("networkidle", timeout=2500)
                except Exception:
                    await page.wait_for_timeout(1200)

                final_url = page.url
                await asyncio.to_thread(assert_public_url, final_url)

                # Best-effort scoped popup/cookie dismissal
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

                # Bounded screenshot clip (max 1280x2400) to avoid OOM on long/infinite pages
                try:
                    scroll_h = await page.evaluate(
                        "() => Math.max(800, Math.min(document.documentElement.scrollHeight || 800, 2400))"
                    )
                    clip_height = int(scroll_h)
                except Exception:
                    clip_height = 800

                raw_png = await page.screenshot(
                    type="png",
                    clip={"x": 0, "y": 0, "width": 1280, "height": clip_height},
                    timeout=10000,
                )
            except SSRFError:
                raise
            except ScrapeError:
                raise
            except Exception as exc:
                raise ScrapeError(f"Tier 1 Playwright error: {exc}") from exc
            finally:
                if context is not None:
                    try:
                        await context.close()
                    except Exception:
                        pass

        # Post-process outside browser semaphore so Chromium slot is immediately freed
        pruned = await asyncio.to_thread(prune_html_to_text, html)
        visible_only = pruned.split("VISIBLE COPY:\n", 1)[-1]
        if detect_bot_block(status, title, visible_only):
            raise ScrapeError(f"Tier 1 blocked or empty DOM (status={status}, title={title!r})")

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

    async def _fetch_serverless_screenshot(self, url: str) -> Optional[str]:
        """Best-effort free desktop screenshot via Microlink when Playwright is unavailable."""
        if self._http_transport is not None:
            return None
        if os.getenv("DISABLE_REMOTE_SCREENSHOT", "").strip().lower() == "true":
            return None
        max_img_bytes = MAX_MANUAL_IMAGE_BYTES * 2
        try:
            async with httpx.AsyncClient(timeout=5.0, follow_redirects=False) as client:
                meta_resp = await client.get(
                    "https://api.microlink.io/",
                    params={"url": url, "screenshot": "true", "meta": "false"},
                )
                if meta_resp.status_code != 200:
                    return None
                meta_json = meta_resp.json()
                data_obj = meta_json.get("data") if isinstance(meta_json, dict) else None
                ss_obj = data_obj.get("screenshot") if isinstance(data_obj, dict) else None
                ss_url = ss_obj.get("url") if isinstance(ss_obj, dict) else None
                if not ss_url or not isinstance(ss_url, str):
                    return None
                current_ss_url = ss_url
                raw_bytes: Optional[bytes] = None
                for _ in range(MAX_REDIRECT_HOPS + 1):
                    await asyncio.to_thread(assert_public_url, current_ss_url)
                    async with client.stream("GET", current_ss_url) as img_resp:
                        if img_resp.is_redirect and img_resp.headers.get("location"):
                            current_ss_url = urljoin(current_ss_url, img_resp.headers["location"])
                            continue
                        if img_resp.status_code != 200:
                            return None
                        chunks: list[bytes] = []
                        total = 0
                        async for chunk in img_resp.aiter_bytes():
                            total += len(chunk)
                            if total > max_img_bytes:
                                return None
                            chunks.append(chunk)
                        raw_bytes = b"".join(chunks)
                        break
                if not raw_bytes:
                    return None
                return await asyncio.to_thread(compress_image_to_webp_base64, raw_bytes)
        except Exception:
            return None

    async def _tier2_jina(self, url: str) -> ScrapedPayload:
        t0 = time.perf_counter()
        headers = {"Accept": "text/plain", "User-Agent": DEFAULT_USER_AGENT}
        jina_key = os.getenv("JINA_API_KEY", "").strip()
        if jina_key:
            headers["Authorization"] = f"Bearer {jina_key}"

        target = f"https://r.jina.ai/{url}"
        ss_task = asyncio.create_task(self._fetch_serverless_screenshot(url))
        try:
            async with self._new_http_client(timeout=12.0, headers=headers) as client:
                try:
                    async with client.stream("GET", target) as resp:
                        status = resp.status_code
                        text = (await _read_bounded_text(resp, MAX_TIER2_BYTES)).strip()
                except httpx.RequestError as exc:
                    raise ScrapeError(f"Tier 2 Jina request error: {exc}") from exc

            if detect_bot_block(status, "", text):
                raise ScrapeError(f"Tier 2 Jina returned blocked/empty content (status={status})")

            pruned = await asyncio.to_thread(prune_markdown_with_inventory, text)
            try:
                webp_b64 = await asyncio.wait_for(asyncio.shield(ss_task), timeout=2.5)
            except (asyncio.TimeoutError, Exception):
                webp_b64 = None
        finally:
            if not ss_task.done():
                ss_task.cancel()
                await asyncio.gather(ss_task, return_exceptions=True)

        elapsed_ms = int((time.perf_counter() - t0) * 1000)
        return ScrapedPayload(
            url=url,
            final_url=url,
            pruned_dom_text=pruned,
            compressed_webp_base64=webp_b64,
            load_time_ms=elapsed_ms,
            source_tier="jina",
            visual_available=bool(webp_b64),
            warnings=[] if webp_b64 else ["Visual inspection unavailable (Tier 2 text fallback)"],
        )

    async def _tier3_httpx(self, url: str) -> ScrapedPayload:
        t0 = time.perf_counter()
        headers = {
            "User-Agent": DEFAULT_USER_AGENT,
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9",
        }
        current_url = url
        async with self._new_http_client(timeout=8.0, headers=headers) as client:
            for _ in range(MAX_REDIRECT_HOPS + 1):
                await asyncio.to_thread(assert_public_url, current_url)
                try:
                    async with client.stream("GET", current_url) as resp:
                        if resp.is_redirect and resp.headers.get("location"):
                            current_url = urljoin(current_url, resp.headers["location"])
                            continue
                        status = resp.status_code
                        html = await _read_bounded_text(resp, MAX_TIER3_BYTES)
                        final_url = str(resp.url)
                        break
                except httpx.RequestError as exc:
                    raise ScrapeError(f"Tier 3 HTTPX request error: {exc}") from exc
            else:
                raise ScrapeError("Tier 3 HTTPX exceeded max redirects (>5).")

        pruned = await asyncio.to_thread(prune_html_to_text, html)
        visible_only = pruned.split("VISIBLE COPY:\n", 1)[-1]
        if detect_bot_block(status, "", visible_only):
            raise ScrapeError(f"Tier 3 HTTPX returned blocked/empty content (status={status})")

        elapsed_ms = int((time.perf_counter() - t0) * 1000)
        return ScrapedPayload(
            url=url,
            final_url=final_url,
            pruned_dom_text=pruned,
            compressed_webp_base64=None,
            load_time_ms=elapsed_ms,
            source_tier="httpx",
            visual_available=False,
            warnings=["Visual inspection unavailable (Tier 3 static fallback)"],
        )

    async def scrape(self, url: str) -> ScrapedPayload:
        """Pure canonical 3-tier scrape (never mixes user-supplied screenshots)."""
        normalized_url = _normalize_input_url(url)
        await asyncio.to_thread(assert_public_url, normalized_url)
        validated_url = await self._preflight_check(normalized_url)
        await asyncio.to_thread(assert_business_url, validated_url)

        errors: list[str] = []
        for tier_name, tier_fn in (
            ("Tier 1 (Playwright)", self._tier1_playwright),
            ("Tier 2 (Jina Reader)", self._tier2_jina),
            ("Tier 3 (HTTPX)", self._tier3_httpx),
        ):
            try:
                result = await tier_fn(validated_url)
                await asyncio.to_thread(assert_business_url, result.final_url)
                return result
            except (SSRFError, NonBusinessPageError):
                raise
            except ScrapeError as exc:
                errors.append(f"{tier_name}: {exc}")

        raise ScrapeError("All 3 scraping tiers failed. Details: " + " | ".join(errors))


async def scrape_with_cache(
    store: StateStore,
    scraper: ResilientScraper,
    url: str,
    *,
    force_refresh: bool = False,
    manual_screenshot_base64: Optional[str] = None,
) -> tuple[ScrapedPayload, bool]:
    """Module 1 + Module 2 integration boundary.

    - Validates optional manual_screenshot_base64 upfront (fail-fast before scraping).
    - Caches ONLY canonical public scrapes in Module 1 StateStore (never user screenshots).
    - Applies adaptive TTL (2h for Playwright visual scrape, 10m for degraded Tier 2/3).
    """
    validated_manual_webp: Optional[str] = None
    if manual_screenshot_base64:
        try:
            validated_manual_webp = await asyncio.to_thread(
                compress_base64_image_to_webp, manual_screenshot_base64
            )
        except ValueError as exc:
            raise InvalidManualScreenshotError(f"Invalid manual screenshot: {exc}") from exc

    canonical_url = normalize_url(url)
    cached = False
    payload: Optional[ScrapedPayload] = None
    if not force_refresh:
        payload = await asyncio.to_thread(store.get_cached_scrape, canonical_url)
        if payload is not None:
            cached = True

    if payload is None:
        if not force_refresh and canonical_url in scraper._inflight_scrapes:
            payload = await asyncio.shield(scraper._inflight_scrapes[canonical_url])
            cached = True
        else:
            task = asyncio.create_task(scraper.scrape(canonical_url))
            if not force_refresh:
                scraper._inflight_scrapes[canonical_url] = task
            try:
                payload = await task
            finally:
                if not force_refresh and scraper._inflight_scrapes.get(canonical_url) is task:
                    scraper._inflight_scrapes.pop(canonical_url, None)

            ttl = (
                PLAYWRIGHT_CACHE_TTL_SECONDS
                if payload.visual_available
                else FALLBACK_CACHE_TTL_SECONDS
            )
            await asyncio.to_thread(store.set_cached_scrape, canonical_url, payload, ttl)

    if validated_manual_webp is not None:
        warnings = [w for w in payload.warnings if "Visual inspection unavailable" not in w]
        warnings.append("Using user-supplied screenshot for visual inspection.")
        payload = payload.model_copy(
            update={
                "compressed_webp_base64": validated_manual_webp,
                "visual_available": True,
                "warnings": warnings,
            }
        )

    return payload, cached
