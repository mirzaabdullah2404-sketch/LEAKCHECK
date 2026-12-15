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
