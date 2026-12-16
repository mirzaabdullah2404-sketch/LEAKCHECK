"use client";

import { useState } from "react";
import type { FlawItem, FlawSeverity } from "@/types/audit";

interface FlawListProps {
  flaws: FlawItem[];
}

const SEVERITY_ACCENT: Record<FlawSeverity, string> = {
  High: "border-l-[#F97316]",
  Medium: "border-l-[#F59E0B]",
  Low: "border-l-[#10B981]",
};

const SEVERITY_TAG: Record<FlawSeverity, string> = {
  High: "bg-[#FFF7ED] text-[#F97316] ring-1 ring-[#F97316]/30",
  Medium: "bg-amber-50 text-amber-800 ring-1 ring-[#F59E0B]/30",
  Low: "bg-[#ECFDF5] text-[#059669] ring-1 ring-[#10B981]/30",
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
        <h2 className="text-sm font-bold tracking-tight text-[#0F172A]">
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
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] ${
                  active
                    ? "bg-[#059669] text-white"
                    : "border border-[#E2E8F0] bg-white text-slate-600 hover:border-[#059669] hover:text-[#059669]"
                }`}
              >
                {level} <span className="font-mono opacity-75">({counts[level]})</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="divide-y divide-[#E2E8F0] overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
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
              <h3 className="text-sm font-semibold text-[#0F172A]">{flaw.title}</h3>
              <span className="text-xs text-[#64748B]">· {flaw.category}</span>
            </div>

            <blockquote className="border-l-2 border-[#CBD5E1] pl-3 text-xs leading-relaxed text-[#64748B]">
              <span className="font-semibold text-[#0F172A]">Evidence: </span>
              {flaw.evidence}
            </blockquote>

            <p className="text-xs leading-relaxed text-[#0F172A]">
              <span className="font-semibold text-[#0F172A]">Impact: </span>
              {flaw.impact_explanation}
            </p>

            <div className="rounded-lg border border-[#10B981]/25 bg-[#ECFDF5] px-3.5 py-2.5 text-xs leading-relaxed text-emerald-950">
              <span className="font-semibold text-[#059669]">Fix: </span>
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
