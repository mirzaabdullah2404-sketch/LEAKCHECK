"use client";

import { useEffect, useRef } from "react";

interface DottedWavesProps {
  dotColor?: string;
  accentColor?: string;
  spacing?: number;
  waveSpeed?: number;
  waveAmplitude?: number;
  className?: string;
}

export function DottedWaves({
  dotColor = "rgba(24, 24, 27, 0.26)",
  accentColor = "rgba(234, 88, 12, 0.58)",
  spacing = 26,
  waveSpeed = 0.0018,
  waveAmplitude = 18,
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

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const draw = (time: number) => {
      ctx.clearRect(0, 0, width, height);
      const cols = Math.ceil(width / spacing) + 2;
      const rows = Math.ceil(height / spacing) + 2;
      const t = reducedMotion ? 0 : time * waveSpeed;

      for (let r = 0; r < rows; r++) {
        const baseY = r * spacing;
        for (let c = 0; c < cols; c++) {
          const baseX = c * spacing;
          const wave =
            Math.sin(c * 0.28 + t) * Math.cos(r * 0.22 - t * 0.7) * waveAmplitude +
            Math.sin((c + r) * 0.16 + t * 0.8) * (waveAmplitude * 0.4);

          const y = baseY + wave;
          const normalized = (wave / (waveAmplitude * 1.4) + 1) * 0.5;
          const radius = 1.5 + normalized * 1.9;

          ctx.beginPath();
          ctx.arc(baseX, y, radius, 0, Math.PI * 2);
          ctx.fillStyle = normalized > 0.72 ? accentColor : dotColor;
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
    };
  }, [accentColor, dotColor, spacing, waveAmplitude, waveSpeed]);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-0 overflow-hidden ${className}`}
    >
      <canvas ref={canvasRef} className="h-full w-full" />
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 65% 55% at 50% 42%, rgba(248, 247, 244, 0.45) 0%, rgba(248, 247, 244, 0.05) 65%, rgba(248, 247, 244, 0.25) 100%)",
        }}
      />
    </div>
  );
}
