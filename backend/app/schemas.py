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
