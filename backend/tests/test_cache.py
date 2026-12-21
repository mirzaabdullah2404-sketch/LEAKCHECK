import sqlite3
import pytest
from app.cache import StateStore, normalize_url
from app.schemas import AuditReport, FinancialMetrics, FlawItem, IndustryCategory, ScrapedPayload


def _sample_payload() -> ScrapedPayload:
    return ScrapedPayload(
        url="https://example.com",
        final_url="https://example.com/",
        pruned_dom_text="Hero headline and CTA",
        compressed_webp_base64=None,
        load_time_ms=850,
        source_tier="jina",
        visual_available=False,
    )


def _sample_report() -> AuditReport:
    return AuditReport(
        url="https://example.com",
        industry=IndustryCategory.SAAS,
        efficiency_score=58,
        executive_summary="High friction above the fold.",
        visual_inspection_performed=False,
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
        scrape_tier="jina",
        load_time_ms=850,
    )


def test_normalize_url_canonicalizes_scheme_ports_userinfo_and_ad_params():
    assert normalize_url("EXAMPLE.COM/Landing/") == "https://example.com/Landing"
    assert normalize_url("https://user:pass@Example.com:443/lp/?utm_source=google&b=2&gclid=xyz&a=1#hero") == (
        "https://example.com/lp?a=1&b=2"
    )
    assert normalize_url("http://example.com:80/test/?fbclid=123") == "http://example.com/test"
    assert normalize_url("https://example.com:8443/test/") == "https://example.com:8443/test"


def test_scrape_cache_hit_expiry_and_purge(tmp_path, monkeypatch):
    now = [1000.0]
    monkeypatch.setattr("app.cache.time.time", lambda: now[0])

    store = StateStore(str(tmp_path / "test.db"), purge_interval_seconds=10)
    assert store.health_check() is True

    store.set_cached_scrape("https://example.com/?utm_campaign=spring", _sample_payload(), ttl_seconds=60)
    assert store.get_cached_scrape("https://example.com/") is not None

    now[0] = 1061.0
    assert store.get_cached_scrape("https://example.com/") is None
    deleted = store.purge_expired(force=True)
    assert deleted == 1


def test_session_expiry_and_rolling_chat_history(tmp_path, monkeypatch):
    now = [2000.0]
    monkeypatch.setattr("app.cache.time.time", lambda: now[0])

    store = StateStore(str(tmp_path / "test.db"))
    store.save_session("sess-1", _sample_report(), screenshot_base64="abc", ttl_seconds=100)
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

    with pytest.raises(sqlite3.IntegrityError):
        store.append_chat_turn("sess-1", "invalid_role", "bad")

    now[0] = 2101.0
    assert store.get_session("sess-1") is None


def test_presets_mint_isolated_per_visitor_sessions(tmp_path):
    store = StateStore(str(tmp_path / "test.db"))
    batch_a = store.load_presets()
    batch_b = store.get_presets()

    assert len(batch_a) == 3
    assert len(batch_b) == 3

    sess_a = batch_a[0].session_id
    sess_b = batch_b[0].session_id
    assert sess_a != sess_b
    assert sess_a.startswith("preset:")

    assert store.get_session(sess_a) is not None
    assert store.get_session(sess_b) is not None

    store.append_chat_turn(sess_a, "user", "Visitor A private question")
    assert len(store.get_chat_history(sess_a)) == 1
    assert len(store.get_chat_history(sess_b)) == 0


def test_preset_stateless_hmac_survives_fresh_store_and_rejects_forgery(tmp_path):
    store_a = StateStore(str(tmp_path / "a.db"))
    presets = store_a.load_presets()
    signed_id = presets[0].session_id

    # Simulate a different Vercel serverless instance with a fresh empty /tmp SQLite DB
    store_b = StateStore(str(tmp_path / "b.db"))
    store_b.load_presets()
    recovered = store_b.get_session(signed_id)
    assert recovered is not None
    assert recovered[0].url == presets[0].report.url

    # Forged preset IDs must still be rejected
    assert store_b.get_session("preset:saas-crm:forged-attacker-id") is None
    assert store_b.get_session("preset:saas-crm:abcdef123456.0000000000000000") is None
