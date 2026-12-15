"use client";

import { useState, type FormEvent } from "react";
import { sendChat } from "@/lib/api";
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
}

export function ConsultantChat({ sessionId, benchmarkRate }: ConsultantChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const starterChips = [
    `What if we hit the ${benchmarkRate}% industry benchmark?`,
    "Which High-severity flaw should I fix first?",
    "What if I cut monthly ad spend by 20%?",
  ];

  async function submitQuery(query: string) {
    const trimmed = query.trim();
    if (!trimmed || sending) return;

    setError(null);
    setInput("");
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setSending(true);

    try {
      const resp = await sendChat({ session_id: sessionId, user_query: trimmed });
      const botMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        content: resp.answer,
        toolUsed: resp.tool_used,
        simulation: resp.simulation_result,
        refused: resp.refused,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reach Query Consultant.");
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void submitQuery(input);
  }

  return (
    <aside className="flex h-[calc(100vh-7.5rem)] flex-col rounded-2xl border border-slate-800 bg-slate-900/90 lg:sticky lg:top-6">
      {/* Header */}
      <div className="border-b border-slate-800 px-4 py-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-100">Closed-Book Query Consultant</h2>
          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase text-emerald-300">
            Report-Grounded
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Answers strictly from this audit report + deterministic Python ROI math.
        </p>
      </div>

      {/* Message Stream */}
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.length === 0 && (
          <div className="space-y-2.5 pt-2">
            <p className="text-xs font-medium text-slate-400">Try asking:</p>
            <div className="flex flex-col gap-2">
              {starterChips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => void submitQuery(chip)}
                  className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-left text-xs text-slate-200 transition hover:border-emerald-500/50 hover:text-emerald-300"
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
            className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
          >
            <div
              className={`max-w-[92%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                msg.role === "user"
                  ? "bg-emerald-500 font-medium text-slate-950"
                  : msg.refused
                    ? "border border-amber-500/40 bg-amber-500/10 text-amber-100"
                    : "border border-slate-800 bg-slate-950/80 text-slate-200"
              }`}
            >
              {msg.refused && (
                <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  Closed-Book Guardrail · Out of Scope
                </div>
              )}
              <div className="whitespace-pre-wrap">{msg.content}</div>

              {msg.toolUsed && msg.simulation && (
                <div className="mt-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    Deterministic ROI Simulation
                  </div>
                  <div className="mt-1.5 grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <span className="text-slate-400">Projected Conv.</span>
                      <div className="font-semibold text-white">
                        {msg.simulation.projected_conversions}
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-400">Projected CPA</span>
                      <div className="font-semibold text-white">
                        {msg.simulation.projected_cpa !== null
                          ? `$${msg.simulation.projected_cpa.toFixed(2)}`
                          : "N/A"}
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-400">New Monthly Leak</span>
                      <div className="font-semibold text-white">
                        ${msg.simulation.projected_monthly_leak.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-400">Monthly Savings</span>
                      <div
                        className={`font-semibold ${
                          msg.simulation.monthly_savings_vs_current >= 0
                            ? "text-emerald-300"
                            : "text-rose-300"
                        }`}
                      >
                        {msg.simulation.monthly_savings_vs_current >= 0 ? "+" : ""}$
                        {msg.simulation.monthly_savings_vs_current.toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                        })}
                      </div>
                    </div>
                  </div>
                  <div className="mt-1.5 text-[10px] text-slate-400">
                    {msg.simulation.assumptions_summary}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}

        {sending && (
          <div className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs text-slate-400">
            <span className="h-2 w-2 animate-ping rounded-full bg-emerald-400" />
            Checking audit report & running simulation…
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            {error}
          </div>
        )}
      </div>

      {/* Input Bar */}
      <form onSubmit={handleSubmit} className="border-t border-slate-800 p-3">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about flaws or what-if CVR/spend…"
            maxLength={1000}
            className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Send
          </button>
        </div>
      </form>
    </aside>
  );
}
