export type IndustryCategory =
  | "ecommerce"
  | "saas"
  | "b2b_leadgen"
  | "local_services"
  | "finance_insurance"
  | "education"
  | "other";

export const INDUSTRY_OPTIONS: { value: IndustryCategory; label: string; benchmark: string }[] = [
  { value: "ecommerce", label: "E-Commerce", benchmark: "2.5% CVR" },
  { value: "saas", label: "SaaS", benchmark: "3.5% CVR" },
  { value: "b2b_leadgen", label: "B2B Lead-Gen", benchmark: "4.0% CVR" },
  { value: "local_services", label: "Local Services", benchmark: "5.5% CVR" },
  { value: "finance_insurance", label: "Finance & Insurance", benchmark: "3.0% CVR" },
  { value: "education", label: "Education", benchmark: "3.8% CVR" },
  { value: "other", label: "Other", benchmark: "3.0% CVR" },
];

export interface AuditRequest {
  url: string;
  ad_spend: number;
  visitors: number;
  conversions: number;
  industry: IndustryCategory;
  force_refresh?: boolean;
  manual_screenshot_base64?: string | null;
}

export interface FinancialMetrics {
  ad_spend: number;
  visitors: number;
  conversions: number;
  cpc: number;
  cpa: number | null;
  conversion_rate: number;
  benchmark_rate: number;
  benchmark_cpa: number;
  estimated_monthly_leak: number;
  bottleneck_diagnosis: string;
}

export type FlawSeverity = "High" | "Medium" | "Low";
export type FlawCategory = "CTA" | "Copy" | "Trust" | "Layout" | "Speed" | "Form";
export type ScrapeTier = "playwright" | "jina" | "httpx";

export interface FlawItem {
  id: string;
  title: string;
  severity: FlawSeverity;
  category: FlawCategory;
  evidence: string;
  impact_explanation: string;
  recommended_fix: string;
}

export interface AuditReport {
  url: string;
  industry: IndustryCategory;
  efficiency_score: number;
  executive_summary: string;
  visual_inspection_performed: boolean;
  financial_metrics: FinancialMetrics;
  flaws: FlawItem[];
  scrape_tier: ScrapeTier;
  load_time_ms: number;
  warnings: string[];
}

export interface AuditResponse {
  session_id: string;
  report: AuditReport;
  cached: boolean;
  scrape_tier: ScrapeTier;
  screenshot_base64: string | null;
}

export interface SimulationResult {
  projected_conversions: number;
  projected_cpa: number | null;
  projected_monthly_leak: number;
  monthly_savings_vs_current: number;
  assumptions_summary: string;
}

export interface ChatRequest {
  session_id: string;
  user_query: string;
}

export interface ChatResponse {
  answer: string;
  tool_used: boolean;
  simulation_result: SimulationResult | null;
  refused: boolean;
}

export interface PresetSummary {
  preset_id: string;
  name: string;
  tagline: string;
  industry: IndustryCategory;
  session_id: string;
  report: AuditReport;
  screenshot_base64: string | null;
}
