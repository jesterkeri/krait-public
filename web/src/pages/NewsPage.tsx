import { useState, useMemo } from "react";
import { Panel } from "@/components/ui/Panel";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { StatCard } from "@/components/ui/StatCard";
import { Badge } from "@/components/ui/Badge";
import { PillButton } from "@/components/ui/PillButton";
import { V, L, B } from "@/components/ui/typography";
import { formatTimeAgo } from "@/lib/formatters";
import type { EconomicEvent, SentimentAlert, WalletActivity, TrackedWallet } from "@/types/dashboard";

const now = Date.now();

const economicEvents: EconomicEvent[] = [
  { id: "ev-1", time: "2026-04-04 08:30", currency: "USD", event: "Non-Farm Payrolls", impact: "high", forecast: "185K", previous: "151K", actual: "228K" },
  { id: "ev-2", time: "2026-04-04 08:30", currency: "USD", event: "Unemployment Rate", impact: "high", forecast: "4.1%", previous: "4.1%", actual: "4.2%" },
  { id: "ev-3", time: "2026-04-04 10:00", currency: "USD", event: "ISM Services PMI", impact: "high", forecast: "53.0", previous: "53.5", actual: null },
  { id: "ev-4", time: "2026-04-04 10:00", currency: "USD", event: "Factory Orders m/m", impact: "medium", forecast: "0.5%", previous: "1.7%", actual: null },
  { id: "ev-5", time: "2026-04-04 12:30", currency: "USD", event: "Fed Chair Powell Speaks", impact: "high", forecast: "-", previous: "-", actual: null },
  { id: "ev-6", time: "2026-04-04 07:00", currency: "EUR", event: "Retail Sales m/m", impact: "medium", forecast: "0.5%", previous: "0.3%", actual: "0.8%" },
  { id: "ev-7", time: "2026-04-04 04:30", currency: "GBP", event: "Construction PMI", impact: "medium", forecast: "46.4", previous: "44.6", actual: "46.4" },
  { id: "ev-8", time: "2026-04-07 02:00", currency: "EUR", event: "German Industrial Production", impact: "medium", forecast: "0.9%", previous: "-2.4%", actual: null },
  { id: "ev-9", time: "2026-04-07 08:30", currency: "USD", event: "CPI m/m", impact: "high", forecast: "0.3%", previous: "0.2%", actual: null },
  { id: "ev-10", time: "2026-04-07 08:30", currency: "USD", event: "Core CPI m/m", impact: "high", forecast: "0.3%", previous: "0.2%", actual: null },
  { id: "ev-11", time: "2026-04-08 14:00", currency: "USD", event: "FOMC Meeting Minutes", impact: "high", forecast: "-", previous: "-", actual: null },
  { id: "ev-12", time: "2026-04-04 01:30", currency: "JPY", event: "Average Cash Earnings y/y", impact: "medium", forecast: "3.1%", previous: "2.8%", actual: "3.1%" },
];

const sentimentAlerts: SentimentAlert[] = [
  {
    id: "sa-1", source: "twitter", instruments: ["BTC_USD", "ETH_USD"],
    content: "BlackRock CEO Larry Fink says Bitcoin is 'digitizing gold' and institutional demand is accelerating. BTC spot ETF inflows hit $1.2B this week.",
    sentiment: "bullish", urgency: "critical", timestamp: now - 12 * 60_000,
  },
  {
    id: "sa-2", source: "news", instruments: ["EUR_USD", "GBP_USD"],
    content: "NFP blows past expectations at 228K vs 185K forecast. Dollar surging across the board. EUR/USD drops 45 pips in 2 minutes.",
    sentiment: "bearish", urgency: "critical", timestamp: now - 35 * 60_000,
  },
  {
    id: "sa-3", source: "telegram", instruments: ["SOL_USD"],
    content: "Large SOL unlock event in 48 hours: 12.4M SOL ($1.7B) hitting market from early investors. Expect selling pressure.",
    sentiment: "bearish", urgency: "high", timestamp: now - 2 * 3600_000,
  },
  {
    id: "sa-4", source: "twitter", instruments: ["XAU_USD"],
    content: "Central banks added 39 tonnes of gold reserves in March. China and India leading buyers. Gold hitting new ATH at $2,348.",
    sentiment: "bullish", urgency: "high", timestamp: now - 4 * 3600_000,
  },
  {
    id: "sa-5", source: "news", instruments: ["BTC_USD"],
    content: "SEC approves spot Bitcoin options trading on NYSE. Market expects significant volatility increase and institutional participation.",
    sentiment: "bullish", urgency: "high", timestamp: now - 6 * 3600_000,
  },
  {
    id: "sa-6", source: "twitter", instruments: ["ETH_USD", "SOL_USD"],
    content: "Ethereum L2 total TVL crosses $50B milestone. Base and Arbitrum leading. Solana DeFi TVL also at ATH $8.2B.",
    sentiment: "bullish", urgency: "normal", timestamp: now - 8 * 3600_000,
  },
  {
    id: "sa-7", source: "news", instruments: ["EUR_USD"],
    content: "ECB Governing Council member hints at June rate cut: 'The data is increasingly supporting easing.' Markets pricing 85% probability.",
    sentiment: "bearish", urgency: "normal", timestamp: now - 10 * 3600_000,
  },
  {
    id: "sa-8", source: "telegram", instruments: ["BTC_USD", "ETH_USD", "SOL_USD"],
    content: "Whale alert: 15,000 BTC ($1.26B) moved from Coinbase to unknown wallet. Likely OTC accumulation, not exchange selling.",
    sentiment: "bullish", urgency: "normal", timestamp: now - 14 * 3600_000,
  },
];

