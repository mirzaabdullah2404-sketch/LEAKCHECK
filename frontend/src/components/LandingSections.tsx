"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  ChevronDown,
  Eye,
  Gauge,
  LayoutTemplate,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const FIVE_CHECKS = [
  {
    title: "Funnel math",
    description:
      "Exact CPA, conversion rate, industry benchmark gap, and monthly wasted ad spend computed in Python.",
    icon: Calculator,
    edge: true,
    tint: "bg-[#ECFDF5] text-[#059669] dark:bg-emerald-950/70 dark:text-[#34D399]",
  },
  {
    title: "Above the fold",
    description:
      "Headline clarity, value proposition specificity, and primary CTA visibility before the first scroll.",
    icon: LayoutTemplate,
    edge: false,
    tint: "bg-[#FFF7ED] text-[#EA580C] dark:bg-orange-950/60 dark:text-[#FB923C]",
  },
  {
    title: "Visual hierarchy",
    description:
      "Layout scanability, contrast, form friction, and visual focus inspected directly from your live screenshot.",
    icon: Eye,
    edge: false,
    tint: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
  },
  {
    title: "Trust and proof",
    description:
      "Testimonials, client logos, ratings, and risk-reversal placement audited across the entire page.",
    icon: ShieldCheck,
    edge: false,
    tint: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
  },
  {
    title: "Closed-book Q&A",
    description:
      "Interrogate your active audit report and simulate deterministic what-if ROI scenarios without invented numbers.",
    icon: MessageSquareText,
    edge: false,
    tint: "bg-[#ECFDF5] text-[#059669] dark:bg-emerald-950/70 dark:text-[#34D399]",
  },
];

const WHAT_IT_PROVIDES = [
  {
    badge: "01 · Financial diagnosis",
    title: "Exact monthly ad-spend leak",
    points: [
      "Actual CPA vs. industry target CPA",
      "Conversion rate gap against your benchmark",
      "Estimated monthly wasted ad spend in USD",
    ],
  },
  {
    badge: "02 · Visual and copy report",
    title: "Prioritized issues tied to page evidence",
    points: [
      "High, Medium, and Low severity ranking",
      "Quoted copy or visible layout elements from your live site",
      "Concrete step-by-step fix for every flagged flaw",
    ],
  },
  {
    badge: "03 · Interactive simulation",
    title: "Closed-book what-if ROI consultant",
    points: [
      "Test conversion lifts or budget cuts in chat",
      "Deterministic Python math for every projection",
      "Zero hallucinations on out-of-scope questions",
    ],
  },
];

const CASE_STUDIES = [
  {
    industry: "B2B SaaS",
    client: "CloudFlow Analytics",
    beforeCvr: "1.4%",
    afterCvr: "3.6%",
    savedValue: 5100,
    vague: "Improve your hero section and reduce friction on signup.",
    fix: "Moved the primary trial CTA above the fold and cut the signup form from 9 fields to 3.",
  },
  {
    industry: "E-Commerce",
    client: "Veloce Running Gear",
    beforeCvr: "1.1%",
    afterCvr: "2.7%",
    savedValue: 6400,
    vague: "Make your product page faster and build more buyer trust.",
    fix: "Cut hero media load time from 4.8s to 1.3s and placed shipping and return terms beside Add to Cart.",
  },
  {
    industry: "B2B Agency",
    client: "Northstar Digital",
    beforeCvr: "1.25%",
    afterCvr: "4.1%",
    savedValue: 3090,
    vague: "Clarify your messaging and add more social proof.",
    fix: "Replaced a passive portfolio headline with a clear service offer and added attributed client quotes.",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Enter your funnel numbers",
    description:
      "Drop in your landing page URL, monthly ad spend, visitors, conversions, and industry. No ad-account OAuth or tracking pixels.",
  },
  {
    step: "02",
    title: "Live 3-tier page capture",
    description:
      "LeakCheck visits your live URL, dismisses cookie banners, measures load time, inventories CRO sections, and captures a desktop screenshot.",
  },
  {
    step: "03",
    title: "Deterministic Python math",
    description:
      "Pure Python computes your CPA, CVR gap, and monthly ad-spend leak. The language model never invents or guesses financial figures.",
  },
  {
    step: "04",
    title: "Multimodal visual audit",
    description:
      "Gemini inspects your screenshot and pruned copy side by side, tying every high, medium, and low flaw to visible evidence.",
  },
  {
    step: "05",
    title: "Closed-book ROI consultant",
    description:
      "Ask follow-up questions or test what-if conversion lifts in chat. Every projection calls a deterministic simulation tool.",
  },
  {
    step: "06",
    title: "No accounts, zero site access",
    description:
      "Read-only external inspection. Your CMS, ad accounts, and site code stay completely untouched and private.",
  },
];

