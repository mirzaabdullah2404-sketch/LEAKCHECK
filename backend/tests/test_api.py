from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch
import pytest
from fastapi.testclient import TestClient
from app.agent import AgentError, CROAuditAgent
from app.main import create_app
from app.schemas import AuditReportLLMOutput, FlawItem, ScrapedPayload


def _llm_output() -> AuditReportLLMOutput:
    return AuditReportLLMOutput(
        efficiency_score=55,
        executive_summary="Weak above-the-fold CTA and unclear value prop.",
        flaws=[
            FlawItem(
                id="flaw-1",
                title="Generic CTA",
                severity="High",
                category="CTA",
                evidence="Button reads 'Submit'",
                impact_explanation="Fails to communicate value.",
                recommended_fix="Change to 'Get Free Demo'.",
            )
        ],
    )


@pytest.fixture
def api_client(tmp_path, monkeypatch):
    monkeypatch.setenv("SQLITE_DB_PATH", str(tmp_path / "api_test.db"))
    application = create_app()

    # Patch Playwright startup so tests stay fast and deterministic
    with patch("app.main.ResilientScraper.start", new=AsyncMock()), \
         patch("app.main.ResilientScraper.stop", new=AsyncMock()):
        with TestClient(application) as client:
            yield client, application


def test_health_and_presets_endpoints(api_client):
    client, _ = api_client
    h = client.get("/health")
    assert h.status_code == 200
    assert h.json()["status"] == "ok"
    assert h.json()["sqlite_ok"] is True

    p1 = client.get("/presets")
    p2 = client.get("/presets")
    assert p1.status_code == 200
    data1 = p1.json()
    data2 = p2.json()
    assert len(data1) == 3
    # Isolated per-visitor preset session IDs
    assert data1[0]["session_id"] != data2[0]["session_id"]


def test_audit_and_chat_end_to_end_flow(api_client):
    client, application = api_client

    scraped = ScrapedPayload(
        url="https://example.com",
        final_url="https://example.com",
        pruned_dom_text="Headline and CTA " * 20,
        compressed_webp_base64=None,
        load_time_ms=350,
        source_tier="jina",
        visual_available=False,
        warnings=["Visual inspection unavailable (Tier 2 text fallback)"],
    )
    application.state.scraper.scrape = AsyncMock(return_value=scraped)

    mock_genai = MagicMock()
    llm_out = _llm_output()
    fc = SimpleNamespace(name="simulate_roi_change", args={"target_conversion_rate": 3.5})
    mock_genai.models.generate_content.side_effect = [
        SimpleNamespace(text=llm_out.model_dump_json(), parsed=llm_out),
        SimpleNamespace(text=None, function_calls=[fc], candidates=[]),
        SimpleNamespace(text="At 3.5% CVR you save $5,000.00/mo.", function_calls=[]),
    ]
    application.state.agent = CROAuditAgent(client=mock_genai)

    audit_resp = client.post(
        "/audit",
        json={
            "url": "https://example.com/?utm_source=meta",
            "ad_spend": 10000,
            "visitors": 4000,
            "conversions": 70,
            "industry": "saas",
        },
    )
    assert audit_resp.status_code == 200
    body = audit_resp.json()
    session_id = body["session_id"]
    assert body["report"]["financial_metrics"]["estimated_monthly_leak"] == 5000.0
    assert body["scrape_tier"] == "jina"

    chat_resp = client.post(
        "/chat",
        json={"session_id": session_id, "user_query": "What if we hit 3.5% CVR?"},
    )
    assert chat_resp.status_code == 200
    cbody = chat_resp.json()
    assert cbody["tool_used"] is True
    assert cbody["simulation_result"]["monthly_savings_vs_current"] == 5000.0
    assert cbody["refused"] is False


def test_api_error_mappings(api_client):
    client, application = api_client

    # Logical validation error -> 422
    bad_math = client.post(
        "/audit",
        json={
            "url": "https://example.com",
            "ad_spend": 1000,
            "visitors": 50,
            "conversions": 100,
            "industry": "saas",
        },
    )
    assert bad_math.status_code == 422

    # Unknown session on /chat -> 404 EVEN BEFORE GEMINI_API_KEY is configured!
    application.state.agent = None
    missing = client.post(
        "/chat",
        json={"session_id": "nonexistent-session", "user_query": "Hi"},
    )
    assert missing.status_code == 404

    # Oversized /chat body (>64 KiB) rejected by FastAPI max_body_size with 413
    oversized = client.post(
        "/chat",
        content=("x" * 70_000).encode("utf-8"),
        headers={"Content-Type": "application/json"},
    )
    assert oversized.status_code == 413

    # AgentError -> 503 with client-safe message (no internal leakage)
    presets = client.get("/presets").json()
    failing_client = MagicMock()
    failing_client.models.generate_content.side_effect = RuntimeError("SECRET_INTERNAL_QUOTA_ERR")
    application.state.agent = CROAuditAgent(client=failing_client, retry_delay_seconds=0.0)
    err_chat = client.post(
        "/chat",
        json={"session_id": presets[0]["session_id"], "user_query": "Summarize my leak"},
    )
    assert err_chat.status_code == 503
    assert "SECRET_INTERNAL_QUOTA_ERR" not in err_chat.json()["detail"]
