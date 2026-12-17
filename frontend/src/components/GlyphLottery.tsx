"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface GlyphLotteryProps {
  text: string;
  className?: string;
  glyphs?: string;
  durationMs?: number;
  replayOnHover?: boolean;
}

const DEFAULT_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789%$#&";

export function GlyphLottery({
  text,
  className = "",
  glyphs = DEFAULT_GLYPHS,
  durationMs = 950,
  replayOnHover = true,
}: GlyphLotteryProps) {
  const [display, setDisplay] = useState(text);
  const rafRef = useRef<number | null>(null);
  const runningRef = useRef(false);

  const runLottery = useCallback(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplay(text);
      return;
    }
    if (runningRef.current) return;
    runningRef.current = true;

    const chars = Array.from(text);
    const total = chars.length;
    const start = performance.now();
    let lastTick = 0;

    const step = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / durationMs);

      // Throttle glyph swaps to ~30fps for crisp mechanical lottery readability
      if (now - lastTick >= 33 || progress >= 1) {
        lastTick = now;
        const lockedCount = Math.floor(progress * total);
        const next = chars
          .map((ch, idx) => {
            if (ch === " " || ch === "\n") return ch;
            if (idx < lockedCount) return ch;
            const randIdx = Math.floor(Math.random() * glyphs.length);
            return glyphs[randIdx];
          })
          .join("");
        setDisplay(next);
      }

      if (progress < 1) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        setDisplay(text);
        runningRef.current = false;
        rafRef.current = null;
      }
    };

    rafRef.current = window.requestAnimationFrame(step);
  }, [durationMs, glyphs, text]);

  useEffect(() => {
    runLottery();
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
      runningRef.current = false;
    };
  }, [runLottery]);

  return (
    <span
      className={className}
      aria-label={text}
      onMouseEnter={replayOnHover ? runLottery : undefined}
    >
      <span aria-hidden="true">{display}</span>
    </span>
  );
}
