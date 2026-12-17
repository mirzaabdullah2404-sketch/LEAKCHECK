"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface GlyphLotteryProps {
  text: string;
  className?: string;
  glyphs?: string;
  durationMs?: number;
  replayOnHover?: boolean;
}

const DEFAULT_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

interface CharState {
  char: string;
  locked: boolean;
}

export function GlyphLottery({
  text,
  className = "",
  glyphs = DEFAULT_GLYPHS,
  durationMs = 2200,
  replayOnHover = true,
}: GlyphLotteryProps) {
  const [chars, setChars] = useState<CharState[]>(() =>
    Array.from(text).map((char) => ({ char, locked: true })),
  );
  const rafRef = useRef<number | null>(null);
  const runningRef = useRef(false);

  const runLottery = useCallback(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setChars(Array.from(text).map((char) => ({ char, locked: true })));
      return;
    }
    if (runningRef.current) return;
    runningRef.current = true;

    const target = Array.from(text);
    const total = target.length;
    const start = performance.now();
    let lastTick = 0;

    const step = (now: number) => {
      const elapsed = now - start;
      const rawProgress = Math.min(1, elapsed / durationMs);
      // Smooth ease-out curve so letters glide in and settle gently
      const eased = 1 - Math.pow(1 - rawProgress, 2.2);

      // Calm 65ms cadence (~15fps) for smooth, readable slot-reel motion
      if (now - lastTick >= 65 || rawProgress >= 1) {
        lastTick = now;
        const lockedCount = Math.floor(eased * total);
        const next: CharState[] = target.map((ch, idx) => {
          if (ch === " " || ch === "\n") {
            return { char: ch, locked: true };
          }
          if (idx < lockedCount || rawProgress >= 1) {
            return { char: ch, locked: true };
          }
          // Only scramble a rolling window of ~6 letters ahead of the lock wave
          if (idx > lockedCount + 6) {
            return { char: ch, locked: false };
          }
          const randIdx = Math.floor(Math.random() * glyphs.length);
          return { char: glyphs[randIdx], locked: false };
        });
        setChars(next);
      }

      if (rawProgress < 1) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        setChars(target.map((char) => ({ char, locked: true })));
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
      <span aria-hidden="true">
        {chars.map((item, idx) => (
          <span
            key={idx}
            className={`transition-opacity duration-200 ${
              item.locked ? "opacity-100" : "opacity-60"
            }`}
          >
            {item.char}
          </span>
        ))}
      </span>
    </span>
  );
}
