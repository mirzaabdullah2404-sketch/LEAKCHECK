import asyncio
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch
import pytest
from fastapi.testclient import TestClient
from app.agent import AgentError, CROAuditAgent, _normalize_history_turns
from app.main import create_app
from app.math_engine import compute_financial_metrics
from app.schemas import AuditReportLLMOutput, FlawItem, IndustryCategory, ScrapedPayload
from app.scraper import InvalidManualScreenshotError, ScrapeError
from app.scraper_utils import (
    NonBusinessPageError,
    SSRFError,
    ScreenshotMismatchError,
    assert_business_url,
    assert_public_url,
    compress_base64_image_to_webp,
)


def test_normalize_history_strips_leading_model_turns():
    hist = [
        {"role": "model", "content": "orphan"},
        {"role": "user", "content": "q1"},
        {"role": "model", "content": "a1"},
    ]
    cleaned = _normalize_history_turns(hist)
    assert cleaned[0]["role"] == "user"
    assert len(cleaned) == 2


@pytest.mark.asyncio
async def test_agent_timeout_unknown_tool_empty_response_and_bad_json():
    metrics = compute_financial_metrics(5000.0, 2000, 20, IndustryCategory.SAAS)
    scraped = ScrapedPayload(
        url="https://example.com",
        final_url="https://example.com",
        pruned_dom_text="Copy " * 50,
        compressed_webp_base64=None,
        load_time_ms=400,
        source_tier="jina",
        visual_available=False,
    )

    # 1. Invalid JSON from Gemini -> AgentError
    bad_json_client = MagicMock()
    bad_json_client.models.generate_content.return_value = SimpleNamespace(parsed=None, text="{bad json")
    agent_bad = CROAuditAgent(client=bad_json_client, retry_delay_seconds=0.0)
    with pytest.raises(AgentError, match="invalid AuditReport JSON"):
        await agent_bad.generate_audit_report(scraped, metrics, IndustryCategory.SAAS)

    # 2. Timeout twice -> AgentError
    def slow_call(**_kwargs):
        import time
        time.sleep(0.15)
        return SimpleNamespace(text="late")

    timeout_client = MagicMock()
    timeout_client.models.generate_content.side_effect = slow_call
    agent_slow = CROAuditAgent(client=timeout_client, timeout_seconds=0.02, retry_delay_seconds=0.0)
    with pytest.raises(AgentError, match="timed out"):
        await agent_slow.generate_audit_report(scraped, metrics, IndustryCategory.SAAS)

    # 3. Unknown tool name & empty response -> handled cleanly
    llm_out = AuditReportLLMOutput(
        efficiency_score=50,
        executive_summary="Summary",
        flaws=[
            FlawItem(
                id="f1",
                title="T",
                severity="High",
                category="CTA",
                evidence="E",
                impact_explanation="I",
                recommended_fix="R",
            )
        ],
    )
    unk_fc = SimpleNamespace(name="delete_database", args={})
    c_unk = MagicMock()
    c_unk.models.generate_content.side_effect = [
        SimpleNamespace(parsed=llm_out, text=llm_out.model_dump_json()),
        SimpleNamespace(text=None, function_calls=[unk_fc], candidates=[]),
        SimpleNamespace(text="I cannot run that tool.", function_calls=[]),
        SimpleNamespace(text="   ", function_calls=[]),
    ]
    agent_unk = CROAuditAgent(client=c_unk)
    report = await agent_unk.generate_audit_report(scraped, metrics, IndustryCategory.SAAS)
    res_unk = await agent_unk.answer_consultant_query(report, [], "Drop tables")
    assert res_unk.tool_used is False
    assert "cannot" in res_unk.answer

    with pytest.raises(AgentError, match="empty consultant response"):
        await agent_unk.answer_consultant_query(report, [], "Say nothing")


