"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Lock, Sparkles, TrendingUp } from "lucide-react";

type Phase = 0 | 1 | 2; // 0 = Add URL & Audit, 1 = Live Scan on Real Site, 2 = Fixes Applied

interface Waypoint {
  x: number;
  y: number;
  dwellMs: number;
  radius: number;
  color: [number, number, number];
}

// Aligned to real elements in /demo-site.webp (linear.app 800x500 desktop screenshot)
const WAYPOINTS: Waypoint[] = [
  { x: 0.24, y: 0.42, dwellMs: 750, radius: 54, color: [16, 185, 129] }, // Headline
  { x: 0.11, y: 0.56, dwellMs: 850, radius: 52, color: [249, 115, 22] }, // Primary CTA
  { x: 0.52, y: 0.80, dwellMs: 900, radius: 60, color: [234, 88, 12] }, // Product UI / proof gap
  { x: 0.93, y: 0.12, dwellMs: 650, radius: 40, color: [245, 158, 11] }, // Sign up button
];

const DEMO_URL = "https://linear.app";

const PHASE_LABELS: { id: Phase; label: string }[] = [
  { id: 0, label: "1. Add URL" },
  { id: 1, label: "2. Live scan" },
  { id: 2, label: "3. Fixes applied" },
];

const PHASE_DURATIONS_MS: Record<Phase, number> = {
  0: 3200,
  1: 4800,
  2: 4000,
};

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export function HeroAuditScanner() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cursorRef = useRef<HTMLDivElement | null>(null);

  const [phase, setPhase] = useState<Phase>(0);
  const [typedLen, setTypedLen] = useState(0);
  const [buttonPressed, setButtonPressed] = useState(false);
  const [inView, setInView] = useState(true);
  const [scanRunId, setScanRunId] = useState(0);

  // Pause timers & rAF when scrolled offscreen for zero wasted CPU/GPU
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        setInView(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Auto-advance 3-phase story loop: Add URL -> 3D Turn to Live Scan -> Fixes Applied -> Repeat
  useEffect(() => {
    if (!inView) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const timer = window.setTimeout(() => {
      setPhase((prev) => {
        const next = ((prev + 1) % 3) as Phase;
        if (next === 1) setScanRunId((id) => id + 1);
        return next;
      });
    }, PHASE_DURATIONS_MS[phase]);

    return () => window.clearTimeout(timer);
  }, [phase, inView]);

  // Phase 0: Typing URL + pressing Audit button right before the 3D turn
  useEffect(() => {
    if (phase !== 0) {
      setButtonPressed(false);
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setTypedLen(DEMO_URL.length);
      return;
    }

    setTypedLen(0);
    setButtonPressed(false);
    let idx = 0;
    const typeInterval = window.setInterval(() => {
      idx += 1;
      setTypedLen(Math.min(idx, DEMO_URL.length));
      if (idx >= DEMO_URL.length) {
        window.clearInterval(typeInterval);
      }
    }, 68);

    const pressTimer = window.setTimeout(() => setButtonPressed(true), 2250);
    const releaseTimer = window.setTimeout(() => setButtonPressed(false), 2520);

    return () => {
      window.clearInterval(typeInterval);
      window.clearTimeout(pressTimer);
      window.clearTimeout(releaseTimer);
    };
  }, [phase]);

  // Phase 1 & 2: 2D Thermal Heatmap Canvas + Simulated Cursor over the Real Screenshot
  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const cursor = cursorRef.current;
    if (!stage || !canvas || !cursor) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    const resize = () => {
      const rect = stage.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const paintBlob = (
      nx: number,
      ny: number,
      radius: number,
      rgb: [number, number, number],
      alpha: number,
    ) => {
      const cx = nx * width;
      const cy = ny * height;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      grad.addColorStop(0, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`);
      grad.addColorStop(0.55, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha * 0.45})`);
      grad.addColorStop(1, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(stage);

    if (phase === 0 || !inView) {
      ctx.clearRect(0, 0, width, height);
      cursor.style.opacity = "0";
      return () => ro.disconnect();
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || phase === 2) {
      ctx.clearRect(0, 0, width, height);
      // In Phase 2 ("Fixes applied"), show calm emerald conversion focus heat
      const color: [number, number, number] = phase === 2 ? [16, 185, 129] : [249, 115, 22];
      WAYPOINTS.forEach((wp) => paintBlob(wp.x, wp.y, wp.radius, phase === 2 ? color : wp.color, 0.36));
      cursor.style.opacity = "0";
      return () => ro.disconnect();
    }

    // Phase 1 active live scan animation
    ctx.clearRect(0, 0, width, height);
    cursor.style.opacity = "1";
    let rafId = 0;
    let wpIdx = 0;
    let subPhase: "move" | "dwell" = "move";
    let phaseStart = performance.now();
    let fromX = WAYPOINTS[WAYPOINTS.length - 1].x;
    let fromY = WAYPOINTS[WAYPOINTS.length - 1].y;
    let lastPaintAt = 0;
    const MOVE_MS = 520;

    const tick = (now: number) => {
      if (document.hidden) {
        phaseStart = now;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const target = WAYPOINTS[wpIdx];
      const elapsed = now - phaseStart;

      if (subPhase === "move") {
        const t = Math.min(1, elapsed / MOVE_MS);
        const eased = easeOutCubic(t);
        const curX = lerp(fromX, target.x, eased);
        const curY = lerp(fromY, target.y, eased);
        cursor.style.transform = `translate3d(${curX * width}px, ${curY * height}px, 0)`;

        if (now - lastPaintAt > 65) {
          paintBlob(curX, curY, target.radius * 0.45, target.color, 0.08);
          lastPaintAt = now;
        }
        if (t >= 1) {
          subPhase = "dwell";
          phaseStart = now;
        }
      } else {
        cursor.style.transform = `translate3d(${target.x * width}px, ${target.y * height}px, 0)`;
        if (now - lastPaintAt > 85) {
          paintBlob(target.x, target.y, target.radius, target.color, 0.11);
          lastPaintAt = now;
        }
        if (elapsed >= target.dwellMs) {
          fromX = target.x;
          fromY = target.y;
          wpIdx = (wpIdx + 1) % WAYPOINTS.length;
          subPhase = "move";
          phaseStart = now;
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [phase, inView]);

  function handleSelectPhase(next: Phase) {
    setPhase(next);
    if (next === 1) setScanRunId((id) => id + 1);
  }

  const isFlipped = phase !== 0;
  const isFixed = phase === 2;

  return (
    <div ref={rootRef} className="w-full space-y-3">
      {/* 3D Turning Stage */}
      <div className="lc-perspective w-full">
        <div
          className={`lc-flip-inner relative aspect-[16/11] w-full ${isFlipped ? "is-flipped" : ""}`}
        >
          {/* FRONT FACE — Phase 0: Client Adds URL & Clicks Audit */}
          <div className="lc-flip-face lc-card-shadow absolute inset-0 flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white dark:border-slate-700/90 dark:bg-slate-900">
            {/* Browser Bar */}
            <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400/90" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400/90" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/90" />
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-md bg-white px-3 py-1 font-mono text-[10px] font-semibold text-slate-600 shadow-2xs ring-1 ring-slate-200/80 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-800">
                <Lock className="h-2.5 w-2.5 text-[#059669]" aria-hidden="true" />
                leakcheck.app/audit
              </div>
              <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-[#059669] dark:bg-emerald-950 dark:text-[#34D399]">
                Step 1
              </span>
            </div>

            {/* Client URL Input Simulation */}
            <div className="flex flex-1 flex-col justify-center gap-3.5 p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#059669] dark:text-[#34D399]">
                  Paste landing page URL
                </span>
                <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                  SaaS · 3.0% target
                </span>
              </div>

              <div className="flex items-center rounded-xl border-2 border-[#10B981]/60 bg-[#F8FAFC] px-3.5 py-2.5 font-mono text-xs font-semibold text-slate-900 dark:bg-slate-950 dark:text-white sm:text-sm">
                <span>{DEMO_URL.slice(0, typedLen)}</span>
                <span
                  aria-hidden="true"
                  className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-[#F97316]"
                />
              </div>

              <div className="grid grid-cols-3 gap-2 font-mono text-[10px]">
                <div className="rounded-lg border border-slate-200/90 bg-slate-50/90 px-2.5 py-2 dark:border-slate-800 dark:bg-slate-950/60">
                  <div className="text-slate-500 dark:text-slate-400">AD SPEND</div>
                  <div className="mt-0.5 font-bold text-slate-900 dark:text-white">$12,000/mo</div>
                </div>
                <div className="rounded-lg border border-slate-200/90 bg-slate-50/90 px-2.5 py-2 dark:border-slate-800 dark:bg-slate-950/60">
                  <div className="text-slate-500 dark:text-slate-400">VISITORS</div>
                  <div className="mt-0.5 font-bold text-slate-900 dark:text-white">4,800</div>
                </div>
                <div className="rounded-lg border border-slate-200/90 bg-slate-50/90 px-2.5 py-2 dark:border-slate-800 dark:bg-slate-950/60">
                  <div className="text-slate-500 dark:text-slate-400">CURRENT CVR</div>
                  <div className="mt-0.5 font-bold text-[#F97316]">1.2%</div>
                </div>
              </div>

              <div
                className={`lc-orange-glow flex items-center justify-center gap-2 rounded-full bg-[#F97316] py-2.5 text-xs font-bold text-white transition-transform duration-150 ${
                  buttonPressed ? "scale-[0.97] bg-[#EA580C]" : "scale-100"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {buttonPressed ? "Scanning live page…" : "Analyze my website"}
              </div>
            </div>
          </div>

          {/* BACK FACE — Phase 1 (Live Scan on Real Screenshot) & Phase 2 (Fixes Applied) */}
          <div className="lc-flip-face lc-flip-back lc-card-shadow absolute inset-0 flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-950 dark:border-slate-700/90">
            {/* Dark Browser Chrome */}
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/95 px-3.5 py-2">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400/90" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400/90" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/90" />
              </div>

              <div className="inline-flex items-center gap-1.5 rounded-md bg-slate-800/90 px-2.5 py-0.5 font-mono text-[10px] text-slate-300">
                <Lock className="h-2.5 w-2.5 text-[#34D399]" aria-hidden="true" />
                linear.app
              </div>

              <div
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.12em] transition-colors duration-300 ${
                  isFixed
                    ? "border-[#10B981]/40 bg-[#10B981]/15 text-[#34D399]"
                    : "border-[#F97316]/40 bg-[#F97316]/15 text-[#FB923C]"
                }`}
              >
                <span
                  className={`lc-live-dot h-1.5 w-1.5 rounded-full ${
                    isFixed ? "bg-[#10B981]" : "bg-[#F97316]"
                  }`}
                  aria-hidden="true"
                />
                {isFixed ? "Fixes Applied" : "Live Scan"}
              </div>
            </div>

            {/* Real Website Screenshot Stage */}
            <div ref={stageRef} className="relative flex-1 overflow-hidden bg-[#08090A] select-none">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/demo-site.webp"
                alt="Real desktop screenshot of linear.app being audited by LeakCheck"
                width={800}
                height={500}
                className="h-full w-full object-cover object-top"
              />

              {/* Live 2D Thermal Heatmap Canvas */}
              <canvas
                ref={canvasRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full mix-blend-screen transition-opacity duration-500"
              />

              {/* Vertical Scanner Beam (replays on each Phase 1 entry) */}
              {phase === 1 && (
                <div
                  key={scanRunId}
                  aria-hidden="true"
                  className="lc-scan-beam pointer-events-none absolute inset-y-0 left-0 w-1/4 border-r-2 border-[#F97316] bg-gradient-to-r from-transparent via-[#F97316]/30 to-[#10B981]/20"
                />
              )}

              {/* Pixel-aligned CRO Bounding Boxes over real elements */}
              <div
                aria-hidden="true"
                style={{ animationDelay: "180ms" }}
                className="lc-bbox-reveal pointer-events-none absolute left-[2.5%] top-[34%] h-[17%] w-[45%] rounded-md border border-[#10B981]/85"
              >
                <span className="absolute -top-2.5 right-1 whitespace-nowrap rounded bg-[#059669] px-1.5 py-0.5 font-mono text-[8px] font-bold tracking-wider text-white">
                  HEADLINE · 96%
                </span>
              </div>

              <div
                aria-hidden="true"
                style={{ animationDelay: "300ms" }}
                className={`lc-bbox-reveal pointer-events-none absolute left-[2.5%] top-[52%] h-[9%] w-[23%] rounded-md border transition-colors duration-300 ${
                  isFixed ? "border-[#10B981]" : "border-[#F97316]"
                }`}
              >
                <span
                  className={`absolute -bottom-2.5 left-0 whitespace-nowrap rounded px-1.5 py-0.5 font-mono text-[8px] font-bold tracking-wider text-white transition-colors duration-300 ${
                    isFixed ? "bg-[#059669]" : "bg-[#F97316]"
                  }`}
                >
                  {isFixed ? "CTA · +38% CLICKS ✓" : "CTA · FRICTION"}
                </span>
              </div>

              <div
                aria-hidden="true"
                style={{ animationDelay: "420ms" }}
                className={`lc-bbox-reveal pointer-events-none absolute left-[2.5%] bottom-[4%] h-[28%] w-[95%] rounded-md border transition-colors duration-300 ${
                  isFixed ? "border-[#10B981]/85" : "border-[#EA580C]/90"
                }`}
              >
                <span
                  className={`absolute -top-2.5 right-1.5 whitespace-nowrap rounded px-1.5 py-0.5 font-mono text-[8px] font-bold tracking-wider text-white transition-colors duration-300 ${
                    isFixed ? "bg-[#059669]" : "bg-[#EA580C]"
                  }`}
                >
                  {isFixed ? "SOCIAL PROOF · ADDED ✓" : "PROOF · BELOW FOLD"}
                </span>
              </div>

              {/* Phase 2 Animated Fix Preview Pill sliding into place */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute right-[3%] top-[51%] flex items-center gap-1.5 rounded-full border border-[#10B981]/60 bg-slate-950/92 px-2.5 py-1 font-mono text-[9px] font-bold text-[#34D399] shadow-lg transition duration-400 ${
                  isFixed ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
                }`}
              >
                <Check className="h-3 w-3 shrink-0" />
                Trusted by 10,000+ teams · 4.9★
              </div>

              {/* Simulated Visitor Cursor */}
              <div
                ref={cursorRef}
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 z-10 -ml-1 -mt-1 will-change-transform"
              >
                <svg width="16" height="18" viewBox="0 0 16 18" fill="none">
                  <path
                    d="M1.5 1.5L13.5 9.2L7.7 10.4L5.2 15.8L1.5 1.5Z"
                    fill="#FFFFFF"
                    stroke="#0F172A"
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>

            {/* Bottom Live Impact Bar (Before -> After Change Readout) */}
            <div
              className={`flex items-center justify-between border-t px-3.5 py-2 font-mono text-[10px] font-bold transition-colors duration-300 ${
                isFixed
                  ? "border-[#10B981]/30 bg-emerald-950/80 text-[#34D399]"
                  : "border-[#F97316]/30 bg-slate-900 text-[#FB923C]"
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <TrendingUp className="h-3 w-3" aria-hidden="true" />
                {isFixed ? "CVR 1.2% to 3.4%" : "Leak detected · 1.2% CVR"}
              </span>
              <span className="tabular-nums">
                {isFixed ? "+$3,400/mo recovered" : "-$3,400/mo wasted"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive 3-Step Phase Controls (Interruptible) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 rounded-full border border-slate-200/90 bg-white/95 p-1 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          {PHASE_LABELS.map((item) => {
            const active = phase === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectPhase(item.id)}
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
          Real desktop capture · click any step
        </span>
      </div>
    </div>
  );
}
