"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Lock, Sparkles } from "lucide-react";

type SlideIndex = 0 | 1 | 2; // 0 = Calculator, 1 = Auditing site, 2 = Report

const SLIDES: { id: SlideIndex; label: string }[] = [
  { id: 0, label: "1. Calculator" },
  { id: 1, label: "2. Auditing" },
  { id: 2, label: "3. Report" },
];

const SLIDE_DURATION_MS = 2400;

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
    }, SLIDE_DURATION_MS);

    return () => window.clearInterval(timer);
  }, [inView]);

  return (
    <div ref={rootRef} className="w-full space-y-3">
      <div className="lc-card-shadow overflow-hidden rounded-2xl border border-slate-200/90 bg-white dark:border-slate-700/90 dark:bg-slate-900">
        {/* Shared Compact Browser Chrome */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50 px-3.5 py-2 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400/90" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/90" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/90" />
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-md bg-white px-2.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200/80 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-800">
            <Lock className="h-2.5 w-2.5 text-[#059669]" aria-hidden="true" />
            {slide === 0
              ? "leakcheck.app/audit"
              : slide === 1
                ? "linear.app"
                : "leakcheck.app/report"}
          </div>

          <span
            className={`rounded-full px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider ${
              slide === 2
                ? "bg-[#ECFDF5] text-[#059669] dark:bg-emerald-950 dark:text-[#34D399]"
                : "bg-[#FFF7ED] text-[#EA580C] dark:bg-orange-950 dark:text-[#FB923C]"
            }`}
          >
            {slide === 0 ? "Input" : slide === 1 ? "Scanning" : "Report"}
          </span>
        </div>

        {/* Smooth Horizontal Sliding Track (compositor-only translate3d) */}
        <div className="relative aspect-[16/10] w-full overflow-hidden">
          <div
            style={{
              transform: `translate3d(-${slide * 100}%, 0, 0)`,
              transition: "transform 420ms var(--ease-out)",
            }}
            className="lc-slide-track flex h-full w-full will-change-transform"
          >
            {/* SLIDE 1: CALCULATOR */}
            <div className="flex h-full w-full shrink-0 flex-col justify-center gap-3 bg-white p-5 dark:bg-slate-900">
              <div className="flex items-center justify-between font-mono text-[10px]">
                <span className="font-bold uppercase tracking-[0.14em] text-[#059669] dark:text-[#34D399]">
                  Audit calculator
                </span>
                <span className="text-slate-500 dark:text-slate-400">SaaS · 3.0% target</span>
              </div>

              <div className="rounded-xl border border-[#10B981]/60 bg-[#F8FAFC] px-3.5 py-2 font-mono text-xs font-semibold text-slate-900 dark:bg-slate-950 dark:text-white">
                https://linear.app
              </div>

              <div className="grid grid-cols-3 gap-2 font-mono text-[10px]">
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 dark:border-slate-800 dark:bg-slate-950/70">
                  <div className="text-slate-500 dark:text-slate-400">AD SPEND</div>
                  <div className="mt-0.5 font-bold text-slate-900 dark:text-white">$12,000/mo</div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 dark:border-slate-800 dark:bg-slate-950/70">
                  <div className="text-slate-500 dark:text-slate-400">VISITORS</div>
                  <div className="mt-0.5 font-bold text-slate-900 dark:text-white">4,800</div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 dark:border-slate-800 dark:bg-slate-950/70">
                  <div className="text-slate-500 dark:text-slate-400">CONVERSIONS</div>
                  <div className="mt-0.5 font-bold text-[#F97316]">58 (1.2%)</div>
                </div>
              </div>

              <div className="lc-orange-glow flex items-center justify-center gap-1.5 rounded-full bg-[#F97316] py-2 text-xs font-bold text-white">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Analyze my website
              </div>
            </div>

            {/* SLIDE 2: AUDITING REAL SITE SCREENSHOT */}
            <div className="relative h-full w-full shrink-0 overflow-hidden bg-[#08090A]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/demo-site.webp"
                alt="Real desktop screenshot of linear.app being audited"
                width={800}
                height={500}
                className="h-full w-full object-cover object-top"
              />

              {slide === 1 && (
                <div
                  aria-hidden="true"
                  className="lc-scan-beam pointer-events-none absolute inset-y-0 left-0 w-1/4 border-r-2 border-[#F97316] bg-gradient-to-r from-transparent via-[#F97316]/30 to-[#10B981]/20"
                />
              )}

              <div className="pointer-events-none absolute left-[2.5%] top-[34%] h-[17%] w-[45%] rounded-md border border-[#10B981]">
                <span className="absolute -top-2.5 right-1 rounded bg-[#059669] px-1.5 py-0.5 font-mono text-[8px] font-bold text-white">
                  HEADLINE · 96%
                </span>
              </div>

              <div className="pointer-events-none absolute left-[2.5%] top-[52%] h-[9%] w-[23%] rounded-md border border-[#F97316]">
                <span className="absolute -bottom-2.5 left-0 rounded bg-[#F97316] px-1.5 py-0.5 font-mono text-[8px] font-bold text-white">
                  CTA · FRICTION
                </span>
              </div>

              <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-center justify-between rounded-lg border border-slate-700/80 bg-slate-950/90 px-3 py-1.5 font-mono text-[10px] font-bold text-white backdrop-blur-xs">
                <span className="text-[#34D399]">Capturing layout and copy…</span>
                <span className="text-[#FB923C]">Checking 5 areas</span>
              </div>
            </div>

            {/* SLIDE 3: AUDIT REPORT */}
            <div className="flex h-full w-full shrink-0 flex-col justify-between bg-white p-4 dark:bg-slate-900 sm:p-5">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5 dark:border-slate-800">
                <div>
                  <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#059669] dark:text-[#34D399]">
                    Audit complete
                  </div>
                  <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                    linear.app · Efficiency 48/100
                  </div>
                </div>
                <span className="rounded-full bg-[#FFF7ED] px-2.5 py-1 font-mono text-[11px] font-extrabold text-[#EA580C] dark:bg-orange-950 dark:text-[#FB923C]">
                  -$3,400/mo leak
                </span>
              </div>

              <div className="space-y-2 py-2 text-[11px]">
                <div className="flex items-start gap-2 rounded-xl border-l-4 border-l-[#F97316] bg-slate-50 px-3 py-2 dark:bg-slate-800/70">
                  <span className="rounded bg-[#FFF7ED] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#EA580C] dark:bg-orange-950 dark:text-[#FB923C]">
                    HIGH
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    Add customer proof above the fold beside the primary CTA.
                  </span>
                </div>
                <div className="flex items-start gap-2 rounded-xl border-l-4 border-l-[#10B981] bg-[#ECFDF5]/60 px-3 py-2 dark:bg-emerald-950/40">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#059669] dark:text-[#34D399]" />
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    What-if projection: 3.0% CVR recovers +$3,400/mo.
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-2 font-mono text-[10px] font-semibold text-slate-600 dark:border-slate-800 dark:text-slate-400">
                <span>CVR 1.2% vs 3.0% target</span>
                <span className="text-[#059669] dark:text-[#34D399]">Ready for Q&amp;A</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Clickable Slide Pills */}
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 rounded-full border border-slate-200/90 bg-white p-1 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          {SLIDES.map((item) => {
            const active = slide === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSlide(item.id)}
                className={`rounded-full px-2.5 py-1 font-mono text-[10px] font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] ${
                  active
                    ? item.id === 2
                      ? "bg-[#059669] text-white"
                      : "bg-[#F97316] text-white"
                    : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <span className="font-mono text-[10px] text-slate-600 dark:text-slate-400">
          Click any step
        </span>
      </div>
    </div>
  );
}
