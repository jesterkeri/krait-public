import { useState, useMemo, useEffect } from "react";
import { Panel } from "@/components/ui/Panel";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { StatCard } from "@/components/ui/StatCard";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { TogglePill } from "@/components/ui/TogglePill";
import { PnlCell } from "@/components/ui/PnlCell";
import { V, L, B } from "@/components/ui/typography";
import { formatDuration } from "@/lib/formatters";
import {
  fetchArbOpportunities,
  fetchYieldOpportunities,
  fetchStrategies,
  authHeaders,
  type ArbOppWithAI,
  type AiStrategy,
} from "@/lib/api";
import type {
  ArbExecution,
  FarmingPosition,
  FarmOpportunity,
  FarmHistory,
} from "@/types/dashboard";

// ── Chain color dots ──────────────────────────────────────────────────

const CHAIN_COLORS: Record<string, string> = {
  Base: "#2962ff", Sui: "#4da2ff", Solana: "#9945ff", Monad: "#2ecc8e",
  Cosmos: "#6f7390", Tron: "#ef0027", TON: "#0098ea", XRPL: "#23292f",
  Bitcoin: "#f7931a",
  Filecoin: "#0090ff",
};

function ChainDot({ chain }: { chain: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        style={{
          width: 7,
          height: 7,
          borderRadius: "50%",
          background: CHAIN_COLORS[chain] ?? "var(--text-muted)",
          flexShrink: 0,
        }}
      />
      <span className={V} style={{ color: "var(--text-secondary)" }}>{chain}</span>
    </span>
  );
}

// ── Strategy type labels ─────────────────────────────────────────────

const STRATEGY_TYPE_LABELS: Record<string, string> = {
  "multi-hop-arb": "Multi-Hop Arb",
  "yield-loop": "Yield Loop",
  "spread-capture": "Spread Capture",
  "bridge-cycle": "Bridge Cycle",
  "delta-neutral": "Delta Neutral",
};

// ── Static empty arrays (populated when agent is running / user has history) ──

const activeArbs: ArbExecution[] = [];
const arbHistory: ArbExecution[] = [];
const farmingPositions: FarmingPosition[] = [];
const farmHistory: FarmHistory[] = [];

// ── Expanded Row Details ──────────────────────────────────────────────

function ArbOppDetail({ opp }: { opp: ArbOppWithAI }) {
  return (
    <div style={{ background: "var(--bg-elevated)", borderTop: "1px solid var(--border)", padding: "12px 16px" }}>
      {/* AI Reasoning */}
      <div style={{ marginBottom: 10, padding: "6px 10px", background: "rgba(46, 204, 142, 0.04)", borderRadius: "var(--radius-xs)", border: "1px solid rgba(46, 204, 142, 0.08)" }}>
        <span className={L} style={{ color: "var(--accent-green)", fontSize: 8, marginRight: 6 }}>AI ANALYSIS</span>
        <span className={B} style={{ color: "var(--text-secondary)", fontSize: 11 }}>{opp.aiReasoning}</span>
      </div>
      <div className="flex gap-8 flex-wrap">
        <div className="flex flex-col gap-0.5">
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>Route</span>
          <span className={V} style={{ color: "var(--text-primary)" }}>
            {opp.buyDex} ({opp.buyChain}) <span style={{ color: "var(--text-muted)" }}>&rarr;</span> {opp.sellDex} ({opp.sellChain})
          </span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>Gas (Buy Chain)</span>
          <span className={V} style={{ color: "var(--text-secondary)" }}>$0.35</span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>Gas (Sell Chain)</span>
          <span className={V} style={{ color: "var(--text-secondary)" }}>$0.50</span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>Bridge Fee</span>
          <span className={V} style={{ color: "var(--text-secondary)" }}>$0.00 (CCTP)</span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>Time Estimate</span>
          <span className={V} style={{ color: "var(--text-secondary)" }}>~60s</span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>Liquidity</span>
          <span className={V} style={{ color: "var(--text-secondary)" }}>{opp.liquidity}</span>
        </div>
        <div className="flex items-center gap-2" style={{ marginLeft: "auto" }}>
          {(opp as any).sources?.buy?.url && (
            <a href={(opp as any).sources.buy.url} target="_blank" rel="noopener noreferrer"
              style={{
                padding: "6px 12px", fontSize: 9, fontWeight: 600,
                color: "var(--accent-blue)", background: "rgba(41, 98, 255, 0.05)",
                border: "1px solid rgba(41, 98, 255, 0.12)", borderRadius: "var(--radius-xs)",
                textDecoration: "none",
              }}>
              Buy Pool ↗
            </a>
          )}
          {(opp as any).sources?.sell?.url && (
            <a href={(opp as any).sources.sell.url} target="_blank" rel="noopener noreferrer"
              style={{
                padding: "6px 12px", fontSize: 9, fontWeight: 600,
                color: "var(--accent-blue)", background: "rgba(41, 98, 255, 0.05)",
                border: "1px solid rgba(41, 98, 255, 0.12)", borderRadius: "var(--radius-xs)",
                textDecoration: "none",
              }}>
              Sell Pool ↗
            </a>
          )}
          <button
            className={`${L} cursor-pointer`}
            style={{
              padding: "6px 16px",
              background: "rgba(46, 204, 142, 0.08)",
              color: "var(--accent-green)",
              border: "1px solid rgba(46, 204, 142, 0.2)",
              borderRadius: "var(--radius-xs)",
              fontSize: 10,
            }}
          >
            Execute
          </button>
        </div>
      </div>
    </div>
  );
}

