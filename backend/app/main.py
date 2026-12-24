from collections import defaultdict, deque
from contextlib import asynccontextmanager
import logging
import os
import threading
import time
from typing import Annotated, Any, AsyncIterator
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware
from app.agent import AgentError, CROAuditAgent
from app.cache import StateStore
from app.pipeline import SessionNotFoundError, run_consultant_turn, run_full_audit
from app.schemas import AuditRequest, AuditResponse, ChatRequest, ChatResponse, PresetSummary
from app.scraper import InvalidManualScreenshotError, ResilientScraper, ScrapeError
from app.scraper_utils import NonBusinessPageError, SSRFError, ScreenshotMismatchError

load_dotenv()
logger = logging.getLogger("leakcheck.api")

AUDIT_MAX_BODY_BYTES = 8 * 1024 * 1024  # 8 MiB (supports ~5 MB base64 manual screenshot)
CHAT_MAX_BODY_BYTES = 64 * 1024         # 64 KiB
DEFAULT_AUDIT_RATE_LIMIT = 10           # requests per minute per client IP
DEFAULT_CHAT_RATE_LIMIT = 30            # requests per minute per client IP


class _SlidingWindowLimiter:
    def __init__(self, max_requests: int, window_seconds: float = 60.0) -> None:
        self.max_requests = max(1, max_requests)
        self.window_seconds = window_seconds
        self._lock = threading.Lock()
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    def check(self, key: str) -> tuple[bool, int]:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        with self._lock:
            bucket = self._hits[key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= self.max_requests:
                retry_after = max(1, int(self.window_seconds - (now - bucket[0])) + 1)
                return False, retry_after
            bucket.append(now)
            # Evict stale keys periodically to bound memory in warm serverless containers
            if len(self._hits) > 500:
                stale_keys = [k for k, q in self._hits.items() if not q or q[-1] <= cutoff]
                for k in stale_keys:
                    self._hits.pop(k, None)
            return True, 0


def _client_ip(request: Request) -> str:
    vercel_ip = request.headers.get("x-vercel-forwarded-for", "").strip()
    if vercel_ip:
        return vercel_ip.split(",", 1)[0].strip()
    real_ip = request.headers.get("x-real-ip", "").strip()
    if real_ip:
        return real_ip
    forwarded = request.headers.get("x-forwarded-for", "").strip()
    if forwarded:
        # Rightmost hop added by trusted reverse proxy resists leftmost spoofed XFF headers
        last_ip = forwarded.split(",")[-1].strip()
        if last_ip:
            return last_ip
    return request.client.host if request.client else "unknown"


def _parse_allowed_origins() -> list[str]:
    raw = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000")
    origins = [item.strip() for item in raw.split(",") if item.strip()]
    return origins or ["http://localhost:3000"]


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    default_db = "/tmp/auditor_state.db" if os.getenv("VERCEL") else "auditor_state.db"
    db_path = os.getenv("SQLITE_DB_PATH", "").strip() or default_db
    store = StateStore(db_path=db_path)
    store.load_presets()

    scraper = ResilientScraper(max_concurrency=2)
    try:
        await scraper.start()
    except Exception:
        logger.warning("Playwright Chromium failed to start; Tier 2/3 fallbacks remain active.")

    app.state.store = store
    app.state.scraper = scraper
    app.state.agent = None
    app.state.agent_lock = threading.Lock()
    try:
        yield
    finally:
        await scraper.stop()


def _env_int(name: str, default: int) -> int:
    raw = os.getenv(name, "").strip()
    if not raw:
        return default
    try:
        return max(1, int(raw))
    except ValueError:
        return default


def create_app() -> FastAPI:
    is_prod = bool(os.getenv("VERCEL"))
    application = FastAPI(
        title="Agentic Website Conversion & Ad-Spend Auditor",
        version="1.0.0",
        lifespan=lifespan,
        docs_url=None if is_prod else "/docs",
        redoc_url=None if is_prod else "/redoc",
        openapi_url=None if is_prod else "/openapi.json",
    )
    application.add_middleware(
        CORSMiddleware,
        allow_origins=_parse_allowed_origins(),
        allow_origin_regex=os.getenv(
            "ALLOWED_ORIGIN_REGEX", r"^https://leakcheck(?:-[a-zA-Z0-9-]+)?\.vercel\.app$"
        ),
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization"],
    )

    audit_limiter = _SlidingWindowLimiter(
        max_requests=_env_int("AUDIT_RATE_LIMIT_PER_MIN", DEFAULT_AUDIT_RATE_LIMIT),
    )
    chat_limiter = _SlidingWindowLimiter(
        max_requests=_env_int("CHAT_RATE_LIMIT_PER_MIN", DEFAULT_CHAT_RATE_LIMIT),
    )

    @application.middleware("http")
    async def add_security_headers(request: Request, call_next: Any) -> Response:
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        response.headers.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
        response.headers.setdefault(
            "Strict-Transport-Security", "max-age=63072000; includeSubDomains"
        )
        if request.method == "POST":
            response.headers.setdefault("Cache-Control", "no-store")
        return response

    init_lock = threading.Lock()

    def get_store(request: Request) -> StateStore:
        store = getattr(request.app.state, "store", None)
        if store is None:
            with init_lock:
                store = getattr(request.app.state, "store", None)
                if store is None:
                    default_db = "/tmp/auditor_state.db" if os.getenv("VERCEL") else "auditor_state.db"
                    db_path = os.getenv("SQLITE_DB_PATH", "").strip() or default_db
                    store = StateStore(db_path=db_path)
                    store.load_presets()
                    request.app.state.store = store
        return store

    def get_scraper(request: Request) -> ResilientScraper:
        scraper = getattr(request.app.state, "scraper", None)
        if scraper is None:
            with init_lock:
                scraper = getattr(request.app.state, "scraper", None)
                if scraper is None:
                    scraper = ResilientScraper(max_concurrency=2)
                    request.app.state.scraper = scraper
        return scraper

    def _get_or_init_agent(request: Request) -> CROAuditAgent:
        lock = getattr(request.app.state, "agent_lock", None) or init_lock
        with lock:
            agent = getattr(request.app.state, "agent", None)
            if agent is None:
                agent = CROAuditAgent()
                request.app.state.agent = agent
            return agent

    StoreDep = Annotated[StateStore, Depends(get_store)]
    ScraperDep = Annotated[ResilientScraper, Depends(get_scraper)]

    @application.get("/")
    def root() -> dict[str, str]:
        return {"service": "LeakCheck API", "status": "ok", "health": "/health"}

    @application.get("/health")
    def health(store: StoreDep, scraper: ScraperDep) -> dict[str, Any]:
        return {
            "status": "ok",
            "sqlite_ok": store.health_check(),
            "browser_ready": scraper.browser_ready,
            "gemini_configured": bool(os.getenv("GEMINI_API_KEY", "").strip()),
        }

    @application.get("/presets")
    def presets(store: StoreDep) -> list[PresetSummary]:
        return store.get_presets()

    @application.post("/audit", max_body_size=AUDIT_MAX_BODY_BYTES)
    async def audit(
        payload: AuditRequest,
        request: Request,
        store: StoreDep,
        scraper: ScraperDep,
    ) -> AuditResponse:
        allowed, retry_after = audit_limiter.check(_client_ip(request))
        if not allowed:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Rate limit exceeded for audits. Please wait before trying again.",
                headers={"Retry-After": str(retry_after)},
            )
        try:
            agent = _get_or_init_agent(request)
            return await run_full_audit(
                store=store,
                scraper=scraper,
                agent=agent,
                request=payload,
            )
        except (SSRFError, InvalidManualScreenshotError, NonBusinessPageError, ScreenshotMismatchError) as exc:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=str(exc),
            ) from exc
        except ScrapeError as exc:
            logger.warning("Scrape failed for %s: %s", payload.url, exc)
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="Unable to inspect target URL across all scraping tiers.",
            ) from exc
        except AgentError as exc:
            logger.exception("Audit agent error: %s", exc)
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="AI audit service is temporarily unavailable.",
            ) from exc

    @application.post("/chat", max_body_size=CHAT_MAX_BODY_BYTES)
    async def chat(
        payload: ChatRequest,
        request: Request,
        store: StoreDep,
    ) -> ChatResponse:
        allowed, retry_after = chat_limiter.check(_client_ip(request))
        if not allowed:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Rate limit exceeded for consultant chat. Please wait before trying again.",
                headers={"Retry-After": str(retry_after)},
            )
        try:
            # Verify session exists before initializing/calling AI so missing sessions always return 404
            import asyncio as _asyncio
            session = await _asyncio.to_thread(store.get_session, payload.session_id)
            if session is None:
                raise SessionNotFoundError(
                    f"Session '{payload.session_id}' was not found or has expired."
                )
            agent = _get_or_init_agent(request)
            return await run_consultant_turn(
                store=store,
                agent=agent,
                request=payload,
            )
        except SessionNotFoundError as exc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=str(exc),
            ) from exc
        except AgentError as exc:
            logger.exception("Consultant agent error: %s", exc)
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="AI consultant service is temporarily unavailable.",
            ) from exc

    return application


app = create_app()
