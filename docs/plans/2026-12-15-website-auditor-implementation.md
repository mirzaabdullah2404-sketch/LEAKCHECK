# Agentic Website Conversion & Ad-Spend Auditor Implementation Plan

> **For Antigravity:** REQUIRED WORKFLOW: Use `.agent/workflows/execute-plan.md` to execute this plan in single-flow mode.

**Goal:** Build and deploy an end-to-end Agentic Website Conversion & Ad-Spend Auditor that scrapes any public landing page via a 3-tier waterfall, runs deterministic Python financial leakage math, generates a multimodal Gemini 2.5 Flash CRO audit report, and powers a strictly closed-book Query Consultant with deterministic "what-if" ROI simulation.

**Architecture:** Option 1 — A synchronous FastAPI backend (`backend/`) backed by a local SQLite WAL store (`cache.py`) with a 2-hour URL scrape TTL cache, 24-hour session store, and rolling 10-turn chat history. A single persistent Chromium instance managed via FastAPI `lifespan` (bounded by `asyncio.Semaphore(2)`) powers Tier 1 scraping, automatically escalating to Jina Reader (Tier 2) and HTTPX + BeautifulSoup4 (Tier 3) on bot walls or timeouts. A Next.js App Router + Tailwind CSS frontend (`frontend/`) consumes the 4 FastAPI endpoints (`/audit`, `/chat`, `/presets`, `/health`).

**Tech Stack:** Python 3.11+, FastAPI, Pydantic v2, SQLite (stdlib `sqlite3` WAL), Playwright, HTTPX, BeautifulSoup4, Pillow, `google-genai` (`gemini-2.5-flash`), pytest, Next.js (App Router, TypeScript), Tailwind CSS, Docker (Hugging Face Spaces), Vercel.

---

### Task 1: Project Scaffolding & Git Initialization

**Files:**
- Create: `.gitignore`
- Create: `backend/requirements.txt`
- Create: `backend/.env.example`
- Create: `backend/pytest.ini`
- Create: `backend/app/__init__.py`
- Create: `backend/tests/__init__.py`

**Step 1: Initialize git repository and create `.gitignore`**

Run: `git init`

Create `.gitignore`:
```gitignore
__pycache__/
*.py[cod]
.venv/
venv/
.env
*.db
*.db-wal
*.db-shm
.pytest_cache/
frontend/node_modules/
frontend/.next/
frontend/.env.local
```

**Step 2: Create `backend/requirements.txt`, `backend/.env.example`, and `backend/pytest.ini`**

Create `backend/requirements.txt`:
```text
fastapi>=0.115.0,<1.0.0
uvicorn[standard]>=0.32.0,<1.0.0
pydantic>=2.9.0,<3.0.0
httpx>=0.27.0,<1.0.0
beautifulsoup4>=4.12.3,<5.0.0
lxml>=5.3.0,<6.0.0
playwright>=1.49.0,<2.0.0
pillow>=11.0.0,<12.0.0
google-genai>=1.0.0,<2.0.0
python-dotenv>=1.0.1,<2.0.0
pytest>=8.3.0,<9.0.0
pytest-asyncio>=0.24.0,<1.0.0
```

Create `backend/.env.example`:
```env
GEMINI_API_KEY=your_gemini_api_key_here
JINA_API_KEY=
ALLOWED_ORIGINS=http://localhost:3000
SQLITE_DB_PATH=auditor_state.db
```

Create `backend/pytest.ini`:
```ini
[pytest]
pythonpath = .
asyncio_mode = auto
```

Create empty `backend/app/__init__.py` and `backend/tests/__init__.py`.

**Step 3: Create virtual environment and install backend dependencies**

Run (PowerShell):
```powershell
python -m venv backend\.venv
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
backend\.venv\Scripts\playwright.exe install chromium
```
Expected: All packages and Chromium install cleanly with exit code 0.

**Step 4: Commit scaffolding**

```powershell
git add .gitignore backend/requirements.txt backend/.env.example backend/pytest.ini backend/app/__init__.py backend/tests/__init__.py docs/plans/
git commit -m "chore: scaffold project structure and design docs"
```

---

### Task 2: Strict Pydantic v2 Data Contracts (`schemas.py`)

**Files:**
- Create: `backend/app/schemas.py`
- Test: `backend/tests/test_schemas.py`

**Step 1: Write the failing test**

Create `backend/tests/test_schemas.py`:
```python
import pytest
from pydantic import ValidationError
from app.schemas import AuditRequest, IndustryCategory, ChatRequest


def test_audit_request_valid():
    req = AuditRequest(
        url="https://example.com/landing",
        ad_spend=5000.0,
        visitors=2000,
        conversions=30,
        industry=IndustryCategory.SAAS,
    )
    assert req.ad_spend == 5000.0
    assert req.force_refresh is False


def test_audit_request_rejects_conversions_greater_than_visitors():
    with pytest.raises(ValidationError, match="conversions cannot exceed visitors"):
        AuditRequest(
            url="https://example.com",
            ad_spend=1000.0,
            visitors=100,
            conversions=150,
            industry=IndustryCategory.ECOMMERCE,
        )


def test_audit_request_rejects_non_positive_spend_or_visitors():
    with pytest.raises(ValidationError):
        AuditRequest(
            url="https://example.com",
            ad_spend=0,
            visitors=100,
            conversions=0,
            industry=IndustryCategory.OTHER,
        )
    with pytest.raises(ValidationError):
        AuditRequest(
            url="https://example.com",
            ad_spend=500,
            visitors=0,
            conversions=0,
            industry=IndustryCategory.OTHER,
        )


def test_chat_request_rejects_blank_query():
    with pytest.raises(ValidationError):
        ChatRequest(session_id="abc", user_query="   ")
```

