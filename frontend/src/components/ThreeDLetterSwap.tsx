"use client";

import { useState } from "react";

interface ThreeDLetterSwapProps {
  text: string;
  className?: string;
  swapColorClass?: string;
  staggerMs?: number;
}

/**
 * Zero-dependency 3D Letter Swap effect (React Bits 3d-letter-swap-tw style).
 * Rotates each character 90deg along the X-axis in a staggered wave on hover,
 * swapping between the primary face and a 3D bottom face.
 */
export function ThreeDLetterSwap({
  text,
  className = "",
  swapColorClass = "text-[#F97316]",
  staggerMs = 18,
}: ThreeDLetterSwapProps) {
  const [hovered, setHovered] = useState(false);

  const words = text.split(" ");
  let charIndex = 0;

  return (
    <span
      className={`inline-flex flex-wrap justify-center gap-x-[0.28em] cursor-pointer select-none ${className}`}
      style={{ perspective: "900px" }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <span className="sr-only">{text}</span>
      {words.map((word, wIdx) => (
        <span key={wIdx} aria-hidden="true" className="inline-flex">
          {Array.from(word).map((char, cIdx) => {
            const idx = charIndex++;
            const delay = `${idx * staggerMs}ms`;
            return (
              <span
                key={`${wIdx}-${cIdx}`}
                className="relative inline-block motion-reduce:transform-none"
                style={{
                  transformStyle: "preserve-3d",
                  transitionProperty: "transform",
                  transitionDuration: "420ms",
                  transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
                  transitionDelay: delay,
                  transform: hovered ? "rotateX(90deg)" : "rotateX(0deg)",
                }}
              >
                {/* Front face (default) */}
                <span
                  className="inline-block backface-hidden"
                  style={{
                    backfaceVisibility: "hidden",
                    transform: "translateZ(0.45em)",
                  }}
                >
                  {char}
                </span>

                {/* Bottom face (rotates into view on hover) */}
                <span
                  className={`absolute inset-0 inline-block backface-hidden ${swapColorClass}`}
                  style={{
                    backfaceVisibility: "hidden",
                    transform: "rotateX(-90deg) translateZ(0.45em)",
                  }}
                >
                  {char}
                </span>
              </span>
            );
          })}
        </span>
      ))}
    </span>
  );
}