const macroSnapshot: { label: string; value: string; change: string; trend: "up" | "down" | "flat" }[] = [
  { label: "DXY", value: "104.82", change: "+0.64%", trend: "up" },
  { label: "US 10Y", value: "4.38%", change: "+4bps", trend: "up" },
  { label: "VIX", value: "14.82", change: "-1.2%", trend: "down" },
  { label: "S&P 500", value: "5,284", change: "+0.38%", trend: "up" },
  { label: "BTC DOM", value: "54.2%", change: "+0.3%", trend: "up" },
  { label: "TOTAL3", value: "$1.12T", change: "+1.8%", trend: "up" },
  { label: "FED RATE", value: "5.25%", change: "0bps", trend: "flat" },
  { label: "GOLD", value: "$2,348", change: "+0.42%", trend: "up" },
];

const walletActivity: WalletActivity[] = [
  {
    id: "wa-1", walletLabel: "Jump Trading", walletAddress: "0x9B5e...4F2a", type: "swap", chain: "base",
    token: "ETH", amount: "4,200 ETH", usdValue: 13_860_000, dex: "Uniswap V3",
    significance: "institution", timestamp: now - 8 * 60_000,
  },
  {
    id: "wa-2", walletLabel: "Whale 0xdead", walletAddress: "0xdead...beef", type: "accumulate", chain: "ethereum",
    token: "BTC", amount: "340 WBTC", usdValue: 28_560_000,
    significance: "whale", timestamp: now - 22 * 60_000,
  },
  {
    id: "wa-3", walletLabel: "Paradigm Fund", walletAddress: "7vfCX...qR9m", type: "deposit", chain: "solana",
    token: "SOL", amount: "185,000 SOL", usdValue: 25_900_000, dex: "Marinade Finance",
    significance: "fund", timestamp: now - 45 * 60_000,
  },
  {
    id: "wa-4", walletLabel: "Smart Money Alpha", walletAddress: "0x4a8B...cD12", type: "swap", chain: "base",
    token: "USDC", amount: "$2.4M USDC -> ETH", usdValue: 2_400_000, dex: "Aerodrome",
    significance: "smart_money", timestamp: now - 1.2 * 3600_000,
  },
  {
    id: "wa-5", walletLabel: "Galaxy Digital", walletAddress: "0x7F3e...8a1B", type: "transfer", chain: "ethereum",
    token: "ETH", amount: "8,500 ETH", usdValue: 28_050_000, to: "Coinbase Prime",
    significance: "institution", timestamp: now - 2.5 * 3600_000,
  },
  {
    id: "wa-6", walletLabel: "Sui Foundation", walletAddress: "0x82a1...f4e2", type: "distribute", chain: "sui",
    token: "SUI", amount: "12M SUI", usdValue: 14_400_000,
    significance: "notable", timestamp: now - 3 * 3600_000,
  },
  {
    id: "wa-7", walletLabel: "DWF Labs", walletAddress: "0xB5c2...9D4f", type: "withdraw", chain: "ethereum",
    token: "ETH", amount: "3,200 ETH", usdValue: 10_560_000, from: "Binance",
    significance: "fund", timestamp: now - 4.5 * 3600_000,
  },
  {
    id: "wa-8", walletLabel: "Wintermute", walletAddress: "0x00...4fDE", type: "swap", chain: "base",
    token: "USDC", amount: "$5.8M USDC -> WETH", usdValue: 5_800_000, dex: "Uniswap V3",
    significance: "institution", timestamp: now - 5 * 3600_000,
  },
  {
    id: "wa-9", walletLabel: "Whale 3pUz", walletAddress: "3pUz...Ym4k", type: "accumulate", chain: "solana",
    token: "SOL", amount: "420,000 SOL", usdValue: 58_800_000,
    significance: "whale", timestamp: now - 6 * 3600_000,
  },
  {
    id: "wa-10", walletLabel: "Monad Early Backer", walletAddress: "0xAe12...7Bc3", type: "transfer", chain: "monad",
    token: "MON", amount: "2.5M MON", usdValue: 8_750_000, to: "0xF1a2...3b4C",
    significance: "smart_money", timestamp: now - 8 * 3600_000,
  },
];

