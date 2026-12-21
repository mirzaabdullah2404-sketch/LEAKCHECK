"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Circle,
  Loader2,
  Moon,
  SlidersHorizontal,
  Sun,
  Upload,
  X,
} from "lucide-react";
import { ConsultantChat } from "@/components/ConsultantChat";
import { DemoPresets } from "@/components/DemoPresets";
import { DottedWaves } from "@/components/DottedWaves";
import { FlawList } from "@/components/FlawList";
import { BelowCalculatorSections, HeroAndAboutIntro } from "@/components/LandingSections";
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

const NAV_LINKS = [
  { label: "About", href: "#about" },
  { label: "Auditor", href: "#auditor-calculator" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "Case Studies", href: "#case-studies" },
  { label: "Tech Stack", href: "#tech-stack" },
];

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
  const [chatOpen, setChatOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem("leakcheck-theme");
    } catch {
      // Restricted storage context
    }
    const initial: "light" | "dark" =
      saved === "dark" || saved === "light"
        ? saved
        : window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light";
    setTheme(initial);
    document.documentElement.classList.toggle("dark", initial === "dark");
  }, []);

  function toggleTheme() {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      document.documentElement.classList.toggle("dark", next === "dark");
      try {
        window.localStorage.setItem("leakcheck-theme", next);
      } catch {
        // Ignore restricted storage errors
      }
      return next;
    });
  }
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
    if (file.size > 10 * 1024 * 1024) {
      setError("Screenshot file must be under 10 MB.");
      clearScreenshot();
      return;
    }
    // Client-side resize & compress to WebP/JPEG so base64 always stays well under Vercel's 4.5 MB edge cap
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      const img = new Image();
      img.onload = () => {
        try {
          const maxWidth = 1280;
          const maxHeight = 2000;
          const scale = Math.min(1, maxWidth / img.width);
          const targetW = Math.max(1, Math.round(img.width * scale));
          const targetH = Math.min(maxHeight, Math.max(1, Math.round(img.height * scale)));
          const canvas = document.createElement("canvas");
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext("2d");
          if (!ctx) throw new Error("Canvas unavailable");
          ctx.drawImage(img, 0, 0, targetW, targetH, 0, 0, targetW, targetH);
          let compressed = canvas.toDataURL("image/webp", 0.8);
          if (!compressed.startsWith("data:image/webp")) {
            compressed = canvas.toDataURL("image/jpeg", 0.8);
          }
          if (compressed.length > 3_500_000) {
            setError("Compressed screenshot is still too large. Try a smaller image.");
            clearScreenshot();
            return;
          }
          setManualScreenshot(compressed);
          setScreenshotName(file.name);
          setError(null);
        } catch {
          setError("Could not process screenshot image. Try another file.");
          clearScreenshot();
        }
      };
      img.onerror = () => {
        setError("Could not decode screenshot image. Try another file.");
        clearScreenshot();
      };
      img.src = reader.result;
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
    if (submitting) return;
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
    setChatOpen(false);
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
    setChatOpen(false);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="relative min-h-screen text-slate-900 dark:text-slate-100">
      <DottedWaves theme={theme} />

      {/* Sticky Website Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-[#064E3B]/10 bg-[#F8FAFC]/80 backdrop-blur-md transition-colors dark:border-slate-800/80 dark:bg-[#060B14]/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={handleReset}
            className="text-sm font-extrabold tracking-tight text-[#064E3B] transition hover:text-[#F97316] dark:text-[#34D399] dark:hover:text-[#F97316]"
          >
            LEAKCHECK
          </button>

          {!activeAudit && (
            <nav aria-label="Primary" className="hidden items-center gap-6 md:flex">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="text-xs font-bold text-slate-800 transition hover:text-[#F97316] dark:text-slate-200 dark:hover:text-[#F97316]"
                >
                  {link.label}
                </a>
              ))}
            </nav>
          )}

          <div className="flex items-center gap-2.5">
            {!activeAudit ? (
              <a
                href="#auditor-calculator"
                className="hidden rounded-lg bg-[#F97316] px-3.5 py-1.5 text-xs font-bold text-white shadow-[0_4px_12px_rgba(249,115,22,0.28)] transition hover:bg-[#EA580C] sm:inline-flex"
              >
                Run Audit
              </a>
            ) : (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#F97316] px-3 py-1.5 text-xs font-bold text-white shadow-[0_4px_12px_rgba(249,115,22,0.28)] transition hover:bg-[#EA580C]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                New Audit
              </button>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#10B981]/40 bg-white/90 px-3 py-1.5 text-xs font-bold text-[#047857] transition hover:border-[#F97316] hover:text-[#F97316] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] dark:border-[#10B981]/50 dark:bg-slate-900/90 dark:text-[#34D399] dark:hover:border-[#F97316] dark:hover:text-[#F97316]"
            >
              {theme === "dark" ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-[#F97316]" aria-hidden="true" />
                  Light
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                  Dark
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="relative z-10 mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        {!activeAudit ? (
          /* STATE 1: FULL WEBSITE FLOW (ABOUT -> AUDITOR -> HOW IT WORKS -> CASE STUDIES -> STACK & FOOTER) */
          <>
          <HeroAndAboutIntro />

          <section
            id="auditor-calculator"
            className="pop-in pop-delay-2 mx-auto max-w-2xl scroll-mt-20 space-y-8 py-10 sm:py-14"
          >
            <div className="text-readability-glow space-y-1.5 text-center">
              <h2 className="text-xl font-extrabold tracking-tight text-[#064E3B] dark:text-[#34D399] sm:text-2xl">
                Audit your landing page
              </h2>
              <p className="mx-auto max-w-lg text-xs font-semibold text-slate-800 dark:text-emerald-200/80 sm:text-sm">
                Enter your URL and monthly ad numbers to calculate your leak and see what to fix
                first.
              </p>
            </div>

            <div className="relative">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-x-6 -inset-y-4 -z-10 rounded-3xl bg-radial from-[#10B981]/18 via-[#FFF7ED]/35 to-transparent blur-2xl dark:from-[#10B981]/20 dark:via-[#F97316]/10"
              />
              <form onSubmit={handleAuditSubmit} className="space-y-5">
              <div>
                <label
                  className="text-readability-glow block text-sm font-bold tracking-tight text-[#064E3B] dark:text-[#34D399]"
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
                  className="mt-1.5 w-full rounded-lg border border-[#10B981]/35 bg-white/92 px-3.5 py-2.5 font-mono text-base text-slate-900 placeholder-slate-400 shadow-[0_10px_28px_rgba(15,23,42,0.22),0_4px_10px_rgba(5,150,105,0.20)] backdrop-blur-sm transition duration-150 hover:border-[#059669] hover:bg-white hover:shadow-[0_14px_34px_rgba(15,23,42,0.28),0_6px_14px_rgba(5,150,105,0.26)] focus:border-[#059669] focus:bg-white focus:shadow-[0_0_0_3px_rgba(16,185,129,0.28),0_14px_34px_rgba(15,23,42,0.28)] focus:outline-none dark:border-[#10B981]/45 dark:bg-slate-900/90 dark:text-slate-100 dark:placeholder-slate-500 dark:shadow-[0_12px_30px_rgba(0,0,0,0.55),0_4px_12px_rgba(16,185,129,0.22)] dark:hover:bg-slate-900 dark:focus:bg-slate-900 sm:text-sm"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    className="text-readability-glow block text-sm font-bold tracking-tight text-[#064E3B] dark:text-[#34D399]"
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
                    className="mt-1.5 w-full rounded-lg border border-[#10B981]/35 bg-white/92 px-3.5 py-2 font-mono text-base tabular-nums text-slate-900 shadow-[0_10px_28px_rgba(15,23,42,0.22),0_4px_10px_rgba(5,150,105,0.20)] backdrop-blur-sm transition duration-150 hover:border-[#059669] hover:bg-white hover:shadow-[0_14px_34px_rgba(15,23,42,0.28),0_6px_14px_rgba(5,150,105,0.26)] focus:border-[#059669] focus:bg-white focus:shadow-[0_0_0_3px_rgba(16,185,129,0.28),0_14px_34px_rgba(15,23,42,0.28)] focus:outline-none dark:border-[#10B981]/45 dark:bg-slate-900/90 dark:text-slate-100 dark:shadow-[0_12px_30px_rgba(0,0,0,0.55),0_4px_12px_rgba(16,185,129,0.22)] dark:hover:bg-slate-900 dark:focus:bg-slate-900 sm:text-sm"
                  />
                </div>
                <div>
                  <label
                    className="text-readability-glow block text-sm font-bold tracking-tight text-[#064E3B] dark:text-[#34D399]"
                    htmlFor="industry"
                  >
                    Industry
                  </label>
                  <select
                    id="industry"
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value as IndustryCategory)}
                    className="mt-1.5 w-full rounded-lg border border-[#10B981]/35 bg-white/92 px-3 py-2 text-base text-slate-900 shadow-[0_10px_28px_rgba(15,23,42,0.22),0_4px_10px_rgba(5,150,105,0.20)] backdrop-blur-sm transition duration-150 hover:border-[#059669] hover:bg-white hover:shadow-[0_14px_34px_rgba(15,23,42,0.28),0_6px_14px_rgba(5,150,105,0.26)] focus:border-[#059669] focus:bg-white focus:shadow-[0_0_0_3px_rgba(16,185,129,0.28),0_14px_34px_rgba(15,23,42,0.28)] focus:outline-none dark:border-[#10B981]/45 dark:bg-slate-900/90 dark:text-slate-100 dark:shadow-[0_12px_30px_rgba(0,0,0,0.55),0_4px_12px_rgba(16,185,129,0.22)] dark:hover:bg-slate-900 dark:focus:bg-slate-900 sm:text-sm"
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
                    className="text-readability-glow block text-sm font-bold tracking-tight text-[#064E3B] dark:text-[#34D399]"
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
                    className="mt-1.5 w-full rounded-lg border border-[#10B981]/35 bg-white/92 px-3.5 py-2 font-mono text-base tabular-nums text-slate-900 shadow-[0_10px_28px_rgba(15,23,42,0.22),0_4px_10px_rgba(5,150,105,0.20)] backdrop-blur-sm transition duration-150 hover:border-[#059669] hover:bg-white hover:shadow-[0_14px_34px_rgba(15,23,42,0.28),0_6px_14px_rgba(5,150,105,0.26)] focus:border-[#059669] focus:bg-white focus:shadow-[0_0_0_3px_rgba(16,185,129,0.28),0_14px_34px_rgba(15,23,42,0.28)] focus:outline-none dark:border-[#10B981]/45 dark:bg-slate-900/90 dark:text-slate-100 dark:shadow-[0_12px_30px_rgba(0,0,0,0.55),0_4px_12px_rgba(16,185,129,0.22)] dark:hover:bg-slate-900 dark:focus:bg-slate-900 sm:text-sm"
                  />
                </div>
                <div>
                  <label
                    className="text-readability-glow block text-sm font-bold tracking-tight text-[#064E3B] dark:text-[#34D399]"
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
                    className="mt-1.5 w-full rounded-lg border border-[#10B981]/35 bg-white/92 px-3.5 py-2 font-mono text-base tabular-nums text-slate-900 shadow-[0_10px_28px_rgba(15,23,42,0.22),0_4px_10px_rgba(5,150,105,0.20)] backdrop-blur-sm transition duration-150 hover:border-[#059669] hover:bg-white hover:shadow-[0_14px_34px_rgba(15,23,42,0.28),0_6px_14px_rgba(5,150,105,0.26)] focus:border-[#059669] focus:bg-white focus:shadow-[0_0_0_3px_rgba(16,185,129,0.28),0_14px_34px_rgba(15,23,42,0.28)] focus:outline-none dark:border-[#10B981]/45 dark:bg-slate-900/90 dark:text-slate-100 dark:shadow-[0_12px_30px_rgba(0,0,0,0.55),0_4px_12px_rgba(16,185,129,0.22)] dark:hover:bg-slate-900 dark:focus:bg-slate-900 sm:text-sm"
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
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-3 text-xs dark:border-slate-800 dark:bg-slate-900/90">
                    <div className="flex items-center gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 font-medium text-slate-800 hover:border-[#059669] hover:text-[#059669] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-[#10B981] dark:hover:text-[#34D399]">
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
                          className="inline-flex items-center gap-1 rounded px-2 py-1 text-[#F97316] hover:bg-[#FFF7ED] dark:hover:bg-[#F97316]/15"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          Clear
                        </button>
                      )}
                    </div>

                    <label className="flex cursor-pointer items-center gap-2 text-slate-700 dark:text-slate-300">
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
                  className="rounded-lg border border-[#F97316]/30 bg-[#FFF7ED] px-3.5 py-2.5 text-xs text-orange-900 dark:border-[#F97316]/40 dark:bg-[#F97316]/15 dark:text-orange-200"
                >
                  {error}
                </div>
              )}

              {submitting ? (
                <div className="space-y-3 rounded-lg border border-[#10B981]/30 bg-[#ECFDF5] p-4 dark:border-[#10B981]/40 dark:bg-emerald-950/70">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2 font-semibold text-[#059669] dark:text-[#34D399]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      Auditing page…
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">{elapsedSec}s</span>
                      <button
                        type="button"
                        onClick={handleCancelAudit}
                        className="rounded border border-[#CBD5E1] bg-white px-2 py-0.5 font-semibold text-slate-700 hover:border-[#F97316] hover:text-[#F97316] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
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
                            ? "text-[#059669] dark:text-[#34D399]"
                            : i === stageIdx
                              ? "font-semibold text-slate-900 dark:text-white"
                              : "text-slate-400 dark:text-slate-500"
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
          </section>
          <div className="mx-auto mt-6 max-w-5xl">
            <BelowCalculatorSections />
          </div>
          </>
        ) : (
          /* STATE 2: REPORT + COLLAPSIBLE AUDIT ASSISTANT */
          <div className={`pop-in space-y-4 ${chatOpen ? "" : "mx-auto max-w-4xl"}`}>
            <div className={chatOpen ? "grid gap-6 lg:grid-cols-12" : "space-y-6"}>
              <div className={chatOpen ? "space-y-6 lg:col-span-7 xl:col-span-8" : "space-y-6"}>
                <MetricsCard report={activeAudit.report} />
                <FlawList flaws={activeAudit.report.flaws} />
              </div>

              <div className={chatOpen ? "lg:col-span-5 xl:col-span-4" : ""}>
                <ConsultantChat
                  key={activeAudit.session_id}
                  sessionId={activeAudit.session_id}
                  benchmarkRate={activeAudit.report.financial_metrics.benchmark_rate}
                  isOpen={chatOpen}
                  onToggle={() => setChatOpen((prev) => !prev)}
                />
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
