from contextlib import asynccontextmanager
import logging
import os
import threading
from typing import Annotated, Any, AsyncIterator
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Request, status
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


def _parse_allowed_origins() -> list[str]:
    raw = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000")
    origins = [item.strip() for item in raw.split(",") if item.strip()]
    return origins or ["http://localhost:3000"]


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    db_path = os.getenv("SQLITE_DB_PATH", "auditor_state.db")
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


def create_app() -> FastAPI:
    application = FastAPI(
        title="Agentic Website Conversion & Ad-Spend Auditor",
        version="1.0.0",
        lifespan=lifespan,
    )
    application.add_middleware(
        CORSMiddleware,
        allow_origins=_parse_allowed_origins(),
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization"],
    )

    def get_store(request: Request) -> StateStore:
        return request.app.state.store

    def get_scraper(request: Request) -> ResilientScraper:
        return request.app.state.scraper

    def _get_or_init_agent(request: Request) -> CROAuditAgent:
        with request.app.state.agent_lock:
            if request.app.state.agent is None:
                request.app.state.agent = CROAuditAgent()
            return request.app.state.agent

    StoreDep = Annotated[StateStore, Depends(get_store)]
    ScraperDep = Annotated[ResilientScraper, Depends(get_scraper)]

    @application.get("/health")
    def health(store: StoreDep, scraper: ScraperDep) -> dict[str, Any]:
        return {
            "status": "ok",
            "sqlite_ok": store.health_check(),
            "browser_ready": scraper.browser_ready,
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
        try:
            # Verify session exists before initializing/calling AI so missing sessions always return 404
            session = store.get_session(payload.session_id)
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