**Step 2: Run test to verify it fails**

Run: `backend\.venv\Scripts\pytest.exe backend/tests/test_schemas.py -v`
Expected: FAIL with `ModuleNotFoundError: No module named 'app.schemas'`.

**Step 3: Write minimal implementation**

Create `backend/app/schemas.py`:
```python
from enum import Enum
from typing import Literal, Optional
from pydantic import BaseModel, Field, HttpUrl, field_validator, model_validator


class IndustryCategory(str, Enum):
    ECOMMERCE = "ecommerce"
    SAAS = "saas"
    B2B_LEADGEN = "b2b_leadgen"
    LOCAL_SERVICES = "local_services"
    FINANCE_INSURANCE = "finance_insurance"
    EDUCATION = "education"
    OTHER = "other"


class AuditRequest(BaseModel):
    url: HttpUrl
    ad_spend: float = Field(..., gt=0, description="Monthly ad spend in USD")
    visitors: int = Field(..., gt=0, description="Monthly landing page visitors")
    conversions: int = Field(..., ge=0, description="Total monthly conversions")
    industry: IndustryCategory
    force_refresh: bool = False

    @model_validator(mode="after")
    def validate_funnel_logic(self) -> "AuditRequest":
        if self.conversions > self.visitors:
            raise ValueError("conversions cannot exceed visitors")
        return self


class ScrapedPayload(BaseModel):
    url: str
    final_url: str
    pruned_dom_text: str
    compressed_webp_base64: Optional[str] = None
    load_time_ms: int = Field(..., ge=0)
    source_tier: Literal["playwright", "jina", "httpx"]
    visual_available: bool
    warnings: list[str] = Field(default_factory=list)


class FinancialMetrics(BaseModel):
    ad_spend: float
    visitors: int
    conversions: int
    cpc: float
    cpa: Optional[float] = None
    conversion_rate: float = Field(..., description="Conversion rate percentage (0-100)")
    benchmark_rate: float = Field(..., description="Industry benchmark CVR percentage")
    benchmark_cpa: float
    estimated_monthly_leak: float = Field(..., ge=0)
    bottleneck_diagnosis: str


class FlawItem(BaseModel):
    id: str
    title: str
    severity: Literal["High", "Medium", "Low"]
    category: Literal["CTA", "Copy", "Trust", "Layout", "Speed", "Form"]
    evidence: str
    impact_explanation: str
    recommended_fix: str


class AuditReportLLMOutput(BaseModel):
    efficiency_score: int = Field(..., ge=0, le=100)
    executive_summary: str
    flaws: list[FlawItem] = Field(..., min_length=1, max_length=7)


class AuditReport(BaseModel):
    url: str
    industry: IndustryCategory
    efficiency_score: int = Field(..., ge=0, le=100)
    executive_summary: str
    visual_inspection_performed: bool
    financial_metrics: FinancialMetrics
    flaws: list[FlawItem]
    scrape_tier: Literal["playwright", "jina", "httpx"]
    load_time_ms: int
    warnings: list[str] = Field(default_factory=list)


class AuditResponse(BaseModel):
    session_id: str
    report: AuditReport
    cached: bool
    scrape_tier: Literal["playwright", "jina", "httpx"]
    screenshot_base64: Optional[str] = None


class SimulationResult(BaseModel):
    projected_conversions: float
    projected_cpa: Optional[float] = None
    projected_monthly_leak: float
    monthly_savings_vs_current: float
    assumptions_summary: str


class ChatRequest(BaseModel):
    session_id: str = Field(..., min_length=1)
    user_query: str = Field(..., min_length=1, max_length=1000)

    @field_validator("user_query")
    @classmethod
    def strip_non_empty(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("user_query cannot be blank")
        return cleaned


class ChatResponse(BaseModel):
    answer: str
    tool_used: bool = False
    simulation_result: Optional[SimulationResult] = None
    refused: bool = False


class PresetSummary(BaseModel):
    preset_id: str
    name: str
    tagline: str
    industry: IndustryCategory
    session_id: str
    report: AuditReport
    screenshot_base64: Optional[str] = None
```

**Step 4: Run test to verify it passes**

Run: `backend\.venv\Scripts\pytest.exe backend/tests/test_schemas.py -v`
Expected: 4 passed.

**Step 5: Commit**

```powershell
git add backend/app/schemas.py backend/tests/test_schemas.py
git commit -m "feat: add strict Pydantic v2 data contracts"
```

---

### Task 3: Deterministic Financial Engine (`math_engine.py`)

**Files:**
- Create: `backend/app/math_engine.py`
- Test: `backend/tests/test_math_engine.py`

**Step 1: Write the failing test**

