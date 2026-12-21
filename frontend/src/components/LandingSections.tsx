"use client";

import { useEffect, useRef, type MouseEvent } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDown } from "lucide-react";

const CASE_STUDIES = [
  {
    industry: "B2B SaaS",
    client: "CloudFlow Analytics",
    beforeCvr: "1.4%",
    afterCvr: "3.6%",
    savedValue: 5100,
    topFix: "Moved the primary trial CTA above the fold and cut the signup form from 9 fields to 3.",
  },
  {
    industry: "E-Commerce",
    client: "Veloce Running Gear",
    beforeCvr: "1.1%",
    afterCvr: "2.7%",
    savedValue: 6400,
    topFix:
      "Cut hero media load time from 4.8s to 1.3s and placed shipping and return terms beside Add to Cart.",
  },
  {
    industry: "B2B Agency",
    client: "Northstar Digital",
    beforeCvr: "1.25%",
    afterCvr: "4.1%",
    savedValue: 3090,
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
  { label: "Frontend", value: "Next.js, TypeScript, Tailwind CSS, GSAP" },
  {
    label: "Backend & AI",
    value: "Python, FastAPI, Pydantic v2, Google GenAI (Gemini 3.5 Flash Lite + Decision 2)",
  },
  { label: "Scraping & Media", value: "Playwright, Jina Reader, HTTPX, BeautifulSoup4, Pillow" },
  { label: "Deployment", value: "Vercel (Frontend & Serverless Backend)" },
];

const SECTION_NAV = [
  { label: "Audit Calculator", href: "#auditor-calculator", primary: true },
  { label: "Why This Tool", href: "#why-this-tool", primary: false },
  { label: "How It Works", href: "#how-it-works", primary: false },
  { label: "Core Principles", href: "#core-principles", primary: false },
  { label: "Case Studies", href: "#case-studies", primary: false },
  { label: "Tech Stack", href: "#tech-stack", primary: false },
];

function handleMagneticMove(e: MouseEvent<HTMLAnchorElement>) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  const relX = (e.clientX - rect.left - rect.width / 2) * 0.22;
  const relY = (e.clientY - rect.top - rect.height / 2) * 0.28;
  gsap.to(el, { x: relX, y: relY, duration: 0.25, ease: "power2.out", overwrite: "auto" });
}

function handleMagneticLeave(e: MouseEvent<HTMLAnchorElement>) {
  gsap.to(e.currentTarget, {
    x: 0,
    y: 0,
    duration: 0.55,
    ease: "elastic.out(1, 0.45)",
    overwrite: "auto",
  });
}

export function HeroAndAboutIntro() {
  const scopeRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.from(".gsap-hero-title", { y: 28, opacity: 0, duration: 0.65 })
        .from(".gsap-hero-sub", { y: 18, opacity: 0, duration: 0.5 }, "-=0.38")
        .from(".gsap-nav-btn", { y: 14, opacity: 0, scale: 0.94, duration: 0.4, stagger: 0.055 }, "-=0.3")
        .from(".gsap-why-block", { y: 20, opacity: 0, duration: 0.55 }, "-=0.2");
    }, scopeRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="about"
      ref={scopeRef}
      className="text-readability-glow mx-auto max-w-4xl scroll-mt-20 space-y-12 py-4 sm:py-8"
    >
      {/* Hero */}
      <div className="space-y-5 text-center">
        <h1 className="gsap-hero-title text-3xl font-extrabold uppercase tracking-tight text-[#F97316] drop-shadow-[0_1px_0_rgba(255,255,255,0.9)] dark:drop-shadow-[0_2px_10px_rgba(249,115,22,0.35)] sm:text-5xl lg:leading-[1.1]">
          Stop Guessing Why Your Paid Traffic Isn&apos;t Converting.
        </h1>

        <p className="gsap-hero-sub mx-auto max-w-2xl text-sm font-semibold leading-relaxed text-slate-900 drop-shadow-[0_1px_0_rgba(255,255,255,0.85)] dark:text-slate-100 dark:drop-shadow-none sm:text-base">
          An AI conversion and ad-spend auditor that pairs exact funnel math with live visual page
          inspection. Get evidence-backed diagnostics and a closed-book consultant grounded strictly
          in your report.
        </p>

        <div className="gsap-hero-sub flex flex-wrap items-center justify-center gap-x-8 gap-y-2 pt-1 font-mono text-xs font-bold text-[#064E3B] dark:text-[#34D399]">
          <span>3-Tier Live Scraper</span>
          <span>Pure Python ROI Math</span>
          <span>Closed-Book AI Chat</span>
        </div>

        <nav
          aria-label="Jump to section"
          className="flex flex-wrap items-center justify-center gap-2 pt-2"
        >
          {SECTION_NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onMouseMove={handleMagneticMove}
              onMouseLeave={handleMagneticLeave}
              className={
                item.primary
                  ? "gsap-nav-btn inline-flex items-center gap-1.5 rounded-lg bg-[#F97316] px-4 py-2 text-xs font-bold text-white shadow-[0_8px_20px_rgba(249,115,22,0.30)] transition-colors hover:bg-[#EA580C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] focus-visible:ring-offset-2"
                  : "gsap-nav-btn inline-flex items-center rounded-lg border border-[#064E3B]/25 bg-white/85 px-3.5 py-2 text-xs font-bold text-[#064E3B] shadow-xs backdrop-blur-xs transition-colors hover:border-[#F97316] hover:bg-[#F97316] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] dark:border-[#10B981]/35 dark:bg-slate-900/85 dark:text-[#34D399] dark:hover:border-[#F97316] dark:hover:bg-[#F97316] dark:hover:text-white"
              }
            >
              {item.label}
              {item.primary && <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />}
            </a>
          ))}
        </nav>
      </div>

      {/* Why This Tool Exists — Completely Frameless, Centered */}
      <div
        id="why-this-tool"
        className="gsap-why-block mx-auto max-w-2xl scroll-mt-10 space-y-3 py-2 text-center"
      >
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
    </section>
  );
}

