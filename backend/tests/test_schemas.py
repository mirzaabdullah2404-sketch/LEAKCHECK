import math
import pytest
from pydantic import ValidationError
from app.schemas import AuditRequest, ChatRequest, IndustryCategory, ScrapedPayload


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


def test_audit_request_normalizes_schemeless_url():
    req = AuditRequest(
        url="example.com/landing",
        ad_spend=1000.0,
        visitors=500,
        conversions=0,
        industry=IndustryCategory.ECOMMERCE,
    )
    assert str(req.url) == "https://example.com/landing"


def test_audit_request_rejects_conversions_greater_than_visitors():
    with pytest.raises(ValidationError, match="conversions cannot exceed visitors"):
        AuditRequest(
            url="https://example.com",
            ad_spend=1000.0,
            visitors=100,
            conversions=150,
            industry=IndustryCategory.ECOMMERCE,
        )


def test_audit_request_rejects_non_positive_and_non_finite_spend():
    for bad_spend in (0, -50, math.inf, math.nan):
        with pytest.raises(ValidationError):
            AuditRequest(
                url="https://example.com",
                ad_spend=bad_spend,
                visitors=100,
                conversions=0,
                industry=IndustryCategory.OTHER,
            )


def test_audit_request_rejects_non_positive_visitors():
    with pytest.raises(ValidationError):
        AuditRequest(
            url="https://example.com",
            ad_spend=500,
            visitors=0,
            conversions=0,
            industry=IndustryCategory.OTHER,
        )


def test_scraped_payload_requires_screenshot_when_visual_available():
    with pytest.raises(ValidationError, match="visual_available=True requires compressed_webp_base64"):
        ScrapedPayload(
            url="https://example.com",
            final_url="https://example.com",
            pruned_dom_text="Some text",
            compressed_webp_base64=None,
            load_time_ms=500,
            source_tier="playwright",
            visual_available=True,
        )


def test_chat_request_rejects_blank_query_or_session_id():
    with pytest.raises(ValidationError):
        ChatRequest(session_id="abc", user_query="   ")
    with pytest.raises(ValidationError):
        ChatRequest(session_id="   ", user_query="What is my CPA?")
    valid = ChatRequest(session_id="  sess-1  ", user_query="  What is my CPA?  ")
    assert valid.session_id == "sess-1"
    assert valid.user_query == "What is my CPA?"


def test_audit_request_accepts_optional_manual_screenshot_and_strips_data_uri():
    req = AuditRequest(
        url="https://creativerealm.vercel.app/portfolio",
        ad_spend=2000.0,
        visitors=1000,
        conversions=15,
        industry=IndustryCategory.B2B_LEADGEN,
        manual_screenshot_base64="data:image/png;base64,iVBORw0KGgo=",
    )
    assert req.manual_screenshot_base64 == "iVBORw0KGgo="

    req_blank = AuditRequest(
        url="https://creativerealm.vercel.app/portfolio",
        ad_spend=2000.0,
        visitors=1000,
        conversions=15,
        industry=IndustryCategory.B2B_LEADGEN,
        manual_screenshot_base64="   ",
    )
    assert req_blank.manual_screenshot_base64 is None
