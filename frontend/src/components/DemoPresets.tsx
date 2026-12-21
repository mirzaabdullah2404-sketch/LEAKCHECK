"use client";

import { ArrowRight, RefreshCw, AlertCircle } from "lucide-react";
import { formatCurrency, formatIndustryLabel } from "@/lib/format";
import type { PresetSummary } from "@/types/audit";

interface DemoPresetsProps {
  presets: PresetSummary[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onSelect: (preset: PresetSummary) => void;
}

export function DemoPresets({
  presets,
  loading,
  error,
  onRetry,
  onSelect,
}: DemoPresetsProps) {
  if (loading) {
    return (
      <div className="space-y-3">
        <div className="h-4 w-36 animate-pulse rounded bg-stone-200" />
        <div className="grid gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl border border-stone-200 bg-white"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900"
      >
        <div className="flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <span>Audit API unreachable — couldn&apos;t load sample audits ({error}).</span>
        </div>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-2.5 py-1 font-semibold text-amber-900 transition hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Retry
        </button>
      </div>
    );
  }

  if (presets.length === 0) {
    return null;
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white/95 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#059669] shadow-xs dark:border-slate-800 dark:bg-slate-900/90 dark:text-[#34D399]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" aria-hidden="true" />
          Try a sample audit
        </span>
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Instant demo · no URL needed
        </span>
      </div>
      <div className="grid gap-3.5 sm:grid-cols-3">
        {presets.map((preset) => {
          const fm = preset.report.financial_metrics;
          return (
            <button
              key={preset.preset_id}
              type="button"
              onClick={() => onSelect(preset)}
              className="lc-card-shadow group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white/95 p-4 text-left backdrop-blur-sm transition duration-200 hover:-translate-y-0.5 hover:border-[#10B981] hover:bg-[#ECFDF5]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2 dark:border-slate-800 dark:bg-slate-900/90 dark:hover:border-[#10B981] dark:hover:bg-slate-900"
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-bold tracking-tight text-slate-900 group-hover:text-[#059669] dark:text-slate-100 dark:group-hover:text-[#34D399]">
                    {preset.name.split(" (")[0]}
                  </span>
                  <span className="shrink-0 rounded-full bg-[#FFF7ED] px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums text-[#EA580C] dark:bg-[#F97316]/15 dark:text-[#FB923C]">
                    -{formatCurrency(fm.estimated_monthly_leak, { wholeWhenLarge: true })}/mo
                  </span>
                </div>
                <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  {formatIndustryLabel(preset.industry)} · {fm.conversion_rate}% vs{" "}
                  {fm.benchmark_rate}% target
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                <span className="font-mono font-semibold tabular-nums text-slate-600 dark:text-slate-400">
                  Score {preset.report.efficiency_score}/100
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F97316] px-2.5 py-0.5 text-[11px] font-semibold text-white transition group-hover:bg-[#EA580C]">
                  View
                  <ArrowRight
                    className="h-3 w-3 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
