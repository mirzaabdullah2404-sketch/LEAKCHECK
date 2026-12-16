"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, ExternalLink, Maximize2, X } from "lucide-react";
import { formatCurrency, formatIndustryLabel } from "@/lib/format";
import type { AuditReport } from "@/types/audit";

interface MetricsCardProps {
  report: AuditReport;
  cached: boolean;
  screenshotBase64: string | null;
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

export function MetricsCard({ report, cached, screenshotBase64 }: MetricsCardProps) {
  const [showScreenshot, setShowScreenshot] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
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
        <div className="flex items-center justify-between gap-2">
          <div className="inline-block rounded-lg border border-[#F97316]/60 bg-[#FFF7ED] px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#059669]">
            Key Takeaways
          </div>
          <button
            type="button"
            aria-expanded={showDetails}
            onClick={() => setShowDetails((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-md bg-[#F97316] px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-[#EA580C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] focus-visible:ring-offset-1"
          >
            <span>{showDetails ? "Hide in-depth details" : "In-depth details"}</span>
            {showDetails ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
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

        {/* Expandable In-Depth Breakdown */}
        {showDetails && (
          <div className="mt-4 space-y-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs text-emerald-950">
            <div className="font-semibold uppercase tracking-wider text-[#059669]">
              In-Depth Funnel &amp; Scan Breakdown
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-4">
              <div>
                <dt className="text-[#64748B]">Monthly Ad Spend</dt>
                <dd className="mt-0.5 font-mono font-semibold tabular-nums">
                  {formatCurrency(fm.ad_spend)}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Monthly Visitors</dt>
                <dd className="mt-0.5 font-mono font-semibold tabular-nums">
                  {fm.visitors.toLocaleString()}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Conversions</dt>
                <dd className="mt-0.5 font-mono font-semibold tabular-nums">
                  {fm.conversions.toLocaleString()}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Implied CPC</dt>
                <dd className="mt-0.5 font-mono font-semibold tabular-nums">
                  {formatCurrency(fm.cpc)}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Scrape Engine</dt>
                <dd className="mt-0.5 font-mono font-semibold capitalize">{report.scrape_tier}</dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Visual Audit</dt>
                <dd className="mt-0.5 font-semibold">
                  {report.visual_inspection_performed ? "Screenshot + DOM" : "Text-only"}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Load Time</dt>
                <dd className="mt-0.5 font-mono font-semibold tabular-nums">
                  {report.load_time_ms} ms
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Leak Formula</dt>
                <dd className="mt-0.5 font-mono text-[11px] text-[#64748B]">
                  Spend × (1 − CVR/Bench)
                </dd>
              </div>
            </dl>
          </div>
        )}
      </div>

      {/* Collapsible Screenshot */}
      {screenshotBase64 && (
        <div className="border-t border-stone-200 bg-stone-50/70">
          <button
            type="button"
            aria-expanded={showScreenshot}
            onClick={() => setShowScreenshot((prev) => !prev)}
            className="flex w-full items-center justify-between px-5 py-3 text-xs font-semibold text-zinc-700 transition hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zinc-900"
          >
            <span>Page Screenshot</span>
            <span className="inline-flex items-center gap-1 text-stone-600">
              {showScreenshot ? (
                <>
                  Hide <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                </>
              ) : (
                <>
                  Show <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                </>
              )}
            </span>
          </button>

          {showScreenshot && (
            <div className="border-t border-stone-200 p-4">
              <div className="relative group">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`data:image/webp;base64,${screenshotBase64}`}
                  alt={`Captured desktop view of ${report.url}`}
                  onClick={() => setLightboxOpen(true)}
                  className="max-h-[420px] w-full cursor-zoom-in rounded-lg border border-stone-200 bg-white object-contain object-top"
                />
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md bg-zinc-900/85 px-2.5 py-1 text-[11px] font-medium text-white shadow hover:bg-zinc-950"
                >
                  <Maximize2 className="h-3 w-3" aria-hidden="true" />
                  Expand
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Screenshot Lightbox Modal */}
      {lightboxOpen && screenshotBase64 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Full page screenshot preview"
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/75 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] max-w-5xl overflow-auto rounded-xl bg-white p-3 shadow-2xl"
          >
            <button
              type="button"
              aria-label="Close screenshot preview"
              onClick={() => setLightboxOpen(false)}
              className="sticky top-0 float-right inline-flex items-center gap-1 rounded-lg bg-zinc-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Close
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`data:image/webp;base64,${screenshotBase64}`}
              alt={`Expanded desktop view of ${report.url}`}
              className="mt-2 w-full rounded-lg border border-stone-200"
            />
          </div>
        </div>
      )}
    </section>
  );
}
