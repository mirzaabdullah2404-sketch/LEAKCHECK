import { INDUSTRY_OPTIONS, type IndustryCategory } from "@/types/audit";

export function formatCurrency(
  value: number | null,
  options?: { signed?: boolean; wholeWhenLarge?: boolean }
): string {
  if (value === null || !Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  const whole = Boolean(options?.wholeWhenLarge && abs >= 100);
  const formatted = abs.toLocaleString("en-US", {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  });
  if (value < 0) return `-$${formatted}`;
  if (options?.signed && value > 0) return `+$${formatted}`;
  return `$${formatted}`;
}

export function formatIndustryLabel(industry: IndustryCategory): string {
  const match = INDUSTRY_OPTIONS.find((item) => item.value === industry);
  return match ? match.label : industry.replace(/_/g, " ");
}
