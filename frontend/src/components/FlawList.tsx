"use client";

import { useState } from "react";
import type { FlawItem, FlawSeverity } from "@/types/audit";

interface FlawListProps {
  flaws: FlawItem[];
}

const SEVERITY_ACCENT: Record<FlawSeverity, string> = {
  High: "border-l-orange-600",
  Medium: "border-l-amber-500",
  Low: "border-l-sky-500",
};

const SEVERITY_TAG: Record<FlawSeverity, string> = {
  High: "bg-orange-100 text-orange-900",
  Medium: "bg-amber-100 text-amber-900",
  Low: "bg-sky-100 text-sky-900",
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
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-bold tracking-tight text-zinc-900">
          Issues to Fix ({flaws.length})
        </h2>
        <div className="flex items-center gap-1.5" role="group" aria-label="Filter by severity">
          {(["All", "High", "Medium", "Low"] as const).map((level) => {
            const active = filter === level;
            return (
              <button
                key={level}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(level)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 ${
                  active
                    ? "bg-zinc-900 text-white"
                    : "border border-stone-200 bg-white text-stone-600 hover:border-stone-400 hover:text-zinc-900"
                }`}
              >
                {level} <span className="font-mono opacity-75">({counts[level]})</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="divide-y divide-stone-200 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        {filtered.map((flaw, idx) => (
          <article
            key={flaw.id || idx}
            className={`border-l-4 p-5 space-y-3 ${SEVERITY_ACCENT[flaw.severity]}`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded px-2 py-0.5 text-[11px] font-semibold ${SEVERITY_TAG[flaw.severity]}`}
              >
                {flaw.severity}
              </span>
              <h3 className="text-sm font-semibold text-zinc-950">{flaw.title}</h3>
              <span className="text-xs text-stone-400">· {flaw.category}</span>
            </div>

            <blockquote className="border-l-2 border-stone-300 pl-3 text-xs leading-relaxed text-stone-600">
              <span className="font-semibold text-stone-700">Evidence: </span>
              {flaw.evidence}
            </blockquote>

            <p className="text-xs leading-relaxed text-zinc-700">
              <span className="font-semibold text-zinc-900">Impact: </span>
              {flaw.impact_explanation}
            </p>

            <div className="rounded-lg bg-teal-50 px-3.5 py-2.5 text-xs leading-relaxed text-teal-950">
              <span className="font-semibold text-teal-800">Fix: </span>
              {flaw.recommended_fix}
            </div>
          </article>
        ))}

        {filtered.length === 0 && (
          <p className="p-6 text-center text-xs text-stone-500">
            {filter === "All"
              ? "No flaws found."
              : `No ${filter.toLowerCase()}-severity flaws found.`}
          </p>
        )}
      </div>
    </section>
  );
}
