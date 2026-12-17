"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { FlawItem, FlawSeverity } from "@/types/audit";

interface FlawListProps {
  flaws: FlawItem[];
}

const SEVERITY_ORDER: Record<FlawSeverity, number> = {
  High: 0,
  Medium: 1,
  Low: 2,
};

const SEVERITY_ACCENT: Record<FlawSeverity, string> = {
  High: "border-l-[#F97316]",
  Medium: "border-l-[#F59E0B]",
  Low: "border-l-[#10B981]",
};

const SEVERITY_DOT: Record<FlawSeverity, string> = {
  High: "bg-[#F97316]",
  Medium: "bg-[#F59E0B]",
  Low: "bg-[#10B981]",
};

const SEVERITY_TAG: Record<FlawSeverity, string> = {
  High: "bg-[#FFF7ED] text-[#F97316] ring-1 ring-[#F97316]/30 dark:bg-[#F97316]/15 dark:text-[#FB923C]",
  Medium: "bg-amber-50 text-amber-800 ring-1 ring-[#F59E0B]/30 dark:bg-[#F59E0B]/15 dark:text-amber-300",
  Low: "bg-[#ECFDF5] text-[#059669] ring-1 ring-[#10B981]/30 dark:bg-[#10B981]/15 dark:text-[#34D399]",
};

function firstSentence(text: string, maxChars = 140): string {
  const cleaned = text.trim();
  const match = cleaned.match(/^.+?[.!?](?:\s|$)/);
  const candidate = match ? match[0].trim() : cleaned;
  if (candidate.length <= maxChars) return candidate;
  return `${candidate.slice(0, maxChars - 1).trimEnd()}…`;
}

export function FlawList({ flaws }: FlawListProps) {
  const [expanded, setExpanded] = useState(false);

  const sorted = [...flaws].sort(
    (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity],
  );

  return (
    <section className="pop-in pop-delay-1 space-y-3">
      <div className="text-readability-glow flex items-center gap-2">
        <h2 className="text-sm font-bold tracking-tight text-[#064E3B] dark:text-[#34D399]">
          Issues to Fix ({sorted.length})
        </h2>
        <span className="text-xs font-medium text-slate-700 dark:text-slate-400">· High to Low</span>
      </div>

      <div className="pop-hover overflow-hidden rounded-xl border border-[#E2E8F0] bg-white/95 shadow-[0_8px_24px_rgba(15,23,42,0.08)] backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/92 dark:shadow-[0_12px_30px_rgba(0,0,0,0.45)]">
        {sorted.length > 0 ? (
          <ul className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {sorted.map((flaw, idx) => (
              <li
                key={flaw.id || idx}
                style={{ animationDelay: `${idx * 60}ms` }}
                className={`pop-in border-l-4 px-4 py-3.5 transition-colors hover:bg-[#F8FAFC]/80 dark:hover:bg-slate-800/40 sm:px-5 ${SEVERITY_ACCENT[flaw.severity]}`}
              >
                <div className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className={`mt-2 h-2 w-2 shrink-0 rounded-full ${SEVERITY_DOT[flaw.severity]}`}
                  />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded px-2 py-0.5 text-[11px] font-semibold ${SEVERITY_TAG[flaw.severity]}`}
                      >
                        {flaw.severity}
                      </span>
                      <span className="text-sm font-semibold text-emerald-950 dark:text-emerald-100">{flaw.title}</span>
                      <span className="rounded bg-[#ECFDF5] px-1.5 py-0.5 text-[11px] font-medium text-[#059669] ring-1 ring-[#10B981]/25 dark:bg-[#10B981]/15 dark:text-[#34D399]">
                        {flaw.category}
                      </span>
                    </div>

                    {!expanded ? (
                      <p className="text-xs leading-snug text-slate-700 dark:text-slate-400">
                        {firstSentence(flaw.recommended_fix)}
                      </p>
                    ) : (
                      <div className="pop-in space-y-2.5 pt-1 text-xs">
                        <div>
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                            Direct Page Evidence
                          </div>
                          <blockquote className="mt-1 border-l-2 border-[#CBD5E1] pl-3 leading-relaxed text-[#0F172A] dark:border-slate-700 dark:text-slate-200">
                            {flaw.evidence}
                          </blockquote>
                        </div>

                        <div>
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                            Full Conversion Impact
                          </div>
                          <p className="mt-1 leading-relaxed text-[#0F172A] dark:text-slate-200">
                            {flaw.impact_explanation}
                          </p>
                        </div>

                        <div className="rounded-md border border-[#10B981]/25 bg-[#ECFDF5] px-3 py-2 text-emerald-950 dark:border-[#10B981]/30 dark:bg-emerald-950/60 dark:text-emerald-100">
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#059669] dark:text-[#34D399]">
                            Recommended Fix
                          </div>
                          <p className="mt-1 leading-relaxed">{flaw.recommended_fix}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="p-6 text-center text-xs text-[#64748B] dark:text-slate-400">No flaws found.</p>
        )}

        {sorted.length > 0 && (
          <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] dark:border-slate-800 dark:bg-slate-950/70">
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setExpanded((prev) => !prev)}
              className="flex w-full items-center justify-between px-4 py-3 text-xs font-semibold transition hover:bg-[#FFF7ED] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F97316] dark:hover:bg-[#F97316]/10 sm:px-5"
            >
              <span className="text-[#059669] dark:text-[#34D399]">
                {expanded ? "Showing full details for all points" : "Want to go in depth?"}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-[#F97316] px-2.5 py-1 text-[11px] font-semibold text-white">
                {expanded ? (
                  <>
                    Hide details <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </>
                ) : (
                  <>
                    Details <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </>
                )}
              </span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
