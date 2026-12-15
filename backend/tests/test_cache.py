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


def test_load_presets_seeds_sessions(tmp_path):
    store = StateStore(str(tmp_path / "test.db"))
    presets = store.load_presets()
    assert len(presets) == 3
    for preset in presets:
        session = store.get_session(preset.session_id)
        assert session is not None
        report, _ = session
        assert report.url == preset.report.url
