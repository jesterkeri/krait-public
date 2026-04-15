import type { CandlesResponse, Timeframe, Candle, AnalyzeResponse } from "@/types/chart";
import type { ArbOpportunity, FarmOpportunity } from "@/types/dashboard";
import { formatCompactUsd } from "./formatters";

/** API server origin — set via VITE_API_URL env var for production, empty for dev (proxy). */
export const API_ORIGIN: string = import.meta.env.VITE_API_URL ?? "";

export const API_BASE = API_ORIGIN ? `${API_ORIGIN}/api` : "/api";

// Intercept all fetch("/api/...") calls to prepend API_ORIGIN in production
if (API_ORIGIN) {
  const _origFetch = window.fetch;
  window.fetch = function (input, init) {
    if (typeof input === "string" && input.startsWith("/api/")) {
      input = `${API_ORIGIN}${input}`;
    }
    return _origFetch.call(this, input, init);
  };
}

/**
 * Global access token store — set by AuthProvider on login/refresh.
 * Used by API client to include auth headers without prop drilling.
 */
let _accessToken: string | null = (() => {
  try { return localStorage.getItem("krait_access_token"); } catch { return null; }
})();

export function setApiAccessToken(token: string | null) {
  _accessToken = token;
  try {
    if (token) localStorage.setItem("krait_access_token", token);
    else localStorage.removeItem("krait_access_token");
  } catch { /* SSR safety */ }
}

export function authHeaders(): HeadersInit {
  if (!_accessToken) return {};
  return { Authorization: `Bearer ${_accessToken}` };
}

/**
 * Generate mock candles when API is unavailable (dev mode).
 * Produces realistic OHLCV data so the chart renders visually.
 */
// Seeded PRNG for deterministic mock data — same seed = same candles every time
function seededRng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };
}

