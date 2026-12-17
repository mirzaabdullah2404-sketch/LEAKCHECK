"use client";

import { ArrowUpRight, Calculator, Eye, ShieldCheck } from "lucide-react";

const CASE_STUDIES = [
  {
    industry: "B2B SaaS",
    client: "CloudFlow Analytics",
    beforeCvr: "1.4%",
    afterCvr: "3.6%",
    saved: "$5,100/mo",
    topFix: "Moved primary trial CTA above the fold and cut signup form from 9 fields to 3.",
  },
  {
    industry: "E-Commerce",
    client: "Veloce Running Gear",
    beforeCvr: "1.1%",
    afterCvr: "2.7%",
    saved: "$6,400/mo",
    topFix: "Compressed hero media from 4.8s to 1.3s and surfaced shipping & return guarantees near Add to Cart.",
  },
  {
    industry: "B2B Agency",
    client: "Northstar Digital",
    beforeCvr: "1.25%",
    afterCvr: "4.1%",
    saved: "$3,090/mo",
    topFix: "Replaced passive portfolio headline with outcome-driven offer and added attributed client proof.",
  },
];

const PILLARS = [
  {
    icon: Calculator,
    title: "Deterministic Funnel Math",
    description:
      "Every CPA, conversion gap, and monthly ad-spend leak is calculated in pure Python — zero LLM arithmetic guesswork.",
  },
  {
    icon: Eye,
    title: "Multimodal Page Inspection",
    description:
      "A 3-tier scraping engine captures both desktop visuals and pruned copy so every flaw cites exact on-page evidence.",
  },
  {
    icon: ShieldCheck,
    title: "Closed-Book ROI Consultant",
    description:
      "Follow-up Q&A is strictly grounded in your active audit report and backed by a deterministic what-if simulator.",
  },
];

export function LandingSections() {
  return (
    <div className="space-y-14 pt-6">
      {/* CASE STUDIES SECTION */}
      <section aria-labelledby="case-studies-heading" className="space-y-5">
        <div className="space-y-1.5 text-center">
          <span className="inline-block rounded-full border border-[#F97316]/30 bg-[#FFF7ED] px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#F97316] dark:bg-[#F97316]/15">
            Case Studies
          </span>
          <h2
            id="case-studies-heading"
            className="text-2xl font-extrabold tracking-tight text-[#047857] dark:text-[#34D399]"
          >
            Real Ad-Spend Leaks Pinpointed &amp; Fixed
          </h2>
          <p className="mx-auto max-w-xl text-sm text-emerald-900/80 dark:text-emerald-200/80">
            How teams turned underperforming paid landing pages into benchmark-beating funnels.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {CASE_STUDIES.map((cs) => (
            <article
              key={cs.client}
              className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white/95 p-5 shadow-[0_8px_24px_rgba(15,23,42,0.08)] backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-[#059669] dark:border-slate-800 dark:bg-slate-900/92 dark:shadow-[0_12px_30px_rgba(0,0,0,0.45)] dark:hover:border-[#10B981]"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-semibold text-[#059669] ring-1 ring-[#10B981]/25 dark:bg-[#10B981]/15 dark:text-[#34D399]">
                    {cs.industry}
                  </span>
                  <span className="inline-flex items-center gap-0.5 rounded bg-[#FFF7ED] px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-[#F97316] dark:bg-[#F97316]/15">
                    {cs.saved} saved
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>

                <h3 className="text-base font-bold text-emerald-950 dark:text-emerald-100">
                  {cs.client}
                </h3>

                <p className="text-xs leading-relaxed text-[#64748B] dark:text-slate-300">
                  {cs.topFix}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] pt-3 font-mono text-xs dark:border-slate-800">
                <span className="text-[#64748B] dark:text-slate-400">
                  CVR: <strong className="text-slate-800 dark:text-slate-200">{cs.beforeCvr}</strong>
                </span>
                <span className="font-bold text-[#059669] dark:text-[#34D399]">
                  → {cs.afterCvr}
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ABOUT US SECTION */}
      <section
        aria-labelledby="about-us-heading"
        className="overflow-hidden rounded-2xl border border-[#10B981]/30 bg-white/95 p-6 shadow-[0_10px_28px_rgba(15,23,42,0.10)] backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/92 dark:shadow-[0_14px_34px_rgba(0,0,0,0.5)] sm:p-8"
      >
        <div className="mx-auto max-w-2xl space-y-2 text-center">
          <span className="inline-block rounded-full border border-[#059669]/30 bg-[#ECFDF5] px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#059669] dark:bg-[#10B981]/15 dark:text-[#34D399]">
            About Us
          </span>
          <h2
            id="about-us-heading"
            className="text-2xl font-extrabold tracking-tight text-[#047857] dark:text-[#34D399]"
          >
            Built to Stop Guesswork in Paid Acquisition
          </h2>
          <p className="text-sm leading-relaxed text-[#64748B] dark:text-slate-300">
            LeakCheck is an autonomous conversion and ad-spend diagnostic engine built for founders,
            performance marketers, and agencies. Instead of generic checklists, we pair exact funnel
            math with live visual inspection so you know where budget leaks and what to fix first.
          </p>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/90 p-4 dark:border-slate-800 dark:bg-slate-950/70"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#F97316] text-white shadow-[0_4px_12px_rgba(249,115,22,0.28)]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <h3 className="mt-3 text-sm font-bold text-emerald-950 dark:text-emerald-100">
                  {pillar.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#64748B] dark:text-slate-400">
                  {pillar.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