Create `backend/tests/test_math_engine.py`:
```python
import pytest
from app.schemas import IndustryCategory
from app.math_engine import compute_financial_metrics, simulate_roi_change


def test_compute_metrics_underperforming_saas():
    # SaaS benchmark = 3.5%. Actual CVR = 1.75% (half of benchmark) -> 50% spend leak
    m = compute_financial_metrics(
        ad_spend=10000.0,
        visitors=4000,
        conversions=70,
        industry=IndustryCategory.SAAS,
    )
    assert m.conversion_rate == pytest.approx(1.75)
    assert m.benchmark_rate == pytest.approx(3.5)
    assert m.cpc == pytest.approx(2.5)
    assert m.cpa == pytest.approx(142.86, abs=0.01)
    assert m.benchmark_cpa == pytest.approx(71.43, abs=0.01)
    assert m.estimated_monthly_leak == pytest.approx(5000.0, abs=0.01)


def test_compute_metrics_zero_conversions_flags_full_spend_leak():
    m = compute_financial_metrics(
        ad_spend=3000.0,
        visitors=1500,
        conversions=0,
        industry=IndustryCategory.ECOMMERCE,
    )
    assert m.cpa is None
    assert m.conversion_rate == 0.0
    assert m.estimated_monthly_leak == pytest.approx(3000.0)
    assert "Zero Conversions" in m.bottleneck_diagnosis


def test_compute_metrics_beating_benchmark_zero_leak():
    # Ecommerce benchmark = 2.5%. Actual CVR = 4.0% -> leak = 0
    m = compute_financial_metrics(
        ad_spend=5000.0,
        visitors=2000,
        conversions=80,
        industry=IndustryCategory.ECOMMERCE,
    )
    assert m.estimated_monthly_leak == 0.0
    assert "Outperforming Benchmark" in m.bottleneck_diagnosis


def test_simulate_roi_change_hitting_benchmark():
    m = compute_financial_metrics(10000.0, 4000, 70, IndustryCategory.SAAS)
    sim = simulate_roi_change(m, target_conversion_rate=3.5)
    assert sim.projected_conversions == pytest.approx(140.0)
    assert sim.projected_cpa == pytest.approx(71.43, abs=0.01)
    assert sim.projected_monthly_leak == 0.0
    assert sim.monthly_savings_vs_current == pytest.approx(5000.0, abs=0.01)


def test_simulate_roi_change_invalid_bounds():
    m = compute_financial_metrics(5000.0, 2000, 20, IndustryCategory.SAAS)
    with pytest.raises(ValueError):
        simulate_roi_change(m, target_conversion_rate=0)
    with pytest.raises(ValueError):
        simulate_roi_change(m, new_ad_spend=-100)
```

**Step 2: Run test to verify it fails**

Run: `backend\.venv\Scripts\pytest.exe backend/tests/test_math_engine.py -v`
Expected: FAIL with `ModuleNotFoundError: No module named 'app.math_engine'`.

**Step 3: Write minimal implementation**

Create `backend/app/math_engine.py`:
```python
from typing import Optional
from app.schemas import FinancialMetrics, IndustryCategory, SimulationResult

INDUSTRY_BENCHMARK_CVR: dict[IndustryCategory, float] = {
    IndustryCategory.ECOMMERCE: 2.5,
    IndustryCategory.SAAS: 3.5,
    IndustryCategory.B2B_LEADGEN: 4.0,
    IndustryCategory.LOCAL_SERVICES: 5.5,
    IndustryCategory.FINANCE_INSURANCE: 3.0,
    IndustryCategory.EDUCATION: 3.8,
    IndustryCategory.OTHER: 3.0,
}


def compute_financial_metrics(
    ad_spend: float,
    visitors: int,
    conversions: int,
    industry: IndustryCategory,
) -> FinancialMetrics:
    benchmark_rate = INDUSTRY_BENCHMARK_CVR[industry]
    conversion_rate = (conversions / visitors) * 100.0
    cpc = ad_spend / visitors
    cpa = (ad_spend / conversions) if conversions > 0 else None
    benchmark_cpa = cpc / (benchmark_rate / 100.0)

    if conversions == 0:
        estimated_monthly_leak = ad_spend
        diagnosis = "Critical Funnel Failure (Zero Conversions)"
    elif conversion_rate >= benchmark_rate:
        estimated_monthly_leak = 0.0
        diagnosis = "Outperforming Benchmark — Focus on Upside Optimization"
    else:
        leak_ratio = 1.0 - (conversion_rate / benchmark_rate)
        estimated_monthly_leak = max(0.0, ad_spend * leak_ratio)
        if leak_ratio >= 0.5:
            diagnosis = "Severe Conversion Bottleneck (>50% Ad Spend Leaked)"
        elif leak_ratio >= 0.25:
            diagnosis = "Moderate Conversion Friction (25–50% Ad Spend Leaked)"
        else:
            diagnosis = "Mild Conversion Drag (<25% Ad Spend Leaked)"

    return FinancialMetrics(
        ad_spend=round(ad_spend, 2),
        visitors=visitors,
        conversions=conversions,
        cpc=round(cpc, 2),
        cpa=round(cpa, 2) if cpa is not None else None,
        conversion_rate=round(conversion_rate, 2),
        benchmark_rate=benchmark_rate,
        benchmark_cpa=round(benchmark_cpa, 2),
        estimated_monthly_leak=round(estimated_monthly_leak, 2),
        bottleneck_diagnosis=diagnosis,
    )


def simulate_roi_change(
    current_metrics: FinancialMetrics,
    target_conversion_rate: Optional[float] = None,
    new_ad_spend: Optional[float] = None,
    new_visitors: Optional[int] = None,
) -> SimulationResult:
    cvr = (
        target_conversion_rate
        if target_conversion_rate is not None
        else current_metrics.conversion_rate
    )
    spend = new_ad_spend if new_ad_spend is not None else current_metrics.ad_spend
    visitors = new_visitors if new_visitors is not None else current_metrics.visitors

    if cvr <= 0 or cvr > 100:
        raise ValueError("target_conversion_rate must be between 0 (exclusive) and 100")
    if spend <= 0:
        raise ValueError("new_ad_spend must be greater than 0")
    if visitors <= 0:
        raise ValueError("new_visitors must be greater than 0")

    projected_conversions = visitors * (cvr / 100.0)
    projected_cpa = spend / projected_conversions if projected_conversions > 0 else None

    if cvr >= current_metrics.benchmark_rate:
        projected_leak = 0.0
    else:
        projected_leak = max(0.0, spend * (1.0 - (cvr / current_metrics.benchmark_rate)))

    monthly_savings = current_metrics.estimated_monthly_leak - projected_leak

    assumptions = (
        f"CVR={cvr:.2f}%, Ad Spend=${spend:,.2f}, Visitors={visitors:,} "
        f"(Industry Benchmark={current_metrics.benchmark_rate:.2f}%)"
    )

    return SimulationResult(
        projected_conversions=round(projected_conversions, 2),
        projected_cpa=round(projected_cpa, 2) if projected_cpa is not None else None,
        projected_monthly_leak=round(projected_leak, 2),
        monthly_savings_vs_current=round(monthly_savings, 2),
        assumptions_summary=assumptions,
    )
```

