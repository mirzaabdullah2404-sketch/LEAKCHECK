"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { ConsultantChat } from "@/components/ConsultantChat";
import { DemoPresets } from "@/components/DemoPresets";
import { FlawList } from "@/components/FlawList";
import { MetricsCard } from "@/components/MetricsCard";
import { fetchPresets, runAudit } from "@/lib/api";
import {
  INDUSTRY_OPTIONS,
  type AuditResponse,
  type IndustryCategory,
  type PresetSummary,
} from "@/types/audit";

const LOADING_STAGES = [
  "Validating URL & SSRF security guard",
  "Capturing page copy & 1280px WebP screenshot",
  "Running deterministic Python financial model",
  "Running multimodal AI conversion audit",
];

export default function HomePage() {
  const [presets, setPresets] = useState<PresetSummary[]>([]);
  const [loadingPresets, setLoadingPresets] = useState(true);

  // Form state
  const [url, setUrl] = useState("");
  const [adSpend, setAdSpend] = useState("4500");
  const [visitors, setVisitors] = useState("2000");
  const [conversions, setConversions] = useState("25");
  const [industry, setIndustry] = useState<IndustryCategory>("b2b_leadgen");
  const [forceRefresh, setForceRefresh] = useState(false);
  const [manualScreenshot, setManualScreenshot] = useState<string | null>(null);
  const [screenshotName, setScreenshotName] = useState<string | null>(null);

  // Execution state
  const [submitting, setSubmitting] = useState(false);
  const [stageIdx, setStageIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [activeAudit, setActiveAudit] = useState<AuditResponse | null>(null);

  useEffect(() => {
    let mounted = true;
    fetchPresets()
      .then((data) => {
        if (mounted) setPresets(data);
      })
      .catch(() => {
        // Backend may not be running yet; form error surfaces on submit
      })
      .finally(() => {
        if (mounted) setLoadingPresets(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!submitting) {
      setStageIdx(0);
      return;
    }
    const interval = setInterval(() => {
      setStageIdx((prev) => (prev < LOADING_STAGES.length - 1 ? prev + 1 : prev));
    }, 2400);
    return () => clearInterval(interval);
  }, [submitting]);

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) {
      setManualScreenshot(null);
      setScreenshotName(null);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Screenshot file must be under 5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setManualScreenshot(reader.result);
        setScreenshotName(file.name);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleAuditSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const parsedSpend = Number(adSpend);
    const parsedVisitors = Number(visitors);
    const parsedConversions = Number(conversions);

    if (!url.trim()) {
      setError("Enter a landing page URL to audit.");
      return;
    }
    if (!Number.isFinite(parsedSpend) || parsedSpend < 0.01) {
      setError("Monthly ad spend must be at least $0.01.");
      return;
    }
    if (!Number.isInteger(parsedVisitors) || parsedVisitors < 1) {
      setError("Monthly visitors must be a whole number >= 1.");
      return;
    }
    if (!Number.isInteger(parsedConversions) || parsedConversions < 0 || parsedConversions > parsedVisitors) {
      setError("Conversions must be between 0 and total visitors.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await runAudit({
        url: url.trim(),
        ad_spend: parsedSpend,
        visitors: parsedVisitors,
        conversions: parsedConversions,
        industry,
        force_refresh: forceRefresh,
        manual_screenshot_base64: manualScreenshot,
      });
      setActiveAudit(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Audit failed.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleSelectPreset(preset: PresetSummary) {
    setError(null);
    setActiveAudit({
      session_id: preset.session_id,
      report: preset.report,
      cached: true,
      scrape_tier: preset.report.scrape_tier,
      screenshot_base64: preset.screenshot_base64,
    });
  }

  function handleReset() {
    setActiveAudit(null);
    setError(null);
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Top Navbar */}
      <header className="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-sm font-black text-slate-950">
              LC
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-white">
                LeakCheck · Conversion & Ad-Spend Auditor
              </h1>
              <p className="text-[11px] text-slate-400">
                Deterministic funnel math · 3-tier scraper · Closed-book AI consultant
              </p>
            </div>
          </div>

          {activeAudit && (
            <button
              type="button"
              onClick={handleReset}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-emerald-500 hover:text-emerald-300"
            >
              ← New Audit
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {!activeAudit ? (
          /* STATE 1: INPUT & PRESETS */
          <div className="mx-auto max-w-3xl space-y-6">
            <div className="space-y-1.5 text-center">
              <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Find why your paid traffic isn&apos;t converting
              </h2>
              <p className="text-sm text-slate-400">
                Paste any landing page URL and campaign numbers to quantify monthly ad-spend leak
                and inspect evidence-backed flaws.
              </p>
            </div>

            <form
              onSubmit={handleAuditSubmit}
              className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-5 sm:p-6"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-300" htmlFor="audit-url">
                  Landing Page URL
                </label>
                <input
                  id="audit-url"
                  type="text"
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://creativerealm.vercel.app/portfolio"
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-300" htmlFor="ad-spend">
                    Monthly Ad Spend (USD)
                  </label>
                  <input
                    id="ad-spend"
                    type="number"
                    min="0.01"
                    step="any"
                    required
                    value={adSpend}
                    onChange={(e) => setAdSpend(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300" htmlFor="industry">
                    Industry Category
                  </label>
                  <select
                    id="industry"
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value as IndustryCategory)}
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  >
                    {INDUSTRY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label} ({opt.benchmark})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300" htmlFor="visitors">
                    Monthly Visitors
                  </label>
                  <input
                    id="visitors"
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={visitors}
                    onChange={(e) => setVisitors(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300" htmlFor="conversions">
                    Total Conversions
                  </label>
                  <input
                    id="conversions"
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={conversions}
                    onChange={(e) => setConversions(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Optional Controls: Screenshot Upload & Bypass Cache */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5 text-xs">
                <label className="flex cursor-pointer items-center gap-2 text-slate-300 hover:text-emerald-300">
                  <span className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 font-medium">
                    {screenshotName ? `Screenshot: ${screenshotName}` : "Optional: Upload Screenshot"}
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  {screenshotName && (
                    <button
                      type="button"
                      onClick={(ev) => {
                        ev.preventDefault();
                        setManualScreenshot(null);
                        setScreenshotName(null);
                      }}
                      className="text-rose-400 hover:underline"
                    >
                      Clear
                    </button>
                  )}
                </label>

                <label className="flex cursor-pointer items-center gap-2 text-slate-400">
                  <input
                    type="checkbox"
                    checked={forceRefresh}
                    onChange={(e) => setForceRefresh(e.target.checked)}
                    className="h-3.5 w-3.5 accent-emerald-500"
                  />
                  Bypass 2h scrape cache
                </label>
              </div>

              {error && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                  {error}
                </div>
              )}

              {submitting ? (
                <div className="space-y-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-emerald-300">
                    <span>Running Live Audit…</span>
                    <span>
                      Step {stageIdx + 1} of {LOADING_STAGES.length}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {LOADING_STAGES.map((label, i) => (
                      <div
                        key={label}
                        className={`flex items-center gap-2 text-xs ${
                          i < stageIdx
                            ? "text-emerald-400"
                            : i === stageIdx
                              ? "font-semibold text-white"
                              : "text-slate-500"
                        }`}
                      >
                        <span>{i < stageIdx ? "✓" : i === stageIdx ? "●" : "○"}</span>
                        <span>{label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <button
                  type="submit"
                  className="w-full rounded-xl bg-emerald-500 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-400"
                >
                  Run Conversion & Ad-Spend Audit
                </button>
              )}
            </form>

            <DemoPresets
              presets={presets}
              loading={loadingPresets}
              onSelect={handleSelectPreset}
            />
          </div>
        ) : (
          /* STATE 2: SPLIT-SCREEN REPORT + CLOSED-BOOK CONSULTANT */
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7 xl:col-span-8">
              <MetricsCard
                report={activeAudit.report}
                cached={activeAudit.cached}
                screenshotBase64={activeAudit.screenshot_base64}
              />
              <FlawList flaws={activeAudit.report.flaws} />
            </div>

            <div className="lg:col-span-5 xl:col-span-4">
              <ConsultantChat
                key={activeAudit.session_id}
                sessionId={activeAudit.session_id}
                benchmarkRate={activeAudit.report.financial_metrics.benchmark_rate}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
