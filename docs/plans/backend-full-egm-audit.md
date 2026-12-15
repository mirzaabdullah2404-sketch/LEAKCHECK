# Full Backend (Modules 1–5 + FastAPI Gateway) EGM Audit Report

**Date:** 2026-12-15  
**Target Scope:** `backend/app/agent.py`, `backend/app/pipeline.py`, `backend/app/main.py`, `backend/app/cache.py`  
**Reviewer:** `egm-design` (Hostile Design & Integration Auditor)  

---

## Prioritized Bottlenecks & Resolutions

| # | Severity | Bottleneck | Files | Resolution |
| :--- | :---: | :--- | :--- | :--- |
| **B1** | Blocker | Multi-tool-call crash (Gemini 400 mismatched call/response count) & premature `tool_used=True` | `agent.py` | Iterate over all `function_calls` (capped at 5), validate `Mapping` args, append one `Part.from_function_response` per call, set `tool_used=True` only on valid `SimulationResult`. |
| **B2** | Blocker | Unguarded `resp.text` on safety-blocked/empty candidates causes 500 on `/chat` or misclassified 422 on `/audit` | `agent.py`, `main.py` | Add `_extract_response_text()` catching `(ValueError, AttributeError, IndexError)` and raising `AgentError`; catch `(ValidationError, ValueError, TypeError)` in `generate_audit_report`. |
| **B3** | Blocker | Prompt-injection delimiter breakout (`</UNTRUSTED_PAGE_CONTENT>`) & untrusted webpage quotes promoted to system prompt | `agent.py` | Use per-request random nonce delimiters (`<UNTRUSTED_PAGE_CONTENT_{nonce}>`, `<AUDIT_REPORT_DATA_{nonce}>`), sanitize `final_url` inside untrusted block, and mark JSON string fields as untrusted data. |
| **B4** | Blocker | Missing ASGI request body size cap allows OOM DoS before Pydantic runs | `main.py` | Enforce native FastAPI `max_body_size` (`8 MiB` on `/audit`, `64 KiB` on `/chat`). |
| **M1** | Major | Brittle `OUT_OF_SCOPE_PREFIX` matching leaks control tags on markdown/casing | `agent.py` | Parse with case-insensitive regex stripping markdown/punctuation and provide safe fallback refusal if remainder is empty. |
| **M2** | Major | Non-atomic chat writes, refused turns persisted, & possible leading-model history slice | `cache.py`, `pipeline.py`, `agent.py` | Add atomic `append_chat_exchange()`, skip persisting refused turns, and normalize history to start on `"user"`. |
| **M3** | Major | Duplicate `screenshot_base64` stored in `sessions` & `incremental_vacuum` never called | `pipeline.py`, `cache.py` | Store `screenshot_base64=None` in `sessions` and execute `PRAGMA incremental_vacuum(200);` inside `purge_expired()`. |
| **M4** | Major | `/chat` returned 503 before 404 when key missing + raw internal errors leaked in HTTP responses | `main.py`, `pipeline.py` | Validate session existence before initializing/calling agent; log full exceptions server-side and return client-safe messages. |
| **M5** | Major | No timeout on Gemini `asyncio.to_thread` calls | `agent.py` | Wrap calls in `asyncio.wait_for(..., timeout=45.0)`. |