const FAQ_ITEMS = [
  {
    q: "How is LeakCheck different from asking a generic AI chatbot?",
    a: "Generic chatbots guess without seeing your live layout or running verified math. LeakCheck scrapes your actual page, captures a desktop screenshot, computes CPA and wasted ad spend deterministically in Python, and binds its Q&A consultant strictly to your generated report.",
  },
  {
    q: "Do I need to install a script or connect my Google or Meta Ads account?",
    a: "No. Nothing to install, no OAuth logins, and no CMS access. Paste your public landing page URL and enter your monthly spend, visitors, and conversions.",
  },
  {
    q: "What if my website blocks automated scrapers?",
    a: "LeakCheck runs a 3-tier fallback pipeline (Playwright, Jina Reader with serverless screenshot, and HTTPX) and lets you attach a manual screenshot in Advanced Options so anti-bot walls do not stop your audit.",
  },
  {
    q: "How does the closed-book what-if consultant work?",
    a: "The consultant reads only your active audit report. If you ask an out-of-scope question, a fast decision gate refuses instead of guessing. When you ask a what-if question like 'What if CVR reaches 3%?', it invokes a Python math tool for exact savings.",
  },
];

const TECH_STACK = [
  { label: "Frontend", value: "Next.js 16 · TypeScript · Tailwind CSS · GSAP" },
  {
    label: "Backend and AI",
    value: "Python · FastAPI · Pydantic v2 · Gemini 3.5 Flash Lite + Decision 2",
  },
  { label: "Scraping and media", value: "Playwright · Jina Reader · HTTPX · BeautifulSoup4 · Pillow" },
  { label: "Deployment", value: "Vercel (Frontend and Serverless API)" },
];

const DIAGRAM_NODES = [
  { label: "Live Screenshot", pos: "top-2 left-1/2 -translate-x-1/2", dot: "bg-[#10B981]", float: "lc-float-a" },
  { label: "Funnel Math", pos: "top-[24%] right-1 sm:right-2", dot: "bg-[#F97316]", float: "lc-float-b" },
  { label: "Social Proof", pos: "bottom-[24%] right-0 sm:right-1", dot: "bg-[#F59E0B]", float: "lc-float-a" },
  { label: "What-If AI", pos: "bottom-2 left-1/2 -translate-x-1/2", dot: "bg-[#F97316]", float: "lc-float-b" },
  { label: "Load Speed", pos: "bottom-[24%] left-0 sm:left-1", dot: "bg-[#10B981]", float: "lc-float-a" },
  { label: "Copy and CTA", pos: "top-[24%] left-1 sm:left-2", dot: "bg-[#059669]", float: "lc-float-b" },
];

