"use client";

import { useState } from "react";
import type { AuditReport } from "@/types/audit";

interface MetricsCardProps {
  report: AuditReport;
  cached: boolean;
  screenshotBase64: string | null;
}

function formatMoney(value: number | null): string {
  if (value === null) return "N/A (0 conv.)";
  return `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function MetricsCard({ report, cached, screenshotBase64 }: MetricsCardProps) {
  const [showScreenshot, setShowScreenshot] = useState(false);
  const fm = report.financial_metrics;

  const scoreColor =
    report.efficiency_score >= 75
      ? "text-emerald-400 border-emerald-500/40 bg-emerald-500/10"
      : report.efficiency_score >= 50
        ? "text-amber-300 border-amber-500/40 bg-amber-500/10"
        : "text-rose-400 border-rose-500/40 bg-rose-500/10";

  const cvrRatioPct = Math.min(100, Math.round((fm.conversion_rate / fm.benchmark_rate) * 100));

  return (
    <section className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
      {/* Header & Badges */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-slate-800 px-2.5 py-0.5 font-medium uppercase text-slate-300">
              {report.industry.replace("_", " ")}
            </span>
            <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-slate-300">
              Tier: {report.scrape_tier} · {(report.load_time_ms / 1000).toFixed(2)}s
            </span>
            {cached && (
              <span className="rounded-full bg-sky-500/15 px-2.5 py-0.5 font-medium text-sky-300">
                2h Cache Hit
              </span>
            )}
            {report.visual_inspection_performed ? (
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-medium text-emerald-300">
                Visual + Copy Audited
              </span>
            ) : (
              <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 font-medium text-amber-300">
                Text-Only Audit
              </span>
            )}
          </div>
          <p className="truncate text-sm text-slate-400">{report.url}</p>
        </div>

        <div className={`flex flex-col items-center rounded-xl border px-4 py-2 ${scoreColor}`}>
          <span className="text-2xl font-bold leading-none">{report.efficiency_score}</span>
          <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider opacity-80">
            Score / 100
          </span>
        </div>
      </div>

      {/* Warnings Banner */}
      {report.warnings.length > 0 && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
          {report.warnings.join(" · ")}
        </div>
      )}

      {/* Primary KPI Strip */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5">
          <div className="text-xs font-medium text-rose-200/80">Est. Monthly Ad-Spend Leak</div>
          <div className="mt-1 text-2xl font-bold text-rose-300">
            {formatMoney(fm.estimated_monthly_leak)}
          </div>
          <div className="mt-1 text-[11px] text-rose-200/80">{fm.bottleneck_diagnosis}</div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
          <div className="text-xs font-medium text-slate-400">Conversion Rate vs. Benchmark</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-100">{fm.conversion_rate}%</span>
            <span className="text-xs text-slate-400">vs {fm.benchmark_rate}% target</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full rounded-full ${
                fm.conversion_rate >= fm.benchmark_rate ? "bg-emerald-400" : "bg-amber-400"
              }`}
              style={{ width: `${Math.max(4, cvrRatioPct)}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
          <div className="text-xs font-medium text-slate-400">Actual CPA vs. Benchmark CPA</div>
          <div className="mt-1 text-2xl font-bold text-slate-100">{formatMoney(fm.cpa)}</div>
          <div className="mt-1 text-xs text-slate-400">
            Target: {formatMoney(fm.benchmark_cpa)} · CPC: {formatMoney(fm.cpc)}
          </div>
        </div>
      </div>

      {/* Executive Summary */}
      <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Executive Diagnosis
        </div>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-200">{report.executive_summary}</p>
      </div>

      {/* Collapsible Screenshot Preview */}
      {screenshotBase64 && (
        <div className="rounded-xl border border-slate-800 bg-slate-950/50">
          <button
            type="button"
            onClick={() => setShowScreenshot((prev) => !prev)}
            className="flex w-full items-center justify-between px-4 py-2.5 text-xs font-semibold text-slate-300 hover:text-white"
          >
            <span>Captured Desktop Screenshot (1280px WebP)</span>
            <span className="text-emerald-400">{showScreenshot ? "Hide ▲" : "Preview ▼"}</span>
          </button>
          {showScreenshot && (
            <div className="border-t border-slate-800 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`data:image/webp;base64,${screenshotBase64}`}
                alt={`Captured screenshot of ${report.url}`}
                className="max-h-[480px] w-full rounded-lg border border-slate-800 object-contain object-top bg-slate-900"
              />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
