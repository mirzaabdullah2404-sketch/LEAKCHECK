"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Moon, Sun } from "lucide-react";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Audit", href: "/audit" },
  { label: "How it works", href: "/how-it-works" },
];

interface SiteHeaderProps {
  showNewAudit?: boolean;
  onNewAudit?: () => void;
}

export function SiteHeader({ showNewAudit = false, onNewAudit }: SiteHeaderProps) {
  const pathname = usePathname();
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem("leakcheck-theme");
    } catch {
      saved = null;
    }
    const initial: "light" | "dark" = saved === "dark" ? "dark" : "light";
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
        // Ignore restricted storage contexts
      }
      return next;
    });
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/92 backdrop-blur-md transition-colors dark:border-slate-800/80 dark:bg-[#060B14]/92">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6">
        <Link
          href="/"
          className="shrink-0 text-base font-extrabold tracking-[-0.03em] text-slate-950 transition hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] focus-visible:ring-offset-2 dark:text-white sm:text-lg"
        >
          Leak<span className="text-[#F97316]">Check</span>
        </Link>

        <nav aria-label="Primary" className="flex items-center gap-0.5 sm:gap-2">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-[38px] items-center whitespace-nowrap rounded-full px-2.5 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] sm:px-3.5 sm:text-sm ${
                  active
                    ? "bg-[#ECFDF5] text-[#059669] dark:bg-emerald-950/80 dark:text-[#34D399]"
                    : "text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:border-[#10B981] hover:text-[#059669] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:ring-offset-2 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-[#10B981] dark:hover:text-[#34D399] sm:min-h-[38px]"
          >
            {theme === "dark" ? (
              <>
                <Sun className="h-3.5 w-3.5 text-[#F97316]" aria-hidden="true" />
                <span className="hidden sm:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                <span className="hidden sm:inline">Dark</span>
              </>
            )}
          </button>

          {showNewAudit && onNewAudit ? (
            <button
              type="button"
              onClick={onNewAudit}
              className="lc-orange-glow inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#F97316] px-4 text-xs font-semibold text-white transition hover:bg-[#EA580C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] focus-visible:ring-offset-2 sm:min-h-[38px] sm:text-sm"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              New audit
            </button>
          ) : (
            <Link
              href="/audit"
              className="lc-orange-glow hidden min-h-[38px] items-center rounded-full bg-[#F97316] px-4 text-sm font-semibold text-white transition hover:bg-[#EA580C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] focus-visible:ring-offset-2 sm:inline-flex"
            >
              Run audit
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
