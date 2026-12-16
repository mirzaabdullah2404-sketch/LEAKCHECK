"use client";

import { useEffect, useRef } from "react";

interface DottedWavesProps {
  spacing?: number;
  size?: number;
  jump?: number;
  speed?: number;
  frequency?: number;
  turbulence?: number;
  drift?: number;
  depth?: number;
  perspective?: number;
  wake?: number;
  splash?: number;
  rippleSpeed?: number;
  interactive?: boolean;
  theme?: "light" | "dark";
  className?: string;
}

interface Ripple {
  x: number;
  y: number;
  bornAt: number;
}

// Fast deterministic 2D smooth value noise for organic ribbon waves
function hash2D(ix: number, iy: number): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2D(ix, iy);
  const b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1);
  const d = hash2D(ix + 1, iy + 1);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function DottedWaves({
  spacing = 20,
  size = 8.5,
  jump = 3.0,
  speed = 0.25,
  frequency = 0.08,
  turbulence = 0.25,
  drift = 0.06,
  depth = 0.5,
  perspective = 1.2,
  wake = 1.0,
  splash = 1.0,
  rippleSpeed = 10.0,
  interactive = true,
  theme = "light",
  className = "",
}: DottedWavesProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId = 0;
    let width = 0;
    let height = 0;

    // Interactive pointer wake + click splash ripples
    const pointer = { x: -9999, y: -9999, vx: 0, vy: 0, active: false };
    const ripples: Ripple[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!interactive) return;
      const rect = canvas.getBoundingClientRect();
      const nx = e.clientX - rect.left;
      const ny = e.clientY - rect.top;
      pointer.vx = pointer.active ? (nx - pointer.x) * 0.35 : 0;
      pointer.vy = pointer.active ? (ny - pointer.y) * 0.35 : 0;
      pointer.x = nx;
      pointer.y = ny;
      pointer.active = true;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!interactive || splash <= 0) return;
      const rect = canvas.getBoundingClientRect();
      ripples.push({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        bornAt: performance.now(),
      });
      if (ripples.length > 6) ripples.shift();
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    if (interactive && !reducedMotion) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      window.addEventListener("pointerleave", onPointerLeave, { passive: true });
      window.addEventListener("pointerdown", onPointerDown, { passive: true });
    }

    // Theme-matched Back (slate) -> Mid (emerald) -> Front crest (vibrant orange)
    const backRGB = theme === "dark" ? [51, 65, 85] : [203, 213, 225];
    const midRGB = theme === "dark" ? [16, 185, 129] : [5, 150, 105];
    const frontRGB = [249, 115, 22]; // #F97316 Vibrant Orange

    const maxRadius = size * 0.5;
    const baseAmplitude = jump * spacing * 0.42;

    const draw = (now: number) => {
      ctx.clearRect(0, 0, width, height);
      const t = reducedMotion ? 0 : (now / 1000) * speed * 2.4;
      const driftOffset = t * drift * 10;

      // Decay pointer velocity smoothly
      pointer.vx *= 0.92;
      pointer.vy *= 0.92;

      // Prune expired ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        if (now - ripples[i].bornAt > 2600) {
          ripples.splice(i, 1);
        }
      }

      const cols = Math.ceil(width / spacing) + 2;
      const rows = Math.ceil(height / spacing) + 2;

      for (let r = 0; r < rows; r++) {
        const baseY = r * spacing;
        for (let c = 0; c < cols; c++) {
          const baseX = c * spacing;

          // Organic Noise pattern + turbulence harmonic
          const nx = c * frequency + driftOffset;
          const ny = r * frequency * 0.85 - driftOffset * 0.4;
          const n1 = smoothNoise(nx + t * 0.9, ny) * 2 - 1;
          const n2 = smoothNoise(nx * 2.1 - t * 1.3, ny * 2.1 + t * 0.6) * 2 - 1;
          let z = n1 * (1 - turbulence) + n2 * turbulence;

          // Interactive mouse wake + click splash ripple
          let wakeBoost = 0;
          if (interactive && pointer.active && wake > 0) {
            const dx = baseX - pointer.x;
            const dy = baseY - pointer.y;
            const distSq = dx * dx + dy * dy;
            const wakeRadius = 150;
            if (distSq < wakeRadius * wakeRadius) {
              const falloff = 1 - Math.sqrt(distSq) / wakeRadius;
              const smoothFalloff = falloff * falloff * (3 - 2 * falloff);
              wakeBoost = smoothFalloff * wake * 0.85;
              z += wakeBoost;
            }
          }

          for (let i = 0; i < ripples.length; i++) {
            const rip = ripples[i];
            const ageSec = (now - rip.bornAt) / 1000;
            const waveRadius = ageSec * rippleSpeed * 32;
            const dx = baseX - rip.x;
            const dy = baseY - rip.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const band = Math.abs(dist - waveRadius);
            if (band < 65) {
              const env = (1 - band / 65) * Math.max(0, 1 - ageSec / 2.4);
              const pulse = Math.sin((band / 65) * Math.PI) * env * splash;
              z += pulse * 1.1;
              wakeBoost = Math.max(wakeBoost, pulse);
            }
          }

          // Clamp depth factor [0..1] for Perspective + Shrink + Color By Depth
          const depthNorm = Math.max(0, Math.min(1, (z + 1) * 0.5));
          const perspScale = 1 - depth * (1 - depthNorm) * (perspective * 0.65);
          const yOffset = -z * baseAmplitude;
          const drawY = baseY + yOffset;
          const radius = Math.max(0.65, maxRadius * Math.max(0.32, perspScale));

          // Color By Depth: Back (stone) -> Mid (ink) -> Front crest (orange)
          let rCol: number;
          let gCol: number;
          let bCol: number;
          if (depthNorm < 0.65) {
            const k = depthNorm / 0.65;
            rCol = Math.round(lerp(backRGB[0], midRGB[0], k));
            gCol = Math.round(lerp(backRGB[1], midRGB[1], k));
            bCol = Math.round(lerp(backRGB[2], midRGB[2], k));
          } else {
            const k = (depthNorm - 0.65) / 0.35;
            rCol = Math.round(lerp(midRGB[0], frontRGB[0], k));
            gCol = Math.round(lerp(midRGB[1], frontRGB[1], k));
            bCol = Math.round(lerp(midRGB[2], frontRGB[2], k));
          }

          const alpha = Math.min(0.85, 0.14 + depthNorm * 0.52 + wakeBoost * 0.25);

          ctx.beginPath();
          ctx.arc(baseX, drawY, radius, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${alpha.toFixed(3)})`;
          ctx.fill();
        }
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      if (interactive && !reducedMotion) {
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerleave", onPointerLeave);
        window.removeEventListener("pointerdown", onPointerDown);
      }
    };
  }, [
    depth,
    drift,
    frequency,
    interactive,
    jump,
    perspective,
    rippleSpeed,
    size,
    spacing,
    speed,
    splash,
    theme,
    turbulence,
    wake,
  ]);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-0 overflow-hidden ${className}`}
    >
      <canvas ref={canvasRef} className="h-full w-full" />
    </div>
  );
}
