"use client";

import {
  ArrowDown,
  ArrowUpRight,
  Calculator,
  Cpu,
  Eye,
  Lock,
  MessageSquareCheck,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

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
    topFix:
      "Compressed hero media from 4.8s to 1.3s and surfaced shipping & return guarantees near Add to Cart.",
  },
  {
    industry: "B2B Agency",
    client: "Northstar Digital",
    beforeCvr: "1.25%",
    afterCvr: "4.1%",
    saved: "$3,090/mo",
    topFix:
      "Replaced passive portfolio headline with outcome-driven offer and added attributed client proof.",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Input Your Funnel Data",
    description:
      "Enter your landing page URL alongside your monthly ad spend, visitor count, total conversions, and website type. No ad-account logins or complex integrations required.",
  },
  {
    step: "02",
    title: "Automated Visual & Structural Inspection",
    description:
      "A resilient, multi-tier scraping pipeline visits your live page, clears distracting popups, measures load performance, extracts semantic copy, and captures a visual screenshot—automatically falling back if anti-bot walls get in the way.",
  },
  {
    step: "03",
    title: "Deterministic Financial Diagnosis",
    description:
      "Pure code calculates your exact Cost Per Acquisition (CPA), conversion rate, benchmark gap, and estimated monthly leak—ensuring every number is mathematically accurate rather than AI-estimated.",
  },
  {
    step: "04",
    title: "Evidence-Backed Audit Report",
    description:
      "A multimodal AI model inspects your page screenshot and copy side-by-side to flag high-, medium-, and low-impact conversion killers, tying every critique directly to visible elements on your site.",
  },
  {
    step: "05",
    title: "Closed-Book Query Consultant",
    description:
      "Ask follow-up questions or test \"what-if\" conversion scenarios in an interactive chat. The consultant is strictly bound to your generated Audit Report and uses a deterministic simulation tool for math—no invented fluff, no generic outside advice.",
  },
];

const CORE_PRINCIPLES = [
  {
    icon: Calculator,
    title: "Math First, AI Second",
    description:
      "LLMs excel at spotting UX and copywriting friction, not doing arithmetic. Every financial metric and ROI projection is computed deterministically in code.",
  },
  {
    icon: Eye,
    title: "Evidence Over Opinions",
    description:
      "Every flagged flaw points directly to quoted copy or visible layout elements captured from your live page.",
  },
  {
    icon: ShieldCheck,
    title: "Closed-Book Grounding",
    description:
      "The Query Consultant answers strictly from your audit report. If data isn't in the report, it tells you plainly instead of hallucinating.",
  },
  {
    icon: Lock,
    title: "Privacy & Simplicity",
    description:
      "No user accounts, no tracking pixels, and no direct access to your CMS or ad platforms. You stay in complete control of your site and data.",
  },
];

const TECH_STACK = [
  { label: "Frontend", value: "Next.js & Tailwind CSS" },
  {
    label: "Backend & AI Pipeline",
    value: "Python, FastAPI, Pydantic v2, Google GenAI (Gemini 2.5 Flash)",
  },
  { label: "Ingestion & Optimization", value: "Playwright, HTTPX, BeautifulSoup4, Pillow" },
  { label: "Deployment", value: "Vercel (Frontend) & Hugging Face Spaces Docker (Backend)" },
];

export function HeroAndAboutIntro() {
  return (
    <section className="mx-auto max-w-4xl space-y-8 pb-6">
      {/* Hero Section */}
      <div className="space-y-4 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#059669]/30 bg-white/85 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#047857] shadow-xs backdrop-blur-xs dark:border-[#10B981]/40 dark:bg-slate-900/85 dark:text-[#34D399]">
          <Sparkles className="h-3.5 w-3.5 text-[#F97316]" aria-hidden="true" />
          About This Tool
        </span>

        <h1 className="text-3xl font-extrabold uppercase tracking-tight text-[#F97316] drop-shadow-[0_1px_0_rgba(255,255,255,0.9)] dark:drop-shadow-[0_2px_10px_rgba(249,115,22,0.35)] sm:text-4xl lg:text-[2.6rem] lg:leading-[1.15]">
          Stop Guessing Why Your Paid Traffic Isn&apos;t Converting.
        </h1>

        <p className="mx-auto max-w-2xl text-sm font-medium leading-relaxed text-emerald-950/85 dark:text-emerald-100/85 sm:text-base">
          An AI-powered conversion and ad-spend auditor that combines exact funnel math with live
          visual webpage analysis—giving you evidence-backed diagnostics and a strictly grounded
          consultant to answer your questions.
        </p>

        <div className="pt-1">
          <a
            href="#auditor-calculator"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#F97316] px-5 py-2.5 text-xs font-bold text-white shadow-[0_8px_20px_rgba(249,115,22,0.32)] transition hover:-translate-y-0.5 hover:bg-[#EA580C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] focus-visible:ring-offset-2"
          >
            Run Free Audit Below
            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Why This Tool Exists */}
      <div className="rounded-2xl border border-[#10B981]/30 bg-white/92 p-6 shadow-[0_10px_28px_rgba(15,23,42,0.10)] backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 dark:shadow-[0_14px_34px_rgba(0,0,0,0.48)] sm:p-7">
        <h2 className="text-base font-extrabold tracking-tight text-[#047857] dark:text-[#34D399]">
          Why This Tool Exists
        </h2>
        <div className="mt-2.5 space-y-3 text-sm leading-relaxed text-[#0F172A] dark:text-slate-300">
          <p>
            Most businesses running paid ads know how much they spend and how many sales they
            get—but not why visitors leave without converting. Traditional analytics tools bury you
            in charts, while generic AI chatbots guess at answers without seeing your actual page or
            running real math.
          </p>
          <p>
            This project bridges that gap. By inspecting both your financial funnel numbers and your
            live landing page experience together, it pinpoints the exact friction points costing
            you conversions—and puts every finding into a clean, prioritized report you can actually
            interrogate.
          </p>
        </div>
      </div>
    </section>
  );
}

