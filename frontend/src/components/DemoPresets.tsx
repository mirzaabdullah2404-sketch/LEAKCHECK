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
    <section className="space-y-3">
      <h2 className="inline-block rounded-md bg-white/85 px-2.5 py-1 text-sm font-bold uppercase tracking-wider text-[#064E3B] backdrop-blur-xs dark:bg-slate-900/80 dark:text-[#34D399]">
        Try a sample audit
      </h2>
      <div className="grid gap-3 sm:grid-cols-3">
        {presets.map((preset) => {
          const fm = preset.report.financial_metrics;
          return (
            <button
              key={preset.preset_id}
              type="button"
              onClick={() => onSelect(preset)}
              className="group flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white/95 p-4 text-left shadow-[0_6px_18px_rgba(15,23,42,0.08)] backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-[#059669] hover:bg-[#ECFDF5]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2 dark:border-slate-800 dark:bg-slate-900/90 dark:shadow-[0_8px_22px_rgba(0,0,0,0.45)] dark:hover:border-[#10B981] dark:hover:bg-slate-900"
            >
              <div className="space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-semibold text-emerald-950 group-hover:text-[#059669] dark:text-emerald-100 dark:group-hover:text-[#34D399]">
                    {preset.name.split(" (")[0]}
                  </span>
                  <span className="shrink-0 rounded bg-[#FFF7ED] px-1.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-[#F97316] dark:bg-[#F97316]/15">
                    -{formatCurrency(fm.estimated_monthly_leak, { wholeWhenLarge: true })}/mo
                  </span>
                </div>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-400">
                  {formatIndustryLabel(preset.industry)} · {fm.conversion_rate}% vs{" "}
                  {fm.benchmark_rate}% target
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] pt-2.5 text-xs dark:border-slate-800">
                <span className="font-mono font-medium tabular-nums text-slate-700 dark:text-slate-400">
                  Score {preset.report.efficiency_score}/100
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-[#F97316] px-2 py-0.5 font-semibold text-white transition group-hover:bg-[#EA580C]">
                  View
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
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
