"use client";

import { useEffect, useState } from "react";

interface GhostTypeProps {
  text: string;
  className?: string;
  /** Milliseconds per character reveal */
  speed?: number;
  /** Number of trailing "ghost" preview characters ahead of the settled text */
  ghostTrail?: number;
  /** Delay before animation starts (ms) */
  startDelay?: number;
}

export function GhostType({
  text,
  className = "",
  speed = 36,
  ghostTrail = 4,
  startDelay = 120,
}: GhostTypeProps) {
  const [cursor, setCursor] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      setReducedMotion(true);
      setCursor(text.length);
      return;
    }

    setCursor(0);
    let intervalId: number | null = null;
    const timeoutId = window.setTimeout(() => {
      intervalId = window.setInterval(() => {
        setCursor((prev) => {
          if (prev >= text.length) {
            if (intervalId !== null) window.clearInterval(intervalId);
            return prev;
          }
          return prev + 1;
        });
      }, speed);
    }, startDelay);

    return () => {
      window.clearTimeout(timeoutId);
      if (intervalId !== null) window.clearInterval(intervalId);
    };
  }, [text, speed, startDelay]);

  if (reducedMotion) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span className={className} aria-label={text}>
      {text.split("").map((char, idx) => {
        const isSettled = idx < cursor;
        const ghostDist = idx - cursor;
        const isGhost = ghostDist >= 0 && ghostDist < ghostTrail;

        let style: React.CSSProperties;
        if (isSettled) {
          style = {
            opacity: 1,
            filter: "blur(0px)",
            transform: "translateY(0px)",
            transition: "opacity 220ms ease-out, filter 240ms ease-out, transform 220ms ease-out",
          };
        } else if (isGhost) {
          const fade = Math.max(0.12, 0.45 - ghostDist * 0.1);
          const blurPx = 1.5 + ghostDist * 1.4;
          style = {
            opacity: fade,
            filter: `blur(${blurPx}px)`,
            transform: `translateY(${2 + ghostDist * 1.5}px)`,
            transition: "opacity 180ms ease-out, filter 180ms ease-out, transform 180ms ease-out",
          };
        } else {
          style = {
            opacity: 0,
            filter: "blur(6px)",
            transform: "translateY(6px)",
          };
        }

        return (
          <span
            key={idx}
            aria-hidden="true"
            className="inline-block whitespace-pre"
            style={style}
          >
            {char}
          </span>
        );
      })}
    </span>
  );
}
