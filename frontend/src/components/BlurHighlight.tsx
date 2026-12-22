"use client";

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";

export interface BlurHighlightSegment {
  text: string;
  highlight?: "orange" | "emerald";
}

interface BlurHighlightProps {
  segments: BlurHighlightSegment[];
  className?: string;
  as?: "h2" | "p";
  id?: string;
  baseDelay?: number;
}

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

export function BlurHighlight({
  segments,
  className = "",
  as = "p",
  id,
  baseDelay = 0,
}: BlurHighlightProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { once: true, margin: "-12% 0px" });
  const reduced = useReducedMotion();

  let wordCursor = 0;

  const content = (
    <>
      {segments.map((seg, sIdx) => {
        const words = seg.text.split(/(\s+)/);
        const startIdx = wordCursor;
        const wordCount = words.filter((w) => w.trim().length > 0).length;
        wordCursor += wordCount;

        if (seg.highlight) {
          const bgClass =
            seg.highlight === "orange"
              ? "bg-[#F97316]/16 dark:bg-[#F97316]/25"
              : "bg-[#10B981]/16 dark:bg-[#10B981]/24";
          const textClass =
            seg.highlight === "orange"
              ? "text-[#EA580C] dark:text-[#FB923C]"
              : "text-[#059669] dark:text-[#34D399]";

          return (
            <span key={sIdx} className={`relative inline-block px-1 font-semibold ${textClass}`}>
              <motion.span
                aria-hidden="true"
                initial={reduced ? { scaleX: 1, opacity: 1 } : { scaleX: 0, opacity: 0.7 }}
                animate={inView ? { scaleX: 1, opacity: 1 } : undefined}
                transition={{
                  duration: 0.55,
                  delay: baseDelay + startIdx * 0.045 + 0.14,
                  ease: EASE_OUT,
                }}
                className={`pointer-events-none absolute inset-x-0 bottom-0.5 top-0.5 -z-10 origin-left rounded-md ${bgClass}`}
              />
              {words.map((token, wIdx) => {
                if (!token.trim()) return <span key={wIdx}>{token}</span>;
                const delay = baseDelay + (startIdx + wIdx * 0.5) * 0.045;
                return (
                  <motion.span
                    key={wIdx}
                    initial={
                      reduced
                        ? { opacity: 1, filter: "blur(0px)", y: 0 }
                        : { opacity: 0.12, filter: "blur(8px)", y: 6 }
                    }
                    animate={
                      inView ? { opacity: 1, filter: "blur(0px)", y: 0 } : undefined
                    }
                    transition={{ duration: 0.45, delay, ease: EASE_OUT }}
                    className="inline-block will-change-[transform,opacity,filter]"
                  >
                    {token}
                  </motion.span>
                );
              })}
            </span>
          );
        }

        return (
          <span key={sIdx}>
            {words.map((token, wIdx) => {
              if (!token.trim()) return <span key={wIdx}>{token}</span>;
              const delay = baseDelay + (startIdx + wIdx * 0.5) * 0.045;
              return (
                <motion.span
                  key={wIdx}
                  initial={
                    reduced
                      ? { opacity: 1, filter: "blur(0px)", y: 0 }
                      : { opacity: 0.12, filter: "blur(8px)", y: 6 }
                  }
                  animate={
                    inView ? { opacity: 1, filter: "blur(0px)", y: 0 } : undefined
                  }
                  transition={{ duration: 0.45, delay, ease: EASE_OUT }}
                  className="inline-block will-change-[transform,opacity,filter]"
                >
                  {token}
                </motion.span>
              );
            })}
          </span>
        );
      })}
    </>
  );

  return (
    <div ref={ref}>
      {as === "h2" ? (
        <h2 id={id} className={className}>
          {content}
        </h2>
      ) : (
        <p id={id} className={className}>
          {content}
        </p>
      )}
    </div>
  );
}