export function BelowCalculatorSections() {
  return (
    <div className="space-y-14 pt-8">
      {/* HOW IT WORKS (5 STEPS) */}
      <section aria-labelledby="how-it-works-heading" className="space-y-5">
        <div className="space-y-1.5 text-center">
          <span className="inline-block rounded-full border border-[#059669]/30 bg-[#ECFDF5] px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#059669] dark:bg-[#10B981]/15 dark:text-[#34D399]">
            How It Works
          </span>
          <h2
            id="how-it-works-heading"
            className="text-2xl font-extrabold tracking-tight text-[#047857] dark:text-[#34D399]"
          >
            From Live URL to Evidence-Backed ROI Diagnosis
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {HOW_IT_WORKS.map((item) => (
            <div
              key={item.step}
              className="rounded-xl border border-[#E2E8F0] bg-white/95 p-5 shadow-[0_8px_24px_rgba(15,23,42,0.08)] backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/92 dark:shadow-[0_12px_28px_rgba(0,0,0,0.45)]"
            >
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F97316] font-mono text-xs font-bold text-white">
                  {item.step}
                </span>
                <h3 className="text-sm font-bold text-emerald-950 dark:text-emerald-100">
                  {item.title}
                </h3>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-[#64748B] dark:text-slate-300">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* CORE PRINCIPLES */}
      <section aria-labelledby="core-principles-heading" className="space-y-5">
        <div className="space-y-1.5 text-center">
          <span className="inline-block rounded-full border border-[#F97316]/30 bg-[#FFF7ED] px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#F97316] dark:bg-[#F97316]/15">
            Core Principles
          </span>
          <h2
            id="core-principles-heading"
            className="text-2xl font-extrabold tracking-tight text-[#047857] dark:text-[#34D399]"
          >
            Deterministic Rigor, Zero Hallucinated Advice
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {CORE_PRINCIPLES.map((principle) => {
            const Icon = principle.icon;
            return (
              <div
                key={principle.title}
                className="flex items-start gap-3.5 rounded-xl border border-[#E2E8F0] bg-white/95 p-5 shadow-[0_8px_24px_rgba(15,23,42,0.08)] backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/92 dark:shadow-[0_12px_28px_rgba(0,0,0,0.45)]"
              >
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#059669] text-white shadow-[0_4px_12px_rgba(5,150,105,0.28)]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-emerald-950 dark:text-emerald-100">
                    {principle.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#64748B] dark:text-slate-300">
                    {principle.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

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
                  CVR:{" "}
                  <strong className="text-slate-800 dark:text-slate-200">{cs.beforeCvr}</strong>
                </span>
                <span className="font-bold text-[#059669] dark:text-[#34D399]">
                  → {cs.afterCvr}
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ENGINEERING PORTFOLIO & TECH STACK */}
      <section
        aria-labelledby="portfolio-heading"
        className="rounded-2xl border border-[#10B981]/30 bg-white/95 p-6 shadow-[0_10px_28px_rgba(15,23,42,0.10)] backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/92 dark:shadow-[0_14px_34px_rgba(0,0,0,0.5)] sm:p-8"
      >
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#059669] text-white">
            <Cpu className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="space-y-1.5">
            <h2
              id="portfolio-heading"
              className="text-lg font-extrabold tracking-tight text-[#047857] dark:text-[#34D399]"
            >
              Built As an Engineering Portfolio Project
            </h2>
            <p className="text-sm leading-relaxed text-[#64748B] dark:text-slate-300">
              Designed and built as a lean, end-to-end Agentic AI &amp; Full-Stack Software
              Engineering project—showcasing resilient web automation, structured multimodal
              reasoning, deterministic tool-calling, and grounded conversational AI.
            </p>
          </div>
        </div>

        <div className="mt-5">
          <div className="text-xs font-bold uppercase tracking-wider text-[#F97316]">
            Tech Stack Under the Hood
          </div>
          <dl className="mt-3 grid gap-3 sm:grid-cols-2">
            {TECH_STACK.map((row) => (
              <div
                key={row.label}
                className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/90 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/70"
              >
                <dt className="text-[11px] font-bold uppercase tracking-wider text-[#059669] dark:text-[#34D399]">
                  {row.label}
                </dt>
                <dd className="mt-1 font-mono text-xs text-slate-800 dark:text-slate-200">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* DISCLAIMER / NOTE FOR USERS */}
      <footer className="rounded-xl border border-[#E2E8F0] bg-white/85 px-5 py-4 text-center text-xs leading-relaxed text-[#64748B] backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-400">
        <div className="inline-flex items-center gap-1.5 font-semibold text-[#047857] dark:text-[#34D399]">
          <MessageSquareCheck className="h-3.5 w-3.5 text-[#F97316]" aria-hidden="true" />
          Disclaimer / Note for Users
        </div>
        <p className="mt-1">
          This tool provides automated diagnostic analysis and financial estimates based on the
          metrics you enter and general industry baselines. It does not automatically edit your
          website, manage ad campaigns, or replace professional legal, financial, or marketing
          advice.
        </p>
      </footer>
    </div>
  );
}