export function BelowCalculatorSections() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      // Stagger each section's items cleanly as the user scrolls
      const sections = gsap.utils.toArray<HTMLElement>(".gsap-scroll-section");
      sections.forEach((sec) => {
        const items = sec.querySelectorAll(".gsap-scroll-item");
        gsap.from(items.length > 0 ? items : sec, {
          y: 26,
          opacity: 0,
          duration: 0.6,
          stagger: 0.08,
          ease: "power3.out",
          scrollTrigger: {
            trigger: sec,
            start: "top 86%",
            once: true,
          },
        });
      });

      // Count up monthly savings numbers in Sample Audit Outcomes on scroll
      const counters = gsap.utils.toArray<HTMLElement>(".gsap-savings-counter");
      counters.forEach((el) => {
        const target = Number(el.dataset.target || "0");
        const counterObj = { val: 0 };
        gsap.to(counterObj, {
          val: target,
          duration: 1.15,
          ease: "power2.out",
          scrollTrigger: {
            trigger: el,
            start: "top 88%",
            once: true,
          },
          onUpdate: () => {
            el.textContent = `$${Math.round(counterObj.val).toLocaleString("en-US")}/mo saved`;
          },
        });
      });
    }, containerRef);

    // Refresh ScrollTrigger positions when async presets load and shift layout height
    const ro = new ResizeObserver(() => {
      ScrollTrigger.refresh();
    });
    if (document.body) {
      ro.observe(document.body);
    }

    return () => {
      ro.disconnect();
      ctx.revert();
    };
  }, []);

  return (
    <div ref={containerRef} className="text-readability-glow space-y-16 pt-12">
      {/* HOW IT WORKS — Frameless Numbered List */}
      <section
        id="how-it-works"
        aria-labelledby="how-it-works-heading"
        className="gsap-scroll-section scroll-mt-10 space-y-5"
      >
        <h2
          id="how-it-works-heading"
          className="gsap-scroll-item text-center text-xl font-extrabold uppercase tracking-tight text-[#064E3B] drop-shadow-[0_1px_0_rgba(255,255,255,0.95)] dark:text-[#34D399] dark:drop-shadow-none sm:text-2xl"
        >
          How it works
        </h2>

        <ol className="space-y-5">
          {HOW_IT_WORKS.map((item) => (
            <li
              key={item.step}
              className="gsap-scroll-item pop-hover grid gap-2 sm:grid-cols-12 sm:gap-6"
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
            </li>
          ))}
        </ol>
      </section>

      {/* CORE PRINCIPLES — Frameless 2x2 Typographic Grid */}
      <section
        id="core-principles"
        aria-labelledby="core-principles-heading"
        className="gsap-scroll-section scroll-mt-10 space-y-6"
      >
        <h2
          id="core-principles-heading"
          className="gsap-scroll-item text-center text-xl font-extrabold uppercase tracking-tight text-[#064E3B] drop-shadow-[0_1px_0_rgba(255,255,255,0.95)] dark:text-[#34D399] dark:drop-shadow-none sm:text-2xl"
        >
          Core principles
        </h2>

        <div className="grid gap-6 sm:grid-cols-2">
          {CORE_PRINCIPLES.map((principle) => (
            <div key={principle.title} className="gsap-scroll-item pop-hover">
              <h3 className="text-sm font-extrabold text-[#064E3B] drop-shadow-[0_1px_0_rgba(255,255,255,0.85)] dark:text-emerald-200 dark:drop-shadow-none">
                {principle.title}
              </h3>
              <p className="mt-1.5 text-xs font-medium leading-relaxed text-slate-900 drop-shadow-[0_1px_0_rgba(255,255,255,0.85)] dark:text-slate-200 dark:drop-shadow-none sm:text-sm">
                {principle.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* CASE STUDIES — Frameless Rows with GSAP Savings Count-Up */}
      <section
        id="case-studies"
        aria-labelledby="case-studies-heading"
        className="gsap-scroll-section scroll-mt-10 space-y-5"
      >
        <h2
          id="case-studies-heading"
          className="gsap-scroll-item text-center text-xl font-extrabold uppercase tracking-tight text-[#064E3B] drop-shadow-[0_1px_0_rgba(255,255,255,0.95)] dark:text-[#34D399] dark:drop-shadow-none sm:text-2xl"
        >
          Sample audit outcomes
        </h2>

        <div className="space-y-6">
          {CASE_STUDIES.map((cs) => (
            <article
              key={cs.client}
              className="gsap-scroll-item pop-hover grid gap-3 sm:grid-cols-12 sm:items-center sm:gap-6"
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
                <span
                  data-target={cs.savedValue}
                  className="gsap-savings-counter font-mono text-sm font-extrabold tabular-nums text-[#F97316]"
                >
                  ${cs.savedValue.toLocaleString("en-US")}/mo saved
                </span>
                <span className="font-mono text-xs font-bold tabular-nums text-[#064E3B] dark:text-[#34D399]">
                  {cs.beforeCvr} to {cs.afterCvr} CVR
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ENGINEERING PORTFOLIO & TECH STACK — Frameless Ledger */}
      <section
        id="tech-stack"
        aria-labelledby="portfolio-heading"
        className="gsap-scroll-section scroll-mt-10 space-y-5"
      >
        <div className="gsap-scroll-item mx-auto max-w-2xl space-y-2 text-center">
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
        </div>

        <dl className="space-y-3">
          {TECH_STACK.map((row) => (
            <div
              key={row.label}
              className="gsap-scroll-item grid gap-1 text-xs sm:grid-cols-12 sm:items-baseline sm:gap-4 sm:text-sm"
            >
              <dt className="font-extrabold text-[#064E3B] dark:text-[#34D399] sm:col-span-3">
                {row.label}
              </dt>
              <dd className="font-mono font-semibold text-slate-900 dark:text-slate-200 sm:col-span-9">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Website Footer & Disclaimer */}
      <footer className="border-t border-[#064E3B]/15 pt-8 pb-6 dark:border-slate-800">
        <div className="grid gap-6 text-xs sm:grid-cols-12">
          <div className="space-y-1.5 sm:col-span-5">
            <div className="text-sm font-extrabold tracking-tight text-[#064E3B] dark:text-[#34D399]">
              LEAKCHECK
            </div>
            <p className="font-medium leading-relaxed text-slate-800 dark:text-slate-400">
              Autonomous landing-page conversion and ad-spend auditor combining deterministic funnel
              math, live scraping, and closed-book AI Q&amp;A.
            </p>
          </div>

          <div className="space-y-1.5 sm:col-span-3">
            <div className="font-bold text-[#064E3B] dark:text-[#34D399]">Sections</div>
            <ul className="space-y-1 font-semibold text-slate-800 dark:text-slate-300">
              <li>
                <a href="#about" className="hover:text-[#F97316]">
                  About
                </a>
              </li>
              <li>
                <a href="#auditor-calculator" className="hover:text-[#F97316]">
                  Audit Calculator
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-[#F97316]">
                  How It Works
                </a>
              </li>
              <li>
                <a href="#case-studies" className="hover:text-[#F97316]">
                  Case Studies
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-1.5 sm:col-span-4">
            <div className="font-bold text-[#064E3B] dark:text-[#34D399]">Note for Users</div>
            <p className="font-medium leading-relaxed text-slate-800 dark:text-slate-400">
              LeakCheck provides automated diagnostics and financial estimates based on your inputs
              and general industry baselines. It does not edit your website or replace professional
              advice.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