**Step 4: Run test to verify it passes**

Run: `backend\.venv\Scripts\pytest.exe backend/tests/test_math_engine.py -v`
Expected: 5 passed.

**Step 5: Commit**

```powershell
git add backend/app/math_engine.py backend/tests/test_math_engine.py
git commit -m "feat: add deterministic financial math and ROI simulator"
```

---

### Task 4: SQLite WAL State Store & Demo Presets (`cache.py` & `presets_data.json`)

**Files:**
- Create: `backend/app/cache.py`
- Create: `backend/app/presets_data.json`
- Test: `backend/tests/test_cache.py`

**Step 1: Write the failing test**

Create `backend/tests/test_cache.py`:
```python
import time
from app.cache import StateStore
from app.schemas import ScrapedPayload, AuditReport, FinancialMetrics, FlawItem, IndustryCategory


def _sample_payload() -> ScrapedPayload:
    return ScrapedPayload(
        url="https://example.com",
        final_url="https://example.com/",
        pruned_dom_text="Hero headline and CTA",
        compressed_webp_base64=None,
        load_time_ms=850,
        source_tier="playwright",
        visual_available=False,
    )


def _sample_report() -> AuditReport:
    return AuditReport(
        url="https://example.com",
        industry=IndustryCategory.SAAS,
        efficiency_score=58,
        executive_summary="High friction above the fold.",
        visual_inspection_performed=True,
        financial_metrics=FinancialMetrics(
            ad_spend=5000,
            visitors=2000,
            conversions=20,
            cpc=2.5,
            cpa=250.0,
            conversion_rate=1.0,
            benchmark_rate=3.5,
            benchmark_cpa=71.43,
            estimated_monthly_leak=3571.43,
            bottleneck_diagnosis="Severe Conversion Bottleneck (>50% Ad Spend Leaked)",
        ),
        flaws=[
            FlawItem(
                id="flaw-1",
                title="Weak CTA",
                severity="High",
                category="CTA",
                evidence="Button says 'Submit'",
                impact_explanation="Low intent clarity",
                recommended_fix="Use 'Start Free Trial'",
            )
        ],
        scrape_tier="playwright",
        load_time_ms=850,
    )


def test_scrape_cache_hit_and_expiry(tmp_path):
    store = StateStore(str(tmp_path / "test.db"))
    store.set_cached_scrape("https://example.com/", _sample_payload(), ttl_seconds=1)
    assert store.get_cached_scrape("https://example.com") is not None
    time.sleep(1.1)
    assert store.get_cached_scrape("https://example.com") is None


def test_session_and_rolling_chat_history(tmp_path):
    store = StateStore(str(tmp_path / "test.db"))
    store.save_session("sess-1", _sample_report(), screenshot_base64="abc")
    loaded = store.get_session("sess-1")
    assert loaded is not None
    report, b64 = loaded
    assert report.efficiency_score == 58
    assert b64 == "abc"

    for i in range(15):
        store.append_chat_turn("sess-1", "user" if i % 2 == 0 else "model", f"msg-{i}")

    history = store.get_chat_history("sess-1", limit=10)
    assert len(history) == 10
    assert history[0]["content"] == "msg-5"
    assert history[-1]["content"] == "msg-14"
```

**Step 2: Run test to verify it fails**

Run: `backend\.venv\Scripts\pytest.exe backend/tests/test_cache.py -v`
Expected: FAIL with `ModuleNotFoundError: No module named 'app.cache'`.

**Step 3: Write `backend/app/cache.py` and `backend/app/presets_data.json`**

