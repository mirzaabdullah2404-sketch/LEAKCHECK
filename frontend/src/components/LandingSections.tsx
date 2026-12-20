"use client";

import { ArrowDown } from "lucide-react";
import {
  ParallaxHero,
  ScrollReveal,
  ScrollStagger,
  ScrollStaggerItem,
} from "@/components/ScrollReveal";

const CASE_STUDIES = [
  {
    industry: "B2B SaaS",
    client: "CloudFlow Analytics",
    beforeCvr: "1.4%",
    afterCvr: "3.6%",
    saved: "$5,100/mo",
    topFix: "Moved the primary trial CTA above the fold and cut the signup form from 9 fields to 3.",
  },
  {
    industry: "E-Commerce",
    client: "Veloce Running Gear",
    beforeCvr: "1.1%",
    afterCvr: "2.7%",
    saved: "$6,400/mo",
    topFix:
      "Cut hero media load time from 4.8s to 1.3s and placed shipping and return terms beside Add to Cart.",
  },
  {
    industry: "B2B Agency",
    client: "Northstar Digital",
    beforeCvr: "1.25%",
    afterCvr: "4.1%",
    saved: "$3,090/mo",
    topFix:
      "Replaced a passive portfolio headline with a clear service offer and added attributed client quotes.",
  },
];

const HOW_IT_WORKS = [
  {
    step: "1",
    title: "Enter your funnel numbers",
    description:
      "Provide your landing page URL, monthly ad spend, visitor count, total conversions, and industry. No ad-account logins or integrations required.",
  },
  {
    step: "2",
    title: "Capture the live page",
    description:
      "A 3-tier scraper visits your URL, dismisses cookie popups, measures load time, prunes the DOM copy, and captures a desktop screenshot. If a site blocks headless browsers, it falls back automatically.",
  },
  {
    step: "3",
    title: "Compute the funnel math in Python",
    description:
      "Pure Python calculates your Cost Per Acquisition, conversion rate, industry benchmark gap, and monthly ad-spend leak. The AI never invents financial figures.",
  },
  {
    step: "4",
    title: "Audit the page against the numbers",
    description:
      "A multimodal model inspects the screenshot and pruned copy side by side. Every high, medium, and low issue cites visible layout elements or exact text from the page.",
  },
  {
    step: "5",
    title: "Interrogate the report",
    description:
      "Use the closed-book chat to ask follow-up questions or run what-if ROI scenarios. The consultant reads only your active report and calls a deterministic math tool for projections.",
  },
];

const CORE_PRINCIPLES = [
  {
    title: "Math first, AI second",
    description:
      "Language models spot UX and copy friction well, but fail at arithmetic. Every financial metric and ROI projection runs in pure Python.",
  },
  {
    title: "Evidence over opinions",
    description:
      "Each flagged flaw points to quoted copy or a visible UI element captured from your live page.",
  },
  {
    title: "Closed-book grounding",
    description:
      "The consultant answers strictly from your audit report. When a question falls outside the report, it refuses instead of guessing.",
  },
  {
    title: "No accounts, no site access",
    description:
      "LeakCheck requires no logins, tracking pixels, CMS access, or ad-platform OAuth. Your site stays untouched.",
  },
];

const TECH_STACK = [
  { label: "Frontend", value: "Next.js, TypeScript, Tailwind CSS" },
  {
    label: "Backend & AI",
    value: "Python, FastAPI, Pydantic v2, Google GenAI (Gemini 3.5 Flash Lite + Decision 2)",
  },
  { label: "Scraping & Media", value: "Playwright, Jina Reader, HTTPX, BeautifulSoup4, Pillow" },
  { label: "Deployment", value: "Vercel (Frontend) and Hugging Face Spaces Docker (Backend)" },
];

const SECTION_NAV = [
  { label: "Audit Calculator", href: "#auditor-calculator", primary: true },
  { label: "Why This Tool", href: "#why-this-tool", primary: false },
  { label: "How It Works", href: "#how-it-works", primary: false },
  { label: "Core Principles", href: "#core-principles", primary: false },
  { label: "Case Studies", href: "#case-studies", primary: false },
  { label: "Tech Stack", href: "#tech-stack", primary: false },
];

