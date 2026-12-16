"use client";

import type { ReactNode } from "react";

interface MarkdownTextProps {
  content: string;
}

function renderInline(text: string): ReactNode[] {
  // Split on **bold** and `code` tokens safely without dangerouslySetInnerHTML
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#0F172A] dark:text-white">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith("`") && token.endsWith("`") && token.length > 2) {
      return (
        <code
          key={idx}
          className="rounded bg-[#F8FAFC] px-1 py-0.5 font-mono text-[11px] text-[#0F172A] ring-1 ring-[#E2E8F0] dark:bg-slate-900 dark:text-emerald-200 dark:ring-slate-700"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{token}</span>;
  });
}

export function MarkdownText({ content }: MarkdownTextProps) {
  const blocks = content.trim().split(/\n{2,}/);

  return (
    <div className="space-y-2 text-[13px] leading-relaxed text-[#0F172A] dark:text-slate-100">
      {blocks.map((block, bIdx) => {
        const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
        const isBulletList = lines.length > 0 && lines.every((l) => /^[-*•]\s+/.test(l));
        const isOrderedList = lines.length > 0 && lines.every((l) => /^\d+\.\s+/.test(l));

        if (isBulletList) {
          return (
            <ul key={bIdx} className="space-y-1 pl-4 list-disc marker:text-stone-400">
              {lines.map((line, lIdx) => (
                <li key={lIdx}>{renderInline(line.replace(/^[-*•]\s+/, ""))}</li>
              ))}
            </ul>
          );
        }

        if (isOrderedList) {
          return (
            <ol key={bIdx} className="space-y-1 pl-4 list-decimal marker:text-stone-500">
              {lines.map((line, lIdx) => (
                <li key={lIdx}>{renderInline(line.replace(/^\d+\.\s+/, ""))}</li>
              ))}
            </ol>
          );
        }

        return (
          <p key={bIdx} className="whitespace-pre-wrap">
            {renderInline(block)}
          </p>
        );
      })}
    </div>
  );
}