function hashStr(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = ((h << 5) - h + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function generateMockCandles(instrument: string, timeframe: Timeframe, count: number): CandlesResponse {
  const tfSeconds: Record<string, number> = {
    M1: 60, M5: 300, M15: 900, M30: 1800,
    H1: 3600, H4: 14400, D1: 86400, W1: 604800,
  };
  const period = (tfSeconds[timeframe] ?? 3600) * 1000;

  // Fixed anchor: April 2, 2026 00:00 UTC — stable across page loads
  const anchor = new Date("2026-04-02T00:00:00Z").getTime();
  const endTime = Math.floor(anchor / period) * period;

  // Deterministic random based on instrument + timeframe
  const rng = seededRng(hashStr(instrument + timeframe));

  const bases: Record<string, number> = {
    EUR_USD: 1.085, GBP_USD: 1.264, USD_JPY: 154.5, AUD_USD: 0.652,
    XAU_USD: 2340, XAG_USD: 29.5, NAS100: 18250, US30: 39800, SPX500: 5280,
    BTC_USD: 64000, ETH_USD: 3400, SOL_USD: 150, SUI_USD: 1.75,
  };
  // Strip suffixes for base price lookup (e.g. BTC_USD_PERP_HL → BTC_USD)
  const baseKey = instrument.replace(/_PERP.*$/, "").replace(/_MENTO$/, "");
  const base = bases[baseKey] ?? 1.1;
  const volatility = base > 1000 ? base * 0.003 : base > 100 ? base * 0.004 : base * 0.002;

  let price = base;
  const candles: Candle[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const timestamp = endTime - i * period;
    const open = price;
    const move = (rng() - 0.48) * volatility;
    const close = open + move;
    const high = Math.max(open, close) + rng() * volatility * 0.5;
    const low = Math.min(open, close) - rng() * volatility * 0.5;
    const volume = Math.floor(rng() * 5000 + 500);
    candles.push({ timestamp, open, high, low, close, volume });
    price = close;
  }

  return { instrument, timeframe, source: "mock", count: candles.length, candles };
}

export async function fetchCandles(
  instrument: string,
  timeframe: Timeframe,
  count = 200,
  before?: number,
): Promise<CandlesResponse> {
  const params = new URLSearchParams({
    instrument,
    timeframe,
    count: String(count),
  });
  if (before) params.set("before", String(before));

  const res = await fetch(`${API_BASE}/candles?${params}`, {
    headers: { ...authHeaders() },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    throw new Error(`Candle fetch failed (${res.status})`);
  }
  return res.json();
}

export async function analyzeChart(
  instrument: string,
  timeframe: string,
  candles: Candle[],
): Promise<AnalyzeResponse> {
  const res = await fetch(`${API_BASE}/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ instrument, timeframe, candles }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Analysis failed (${res.status}): ${body}`);
  }

  return res.json();
}

// ── Live crypto data endpoints ──────────────────────────────────────────

/** Fetch yield farming opportunities from DefiLlama via /api/yields */
export async function fetchYieldOpportunities(): Promise<FarmOpportunity[]> {
  try {
    const res = await fetch(`${API_BASE}/yields?limit=50&minTvl=10000`, {
      headers: { ...authHeaders() },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    if (!data.pools?.length) return [];

    return data.pools.map((p: any) => ({
      id: p.pool ?? p.symbol,
      protocol: p.project ?? "Unknown",
      pool: p.symbol ?? "",
      chain: p.chain ?? "",
      tvl: formatCompactUsd(p.tvlUsd ?? 0),
      apr: `${(p.apy ?? 0).toFixed(1)}%`,
      ilRisk: p.ilRisk === "no" ? "low" as const : p.ilRisk === "yes" ? "high" as const : "medium" as const,
      minDeposit: "$10",
      aiScore: p.aiScore ?? undefined,
      aiReasoning: p.aiReasoning ?? undefined,
      sourceUrl: p.sourceUrl ?? (p.pool ? `https://defillama.com/yields/pool/${p.pool}` : undefined),
      sourceProvider: p.sourceProvider ?? "DefiLlama",
    }));
  } catch {
    return [];
  }
}

/** Fetch Hyperliquid perp funding rates from /api/funding-rates */
export async function fetchFundingRates(): Promise<Array<{ coin: string; funding: string; premium: string; markPx: string }>> {
  try {
    const res = await fetch(`${API_BASE}/funding-rates`, {
      headers: { ...authHeaders() },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.rates ?? [];
  } catch {
    return [];
  }
}

/** Extended arb opportunity with AI confidence for the frontend */
export interface ArbOppWithAI extends ArbOpportunity {
  aiConfidence: number;
  aiReasoning: string;
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Fetch arb opportunities from /api/arb/opportunities */
export async function fetchArbOpportunities(amount = 1000): Promise<{ opps: ArbOppWithAI[]; source: string }> {
  try {
    const res = await fetch(`${API_BASE}/arb/opportunities?amount=${amount}`, {
      headers: { ...authHeaders() },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return { opps: [], source: "error" };
    const data = await res.json();
    if (!data.opportunities?.length) return { opps: [], source: data.source ?? "empty" };

    const opps: ArbOppWithAI[] = data.opportunities.map((o: any) => ({
      id: o.id,
      pair: o.pair,
      buyChain: capitalize(o.buyChain),
      buyDex: o.buyDex,
      sellChain: capitalize(o.sellChain),
      sellDex: o.sellDex,
      spreadBps: o.spreadBps,
      netProfit: `$${(o.netProfit ?? 0).toFixed(2)}`,
      gasEstimate: `$${(o.gasFee ?? 0).toFixed(2)}`,
      liquidity: "N/A",
      lastUpdated: o.timestamp ?? Date.now(),
      aiConfidence: Math.min(0.5 + (o.spreadBps ?? 0) / 200, 0.95),
      aiReasoning: `${o.spreadBps}bps spread detected: buy ${o.pair} on ${capitalize(o.buyChain)} (${o.buyDex}) at $${(o.buyPrice ?? 0).toFixed(4)}, sell on ${capitalize(o.sellChain)} (${o.sellDex}) at $${(o.sellPrice ?? 0).toFixed(4)}. Net profit $${(o.netProfit ?? 0).toFixed(2)} after $${(o.bridgeFee ?? 0).toFixed(2)} bridge + $${(o.gasFee ?? 0).toFixed(2)} gas.`,
      sources: o.sources ?? {},
    }));

    return { opps, source: data.source ?? "unknown" };
  } catch {
    return { opps: [], source: "error" };
  }
}

/** Strategy shape expected by ArbitragePage */
export interface AiStrategy {
  id: string;
  name: string;
  type: string;
  aiConfidence: number;
  estProfit: string;
  estTime: string;
  capital: string;
  risk: "low" | "medium" | "high";
  chains: string[];
  protocols: string[];
  steps: Array<{ action: string; chain: string; protocol: string; detail: string }>;
  reasoning: string;
  status: "ready" | "running" | "completed" | "paused" | "error";
  /** Raw profit per day/cycle (USD) — for scaling with user capital */
  rawProfitUsd: number;
  /** Raw capital the strategy was designed for (USD) */
  rawCapitalUsd: number;
  /** Whether the strategy loops */
  continuous: boolean;
}

/** Fetch AI strategies from /api/strategies */
export async function fetchStrategies(): Promise<AiStrategy[]> {
  try {
    const res = await fetch(`${API_BASE}/strategies`, {
      headers: { ...authHeaders() },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    if (!data.strategies?.length) return [];

    return data.strategies.map((s: any) => {
      const rawProfit = Number(s.estimatedProfitUsd) || 0;
      const rawCapital = Number(s.capitalRequired) || 1000;
      return {
        id: s.id,
        name: s.name ?? s.id,
        type: s.type ?? "unknown",
        aiConfidence: s.aiConfidence ?? 0.7,
        estProfit: rawProfit ? `+$${rawProfit.toFixed(2)}${s.continuous ? "/day" : "/cycle"}` : "TBD",
        estTime: s.continuous ? "Continuous" : "~3 min/cycle",
        capital: rawCapital ? `$${rawCapital.toLocaleString()}` : "TBD",
        risk: s.risk ?? "medium",
        chains: (s.chains ?? []).map(capitalize),
        protocols: s.protocols ?? [],
        steps: s.steps ?? [],
        reasoning: s.reasoning ?? "",
        status: s.status === "idle" ? "ready" : s.status ?? "ready",
        rawProfitUsd: rawProfit,
        rawCapitalUsd: rawCapital,
        continuous: s.continuous ?? true,
      };
    });
  } catch {
    return [];
  }
}