export function HeroAndAboutIntro() {
  return (
    <section className="text-readability-glow mx-auto max-w-4xl space-y-10 pb-8">
      {/* Hero with Scroll-Linked Parallax */}
      <ParallaxHero className="pop-in space-y-4 text-center">
        <h1 className="text-3xl font-extrabold uppercase tracking-tight text-[#F97316] drop-shadow-[0_1px_0_rgba(255,255,255,0.9)] dark:drop-shadow-[0_2px_10px_rgba(249,115,22,0.35)] sm:text-4xl lg:text-[2.65rem] lg:leading-[1.12]">
          Stop Guessing Why Your Paid Traffic Isn&apos;t Converting.
        </h1>

        <p className="mx-auto max-w-2xl text-sm font-semibold leading-relaxed text-slate-900 drop-shadow-[0_1px_0_rgba(255,255,255,0.85)] dark:text-slate-100 dark:drop-shadow-none sm:text-base">
          An AI conversion and ad-spend auditor that pairs exact funnel math with live visual page
          inspection. Get evidence-backed diagnostics and a closed-book consultant grounded strictly
          in your report.
        </p>

        <nav
          aria-label="Jump to section"
          className="flex flex-wrap items-center justify-center gap-2 pt-2"
        >
          {SECTION_NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className={
                item.primary
                  ? "inline-flex items-center gap-1.5 rounded-lg bg-[#F97316] px-4 py-2 text-xs font-bold text-white shadow-[0_8px_20px_rgba(249,115,22,0.30)] transition hover:-translate-y-0.5 hover:bg-[#EA580C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] focus-visible:ring-offset-2"
                  : "inline-flex items-center rounded-lg border border-[#064E3B]/25 bg-white/85 px-3.5 py-2 text-xs font-bold text-[#064E3B] shadow-xs backdrop-blur-xs transition hover:-translate-y-0.5 hover:border-[#F97316] hover:bg-[#F97316] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] dark:border-[#10B981]/35 dark:bg-slate-900/85 dark:text-[#34D399] dark:hover:border-[#F97316] dark:hover:bg-[#F97316] dark:hover:text-white"
              }
            >
              {item.label}
              {item.primary && <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />}
            </a>
          ))}
        </nav>
      </ParallaxHero>

      {/* Why This Tool Exists — Scroll-Triggered Reveal */}
      <ScrollReveal>
        <div id="why-this-tool" className="mx-auto max-w-2xl scroll-mt-10 space-y-3 py-2 text-center">
          <h2 className="text-xl font-extrabold uppercase tracking-tight text-[#064E3B] drop-shadow-[0_1px_0_rgba(255,255,255,0.95)] dark:text-[#34D399] dark:drop-shadow-none sm:text-2xl">
            Why this tool exists
          </h2>
          <div className="space-y-3 text-sm font-semibold leading-relaxed text-slate-900 drop-shadow-[0_1px_0_rgba(255,255,255,0.85)] dark:text-slate-100 dark:drop-shadow-none sm:text-base">
            <p>
              Most teams running paid ads know their monthly spend and conversion count, but not why
              visitors leave without buying. Analytics suites bury you in charts, and open-ended AI
              chatbots invent advice without seeing your page or running real math.
            </p>
            <p>
              LeakCheck inspects your funnel numbers and your live landing page together. It flags
              the friction points costing you conversions and puts every finding in a prioritized
              report you can interrogate.
            </p>
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}