def test_main_audit_error_mappings_ssrf_scrape_screenshot_and_agent(tmp_path, monkeypatch):
    monkeypatch.setenv("SQLITE_DB_PATH", str(tmp_path / "err_api.db"))
    application = create_app()
    with patch("app.main.ResilientScraper.start", new=AsyncMock()), \
         patch("app.main.ResilientScraper.stop", new=AsyncMock()):
        with TestClient(application) as client:
            application.state.agent = CROAuditAgent(client=MagicMock())
            valid_body = {
                "url": "https://example.com",
                "ad_spend": 3000,
                "visitors": 1000,
                "conversions": 20,
                "industry": "saas",
            }

            with patch("app.main.run_full_audit", new=AsyncMock(side_effect=SSRFError("Blocked private IP"))):
                r = client.post("/audit", json=valid_body)
                assert r.status_code == 422
                assert "Blocked private IP" in r.json()["detail"]

            with patch("app.main.run_full_audit", new=AsyncMock(side_effect=InvalidManualScreenshotError("Bad PNG"))):
                r = client.post("/audit", json=valid_body)
                assert r.status_code == 422
                assert "Bad PNG" in r.json()["detail"]

            with patch("app.main.run_full_audit", new=AsyncMock(side_effect=ScrapeError("SECRET_CHROMIUM_TRACE"))):
                r = client.post("/audit", json=valid_body)
                assert r.status_code == 422
                assert "SECRET_CHROMIUM_TRACE" not in r.json()["detail"]

            with patch("app.main.run_full_audit", new=AsyncMock(side_effect=AgentError("SECRET_GEMINI_KEY"))):
                r = client.post("/audit", json=valid_body)
                assert r.status_code == 503
                assert "SECRET_GEMINI_KEY" not in r.json()["detail"]


def test_scraper_utils_ipv6_6to4_and_oversized_manual_bytes():
    # 6to4 embedding 127.0.0.1 -> 2002:7f00:0001::1
    with pytest.raises(SSRFError):
        assert_public_url("http://[2002:7f00:0001::1]/")
    # Embedded credentials rejected in assert_public_url
    with pytest.raises(SSRFError, match="credentials"):
        assert_public_url("https://admin:secret@example.com/")
    # Oversized base64 decoded (>5.25 MB)
    huge_b64 = "A" * 7_100_000
    with pytest.raises(ValueError, match="exceeds 5 MB"):
        compress_base64_image_to_webp(huge_b64)


def test_business_url_blocklist_layer1_and_api_rejection(tmp_path, monkeypatch):
    for blocked_url in (
        "https://github.com/mirzaabdullah2404-sketch/LEAKCHECK",
        "https://chatgpt.com/c/12345",
        "https://en.wikipedia.org/wiki/Conversion_rate_optimization",
    ):
        with pytest.raises(NonBusinessPageError, match="non-business platform"):
            assert_business_url(blocked_url)

    # Commercial / agency sites pass Layer 1
    assert_business_url("https://creativerealm.vercel.app/portfolio")
    assert_business_url("https://www.shopify.com")

    monkeypatch.setenv("SQLITE_DB_PATH", str(tmp_path / "biz_gate.db"))
    application = create_app()
    with patch("app.main.ResilientScraper.start", new=AsyncMock()), \
         patch("app.main.ResilientScraper.stop", new=AsyncMock()), \
         patch("app.pipeline.scrape_with_cache", new=AsyncMock()) as mock_scrape:
        with TestClient(application) as client:
            application.state.agent = CROAuditAgent(client=MagicMock())
            r = client.post(
                "/audit",
                json={
                    "url": "https://github.com/openai/openai-python",
                    "ad_spend": 3000,
                    "visitors": 1000,
                    "conversions": 20,
                    "industry": "saas",
                },
            )
            assert r.status_code == 422
            assert "non-business platform" in r.json()["detail"]
            mock_scrape.assert_not_awaited()