function FarmDetail({ pos }: { pos: FarmingPosition }) {
  return (
    <div style={{ background: "var(--bg-elevated)", borderTop: "1px solid var(--border)", padding: "12px 16px" }}>
      <div className="flex gap-8 flex-wrap items-end">
        <div className="flex flex-col gap-0.5">
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>Time in Farm</span>
          <span className={V} style={{ color: "var(--text-secondary)" }}>{formatDuration(Date.now() - pos.startedAt)}</span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>Return</span>
          <span className={V} style={{ color: "var(--accent-green)" }}>
            {((parseFloat(pos.currentValue.replace(/[$,]/g, "")) / parseFloat(pos.deposited.replace(/[$,]/g, "")) - 1) * 100).toFixed(2)}%
          </span>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          <button
            className={`${L} cursor-pointer`}
            style={{
              padding: "6px 16px",
              background: "var(--bg-surface)",
              color: "var(--accent-green)",
              border: "1px solid rgba(46, 204, 142, 0.2)",
              borderRadius: "var(--radius-xs)",
              fontSize: 10,
            }}
          >
            Harvest
          </button>
          <button
            className={`${L} cursor-pointer`}
            style={{
              padding: "6px 16px",
              background: "var(--bg-surface)",
              color: "var(--text-secondary)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-xs)",
              fontSize: 10,
            }}
          >
            Compound
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────

function truncateHash(hash: string): string {
  if (hash.length <= 14) return hash;
  return `${hash.slice(0, 6)}...${hash.slice(-4)}`;
}

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

// ── Strategy Card ────────────────────────────────────────────────────

const RISK_COLORS: Record<string, string> = { low: "var(--accent-green)", medium: "var(--accent-yellow)", high: "var(--accent-red)" };
const STATUS_VARIANTS: Record<string, "green" | "yellow" | "blue" | "red"> = { ready: "blue", running: "green", completed: "green", paused: "yellow" };

/** Known protocol URLs for source verification links */
const PROTOCOL_URLS: Record<string, string> = {
  "cctp v2": "https://www.circle.com/en/cross-chain-transfer-protocol",
  "cctp": "https://www.circle.com/en/cross-chain-transfer-protocol",
  "hyperliquid": "https://app.hyperliquid.xyz",
  "aave v3": "https://app.aave.com",
  "aave-v3": "https://app.aave.com",
  "compound-v3": "https://app.compound.finance",
  "uniswap v3": "https://app.uniswap.org",
  "uniswap-v3": "https://app.uniswap.org",
  "aerodrome": "https://aerodrome.finance",
  "jupiter": "https://jup.ag",
  "raydium": "https://raydium.io",
  "orca": "https://www.orca.so",
  "cetus": "https://app.cetus.zone",
  "deepbook": "https://deepbook.tech",
  "morpho": "https://app.morpho.org",
  "curve-dex": "https://curve.fi",
  "lido": "https://lido.fi",
  "kamino": "https://app.kamino.finance",
  "suilend": "https://suilend.fi",
  "navi-protocol": "https://app.naviprotocol.io",
  "scallop": "https://app.scallop.io",
  "defillama": "https://defillama.com/yields",
  "dexscreener": "https://dexscreener.com",
};

function StrategyCard({ strategy, expanded, onToggle, userCapital, onExecute, onStop, executing }: {
  strategy: AiStrategy; expanded: boolean; onToggle: () => void;
  userCapital: number; onExecute: (id: string) => void; onStop: (id: string) => void; executing: boolean;
}) {
  const pct = Math.round(strategy.aiConfidence * 100);
  const confColor = pct >= 85 ? "var(--accent-green)" : pct >= 70 ? "var(--accent-yellow)" : "var(--text-muted)";

  // Scale profit estimate based on user's capital vs strategy's designed capital
  const scale = strategy.rawCapitalUsd > 0 ? userCapital / strategy.rawCapitalUsd : 1;
  const scaledProfit = strategy.rawProfitUsd * scale;
  const profitLabel = scaledProfit > 0
    ? `+$${scaledProfit.toFixed(2)}${strategy.continuous ? "/day" : "/cycle"}`
    : strategy.estProfit;

  return (
    <div
      style={{
        background: "var(--bg-surface)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-sm)",
        overflow: "hidden",
      }}
    >
      {/* Header — always visible */}
      <div
        onClick={onToggle}
        className="flex items-center gap-3 cursor-pointer"
        style={{ padding: "12px 16px" }}
      >
        {/* AI confidence ring */}
        <div style={{
          width: 36, height: 36, borderRadius: "50%",
          border: `2px solid ${confColor}`,
          display: "flex", alignItems: "center", justifyContent: "center",
          flexShrink: 0,
        }}>
          <span className={V} style={{ color: confColor, fontSize: 11 }}>{pct}%</span>
        </div>

        <div className="flex flex-col" style={{ flex: 1 }}>
          <span className={V} style={{ color: "var(--text-primary)", fontSize: 12 }}>{strategy.name}</span>
          <div className="flex items-center gap-2" style={{ marginTop: 2 }}>
            <Badge variant="default">{STRATEGY_TYPE_LABELS[strategy.type]}</Badge>
            <span className={B} style={{ color: "var(--text-muted)", fontSize: 9 }}>
              {strategy.chains.join(" → ")}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex flex-col items-end">
            <span className={V} style={{ color: "var(--accent-green)", fontSize: 12 }}>{profitLabel}</span>
            <span className={B} style={{ color: "var(--text-muted)", fontSize: 9 }}>{strategy.estTime}</span>
          </div>
          <div className="flex flex-col items-end">
            <span className={V} style={{ color: RISK_COLORS[strategy.risk], fontSize: 10 }}>{strategy.risk.toUpperCase()}</span>
            <span className={B} style={{ color: "var(--text-muted)", fontSize: 9 }}>${userCapital.toLocaleString()}</span>
          </div>
          <Badge variant={STATUS_VARIANTS[strategy.status]}>{strategy.status.toUpperCase()}</Badge>
        </div>
      </div>

      {/* Expanded — step-by-step flow + reasoning */}
      {expanded && (
        <div style={{ borderTop: "1px solid var(--border)" }}>
          {/* AI Reasoning */}
          <div style={{ padding: "10px 16px", background: "rgba(46, 204, 142, 0.03)", borderBottom: "1px solid var(--border)" }}>
            <span className={L} style={{ color: "var(--accent-green)", fontSize: 8, marginRight: 6 }}>AI REASONING</span>
            <span className={B} style={{ color: "var(--text-secondary)", fontSize: 11, lineHeight: 1.5 }}>{strategy.reasoning}</span>
          </div>

          {/* Step-by-step flow */}
          <div style={{ padding: "12px 16px" }}>
            <span className={L} style={{ color: "var(--text-muted)", fontSize: 8, display: "block", marginBottom: 8 }}>EXECUTION FLOW</span>
            <div className="flex flex-col gap-0.5">
              {strategy.steps.map((step, i) => (
                <div key={i} className="flex items-center gap-3" style={{ padding: "6px 0" }}>
                  {/* Step number */}
                  <div style={{
                    width: 22, height: 22, borderRadius: "50%",
                    background: "var(--bg-elevated)", border: "1px solid var(--border)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    flexShrink: 0, fontSize: 9, color: "var(--text-muted)", fontWeight: 600,
                  }}>
                    {i + 1}
                  </div>
                  {/* Connector line */}
                  {i < strategy.steps.length - 1 && (
                    <div style={{
                      position: "absolute" as const, left: 26, top: 28,
                      width: 1, height: 20, background: "var(--border)",
                    }} />
                  )}
                  {/* Action badge */}
                  <span className={L} style={{
                    color: "var(--accent-teal)", fontSize: 9, width: 50, flexShrink: 0,
                  }}>
                    {step.action}
                  </span>
                  {/* Chain */}
                  <span className={V} style={{ color: "var(--text-secondary)", fontSize: 10, width: 80, flexShrink: 0 }}>
                    {step.chain}
                  </span>
                  {/* Protocol */}
                  {(() => {
                    const pUrl = PROTOCOL_URLS[step.protocol.toLowerCase()];
                    return pUrl ? (
                      <a href={pUrl} target="_blank" rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        style={{ color: "var(--accent-blue)", fontSize: 10, width: 80, flexShrink: 0, textDecoration: "none" }}>
                        {step.protocol} ↗
                      </a>
                    ) : (
                      <span className={B} style={{ color: "var(--text-muted)", fontSize: 10, width: 80, flexShrink: 0 }}>
                        {step.protocol}
                      </span>
                    );
                  })()}
                  {/* Detail */}
                  <span className={B} style={{ color: "var(--text-secondary)", fontSize: 10, flex: 1 }}>
                    {step.detail}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Protocols & sources */}
          <div className="flex items-center justify-between" style={{ padding: "8px 16px", borderTop: "1px solid var(--border)", background: "var(--bg-elevated)" }}>
            <div className="flex items-center gap-1.5">
              {strategy.protocols.map((p) => {
                const url = PROTOCOL_URLS[p.toLowerCase()] ?? PROTOCOL_URLS[p];
                return url ? (
                  <a key={p} href={url} target="_blank" rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      padding: "2px 6px", background: "rgba(41, 98, 255, 0.04)",
                      border: "1px solid rgba(41, 98, 255, 0.12)",
                      borderRadius: "var(--radius-xs)", color: "var(--accent-blue)", fontSize: 9,
                      textDecoration: "none", fontWeight: 500,
                    }}>
                    {p} ↗
                  </a>
                ) : (
                  <span key={p} className={B} style={{
                    padding: "2px 6px", background: "var(--bg-surface)", border: "1px solid var(--border)",
                    borderRadius: "var(--radius-xs)", color: "var(--text-muted)", fontSize: 9,
                  }}>
                    {p}
                  </span>
                );
              })}
            </div>
            <div className="flex gap-2">
              {strategy.status === "ready" && (
                <button
                  className={`${L} cursor-pointer`}
                  disabled={executing}
                  onClick={(e) => { e.stopPropagation(); onExecute(strategy.id); }}
                  style={{
                    padding: "5px 14px", background: "rgba(46, 204, 142, 0.08)",
                    color: "var(--accent-green)", border: "1px solid rgba(46, 204, 142, 0.2)",
                    borderRadius: "var(--radius-xs)", fontSize: 9,
                    opacity: executing ? 0.5 : 1,
                  }}
                >
                  {executing ? "Starting..." : `Execute ($${userCapital.toLocaleString()})`}
                </button>
              )}
              {strategy.status === "running" && (
                <button
                  className={`${L} cursor-pointer`}
                  onClick={(e) => { e.stopPropagation(); onStop(strategy.id); }}
                  style={{
                    padding: "5px 14px", background: "rgba(239, 83, 80, 0.08)",
                    color: "var(--accent-red)", border: "1px solid rgba(239, 83, 80, 0.2)",
                    borderRadius: "var(--radius-xs)", fontSize: 9,
                  }}
                >
                  Stop
                </button>
              )}
              {strategy.status === "paused" && (
                <button
                  className={`${L} cursor-pointer`}
                  onClick={(e) => { e.stopPropagation(); onExecute(strategy.id); }}
                  style={{
                    padding: "5px 14px", background: "rgba(41, 98, 255, 0.08)",
                    color: "var(--accent-blue)", border: "1px solid rgba(41, 98, 255, 0.2)",
                    borderRadius: "var(--radius-xs)", fontSize: 9,
                  }}
                >
                  Resume
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Types ─────────────────────────────────────────────────────────────

type TopMode = "arbitrage" | "yield" | "strategies";
type ArbSubView = "opportunities" | "active" | "history";
type FarmSubView = "active_farms" | "opportunities" | "history";

// ── Main Page ─────────────────────────────────────────────────────────

export default function ArbitragePage() {
  const [topMode, setTopMode] = useState<TopMode>("strategies");
  const [arbView, setArbView] = useState<ArbSubView>("opportunities");
  const [farmView, setFarmView] = useState<FarmSubView>("active_farms");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // ── Live data state ───────────────────────────────────────────────
  const [arbOpportunities, setArbOpportunities] = useState<ArbOppWithAI[]>([]);
  const [farmOpportunities, setFarmOpportunities] = useState<FarmOpportunity[]>([]);
  const [strategies, setStrategies] = useState<AiStrategy[]>([]);
  const [dataSource, setDataSource] = useState<string>("loading");
  const [lastRefresh, setLastRefresh] = useState(Date.now());
  const [investAmount, setInvestAmount] = useState(1000);
  const [amountInput, setAmountInput] = useState("1000");
  const [stratCapital, setStratCapital] = useState(1000);
  const [stratCapitalInput, setStratCapitalInput] = useState("1000");
  const [executingStrategy, setExecutingStrategy] = useState<string | null>(null);

  // Fetch arb opportunities every 30s (re-fetch when investAmount changes)
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const { opps, source } = await fetchArbOpportunities(investAmount);
      if (!cancelled) {
        setArbOpportunities(opps);
        setDataSource(source);
        setLastRefresh(Date.now());
      }
    };
    load();
    const id = setInterval(load, 30000);
    return () => { cancelled = true; clearInterval(id); };
  }, [investAmount]);

  // Fetch yield opportunities every 5 min
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const opps = await fetchYieldOpportunities();
      if (!cancelled) setFarmOpportunities(opps);
    };
    load();
    const id = setInterval(load, 300000);
    return () => { cancelled = true; clearInterval(id); };
  }, []);

  // Fetch strategies every 60s
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const strats = await fetchStrategies();
      if (!cancelled) setStrategies(strats);
    };
    load();
    const id = setInterval(load, 60000);
    return () => { cancelled = true; clearInterval(id); };
  }, []);

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const switchTop = (mode: TopMode) => {
    setTopMode(mode);
    setExpandedId(null);
  };

  const switchArbView = (v: ArbSubView) => {
    setArbView(v);
    setExpandedId(null);
  };

  const switchFarmView = (v: FarmSubView) => {
    setFarmView(v);
    setExpandedId(null);
  };

  // ── Arb StatCards ────────────────────────────────────────────────────

  const arbStats = useMemo(() => [
    { label: "Invest Amount", value: `$${investAmount.toLocaleString()}` },
    { label: "Opportunities Found", value: String(arbOpportunities.length) },
    { label: "Best Spread", value: arbOpportunities.length > 0 ? `${(arbOpportunities[0].spreadBps / 100).toFixed(2)}%` : "\u2014" },
    { label: "Data Source", value: dataSource === "demo" ? "DEMO" : dataSource === "live" ? "LIVE" : "..." },
  ], [arbOpportunities, dataSource, investAmount]);

  // ── Farm StatCards ───────────────────────────────────────────────────

  const farmStats = useMemo(() => [
    { label: "Pools Available", value: String(farmOpportunities.length) },
    { label: "Best APR", value: farmOpportunities.length > 0 ? farmOpportunities[0].apr : "\u2014" },
    { label: "Source", value: "DeFi Llama" },
    { label: "Chains Covered", value: `${new Set(farmOpportunities.map(f => f.chain)).size} chains` },
  ], [farmOpportunities]);

  // ── Arb Opportunity columns ──────────────────────────────────────────

  const arbOppColumns: Column<ArbOppWithAI>[] = useMemo(() => [
    {
      key: "pair", label: "Pair", render: (r) => (
        <span className={V} style={{ color: "var(--text-primary)" }}>{r.pair}</span>
      ),
    },
    {
      key: "buyChain", label: "Buy Chain", render: (r) => <ChainDot chain={r.buyChain} />,
    },
    {
      key: "buyDex", label: "Buy DEX", render: (r) => (
        <span className={B} style={{ color: "var(--text-secondary)", fontSize: 11 }}>{r.buyDex}</span>
      ),
    },
    {
      key: "sellChain", label: "Sell Chain", render: (r) => <ChainDot chain={r.sellChain} />,
    },
    {
      key: "sellDex", label: "Sell DEX", render: (r) => (
        <span className={B} style={{ color: "var(--text-secondary)", fontSize: 11 }}>{r.sellDex}</span>
      ),
    },
    {
      key: "spreadBps", label: "Spread %", align: "right" as const, render: (r) => (
        <span className={V} style={{ color: "var(--accent-green)" }}>{(r.spreadBps / 100).toFixed(2)}%</span>
      ),
    },
    {
      key: "netProfit", label: "Net Profit", align: "right" as const, render: (r) => (
        <span className={V} style={{ color: "var(--accent-green)" }}>{r.netProfit}</span>
      ),
    },
    { key: "gasEstimate", label: "Gas Est", align: "right" as const },
    {
      key: "aiConfidence" as any, label: "AI Score", align: "right" as const, render: (r: ArbOppWithAI) => {
        const pct = Math.round(r.aiConfidence * 100);
        const color = pct >= 85 ? "var(--accent-green)" : pct >= 70 ? "var(--accent-yellow)" : "var(--text-muted)";
        return (
          <span className={V} style={{ color, fontSize: 11 }} title={r.aiReasoning}>
            {pct}%
          </span>
        );
      },
    },
    {
      key: "source" as any, label: "Source", render: (r: ArbOppWithAI) => {
        const buyUrl = (r as any).sources?.buy?.url;
        const sellUrl = (r as any).sources?.sell?.url;
        if (!buyUrl && !sellUrl) return <span className={B} style={{ color: "var(--text-muted)", fontSize: 9 }}>—</span>;
        return (
          <div className="flex gap-1.5">
            {buyUrl && (
              <a href={buyUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}
                title={`View buy pool: ${r.buyDex} on DexScreener`}
                style={{
                  padding: "2px 6px", fontSize: 8, fontWeight: 600, letterSpacing: "0.04em",
                  color: "var(--accent-blue)", background: "rgba(41, 98, 255, 0.06)",
                  border: "1px solid rgba(41, 98, 255, 0.15)", borderRadius: 3,
                  textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 3,
                }}>
                BUY ↗
              </a>
            )}
            {sellUrl && (
              <a href={sellUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}
                title={`View sell pool: ${r.sellDex} on DexScreener`}
                style={{
                  padding: "2px 6px", fontSize: 8, fontWeight: 600, letterSpacing: "0.04em",
                  color: "var(--accent-green)", background: "rgba(46, 204, 142, 0.06)",
                  border: "1px solid rgba(46, 204, 142, 0.15)", borderRadius: 3,
                  textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 3,
                }}>
                SELL ↗
              </a>
            )}
          </div>
        );
      },
    },
    {
      key: "action", label: "", align: "right" as const, render: (r) => (
        <button
          className={`${L} cursor-pointer`}
          style={{
            padding: "4px 12px",
            background: "rgba(46, 204, 142, 0.08)",
            color: "var(--accent-green)",
            border: "1px solid rgba(46, 204, 142, 0.2)",
            borderRadius: "var(--radius-xs)",
            fontSize: 9,
          }}
          onClick={(e) => {
            e.stopPropagation();
            const confirmed = window.confirm(
              `Execute ${r.pair} arb?\n\nBuy on ${r.buyChain} (${r.buyDex})\nSell on ${r.sellChain} (${r.sellDex})\nSpread: ${(r.spreadBps / 100).toFixed(2)}%\nEst. profit: ${r.netProfit}\nInvest: $${investAmount.toLocaleString()}`
            );
            if (confirmed) {
              fetch("/api/trade/execute", {
                method: "POST",
                headers: { "Content-Type": "application/json", ...authHeaders() },
                body: JSON.stringify({
                  instrument: r.pair,
                  side: "buy",
                  amount: investAmount,
                  chain: r.buyChain.toLowerCase(),
                  type: "market",
                }),
              }).then(res => res.json()).then(data => {
                if (data.ok) alert(`Arb executed! Filled at $${data.trade.fillPrice.toFixed(4)}`);
                else alert(data.error ?? "Execution failed");
              }).catch(() => alert("Connection error"));
            }
          }}
        >
          Execute
        </button>
      ),
    },
  ], [investAmount]);

  // ── Active Arb columns ───────────────────────────────────────────────

  const activeArbColumns: Column<ArbExecution>[] = useMemo(() => [
    {
      key: "pair", label: "Pair", render: (r) => (
        <span className={V} style={{ color: "var(--text-primary)" }}>{r.pair}</span>
      ),
    },
    { key: "amount", label: "Amount", align: "right" as const },
    {
      key: "buyRoute", label: "Buy Chain/DEX", render: (r) => (
        <span className="inline-flex items-center gap-1">
          <ChainDot chain={r.buyChain} />
          <span className={B} style={{ color: "var(--text-muted)", fontSize: 11 }}>/</span>
          <span className={B} style={{ color: "var(--text-secondary)", fontSize: 11 }}>{r.buyDex}</span>
        </span>
      ),
    },
    {
      key: "sellRoute", label: "Sell Chain/DEX", render: (r) => (
        <span className="inline-flex items-center gap-1">
          <ChainDot chain={r.sellChain} />
          <span className={B} style={{ color: "var(--text-muted)", fontSize: 11 }}>/</span>
          <span className={B} style={{ color: "var(--text-secondary)", fontSize: 11 }}>{r.sellDex}</span>
        </span>
      ),
    },
    {
      key: "profit", label: "Spread", align: "right" as const, render: (r) => (
        <PnlCell value={r.profit} />
      ),
    },
    {
      key: "status", label: "Bridge Status", render: (r) => (
        <Badge variant={r.status === "completed" ? "green" : r.status === "bridging" ? "yellow" : "red"}>
          {r.status.toUpperCase()}
        </Badge>
      ),
    },
    {
      key: "duration", label: "Timer", render: (r) => (
        <span className={V} style={{ color: "var(--text-secondary)" }}>{r.duration}</span>
      ),
    },
  ], []);

  // ── Arb History columns ──────────────────────────────────────────────

  const arbHistoryColumns: Column<ArbExecution>[] = useMemo(() => [
    {
      key: "time", label: "Time", render: (r) => (
        <span className={B} style={{ color: "var(--text-muted)" }}>{timeAgo(r.executedAt)}</span>
      ),
    },
    {
      key: "pair", label: "Pair", render: (r) => (
        <span className={V} style={{ color: "var(--text-primary)" }}>{r.pair}</span>
      ),
    },
    {
      key: "route", label: "Route", render: (r) => (
        <span className={V} style={{ color: "var(--text-secondary)" }}>
          {r.buyChain} <span style={{ color: "var(--text-muted)" }}>&rarr;</span> {r.sellChain}
        </span>
      ),
    },
    { key: "amount", label: "Amount", align: "right" as const },
    {
      key: "profit", label: "Profit", align: "right" as const, render: (r) => (
        <PnlCell value={r.profit} />
      ),
    },
    { key: "fees", label: "Fees", align: "right" as const },
    {
      key: "bridge", label: "Bridge", render: (r) => (
        <Badge variant={r.bridge.includes("CCTP") ? "blue" : "default"}>
          {r.bridge}
        </Badge>
      ),
    },
    {
      key: "duration", label: "Duration", render: (r) => (
        <span className={B} style={{ color: "var(--text-muted)" }}>{r.duration}</span>
      ),
    },
    {
      key: "status", label: "Status", render: (r) => (
        <Badge variant={r.status === "completed" ? "green" : r.status === "failed" ? "red" : "yellow"}>
          {r.status.toUpperCase()}
        </Badge>
      ),
    },
    {
      key: "txHash", label: "TxHash", render: (r) => (
        <span className={V} style={{ color: "var(--accent-blue)", fontSize: 11 }}>{truncateHash(r.txHash)}</span>
      ),
    },
  ], []);

  // ── Farming Active columns ───────────────────────────────────────────

  const farmActiveColumns: Column<FarmingPosition>[] = useMemo(() => [
    {
      key: "protocol", label: "Protocol", render: (r) => (
        <span className={V} style={{ color: "var(--text-primary)" }}>{r.protocol}</span>
      ),
    },
    {
      key: "pool", label: "Pool", render: (r) => (
        <span className={V} style={{ color: "var(--text-secondary)" }}>{r.pool}</span>
      ),
    },
    {
      key: "chain", label: "Chain", render: (r) => <ChainDot chain={r.chain} />,
    },
    { key: "deposited", label: "Deposited", align: "right" as const },
    {
      key: "currentValue", label: "Current Value", align: "right" as const, render: (r) => (
        <PnlCell value={r.currentValue} />
      ),
    },
    {
      key: "apr", label: "APR", align: "right" as const, render: (r) => (
        <span className={V} style={{ color: "var(--accent-green)" }}>{r.apr}</span>
      ),
    },
    {
      key: "earned", label: "Earned", align: "right" as const, render: (r) => (
        <span className={V} style={{ color: "var(--accent-green)" }}>{r.earned}</span>
      ),
    },
    {
      key: "time", label: "Duration", render: (r) => (
        <span className={B} style={{ color: "var(--text-muted)" }}>{formatDuration(Date.now() - r.startedAt)}</span>
      ),
    },
    {
      key: "status", label: "Status", render: (r) => (
        <Badge variant={r.status === "active" ? "green" : "yellow"}>
          {r.status === "active" ? "ACTIVE" : "HARVEST"}
        </Badge>
      ),
    },
  ], []);

  // ── Farm Opportunity columns ─────────────────────────────────────────

  const farmOppColumns: Column<FarmOpportunity>[] = useMemo(() => [
    {
      key: "protocol", label: "Protocol", render: (r) => (
        <span className={V} style={{ color: "var(--text-primary)" }}>{r.protocol}</span>
      ),
    },
    {
      key: "pool", label: "Pool", render: (r) => (
        <span className={V} style={{ color: "var(--text-secondary)" }}>{r.pool}</span>
      ),
    },
    {
      key: "chain", label: "Chain", render: (r) => <ChainDot chain={r.chain} />,
    },
    { key: "tvl", label: "TVL", align: "right" as const },
    {
      key: "apr", label: "APR", align: "right" as const, render: (r) => (
        <span className={V} style={{ color: "var(--accent-green)" }}>{r.apr}</span>
      ),
    },
    {
      key: "ilRisk", label: "IL Risk", render: (r) => (
        <Badge variant={r.ilRisk === "low" ? "green" : r.ilRisk === "medium" ? "yellow" : "red"}>
          {r.ilRisk.toUpperCase()}
        </Badge>
      ),
    },
    { key: "minDeposit", label: "Min Deposit", align: "right" as const },
    {
      key: "aiScore", label: "AI Score", align: "right" as const, render: (r) => {
        const score = r.aiScore ?? 0;
        const color = score >= 75 ? "var(--accent-green)" : score >= 50 ? "var(--accent-yellow)" : "var(--accent-red)";
        return <span className={V} style={{ color, fontWeight: 600 }} title={r.aiReasoning}>{score}%</span>;
      },
    },
    {
      key: "action", label: "", align: "right" as const, render: () => (
        <button
          className={`${L} cursor-pointer`}
          style={{
            padding: "4px 12px",
            background: "rgba(41, 98, 255, 0.08)",
            color: "var(--accent-blue)",
            border: "1px solid rgba(41, 98, 255, 0.2)",
            borderRadius: "var(--radius-xs)",
            fontSize: 9,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          Deposit
        </button>
      ),
    },
  ], []);

  // ── Farm History columns ─────────────────────────────────────────────

  const farmHistoryColumns: Column<FarmHistory>[] = useMemo(() => [
    {
      key: "time", label: "Time", render: (r) => (
        <span className={B} style={{ color: "var(--text-muted)" }}>{timeAgo(r.executedAt)}</span>
      ),
    },
    {
      key: "protocol", label: "Protocol", render: (r) => (
        <span className={V} style={{ color: "var(--text-primary)" }}>{r.protocol}</span>
      ),
    },
    {
      key: "pool", label: "Pool", render: (r) => (
        <span className={V} style={{ color: "var(--text-secondary)" }}>{r.pool}</span>
      ),
    },
    {
      key: "action", label: "Action", render: (r) => (
        <Badge variant={r.action === "deposit" ? "blue" : r.action === "withdraw" ? "red" : r.action === "harvest" ? "green" : "yellow"}>
          {r.action.toUpperCase()}
        </Badge>
      ),
    },
    { key: "amount", label: "Amount", align: "right" as const },
    { key: "fees", label: "Fees", align: "right" as const },
    {
      key: "chain", label: "Chain", render: (r) => <ChainDot chain={r.chain} />,
    },
    {
      key: "txHash", label: "TxHash", render: (r) => (
        <span className={V} style={{ color: "var(--accent-blue)", fontSize: 11 }}>{truncateHash(r.txHash)}</span>
      ),
    },
  ], []);

  // ── Active stats & data ─────────────────────────────────────────────

  const stratStats = useMemo(() => {
    const bestProfit = strategies.length > 0
      ? strategies[0].rawProfitUsd * (strategies[0].rawCapitalUsd > 0 ? stratCapital / strategies[0].rawCapitalUsd : 1)
      : 0;
    return [
      { label: "Risk Capital", value: `$${stratCapital.toLocaleString()}` },
      { label: "Est. Daily Profit", value: bestProfit > 0 ? `+$${bestProfit.toFixed(2)}/day` : "\u2014" },
      { label: "Avg AI Confidence", value: strategies.length > 0 ? `${Math.round(strategies.reduce((s, m) => s + m.aiConfidence, 0) / strategies.length * 100)}%` : "\u2014" },
      { label: "Chains Utilized", value: `${new Set(strategies.flatMap(s => s.chains)).size} chains` },
    ];
  }, [strategies, stratCapital]);

  const activeStats = topMode === "arbitrage" ? arbStats : topMode === "yield" ? farmStats : stratStats;

  // Determine current data count for footer
  const currentDataCount =
    topMode === "strategies" ? strategies.length
    : topMode === "arbitrage"
      ? arbView === "opportunities" ? arbOpportunities.length
        : arbView === "active" ? activeArbs.length
        : arbHistory.length
    : topMode === "yield" ? Math.min(farmOpportunities.length, 8)
    : strategies.length;

  const currentDataLabel =
    topMode === "strategies" ? "AI strategies"
    : topMode === "arbitrage"
      ? arbView === "opportunities" ? "opportunities"
        : arbView === "active" ? "active arbs"
        : "history entries"
    : "yield opportunities";

  return (
    <div className="flex flex-col h-full gap-2.5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <SectionLabel className="mb-0">
          {topMode === "strategies" ? "AI Strategies" : topMode === "arbitrage" ? "Arbitrage" : "Yield Hunting"}
        </SectionLabel>

        <div className="flex items-center gap-2">
          <TogglePill active={topMode === "strategies"} label="Strategies" onClick={() => switchTop("strategies")} />
          <TogglePill active={topMode === "arbitrage"} label="Arbitrage" onClick={() => switchTop("arbitrage")} />
          <TogglePill active={topMode === "yield"} label="Yield Hunting" onClick={() => switchTop("yield")} />
        </div>
      </div>

      {/* Sub-view tabs — only for Arbitrage */}
      {topMode === "arbitrage" && (
        <div className="flex items-center gap-2 shrink-0">
          <TogglePill active={arbView === "opportunities"} label="Opportunities" count={arbOpportunities.length} onClick={() => switchArbView("opportunities")} />
          <TogglePill active={arbView === "active"} label="Active" count={activeArbs.length} onClick={() => switchArbView("active")} />
          <TogglePill active={arbView === "history"} label="History" count={arbHistory.length} onClick={() => switchArbView("history")} />
        </div>
      )}

      {/* AI Scanning Indicator */}
      {topMode === "arbitrage" && (
        <div
          className="flex items-center gap-3"
          style={{
            padding: "8px 14px",
            background: "rgba(46, 204, 142, 0.04)",
            border: "1px solid rgba(46, 204, 142, 0.12)",
            borderRadius: "var(--radius-sm)",
          }}
        >
          <span
            style={{
              width: 8, height: 8, borderRadius: "50%",
              background: "var(--accent-green)",
              boxShadow: "0 0 6px var(--accent-green)",
              animation: "pulse 2s ease-in-out infinite",
            }}
          />
          <span className={B} style={{ color: "var(--accent-green)", fontSize: 11 }}>
            AI scanning 9 chains &middot; 24 DEXes
          </span>
          <span className={B} style={{ color: "var(--text-muted)", fontSize: 10 }}>
            GLM-5 (0G) validating spreads &middot; ML confidence filtering &middot; OWS policy enforcement
          </span>
          <div style={{ flex: 1 }} />
          <span className={V} style={{ color: "var(--text-secondary)", fontSize: 10 }}>
            Last scan: {Math.round((Date.now() - lastRefresh) / 1000)}s ago
          </span>
          <style>{`@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }`}</style>
        </div>
      )}
      {topMode === "yield" && (
        <div
          className="flex items-center gap-3"
          style={{
            padding: "8px 14px",
            background: "rgba(41, 98, 255, 0.04)",
            border: "1px solid rgba(41, 98, 255, 0.12)",
            borderRadius: "var(--radius-sm)",
          }}
        >
          <span
            style={{
              width: 8, height: 8, borderRadius: "50%",
              background: "var(--accent-blue)",
              boxShadow: "0 0 6px var(--accent-blue)",
              animation: "pulse 2s ease-in-out infinite",
            }}
          />
          <span className={B} style={{ color: "var(--accent-blue)", fontSize: 11 }}>
            AI optimizing yield across 6 protocols
          </span>
          <span className={B} style={{ color: "var(--text-muted)", fontSize: 10 }}>
            Auto-compound &middot; IL monitoring &middot; APR rebalance signals
          </span>
          <div style={{ flex: 1 }} />
          <span className={V} style={{ color: "var(--text-secondary)", fontSize: 10 }}>
            Next rebalance: 2h 14m
          </span>
        </div>
      )}
      {topMode === "strategies" && (
        <div
          className="flex items-center gap-3"
          style={{
            padding: "8px 14px",
            background: "rgba(26, 138, 126, 0.04)",
            border: "1px solid rgba(26, 138, 126, 0.12)",
            borderRadius: "var(--radius-sm)",
          }}
        >
          <span
            style={{
              width: 8, height: 8, borderRadius: "50%",
              background: "var(--accent-teal)",
              boxShadow: "0 0 6px var(--accent-teal)",
              animation: "pulse 2s ease-in-out infinite",
            }}
          />
          <span className={B} style={{ color: "var(--accent-teal)", fontSize: 11 }}>
            AI composing multi-layer strategies
          </span>
          <span className={B} style={{ color: "var(--text-muted)", fontSize: 10 }}>
            CCTP auto-bridges USDC to any chain &middot; Risk-adjusted sizing &middot; Funding rate analysis
          </span>
          <div style={{ flex: 1 }} />
          <span className={V} style={{ color: "var(--text-secondary)", fontSize: 10 }}>
            {strategies.filter((s) => s.status === "running").length} running
          </span>
        </div>
      )}

      {/* Risk capital input (strategies tab) */}
      {topMode === "strategies" && (
        <div className="flex items-center gap-3" style={{ padding: "0 2px" }}>
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 10, letterSpacing: "0.08em" }}>RISK CAPITAL</span>
          <div style={{ position: "relative", width: 160 }}>
            <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)", fontSize: 12 }}>$</span>
            <input
              type="text"
              value={stratCapitalInput}
              onChange={(e) => setStratCapitalInput(e.target.value.replace(/[^0-9]/g, ""))}
              onBlur={() => {
                const n = parseInt(stratCapitalInput) || 1000;
                setStratCapitalInput(String(n));
                setStratCapital(n);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  const n = parseInt(stratCapitalInput) || 1000;
                  setStratCapitalInput(String(n));
                  setStratCapital(n);
                }
              }}
              className="w-full rounded-md outline-none"
              style={{
                background: "var(--bg-elevated)", border: "1px solid var(--border)",
                color: "var(--text-primary)", fontSize: 12, padding: "5px 10px 5px 20px",
              }}
            />
          </div>
          <span className={B} style={{ color: "var(--text-muted)", fontSize: 10 }}>
            How much USDC to allocate &middot; CCTP bridges to any chain automatically
          </span>
        </div>
      )}

      {/* Investment amount input (arb tab only) */}
      {topMode === "arbitrage" && (
        <div className="flex items-center gap-3" style={{ padding: "0 2px" }}>
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 10, letterSpacing: "0.08em" }}>INVEST AMOUNT</span>
          <div style={{ position: "relative", width: 160 }}>
            <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)", fontSize: 12 }}>$</span>
            <input
              type="text"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value.replace(/[^0-9]/g, ""))}
              onBlur={() => {
                const n = parseInt(amountInput) || 1000;
                setAmountInput(String(n));
                setInvestAmount(n);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  const n = parseInt(amountInput) || 1000;
                  setAmountInput(String(n));
                  setInvestAmount(n);
                }
              }}
              className="w-full rounded-md outline-none"
              style={{
                background: "var(--bg-elevated)", border: "1px solid var(--border)",
                color: "var(--text-primary)", fontSize: 12, padding: "5px 10px 5px 20px",
              }}
            />
          </div>
          <span className={B} style={{ color: "var(--text-muted)", fontSize: 10 }}>
            Net profit calculated based on this amount
          </span>
        </div>
      )}

      {/* StatCards */}
      <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(4, 1fr)" }}>
        {activeStats.map((stat) => (
          <StatCard key={stat.label} label={stat.label} value={stat.value} />
        ))}
      </div>

      {/* Table */}
      <Panel style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <div style={{ flex: 1, overflow: "auto" }}>
          {/* Arbitrage tables */}
          {topMode === "arbitrage" && arbView === "opportunities" && (
            <DataTable
              columns={arbOppColumns as any}
              data={arbOpportunities}
              rowKey={(r) => r.id}
              onRowClick={(r) => toggleExpand(r.id)}
              expandedKey={expandedId}
              renderExpanded={(r) => <ArbOppDetail opp={r as ArbOppWithAI} />}
            />
          )}
          {topMode === "arbitrage" && arbView === "active" && (
            <DataTable
              columns={activeArbColumns}
              data={activeArbs}
              rowKey={(r) => r.id}
              onRowClick={(r) => toggleExpand(r.id)}
              expandedKey={expandedId}
            />
          )}
          {topMode === "arbitrage" && arbView === "history" && (
            <DataTable
              columns={arbHistoryColumns}
              data={arbHistory}
              rowKey={(r) => r.id}
            />
          )}

          {/* Yield Hunting — AI-curated cross-chain yield strategies */}
          {topMode === "yield" && (
            <div style={{ padding: 12 }}>
              {/* Yield hunting description */}
              <div style={{ padding: "10px 14px", marginBottom: 10, background: "rgba(255,255,255,0.015)", borderRadius: 6, border: "1px solid rgba(255,255,255,0.04)" }}>
                <div className="flex items-center gap-2" style={{ marginBottom: 4 }}>
                  <span style={{ fontSize: 11, fontWeight: 600, color: "#c8cad0" }}>AI Yield Hunting via CCTP</span>
                  <span style={{ fontSize: 9, color: "#3e4352", padding: "1px 6px", background: "rgba(255,255,255,0.03)", borderRadius: 3, border: "1px solid rgba(255,255,255,0.05)" }}>Zero bridge fees</span>
                </div>
                <span style={{ fontSize: 10, color: "#6b7080", lineHeight: 1.5 }}>
                  The agent hunts for the highest risk-adjusted yields across chains, entering and exiting positions quickly via CCTP. Capital is never idle — it flows to the best opportunity automatically.
                </span>
              </div>

              {/* Top yield opportunities as strategy cards */}
              <div className="flex flex-col gap-2">
                {farmOpportunities.length > 0 ? farmOpportunities.slice(0, 8).map((pool, i) => {
                  const apr = parseFloat(pool.apr?.replace("%", "") ?? "0");
                  const confPct = Math.min(Math.round(40 + apr * 0.5 + (pool.ilRisk === "low" ? 20 : pool.ilRisk === "medium" ? 10 : 0)), 95);
                  const confColor = confPct >= 80 ? "#22c55e" : confPct >= 65 ? "#eab308" : "#6b7080";
                  const isExp = expandedId === `yield-${i}`;

                  return (
                    <div key={`yield-${i}`} style={{ background: "rgba(255,255,255,0.01)", border: "1px solid rgba(255,255,255,0.04)", borderRadius: 6, overflow: "hidden" }}>
                      <div
                        onClick={() => setExpandedId(isExp ? null : `yield-${i}`)}
                        className="flex items-center gap-3 cursor-pointer"
                        style={{ padding: "10px 14px" }}
                      >
                        {/* Confidence ring */}
                        <div style={{ width: 34, height: 34, borderRadius: "50%", border: `2px solid ${confColor}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                          <span style={{ color: confColor, fontSize: 10, fontWeight: 600 }}>{confPct}%</span>
                        </div>

                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 12, fontWeight: 500, color: "#c8cad0" }}>{pool.pool || pool.protocol}</div>
                          <div className="flex items-center gap-2" style={{ marginTop: 2 }}>
                            <ChainDot chain={pool.chain} />
                            <span style={{ fontSize: 9, color: "#3e4352" }}>{pool.protocol}</span>
                            {pool.ilRisk && (
                              <span style={{ fontSize: 8, color: pool.ilRisk === "low" ? "#22c55e" : pool.ilRisk === "high" ? "#ef4444" : "#eab308", padding: "0 4px", background: "rgba(255,255,255,0.02)", borderRadius: 2, border: "1px solid rgba(255,255,255,0.04)" }}>
                                IL: {pool.ilRisk}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <div className="flex flex-col items-end">
                            <span style={{ fontSize: 14, fontWeight: 600, color: "#c8cad0" }}>{pool.apr}</span>
                            <span style={{ fontSize: 9, color: "#3e4352" }}>APR</span>
                          </div>
                          <div className="flex flex-col items-end">
                            <span style={{ fontSize: 11, color: "#6b7080" }}>{pool.tvl}</span>
                            <span style={{ fontSize: 9, color: "#3e4352" }}>TVL</span>
                          </div>
                          {pool.sourceUrl && (
                            <a
                              href={pool.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              style={{
                                padding: "2px 6px", fontSize: 8, fontWeight: 600, letterSpacing: "0.04em",
                                color: "var(--accent-blue)", background: "rgba(41, 98, 255, 0.06)",
                                border: "1px solid rgba(41, 98, 255, 0.15)", borderRadius: 3,
                                textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 3,
                              }}
                              title={`View on ${pool.sourceProvider ?? "source"}`}
                            >
                              {pool.sourceProvider ?? "Source"} ↗
                            </a>
                          )}
                        </div>
                      </div>

                      {isExp && (
                        <div style={{ borderTop: "1px solid rgba(255,255,255,0.04)", padding: "10px 14px", background: "rgba(255,255,255,0.008)" }}>
                          <div style={{ fontSize: 9, color: "#6b7080", marginBottom: 6, letterSpacing: "0.04em" }}>AI YIELD STRATEGY</div>
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-2" style={{ padding: "4px 0" }}>
                              <span style={{ width: 18, height: 18, borderRadius: "50%", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 8, color: "#6b7080", flexShrink: 0 }}>1</span>
                              <span style={{ fontSize: 10, color: "#c8cad0" }}>CCTP bridge USDC to <strong>{pool.chain}</strong></span>
                              <span style={{ fontSize: 8, color: "#3e4352", marginLeft: "auto" }}>~30s, $0 fee</span>
                            </div>
                            <div className="flex items-center gap-2" style={{ padding: "4px 0" }}>
                              <span style={{ width: 18, height: 18, borderRadius: "50%", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 8, color: "#6b7080", flexShrink: 0 }}>2</span>
                              <span style={{ fontSize: 10, color: "#c8cad0" }}>Deposit into <strong>{pool.protocol} {pool.pool}</strong></span>
                              <span style={{ fontSize: 8, color: "#3e4352", marginLeft: "auto" }}>{pool.apr} APR</span>
                            </div>
                            <div className="flex items-center gap-2" style={{ padding: "4px 0" }}>
                              <span style={{ width: 18, height: 18, borderRadius: "50%", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 8, color: "#6b7080", flexShrink: 0 }}>3</span>
                              <span style={{ fontSize: 10, color: "#c8cad0" }}>Auto-compound or exit when APR drops below threshold</span>
                            </div>
                          </div>
                          {pool.aiReasoning && (
                            <div style={{ marginTop: 8, padding: "6px 8px", background: "rgba(255,255,255,0.015)", borderRadius: 4, border: "1px solid rgba(255,255,255,0.04)" }}>
                              <span style={{ fontSize: 9, color: "#6b7080" }}>AI: </span>
                              <span style={{ fontSize: 9, color: "#8a8d96", lineHeight: 1.5 }}>{pool.aiReasoning}</span>
                            </div>
                          )}
                          <div className="flex gap-2" style={{ marginTop: 8 }}>
                            <button style={{ flex: 1, fontSize: 10, padding: "6px 0", color: "#c8cad0", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 4, cursor: "pointer" }}>
                              Deploy Capital
                            </button>
                            {pool.sourceUrl && (
                              <a
                                href={pool.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                style={{ fontSize: 10, padding: "6px 12px", color: "var(--accent-blue)", background: "rgba(41, 98, 255, 0.05)", border: "1px solid rgba(41, 98, 255, 0.12)", borderRadius: 4, cursor: "pointer", textDecoration: "none", display: "flex", alignItems: "center", gap: 4 }}
                              >
                                Verify on {pool.sourceProvider ?? "Source"} ↗
                              </a>
                            )}
                            <button style={{ fontSize: 10, padding: "6px 12px", color: "#6b7080", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: 4, cursor: "pointer" }}>
                              Simulate
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }) : (
                  <div style={{ padding: "20px 14px", textAlign: "center", color: "#3e4352", fontSize: 11 }}>
                    No yield opportunities found. The AI is scanning across chains...
                  </div>
                )}
              </div>
            </div>
          )}

          {/* AI Strategies */}
          {topMode === "strategies" && (
            <div className="flex flex-col gap-2" style={{ padding: 12 }}>
              {strategies.length > 0 ? strategies.map((s) => (
                <StrategyCard
                  key={s.id}
                  strategy={s}
                  expanded={expandedId === s.id}
                  onToggle={() => toggleExpand(s.id)}
                  userCapital={stratCapital}
                  executing={executingStrategy === s.id}
                  onExecute={async (id) => {
                    setExecutingStrategy(id);
                    try {
                      const res = await fetch(`${((import.meta.env.VITE_API_URL as string | undefined) ?? "")}/api/strategies/${id}/start`, {
                        method: "POST",
                        headers: { ...(localStorage.getItem("krait_token") ? { Authorization: `Bearer ${localStorage.getItem("krait_token")}` } : {}) },
                      });
                      if (res.ok) {
                        const strats = await fetchStrategies();
                        if (strats.length > 0) setStrategies(strats);
                      }
                    } catch {}
                    setExecutingStrategy(null);
                  }}
                  onStop={async (id) => {
                    try {
                      await fetch(`${((import.meta.env.VITE_API_URL as string | undefined) ?? "")}/api/strategies/${id}/stop`, {
                        method: "POST",
                        headers: { ...(localStorage.getItem("krait_token") ? { Authorization: `Bearer ${localStorage.getItem("krait_token")}` } : {}) },
                      });
                      const strats = await fetchStrategies();
                      if (strats.length > 0) setStrategies(strats);
                    } catch {}
                  }}
                />
              )) : (
                <div className="flex flex-col items-center justify-center" style={{ padding: "48px 24px" }}>
                  <div style={{ width: 48, height: 48, borderRadius: "50%", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 14 }}>
                    <span style={{ fontSize: 20, opacity: 0.3 }}>⚡</span>
                  </div>
                  <span style={{ fontSize: 13, fontWeight: 500, color: "#c8cad0", marginBottom: 4 }}>No active strategies</span>
                  <span style={{ fontSize: 11, color: "#3e4352", textAlign: "center", maxWidth: 360, lineHeight: 1.5 }}>
                    The AI composes multi-chain strategies by analyzing arb spreads, yield rates, and funding across protocols. Start the agent to begin scanning.
                  </span>
                  <div className="flex gap-2" style={{ marginTop: 14 }}>
                    <span style={{ fontSize: 9, color: "#6b7080", padding: "3px 8px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: 4 }}>Cross-chain flow optimization</span>
                    <span style={{ fontSize: 9, color: "#6b7080", padding: "3px 8px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: 4 }}>CCTP-powered</span>
                    <span style={{ fontSize: 9, color: "#6b7080", padding: "3px 8px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: 4 }}>Risk-adjusted sizing</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className="flex items-center justify-between px-4 py-2"
          style={{ borderTop: "1px solid var(--border)" }}
        >
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 10 }}>
            {currentDataCount} {currentDataLabel}
          </span>
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>
            {(topMode === "arbitrage" && arbView === "opportunities") || topMode === "yield" || topMode === "strategies"
              ? "Click to expand"
              : "\u00A0"
            }
          </span>
        </div>
      </Panel>
    </div>
  );
}