const trackedWallets: TrackedWallet[] = [
  { address: "0x9B5e...4F2a", label: "Jump Trading", chain: "base", category: "institution", pnl30d: "+$4.2M", winRate: 78, lastActive: now - 8 * 60_000 },
  { address: "0xdead...beef", label: "Whale 0xdead", chain: "ethereum", category: "whale", pnl30d: "+$12.8M", winRate: 72, lastActive: now - 22 * 60_000 },
  { address: "7vfCX...qR9m", label: "Paradigm Fund", chain: "solana", category: "fund", pnl30d: "+$8.4M", winRate: 81, lastActive: now - 45 * 60_000 },
  { address: "0x4a8B...cD12", label: "Smart Money Alpha", chain: "base", category: "smart_money", pnl30d: "+$1.6M", winRate: 68, lastActive: now - 1.2 * 3600_000 },
  { address: "0x7F3e...8a1B", label: "Galaxy Digital", chain: "ethereum", category: "institution", pnl30d: "+$6.1M", winRate: 74, lastActive: now - 2.5 * 3600_000 },
  { address: "0x82a1...f4e2", label: "Sui Foundation", chain: "sui", category: "notable", pnl30d: "+$2.8M", winRate: 65, lastActive: now - 3 * 3600_000 },
  { address: "0xB5c2...9D4f", label: "DWF Labs", chain: "ethereum", category: "fund", pnl30d: "+$3.9M", winRate: 70, lastActive: now - 4.5 * 3600_000 },
  { address: "0x00...4fDE", label: "Wintermute", chain: "base", category: "institution", pnl30d: "+$5.4M", winRate: 76, lastActive: now - 5 * 3600_000 },
];

// ── Macro Strip ───────────────────────────────────────────────────────

function MacroStrip() {
  return (
    <div className="flex gap-3 overflow-x-auto" style={{ paddingBottom: 2 }}>
      {macroSnapshot.map((m) => (
        <Panel key={m.label} className="flex-shrink-0 px-4 py-2.5" style={{ minWidth: 120 }}>
          <div className="flex items-center justify-between gap-3">
            <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>{m.label}</span>
            <span className={V} style={{ color: m.trend === "up" ? "var(--accent-green)" : m.trend === "down" ? "var(--accent-red)" : "var(--text-primary)", fontSize: 10 }}>
              {m.change}
            </span>
          </div>
          <span className={V} style={{ color: "var(--text-primary)", fontSize: 14, display: "block", marginTop: 2 }}>
            {m.value}
          </span>
        </Panel>
      ))}
    </div>
  );
}

// ── Economic Calendar ─────────────────────────────────────────────────

function impactColor(impact: string) {
  return impact === "high" ? "red" : impact === "medium" ? "yellow" : "default";
}