Create `backend/app/cache.py`:
```python
import json
import sqlite3
import time
from pathlib import Path
from typing import Optional
from urllib.parse import urlparse
from app.schemas import AuditReport, PresetSummary, ScrapedPayload


def normalize_url(url: str) -> str:
    parsed = urlparse(url.strip())
    scheme = (parsed.scheme or "https").lower()
    netloc = parsed.netloc.lower()
    path = parsed.path.rstrip("/") or ""
    query = f"?{parsed.query}" if parsed.query else ""
    return f"{scheme}://{netloc}{path}{query}"


class StateStore:
    def __init__(self, db_path: str = "auditor_state.db") -> None:
        self.db_path = db_path
        self._init_db()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path, timeout=10.0)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL;")
        return conn

    def _init_db(self) -> None:
        with self._connect() as conn:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS scrape_cache (
                    normalized_url TEXT PRIMARY KEY,
                    payload_json TEXT NOT NULL,
                    expires_at REAL NOT NULL
                );
                CREATE TABLE IF NOT EXISTS sessions (
                    session_id TEXT PRIMARY KEY,
                    report_json TEXT NOT NULL,
                    screenshot_base64 TEXT,
                    created_at REAL NOT NULL,
                    expires_at REAL NOT NULL
                );
                CREATE TABLE IF NOT EXISTS chat_history (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    session_id TEXT NOT NULL,
                    role TEXT NOT NULL,
                    content TEXT NOT NULL,
                    created_at REAL NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_chat_session ON chat_history(session_id, id);
                """
            )

    def health_check(self) -> bool:
        try:
            with self._connect() as conn:
                conn.execute("SELECT 1;").fetchone()
            return True
        except Exception:
            return False

    def get_cached_scrape(self, url: str) -> Optional[ScrapedPayload]:
        key = normalize_url(url)
        now = time.time()
        with self._connect() as conn:
            row = conn.execute(
                "SELECT payload_json, expires_at FROM scrape_cache WHERE normalized_url = ?",
                (key,),
            ).fetchone()
            if not row:
                return None
            if row["expires_at"] <= now:
                conn.execute("DELETE FROM scrape_cache WHERE normalized_url = ?", (key,))
                return None
            return ScrapedPayload.model_validate_json(row["payload_json"])

    def set_cached_scrape(
        self, url: str, payload: ScrapedPayload, ttl_seconds: int = 7200
    ) -> None:
        key = normalize_url(url)
        expires_at = time.time() + ttl_seconds
        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO scrape_cache (normalized_url, payload_json, expires_at)
                VALUES (?, ?, ?)
                ON CONFLICT(normalized_url) DO UPDATE SET
                    payload_json = excluded.payload_json,
                    expires_at = excluded.expires_at
                """,
                (key, payload.model_dump_json(), expires_at),
            )

    def save_session(
        self,
        session_id: str,
        report: AuditReport,
        screenshot_base64: Optional[str] = None,
        ttl_seconds: int = 86400,
    ) -> None:
        now = time.time()
        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO sessions (session_id, report_json, screenshot_base64, created_at, expires_at)
                VALUES (?, ?, ?, ?, ?)
                ON CONFLICT(session_id) DO UPDATE SET
                    report_json = excluded.report_json,
                    screenshot_base64 = excluded.screenshot_base64,
                    expires_at = excluded.expires_at
                """,
                (session_id, report.model_dump_json(), screenshot_base64, now, now + ttl_seconds),
            )

    def get_session(self, session_id: str) -> Optional[tuple[AuditReport, Optional[str]]]:
        now = time.time()
        with self._connect() as conn:
            row = conn.execute(
                "SELECT report_json, screenshot_base64, expires_at FROM sessions WHERE session_id = ?",
                (session_id,),
            ).fetchone()
            if not row:
                return None
            if row["expires_at"] <= now:
                conn.execute("DELETE FROM sessions WHERE session_id = ?", (session_id,))
                return None
            return AuditReport.model_validate_json(row["report_json"]), row["screenshot_base64"]

    def append_chat_turn(self, session_id: str, role: str, content: str) -> None:
        with self._connect() as conn:
            conn.execute(
                "INSERT INTO chat_history (session_id, role, content, created_at) VALUES (?, ?, ?, ?)",
                (session_id, role, content, time.time()),
            )

    def get_chat_history(self, session_id: str, limit: int = 10) -> list[dict[str, str]]:
        with self._connect() as conn:
            rows = conn.execute(
                """
                SELECT role, content FROM (
                    SELECT id, role, content FROM chat_history
                    WHERE session_id = ?
                    ORDER BY id DESC
                    LIMIT ?
                ) ORDER BY id ASC
                """,
                (session_id, limit),
            ).fetchall()
            return [{"role": r["role"], "content": r["content"]} for r in rows]

    def load_presets(self, presets_path: Optional[Path] = None) -> list[PresetSummary]:
        path = presets_path or (Path(__file__).parent / "presets_data.json")
        raw = json.loads(path.read_text(encoding="utf-8"))
        presets = [PresetSummary.model_validate(item) for item in raw]
        # Seed preset sessions with a 30-day TTL so /chat works immediately
        for p in presets:
            self.save_session(
                p.session_id,
                p.report,
                screenshot_base64=p.screenshot_base64,
                ttl_seconds=30 * 86400,
            )
        return presets
```

Create `backend/app/presets_data.json` with 3 realistic, complete pre-cached portfolio demo presets (`preset-saas`, `preset-ecommerce`, `preset-leadgen`) matching `PresetSummary` schema (exact computed financial metrics from `math_engine.py`, 4–5 evidence-backed flaws each).

**Step 4: Run test to verify it passes**

Run: `backend\.venv\Scripts\pytest.exe backend/tests/test_cache.py -v`
Expected: 2 passed.

**Step 5: Commit**

```powershell
git add backend/app/cache.py backend/app/presets_data.json backend/tests/test_cache.py
git commit -m "feat: add SQLite WAL state store and demo presets"
```

---

### Task 5: Scraper Utilities — SSRF Guard, DOM Pruner, Block Detection & WebP Compression (`scraper_utils.py`)

**Files:**
- Create: `backend/app/scraper_utils.py`
- Test: `backend/tests/test_scraper_utils.py`

**Step 1: Write the failing test**

Create `backend/tests/test_scraper_utils.py`:
```python
import io
import pytest
from PIL import Image
from app.scraper_utils import (
    assert_public_url,
    detect_bot_block,
    prune_html_to_text,
    compress_image_to_webp_base64,
    SSRFError,
)


def test_ssrf_blocks_localhost_and_private_ips():
    for bad in [
        "http://127.0.0.1:8000/admin",
        "http://169.254.169.254/latest/meta-data/",
        "http://10.0.0.5/internal",
        "http://192.168.1.1/",
        "ftp://example.com/file",
    ]:
        with pytest.raises(SSRFError):
            assert_public_url(bad)


def test_detect_bot_block_cloudflare_and_short_text():
    assert detect_bot_block(403, "Just a moment...", "Checking your browser") is True
    assert detect_bot_block(200, "Home", "Too short") is True
    assert detect_bot_block(200, "Acme SaaS", "A" * 250) is False


def test_prune_html_strips_scripts_and_preserves_headings_and_ctas():
    html = """
    <html><head><title>Acme CRM</title><script>var secret=1;</script></head>
    <body>
      <h1>Close Deals 2x Faster</h1>
      <button>Start Free Trial</button>
      <p style="display:none">Hidden spam</p>
      <p>Trusted by 1,200 revenue teams worldwide.</p>
    </body></html>
    """
    pruned = prune_html_to_text(html, max_chars=5000)
    assert "Acme CRM" in pruned
    assert "Close Deals 2x Faster" in pruned
    assert "Start Free Trial" in pruned
    assert "var secret" not in pruned
    assert "Hidden spam" not in pruned


def test_compress_image_to_webp_base64():
    img = Image.new("RGB", (2000, 3000), color="blue")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    b64 = compress_image_to_webp_base64(buf.getvalue(), max_width=1280, max_height=2400)
    assert isinstance(b64, str) and len(b64) > 50
```

