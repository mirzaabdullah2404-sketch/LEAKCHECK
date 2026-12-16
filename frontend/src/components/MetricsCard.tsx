"use client";

import { ExternalLink } from "lucide-react";
import { formatCurrency, formatIndustryLabel } from "@/lib/format";
import type { AuditReport } from "@/types/audit";

interface MetricsCardProps {
  report: AuditReport;
  cached: boolean;
}

function toSummaryBullets(text: string): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  const lines = trimmed
    .split(/\n+/)
    .map((line) => line.replace(/^[-*•]\s*/, "").trim())
    .filter(Boolean);
  if (lines.length >= 2) return lines.slice(0, 4);

  // Split single-paragraph summaries into crisp sentence bullets
  const sentences = trimmed
    .split(/(?<=[.!?])\s+(?=[A-Z0-9$])/)
    .map((s) => s.trim())
    .filter(Boolean);
  return sentences.slice(0, 4);
}

export function MetricsCard({ report, cached }: MetricsCardProps) {
  const fm = report.financial_metrics;
  const summaryBullets = toSummaryBullets(report.executive_summary);

  const scoreTone =
    report.efficiency_score >= 75
      ? "text-[#059669] bg-[#ECFDF5] border-[#10B981]/40"
      : report.efficiency_score >= 50
        ? "text-amber-800 bg-[#FFF7ED] border-[#F59E0B]/40"
        : "text-[#F97316] bg-[#FFF7ED] border-[#F97316]/40";

  const cvrRatioPct =
    fm.benchmark_rate > 0
      ? Math.min(100, Math.round((fm.conversion_rate / fm.benchmark_rate) * 100))
      : 0;

  return (
    <section className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      {/* Top Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E8F0] px-5 py-4">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
            <span className="font-semibold text-[#059669]">
              {formatIndustryLabel(report.industry)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {(report.load_time_ms / 1000).toFixed(2)}s load
            </span>
            {!report.visual_inspection_performed && (
              <>
                <span aria-hidden="true">·</span>
                <span className="rounded bg-[#FFF7ED] px-1.5 py-0.5 text-[11px] font-medium text-amber-900">
                  Text-only scan
                </span>
              </>
            )}
            {cached && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#64748B]">Cached</span>
              </>
            )}
          </div>
          <a
            href={report.url}
            target="_blank"
            rel="noopener noreferrer"
            title={report.url}
            className="inline-flex max-w-full items-center gap-1.5 font-mono text-xs text-[#64748B] hover:text-[#0F172A] hover:underline"
          >
            <span className="truncate">{report.url}</span>
            <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
          </a>
        </div>

        <div className={`flex items-baseline gap-1 rounded-lg border px-3 py-1.5 ${scoreTone}`}>
          <span className="font-mono text-xl font-bold tabular-nums leading-none">
            {report.efficiency_score}
          </span>
          <span className="font-mono text-xs opacity-70">/100</span>
          <span className="ml-1 text-[11px] font-semibold">Efficiency</span>
        </div>
      </div>

      {/* Warnings Banner */}
      {report.warnings.length > 0 && (
        <div className="border-b border-amber-200 bg-amber-50/70 px-5 py-2 text-xs text-amber-900">
          {report.warnings.join(" · ")}
        </div>
      )}

      {/* Primary KPI Strip */}
      <div className="grid divide-y divide-[#E2E8F0] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="bg-[#FFF7ED] p-5">
          <div className="text-xs font-medium text-slate-600">Monthly Ad Leak</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#F97316]">
            {formatCurrency(fm.estimated_monthly_leak, { wholeWhenLarge: true })}
          </div>
          <div className="mt-1 text-xs text-slate-600">{fm.bottleneck_diagnosis}</div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Conversion Rate</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold tabular-nums text-slate-900">
              {fm.conversion_rate}%
            </span>
            <span className="font-mono text-xs tabular-nums text-slate-500">
              Target: {fm.benchmark_rate}%
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
            <div
              className={`h-full rounded-full transition-all ${
                fm.conversion_rate >= fm.benchmark_rate ? "bg-[#10B981]" : "bg-[#F97316]"
              }`}
              style={{ width: `${cvrRatioPct}%` }}
            />
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Actual CPA</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {formatCurrency(fm.cpa)}
          </div>
          <div className="mt-1 font-mono text-xs tabular-nums text-slate-500">
            Target {formatCurrency(fm.benchmark_cpa)} · CPC {formatCurrency(fm.cpc)}
          </div>
        </div>
      </div>

      {/* Scannable Bullet Takeaways */}
      <div className="border-t border-[#E2E8F0] px-5 py-4">
        <div className="text-xs font-semibold uppercase tracking-wider text-[#059669]">
          Key Takeaways
        </div>

        <ul className="mt-2.5 space-y-2">
          {summaryBullets.map((bullet, idx) => (
            <li key={idx} className="flex items-start gap-2.5 text-sm leading-snug text-emerald-950">
              <span
                aria-hidden="true"
                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#059669]"
              />
              <span>{bullet}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