function EventRow({ event }: { event: EconomicEvent }) {
  const isPast = event.actual !== null;
  return (
    <div
      className="flex items-center gap-4 px-4 py-2.5"
      style={{
        borderBottom: "1px solid var(--border)",
        opacity: isPast ? 0.6 : 1,
      }}
    >
      <span className={V} style={{ color: "var(--text-muted)", width: 48, flexShrink: 0, fontSize: 10 }}>
        {event.time.split(" ")[1]}
      </span>
      <Badge variant={impactColor(event.impact)}>
        {event.impact.toUpperCase()}
      </Badge>
      <Badge variant="default">{event.currency}</Badge>
      <span className={B} style={{ color: "var(--text-primary)", flex: 1 }}>
        {event.event}
      </span>
      <div className="flex gap-4" style={{ flexShrink: 0 }}>
        <div className="flex flex-col items-end gap-0">
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 8 }}>FORECAST</span>
          <span className={V} style={{ color: "var(--text-secondary)", fontSize: 11 }}>{event.forecast}</span>
        </div>
        <div className="flex flex-col items-end gap-0">
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 8 }}>PREVIOUS</span>
          <span className={V} style={{ color: "var(--text-muted)", fontSize: 11 }}>{event.previous}</span>
        </div>
        <div className="flex flex-col items-end gap-0" style={{ width: 52 }}>
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 8 }}>ACTUAL</span>
          <span className={V} style={{ color: event.actual ? (parseFloat(event.actual) >= parseFloat(event.forecast) ? "var(--accent-green)" : "var(--accent-red)") : "var(--text-muted)", fontSize: 11 }}>
            {event.actual ?? "—"}
          </span>
        </div>
      </div>
    </div>
  );
}

// ── Sentiment Feed ────────────────────────────────────────────────────

function sourceIcon(src: string) {
  if (src === "twitter") return "X";
  if (src === "news") return "N";
  return "T";
}

function AlertCard({ alert }: { alert: SentimentAlert }) {
  return (
    <Panel className="p-4">
      <div className="flex items-center gap-2 mb-2">
        <div
          style={{
            width: 22, height: 22, borderRadius: "var(--radius-xs)",
            background: "var(--bg-elevated)", display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 10, fontWeight: 700, color: "var(--text-muted)",
          }}
        >
          {sourceIcon(alert.source)}
        </div>
        <Badge variant={alert.sentiment === "bullish" ? "green" : alert.sentiment === "bearish" ? "red" : "default"}>
          {alert.sentiment.toUpperCase()}
        </Badge>
        {alert.urgency !== "normal" && (
          <Badge variant={alert.urgency === "critical" ? "red" : "yellow"}>
            {alert.urgency.toUpperCase()}
          </Badge>
        )}
        <span className={B} style={{ color: "var(--text-muted)", marginLeft: "auto", fontSize: 10 }}>
          {formatTimeAgo(alert.timestamp)}
        </span>
      </div>
      <p className={B} style={{ color: "var(--text-secondary)", lineHeight: 1.5, margin: "0 0 8px 0" }}>
        {alert.content}
      </p>
      <div className="flex gap-1.5">
        {alert.instruments.map((inst) => (
          <span
            key={inst}
            className={V}
            style={{
              fontSize: 9,
              padding: "2px 6px",
              background: "var(--bg-elevated)",
              borderRadius: "var(--radius-xs)",
              color: "var(--text-muted)",
            }}
          >
            {inst.replace("_", "/")}
          </span>
        ))}
      </div>
    </Panel>
  );
}

// ── Wallet Tracker ────────────────────────────────────────────────────

const CHAIN_COLORS: Record<string, string> = {
  base: "var(--accent-blue)",
  sui: "#06b6d4",
  solana: "#9945FF",
  monad: "var(--accent-green)",
  ethereum: "#627eea",
  cosmos: "#6f7390",
  tron: "#ff0013",
  ton: "#0098ea",
  xrpl: "#23292f",
  bitcoin: "#f7931a",
  filecoin: "#0090ff",
};

const EXPLORER_URLS: Record<string, string> = {
  base: "https://basescan.org",
  sui: "https://suiscan.xyz",
  solana: "https://solscan.io",
  monad: "https://explorer.monad.xyz",
  ethereum: "https://etherscan.io",
  cosmos: "https://www.mintscan.io/cosmos",
  tron: "https://tronscan.org",
  ton: "https://tonscan.org",
  xrpl: "https://xrpscan.com",
  bitcoin: "https://blockstream.info",
  filecoin: "https://filfox.info",
};

const EXPLORER_NAMES: Record<string, string> = {
  base: "BaseScan",
  sui: "SuiScan",
  solana: "Solscan",
  monad: "Monad Explorer",
  ethereum: "Etherscan",
  cosmos: "Mintscan",
  tron: "TronScan",
  ton: "TonScan",
  xrpl: "XRPScan",
  bitcoin: "Blockstream",
  filecoin: "Filfox",
};

