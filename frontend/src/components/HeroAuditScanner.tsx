"use client";

import { useEffect, useRef } from "react";
import { Lock } from "lucide-react";

interface Waypoint {
  x: number; // 0..1 normalized stage width
  y: number; // 0..1 normalized stage height
  dwellMs: number;
  radius: number;
  color: [number, number, number]; // RGB for thermal heat blob
}

const WAYPOINTS: Waypoint[] = [
  { x: 0.28, y: 0.36, dwellMs: 950, radius: 52, color: [249, 115, 22] }, // Headline
  { x: 0.25, y: 0.67, dwellMs: 1100, radius: 56, color: [234, 88, 12] }, // CTA hesitation
  { x: 0.74, y: 0.44, dwellMs: 900, radius: 48, color: [16, 185, 129] }, // Hero metric card
  { x: 0.29, y: 0.52, dwellMs: 850, radius: 44, color: [245, 158, 11] }, // Body copy
  { x: 0.82, y: 0.14, dwellMs: 800, radius: 40, color: [16, 185, 129] }, // Sign up button
];

const BBOXES = [
  {
    label: "HEADLINE · 94%",
    pos: "left-[4%] top-[23%] h-[23%] w-[49%]",
    pillPos: "-top-2.5 right-1",
    border: "border-[#10B981]/80",
    pill: "bg-[#059669] text-white",
    delay: "480ms",
  },
  {
    label: "CTA · WEAK",
    pos: "left-[4%] top-[61%] h-[15%] w-[30%]",
    pillPos: "-bottom-2.5 left-1",
    border: "border-[#F97316]/90",
    pill: "bg-[#F97316] text-white",
    delay: "620ms",
  },
  {
    label: "HERO CARD · 88%",
    pos: "right-[4%] top-[23%] h-[53%] w-[40%]",
    pillPos: "-bottom-2.5 right-1",
    border: "border-[#10B981]/75",
    pill: "bg-[#059669] text-white",
    delay: "740ms",
  },
  {
    label: "SIGN UP · 72%",
    pos: "right-[4%] top-[6%] h-[12%] w-[20%]",
    pillPos: "-bottom-2.5 right-0",
    border: "border-slate-500/70",
    pill: "bg-slate-800 text-white dark:bg-slate-700",
    delay: "860ms",
  },
  {
    label: "PROOF · MISSING",
    pos: "left-[4%] bottom-[5%] h-[13%] w-[52%]",
    pillPos: "-top-2.5 right-1",
    border: "border-[#EA580C]/85",
    pill: "bg-[#EA580C] text-white",
    delay: "980ms",
  },
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export function HeroAuditScanner() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cursorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const cursor = cursorRef.current;
    if (!stage || !canvas || !cursor) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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

    const paintBlob = (nx: number, ny: number, radius: number, rgb: [number, number, number], alpha: number) => {
      const cx = nx * width;
      const cy = ny * height;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      grad.addColorStop(0, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`);
      grad.addColorStop(0.55, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha * 0.42})`);
      grad.addColorStop(1, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(stage);

    // Reduced motion: render one crisp static heatmap snapshot and hide moving cursor
    if (reducedMotion) {
      WAYPOINTS.forEach((wp) => paintBlob(wp.x, wp.y, wp.radius, wp.color, 0.34));
      cursor.style.opacity = "0";
      return () => ro.disconnect();
    }

    let rafId = 0;
    let wpIdx = 0;
    let phase: "move" | "dwell" | "fade" = "move";
    let phaseStart = performance.now();
    let fromX = WAYPOINTS[WAYPOINTS.length - 1].x;
    let fromY = WAYPOINTS[WAYPOINTS.length - 1].y;
    let lastPaintAt = 0;
    const MOVE_MS = 680;
    const FADE_MS = 750;

    const tick = (now: number) => {
      if (document.hidden) {
        phaseStart = now;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const target = WAYPOINTS[wpIdx];
      const elapsed = now - phaseStart;

      if (phase === "move") {
        const t = Math.min(1, elapsed / MOVE_MS);
        const eased = easeOutCubic(t);
        const curX = lerp(fromX, target.x, eased);
        const curY = lerp(fromY, target.y, eased);
        cursor.style.transform = `translate3d(${curX * width}px, ${curY * height}px, 0)`;

        if (now - lastPaintAt > 70) {
          paintBlob(curX, curY, target.radius * 0.45, target.color, 0.055);
          lastPaintAt = now;
        }
        if (t >= 1) {
          phase = "dwell";
          phaseStart = now;
        }
      } else if (phase === "dwell") {
        cursor.style.transform = `translate3d(${target.x * width}px, ${target.y * height}px, 0)`;
        if (now - lastPaintAt > 90) {
          paintBlob(target.x, target.y, target.radius, target.color, 0.085);
          lastPaintAt = now;
        }
        if (elapsed >= target.dwellMs) {
          fromX = target.x;
          fromY = target.y;
          wpIdx += 1;
          if (wpIdx >= WAYPOINTS.length) {
            wpIdx = 0;
            phase = "fade";
            canvas.style.opacity = "0";
          } else {
            phase = "move";
          }
          phaseStart = now;
        }
      } else if (phase === "fade") {
        if (elapsed >= FADE_MS) {
          ctx.clearRect(0, 0, width, height);
          canvas.style.opacity = "1";
          phase = "move";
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
  }, []);

  return (
    <div className="w-full space-y-2">
      <div className="lc-browser-lift lc-card-shadow overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-950 dark:border-slate-700/90">
        {/* Browser Chrome */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/95 px-3.5 py-2.5">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400/90" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/90" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/90" />
          </div>

          <div className="flex min-w-0 flex-1 items-center justify-center">
            <div className="inline-flex max-w-[180px] items-center gap-1.5 rounded-md bg-slate-800/90 px-3 py-1 font-mono text-[10px] text-slate-300">
              <Lock className="h-2.5 w-2.5 shrink-0 text-[#34D399]" aria-hidden="true" />
              <span className="truncate">yoursite.com/offer</span>
            </div>
          </div>

          <div className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#F97316]/35 bg-[#F97316]/15 px-2.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.12em] text-[#FB923C]">
            <span className="lc-live-dot h-1.5 w-1.5 rounded-full bg-[#F97316]" aria-hidden="true" />
            Live Scan
          </div>
        </div>

        {/* Interactive Mock Landing Page + Heatmap + Bounding Boxes */}
        <div
          ref={stageRef}
          className="relative aspect-[16/10] w-full overflow-hidden bg-white p-4 select-none dark:bg-slate-900"
        >
          {/* Underlying Mock Landing Page Wireframe */}
          <div className="flex h-full flex-col justify-between">
            {/* Mock Nav */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="h-3.5 w-3.5 rounded-md bg-[#059669]" />
                <span className="text-[11px] font-extrabold tracking-tight text-slate-900 dark:text-white">
                  AcmeSaaS
                </span>
              </div>
              <div className="hidden items-center gap-3 text-[9px] font-medium text-slate-500 sm:flex">
                <span>Features</span>
                <span>Pricing</span>
                <span>Docs</span>
              </div>
              <div className="rounded-full bg-slate-900 px-2.5 py-1 text-[9px] font-semibold text-white dark:bg-slate-700">
                Sign up
              </div>
            </div>

            {/* Mock Hero Split */}
            <div className="grid flex-1 grid-cols-12 items-center gap-3 py-3">
              <div className="col-span-7 space-y-2">
                <div className="inline-block rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[8px] font-bold uppercase tracking-wider text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  Cloud analytics
                </div>
                <div className="text-sm font-extrabold leading-tight tracking-tight text-slate-900 dark:text-white sm:text-base">
                  Grow revenue faster with unified data
                </div>
                <div className="space-y-1">
                  <div className="h-1.5 w-11/12 rounded-full bg-slate-200 dark:bg-slate-700" />
                  <div className="h-1.5 w-8/12 rounded-full bg-slate-200 dark:bg-slate-700" />
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <span className="rounded-lg bg-[#F97316] px-2.5 py-1 text-[9px] font-bold text-white">
                    Learn More
                  </span>
                  <span className="rounded-lg border border-slate-200 px-2 py-1 text-[9px] font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300">
                    Watch demo
                  </span>
                </div>
              </div>

              <div className="col-span-5 h-full rounded-xl border border-slate-200 bg-gradient-to-br from-[#ECFDF5] to-[#FFF7ED] p-2.5 dark:border-slate-700 dark:from-emerald-950/60 dark:to-orange-950/40">
                <div className="flex items-center justify-between text-[8px] font-bold text-slate-500 dark:text-slate-400">
                  <span>CONVERSIONS</span>
                  <span className="text-[#059669] dark:text-[#34D399]">1.2%</span>
                </div>
                <div className="mt-3 flex items-end gap-1.5 h-12">
                  <div className="w-1/5 rounded-t bg-[#10B981]/35 h-[35%]" />
                  <div className="w-1/5 rounded-t bg-[#10B981]/45 h-[52%]" />
                  <div className="w-1/5 rounded-t bg-[#F97316]/60 h-[40%]" />
                  <div className="w-1/5 rounded-t bg-[#10B981]/65 h-[74%]" />
                  <div className="w-1/5 rounded-t bg-[#F97316] h-[88%]" />
                </div>
                <div className="mt-2.5 flex items-center justify-between rounded-md bg-white/90 px-2 py-1 font-mono text-[8px] font-bold text-[#EA580C] dark:bg-slate-900/90 dark:text-[#FB923C]">
                  <span>LEAK</span>
                  <span>-$3,400/mo</span>
                </div>
              </div>
            </div>

            {/* Mock Bottom Trust Strip */}
            <div className="flex items-center gap-2 border-t border-slate-100 pt-2 dark:border-slate-800">
              <div className="h-2 w-14 rounded bg-slate-200/80 dark:bg-slate-800" />
              <div className="h-2 w-12 rounded bg-slate-200/80 dark:bg-slate-800" />
              <div className="h-2 w-16 rounded bg-slate-200/80 dark:bg-slate-800" />
            </div>
          </div>

          {/* Live 2D Thermal Attention Heatmap Canvas */}
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full mix-blend-multiply transition-opacity duration-700 dark:mix-blend-screen"
          />

          {/* Vertical Scanner Beam */}
          <div
            aria-hidden="true"
            className="lc-scan-beam pointer-events-none absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-transparent via-[#F97316]/35 to-[#10B981]/25 border-r-2 border-[#F97316]"
          />

          {/* Staggered Per-Element CRO Bounding Boxes */}
          {BBOXES.map((box) => (
            <div
              key={box.label}
              aria-hidden="true"
              style={{ animationDelay: box.delay }}
              className={`lc-bbox-reveal pointer-events-none absolute rounded-md border ${box.border} ${box.pos}`}
            >
              <span
                className={`absolute ${box.pillPos} whitespace-nowrap rounded px-1.5 py-0.5 font-mono text-[8px] font-bold tracking-wider shadow-xs ${box.pill}`}
              >
                {box.label}
              </span>
            </div>
          ))}

          {/* Simulated Visitor Cursor (transform-only) */}
          <div
            ref={cursorRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 z-10 -ml-1 -mt-1 will-change-transform"
          >
            <svg width="16" height="18" viewBox="0 0 16 18" fill="none">
              <path
                d="M1.5 1.5L13.5 9.2L7.7 10.4L5.2 15.8L1.5 1.5Z"
                fill="#0F172A"
                stroke="#FFFFFF"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      </div>

      <p className="text-right font-mono text-[10px] text-slate-600 dark:text-slate-400">
        Simulated scan preview on a sample page.
      </p>
    </div>
  );
}
