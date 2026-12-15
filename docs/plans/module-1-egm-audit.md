# Module 1 EGM Goldfish Audit & Bottleneck Report

**Date:** 2026-12-15  
**Target Scope:** `backend/app/schemas.py`, `backend/app/cache.py`, `backend/app/presets_data.json`, `backend/tests/test_schemas.py`, `backend/tests/test_cache.py`  
**Reviewers:** `egm-design` (Hostile Design Critic), `egm-codebase-details` (Codebase Auditor), `egm-inventive-catalyst` (TRIZ Catalyst)  

---

## Executive Summary

All 3 preset financial calculations in `presets_data.json` match the deterministic spec formulas to 2 decimal places, and existing unit tests pass (7/7). However, the EGM swarm surfaced **2 Blockers**, **5 Majors**, and **1 Minor** issue in Module 1—centered on SQLite connection/locking mechanics, shared preset session pollution, URL canonicalization for paid-ad URLs, and Pydantic edge-case validation.

---

## Prioritized Bottlenecks & Action Plan

### Blockers

| # | Bottleneck | Files | Failure Scenario | Resolution |
| :--- | :--- | :--- | :--- | :--- |
| **B1** | **Shared Static Demo Preset Sessions** | `cache.py`, `presets_data.json` | Hardcoded `demo-session-saas` etc. share one `chat_history` across all visitors (cross-user prompt/PII bleed) and expire silently after 30 days. | Keep 3 immutable preset templates in memory; mint a fresh visitor session ID per request (`preset:<preset_id>:<uuid>`) so each visitor gets isolated `chat_history` and templates never expire. |
| **B2** | **SQLite Connection Leak, Per-Call WAL Pragma, & Event-Loop Blocking** | `cache.py` (`_connect` & all methods) | `with sqlite3.connect() as conn:` commits/rolls back but **never closes** the connection (FD/WAL lock leak). Running `PRAGMA journal_mode=WAL;` on every query triggers `SQLITE_BUSY` under concurrency. Blocking I/O stalls async FastAPI/Playwright. | Move `PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL;` to `_init_db()` once; wrap `_connect()` in `@contextmanager` that always calls `conn.close()` in `finally:`; keep `PRAGMA busy_timeout=5000;` per connection; call via `asyncio.to_thread` from async FastAPI routes. |

### Majors

| # | Bottleneck | Files | Failure Scenario | Resolution |
| :--- | :--- | :--- | :--- | :--- |
| **M1** | **SQLite Read-to-Write Upgrade Deadlock** | `cache.py` (`get_cached_scrape`, `get_session`) | Issuing `DELETE` inside a read transaction after `SELECT` in WAL mode immediately raises `SQLITE_BUSY` without waiting for `busy_timeout`. | Make read methods strictly read-only (return `None` when expired) and offload deletion to a dedicated `purge_expired()` write transaction. |
| **M2** | **Unbounded Disk Growth & Orphaned `chat_history`** | `cache.py` (`_init_db`, `append_chat_turn`) | Expired rows (~200–300 KB base64 screenshots) are never deleted unless re-read; `chat_history` has no TTL cleanup or FK cascade. | Add indexes on `expires_at` / `created_at` and an opportunistic `purge_expired(chat_ttl_seconds=86400)` piggybacked on writes with a 10-minute cooldown. |
| **M3** | **`normalize_url()` Corrupts Schemeless URLs & Fails to Strip Ad-Tracking Params** | `cache.py` (`normalize_url`) | `normalize_url("example.com/lp")` returns `"https:///example.com/lp"`. Paid-ad URLs with `utm_*`, `gclid`, `fbclid`, `msclkid` bust the 2-hour scrape cache. Default ports (`:80`/`:443`) and `userinfo` are not stripped. | Prepend `https://` if `://` is missing; strip `userinfo`, default ports, and ad-tracking params (`utm_*`, `gclid`, `fbclid`, `msclkid`, `_gl`); sort remaining query params; IDNA-encode host. |
| **M4** | **Pydantic Validation Loopholes** | `schemas.py` (`AuditRequest`, `ChatRequest`, `AuditReport`, `ScrapedPayload`) | `ad_spend` accepts `float("inf")`; `AuditRequest.url` rejects schemeless URLs; `ChatRequest.session_id` allows `"   "`; `AuditReport.load_time_ms` lacks `ge=0`; `ScrapedPayload` allows `visual_available=True` with `compressed_webp_base64=None`. | Add `allow_inf_nan=False` and sane upper bounds (`le=1e9`); prepend `https://` in a `before` validator on `url`; strip & bound `session_id`; enforce `ge=0` on `load_time_ms` and cross-field `visual_available` invariant. |
| **M5** | **Preset Visual Flag Mismatch** | `presets_data.json` | All 3 presets set `visual_inspection_performed: true` while `screenshot_base64: null`, which can mislead UI rendering and closed-book chat. | Ensure frontend checks `screenshot_base64 !== null` before rendering previews, or set `visual_inspection_performed: false` (or embed lightweight sample WebP previews). |

### Minor

| # | Bottleneck | Files | Details | Resolution |
| :--- | :--- | :--- | :--- | :--- |
| **N1** | **Test Blind Spots & `time.sleep` Flakiness** | `test_cache.py`, `test_schemas.py` | `test_cache.py` sleeps `1.1s` in real time; missing tests for `normalize_url` edge cases, `purge_expired()`, `health_check()`, `inf`/`nan` spend, `conversions == 0`, and whitespace `session_id`. | Monkeypatch `time.time` in cache tests and add unit tests covering all B1–M4 fixes. |