const TYPE_LABELS: Record<string, { label: string; color: string }> = {
  transfer: { label: "TRANSFER", color: "var(--text-secondary)" },
  swap: { label: "SWAP", color: "var(--accent-blue)" },
  deposit: { label: "DEPOSIT", color: "var(--accent-green)" },
  withdraw: { label: "WITHDRAW", color: "var(--accent-yellow)" },
  accumulate: { label: "ACCUMULATE", color: "var(--accent-green)" },
  distribute: { label: "DISTRIBUTE", color: "var(--accent-red)" },
};

const SIG_LABELS: Record<string, { label: string; color: string }> = {
  whale: { label: "WHALE", color: "var(--accent-blue)" },
  smart_money: { label: "SMART MONEY", color: "var(--accent-green)" },
  institution: { label: "INSTITUTION", color: "var(--accent-yellow)" },
  fund: { label: "FUND", color: "#9945FF" },
  notable: { label: "NOTABLE", color: "var(--text-secondary)" },
};

function formatUsd(val: number): string {
  if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) return `$${(val / 1_000).toFixed(0)}K`;
  return `$${val}`;
}

function WalletActivityRow({ activity, expanded, onToggle }: { activity: WalletActivity; expanded: boolean; onToggle: () => void }) {
  const typeInfo = TYPE_LABELS[activity.type] ?? TYPE_LABELS.transfer;
  const sigInfo = SIG_LABELS[activity.significance] ?? SIG_LABELS.notable;

  return (
    <div style={{ borderBottom: "1px solid var(--border)" }}>
      <div
        className="flex items-center gap-3 px-4 py-3 cursor-pointer"
        style={{ transition: "background 150ms ease" }}
        onClick={onToggle}
        onMouseEnter={(e) => { e.currentTarget.style.background = "var(--bg-hover)"; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
      >
        {/* Chain dot */}
        <div style={{ width: 8, height: 8, borderRadius: "50%", background: CHAIN_COLORS[activity.chain] ?? "var(--text-muted)", flexShrink: 0 }} />

        {/* Wallet + type */}
        <div className="flex flex-col gap-0.5" style={{ minWidth: 130 }}>
          <span className={V} style={{ color: "var(--text-primary)", fontSize: 12 }}>{activity.walletLabel}</span>
          <span className={B} style={{ color: "var(--text-muted)", fontSize: 9 }}>{activity.walletAddress}</span>
        </div>

        {/* Action badge */}
        <span
          className={L}
          style={{
            fontSize: 8,
            padding: "2px 6px",
            borderRadius: "var(--radius-xs)",
            background: "var(--bg-elevated)",
            color: typeInfo.color,
            flexShrink: 0,
          }}
        >
          {typeInfo.label}
        </span>

        {/* Details */}
        <div className="flex flex-col gap-0.5" style={{ flex: 1 }}>
          <span className={V} style={{ color: "var(--text-primary)", fontSize: 12 }}>
            {activity.amount}
          </span>
          <span className={B} style={{ color: "var(--text-muted)", fontSize: 10 }}>
            {activity.dex ? `via ${activity.dex}` : activity.from ? `from ${activity.from}` : activity.to ? `to ${activity.to}` : activity.chain.charAt(0).toUpperCase() + activity.chain.slice(1)}
          </span>
        </div>

        {/* USD Value */}
        <span className={V} style={{ color: "var(--text-primary)", fontSize: 12, flexShrink: 0 }}>
          {formatUsd(activity.usdValue)}
        </span>

        {/* Significance */}
        <span
          className={L}
          style={{
            fontSize: 8,
            padding: "2px 6px",
            borderRadius: "var(--radius-xs)",
            border: `1px solid ${sigInfo.color}`,
            color: sigInfo.color,
            flexShrink: 0,
            opacity: 0.8,
          }}
        >
          {sigInfo.label}
        </span>

        {/* Time */}
        <span className={B} style={{ color: "var(--text-muted)", fontSize: 10, flexShrink: 0, width: 52, textAlign: "right" }}>
          {formatTimeAgo(activity.timestamp)}
        </span>

        {/* Expand indicator */}
        <span style={{ color: "var(--text-muted)", fontSize: 10, flexShrink: 0, transition: "transform 150ms ease", transform: expanded ? "rotate(180deg)" : "rotate(0)" }}>
          ▾
        </span>
      </div>

      {/* Expanded detail */}
      {expanded && (
        <div
          className="px-4 pb-3"
          style={{ paddingLeft: 26, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}
        >
          <div className="flex flex-col gap-0.5">
            <span className={L} style={{ color: "var(--text-muted)", fontSize: 8 }}>CHAIN</span>
            <div className="flex items-center gap-1.5">
              <div style={{ width: 6, height: 6, borderRadius: "50%", background: CHAIN_COLORS[activity.chain] }} />
              <span className={V} style={{ fontSize: 11 }}>{activity.chain.charAt(0).toUpperCase() + activity.chain.slice(1)}</span>
            </div>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className={L} style={{ color: "var(--text-muted)", fontSize: 8 }}>TOKEN</span>
            <span className={V} style={{ fontSize: 11 }}>{activity.token}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className={L} style={{ color: "var(--text-muted)", fontSize: 8 }}>USD VALUE</span>
            <span className={V} style={{ fontSize: 11 }}>${activity.usdValue.toLocaleString()}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className={L} style={{ color: "var(--text-muted)", fontSize: 8 }}>
              {activity.type === "swap" ? "DEX" : activity.type === "deposit" ? "PROTOCOL" : activity.type === "withdraw" ? "SOURCE" : "TYPE"}
            </span>
            <span className={V} style={{ fontSize: 11 }}>
              {activity.dex ?? activity.from ?? activity.to ?? typeInfo.label}
            </span>
          </div>
          <div className="flex flex-col gap-0.5" style={{ gridColumn: "span 2" }}>
            <span className={L} style={{ color: "var(--text-muted)", fontSize: 8 }}>WALLET ADDRESS</span>
            <span className={B} style={{ color: "var(--text-secondary)", fontSize: 10, fontFamily: "monospace" }}>{activity.walletAddress}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className={L} style={{ color: "var(--text-muted)", fontSize: 8 }}>SIGNIFICANCE</span>
            <span className={V} style={{ color: sigInfo.color, fontSize: 11 }}>{sigInfo.label}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className={L} style={{ color: "var(--text-muted)", fontSize: 8 }}>TIMESTAMP</span>
            <span className={B} style={{ color: "var(--text-secondary)", fontSize: 10 }}>
              {new Date(activity.timestamp).toLocaleString()}
            </span>
          </div>
          {/* Block explorer link */}
          <div className="flex flex-col gap-0.5" style={{ gridColumn: "span 4", marginTop: 4 }}>
            <a
              href={EXPLORER_URLS[activity.chain] ?? "#"}
              target="_blank"
              rel="noopener noreferrer"
              className={L}
              style={{
                color: "var(--accent-blue)",
                fontSize: 10,
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
              }}
              onMouseEnter={(e) => { e.currentTarget.style.textDecoration = "underline"; }}
              onMouseLeave={(e) => { e.currentTarget.style.textDecoration = "none"; }}
            >
              View on {EXPLORER_NAMES[activity.chain] ?? "Explorer"} &#8599;
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

function TrackedWalletCard({ wallet }: { wallet: TrackedWallet }) {
  const catInfo = SIG_LABELS[wallet.category] ?? SIG_LABELS.notable;
  return (
    <div
      className="flex items-center gap-3 px-3 py-2.5"
      style={{
        background: "var(--bg-elevated)",
        borderRadius: "var(--radius-xs)",
      }}
    >
      <div style={{ width: 8, height: 8, borderRadius: "50%", background: CHAIN_COLORS[wallet.chain] ?? "var(--text-muted)", flexShrink: 0 }} />
      <div className="flex flex-col gap-0.5" style={{ flex: 1 }}>
        <span className={V} style={{ color: "var(--text-primary)", fontSize: 11 }}>{wallet.label}</span>
        <span className={B} style={{ color: "var(--text-muted)", fontSize: 9 }}>{wallet.address}</span>
      </div>
      <span className={L} style={{ fontSize: 8, color: catInfo.color }}>{catInfo.label}</span>
      <div className="flex flex-col items-end gap-0">
        <span className={V} style={{ color: "var(--accent-green)", fontSize: 10 }}>{wallet.pnl30d}</span>
        <span className={B} style={{ color: "var(--text-muted)", fontSize: 9 }}>{wallet.winRate}% WR</span>
      </div>
    </div>
  );
}

function WalletTracker() {
  const [chainFilter, setChainFilter] = useState<string>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filteredActivity = useMemo(() => {
    if (chainFilter === "all") return walletActivity;
    return walletActivity.filter((a) => a.chain === chainFilter);
  }, [chainFilter]);

  const totalVolume = walletActivity.reduce((sum, a) => sum + a.usdValue, 0);
  const whaleCount = walletActivity.filter((a) => a.significance === "whale" || a.significance === "institution").length;

  return (
    <div className="flex flex-col gap-4" style={{ flex: 1, minHeight: 0 }}>
      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        <StatCard label="Tracked Wallets" value={String(trackedWallets.length)} />
        <StatCard label="24h Activity" value={String(walletActivity.length)} />
        <StatCard label="24h Volume" value={formatUsd(totalVolume)} />
        <StatCard label="Whale Moves" value={String(whaleCount)} trend="up" />
      </div>

      <div className="grid gap-4" style={{ gridTemplateColumns: "1fr 280px", flex: 1, minHeight: 0 }}>
        {/* Activity Feed */}
        <Panel style={{ display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: "1px solid var(--border)" }}>
            <span className={L} style={{ color: "var(--text-muted)" }}>ACTIVITY FEED</span>
            <div className="flex items-center gap-1" style={{ background: "var(--bg-elevated)", borderRadius: "var(--radius-xs)", padding: 2 }}>
              {["all", "base", "sui", "solana", "monad", "cosmos", "tron", "ton", "xrpl", "bitcoin", "filecoin", "ethereum"].map((c) => (
                <PillButton
                  key={c}
                  variant="range"
                  active={chainFilter === c}
                  label={c === "all" ? "All" : c.charAt(0).toUpperCase() + c.slice(1)}
                  onClick={() => setChainFilter(c)}
                />
              ))}
            </div>
          </div>
          <div style={{ flex: 1, overflow: "auto" }}>
            {filteredActivity.length > 0 ? (
              filteredActivity.map((a) => (
                <WalletActivityRow
                  key={a.id}
                  activity={a}
                  expanded={expandedId === a.id}
                  onToggle={() => setExpandedId(expandedId === a.id ? null : a.id)}
                />
              ))
            ) : (
              <div className="flex items-center justify-center h-full">
                <span className={B} style={{ color: "var(--text-muted)" }}>No activity on this chain</span>
              </div>
            )}
          </div>
          <div className="px-4 py-2" style={{ borderTop: "1px solid var(--border)" }}>
            <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>
              Sources: Nansen &middot; Arkham &middot; DeBank &middot; On-chain indexers
            </span>
          </div>
        </Panel>

        {/* Tracked Wallets sidebar */}
        <Panel style={{ display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div className="px-4 py-3" style={{ borderBottom: "1px solid var(--border)" }}>
            <span className={L} style={{ color: "var(--text-muted)" }}>TRACKED WALLETS</span>
          </div>
          <div className="flex flex-col gap-2 p-3" style={{ flex: 1, overflow: "auto" }}>
            {trackedWallets.map((w) => (
              <TrackedWalletCard key={w.address} wallet={w} />
            ))}
          </div>
          <div className="px-4 py-2" style={{ borderTop: "1px solid var(--border)" }}>
            <button
              className="heading"
              style={{
                width: "100%",
                padding: 6,
                background: "transparent",
                border: "1px dashed var(--border-light)",
                borderRadius: "var(--radius-xs)",
                color: "var(--text-muted)",
                fontSize: 9,
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                cursor: "pointer",
              }}
            >
              + Track Wallet
            </button>
          </div>
        </Panel>
      </div>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────

type PageTab = "market" | "wallet";
type CalendarFilter = "all" | "high" | "upcoming";

export default function NewsPage() {
  const [activeTab, setActiveTab] = useState<PageTab>("market");
  const [calendarFilter, setCalendarFilter] = useState<CalendarFilter>("all");
  const [sentimentFilter, setSentimentFilter] = useState<"all" | "bullish" | "bearish">("all");

  const filteredEvents = economicEvents.filter((e) => {
    if (calendarFilter === "high") return e.impact === "high";
    if (calendarFilter === "upcoming") return e.actual === null;
    return true;
  });

  const filteredAlerts = sentimentAlerts.filter((a) => {
    if (sentimentFilter === "all") return true;
    return a.sentiment === sentimentFilter;
  });

  const criticalCount = sentimentAlerts.filter((a) => a.urgency === "critical").length;
  const highImpactCount = economicEvents.filter((e) => e.impact === "high" && !e.actual).length;

  return (
    <div className="flex flex-col gap-4 h-full overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <SectionLabel className="mb-0">News & Sentiment</SectionLabel>
        <div className="flex items-center gap-2">
          {criticalCount > 0 && <Badge variant="red">{criticalCount} Critical</Badge>}
          {highImpactCount > 0 && <Badge variant="yellow">{highImpactCount} High-Impact Upcoming</Badge>}
        </div>
      </div>

      {/* Macro Snapshot */}
      <MacroStrip />

      {/* Tab switcher */}
      <div
        className="flex items-center gap-1"
        style={{
          background: "var(--bg-elevated)",
          borderRadius: "var(--radius-sm)",
          padding: 2,
          alignSelf: "flex-start",
        }}
      >
        <PillButton variant="tab" active={activeTab === "market"} label="Calendar & Sentiment" onClick={() => setActiveTab("market")} />
        <PillButton variant="tab" active={activeTab === "wallet"} label="Wallet Tracker" onClick={() => setActiveTab("wallet")} />
      </div>

      {/* Tab content */}
      {activeTab === "market" ? (
        <div className="grid gap-4" style={{ gridTemplateColumns: "1fr 1fr", flex: 1, minHeight: 0 }}>
          {/* Economic Calendar */}
          <Panel style={{ display: "flex", flexDirection: "column", overflow: "hidden" }}>
            <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: "1px solid var(--border)" }}>
              <span className={L} style={{ color: "var(--text-muted)" }}>ECONOMIC CALENDAR</span>
              <div className="flex items-center gap-1" style={{ background: "var(--bg-elevated)", borderRadius: "var(--radius-xs)", padding: 2 }}>
                <PillButton variant="range" active={calendarFilter === "all"} label="All" onClick={() => setCalendarFilter("all")} />
                <PillButton variant="range" active={calendarFilter === "high"} label="High" onClick={() => setCalendarFilter("high")} />
                <PillButton variant="range" active={calendarFilter === "upcoming"} label="Upcoming" onClick={() => setCalendarFilter("upcoming")} />
              </div>
            </div>
            <div style={{ flex: 1, overflow: "auto" }}>
              {filteredEvents.length > 0 ? (
                filteredEvents.map((event) => <EventRow key={event.id} event={event} />)
              ) : (
                <div className="flex items-center justify-center h-full">
                  <span className={B} style={{ color: "var(--text-muted)" }}>No events match filter</span>
                </div>
              )}
            </div>
            <div className="px-4 py-2" style={{ borderTop: "1px solid var(--border)" }}>
              <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>
                Data: SA Sentinel &middot; FRED &middot; ForexFactory
              </span>
            </div>
          </Panel>

          {/* Sentiment Feed */}
          <Panel style={{ display: "flex", flexDirection: "column", overflow: "hidden" }}>
            <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: "1px solid var(--border)" }}>
              <span className={L} style={{ color: "var(--text-muted)" }}>SENTIMENT FEED</span>
              <div className="flex items-center gap-1" style={{ background: "var(--bg-elevated)", borderRadius: "var(--radius-xs)", padding: 2 }}>
                <PillButton variant="range" active={sentimentFilter === "all"} label="All" onClick={() => setSentimentFilter("all")} />
                <PillButton variant="range" active={sentimentFilter === "bullish"} label="Bull" onClick={() => setSentimentFilter("bullish")} />
                <PillButton variant="range" active={sentimentFilter === "bearish"} label="Bear" onClick={() => setSentimentFilter("bearish")} />
              </div>
            </div>
            <div className="flex flex-col gap-3 p-3" style={{ flex: 1, overflow: "auto" }}>
              {filteredAlerts.length > 0 ? (
                filteredAlerts.map((alert) => <AlertCard key={alert.id} alert={alert} />)
              ) : (
                <div className="flex items-center justify-center h-full">
                  <span className={B} style={{ color: "var(--text-muted)" }}>No alerts match filter</span>
                </div>
              )}
            </div>
            <div className="px-4 py-2" style={{ borderTop: "1px solid var(--border)" }}>
              <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>
                Sources: Twitter/X Sentinel &middot; Reuters &middot; Bloomberg &middot; Telegram
              </span>
            </div>
          </Panel>
        </div>
      ) : (
        <WalletTracker />
      )}
    </div>
  );
}
