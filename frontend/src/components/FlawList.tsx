"use client";

import { useState } from "react";
import type { FlawItem, FlawSeverity } from "@/types/audit";

interface FlawListProps {
  flaws: FlawItem[];
}

const SEVERITY_BADGE: Record<FlawSeverity, string> = {
  High: "border-rose-500/40 bg-rose-500/15 text-rose-300",
  Medium: "border-amber-500/40 bg-amber-500/15 text-amber-300",
  Low: "border-sky-500/40 bg-sky-500/15 text-sky-300",
};

export function FlawList({ flaws }: FlawListProps) {
  const [filter, setFilter] = useState<"All" | FlawSeverity>("All");

  const filtered = filter === "All" ? flaws : flaws.filter((f) => f.severity === filter);

  const counts = {
    All: flaws.length,
    High: flaws.filter((f) => f.severity === "High").length,
    Medium: flaws.filter((f) => f.severity === "Medium").length,
    Low: flaws.filter((f) => f.severity === "Low").length,
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
          Prioritized Conversion Killers ({flaws.length})
        </h2>
        <div className="flex items-center gap-1.5">
          {(["All", "High", "Medium", "Low"] as const).map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => setFilter(level)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                filter === level
                  ? "bg-emerald-500 text-slate-950"
                  : "border border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700"
              }`}
            >
              {level} ({counts[level]})
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map((flaw, idx) => (
          <article
            key={flaw.id || idx}
            className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${SEVERITY_BADGE[flaw.severity]}`}
                >
                  {flaw.severity}
                </span>
                <span className="rounded-md bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-300">
                  {flaw.category}
                </span>
                <h3 className="text-sm font-semibold text-slate-100">{flaw.title}</h3>
              </div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs text-slate-300">
              <span className="font-semibold text-slate-400">Page Evidence: </span>
              {flaw.evidence}
            </div>

            <p className="text-xs leading-relaxed text-slate-300">
              <span className="font-semibold text-slate-200">Conversion Impact: </span>
              {flaw.impact_explanation}
            </p>

            <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
              <span className="font-semibold text-emerald-300">Actionable Fix: </span>
              {flaw.recommended_fix}
            </div>
          </article>
        ))}

        {filtered.length === 0 && (
          <p className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-center text-xs text-slate-400">
            No {filter.toLowerCase()}-severity flaws in this audit.
          </p>
        )}
      </div>
    </section>
  );
}
