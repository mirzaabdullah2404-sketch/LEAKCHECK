import type {
  AuditRequest,
  AuditResponse,
  ChatRequest,
  ChatResponse,
  PresetSummary,
} from "@/types/audit";

const PRODUCTION_API_URL = "https://leakcheck-api-mu.vercel.app";
const envApiUrl = (process.env.NEXT_PUBLIC_API_URL || "").trim();
const API_BASE = (
  envApiUrl && !envApiUrl.includes("hf.space")
    ? envApiUrl
    : process.env.NODE_ENV === "production"
      ? PRODUCTION_API_URL
      : "http://localhost:8000"
).replace(/\/+$/, "");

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
    // Fallback to HTTP status
  }
  return `Request failed (HTTP ${res.status})`;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
  externalSignal?: AbortSignal
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort("timeout"), timeoutMs);

  const onExternalAbort = () => controller.abort("cancelled");
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timer);
      throw new DOMException("Cancelled", "AbortError");
    }
    externalSignal.addEventListener("abort", onExternalAbort, { once: true });
  }

  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (controller.signal.aborted) {
      if (controller.signal.reason === "cancelled") {
        throw new DOMException("Audit cancelled.", "AbortError");
      }
      throw new Error(`Request timed out after ${Math.round(timeoutMs / 1000)}s. Try again.`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }
}

export async function fetchPresets(): Promise<PresetSummary[]> {
  const res = await fetchWithTimeout(`${API_BASE}/presets`, { cache: "no-store" }, 10_000);
  if (!res.ok) {
    throw new Error(await extractErrorMessage(res));
  }
  return res.json();
}

export async function runAudit(
  payload: AuditRequest,
  signal?: AbortSignal
): Promise<AuditResponse> {
  const res = await fetchWithTimeout(
    `${API_BASE}/audit`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    90_000,
    signal
  );
  if (!res.ok) {
    throw new Error(await extractErrorMessage(res));
  }
  return res.json();
}

export async function sendChat(payload: ChatRequest): Promise<ChatResponse> {
  const res = await fetchWithTimeout(
    `${API_BASE}/chat`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    45_000
  );
  if (!res.ok) {
    throw new Error(await extractErrorMessage(res));
  }
  return res.json();
}
