# Module 2 EGM Goldfish Audit & Module 1 Integration Bottleneck Report

**Date:** 2026-12-15  
**Target Scope:** `backend/app/scraper_utils.py`, `backend/app/scraper.py`, `backend/tests/test_scraper_utils.py`, `backend/tests/test_scraper.py`, and integration with Module 1 (`backend/app/schemas.py`, `backend/app/cache.py`)  
**Reviewers:** `egm-design` (Hostile Design Critic), `egm-codebase-details` (Codebase Auditor), `egm-inventive-catalyst` (TRIZ Catalyst)  

---

## Executive Summary

Module 2's 21 unit tests and live Playwright scrape of `https://creativerealm.vercel.app/portfolio` succeed, but the EGM swarm uncovered **6 Blockers** and **4 Majors** across SSRF redirect defense, WAF waterfall resilience, Chromium pool concurrency/memory bounds, Pillow decompression safety, and Module 1 cache isolation.

---

## Prioritized Bottlenecks & Resolution Plan

### Blockers

| # | Bottleneck | Files | Failure Scenario | Resolution |
| :--- | :--- | :--- | :--- | :--- |
| **B1** | **Multi-Hop SSRF Bypass in Tier 1 & Tier 3 (+ CGNAT gap)** | `scraper.py`, `scraper_utils.py` | Tier 1 `_intercept()` and Tier 3 `follow_redirects=True` do not call `assert_public_url()` on redirects/subresources; `_is_blocked_ip()` omits CGNAT (`100.64.0.0/10`). A host can pass `HEAD` and redirect `GET` to `http://169.254.169.254/`. | Switch `_is_blocked_ip()` to `not ip_obj.is_global` (unwrapping `ipv4_mapped`, `sixtofour`, `teredo`). Validate every navigation/request URL in Tier 1 `_intercept()` + `page.url`. Replace Tier 3 `follow_redirects=True` with a manual 5-hop redirect loop validating each hop with `assert_public_url()` + 5 MB streamed body cap. |
| **B2** | **`_preflight_check` Aborts Waterfall on WAF Reset + Relative Redirect Bug** | `scraper.py` | Cloudflare/WAF hosts reset/tarpit bare `httpx` `HEAD` requests, raising `ScrapeError` before Playwright or Jina ever run. Unresolved relative `Location` headers (e.g. `/login`) trigger false `SSRFError`; `405` fallback `GET` downloads full body. | Keep `SSRFError` fatal, but treat `httpx.RequestError` in `_preflight_check` as a soft warning so the 3-tier waterfall still runs. Resolve `Location` via `urllib.parse.urljoin()`, stream `405` `GET` headers only, and return validated `final_url` to Tiers 1–3. |
| **B3** | **Browser Pool Startup Race, Crash Recovery & `context.close()` Leak** | `scraper.py` | Concurrent `start()` calls spawn duplicate Chromium processes; `new_context()` sits outside `try/except`; a dead browser throwing in `finally: context.close()` escapes `except ScrapeError` and returns 500 instead of falling back to Tier 2. | Guard `start()`/`stop()` with `asyncio.Lock()`, clean up stale handles before relaunch, wrap from `new_context()` onward in `try/except Exception`, and suppress exceptions in `finally: context.close()`. |
| **B4** | **Unbounded `full_page=True` Screenshot OOM & Semaphore Starvation** | `scraper.py` | `full_page=True` captures 25,000px pages into RAM only to crop to 2400px, and holds `self._semaphore` during off-thread BS4 pruning and Pillow encoding. | Query `Math.min(document.documentElement.scrollHeight, 2400)` and pass `clip={"x": 0, "y": 0, "width": 1280, "height": clip_height}` with `timeout=10000`. Release `self._semaphore` and close `context` *before* BS4/Pillow post-processing. |
| **B5** | **Pillow Decompression Bomb & Zero-Height Resize Crash** | `scraper_utils.py` | Crafted PNGs raise `Image.DecompressionBombError` (not caught by `OSError`), crashing with 500; extreme aspect ratios produce `int(height * ratio) == 0` in `resize()`. | Enforce raw byte cap (5.25 MB) and pixel/dimension cap (`width * height <= 20_000_000`, max side `10_000`) *before* `convert("RGB")`, catch `Image.DecompressionBombError`, and clamp height with `max(1, ...)`. |
| **B6** | **Module 1 Cache Poisoning via `manual_screenshot_base64`** | `scraper.py`, `cache.py` | `scrape()` mutates `ScrapedPayload` with user-supplied `manual_screenshot_base64`; caching that payload in Module 1's shared 2h `scrape_cache` leaks User A's image to User B. | Keep `ResilientScraper.scrape()` pure (canonical scrape only). Extract `apply_manual_screenshot(payload, b64)` and `scrape_with_cache(store, scraper, url, force_refresh, manual_screenshot_base64)` integration helper that validates `manual_screenshot_base64` upfront, caches only canonical scrapes (2h TTL for Playwright, 10m TTL for degraded Tier 2/3), and overlays the manual screenshot afterward. |

### Majors

| # | Bottleneck | Files | Resolution |
| :--- | :--- | :--- | :--- |
| **M1** | **`detect_bot_block` False Negatives/Positives & Jina HTTP 200 Errors** | `scraper_utils.py`, `scraper.py` | Flag `status >= 400` (including 404/500/502/504/520–524), add Turnstile/Cloudflare/Jina error signatures (`cf-turnstile`, `challenges.cloudflare.com`, `warning: target url returned error`), and gate weak keywords on short body length or non-200 status. |
| **M2** | **Fragile Popup Dismissal & Unbounded Tier 2 Body** | `scraper.py` | Scope popup selectors to modal/cookie/consent containers (`[role='dialog']`, `[id*='cookie' i]`, `[class*='consent' i]`) and stream-cap Tier 2 Jina response body at 2 MB. |
| **M3** | **Schemeless URL & Minor DOM Pruner Edge Cases** | `scraper.py`, `scraper_utils.py` | Normalize schemeless URLs at `scrape()` entry; use `soup.title.get_text(" ", strip=True)`, case-insensitive meta/input checks, and keep truncated text strictly `<= max_chars`. |
| **M4** | **Zero Coverage on Core Scraper Paths & Module 1 Integration** | `test_scraper.py`, `test_scraper_utils.py` | Add `httpx.MockTransport` tests for `_preflight_check` (relative redirect, 405 stream, WAF timeout fallback, redirect SSRF), `_tier2_jina`, `_tier3_httpx`, `DecompressionBombError`, and `scrape_with_cache` Module 1 integration (cache isolation + adaptive TTL). |