export function BelowCalculatorSections() {
  return (
    <div className="text-readability-glow space-y-16 pt-12">
      {/* HOW IT WORKS — Scroll-Staggered Sequence */}
      <section id="how-it-works" aria-labelledby="how-it-works-heading" className="scroll-mt-10 space-y-5">
        <ScrollReveal>
          <h2
            id="how-it-works-heading"
            className="text-center text-xl font-extrabold uppercase tracking-tight text-[#064E3B] drop-shadow-[0_1px_0_rgba(255,255,255,0.95)] dark:text-[#34D399] dark:drop-shadow-none sm:text-2xl"
          >
            How it works
          </h2>
        </ScrollReveal>

        <ScrollStagger className="space-y-5">
          {HOW_IT_WORKS.map((item) => (
            <ScrollStaggerItem
              key={item.step}
              className="grid gap-2 sm:grid-cols-12 sm:gap-6"
            >
              <div className="flex items-baseline gap-3 sm:col-span-4">
                <span className="font-mono text-sm font-extrabold text-[#F97316]">
                  {item.step}.
                </span>
                <h3 className="text-sm font-bold text-[#064E3B] drop-shadow-[0_1px_0_rgba(255,255,255,0.85)] dark:text-emerald-200 dark:drop-shadow-none">
                  {item.title}
                </h3>
              </div>
              <p className="text-xs font-medium leading-relaxed text-slate-900 drop-shadow-[0_1px_0_rgba(255,255,255,0.85)] dark:text-slate-200 dark:drop-shadow-none sm:col-span-8 sm:text-sm">
                {item.description}
              </p>
            </ScrollStaggerItem>
          ))}
        </ScrollStagger>
      </section>

      {/* CORE PRINCIPLES — Scroll-Staggered 2x2 Grid */}
      <section id="core-principles" aria-labelledby="core-principles-heading" className="scroll-mt-10 space-y-6">
        <ScrollReveal>
          <h2
            id="core-principles-heading"
            className="text-center text-xl font-extrabold uppercase tracking-tight text-[#064E3B] drop-shadow-[0_1px_0_rgba(255,255,255,0.95)] dark:text-[#34D399] dark:drop-shadow-none sm:text-2xl"
          >
            Core principles
          </h2>
        </ScrollReveal>

        <ScrollStagger className="grid gap-6 sm:grid-cols-2">
          {CORE_PRINCIPLES.map((principle) => (
            <ScrollStaggerItem key={principle.title}>
              <h3 className="text-sm font-extrabold text-[#064E3B] drop-shadow-[0_1px_0_rgba(255,255,255,0.85)] dark:text-emerald-200 dark:drop-shadow-none">
                {principle.title}
              </h3>
              <p className="mt-1.5 text-xs font-medium leading-relaxed text-slate-900 drop-shadow-[0_1px_0_rgba(255,255,255,0.85)] dark:text-slate-200 dark:drop-shadow-none sm:text-sm">
                {principle.description}
              </p>
            </ScrollStaggerItem>
          ))}
        </ScrollStagger>
      </section>

      {/* CASE STUDIES — Scroll-Staggered Rows */}
      <section id="case-studies" aria-labelledby="case-studies-heading" className="scroll-mt-10 space-y-5">
        <ScrollReveal>
          <h2
            id="case-studies-heading"
            className="text-center text-xl font-extrabold uppercase tracking-tight text-[#064E3B] drop-shadow-[0_1px_0_rgba(255,255,255,0.95)] dark:text-[#34D399] dark:drop-shadow-none sm:text-2xl"
          >
            Sample audit outcomes
          </h2>
        </ScrollReveal>

        <ScrollStagger className="space-y-6">
          {CASE_STUDIES.map((cs) => (
            <ScrollStaggerItem
              key={cs.client}
              className="grid gap-3 sm:grid-cols-12 sm:items-center sm:gap-6"
            >
              <div className="sm:col-span-4">
                <div className="text-sm font-extrabold text-[#064E3B] drop-shadow-[0_1px_0_rgba(255,255,255,0.85)] dark:text-emerald-200 dark:drop-shadow-none">
                  {cs.client}
                </div>
                <div className="mt-0.5 text-xs font-semibold text-slate-700 dark:text-slate-400">
                  {cs.industry}
                </div>
              </div>

              <p className="text-xs font-medium leading-relaxed text-slate-900 drop-shadow-[0_1px_0_rgba(255,255,255,0.85)] dark:text-slate-200 dark:drop-shadow-none sm:col-span-5 sm:text-sm">
                {cs.topFix}
              </p>

              <div className="flex items-baseline justify-between gap-3 sm:col-span-3 sm:flex-col sm:items-end sm:gap-1">
                <span className="font-mono text-sm font-extrabold tabular-nums text-[#F97316]">
                  {cs.saved} saved
                </span>
                <span className="font-mono text-xs font-bold tabular-nums text-[#064E3B] dark:text-[#34D399]">
                  {cs.beforeCvr} to {cs.afterCvr} CVR
                </span>
              </div>
            </ScrollStaggerItem>
          ))}
        </ScrollStagger>
      </section>

      {/* ENGINEERING PORTFOLIO & TECH STACK — Scroll-Staggered Ledger */}
      <section id="tech-stack" aria-labelledby="portfolio-heading" className="scroll-mt-10 space-y-5">
        <ScrollReveal className="mx-auto max-w-2xl space-y-2 text-center">
          <h2
            id="portfolio-heading"
            className="text-xl font-extrabold uppercase tracking-tight text-[#064E3B] drop-shadow-[0_1px_0_rgba(255,255,255,0.95)] dark:text-[#34D399] dark:drop-shadow-none sm:text-2xl"
          >
            Built as an engineering portfolio project
          </h2>
          <p className="text-sm font-medium leading-relaxed text-slate-900 drop-shadow-[0_1px_0_rgba(255,255,255,0.85)] dark:text-slate-200 dark:drop-shadow-none">
            LeakCheck is a full-stack agentic AI project built around resilient web scraping,
            structured multimodal output, deterministic Python tool-calling, and closed-book chat
            grounding.
          </p>
        </ScrollReveal>

        <ScrollStagger className="space-y-3">
          {TECH_STACK.map((row) => (
            <ScrollStaggerItem
              key={row.label}
              className="grid gap-1 text-xs sm:grid-cols-12 sm:items-baseline sm:gap-4 sm:text-sm"
            >
              <div className="font-extrabold text-[#064E3B] dark:text-[#34D399] sm:col-span-3">
                {row.label}
              </div>
              <div className="font-mono font-semibold text-slate-900 dark:text-slate-200 sm:col-span-9">
                {row.value}
              </div>
            </ScrollStaggerItem>
          ))}
        </ScrollStagger>
      </section>

      {/* DISCLAIMER */}
      <ScrollReveal>
        <footer className="pb-6 text-center text-xs font-medium leading-relaxed text-slate-800 dark:text-slate-400">
          <span className="font-bold text-[#064E3B] dark:text-[#34D399]">Note: </span>
          LeakCheck provides automated diagnostics and financial estimates based on the numbers you
          enter and general industry baselines. It does not edit your website, manage ad campaigns,
          or replace legal, financial, or marketing advice.
        </footer>
      </ScrollReveal>
    </div>
  );
}
