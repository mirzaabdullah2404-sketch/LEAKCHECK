"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Layers, Sparkles, Star } from "lucide-react";

type SlideIndex = 0 | 1 | 2;

const STAGES: {
  id: SlideIndex;
  pill: string;
  eyebrow: string;
  brand: string;
  titleTop: string;
  titleBottom: string;
  caption: string;
  leftStat: string;
  rightStat: string;
  topRightMetric: string;
}[] = [
  {
    id: 0,
    pill: "Calculator",
    eyebrow: "Step 01 · Input",
    brand: "LeakCheck",
    titleTop: "Enter your",
    titleBottom: "funnel math",
    caption: "URL, monthly ad spend, visitors, and conversions",
    leftStat: "$12,000/mo",
    rightStat: "1.2% CVR",
    topRightMetric: "3.0% target",
  },
  {
    id: 1,
    pill: "Audit",
    eyebrow: "Step 02 · Live capture",
    brand: "linear.app",
    titleTop: "Inspect the",
    titleBottom: "live page",
    caption: "Desktop screenshot and copy checked side by side",
    leftStat: "5 checks",
    rightStat: "4.2s scan",
    topRightMetric: "Live DOM",
  },
  {
    id: 2,
    pill: "Report",
    eyebrow: "Step 03 · Action plan",
    brand: "linear.app",
    titleTop: "Ship the",
    titleBottom: "top fixes",
    caption: "Prioritized flaws with deterministic what-if ROI",
    leftStat: "+$3,400/mo",
    rightStat: "48/100",
    topRightMetric: "3 fixes",
  },
];

const HOLD_MS = 3000;

function getCircularCardClass(idx: SlideIndex, active: SlideIndex): string {
  if (idx === active) {
    return "z-20 opacity-100 pointer-events-auto [transform:rotate(0deg)_scale(1)]";
  }
  const prev = ((active + 2) % 3) as SlideIndex;
  if (idx === prev) {
    // Exits smoothly along the circular arc to the left
    return "z-10 opacity-0 pointer-events-none [transform:rotate(-24deg)_scale(0.92)]";
  }
  // Waits along the circular arc on the right to sweep up next
  return "z-0 opacity-0 pointer-events-none [transform:rotate(24deg)_scale(0.92)]";
}

