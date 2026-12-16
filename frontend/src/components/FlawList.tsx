"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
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

function firstSentence(text: string, maxChars = 135): string {
  const cleaned = text.trim();
  const match = cleaned.match(/^.+?[.!?](?:\s|$)/);
  const candidate = match ? match[0].trim() : cleaned;
  if (candidate.length <= maxChars) return candidate;
  return `${candidate.slice(0, maxChars - 1).trimEnd()}…`;
}

export function FlawList({ flaws }: FlawListProps) {
  const [filter, setFilter] = useState<"All" | FlawSeverity>("All");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const filtered = filter === "All" ? flaws : flaws.filter((f) => f.severity === filter);

  const counts = {
    All: flaws.length,
    High: flaws.filter((f) => f.severity === "High").length,
    Medium: flaws.filter((f) => f.severity === "Medium").length,
    Low: flaws.filter((f) => f.severity === "Low").length,
  };

  const allExpanded =
    filtered.length > 0 && filtered.every((f, idx) => Boolean(expandedIds[f.id || String(idx)]));

  function toggleOne(key: string) {
    setExpandedIds((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function toggleAll() {
    const nextState = !allExpanded;
    const next: Record<string, boolean> = { ...expandedIds };
    filtered.forEach((f, idx) => {
      next[f.id || String(idx)] = nextState;
    });
    setExpandedIds(next);
  }

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="inline-block rounded-lg border border-[#F97316]/60 bg-[#FFF7ED] px-3 py-1 text-sm font-bold tracking-tight text-[#059669]">
            Issues to Fix ({flaws.length})
          </h2>
          {filtered.length > 0 && (
            <button
              type="button"
              onClick={toggleAll}
              className="text-xs font-semibold text-[#F97316] underline-offset-2 transition hover:text-[#EA580C] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]"
            >
              {allExpanded ? "Collapse all details" : "Expand all details"}
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5" role="group" aria-label="Filter by severity">
          {(["All", "High", "Medium", "Low"] as const).map((level) => {
            const active = filter === level;
            return (
              <button
                key={level}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(level)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] ${
                  active
                    ? "bg-[#F97316] text-white"
                    : "border border-[#E2E8F0] bg-white text-[#64748B] hover:border-[#F97316] hover:text-[#F97316]"
                }`}
              >
                {level} <span className="font-mono opacity-75">({counts[level]})</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="divide-y divide-[#E2E8F0] overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        {filtered.map((flaw, idx) => {
          const itemKey = flaw.id || String(idx);
          const isOpen = Boolean(expandedIds[itemKey]);

          return (
            <article
              key={itemKey}
              className={`border-l-4 p-4 sm:p-5 ${SEVERITY_ACCENT[flaw.severity]}`}
            >
              {/* Scannable Header Row */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded px-2 py-0.5 text-[11px] font-semibold ${SEVERITY_TAG[flaw.severity]}`}
                  >
                    {flaw.severity}
                  </span>
                  <h3 className="text-sm font-semibold text-emerald-950">{flaw.title}</h3>
                  <span className="rounded bg-[#ECFDF5] px-1.5 py-0.5 text-[11px] font-medium text-[#059669] ring-1 ring-[#10B981]/25">
                    {flaw.category}
                  </span>
                </div>

                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggleOne(itemKey)}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] ${
                    isOpen
                      ? "border border-[#F97316]/35 bg-[#FFF7ED] text-[#F97316] hover:bg-[#F97316] hover:text-white"
                      : "bg-[#F97316] text-white hover:bg-[#EA580C]"
                  }`}
                >
                  <span>{isOpen ? "Hide details" : "Details"}</span>
                  {isOpen ? (
                    <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>

              {/* Scannable 2-Bullet Summary (always visible) */}
              <ul className="mt-3 space-y-1.5 text-xs leading-snug text-[#0F172A]">
                <li className="flex items-start gap-2">
                  <span
                    aria-hidden="true"
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F97316]"
                  />
                  <span>
                    <strong className="font-semibold text-[#0F172A]">Why it matters: </strong>
                    <span className="text-[#64748B]">{firstSentence(flaw.impact_explanation)}</span>
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span
                    aria-hidden="true"
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#059669]"
                  />
                  <span>
                    <strong className="font-semibold text-[#059669]">Quick fix: </strong>
                    <span className="text-[#0F172A]">{firstSentence(flaw.recommended_fix)}</span>
                  </span>
                </li>
              </ul>

              {/* In-Depth Details Drawer (on demand) */}
              {isOpen && (
                <div className="mt-3.5 space-y-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Direct Page Evidence
                    </div>
                    <blockquote className="mt-1 border-l-2 border-[#CBD5E1] pl-3 leading-relaxed text-[#0F172A]">
                      {flaw.evidence}
                    </blockquote>
                  </div>

                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Full Conversion Impact
                    </div>
                    <p className="mt-1 leading-relaxed text-[#0F172A]">{flaw.impact_explanation}</p>
                  </div>

                  <div className="rounded-md border border-[#10B981]/25 bg-[#ECFDF5] px-3 py-2.5 text-emerald-950">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#059669]">
                      In-Depth Recommended Fix
                    </div>
                    <p className="mt-1 leading-relaxed">{flaw.recommended_fix}</p>
                  </div>
                </div>
              )}
            </article>
          );
        })}

        {filtered.length === 0 && (
          <p className="p-6 text-center text-xs text-[#64748B]">
            {filter === "All"
              ? "No flaws found."
              : `No ${filter.toLowerCase()}-severity flaws found.`}
          </p>
        )}
      </div>
    </section>
  );
}
