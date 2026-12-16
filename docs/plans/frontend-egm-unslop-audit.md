# Frontend EGM Audit & Anti-Slop Redesign Spec

**Date:** 2026-12-16  
**Target Scope:** `frontend/src/` (`layout.tsx`, `globals.css`, `page.tsx`, `DemoPresets.tsx`, `MetricsCard.tsx`, `FlawList.tsx`, `ConsultantChat.tsx`, `lib/api.ts`)  
**Reviewers:** `egm-design` (Frontend & Craft Critic), `egm-style` (Copy & UX Editor)  

---

## Functional Blockers (6)
1. **Raw Markdown in `ConsultantChat.tsx`:** Assistant replies show literal `**bold**` and `*` bullets instead of formatted prose. Fix: add a clean, sanitized inline markdown renderer (`bold`, lists, inline code, paragraphs).
2. **Missing Auto-Scroll in `ConsultantChat.tsx`:** New messages and loading dots render below the fold after 3–4 turns. Fix: bottom sentinel `useRef` + `scrollIntoView`.
3. **Mobile Scroll-Jacking in `ConsultantChat.tsx`:** `h-[calc(100vh-7.5rem)]` traps scroll on `< lg` screens and breaks with virtual keyboards. Fix: `h-[540px] lg:h-[calc(100dvh-6.5rem)]`.
4. **Silent `fetchPresets()` Failure in `page.tsx`:** Swallows errors and hides the demo section with zero feedback. Fix: show inline API-unreachable banner + **Retry** button.
5. **Broken `FileReader` & Invalid Nested Button-in-Label in `page.tsx`:** Missing `reader.onerror`, missing MIME check, file input value never cleared via ref, and `<button>` nested inside `<label>`. Fix: sibling button + `fileInputRef` + `onerror` + MIME guard.
6. **Missing Timeouts & Lost Query on Chat Error (`lib/api.ts`, `ConsultantChat.tsx`):** Add `AbortController` timeouts to `fetchPresets` (10s) and `sendChat` (45s), plus an inline **Retry** button on chat errors and a **Cancel** button on live `/audit`.

## Visual Anti-Slop & Copy Majors (5)
1. **Replace Cliché AI-Slop Dark-Emerald Card Soup:** Move to a crisp editorial **warm-stone & ink light palette** (`#FAFAF9` paper canvas, `#FFFFFF` elevated surfaces, `#18181B` ink, restrained `#DC2626` leak crimson + `#0F172A` primary action, hairline `border-stone-200` dividers) with `Plus Jakarta Sans` + `JetBrains Mono` (`tabular-nums` on every number) and a custom minimalist SVG wordmark instead of the `LC` box.
2. **Replace `globals.css` Boilerplate:** Remove conflicting `create-next-app` Geist/Arial rules and dark-media overrides.
3. **Strip Engineering Jargon From UI Copy:** Replace `Deterministic funnel math`, `SSRF security guard`, `Closed-Book Query Consultant`, `2h Cache Hit`, `Prioritized Conversion Killers`, and `Deterministic ROI Simulation` with plain human product copy (`Audit Page`, `Try a sample audit`, `Issues to Fix`, `Ask About This Report`, `What-If Projection`).
4. **Eliminate Badge Soup & Box-in-Box Clutter:** Remove redundant pills in `MetricsCard`, collapse advanced options (`Upload screenshot`, `Force fresh scan`) under a clean toggle, and give `FlawList` cards a left severity accent bar + clean `Evidence / Impact / Fix` hierarchy.
5. **Accessibility, Icons & Polish:** Replace raw unicode arrows/triangles with `lucide-react` SVG icons, add `focus-visible` rings + ARIA attributes (`aria-expanded`, `aria-pressed`, `role="alert"`), fix `$-120.00` currency sign formatting, add click-to-zoom screenshot modal, and scroll-to-top on report transition.