export function HeroAuditScanner() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [slide, setSlide] = useState<SlideIndex>(0);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => setInView(Boolean(entries[0]?.isIntersecting)),
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!inView) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setSlide((prev) => ((prev + 1) % 3) as SlideIndex);
    }, HOLD_MS);

    return () => window.clearInterval(timer);
  }, [inView]);

  return (
    <div ref={rootRef} className="mx-auto flex w-full max-w-[360px] flex-col items-center gap-3">
      {/* Circular-Arc Full-Screen Stage */}
      <div className="relative h-[430px] w-full overflow-hidden py-2">
        {STAGES.map((stage) => {
          const isCurrent = slide === stage.id;
          return (
            <div
              key={stage.id}
              aria-hidden={!isCurrent}
              style={{
                transformOrigin: "50% 185%",
                transition:
                  "transform 620ms var(--ease-out), opacity 420ms var(--ease-out)",
              }}
              className={`lc-slide-track absolute inset-x-1 top-2 bottom-2 flex flex-col justify-between overflow-hidden rounded-[26px] border border-slate-200/90 bg-white px-5 py-4 shadow-[0_20px_50px_-18px_rgba(15,23,42,0.16)] will-change-transform dark:border-slate-700/80 dark:bg-slate-900 dark:shadow-[0_24px_54px_-16px_rgba(0,0,0,0.65)] ${getCircularCardClass(stage.id, slide)}`}
            >
              {/* Soft central radial spotlight */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-4 top-14 h-40 rounded-full bg-radial from-slate-50 via-white/70 to-transparent dark:from-slate-800/60 dark:via-slate-900/20"
              />

              {/* Top Chrome Bar */}
              <div className="relative z-10 flex items-center justify-between text-[11px] font-medium text-slate-600 dark:text-slate-300">
                <span className="font-mono tabular-nums">0{stage.id + 1} / 03</span>

                <div
                  aria-hidden="true"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#059669] shadow-[0_6px_16px_rgba(15,23,42,0.12)] dark:bg-slate-800 dark:text-[#34D399]"
                >
                  <Layers className="h-3.5 w-3.5" />
                </div>

                <span className="font-mono font-semibold tabular-nums text-slate-800 dark:text-slate-100">
                  {stage.topRightMetric}
                </span>
              </div>

              {/* Eyebrow & Brand */}
              <div className="relative z-10 mt-2 text-center">
                <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                  {stage.eyebrow}
                </div>
                <div className="text-xs font-bold tracking-tight text-slate-900 dark:text-white">
                  {stage.brand}
                </div>
              </div>

              {/* Screen Visual Body */}
              <div className="relative z-10 my-2.5 flex items-center justify-center">
                {stage.id === 0 && (
                  <div className="w-full max-w-[260px] rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-[0_14px_28px_-10px_rgba(15,23,42,0.14)] dark:border-slate-700 dark:bg-slate-950">
                    <div className="rounded-lg border border-[#10B981]/50 bg-[#F8FAFC] px-2.5 py-1.5 font-mono text-[10px] font-semibold text-slate-900 dark:bg-slate-900 dark:text-white">
                      https://linear.app
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-1.5 font-mono text-[9px]">
                      <div className="rounded-lg bg-slate-50 px-2 py-1.5 dark:bg-slate-900">
                        <span className="text-slate-500">SPEND</span>
                        <div className="font-bold text-slate-900 dark:text-white">$12,000</div>
                      </div>
                      <div className="rounded-lg bg-[#FFF7ED] px-2 py-1.5 dark:bg-orange-950/60">
                        <span className="text-[#EA580C] dark:text-[#FB923C]">CVR</span>
                        <div className="font-bold text-[#EA580C] dark:text-[#FB923C]">1.2%</div>
                      </div>
                    </div>
                    <div className="mt-2 flex items-center justify-center gap-1 rounded-full bg-[#F97316] py-1.5 text-[10px] font-bold text-white">
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      Analyze page
                    </div>
                  </div>
                )}

                {stage.id === 1 && (
                  <div className="relative w-full max-w-[260px] pt-2">
                    <div className="relative z-10 mx-auto -mb-2.5 flex w-[86%] -rotate-1 items-center justify-between rounded-full border border-[#F97316]/40 bg-slate-950/95 px-2.5 py-1 font-mono text-[8px] font-bold text-white shadow-md">
                      <span className="text-[#34D399]">HEADLINE · 96%</span>
                      <span className="text-[#FB923C]">PROOF GAP</span>
                    </div>
                    <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-950 shadow-[0_16px_30px_-10px_rgba(15,23,42,0.24)] dark:border-slate-700">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/demo-site.webp"
                        alt="Real desktop screenshot of linear.app"
                        width={800}
                        height={500}
                        className="aspect-[16/10] w-full object-cover object-top"
                      />
                    </div>
                  </div>
                )}

                {stage.id === 2 && (
                  <div className="w-full max-w-[260px] rounded-2xl border border-[#10B981]/40 bg-white p-3.5 shadow-[0_14px_28px_-10px_rgba(5,150,105,0.18)] dark:border-[#10B981]/40 dark:bg-slate-950">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#059669] dark:text-[#34D399]">
                        Monthly leak
                      </span>
                      <span className="rounded-full bg-[#FFF7ED] px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#EA580C] dark:bg-orange-950 dark:text-[#FB923C]">
                        -$3,400/mo
                      </span>
                    </div>
                    <div className="mt-2 space-y-1.5 text-[10px]">
                      <div className="rounded-lg border-l-2 border-l-[#F97316] bg-slate-50 px-2 py-1 font-semibold text-slate-800 dark:bg-slate-900 dark:text-slate-200">
                        Add social proof above the fold
                      </div>
                      <div className="flex items-center gap-1.5 rounded-lg bg-[#ECFDF5] px-2 py-1 font-semibold text-[#059669] dark:bg-emerald-950/60 dark:text-[#34D399]">
                        <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                        3.0% CVR recovers +$3,400/mo
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Tight-Tracked Editorial Two-Line Title */}
              <div className="relative z-10 text-center">
                <h2 className="text-2xl font-extrabold leading-[1.05] tracking-[-0.03em] text-slate-950 dark:text-white">
                  {stage.titleTop}
                  <span className="block">{stage.titleBottom}</span>
                </h2>
                <p className="mt-1 text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  {stage.caption}
                </p>
              </div>

              {/* Bottom Metric Bar with Floating Circular Action Button */}
              <div className="relative z-10 mt-3 flex items-center justify-between pt-1">
                <span className="font-mono text-xs font-bold tabular-nums text-slate-900 dark:text-white">
                  {stage.leftStat}
                </span>

                <Link
                  href="/audit"
                  tabIndex={isCurrent ? 0 : -1}
                  aria-label="Open live audit calculator"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#F97316] shadow-[0_8px_22px_rgba(15,23,42,0.16)] transition hover:-translate-y-0.5 hover:bg-[#F97316] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] focus-visible:ring-offset-2 dark:bg-slate-800 dark:text-[#FB923C] dark:hover:bg-[#F97316] dark:hover:text-white"
                >
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>

                <span className="inline-flex items-center gap-1 font-mono text-xs font-bold tabular-nums text-slate-900 dark:text-white">
                  {stage.rightStat}
                  <Star className="h-3 w-3 fill-[#F97316] text-[#F97316]" aria-hidden="true" />
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Compact Stage Selector Pills */}
      <div className="flex items-center justify-center gap-1.5">
        {STAGES.map((st) => {
          const active = slide === st.id;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => setSlide(st.id)}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] ${
                active
                  ? "bg-slate-950 text-white dark:bg-[#F97316] dark:text-white"
                  : "border border-slate-300/90 bg-white text-slate-700 hover:border-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              }`}
            >
              {st.pill}
            </button>
          );
        })}
      </div>
    </div>
  );
}