export function HomeSections() {
  const scopeRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.from(".gsap-hero-pill", { y: 12, opacity: 0, duration: 0.35 })
        .from(".gsap-hero-title", { y: 22, opacity: 0, duration: 0.5 }, "-=0.2")
        .from(".gsap-hero-sub", { y: 14, opacity: 0, duration: 0.4 }, "-=0.28")
        .from(".gsap-hero-cta", { y: 12, opacity: 0, duration: 0.38 }, "-=0.22")
        .from(".gsap-hero-diagram", { scale: 0.94, opacity: 0, duration: 0.5 }, "-=0.4")
        .from(".gsap-hero-card", { y: 18, opacity: 0, duration: 0.4, stagger: 0.08 }, "-=0.2");

      const sections = gsap.utils.toArray<HTMLElement>(".gsap-scroll-section");
      sections.forEach((sec) => {
        const items = sec.querySelectorAll(".gsap-scroll-item");
        gsap.from(items.length > 0 ? items : sec, {
          y: 20,
          opacity: 0,
          duration: 0.5,
          stagger: 0.06,
          ease: "power3.out",
          scrollTrigger: {
            trigger: sec,
            start: "top 88%",
            once: true,
          },
        });
      });

      const counters = gsap.utils.toArray<HTMLElement>(".gsap-savings-counter");
      counters.forEach((el) => {
        const target = Number(el.dataset.target || "0");
        const counterObj = { val: 0 };
        gsap.to(counterObj, {
          val: target,
          duration: 1.05,
          ease: "power2.out",
          scrollTrigger: {
            trigger: el,
            start: "top 90%",
            once: true,
          },
          onUpdate: () => {
            el.textContent = `$${Math.round(counterObj.val).toLocaleString("en-US")}/mo saved`;
          },
        });
      });
    }, scopeRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={scopeRef} className="space-y-20 pb-16">
      {/* 1. TAGLINE HERO + HEXAGONAL DIAGRAM + OVERLAPPING CARDS */}
      <section className="pt-2">
        <div className="lc-card-shadow relative overflow-hidden rounded-[24px] border border-[#059669]/15 bg-gradient-to-br from-[#ECFDF5]/95 via-white to-[#FFF7ED]/95 px-6 pt-8 pb-20 sm:px-10 sm:pt-12 sm:pb-24 lg:px-14 dark:border-slate-800/90 dark:from-[#06231B]/92 dark:via-[#0B1220]/95 dark:to-[#221107]/92">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 right-1/4 h-[140%] w-64 rotate-18 bg-gradient-to-b from-white/60 via-[#10B981]/10 to-transparent blur-2xl dark:from-[#10B981]/10 dark:via-[#F97316]/8"
          />

          <div className="relative grid items-center gap-10 lg:grid-cols-12 lg:gap-8">
            <div className="space-y-5 lg:col-span-7">
              <div className="gsap-hero-pill inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/95 px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-slate-700 shadow-xs dark:border-slate-700/80 dark:bg-slate-900/90 dark:text-slate-200">
                <span className="h-2 w-2 rounded-full bg-[#10B981]" aria-hidden="true" />
                Ad-Spend Math &amp; Live Page Audit
              </div>

              <h1 className="gsap-hero-title text-balance text-3xl font-extrabold leading-[1.04] tracking-[-0.035em] text-slate-950 dark:text-white sm:text-5xl lg:text-[52px]">
                Stop guessing why traffic leaks.
                <span className="mt-1 block text-[#F97316]">Know what to fix first.</span>
              </h1>

              <p className="gsap-hero-sub max-w-xl text-base leading-[1.6] text-slate-600 dark:text-slate-300 sm:text-[17px]">
                LeakCheck pairs deterministic Python funnel math with live visual landing-page
                inspection. See your exact monthly wasted ad spend, evidence-backed conversion
                flaws, and test what-if ROI scenarios in seconds.
              </p>

              <div className="gsap-hero-cta flex flex-wrap items-center gap-4 pt-1">
                <Link
                  href="/audit"
                  className="lc-orange-glow inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#F97316] px-6 py-3 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#EA580C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] focus-visible:ring-offset-2"
                >
                  Analyze my website
                </Link>
                <Link
                  href="/how-it-works"
                  className="group inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-slate-900 transition hover:text-[#059669] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] dark:text-slate-100 dark:hover:text-[#34D399]"
                >
                  See how it works
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>

              <p className="gsap-hero-cta text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Nothing to install and no ad-account logins.
                <br className="hidden sm:inline" /> Python computes the funnel math. Gemini audits
                the live page.
              </p>
            </div>

            <div className="gsap-hero-diagram relative mx-auto flex h-[280px] w-full max-w-[380px] items-center justify-center sm:h-[320px] lg:col-span-5">
              <svg
                viewBox="0 0 320 320"
                aria-hidden="true"
                className="h-[240px] w-[240px] text-slate-300/80 dark:text-slate-700/80 sm:h-[270px] sm:w-[270px]"
              >
                <polygon
                  points="160,24 278,92 278,228 160,296 42,228 42,92"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.25"
                />
                <polygon
                  points="160,68 240,114 240,206 160,252 80,206 80,114"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                <polygon
                  points="160,112 202,136 202,184 160,208 118,184 118,136"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1"
                />
                <line x1="160" y1="24" x2="160" y2="296" stroke="currentColor" strokeWidth="1" />
                <line x1="42" y1="92" x2="278" y2="228" stroke="currentColor" strokeWidth="1" />
                <line x1="278" y1="92" x2="42" y2="228" stroke="currentColor" strokeWidth="1" />
              </svg>

              <div className="absolute flex h-14 w-14 items-center justify-center rounded-full border border-[#10B981]/30 bg-white shadow-[0_8px_30px_rgba(16,185,129,0.28)] dark:border-[#10B981]/40 dark:bg-slate-900">
                <Sparkles className="h-6 w-6 text-[#F97316]" aria-hidden="true" />
              </div>

              {DIAGRAM_NODES.map((node) => (
                <div
                  key={node.label}
                  className={`absolute ${node.pos} ${node.float} inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-[0_6px_20px_-6px_rgba(15,23,42,0.18)] dark:border-slate-700/90 dark:bg-slate-900/95 dark:text-slate-100`}
                >
                  <span className={`h-2 w-2 rounded-full ${node.dot}`} aria-hidden="true" />
                  {node.label}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Overlapping 2-pillar cards */}
        <div className="relative z-10 mx-auto -mt-12 grid max-w-4xl gap-4 px-2 sm:grid-cols-2 sm:px-6">
          <Link
            href="/audit"
            className="gsap-hero-card lc-card-shadow group rounded-2xl border border-slate-200/90 bg-white p-5 transition duration-200 hover:-translate-y-0.5 hover:border-[#10B981] dark:border-slate-800 dark:bg-slate-900 dark:hover:border-[#10B981]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#059669] dark:text-[#34D399]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" aria-hidden="true" />
                Deterministic Math
              </span>
              <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#059669] dark:bg-emerald-950/80 dark:text-[#34D399]">
                Python Engine
              </span>
            </div>
            <h2 className="mt-2 text-base font-bold tracking-tight text-slate-900 group-hover:text-[#059669] dark:text-white dark:group-hover:text-[#34D399]">
              Exact ad-spend leak
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Calculates CPA, conversion rate, industry benchmark gap, and monthly wasted spend in
              Python. The AI never estimates your numbers.
            </p>
          </Link>

          <Link
            href="/audit"
            className="gsap-hero-card lc-card-shadow group rounded-2xl border border-slate-200/90 bg-white p-5 transition duration-200 hover:-translate-y-0.5 hover:border-[#F97316] dark:border-slate-800 dark:bg-slate-900 dark:hover:border-[#F97316]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#EA580C] dark:text-[#FB923C]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#F97316]" aria-hidden="true" />
                What Buyers See
              </span>
              <span className="rounded-full bg-[#FFF7ED] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#EA580C] dark:bg-orange-950/70 dark:text-[#FB923C]">
                Free Report
              </span>
            </div>
            <h2 className="mt-2 text-base font-bold tracking-tight text-slate-900 group-hover:text-[#EA580C] dark:text-white dark:group-hover:text-[#FB923C]">
              Live visual and copy audit
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Inspects your live screenshot and page copy side by side. Every finding cites visible
              page evidence and includes a specific fix.
            </p>
          </Link>
        </div>
      </section>

      {/* 2. WHAT IT DOES (5 CHECKS) */}
      <section aria-labelledby="five-checks-heading" className="gsap-scroll-section space-y-8">
        <div className="gsap-scroll-item space-y-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#059669] shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-[#34D399]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" aria-hidden="true" />
            What it does
          </span>
          <h2
            id="five-checks-heading"
            className="text-3xl font-extrabold tracking-[-0.03em] text-slate-950 dark:text-white sm:text-4xl"
          >
            5 checks. <span className="text-[#F97316]">One complete audit.</span>
          </h2>
          <p className="max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
            LeakCheck inspects the 5 areas that decide whether paid visitors trust your offer and
            convert. Every finding arrives with visible page evidence.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {FIVE_CHECKS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className={`gsap-scroll-item lc-card-shadow flex flex-col justify-between rounded-2xl border p-5 transition duration-200 hover:-translate-y-0.5 ${
                  item.edge
                    ? "border-[#10B981]/60 bg-white dark:border-[#10B981]/50 dark:bg-slate-900"
                    : "border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${item.tint}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    {item.edge && (
                      <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#059669] dark:bg-emerald-950 dark:text-[#34D399]">
                        Our Edge
                      </span>
                    )}
                  </div>
                  <h3 className="mt-4 text-sm font-bold tracking-tight text-slate-950 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. WHAT IT PROVIDES (DELIVERABLES) */}
      <section
        aria-labelledby="what-it-provides-heading"
        className="gsap-scroll-section rounded-[24px] border border-[#059669]/15 bg-gradient-to-br from-[#ECFDF5]/70 via-white to-[#FFF7ED]/70 p-6 sm:p-10 dark:border-slate-800 dark:from-[#062119]/80 dark:via-[#0B1220] dark:to-[#211007]/80"
      >
        <div className="gsap-scroll-item space-y-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#EA580C] shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-[#FB923C]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#F97316]" aria-hidden="true" />
            What it provides
          </span>
          <h2
            id="what-it-provides-heading"
            className="text-3xl font-extrabold tracking-[-0.03em] text-slate-950 dark:text-white sm:text-4xl"
          >
            A full report. <span className="text-[#059669] dark:text-[#34D399]">Not a vague score.</span>
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
            Every run outputs three concrete deliverables you can act on immediately.
          </p>
        </div>

        <div className="mt-8 grid gap-4 lg:grid-cols-3">
          {WHAT_IT_PROVIDES.map((card) => (
            <div
              key={card.title}
              className="gsap-scroll-item lc-card-shadow rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
            >
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#F97316]">
                {card.badge}
              </span>
              <h3 className="mt-2 text-base font-bold tracking-tight text-slate-950 dark:text-white">
                {card.title}
              </h3>
              <ul className="mt-4 space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
                {card.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-2">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#059669] dark:text-[#34D399]"
                      aria-hidden="true"
                    />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* 4. SAMPLE AUDIT OUTCOMES */}
      <section aria-labelledby="outcomes-heading" className="gsap-scroll-section space-y-8">
        <div className="gsap-scroll-item space-y-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#059669] shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-[#34D399]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" aria-hidden="true" />
            Sample outcomes
          </span>
          <h2
            id="outcomes-heading"
            className="text-3xl font-extrabold tracking-[-0.03em] text-slate-950 dark:text-white sm:text-4xl"
          >
            Clear fixes, <span className="text-[#F97316]">not vague advice.</span>
          </h2>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {CASE_STUDIES.map((cs) => (
            <article
              key={cs.client}
              className="gsap-scroll-item lc-card-shadow flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                      {cs.client}
                    </h3>
                    <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      {cs.industry}
                    </p>
                  </div>
                  <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#059669] dark:bg-emerald-950 dark:text-[#34D399]">
                    {cs.beforeCvr} to {cs.afterCvr}
                  </span>
                </div>

                <div className="space-y-2.5 text-xs">
                  <div className="flex items-start gap-2 rounded-xl bg-red-50/70 px-3 py-2 text-slate-600 line-through dark:bg-red-950/25 dark:text-slate-400">
                    <span className="font-mono font-bold text-red-500 no-underline">×</span>
                    <span>{cs.vague}</span>
                  </div>
                  <div className="flex items-start gap-2 rounded-xl bg-[#ECFDF5]/80 px-3 py-2.5 font-medium text-slate-800 dark:bg-emerald-950/40 dark:text-slate-100">
                    <span className="font-mono font-bold text-[#059669] dark:text-[#34D399]">✓</span>
                    <span>{cs.fix}</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Projected recovery
                </span>
                <span
                  data-target={cs.savedValue}
                  className="gsap-savings-counter font-mono text-sm font-extrabold tabular-nums text-[#F97316]"
                >
                  ${cs.savedValue.toLocaleString("en-US")}/mo saved
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 5. FINAL DARK CTA BANNER */}
      <section className="gsap-scroll-section relative overflow-hidden rounded-[24px] border border-slate-800 bg-gradient-to-br from-[#060B14] via-[#0B1726] to-[#06281E] px-6 py-12 text-center text-white shadow-[0_20px_50px_-18px_rgba(6,11,20,0.65)] sm:px-12 sm:py-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 right-1/4 h-72 w-72 rounded-full bg-[#F97316]/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-[#10B981]/15 blur-3xl"
        />
        <div className="relative mx-auto max-w-2xl space-y-4">
          <h2 className="text-3xl font-extrabold tracking-[-0.03em] sm:text-4xl">
            Start with the <span className="text-[#F97316]">free audit.</span>
          </h2>
          <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
            No credit card. Under 10 seconds to calculate your ad-spend leak and pinpoint the exact
            conversion fixes to ship first.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/audit"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-white px-6 py-3 text-sm font-semibold text-slate-950 transition hover:-translate-y-0.5 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
            >
              Open audit calculator
            </Link>
            <Link
              href="/how-it-works"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-slate-600/80 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition hover:border-[#10B981] hover:bg-[#10B981]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
            >
              Review the method
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export function HowItWorksSections() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [openFaq, setOpenFaq] = useState<number>(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const sections = gsap.utils.toArray<HTMLElement>(".gsap-scroll-section");
      sections.forEach((sec) => {
        const items = sec.querySelectorAll(".gsap-scroll-item");
        gsap.from(items.length > 0 ? items : sec, {
          y: 20,
          opacity: 0,
          duration: 0.5,
          stagger: 0.06,
          ease: "power3.out",
          scrollTrigger: {
            trigger: sec,
            start: "top 88%",
            once: true,
          },
        });
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={containerRef} className="space-y-16 pt-2 pb-16">
      {/* 6-STEP METHOD */}
      <section
        aria-labelledby="how-it-works-heading"
        className="gsap-scroll-section rounded-[24px] border border-[#059669]/15 bg-gradient-to-br from-[#ECFDF5]/80 via-white to-[#FFF7ED]/80 p-6 sm:p-10 dark:border-slate-800 dark:from-[#062119]/80 dark:via-[#0B1220] dark:to-[#211007]/80"
      >
        <div className="gsap-scroll-item space-y-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#EA580C] shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-[#FB923C]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#F97316]" aria-hidden="true" />
            How it works
          </span>
          <h1
            id="how-it-works-heading"
            className="text-3xl font-extrabold tracking-[-0.03em] text-slate-950 dark:text-white sm:text-5xl"
          >
            Not a guess. <span className="text-[#059669] dark:text-[#34D399]">A method.</span>
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
            Most analytics tools drown you in charts while generic AI chatbots invent advice.
            LeakCheck separates deterministic Python math from multimodal UX inspection.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {HOW_IT_WORKS.map((item) => (
            <div
              key={item.step}
              className="gsap-scroll-item lc-card-shadow rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <span className="font-mono text-xs font-bold text-[#F97316]">{item.step}</span>
              <h2 className="mt-2 text-sm font-bold tracking-tight text-slate-950 dark:text-white">
                {item.title}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ ACCORDION */}
      <section aria-labelledby="faq-heading" className="gsap-scroll-section grid gap-8 lg:grid-cols-12">
        <div className="gsap-scroll-item space-y-3 lg:col-span-4">
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-slate-700 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <span className="h-1.5 w-1.5 rounded-full bg-[#F97316]" aria-hidden="true" />
            Questions
          </span>
          <h2
            id="faq-heading"
            className="text-3xl font-extrabold tracking-[-0.03em] text-slate-950 dark:text-white"
          >
            Frequently asked.
          </h2>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Direct answers on scraping, funnel math, and closed-book chat.
          </p>
        </div>

        <div className="space-y-3 lg:col-span-8">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={item.q}
                className={`gsap-scroll-item lc-card-shadow overflow-hidden rounded-2xl border bg-white transition dark:bg-slate-900 ${
                  isOpen
                    ? "border-slate-200 border-l-4 border-l-[#F97316] dark:border-slate-700 dark:border-l-[#F97316]"
                    : "border-slate-200/90 dark:border-slate-800"
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  className="flex min-h-[52px] w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-slate-900 transition hover:text-[#059669] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F97316] dark:text-slate-100 dark:hover:text-[#34D399]"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                      isOpen ? "rotate-180 text-[#F97316]" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* TECH STACK + CTA BANNER */}
      <section className="gsap-scroll-section relative overflow-hidden rounded-[24px] border border-slate-800 bg-gradient-to-br from-[#060B14] via-[#0B1726] to-[#06281E] px-6 py-12 text-center text-white shadow-[0_20px_50px_-18px_rgba(6,11,20,0.65)] sm:px-12 sm:py-16">
        <div className="relative mx-auto max-w-2xl space-y-4">
          <h2 className="text-3xl font-extrabold tracking-[-0.03em] sm:text-4xl">
            Ready to test <span className="text-[#F97316]">your page?</span>
          </h2>
          <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
            Run a live audit on any landing page or try one of the 3 sample audits on the calculator
            page.
          </p>
          <div className="pt-2">
            <Link
              href="/audit"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-white px-6 py-3 text-sm font-semibold text-slate-950 transition hover:-translate-y-0.5 hover:bg-slate-100"
            >
              Go to audit calculator
            </Link>
          </div>
        </div>

        <div className="relative mx-auto mt-10 grid max-w-4xl gap-3 border-t border-slate-800/90 pt-8 text-left sm:grid-cols-2 lg:grid-cols-4">
          {TECH_STACK.map((row) => (
            <div key={row.label} className="space-y-1">
              <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#34D399]">
                <Gauge className="h-3 w-3" aria-hidden="true" />
                {row.label}
              </div>
              <p className="font-mono text-[11px] leading-relaxed text-slate-300">{row.value}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
