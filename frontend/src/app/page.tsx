"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Circle,
  Loader2,
  SlidersHorizontal,
  Upload,
  X,
} from "lucide-react";
import { ConsultantChat } from "@/components/ConsultantChat";
import { DemoPresets } from "@/components/DemoPresets";
import { DottedWaves } from "@/components/DottedWaves";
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
  "Checking page URL",
  "Loading page & taking screenshot",
  "Calculating ad-spend leak",
  "Auditing conversion flaws",
];

const ALLOWED_IMAGE_MIMES = new Set(["image/png", "image/jpeg", "image/webp"]);

function BrandMark() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="28" height="28" rx="7" fill="#059669" />
      <path d="M7 8.5H21L16 14.5V19.5L12 17.5V14.5L7 8.5Z" fill="#FFFFFF" />
      <circle cx="19.5" cy="19.5" r="2.25" fill="#F97316" />
    </svg>
  );
}

export default function HomePage() {
  const [presets, setPresets] = useState<PresetSummary[]>([]);
  const [loadingPresets, setLoadingPresets] = useState(true);
  const [presetsError, setPresetsError] = useState<string | null>(null);

  // Form state
  const [url, setUrl] = useState("");
  const [adSpend, setAdSpend] = useState("4500");
  const [visitors, setVisitors] = useState("2000");
  const [conversions, setConversions] = useState("25");
  const [industry, setIndustry] = useState<IndustryCategory>("b2b_leadgen");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [forceRefresh, setForceRefresh] = useState(false);
  const [manualScreenshot, setManualScreenshot] = useState<string | null>(null);
  const [screenshotName, setScreenshotName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Execution state
  const [submitting, setSubmitting] = useState(false);
  const [stageIdx, setStageIdx] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [activeAudit, setActiveAudit] = useState<AuditResponse | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const loadPresets = useCallback(async () => {
    setLoadingPresets(true);
    setPresetsError(null);
    try {
      const data = await fetchPresets();
      setPresets(data);
    } catch (err) {
      setPresetsError(err instanceof Error ? err.message : "Connection failed");
    } finally {
      setLoadingPresets(false);
    }
  }, []);

  useEffect(() => {
    void loadPresets();
  }, [loadPresets]);

  useEffect(() => {
    if (!submitting) {
      setStageIdx(0);
      setElapsedSec(0);
      return;
    }
    const stageTimer = setInterval(() => {
      setStageIdx((prev) => (prev < LOADING_STAGES.length - 1 ? prev + 1 : prev));
    }, 2600);
    const secTimer = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => {
      clearInterval(stageTimer);
      clearInterval(secTimer);
    };
  }, [submitting]);

  function clearScreenshot() {
    setManualScreenshot(null);
    setScreenshotName(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) {
      clearScreenshot();
      return;
    }
    if (!ALLOWED_IMAGE_MIMES.has(file.type)) {
      setError("Screenshot must be a PNG, JPEG, or WebP image.");
      clearScreenshot();
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Screenshot file must be under 5 MB.");
      clearScreenshot();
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
    reader.onerror = () => {
      setError("Could not read screenshot file. Try another image.");
      clearScreenshot();
    };
    reader.readAsDataURL(file);
  }

  function handleCancelAudit() {
    abortRef.current?.abort();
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
      setError("Monthly visitors must be at least 1.");
      return;
    }
    if (!Number.isInteger(parsedConversions) || parsedConversions < 0 || parsedConversions > parsedVisitors) {
      setError("Monthly conversions must be between 0 and monthly visitors.");
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setSubmitting(true);

    try {
      const result = await runAudit(
        {
          url: url.trim(),
          ad_spend: parsedSpend,
          visitors: parsedVisitors,
          conversions: parsedConversions,
          industry,
          force_refresh: forceRefresh,
          manual_screenshot_base64: manualScreenshot,
        },
        controller.signal
      );
      setActiveAudit(result);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setError("Audit cancelled.");
      } else {
        setError(err instanceof Error ? err.message : "Audit failed.");
      }
    } finally {
      abortRef.current = null;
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
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleReset() {
    setActiveAudit(null);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="relative min-h-screen text-slate-900">
      {!activeAudit && <DottedWaves />}

      {/* Header */}
      <header className="relative z-10 border-b border-[#E2E8F0] bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <BrandMark />
            <span className="text-sm font-bold tracking-tight text-[#059669]">
              LeakCheck <span className="font-normal text-[#64748B]">· Ad-Spend Auditor</span>
            </span>
          </div>

          {activeAudit && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#F97316] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#EA580C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] focus-visible:ring-offset-2"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              New Audit
            </button>
          )}
        </div>
      </header>

      {/* Main */}
      <main className="relative z-10 mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {!activeAudit ? (
          /* STATE 1: INPUT & SAMPLE AUDITS */
          <div className="mx-auto max-w-2xl space-y-8">
            <div className="space-y-2.5 text-center">
              <h1 className="text-3xl font-extrabold uppercase tracking-tight text-[#F97316] drop-shadow-[0_1px_0_rgba(255,255,255,0.9)] sm:text-4xl">
                Find where your paid traffic drops off
              </h1>
              <p className="mx-auto max-w-lg text-sm font-medium text-emerald-900/85 sm:text-base">
                Enter your URL and ad numbers to see how much budget you&apos;re losing—and what to
                fix first.
              </p>
            </div>

            <div className="relative">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-x-6 -inset-y-4 -z-10 rounded-3xl bg-radial from-[#10B981]/18 via-[#FFF7ED]/35 to-transparent blur-2xl"
              />
              <form onSubmit={handleAuditSubmit} className="space-y-5">
              <div>
                <label
                  className="inline-block rounded-md bg-white/80 px-2 py-0.5 text-sm font-bold tracking-tight text-[#047857] backdrop-blur-xs"
                  htmlFor="audit-url"
                >
                  Landing Page URL
                </label>
                <input
                  id="audit-url"
                  type="text"
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://yoursite.com/landing-page"
                  className="mt-1.5 w-full rounded-lg border border-[#10B981]/35 bg-white/92 px-3.5 py-2.5 font-mono text-base text-slate-900 placeholder-slate-400 shadow-[0_10px_28px_rgba(15,23,42,0.22),0_4px_10px_rgba(5,150,105,0.20)] backdrop-blur-sm transition duration-150 hover:border-[#059669] hover:bg-white hover:shadow-[0_14px_34px_rgba(15,23,42,0.28),0_6px_14px_rgba(5,150,105,0.26)] focus:border-[#059669] focus:bg-white focus:shadow-[0_0_0_3px_rgba(16,185,129,0.28),0_14px_34px_rgba(15,23,42,0.28)] focus:outline-none sm:text-sm"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    className="inline-block rounded-md bg-white/80 px-2 py-0.5 text-sm font-bold tracking-tight text-[#047857] backdrop-blur-xs"
                    htmlFor="ad-spend"
                  >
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
                    className="mt-1.5 w-full rounded-lg border border-[#10B981]/35 bg-white/92 px-3.5 py-2 font-mono text-base tabular-nums text-slate-900 shadow-[0_10px_28px_rgba(15,23,42,0.22),0_4px_10px_rgba(5,150,105,0.20)] backdrop-blur-sm transition duration-150 hover:border-[#059669] hover:bg-white hover:shadow-[0_14px_34px_rgba(15,23,42,0.28),0_6px_14px_rgba(5,150,105,0.26)] focus:border-[#059669] focus:bg-white focus:shadow-[0_0_0_3px_rgba(16,185,129,0.28),0_14px_34px_rgba(15,23,42,0.28)] focus:outline-none sm:text-sm"
                  />
                </div>
                <div>
                  <label
                    className="inline-block rounded-md bg-white/80 px-2 py-0.5 text-sm font-bold tracking-tight text-[#047857] backdrop-blur-xs"
                    htmlFor="industry"
                  >
                    Industry
                  </label>
                  <select
                    id="industry"
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value as IndustryCategory)}
                    className="mt-1.5 w-full rounded-lg border border-[#10B981]/35 bg-white/92 px-3 py-2 text-base text-slate-900 shadow-[0_10px_28px_rgba(15,23,42,0.22),0_4px_10px_rgba(5,150,105,0.20)] backdrop-blur-sm transition duration-150 hover:border-[#059669] hover:bg-white hover:shadow-[0_14px_34px_rgba(15,23,42,0.28),0_6px_14px_rgba(5,150,105,0.26)] focus:border-[#059669] focus:bg-white focus:shadow-[0_0_0_3px_rgba(16,185,129,0.28),0_14px_34px_rgba(15,23,42,0.28)] focus:outline-none sm:text-sm"
                  >
                    {INDUSTRY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label} ({opt.benchmark})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    className="inline-block rounded-md bg-white/80 px-2 py-0.5 text-sm font-bold tracking-tight text-[#047857] backdrop-blur-xs"
                    htmlFor="visitors"
                  >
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
                    className="mt-1.5 w-full rounded-lg border border-[#10B981]/35 bg-white/92 px-3.5 py-2 font-mono text-base tabular-nums text-slate-900 shadow-[0_10px_28px_rgba(15,23,42,0.22),0_4px_10px_rgba(5,150,105,0.20)] backdrop-blur-sm transition duration-150 hover:border-[#059669] hover:bg-white hover:shadow-[0_14px_34px_rgba(15,23,42,0.28),0_6px_14px_rgba(5,150,105,0.26)] focus:border-[#059669] focus:bg-white focus:shadow-[0_0_0_3px_rgba(16,185,129,0.28),0_14px_34px_rgba(15,23,42,0.28)] focus:outline-none sm:text-sm"
                  />
                </div>
                <div>
                  <label
                    className="inline-block rounded-md bg-white/80 px-2 py-0.5 text-sm font-bold tracking-tight text-[#047857] backdrop-blur-xs"
                    htmlFor="conversions"
                  >
                    Monthly Conversions
                  </label>
                  <input
                    id="conversions"
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={conversions}
                    onChange={(e) => setConversions(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#10B981]/35 bg-white/92 px-3.5 py-2 font-mono text-base tabular-nums text-slate-900 shadow-[0_10px_28px_rgba(15,23,42,0.22),0_4px_10px_rgba(5,150,105,0.20)] backdrop-blur-sm transition duration-150 hover:border-[#059669] hover:bg-white hover:shadow-[0_14px_34px_rgba(15,23,42,0.28),0_6px_14px_rgba(5,150,105,0.26)] focus:border-[#059669] focus:bg-white focus:shadow-[0_0_0_3px_rgba(16,185,129,0.28),0_14px_34px_rgba(15,23,42,0.28)] focus:outline-none sm:text-sm"
                  />
                </div>
              </div>

              {/* Collapsible Advanced Options */}
              <div className="pt-1">
                <button
                  type="button"
                  aria-expanded={showAdvanced}
                  onClick={() => setShowAdvanced((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#059669] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  Advanced options
                  {showAdvanced ? (
                    <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>

                {showAdvanced && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-3 text-xs">
                    <div className="flex items-center gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 font-medium text-slate-800 hover:border-[#059669] hover:text-[#059669]">
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {screenshotName ? screenshotName : "Upload screenshot (optional)"}
                        </span>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleFileChange}
                          className="hidden"
                        />
                      </label>
                      {screenshotName && (
                        <button
                          type="button"
                          onClick={clearScreenshot}
                          aria-label="Clear uploaded screenshot"
                          className="inline-flex items-center gap-1 rounded px-2 py-1 text-[#F97316] hover:bg-[#FFF7ED]"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          Clear
                        </button>
                      )}
                    </div>

                    <label className="flex cursor-pointer items-center gap-2 text-slate-700">
                      <input
                        type="checkbox"
                        checked={forceRefresh}
                        onChange={(e) => setForceRefresh(e.target.checked)}
                        className="h-3.5 w-3.5 accent-[#059669]"
                      />
                      Force fresh scan
                    </label>
                  </div>
                )}
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-[#F97316]/30 bg-[#FFF7ED] px-3.5 py-2.5 text-xs text-orange-900"
                >
                  {error}
                </div>
              )}

              {submitting ? (
                <div className="space-y-3 rounded-lg border border-[#10B981]/30 bg-[#ECFDF5] p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2 font-semibold text-[#059669]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      Auditing page…
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="font-mono tabular-nums text-slate-600">{elapsedSec}s</span>
                      <button
                        type="button"
                        onClick={handleCancelAudit}
                        className="rounded border border-[#CBD5E1] bg-white px-2 py-0.5 font-semibold text-slate-700 hover:border-[#F97316] hover:text-[#F97316]"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    {LOADING_STAGES.map((label, i) => (
                      <div
                        key={label}
                        className={`flex items-center gap-2 text-xs ${
                          i < stageIdx
                            ? "text-[#059669]"
                            : i === stageIdx
                              ? "font-semibold text-slate-900"
                              : "text-slate-400"
                        }`}
                      >
                        {i < stageIdx ? (
                          <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        ) : i === stageIdx ? (
                          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#059669]" aria-hidden="true" />
                        ) : (
                          <Circle className="h-3 w-3 shrink-0" aria-hidden="true" />
                        )}
                        <span>{label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#F97316] py-3 text-sm font-semibold text-white transition duration-150 hover:-translate-y-0.5 hover:bg-[#EA580C] hover:shadow-[0_8px_20px_rgba(249,115,22,0.32)] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] focus-visible:ring-offset-2"
                >
                  Audit Page
                </button>
              )}
              </form>
            </div>

            <DemoPresets
              presets={presets}
              loading={loadingPresets}
              error={presetsError}
              onRetry={() => void loadPresets()}
              onSelect={handleSelectPreset}
            />
          </div>
        ) : (
          /* STATE 2: SPLIT-SCREEN REPORT + AUDIT ASSISTANT */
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
