import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200/90 bg-white pt-10 pb-8 dark:border-slate-800 dark:bg-[#060B14]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid gap-8 text-xs sm:grid-cols-12">
          <div className="space-y-2 sm:col-span-5">
            <Link
              href="/"
              className="inline-block text-base font-extrabold tracking-tight text-slate-950 dark:text-white"
            >
              Leak<span className="text-[#F97316]">Check</span>
            </Link>
            <p className="max-w-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Conversion and ad-spend auditor built on Python funnel math, live page capture, and
              closed-book Q&amp;A.
            </p>
          </div>

          <div className="space-y-2 sm:col-span-3">
            <div className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-slate-900 dark:text-slate-200">
              Pages
            </div>
            <ul className="space-y-1.5 font-medium text-slate-600 dark:text-slate-400">
              <li>
                <Link href="/" className="hover:text-[#F97316]">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/audit" className="hover:text-[#F97316]">
                  Live audit calculator
                </Link>
              </li>
              <li>
                <Link href="/how-it-works" className="hover:text-[#F97316]">
                  How it works and FAQ
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2 sm:col-span-4">
            <div className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-slate-900 dark:text-slate-200">
              Note for users
            </div>
            <p className="leading-relaxed text-slate-600 dark:text-slate-400">
              LeakCheck provides automated diagnostic analysis and financial estimates based on your
              inputs and general industry baselines. It does not edit your website or replace
              professional advice.
            </p>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-200/80 pt-5 font-mono text-[11px] text-slate-600 dark:border-slate-800/80 dark:text-slate-500">
          © 2026 LeakCheck · Built with Next.js, FastAPI, Gemini, and Python.
        </div>
      </div>
    </footer>
  );
}
