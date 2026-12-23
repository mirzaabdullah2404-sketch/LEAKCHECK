"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion, type PanInfo } from "framer-motion";
import gsap from "gsap";
import { ArrowRight, Calculator, CheckCircle2, Eye, ShieldCheck, TrendingUp } from "lucide-react";

const LINE_1_WORDS = ["Stop", "guessing", "why", "traffic", "leaks."];
const LINE_2_WORDS = ["Know", "what", "to", "fix", "first."];

const MOBILE_CARD_COUNT = 5;
const MOBILE_HOLD_MS = 2800;

function getCircularOffset(idx: number, active: number, total: number): number {
  let diff = idx - active;
  if (diff > total / 2) diff -= total;
  if (diff < -total / 2) diff += total;
  return diff;
}

export function HeroFanOpening() {
  const scopeRef = useRef<HTMLElement | null>(null);
  const [mobileIdx, setMobileIdx] = useState(2); // Start on real desktop capture card
  const [inView, setInView] = useState(true);
  const reducedMotion = useReducedMotion();

  function handleMobileDragEnd(_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) {
    if (info.offset.x < -35 || info.velocity.x < -300) {
      setMobileIdx((prev) => (prev + 1) % MOBILE_CARD_COUNT);
    } else if (info.offset.x > 35 || info.velocity.x > 300) {
      setMobileIdx((prev) => (prev + MOBILE_CARD_COUNT - 1) % MOBILE_CARD_COUNT);
    }
  }

  useEffect(() => {
    const el = scopeRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => setInView(Boolean(entries[0]?.isIntersecting)),
      { threshold: 0.1 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Mobile-only circular revealing card loop
  useEffect(() => {
    if (!inView) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const timer = window.setInterval(() => {
      if (document.hidden || window.innerWidth >= 640) return;
      setMobileIdx((prev) => (prev + 1) % MOBILE_CARD_COUNT);
    }, MOBILE_HOLD_MS);

    return () => window.clearInterval(timer);
  }, [inView]);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      // Beat 1: Word-by-word headline reveal
      tl.fromTo(
        ".pr-word",
        { opacity: 0.08, y: 12 },
        { opacity: 1, y: 0, duration: 0.42, stagger: 0.055 },
        0.05,
      );

      // Desktop 5-card fan choreography (sm+ only; mobile uses circular arc reveal)
      if (window.innerWidth >= 640) {
        tl.fromTo(
          ".pr-card-center",
          { opacity: 0, scale: 0.78, rotate: 14, y: 28 },
          { opacity: 1, scale: 1, rotate: 0, y: 0, duration: 0.65, ease: "back.out(1.45)" },
          0.2,
        );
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
      }

      // Subcopy and centered CTA row rise in cleanly
      tl.fromTo(
        ".pr-cta-row",
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.45, stagger: 0.08 },
        window.innerWidth >= 640 ? 1.1 : 0.45,
      );
    }, scopeRef);

    return () => ctx.revert();
  }, []);

  const mobileCards = [
    /* 0: Funnel Math */
    <div
      key="m-math"
      className="flex h-52 w-60 flex-col justify-between rounded-2xl border border-[#10B981]/30 bg-gradient-to-br from-[#ECFDF5] to-white p-5 text-left shadow-[0_14px_30px_-10px_rgba(15,23,42,0.16)] dark:border-[#10B981]/35 dark:from-[#06281E] dark:to-slate-900"
    >
      <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#059669] text-white">
        <Calculator className="h-4 w-4" aria-hidden="true" />
      </div>
      <div>
        <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#059669] dark:text-[#34D399]">
          Monthly leak
        </div>
        <div className="mt-0.5 font-mono text-2xl font-extrabold text-slate-950 dark:text-white">
          -$3,400
        </div>
        <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
          1.2% vs 3.0% CVR
        </div>
      </div>
    </div>,

    /* 1: CTA & Copy */
    <div
      key="m-cta"
      className="flex h-52 w-60 flex-col justify-between rounded-2xl border border-[#F97316]/30 bg-gradient-to-br from-[#FFF7ED] to-white p-5 text-left shadow-[0_16px_34px_-10px_rgba(249,115,22,0.18)] dark:border-[#F97316]/35 dark:from-[#2A1408] dark:to-slate-900"
    >
      <div className="flex items-center justify-between">
        <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#F97316] text-white">
          <Eye className="h-4 w-4" aria-hidden="true" />
        </div>
        <span className="rounded-full bg-[#F97316]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#EA580C] dark:text-[#FB923C]">
          HIGH
        </span>
      </div>
      <div>
        <div className="text-sm font-extrabold text-slate-950 dark:text-white">
          Above-the-fold CTA friction
        </div>
        <div className="mt-1 text-xs leading-snug text-slate-600 dark:text-slate-400">
          Quoted directly from live page copy.
        </div>
      </div>
    </div>,

    /* 2: Center Real Capture */
    <div
      key="m-capture"
      className="flex h-52 w-60 flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-2.5 text-left shadow-[0_0_28px_rgba(249,115,22,0.22),0_0_46px_rgba(16,185,129,0.2),0_16px_34px_-12px_rgba(15,23,42,0.18)] dark:border-slate-700 dark:bg-slate-900"
    >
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
        <span className="text-slate-600 dark:text-slate-400">6 checks · 4.2s</span>
        <span className="text-[#F97316]">Score 48/100</span>
      </div>
    </div>,

    /* 3: Trust & Proof */
    <div
      key="m-proof"
      className="flex h-52 w-60 flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 text-left shadow-[0_16px_34px_-10px_rgba(15,23,42,0.14)] dark:border-slate-700 dark:bg-slate-900"
    >
      <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
      </div>
      <div>
        <div className="text-sm font-extrabold text-slate-950 dark:text-white">
          Trust and social proof
        </div>
        <div className="mt-1.5 flex items-center gap-1.5 font-mono text-xs font-bold text-[#059669] dark:text-[#34D399]">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Evidence verified
        </div>
      </div>
    </div>,

    /* 4: What-If ROI */
    <div
      key="m-roi"
      className="flex h-52 w-60 flex-col justify-between rounded-2xl border border-[#10B981]/30 bg-gradient-to-br from-[#ECFDF5] to-white p-5 text-left shadow-[0_14px_30px_-10px_rgba(5,150,105,0.16)] dark:border-[#10B981]/35 dark:from-[#06281E] dark:to-slate-900"
    >
      <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#059669] text-white">
        <TrendingUp className="h-4 w-4" aria-hidden="true" />
      </div>
      <div>
        <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#059669] dark:text-[#34D399]">
          What-if ROI
        </div>
        <div className="mt-0.5 font-mono text-2xl font-extrabold text-slate-950 dark:text-white">
          +$3,400
        </div>
        <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
          Monthly recovery
        </div>
      </div>
    </div>,
  ];

  return (
    <section
      ref={scopeRef}
      className="relative flex flex-col items-center pt-3 pb-6 text-center sm:pt-8 sm:pb-12"
    >
      {/* Centered 2-Line Word-by-Word Headline */}
      <h1 className="mx-auto max-w-3xl text-balance text-[32px] font-extrabold leading-[1.08] tracking-[-0.035em] text-slate-950 dark:text-white sm:text-6xl sm:leading-[1.06]">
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

      {/* MOBILE ONLY (< sm): Clean 3D Coverflow Carousel (Prism Carousel motion without prism effect) */}
      <div className="relative mx-auto mt-6 mb-5 w-full max-w-[340px] sm:hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-48 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-radial from-[#F97316]/28 via-[#10B981]/22 to-transparent blur-3xl dark:from-[#F97316]/20 dark:via-[#10B981]/16"
        />

        <motion.div
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.18}
          onDragEnd={handleMobileDragEnd}
          style={{ perspective: 1000 }}
          className="relative h-[236px] w-full cursor-grab touch-pan-y active:cursor-grabbing"
        >
          {mobileCards.map((card, idx) => {
            const offset = getCircularOffset(idx, mobileIdx, MOBILE_CARD_COUNT);
            const abs = Math.abs(offset);
            const isActive = offset === 0;
            const targetX = offset * 108;
            const targetScale = isActive ? 1 : abs === 1 ? 0.82 : 0.68;
            const targetRotateY = offset * -24;
            const targetOpacity = isActive ? 1 : abs === 1 ? 0.62 : 0;
            const zIndex = isActive ? 30 : abs === 1 ? 20 : 10;

            return (
              <motion.div
                key={idx}
                aria-hidden={!isActive}
                onClick={() => !isActive && setMobileIdx(idx)}
                initial={false}
                animate={{
                  x: reducedMotion ? 0 : targetX,
                  scale: reducedMotion ? (isActive ? 1 : 0.95) : targetScale,
                  rotateY: reducedMotion ? 0 : targetRotateY,
                  opacity: reducedMotion ? (isActive ? 1 : 0) : targetOpacity,
                }}
                transition={
                  reducedMotion
                    ? { duration: 0.2 }
                    : { type: "spring", stiffness: 260, damping: 28, mass: 0.9 }
                }
                style={{ zIndex }}
                className={`absolute inset-0 flex items-center justify-center will-change-transform ${
                  isActive ? "pointer-events-auto" : abs === 1 ? "cursor-pointer" : "pointer-events-none"
                }`}
              >
                {card}
              </motion.div>
            );
          })}
        </motion.div>

        {/* Tap-friendly progress dots */}
        <div className="mt-2 flex items-center justify-center gap-2">
          {mobileCards.map((_, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`Show card ${idx + 1}`}
              onClick={() => setMobileIdx(idx)}
              className="flex min-h-[32px] items-center px-1 focus-visible:outline-none"
            >
              <span
                className={`block h-1.5 rounded-full transition-all duration-300 ${
                  mobileIdx === idx
                    ? "w-5 bg-[#F97316]"
                    : "w-1.5 bg-slate-300 dark:bg-slate-600"
                }`}
              />
            </button>
          ))}
        </div>
      </div>

      {/* DESKTOP (sm+): 5-Card Fanned Horizontal Arc with Soft Radial Glow */}
      <div className="relative mx-auto mt-8 mb-8 hidden w-full max-w-4xl px-4 py-8 sm:mt-10 sm:mb-10 sm:block sm:py-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-60 w-[80%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-radial from-[#F97316]/32 via-[#10B981]/26 to-transparent blur-3xl dark:from-[#F97316]/22 dark:via-[#10B981]/18"
        />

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
          <div className="pr-card-l1 pr-card-slot relative z-20 -mr-5 shrink-0 cursor-pointer">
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

          {/* Card 3: Center (0deg) — Real Desktop Capture */}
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
                <span className="text-slate-600 dark:text-slate-400">6 checks · 4.2s</span>
                <span className="text-[#F97316]">Score 48/100</span>
              </div>
            </div>
          </div>

          {/* Card 4: Inner Right (+5.5deg) — Trust & Proof */}
          <div className="pr-card-r1 pr-card-slot relative z-20 -ml-5 shrink-0 cursor-pointer">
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
      <p className="pr-cta-row mx-auto max-w-xl px-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:px-0 sm:text-base">
        LeakCheck combines exact funnel math with live page inspection. Spot where your ad spend
        leaks, isolate the friction costing you conversions, and model what-if ROI scenarios in
        seconds.
      </p>

      {/* Centered Primary Pill CTA + Secondary Link (Full-width friendly on mobile) */}
      <div className="pr-cta-row mt-5 flex w-full max-w-xs flex-col items-center justify-center gap-3 sm:w-auto sm:max-w-none sm:flex-row sm:gap-4">
        <Link
          href="/audit"
          className="lc-orange-glow inline-flex min-h-[46px] w-full items-center justify-center rounded-full bg-[#F97316] px-6 py-3 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#EA580C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] focus-visible:ring-offset-2 sm:min-h-[44px] sm:w-auto"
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