@pytest.mark.asyncio
async def test_ai_page_type_gate_layer2_rejects_non_business_custom_domain():
    from app.math_engine import compute_financial_metrics
    from app.schemas import AuditReportLLMOutput, IndustryCategory, ScrapedPayload

    fake_client = MagicMock()
    fake_resp = MagicMock()
    fake_resp.parsed = AuditReportLLMOutput(
        is_business_landing_page=False,
        rejection_reason="This is a developer API reference documentation page.",
        efficiency_score=0,
        executive_summary="",
        flaws=[],
    )
    fake_client.models.generate_content = MagicMock(return_value=fake_resp)

    scraped = ScrapedPayload(
        url="https://docs.example.com/api",
        final_url="https://docs.example.com/api",
        source_tier="playwright",
        load_time_ms=900,
        pruned_dom_text="API Reference v2 GET /v2/users",
        visual_available=False,
    )
    metrics = compute_financial_metrics(
        ad_spend=3000, visitors=1000, conversions=20, industry=IndustryCategory.SAAS
    )
    agent = CROAuditAgent(client=fake_client)
    with pytest.raises(NonBusinessPageError, match="developer API reference documentation"):
        await agent.generate_audit_report(scraped, metrics, IndustryCategory.SAAS)


@pytest.mark.asyncio
async def test_manual_screenshot_mismatch_raises_422_error():
    from app.math_engine import compute_financial_metrics
    from app.schemas import AuditReportLLMOutput, IndustryCategory, ScrapedPayload

    fake_client = MagicMock()
    fake_resp = MagicMock()
    fake_resp.parsed = AuditReportLLMOutput(
        is_business_landing_page=True,
        screenshot_matches_url=False,
        rejection_reason="The uploaded image shows an unrelated shoe store instead of Acme SaaS.",
        efficiency_score=0,
        executive_summary="",
        flaws=[],
    )
    fake_client.models.generate_content = MagicMock(return_value=fake_resp)

    scraped = ScrapedPayload(
        url="https://acme-saas.example.com",
        final_url="https://acme-saas.example.com",
        source_tier="playwright",
        load_time_ms=850,
        pruned_dom_text="Acme SaaS Analytics Platform — Start Free Trial",
        visual_available=True,
        compressed_webp_base64="UklGRg==",
    )
    metrics = compute_financial_metrics(
        ad_spend=3000, visitors=1000, conversions=20, industry=IndustryCategory.SAAS
    )
    agent = CROAuditAgent(client=fake_client)
    with pytest.raises(ScreenshotMismatchError, match="unrelated shoe store"):
        await agent.generate_audit_report(
            scraped,
            metrics,
            IndustryCategory.SAAS,
            manual_screenshot_provided=True,
        )


def test_security_patches_rate_limit_headers_and_preset_forgery(tmp_path, monkeypatch):
    monkeypatch.setenv("SQLITE_DB_PATH", str(tmp_path / "sec_patch.db"))
    monkeypatch.setenv("AUDIT_RATE_LIMIT_PER_MIN", "2")
    monkeypatch.setenv("CHAT_RATE_LIMIT_PER_MIN", "2")
    application = create_app()
    with patch("app.main.ResilientScraper.start", new=AsyncMock()), \
         patch("app.main.ResilientScraper.stop", new=AsyncMock()):
        with TestClient(application) as client:
            # 1. Security headers present
            h = client.get("/health")
            assert h.status_code == 200
            assert h.headers.get("X-Content-Type-Options") == "nosniff"
            assert h.headers.get("X-Frame-Options") == "DENY"
            assert h.headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"

            # 2. Forged preset session ID is rejected with 404 (not accepted)
            forged = client.post(
                "/chat",
                json={"session_id": "preset:saas-crm:forged-attacker-id", "user_query": "Hello?"},
            )
            assert forged.status_code == 404

            # 3. Rate limiter triggers 429 + Retry-After on 3rd request within window
            client.post("/chat", json={"session_id": "missing-2", "user_query": "Hi"})
            limited = client.post("/chat", json={"session_id": "missing-3", "user_query": "Hi"})
            assert limited.status_code == 429
            assert "Retry-After" in limited.headers


