"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ArrowRight, Calculator, CheckCircle2, Eye, ShieldCheck, TrendingUp } from "lucide-react";

const LINE_1_WORDS = ["Stop", "guessing", "why", "traffic", "leaks."];
const LINE_2_WORDS = ["Know", "what", "to", "fix", "first."];

export function HeroFanOpening() {
  const scopeRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      // Beat 1: Word-by-word headline reveal (Pallet Ross left-to-right fade)
      tl.fromTo(
        ".pr-word",
        { opacity: 0.08, y: 12 },
        { opacity: 1, y: 0, duration: 0.42, stagger: 0.055 },
        0.05,
      );

      // Beat 1b: Center card pops in tilted clockwise (~14deg) then straightens to 0deg
      tl.fromTo(
        ".pr-card-center",
        { opacity: 0, scale: 0.78, rotate: 14, y: 28 },
        { opacity: 1, scale: 1, rotate: 0, y: 0, duration: 0.65, ease: "back.out(1.45)" },
        0.2,
      );

      // Beat 2: Other 4 cards fan horizontally outward with a crisp pop-up overshoot
      tl.fromTo(
        ".pr-card-l2",
        { opacity: 0, x: 180, y: 22, rotate: 0, scale: 0.84 },
        { opacity: 1, x: 0, y: 22, rotate: -11, scale: 1, duration: 0.7, ease: "back.out(1.35)" },
        0.72,
      );
      tl.fromTo(
        ".pr-card-l1",
        { opacity: 0, x: 95, y: 18, rotate: 0, scale: 0.88 },
        { opacity: 1, x: 0, y: 8, rotate: -5.5, scale: 1, duration: 0.68, ease: "back.out(1.35)" },
        0.76,
      );
      tl.fromTo(
        ".pr-card-r1",
        { opacity: 0, x: -95, y: 18, rotate: 0, scale: 0.88 },
        { opacity: 1, x: 0, y: 8, rotate: 5.5, scale: 1, duration: 0.68, ease: "back.out(1.35)" },
        0.76,
      );
      tl.fromTo(
        ".pr-card-r2",
        { opacity: 0, x: -180, y: 22, rotate: 0, scale: 0.84 },
        { opacity: 1, x: 0, y: 22, rotate: 11, scale: 1, duration: 0.7, ease: "back.out(1.35)" },
        0.72,
      );

      // Beat 3: Subcopy and centered CTA row rise in cleanly
      tl.fromTo(
        ".pr-cta-row",
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.45, stagger: 0.08 },
        1.1,
      );
    }, scopeRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={scopeRef}
      className="relative flex flex-col items-center pt-4 pb-8 text-center sm:pt-8 sm:pb-12"
    >
      {/* Centered 2-Line Word-by-Word Headline */}
      <h1 className="mx-auto max-w-3xl text-balance text-4xl font-extrabold leading-[1.06] tracking-[-0.035em] text-slate-950 dark:text-white sm:text-6xl">
        <span className="inline-flex flex-wrap justify-center gap-x-[0.26em]">
          {LINE_1_WORDS.map((word, idx) => (
            <span key={`l1-${idx}`} className="pr-word inline-block">
              {word}
            </span>
          ))}
        </span>
        <span className="mt-1 inline-flex flex-wrap justify-center gap-x-[0.26em] text-[#F97316]">
          {LINE_2_WORDS.map((word, idx) => (
            <span key={`l2-${idx}`} className="pr-word inline-block">
              {word}
            </span>
          ))}
        </span>
      </h1>

      {/* 5-Card Fanned Horizontal Arc — No outer box, pure radial glow behind cards */}
      <div className="relative mx-auto mt-8 mb-8 w-full max-w-4xl px-4 py-8 sm:mt-10 sm:mb-10 sm:py-10">
        {/* Strong ambient glow halo directly behind the center picture and fan */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-60 w-[80%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-radial from-[#F97316]/32 via-[#10B981]/26 to-transparent blur-3xl dark:from-[#F97316]/22 dark:via-[#10B981]/18"
        />
        {/* 5-Card Arc Deck */}
        <div className="relative z-10 flex items-center justify-center py-2">
          {/* Card 1: Far Left (-11deg) — Funnel Math */}
          <div className="pr-card-l2 pr-card-slot relative z-10 -mr-6 hidden shrink-0 cursor-pointer md:block">
            <div className="pr-card-pop flex h-44 w-40 flex-col justify-between rounded-2xl border border-[#10B981]/30 bg-gradient-to-br from-[#ECFDF5] to-white p-4 text-left shadow-[0_14px_30px_-10px_rgba(15,23,42,0.16)] dark:border-[#10B981]/35 dark:from-[#06281E] dark:to-slate-900">
              <div className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#059669] text-white">
                <Calculator className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#059669] dark:text-[#34D399]">
                  Monthly leak
                </div>
                <div className="mt-0.5 font-mono text-lg font-extrabold text-slate-950 dark:text-white">
                  -$3,400
                </div>
                <div className="text-[10px] font-medium text-slate-600 dark:text-slate-400">
                  1.2% vs 3.0% CVR
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Inner Left (-5.5deg) — CTA & Copy */}
          <div className="pr-card-l1 pr-card-slot relative z-20 -mr-5 hidden shrink-0 cursor-pointer sm:block">
            <div className="pr-card-pop flex h-48 w-44 flex-col justify-between rounded-2xl border border-[#F97316]/30 bg-gradient-to-br from-[#FFF7ED] to-white p-4 text-left shadow-[0_16px_34px_-10px_rgba(249,115,22,0.2)] dark:border-[#F97316]/35 dark:from-[#2A1408] dark:to-slate-900">
              <div className="flex items-center justify-between">
                <div className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#F97316] text-white">
                  <Eye className="h-4 w-4" aria-hidden="true" />
                </div>
                <span className="rounded-full bg-[#F97316]/15 px-2 py-0.5 font-mono text-[9px] font-bold text-[#EA580C] dark:text-[#FB923C]">
                  HIGH
                </span>
              </div>
              <div>
                <div className="text-xs font-extrabold text-slate-950 dark:text-white">
                  Above-the-fold CTA friction
                </div>
                <div className="mt-1 text-[10px] leading-snug text-slate-600 dark:text-slate-400">
                  Quoted directly from live page copy.
                </div>
              </div>
            </div>
          </div>

          {/* Card 3: Center (0deg) — Real Desktop Capture with strong glow */}
          <div className="pr-card-center pr-card-slot relative z-30 shrink-0 cursor-pointer">
            <div className="pr-card-pop flex h-52 w-56 flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-2.5 text-left shadow-[0_0_32px_rgba(249,115,22,0.24),0_0_54px_rgba(16,185,129,0.22),0_18px_36px_-12px_rgba(15,23,42,0.18)] sm:h-56 sm:w-60 dark:border-slate-700 dark:bg-slate-900 dark:shadow-[0_0_30px_rgba(249,115,22,0.22),0_0_48px_rgba(16,185,129,0.18)]">
              <div className="flex items-center justify-between px-1 pb-1.5 font-mono text-[9px] font-bold text-slate-600 dark:text-slate-300">
                <span>cal.com</span>
                <span className="text-[#059669] dark:text-[#34D399]">LIVE CAPTURE</span>
              </div>
              <div className="flex-1 overflow-hidden rounded-xl border border-slate-100 dark:border-slate-800">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/demo-site.webp"
                  alt="Real desktop capture audited by LeakCheck"
                  width={800}
                  height={500}
                  className="h-full w-full object-cover object-top"
                />
              </div>
              <div className="mt-2 flex items-center justify-between px-1 font-mono text-[9px] font-bold">
                <span className="text-slate-600 dark:text-slate-400">5 checks · 4.2s</span>
                <span className="text-[#F97316]">Score 48/100</span>
              </div>
            </div>
          </div>

          {/* Card 4: Inner Right (+5.5deg) — Trust & Proof */}
          <div className="pr-card-r1 pr-card-slot relative z-20 -ml-5 hidden shrink-0 cursor-pointer sm:block">
            <div className="pr-card-pop flex h-48 w-44 flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 text-left shadow-[0_16px_34px_-10px_rgba(15,23,42,0.16)] dark:border-slate-700 dark:bg-slate-900">
              <div className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <div className="text-xs font-extrabold text-slate-950 dark:text-white">
                  Trust and social proof
                </div>
                <div className="mt-1 flex items-center gap-1 font-mono text-[10px] font-bold text-[#059669] dark:text-[#34D399]">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Evidence verified
                </div>
              </div>
            </div>
          </div>

          {/* Card 5: Far Right (+11deg) — What-If ROI */}
          <div className="pr-card-r2 pr-card-slot relative z-10 -ml-6 hidden shrink-0 cursor-pointer md:block">
            <div className="pr-card-pop flex h-44 w-40 flex-col justify-between rounded-2xl border border-[#10B981]/30 bg-gradient-to-br from-[#ECFDF5] to-white p-4 text-left shadow-[0_14px_30px_-10px_rgba(5,150,105,0.16)] dark:border-[#10B981]/35 dark:from-[#06281E] dark:to-slate-900">
              <div className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#059669] text-white">
                <TrendingUp className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#059669] dark:text-[#34D399]">
                  What-if ROI
                </div>
                <div className="mt-0.5 font-mono text-lg font-extrabold text-slate-950 dark:text-white">
                  +$3,400
                </div>
                <div className="text-[10px] font-medium text-slate-600 dark:text-slate-400">
                  Monthly recovery
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Centered Subcopy */}
      <p className="pr-cta-row mx-auto max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
        LeakCheck combines exact funnel math with live page inspection. Spot where your ad spend
        leaks, isolate the friction costing you conversions, and model what-if ROI scenarios in
        seconds.
      </p>

      {/* Centered Primary Pill CTA + Secondary Link (Pallet Ross bottom hero row) */}
      <div className="pr-cta-row mt-5 flex flex-wrap items-center justify-center gap-4">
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
    </section>
  );
}
