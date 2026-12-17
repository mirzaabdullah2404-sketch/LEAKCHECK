# LeakCheck — Agentic Website Conversion & Ad-Spend Auditor

LeakCheck is an autonomous conversion and ad-spend diagnostic tool built with **FastAPI**, **Playwright**, **Google GenAI (Gemini 3.5 Flash Lite + Decision 2)**, **SQLite WAL**, and **Next.js + Tailwind CSS**.

It pairs deterministic Python funnel math with live multimodal landing-page inspection to pinpoint exact conversion flaws, quantify monthly wasted ad spend, and provide a strictly closed-book ROI Query Consultant.

---

## Architecture

```text
[Next.js Frontend (Vercel)]
        |  1. POST /audit { url, ad_spend, visitors, conversions, industry }
        v
[FastAPI Gateway (HF Spaces Docker)] -- Per-IP Rate Limit + Security Headers + SSRF & Business-URL Gate
        |
        +--> [SQLite WAL TTL Cache] -- Hit? Skip scraping
        |
        v  Miss
[3-Tier Resilient Scraper]
   |-- Tier 1: Persistent Playwright Stealth (1024px WebP + popup dismissal)
   |-- Tier 2: Jina Reader API (text fallback on Cloudflare/403)
   +-- Tier 3: HTTPX + BeautifulSoup4 (static fallback)
        |
        v
[Deterministic Financial Engine] -- Pure Python CPA, CVR, Benchmark Gap & Monthly Leak
        |
        v
[Gemini Decision 2 Gate (~0.6s, 0 output tokens)] -> [Multimodal CRO Audit Agent (Gemini 3.5 Flash Lite)]
        |
        v
[Session State Store (SQLite WAL)]
        |  2. POST /chat { session_id, user_query }
        v
[Closed-Book Query Consultant]
   |-- Decision 2 Scope Gate (rejects off-topic / prompt-injection queries)
   +-- Deterministic Tool: simulate_roi_change()
```

---

## Key Features

- **Friction-Free Input & 1-Click Sample Audits:** Single landing page URL + 4 funnel metrics (`ad_spend`, `visitors`, `conversions`, `industry`), optional manual screenshot override, and 3 pre-cached portfolio presets.
- **Self-Sufficient 3-Tier Scraper:** Persistent Chromium pool (`Semaphore(2)`) with SSRF protection (IPv4/IPv6/CGNAT/credentials), automatic Jina Reader and HTTPX fallbacks, DOM pruning, and Pillow WebP compression.
- **Deterministic Financial Engine:** Pure Python math for CPA, CVR, benchmark gap, estimated monthly ad leak, and 3-parameter `simulate_roi_change()` what-if projections.
- **Hybrid Decision 2 + Multimodal Agent:** Uses `gemini-decision-2` (0 output tokens) for fast non-business-page and closed-book scope gating, paired with `gemini-3.5-flash-lite` (with instant failover to `gemini-3.1-flash-lite`) for structured CRO audit JSON and grounded chat.
- **Interactive UI:** Frameless glowing input experience over a custom HiDPI interactive dotted-wave canvas, Light & Dark theme toggle, High-to-Low scannable issue bullets with in-place details, and collapsible Ask About This Report consultant.

---

## Local Development

### 1. Backend (FastAPI + Playwright)

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
playwright install chromium
cp .env.example .env
# Add your GEMINI_API_KEY in backend/.env
```

Run the backend (**important on Windows:** omit `--reload` so Playwright Chromium can spawn subprocesses):

```bash
uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Run the backend test suite (58 tests):

```bash
pytest --cov=app tests/
```

### 2. Frontend (Next.js + Tailwind CSS)

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:3000** (API docs at **http://127.0.0.1:8000/docs**).

---

## Free-Tier Production Deployment

### Backend — Hugging Face Spaces (Docker SDK, 2 vCPU / 16 GB RAM Free)

1. Create a new **Space** on Hugging Face with **SDK: Docker (Blank)**.
2. Push the `backend/` directory contents (including `backend/Dockerfile`) to the Space repository.
3. Under **Settings → Variables and secrets**, add:
   - `GEMINI_API_KEY` (Secret)
   - `ALLOWED_ORIGINS` = `https://<your-vercel-app>.vercel.app`
   - Optional: `GEMINI_MODEL` = `gemini-3.5-flash-lite`, `GEMINI_FALLBACK_MODEL` = `gemini-3.1-flash-lite`
4. Verify live health at `https://<your-space>.hf.space/health`.

### Frontend — Vercel (Hobby Tier, Free)

1. Import this GitHub repository in Vercel and set **Root Directory** to `frontend`.
2. Add environment variable:
   - `NEXT_PUBLIC_API_URL` = `https://<your-space>.hf.space`
3. Deploy — Vercel automatically builds and serves the Next.js App Router frontend over HTTPS.

---

## Security Controls

- Strict SSRF protection across initial URLs, redirects, and Playwright subrequests (`not ip.is_global`, IPv6 mapped/6to4/Teredo, credential rejection).
- 2-layer business landing-page gate (fast domain blocklist + Decision 2 / multimodal classifier) and manual screenshot-to-URL consistency verification.
- Per-IP sliding-window rate limiting (`429 Retry-After`), minted SQLite-backed preset sessions, bounded chat history, request body size caps, and security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`).
