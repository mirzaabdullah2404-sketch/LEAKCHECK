from enum import Enum
from typing import Any, Literal, Optional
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
    ad_spend: float = Field(
        ...,
        ge=0.01,
        le=1_000_000_000,
        allow_inf_nan=False,
        description="Monthly ad spend in USD",
    )
    visitors: int = Field(
        ...,
        gt=0,
        le=1_000_000_000,
        description="Monthly landing page visitors",
    )
    conversions: int = Field(
        ...,
        ge=0,
        le=1_000_000_000,
        description="Total monthly conversions",
    )
    industry: IndustryCategory
    force_refresh: bool = False
    manual_screenshot_base64: Optional[str] = Field(
        default=None,
        max_length=7_000_000,
        description="Optional user-supplied base64 image (PNG/JPEG/WebP, max ~5 MB) to override or supplement scraping",
    )

    @field_validator("manual_screenshot_base64")
    @classmethod
    def clean_manual_screenshot(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            return None
        if "," in cleaned and cleaned.lower().startswith("data:image/"):
            cleaned = cleaned.split(",", 1)[1].strip()
        return cleaned or None

    @field_validator("url", mode="before")
    @classmethod
    def normalize_schemeless_url(cls, value: Any) -> Any:
        if isinstance(value, str):
            cleaned = value.strip()
            if len(cleaned) > 2048:
                raise ValueError("url exceeds maximum length of 2048 characters")
            if cleaned and "://" not in cleaned:
                cleaned = f"https://{cleaned}"
            return cleaned
        return value

    @model_validator(mode="after")
    def validate_funnel_logic(self) -> "AuditRequest":
        if self.url.username or self.url.password:
            raise ValueError("URLs containing embedded credentials are not permitted")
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

    @model_validator(mode="after")
    def validate_visual_payload(self) -> "ScrapedPayload":
        if self.visual_available and not self.compressed_webp_base64:
            raise ValueError("visual_available=True requires compressed_webp_base64")
        return self


class FinancialMetrics(BaseModel):
    ad_spend: float = Field(..., ge=0.01, allow_inf_nan=False)
    visitors: int = Field(..., gt=0)
    conversions: int = Field(..., ge=0)
    cpc: float = Field(..., ge=0, allow_inf_nan=False)
    cpa: Optional[float] = Field(default=None, ge=0, allow_inf_nan=False)
    conversion_rate: float = Field(
        ..., ge=0, le=100, allow_inf_nan=False, description="Conversion rate percentage (0-100)"
    )
    benchmark_rate: float = Field(
        ..., gt=0, le=100, allow_inf_nan=False, description="Industry benchmark CVR percentage"
    )
    benchmark_cpa: float = Field(..., ge=0, allow_inf_nan=False)
    estimated_monthly_leak: float = Field(..., ge=0, allow_inf_nan=False)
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
    is_business_landing_page: bool = True
    screenshot_matches_url: bool = True
    rejection_reason: Optional[str] = None
    efficiency_score: int = Field(..., ge=0, le=100)
    executive_summary: str
    flaws: list[FlawItem] = Field(default_factory=list, max_length=7)

    @model_validator(mode="after")
    def validate_flaws_for_business_page(self) -> "AuditReportLLMOutput":
        if self.is_business_landing_page and self.screenshot_matches_url and len(self.flaws) < 1:
            raise ValueError("Business landing page audits must include at least 1 flaw.")
        return self


class AuditReport(BaseModel):
    url: str
    industry: IndustryCategory
    efficiency_score: int = Field(..., ge=0, le=100)
    executive_summary: str
    visual_inspection_performed: bool
    financial_metrics: FinancialMetrics
    flaws: list[FlawItem]
    scrape_tier: Literal["playwright", "jina", "httpx"]
    load_time_ms: int = Field(..., ge=0)
    warnings: list[str] = Field(default_factory=list)


class AuditResponse(BaseModel):
    session_id: str
    report: AuditReport
    cached: bool
    scrape_tier: Literal["playwright", "jina", "httpx"]
    screenshot_base64: Optional[str] = None


class SimulationResult(BaseModel):
    projected_conversions: float = Field(..., ge=0, allow_inf_nan=False)
    projected_cpa: Optional[float] = Field(default=None, ge=0, allow_inf_nan=False)
    projected_monthly_leak: float = Field(..., ge=0, allow_inf_nan=False)
    monthly_savings_vs_current: float = Field(..., allow_inf_nan=False)
    assumptions_summary: str


class ChatRequest(BaseModel):
    session_id: str = Field(..., min_length=1, max_length=128)
    user_query: str = Field(..., min_length=1, max_length=1000)

    @field_validator("session_id")
    @classmethod
    def strip_session_id(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("session_id cannot be blank")
        return cleaned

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
