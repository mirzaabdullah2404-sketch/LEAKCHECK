import type {
  AuditRequest,
  AuditResponse,
  ChatRequest,
  ChatResponse,
  PresetSummary,
} from "@/types/audit";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/+$/, "");

async function extractErrorMessage(res: Response): Promise<string> {
  try {
    const data = await res.json();
    if (typeof data?.detail === "string") {
      return data.detail;
    }
    if (Array.isArray(data?.detail) && data.detail.length > 0) {
      return data.detail
        .map((err: { loc?: string[]; msg?: string }) => {
          const field = err.loc ? err.loc[err.loc.length - 1] : "input";
          return `${field}: ${err.msg || "invalid value"}`;
        })
        .join(" · ");
    }
  } catch {
    // Fallback to HTTP status text
  }
  return `Request failed with HTTP ${res.status}`;
}

export async function fetchPresets(): Promise<PresetSummary[]> {
  const res = await fetch(`${API_BASE}/presets`, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(await extractErrorMessage(res));
  }
  return res.json();
}

export async function runAudit(payload: AuditRequest): Promise<AuditResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 90_000);
  try {
    const res = await fetch(`${API_BASE}/audit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(await extractErrorMessage(res));
    }
    return res.json();
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error("Audit timed out after 90s. Try again or bypass cache.");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function sendChat(payload: ChatRequest): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await extractErrorMessage(res));
  }
  return res.json();
}
