"use client";

import type { PresetSummary } from "@/types/audit";

interface DemoPresetsProps {
  presets: PresetSummary[];
  loading: boolean;
  onSelect: (preset: PresetSummary) => void;
}

export function DemoPresets({ presets, loading, onSelect }: DemoPresetsProps) {
  if (loading) {
    return (
      <div className="grid gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-xl border border-slate-800 bg-slate-900/60"
          />
        ))}
      </div>
    );
  }

  if (presets.length === 0) {
    return null;
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Instant 1-Click Demo Audits
        </h2>
        <span className="text-xs text-emerald-400">Pre-cached · Live Chat Ready</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {presets.map((preset) => {
          const leak = preset.report.financial_metrics.estimated_monthly_leak;
          return (
            <button
              key={preset.preset_id}
              type="button"
              onClick={() => onSelect(preset)}
              className="group flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-left transition hover:border-emerald-500/60 hover:bg-slate-900"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-100 group-hover:text-emerald-300">
                    {preset.name}
                  </span>
                  <span className="rounded-md bg-rose-500/15 px-2 py-0.5 text-xs font-semibold text-rose-300">
                    -${leak.toLocaleString("en-US", { maximumFractionDigits: 0 })}/mo
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-400">{preset.tagline}</p>
              </div>
              <div className="mt-3 flex items-center justify-between text-xs font-medium text-emerald-400">
                <span>Score: {preset.report.efficiency_score}/100</span>
                <span className="transition-transform group-hover:translate-x-0.5">
                  Load Report →
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