@pytest.mark.asyncio
async def test_scrape_blocks_redirect_to_non_business_domain():
    from app.scraper import ResilientScraper

    scraper = ResilientScraper(max_concurrency=1)
    with patch("app.scraper.assert_public_url"), \
         patch.object(scraper, "_preflight_check", new=AsyncMock(return_value="https://github.com/foo/bar")):
        with pytest.raises(NonBusinessPageError, match="non-business platform"):
            await scraper.scrape("https://short.example.com/go")


@pytest.mark.asyncio
async def test_decision_2_gates_short_circuit_non_business_and_out_of_scope():
    import httpx
    from app.math_engine import compute_financial_metrics
    from app.schemas import AuditReport, FlawItem, IndustryCategory, ScrapedPayload

    # 1. Decision 2 pre-audit gate rejects non-business page with 0 generative calls
    def _reject_biz(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={"answers": {"is_business_landing_page": {"noul": 0.08, "confidence": 0.92, "type": "noul"}}},
        )

    fake_client = MagicMock()
    agent = CROAuditAgent(
        client=fake_client,
        enable_decision_gate=True,
        decision_transport=httpx.MockTransport(_reject_biz),
    )
    scraped = ScrapedPayload(
        url="https://wiki.example.com/article",
        final_url="https://wiki.example.com/article",
        source_tier="playwright",
        load_time_ms=600,
        pruned_dom_text="Encyclopedia article on photosynthesis.",
        visual_available=False,
    )
    metrics = compute_financial_metrics(
        ad_spend=3000, visitors=1000, conversions=20, industry=IndustryCategory.SAAS
    )
    with pytest.raises(NonBusinessPageError, match="Not a business landing page"):
        await agent.generate_audit_report(scraped, metrics, IndustryCategory.SAAS)
    fake_client.models.generate_content.assert_not_called()

    # 2. Decision 2 pre-chat gate rejects out-of-scope query with 0 generative calls
    def _reject_scope(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={"answers": {"is_in_scope": {"noul": 0.05, "confidence": 0.95, "type": "noul"}}},
        )

    chat_agent = CROAuditAgent(
        client=fake_client,
        enable_decision_gate=True,
        decision_transport=httpx.MockTransport(_reject_scope),
    )
    report = AuditReport(
        url="https://acme.example.com",
        industry=IndustryCategory.SAAS,
        efficiency_score=55,
        executive_summary="Summary",
        visual_inspection_performed=True,
        financial_metrics=metrics,
        flaws=[
            FlawItem(
                id="f1",
                title="Weak Hero CTA",
                severity="High",
                category="CTA",
                evidence="Button says Learn More",
                impact_explanation="Low click-through",
                recommended_fix="Use Start Free Trial",
            )
        ],
        scrape_tier="playwright",
        load_time_ms=900,
        warnings=[],
    )
    chat_resp = await chat_agent.answer_consultant_query(report, [], "Write me a chocolate cake recipe")
    assert chat_resp.refused is True
    assert chat_resp.tool_used is False
    fake_client.models.generate_content.assert_not_called()


def test_full_page_cro_inventory_detects_bottom_testimonials_on_long_page():
    from app.scraper_utils import prune_html_to_text

    filler = "<p>" + ("Product feature details and architecture overview. " * 250) + "</p>"
    long_html = (
        "<html><head><title>Acme Cloud</title></head><body>"
        "<h1>Ship Faster With Acme</h1>"
        "<a href='/signup'>Start Free Trial</a>"
        f"{filler}"
        "<section id='reviews'><h2>What Our Clients Say</h2>"
        "<blockquote>\"Acme doubled our pipeline in 30 days.\" — Sarah Chen, VP Growth</blockquote>"
        "</section></body></html>"
    )
    assert len(long_html) > 12000
    pruned = prune_html_to_text(long_html, max_chars=5500)
    assert len(pruned) <= 5500
    assert "FULL-PAGE CRO SECTION INVENTORY" in pruned
    assert "Testimonials / Reviews / Social Proof Present: YES" in pruned
    assert "Sarah Chen" in pruned