**Step 2: Run test to verify it fails**

Run: `backend\.venv\Scripts\pytest.exe backend/tests/test_scraper_utils.py -v`
Expected: FAIL with `ModuleNotFoundError: No module named 'app.scraper_utils'`.

**Step 3: Write minimal implementation**

Create `backend/app/scraper_utils.py`:
```python
import base64
import io
import ipaddress
import socket
from urllib.parse import urlparse
from bs4 import BeautifulSoup
from PIL import Image


class SSRFError(ValueError):
    pass


BLOCK_SIGNATURES = (
    "just a moment...",
    "attention required",
    "checking your browser",
    "cf-browser-verification",
    "access denied",
    "enable javascript and cookies to continue",
    "perimeterx",
    "verify you are human",
)


def assert_public_url(url: str) -> None:
    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https"):
        raise SSRFError("Only http and https URLs are permitted.")
    hostname = parsed.hostname
    if not hostname:
        raise SSRFError("URL must contain a valid hostname.")
    if hostname.lower() in ("localhost", "localhost.localdomain"):
        raise SSRFError("Localhost URLs are not permitted.")

    try:
        infos = socket.getaddrinfo(hostname, None)
    except socket.gaierror as exc:
        raise SSRFError(f"Could not resolve hostname '{hostname}'.") from exc

    for info in infos:
        ip_str = info[4][0]
        ip_obj = ipaddress.ip_address(ip_str)
        if (
            ip_obj.is_private
            or ip_obj.is_loopback
            or ip_obj.is_link_local
            or ip_obj.is_multicast
            or ip_obj.is_reserved
            or ip_obj.is_unspecified
        ):
            raise SSRFError(f"Blocked non-public IP address resolved for '{hostname}'.")


def detect_bot_block(status_code: int, title: str, text: str) -> bool:
    if status_code in (401, 403, 429, 503):
        return True
    combined = f"{title} {text[:1000]}".lower()
    if any(sig in combined for sig in BLOCK_SIGNATURES):
        return True
    if len(text.strip()) < 150:
        return True
    return False


def prune_html_to_text(html: str, max_chars: int = 5500) -> str:
    soup = BeautifulSoup(html, "lxml")

    for tag in soup(["script", "style", "svg", "noscript", "iframe", "canvas"]):
        tag.decompose()

    for hidden in soup.select('[style*="display:none"], [style*="display: none"], [hidden]'):
        hidden.decompose()

    sections: list[str] = []
    if soup.title and soup.title.string:
        sections.append(f"PAGE TITLE: {soup.title.string.strip()}")

    meta_desc = soup.find("meta", attrs={"name": "description"})
    if meta_desc and meta_desc.get("content"):
        sections.append(f"META DESCRIPTION: {meta_desc['content'].strip()}")

    headings = [
        f"{h.name.upper()}: {h.get_text(' ', strip=True)}"
        for h in soup.find_all(["h1", "h2", "h3"])
        if h.get_text(strip=True)
    ]
    if headings:
        sections.append("HEADINGS:\n" + "\n".join(headings[:20]))

    ctas = []
    for el in soup.find_all(["button", "a"]):
        txt = el.get_text(" ", strip=True)
        if 2 <= len(txt) <= 60:
            ctas.append(txt)
    if ctas:
        unique_ctas = list(dict.fromkeys(ctas))[:20]
        sections.append("BUTTONS & LINKS:\n" + " | ".join(unique_ctas))

    body_text = soup.body.get_text(" ", strip=True) if soup.body else soup.get_text(" ", strip=True)
    body_text = " ".join(body_text.split())
    sections.append("VISIBLE COPY:\n" + body_text)

    combined = "\n\n".join(sections)
    if len(combined) > max_chars:
        combined = combined[:max_chars] + "\n[TRUNCATED]"
    return combined


def compress_image_to_webp_base64(
    raw_bytes: bytes, max_width: int = 1280, max_height: int = 2400, quality: int = 80
) -> str:
    with Image.open(io.BytesIO(raw_bytes)) as img:
        img = img.convert("RGB")
        if img.width > max_width:
            ratio = max_width / img.width
            img = img.resize((max_width, int(img.height * ratio)), Image.Resampling.LANCZOS)
        if img.height > max_height:
            img = img.crop((0, 0, img.width, max_height))
        out = io.BytesIO()
        img.save(out, format="WEBP", quality=quality, method=4)
        return base64.b64encode(out.getvalue()).decode("ascii")
```

**Step 4: Run test to verify it passes**

Run: `backend\.venv\Scripts\pytest.exe backend/tests/test_scraper_utils.py -v`
Expected: 4 passed.

**Step 5: Commit**

```powershell
git add backend/app/scraper_utils.py backend/tests/test_scraper_utils.py
git commit -m "feat: add SSRF guard, DOM pruner, bot detection, and WebP compression"
```

