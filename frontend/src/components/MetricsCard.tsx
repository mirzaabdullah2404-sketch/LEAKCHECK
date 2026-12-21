"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Check, Copy, ExternalLink } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import type { AuditReport } from "@/types/audit";

interface MetricsCardProps {
  report: AuditReport;
}

function toSummaryBullets(text: string): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  const lines = trimmed
    .split(/\n+/)
    .map((line) => line.replace(/^[-*•]\s*/, "").trim())
    .filter(Boolean);
  if (lines.length >= 2) return lines.slice(0, 4);

  // Split single-paragraph summaries into crisp sentence bullets
  const sentences = trimmed
    .split(/(?<=[.!?])\s+(?=[A-Z0-9$])/)
    .map((s) => s.trim())
    .filter(Boolean);
  return sentences.slice(0, 4);
}

function safeExternalHref(url: string): string {
  return /^https?:\/\//i.test(url.trim()) ? url.trim() : "#";
}

export function MetricsCard({ report }: MetricsCardProps) {
  const fm = report.financial_metrics;
  const summaryBullets = toSummaryBullets(report.executive_summary);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const cardRef = useRef<HTMLElement | null>(null);
  const scoreRef = useRef<HTMLSpanElement | null>(null);
  const leakRef = useRef<HTMLDivElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  async function handleCopyReport() {
    const lines = [
      `# LeakCheck Audit — ${report.url}`,
      `Efficiency Score: ${report.efficiency_score}/100 | Monthly Ad Leak: ${formatCurrency(fm.estimated_monthly_leak, { wholeWhenLarge: true })} | CVR: ${fm.conversion_rate}% (Target ${fm.benchmark_rate}%) | CPA: ${formatCurrency(fm.cpa)}`,
      "",
      "## Key Takeaways",
      ...summaryBullets.map((b) => `- ${b}`),
      "",
      "## Prioritized Issues",
      ...report.flaws.map(
        (f, i) =>
          `${i + 1}. [${f.severity}] ${f.title} (${f.category})\n   - Evidence: ${f.evidence}\n   - Impact: ${f.impact_explanation}\n   - Fix: ${f.recommended_fix}`,
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in non-HTTPS context
    }
  }

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      if (scoreRef.current) {
        const sObj = { val: 0 };
        gsap.to(sObj, {
          val: report.efficiency_score,
          duration: 0.9,
          ease: "power3.out",
          onUpdate: () => {
            if (scoreRef.current) {
              scoreRef.current.textContent = String(Math.round(sObj.val));
            }
          },
        });
      }
      if (leakRef.current) {
        const lObj = { val: 0 };
        gsap.to(lObj, {
          val: fm.estimated_monthly_leak,
          duration: 1.0,
          ease: "power3.out",
          onUpdate: () => {
            if (leakRef.current) {
              leakRef.current.textContent = formatCurrency(lObj.val, { wholeWhenLarge: true });
            }
          },
        });
      }
      if (barRef.current) {
        gsap.fromTo(
          barRef.current,
          { scaleX: 0, transformOrigin: "left center" },
          { scaleX: 1, duration: 0.95, ease: "power3.out" },
        );
      }
    }, cardRef);
    return () => ctx.revert();
  }, [report.efficiency_score, fm.estimated_monthly_leak, fm.conversion_rate]);

  const scoreTone =
    report.efficiency_score >= 75
      ? "text-[#059669] bg-[#ECFDF5] border-[#10B981]/40 dark:text-[#34D399] dark:bg-[#10B981]/15"
      : report.efficiency_score >= 50
        ? "text-amber-800 bg-[#FFF7ED] border-[#F59E0B]/40 dark:text-amber-300 dark:bg-[#F59E0B]/15"
        : "text-[#F97316] bg-[#FFF7ED] border-[#F97316]/40 dark:text-[#FB923C] dark:bg-[#F97316]/15";

  const cvrRatioPct =
    fm.benchmark_rate > 0
      ? Math.min(100, Math.round((fm.conversion_rate / fm.benchmark_rate) * 100))
      : 0;

  return (
    <section
      ref={cardRef}
      className="pop-in pop-hover overflow-hidden rounded-xl border border-[#E2E8F0] bg-white/95 shadow-[0_8px_24px_rgba(15,23,42,0.08)] backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/92 dark:shadow-[0_12px_30px_rgba(0,0,0,0.45)]"
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] px-5 py-4 dark:border-slate-800">
        <div className="min-w-0 flex-1">
          <a
            href={safeExternalHref(report.url)}
            target="_blank"
            rel="noopener noreferrer"
            title={report.url}
            className="inline-flex max-w-full items-center gap-1.5 font-mono text-sm font-bold text-[#064E3B] hover:text-[#047857] hover:underline dark:text-[#34D399] dark:hover:text-[#10B981]"
          >
            <span className="truncate">{report.url}</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </a>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopyReport()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-semibold text-[#064E3B] transition hover:border-[#F97316] hover:text-[#F97316] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] dark:border-slate-700 dark:bg-slate-800 dark:text-[#34D399] dark:hover:border-[#F97316] dark:hover:text-[#F97316]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy
              </>
            )}
          </button>

          <div className={`flex items-baseline gap-1 rounded-lg border px-3 py-1.5 ${scoreTone}`}>
            <span ref={scoreRef} className="font-mono text-xl font-bold tabular-nums leading-none">
              {report.efficiency_score}
            </span>
            <span className="font-mono text-xs opacity-70">/100</span>
            <span className="ml-1 text-[11px] font-semibold">Efficiency</span>
          </div>
        </div>
      </div>

      {/* Warnings Banner */}
      {report.warnings.length > 0 && (
        <div className="border-b border-amber-200 bg-amber-50/70 px-5 py-2 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          {report.warnings.join(" · ")}
        </div>
      )}

      {/* Primary KPI Strip */}
      <div className="grid divide-y divide-[#E2E8F0] dark:divide-slate-800 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="pop-in pop-hover bg-[#FFF7ED] p-5 dark:bg-[#F97316]/10">
          <div className="text-xs font-medium text-slate-600 dark:text-slate-300">Monthly Ad Leak</div>
          <div ref={leakRef} className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#F97316]">
            {formatCurrency(fm.estimated_monthly_leak, { wholeWhenLarge: true })}
          </div>
          <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">{fm.bottleneck_diagnosis}</div>
        </div>

        <div className="pop-in pop-delay-1 pop-hover p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Conversion Rate</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {fm.conversion_rate}%
            </span>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              Target: {fm.benchmark_rate}%
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-slate-800">
            <div
              ref={barRef}
              className={`h-full rounded-full ${
                fm.conversion_rate >= fm.benchmark_rate ? "bg-[#10B981]" : "bg-[#F97316]"
              }`}
              style={{ width: `${cvrRatioPct}%` }}
            />
          </div>
        </div>

        <div className="pop-in pop-delay-2 pop-hover p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Actual CPA</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {formatCurrency(fm.cpa)}
          </div>
          <div className="mt-1 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            Target {formatCurrency(fm.benchmark_cpa)} · CPC {formatCurrency(fm.cpc)}
          </div>
        </div>
      </div>

      {/* Scannable Bullet Takeaways */}
      <div className="border-t border-[#E2E8F0] px-5 py-4 dark:border-slate-800">
        <div className="text-xs font-bold uppercase tracking-wider text-[#064E3B] dark:text-[#34D399]">
          Key Takeaways
        </div>

        <ul className="mt-2.5 space-y-2">
          {summaryBullets.map((bullet, idx) => (
            <li
              key={idx}
              style={{ animationDelay: `${idx * 65}ms` }}
              className="pop-in flex items-start gap-2.5 text-sm font-medium leading-snug text-slate-900 dark:text-emerald-100"
            >
              <span
                aria-hidden="true"
                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#059669] dark:bg-[#10B981]"
              />
              <span>{bullet}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
