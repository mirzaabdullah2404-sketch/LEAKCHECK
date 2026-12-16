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
  High: "bg-[#FFF7ED] text-[#F97316] ring-1 ring-[#F97316]/30",
  Medium: "bg-amber-50 text-amber-800 ring-1 ring-[#F59E0B]/30",
  Low: "bg-[#ECFDF5] text-[#059669] ring-1 ring-[#10B981]/30",
};

function firstSentence(text: string, maxChars = 140): string {
  const cleaned = text.trim();
  const match = cleaned.match(/^.+?[.!?](?:\s|$)/);
  const candidate = match ? match[0].trim() : cleaned;
  if (candidate.length <= maxChars) return candidate;
  return `${candidate.slice(0, maxChars - 1).trimEnd()}…`;
}

export function FlawList({ flaws }: FlawListProps) {
  const [showFullDetails, setShowFullDetails] = useState(false);

  const sorted = [...flaws].sort(
    (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity],
  );

  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <h2 className="text-sm font-bold tracking-tight text-[#059669]">
          Issues to Fix ({sorted.length})
        </h2>
        <span className="text-xs text-[#64748B]">· High to Low</span>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        {/* Points-Only Summary List */}
        {sorted.length > 0 ? (
          <ul className="divide-y divide-[#E2E8F0]">
            {sorted.map((flaw, idx) => (
              <li
                key={flaw.id || idx}
                className="flex items-start gap-3 px-4 py-3.5 sm:px-5"
              >
                <span
                  aria-hidden="true"
                  className={`mt-2 h-2 w-2 shrink-0 rounded-full ${SEVERITY_DOT[flaw.severity]}`}
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded px-2 py-0.5 text-[11px] font-semibold ${SEVERITY_TAG[flaw.severity]}`}
                    >
                      {flaw.severity}
                    </span>
                    <span className="text-sm font-semibold text-emerald-950">{flaw.title}</span>
                    <span className="rounded bg-[#ECFDF5] px-1.5 py-0.5 text-[11px] font-medium text-[#059669] ring-1 ring-[#10B981]/25">
                      {flaw.category}
                    </span>
                  </div>
                  <p className="text-xs leading-snug text-[#64748B]">
                    {firstSentence(flaw.recommended_fix)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="p-6 text-center text-xs text-[#64748B]">No flaws found.</p>
        )}

        {/* Single Full Details Section at the End of the Points */}
        {sorted.length > 0 && (
          <div className="border-t border-[#E2E8F0] bg-[#F8FAFC]">
            <button
              type="button"
              aria-expanded={showFullDetails}
              onClick={() => setShowFullDetails((prev) => !prev)}
              className="flex w-full items-center justify-between px-4 py-3 text-xs font-semibold transition hover:bg-[#FFF7ED] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F97316] sm:px-5"
            >
              <span className="text-[#059669]">
                Full Details ({sorted.length} issues — evidence, impact &amp; fixes)
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-[#F97316] px-2.5 py-1 text-[11px] font-semibold text-white">
                {showFullDetails ? (
                  <>
                    Hide details <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </>
                ) : (
                  <>
                    View full details <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </>
                )}
              </span>
            </button>

            {showFullDetails && (
              <div className="divide-y divide-[#E2E8F0] border-t border-[#E2E8F0] bg-white">
                {sorted.map((flaw, idx) => (
                  <article
                    key={flaw.id || idx}
                    className={`border-l-4 p-4 space-y-3 sm:p-5 ${SEVERITY_ACCENT[flaw.severity]}`}
                  >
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

                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                        Direct Page Evidence
                      </div>
                      <blockquote className="mt-1 border-l-2 border-[#CBD5E1] pl-3 text-xs leading-relaxed text-[#0F172A]">
                        {flaw.evidence}
                      </blockquote>
                    </div>

                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                        Full Conversion Impact
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#0F172A]">
                        {flaw.impact_explanation}
                      </p>
                    </div>

                    <div className="rounded-md border border-[#10B981]/25 bg-[#ECFDF5] px-3 py-2.5 text-xs text-emerald-950">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#059669]">
                        Recommended Fix
                      </div>
                      <p className="mt-1 leading-relaxed">{flaw.recommended_fix}</p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