---

### Task 6: Resilient 3-Tier Scraper (`scraper.py`)

**Files:**
- Create: `backend/app/scraper.py`
- Test: `backend/tests/test_scraper.py`

**Step 1: Write the failing test**

Create `backend/tests/test_scraper.py`:
```python
import pytest
from unittest.mock import AsyncMock, patch
from app.scraper import ResilientScraper, ScrapeError
from app.schemas import ScrapedPayload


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
async def test_waterfall_raises_structured_error_when_all_tiers_fail():
    scraper = ResilientScraper()
    with patch("app.scraper.assert_public_url"), \
         patch.object(scraper, "_preflight_check", new=AsyncMock()), \
         patch.object(scraper, "_tier1_playwright", new=AsyncMock(side_effect=ScrapeError("T1 fail"))), \
         patch.object(scraper, "_tier2_jina", new=AsyncMock(side_effect=ScrapeError("T2 fail"))), \
         patch.object(scraper, "_tier3_httpx", new=AsyncMock(side_effect=ScrapeError("T3 fail"))):
        with pytest.raises(ScrapeError, match="All 3 scraping tiers failed"):
            await scraper.scrape("https://example.com")
```

**Step 2: Run test to verify it fails**

Run: `backend\.venv\Scripts\pytest.exe backend/tests/test_scraper.py -v`
Expected: FAIL with `ModuleNotFoundError: No module named 'app.scraper'`.

**Step 3: Write `backend/app/scraper.py`**

Implement `ResilientScraper` with:
- `start()` / `stop()` lifecycle methods managing a single persistent Chromium instance + `asyncio.Semaphore(2)`.
- `_preflight_check(url)`: fast `httpx` `HEAD` (falling back to `GET` on 405), 5-redirect cap, `<5s` timeout.
- `_tier1_playwright(url)`: isolated `BrowserContext` (`1280×800`), stealth init script (`navigator.webdriver = undefined`), route interception blocking `media` and common analytics/ad trackers, popup dismissal (`Escape` + common accept/close selectors), screenshot capture + `compress_image_to_webp_base64`, `prune_html_to_text`, and `detect_bot_block`.
- `_tier2_jina(url)`: `GET https://r.jina.ai/{url}` with optional `JINA_API_KEY`, truncating to 5,500 chars and setting `visual_available=False`.
- `_tier3_httpx(url)`: direct `httpx` `GET` + `prune_html_to_text` with `visual_available=False`.
- `scrape(url)`: orchestrates SSRF check → preflight → Tier 1 → Tier 2 → Tier 3.

**Step 4: Run test to verify it passes**

Run: `backend\.venv\Scripts\pytest.exe backend/tests/test_scraper.py -v`
Expected: 2 passed.

**Step 5: Commit**

```powershell
git add backend/app/scraper.py backend/tests/test_scraper.py
git commit -m "feat: add 3-tier resilient waterfall scraper with Playwright pool"
```

---

### Task 7: Multimodal CRO Audit Agent & Closed-Book Query Consultant (`agent.py`)

**Files:**
- Create: `backend/app/agent.py`
- Test: `backend/tests/test_agent.py`

**Step 1: Write the failing test**

Create `backend/tests/test_agent.py`:
- Test `generate_audit_report(...)` with mocked `google-genai` client: verifies structured `AuditReport` merges immutable `FinancialMetrics` and sets `visual_inspection_performed` correctly for both visual and text-only scrapes.
- Test `answer_consultant_query(...)` with mocked `google-genai` client:
  1. Verifies tool call to `simulate_roi_change` returns `tool_used=True` and deterministic `SimulationResult`.
  2. Verifies out-of-scope query returns `refused=True`.

**Step 2: Run test to verify it fails**

Run: `backend\.venv\Scripts\pytest.exe backend/tests/test_agent.py -v`
Expected: FAIL with `ModuleNotFoundError: No module named 'app.agent'`.

**Step 3: Write `backend/app/agent.py`**

Implement using `google-genai` (`genai.Client(api_key=os.environ["GEMINI_API_KEY"])`) and model `"gemini-2.5-flash"`:
- `generate_audit_report(scraped: ScrapedPayload, metrics: FinancialMetrics, industry: IndustryCategory) -> AuditReport`:
  - Builds prompt wrapping `scraped.pruned_dom_text` in `<UNTRUSTED_PAGE_CONTENT>...</UNTRUSTED_PAGE_CONTENT>` with explicit prompt-injection defense.
  - Attaches WebP screenshot bytes via `types.Part.from_bytes(data=..., mime_type="image/webp")` when `scraped.visual_available` is True.
  - Uses `response_mime_type="application/json"` + `response_schema=AuditReportLLMOutput`.
  - Retries once on transient 429/503 errors.
  - Returns full `AuditReport` with Python-computed `metrics`.
- `answer_consultant_query(report: AuditReport, history: list[dict[str, str]], user_query: str) -> ChatResponse`:
  - System instruction strictly binds model to `report.model_dump_json()` and instructs it to refuse any out-of-scope request starting with `[OUT_OF_SCOPE]` (parsed cleanly to `refused=True` with prefix stripped).
  - Declares `simulate_roi_change(target_conversion_rate, new_ad_spend, new_visitors)` tool; executes `math_engine.simulate_roi_change` deterministically when invoked, feeds the exact JSON result back to Gemini for final prose synthesis, and attaches `SimulationResult` to `ChatResponse`.

**Step 4: Run test to verify it passes**

Run: `backend\.venv\Scripts\pytest.exe backend/tests/test_agent.py -v`
Expected: All agent tests pass.

**Step 5: Commit**

