import { HowItWorksSections } from "@/components/LandingSections";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function HowItWorksPage() {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-white text-slate-900 dark:bg-[#060B14] dark:text-slate-100">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <HowItWorksSections />
      </main>
      <SiteFooter />
    </div>
  );
}
