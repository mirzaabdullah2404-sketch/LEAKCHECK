"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUp, ChevronDown, ChevronUp, MessageSquare, RefreshCw, ShieldAlert } from "lucide-react";
import { MarkdownText } from "@/components/MarkdownText";
import { sendChat } from "@/lib/api";
import { formatCurrency } from "@/lib/format";
import type { SimulationResult } from "@/types/audit";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  toolUsed?: boolean;
  simulation?: SimulationResult | null;
  refused?: boolean;
}

interface ConsultantChatProps {
  sessionId: string;
  benchmarkRate: number;
  isOpen: boolean;
  onToggle: () => void;
}

export function ConsultantChat({
  sessionId,
  benchmarkRate,
  isOpen,
  onToggle,
}: ConsultantChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedQuery, setFailedQuery] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const starterChips = [
    `What if conversion rate hits ${benchmarkRate}%?`,
    "What should I fix first?",
    "What if I cut ad spend by 20%?",
  ];

  useEffect(() => {
    if (isOpen && listRef.current) {
      listRef.current.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
    }
  }, [messages.length, sending, isOpen]);

  async function submitQuery(query: string, options?: { isRetry?: boolean }) {
    const isRetry = Boolean(options?.isRetry);
    const trimmed = query.trim();
    if (!trimmed || sending) return;

    setError(null);
    setFailedQuery(null);
    if (!isRetry) {
      setInput("");
      setMessages((prev) => [
        ...prev,
        { id: `u-${Date.now()}`, role: "user", content: trimmed },
      ]);
    }
    setSending(true);

    try {
      const resp = await sendChat({ session_id: sessionId, user_query: trimmed });
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: resp.answer,
          toolUsed: resp.tool_used,
          simulation: resp.simulation_result,
          refused: resp.refused,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't get a response. Try again.");
      setFailedQuery(trimmed);
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void submitQuery(input);
  }

  return (
    <aside
      className={
        isOpen
          ? "pop-in flex h-[540px] flex-col rounded-xl border-2 border-[#059669] bg-white/95 shadow-[0_12px_32px_rgba(5,150,105,0.16),0_4px_12px_rgba(15,23,42,0.06)] backdrop-blur-sm dark:border-[#10B981] dark:bg-slate-900/95 dark:shadow-[0_14px_34px_rgba(0,0,0,0.55)] lg:sticky lg:top-6 lg:h-[calc(100dvh-6.5rem)]"
          : "pop-in pop-delay-2 pop-hover overflow-hidden rounded-xl border-2 border-[#059669] bg-gradient-to-r from-[#ECFDF5] via-white to-[#FFF7ED]/80 shadow-[0_10px_28px_rgba(5,150,105,0.18),0_4px_10px_rgba(15,23,42,0.06)] hover:shadow-[0_14px_34px_rgba(5,150,105,0.24),0_6px_14px_rgba(249,115,22,0.12)] dark:border-[#10B981] dark:from-emerald-950/90 dark:via-slate-900/95 dark:to-orange-950/50 dark:shadow-[0_12px_30px_rgba(0,0,0,0.55)]"
      }
    >
      {/* Collapsible Header */}
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={onToggle}
        className={`flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F97316] ${
          isOpen
            ? "border-b border-[#10B981]/30 bg-gradient-to-r from-[#ECFDF5] to-white dark:border-slate-800 dark:from-emerald-950/80 dark:to-slate-900"
            : ""
        }`}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#059669] text-white shadow-[0_4px_12px_rgba(5,150,105,0.3)]">
            <MessageSquare className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-base font-extrabold tracking-tight text-[#047857] dark:text-[#34D399]">
              Ask About This Report
            </h2>
            <p className="mt-0.5 text-xs font-medium text-emerald-900/80 dark:text-emerald-200/80">
              Ask about these flaws or run instant what-if budget &amp; conversion simulations.
            </p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#F97316] px-4 py-2 text-xs font-bold text-white shadow-[0_6px_16px_rgba(249,115,22,0.32)] transition hover:bg-[#EA580C]">
          {isOpen ? (
            <>
              Collapse <ChevronUp className="h-4 w-4" aria-hidden="true" />
            </>
          ) : (
            <>
              Ask AI <ChevronDown className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </span>
      </button>

      {/* Messages + Input (hidden when collapsed, state preserved) */}
      {isOpen && (
        <>
          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.length === 0 && (
          <div className="space-y-2 pt-1">
            <p className="text-xs font-medium text-[#64748B]">Try asking:</p>
            <div className="flex flex-col gap-2">
              {starterChips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => void submitQuery(chip)}
                  className="pop-hover rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-left text-xs font-medium text-emerald-950 transition hover:border-[#F97316] hover:bg-[#FFF7ED] hover:text-[#F97316] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] dark:border-slate-700 dark:bg-slate-800/80 dark:text-emerald-100 dark:hover:border-[#F97316] dark:hover:bg-[#F97316]/15 dark:hover:text-[#FB923C]"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`pop-in flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
          >
            <div
              className={`max-w-[92%] rounded-xl px-3.5 py-2.5 ${
                msg.role === "user"
                  ? "bg-[#059669] text-[13px] text-white"
                  : msg.refused
                    ? "border border-[#F59E0B]/40 bg-[#FFF7ED] text-amber-950 dark:bg-[#F59E0B]/15 dark:text-amber-200"
                    : "border border-[#E2E8F0] bg-[#F8FAFC] text-slate-800 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
              }`}
            >
              {msg.refused && (
                <div className="mb-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                  Not in this report
                </div>
              )}

              {msg.role === "user" ? (
                <div className="whitespace-pre-wrap">{msg.content}</div>
              ) : (
                <MarkdownText content={msg.content} />
              )}

              {msg.toolUsed && msg.simulation && (
                <div className="mt-3 rounded-lg border border-[#10B981]/30 bg-[#ECFDF5]/60 p-3 dark:border-[#10B981]/35 dark:bg-emerald-950/60">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#059669] dark:text-[#34D399]">
                    What-If Projection
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2.5 text-xs">
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">Conversions</span>
                      <div className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                        {msg.simulation.projected_conversions}
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">CPA</span>
                      <div className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                        {formatCurrency(msg.simulation.projected_cpa)}
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">Monthly Leak</span>
                      <div className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                        {formatCurrency(msg.simulation.projected_monthly_leak)}
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">Monthly Savings</span>
                      <div
                        className={`font-mono font-semibold tabular-nums ${
                          msg.simulation.monthly_savings_vs_current >= 0
                            ? "text-[#059669] dark:text-[#34D399]"
                            : "text-[#F97316]"
                        }`}
                      >
                        {formatCurrency(msg.simulation.monthly_savings_vs_current, { signed: true })}
                      </div>
                    </div>
                  </div>
                  <div className="mt-2 border-t border-[#E2E8F0] pt-1.5 font-mono text-[10px] text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    {msg.simulation.assumptions_summary}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}

        {sending && (
          <div className="inline-flex items-center gap-2 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#059669] dark:bg-[#34D399]" />
            Checking report…
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-center justify-between gap-2 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-xs text-orange-900 dark:border-[#F97316]/40 dark:bg-[#F97316]/15 dark:text-orange-200"
          >
            <span>{error}</span>
            {failedQuery && (
              <button
                type="button"
                onClick={() => void submitQuery(failedQuery, { isRetry: true })}
                className="inline-flex shrink-0 items-center gap-1 rounded bg-white px-2 py-1 font-semibold text-orange-900 ring-1 ring-orange-300 hover:bg-orange-100 dark:bg-slate-900 dark:text-orange-200 dark:ring-[#F97316]/40 dark:hover:bg-slate-800"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                Retry
              </button>
            )}
          </div>
        )}
      </div>

          {/* Input Bar */}
          <form onSubmit={handleSubmit} className="border-t border-[#E2E8F0] p-3 dark:border-slate-800">
            <div className="flex gap-2">
              <input
                type="text"
                aria-label="Ask about a flaw or test a what-if scenario"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about a flaw or test a what-if scenario…"
                maxLength={1000}
                className="flex-1 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-base text-slate-900 placeholder-slate-400 focus:border-[#059669] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/30 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-500 sm:text-xs"
              />
              <button
                type="submit"
                aria-label="Send question"
                disabled={sending || !input.trim()}
                className="inline-flex items-center justify-center rounded-lg bg-[#F97316] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#EA580C] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] focus-visible:ring-offset-2"
              >
                <ArrowUp className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </form>
        </>
      )}
    </aside>
  );
}