```powershell
git add backend/app/agent.py backend/tests/test_agent.py
git commit -m "feat: add Gemini 2.5 Flash audit agent and closed-book consultant"
```

---

### Task 8: FastAPI Gateway (`main.py`) & API Integration Tests

**Files:**
- Create: `backend/app/main.py`
- Test: `backend/tests/test_api.py`

**Step 1: Write the failing test**

Create `backend/tests/test_api.py` using `fastapi.testclient.TestClient`:
- `GET /health` returns `200` with `sqlite_ok: True`.
- `GET /presets` returns 3 presets and their `session_id`s exist in `StateStore`.
- `POST /audit` returns `422` for `conversions > visitors` and `200` with `session_id` + `AuditReport` when scraper & Gemini are mocked.
- `POST /chat` returns `404` for unknown `session_id` and `200` for valid session.

**Step 2: Run test to verify it fails**

Run: `backend\.venv\Scripts\pytest.exe backend/tests/test_api.py -v`
Expected: FAIL with `ModuleNotFoundError: No module named 'app.main'`.

**Step 3: Write `backend/app/main.py`**

Wire FastAPI `lifespan` (starts/stops `ResilientScraper`, initializes `StateStore`, seeds presets), CORS middleware from `ALLOWED_ORIGINS`, and the 4 routes (`/health`, `/presets`, `/audit`, `/chat`) with clean error mapping (`SSRFError`/`ScrapeError` → `422`, Gemini transient failure → `503`, unknown session → `404`).

**Step 4: Run full backend test suite**

Run: `backend\.venv\Scripts\pytest.exe backend/tests -v`
Expected: All unit and API tests pass.

**Step 5: Commit**

```powershell
git add backend/app/main.py backend/tests/test_api.py
git commit -m "feat: wire FastAPI gateway routes and integration tests"
```

---

### Task 9: Next.js Frontend Scaffolding & Typed API Client

**Files:**
- Create: `frontend/` (Next.js App Router + TypeScript + Tailwind CSS)
- Create: `frontend/src/lib/api.ts`
- Create: `frontend/src/types/audit.ts`
- Create: `frontend/.env.local.example`

**Step 1: Scaffold Next.js app**

Run:
```powershell
npx create-next-app@latest frontend --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --yes
```

**Step 2: Create TypeScript contracts (`frontend/src/types/audit.ts`) and API client (`frontend/src/lib/api.ts`)**

Mirror exact Pydantic schemas (`AuditRequest`, `AuditResponse`, `ChatRequest`, `ChatResponse`, `PresetSummary`) and implement `runAudit`, `sendChat`, and `fetchPresets` against `process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"` with clean error extraction.

**Step 3: Verify TypeScript compiles**

Run: `cd frontend; npm run build`
Expected: Clean Next.js production build with zero TS/ESLint errors.

**Step 4: Commit**

```powershell
git add frontend/
git commit -m "feat: scaffold Next.js frontend and typed API client"
```

---

### Task 10: Split-Screen Dashboard & Consultant Chat UI

**Files:**
- Create: `frontend/src/components/DemoPresets.tsx`
- Create: `frontend/src/components/MetricsCard.tsx`
- Create: `frontend/src/components/FlawList.tsx`
- Create: `frontend/src/components/ConsultantChat.tsx`
- Modify: `frontend/src/app/page.tsx`

**Step 1: Build the 4 modular UI components**
- `DemoPresets.tsx`: 3 one-click preset cards that immediately load the report and activate `/chat`.
- `MetricsCard.tsx`: Efficiency score badge, Monthly Ad-Spend Leak callout, Current vs. Benchmark CVR & CPA comparison, Bottleneck Diagnosis badge, and collapsible WebP screenshot preview + scrape tier / visual-unavailable warning banner.
- `FlawList.tsx`: Severity filter pills (`All`, `High`, `Medium`, `Low`) + ranked flaw cards showing exact quoted evidence, impact explanation, and recommended fix.
- `ConsultantChat.tsx`: Sticky right-pane chat panel with 3 clickable starter chips, structured `SimulationResult` math cards when `tool_used === true`, and styled out-of-scope refusal notices when `refused === true`.

**Step 2: Wire `frontend/src/app/page.tsx`**
- 2-state workspace: Input & Presets view (with animated multi-stage loading stepper during live `/audit`) → Split-Screen Audit & Consultant view with "New Audit" reset button.

**Step 3: Verify build & local end-to-end flow**

Run:
```powershell
cd frontend; npm run build
```
Expected: Build succeeds cleanly.

**Step 4: Commit**

```powershell
git add frontend/src/
git commit -m "feat: build split-screen audit dashboard and closed-book consultant UI"
```

---

### Task 11: Live Stress Testing, Dockerization & Portfolio README

**Files:**
- Create: `backend/Dockerfile`
- Create: `README.md`

**Step 1: Create `backend/Dockerfile` for Hugging Face Spaces**

Create `backend/Dockerfile`:
```dockerfile
FROM mcr.microsoft.com/playwright/python:v1.49.0-jammy

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app/ ./app/

EXPOSE 7860
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "7860"]
```

**Step 2: Run live stress test across 10–15 diverse public URLs & adversarial inputs**
- Verify Tier 1 (normal SaaS/e-commerce), Tier 2/3 escalation (Cloudflare/protected sites), SSRF rejection (`http://127.0.0.1`), zero conversions, beating benchmark, and out-of-scope chat prompts.

**Step 3: Write `README.md`**
- Document architecture diagram, local run commands, Hugging Face Spaces & Vercel deployment steps, and environment variables.

**Step 4: Commit**

```powershell
git add backend/Dockerfile README.md
git commit -m "chore: add Playwright Dockerfile and portfolio README"
```
