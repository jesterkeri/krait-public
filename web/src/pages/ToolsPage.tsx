import { useState, useMemo } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Cell, ScatterChart, Scatter, ZAxis, LineChart, Line, AreaChart, Area,
} from "recharts";
import { Panel } from "@/components/ui/Panel";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { StatCard } from "@/components/ui/StatCard";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { PillButton } from "@/components/ui/PillButton";
import { InfoTip } from "@/components/ui/InfoTip";
import { V, L, B } from "@/components/ui/typography";
import type { KellyData, RegimeState, VolatilityData, StrategyInfo, InstrumentProfile, CorrelationMatrix, EvDataPoint, LeadLagPair } from "@/types/dashboard";

// ── Tab types ─────────────────────────────────────────────────────────

type ToolTab = "instrument" | "correlation" | "regime" | "volatility" | "kelly" | "ev" | "lead-lag" | "strategies";

const TABS: { key: ToolTab; label: string }[] = [
  { key: "instrument", label: "Instrument" },
  { key: "correlation", label: "Correlation" },
  { key: "regime", label: "Regime" },
  { key: "volatility", label: "Volatility" },
  { key: "kelly", label: "Kelly" },
  { key: "ev", label: "EV" },
  { key: "lead-lag", label: "Lead-Lag" },
  { key: "strategies", label: "Strategies" },
];


// ── 1. Correlation Matrix ─────────────────────────────────────────────

// ── 0. Instrument Analysis ────────────────────────────────────────────

function InstrumentTool() {
  const instrumentProfiles: InstrumentProfile[] = [
    {
      instrument: "EUR_USD",
      sharpe: 2.34, sortino: 3.12, maxDrawdown: 4.8, winRate: 68.2, trades: 142, avgRr: 2.1, profitFactor: 2.18,
      baseKelly: 8.4, volScaled: 6.2, portfolioScaled: 5.1, regimeScaled: 5.1, finalSize: 4.8,
      evPassed: true, ev: 0.38, pWin: 0.68, avgWin: 1.8, avgLoss: 1.0,
      regime: "trending", regimeConfidence: 82, regimeSince: "2026-03-18", regimeMultiplier: 1.0,
      ewmaVol: 6.8, avg30dVol: 7.2, volScaleFactor: 1.06, volSparkline: [7.1, 6.9, 7.3, 7.0, 6.5, 6.8, 7.4, 7.1, 6.6, 6.8, 7.0, 6.9, 6.7, 6.8],
      correlations: [
        { instrument: "GBP_USD", value: 0.82 }, { instrument: "BTC_USD", value: -0.15 },
        { instrument: "XAU_USD", value: 0.34 }, { instrument: "ETH_USD", value: -0.08 },
      ],
      correlationBreakdown: { instrument: "GBP_USD", recent: 0.74, baseline: 0.82, broken: false },
      confluence: {
        score: 0.78,
        layers: [
          { name: "ICT Structure", weight: 0.25, score: 0.85 }, { name: "HTF Bias", weight: 0.20, score: 0.90 },
          { name: "S/D Zone", weight: 0.15, score: 0.72 }, { name: "FVG", weight: 0.10, score: 0.65 },
          { name: "Liquidity", weight: 0.10, score: 0.80 }, { name: "Session", weight: 0.10, score: 0.75 },
          { name: "ML Signal", weight: 0.10, score: 0.68 },
        ],
        sizeMultiplier: 1.2,
      },
      portfolioWeight: 6.2, sectorWeight: 18.4, portfolioVol: 11.3, targetVol: 14.0, concentrationWarning: null,
      deflatedSharpe: 1.98, currentDrawdown: 2.1, drawdownScaleFactor: 0.96,
      sessionPerformance: [
        { session: "London", trades: 58, winRate: 72.4, pnl: "+$1,842" },
        { session: "New York", trades: 49, winRate: 65.3, pnl: "+$1,204" },
        { session: "London-NY Overlap", trades: 28, winRate: 75.0, pnl: "+$986" },
        { session: "Asian", trades: 7, winRate: 42.9, pnl: "-$128" },
      ],
      recentTrades: [
        { dir: "LONG", entry: "1.0842", exit: "1.0891", rr: "+2.3R", grade: "A+", strategy: "S22-OB-FVG", time: "2h ago" },
        { dir: "SHORT", entry: "1.0918", exit: "1.0876", rr: "+1.8R", grade: "A", strategy: "S24-Liquidity", time: "6h ago" },
        { dir: "LONG", entry: "1.0795", exit: "1.0768", rr: "-1.0R", grade: "A", strategy: "S23-Breaker", time: "1d ago" },
        { dir: "SHORT", entry: "1.0952", exit: "1.0901", rr: "+2.6R", grade: "A+", strategy: "S22-OB-FVG", time: "1d ago" },
        { dir: "LONG", entry: "1.0810", exit: "1.0853", rr: "+1.9R", grade: "A", strategy: "S25-Silver-Bullet", time: "2d ago" },
      ],
    },
    {
      instrument: "GBP_USD",
      sharpe: 1.87, sortino: 2.45, maxDrawdown: 6.1, winRate: 63.8, trades: 98, avgRr: 1.9, profitFactor: 1.82,
      baseKelly: 7.1, volScaled: 5.4, portfolioScaled: 4.6, regimeScaled: 3.2, finalSize: 3.0,
      evPassed: true, ev: 0.24, pWin: 0.64, avgWin: 1.7, avgLoss: 1.0,
      regime: "ranging", regimeConfidence: 71, regimeSince: "2026-03-25", regimeMultiplier: 0.7,
      ewmaVol: 8.9, avg30dVol: 8.1, volScaleFactor: 0.91, volSparkline: [8.0, 8.2, 8.5, 8.1, 8.8, 9.2, 8.7, 9.0, 8.6, 8.9, 9.1, 8.8, 8.5, 8.9],
      correlations: [
        { instrument: "EUR_USD", value: 0.82 }, { instrument: "BTC_USD", value: -0.12 },
        { instrument: "XAU_USD", value: 0.28 }, { instrument: "ETH_USD", value: -0.05 },
      ],
      correlationBreakdown: { instrument: "EUR_USD", recent: 0.74, baseline: 0.82, broken: false },
      confluence: {
        score: 0.62,
        layers: [
          { name: "ICT Structure", weight: 0.25, score: 0.68 }, { name: "HTF Bias", weight: 0.20, score: 0.55 },
          { name: "S/D Zone", weight: 0.15, score: 0.60 }, { name: "FVG", weight: 0.10, score: 0.58 },
          { name: "Liquidity", weight: 0.10, score: 0.72 }, { name: "Session", weight: 0.10, score: 0.65 },
          { name: "ML Signal", weight: 0.10, score: 0.55 },
        ],
        sizeMultiplier: 0.9,
      },
      portfolioWeight: 4.8, sectorWeight: 18.4, portfolioVol: 11.3, targetVol: 14.0, concentrationWarning: null,
      deflatedSharpe: 1.52, currentDrawdown: 3.4, drawdownScaleFactor: 0.93,
      sessionPerformance: [
        { session: "London", trades: 42, winRate: 69.0, pnl: "+$1,105" },
        { session: "New York", trades: 34, winRate: 61.8, pnl: "+$684" },
        { session: "London-NY Overlap", trades: 18, winRate: 66.7, pnl: "+$412" },
        { session: "Asian", trades: 4, winRate: 25.0, pnl: "-$95" },
      ],
      recentTrades: [
        { dir: "SHORT", entry: "1.2948", exit: "1.2901", rr: "+1.9R", grade: "A", strategy: "S22-OB-FVG", time: "4h ago" },
        { dir: "LONG", entry: "1.2876", exit: "1.2854", rr: "-1.0R", grade: "A", strategy: "S24-Liquidity", time: "1d ago" },
        { dir: "SHORT", entry: "1.2991", exit: "1.2942", rr: "+2.1R", grade: "A+", strategy: "S25-Silver-Bullet", time: "2d ago" },
      ],
    },
    {
      instrument: "BTC_USD",
      sharpe: 1.62, sortino: 2.18, maxDrawdown: 8.9, winRate: 61.4, trades: 187, avgRr: 2.4, profitFactor: 1.94,
      baseKelly: 9.8, volScaled: 5.8, portfolioScaled: 4.2, regimeScaled: 4.2, finalSize: 3.9,
      evPassed: true, ev: 0.52, pWin: 0.61, avgWin: 2.2, avgLoss: 1.0,
      regime: "trending", regimeConfidence: 76, regimeSince: "2026-03-12", regimeMultiplier: 1.0,
      ewmaVol: 42.1, avg30dVol: 38.5, volScaleFactor: 0.91, volSparkline: [36.2, 38.1, 40.5, 39.2, 41.8, 43.0, 42.4, 41.1, 40.8, 42.1, 43.5, 42.0, 41.6, 42.1],
      correlations: [
        { instrument: "ETH_USD", value: 0.89 }, { instrument: "SOL_USD", value: 0.74 },
        { instrument: "EUR_USD", value: -0.15 }, { instrument: "XAU_USD", value: 0.21 },
      ],
      correlationBreakdown: { instrument: "ETH_USD", recent: 0.81, baseline: 0.89, broken: false },
      confluence: {
        score: 0.71,
        layers: [
          { name: "ICT Structure", weight: 0.25, score: 0.74 }, { name: "HTF Bias", weight: 0.20, score: 0.82 },
          { name: "S/D Zone", weight: 0.15, score: 0.68 }, { name: "FVG", weight: 0.10, score: 0.62 },
          { name: "Liquidity", weight: 0.10, score: 0.70 }, { name: "Session", weight: 0.10, score: 0.65 },
          { name: "ML Signal", weight: 0.10, score: 0.72 },
        ],
        sizeMultiplier: 1.1,
      },
      portfolioWeight: 7.8, sectorWeight: 22.1, portfolioVol: 11.3, targetVol: 14.0, concentrationWarning: null,
      deflatedSharpe: 1.38, currentDrawdown: 4.2, drawdownScaleFactor: 0.91,
      sessionPerformance: [
        { session: "US Session", trades: 72, winRate: 65.3, pnl: "+$4,218" },
        { session: "EU Session", trades: 61, winRate: 59.0, pnl: "+$2,105" },
        { session: "Asia Session", trades: 54, winRate: 59.3, pnl: "+$1,842" },
      ],
      recentTrades: [
        { dir: "LONG", entry: "84,250", exit: "85,180", rr: "+2.8R", grade: "A+", strategy: "S1-Spot-Trend", time: "1h ago" },
        { dir: "SHORT", entry: "85,420", exit: "84,810", rr: "+1.6R", grade: "A", strategy: "S4-Perps-Swing", time: "5h ago" },
        { dir: "LONG", entry: "83,100", exit: "83,950", rr: "+2.1R", grade: "A", strategy: "S1-Spot-Trend", time: "1d ago" },
        { dir: "LONG", entry: "82,800", exit: "82,450", rr: "-1.0R", grade: "A", strategy: "S6-News-Snap", time: "2d ago" },
      ],
    },
    {
      instrument: "ETH_USD",
      sharpe: 1.45, sortino: 1.92, maxDrawdown: 11.2, winRate: 58.9, trades: 163, avgRr: 2.2, profitFactor: 1.68,
      baseKelly: 8.2, volScaled: 4.6, portfolioScaled: 3.4, regimeScaled: 3.4, finalSize: 3.1,
      evPassed: true, ev: 0.31, pWin: 0.59, avgWin: 2.0, avgLoss: 1.0,
      regime: "trending", regimeConfidence: 69, regimeSince: "2026-03-20", regimeMultiplier: 1.0,
      ewmaVol: 52.8, avg30dVol: 48.3, volScaleFactor: 0.87, volSparkline: [46.1, 48.5, 50.2, 49.1, 51.8, 53.2, 52.0, 51.4, 50.8, 52.1, 53.8, 52.5, 52.0, 52.8],
      correlations: [
        { instrument: "BTC_USD", value: 0.89 }, { instrument: "SOL_USD", value: 0.78 },
        { instrument: "EUR_USD", value: -0.08 }, { instrument: "XAU_USD", value: 0.18 },
      ],
      correlationBreakdown: { instrument: "BTC_USD", recent: 0.81, baseline: 0.89, broken: false },
      confluence: {
        score: 0.65,
        layers: [
          { name: "ICT Structure", weight: 0.25, score: 0.70 }, { name: "HTF Bias", weight: 0.20, score: 0.72 },
          { name: "S/D Zone", weight: 0.15, score: 0.58 }, { name: "FVG", weight: 0.10, score: 0.55 },
          { name: "Liquidity", weight: 0.10, score: 0.68 }, { name: "Session", weight: 0.10, score: 0.60 },
          { name: "ML Signal", weight: 0.10, score: 0.62 },
        ],
        sizeMultiplier: 1.0,
      },
      portfolioWeight: 5.4, sectorWeight: 22.1, portfolioVol: 11.3, targetVol: 14.0, concentrationWarning: null,
      deflatedSharpe: 1.18, currentDrawdown: 5.8, drawdownScaleFactor: 0.88,
      sessionPerformance: [
        { session: "US Session", trades: 64, winRate: 62.5, pnl: "+$2,840" },
        { session: "EU Session", trades: 52, winRate: 57.7, pnl: "+$1,418" },
        { session: "Asia Session", trades: 47, winRate: 55.3, pnl: "+$920" },
      ],
      recentTrades: [
        { dir: "LONG", entry: "3,284", exit: "3,342", rr: "+2.1R", grade: "A", strategy: "S1-Spot-Trend", time: "3h ago" },
        { dir: "SHORT", entry: "3,365", exit: "3,310", rr: "+1.8R", grade: "A+", strategy: "S4-Perps-Swing", time: "8h ago" },
        { dir: "LONG", entry: "3,210", exit: "3,185", rr: "-1.0R", grade: "A", strategy: "S1-Spot-Trend", time: "1d ago" },
      ],
    },
    {
      instrument: "XAU_USD",
      sharpe: 2.61, sortino: 3.48, maxDrawdown: 3.9, winRate: 71.4, trades: 112, avgRr: 2.0, profitFactor: 2.42,
      baseKelly: 9.2, volScaled: 7.1, portfolioScaled: 5.8, regimeScaled: 5.8, finalSize: 5.4,
      evPassed: true, ev: 0.46, pWin: 0.71, avgWin: 1.8, avgLoss: 1.0,
      regime: "trending", regimeConfidence: 88, regimeSince: "2026-03-05", regimeMultiplier: 1.0,
      ewmaVol: 14.2, avg30dVol: 13.8, volScaleFactor: 0.97, volSparkline: [13.5, 13.8, 14.1, 13.9, 14.5, 14.2, 13.8, 14.0, 14.3, 14.1, 13.9, 14.2, 14.0, 14.2],
      correlations: [
        { instrument: "EUR_USD", value: 0.34 }, { instrument: "BTC_USD", value: 0.21 },
        { instrument: "GBP_USD", value: 0.28 }, { instrument: "SOL_USD", value: 0.12 },
      ],
      correlationBreakdown: null,
      confluence: {
        score: 0.84,
        layers: [
          { name: "ICT Structure", weight: 0.25, score: 0.92 }, { name: "HTF Bias", weight: 0.20, score: 0.88 },
          { name: "S/D Zone", weight: 0.15, score: 0.80 }, { name: "FVG", weight: 0.10, score: 0.78 },
          { name: "Liquidity", weight: 0.10, score: 0.82 }, { name: "Session", weight: 0.10, score: 0.80 },
          { name: "ML Signal", weight: 0.10, score: 0.75 },
        ],
        sizeMultiplier: 1.3,
      },
      portfolioWeight: 5.8, sectorWeight: 8.2, portfolioVol: 11.3, targetVol: 14.0, concentrationWarning: null,
      deflatedSharpe: 2.24, currentDrawdown: 1.4, drawdownScaleFactor: 0.98,
      sessionPerformance: [
        { session: "London", trades: 48, winRate: 75.0, pnl: "+$3,240" },
        { session: "New York", trades: 40, winRate: 70.0, pnl: "+$2,580" },
        { session: "London-NY Overlap", trades: 20, winRate: 80.0, pnl: "+$1,820" },
        { session: "Asian", trades: 4, winRate: 50.0, pnl: "+$42" },
      ],
      recentTrades: [
        { dir: "LONG", entry: "2,318", exit: "2,341", rr: "+2.4R", grade: "A+", strategy: "S22-OB-FVG", time: "2h ago" },
        { dir: "LONG", entry: "2,295", exit: "2,322", rr: "+2.8R", grade: "A+", strategy: "S24-Liquidity", time: "8h ago" },
        { dir: "SHORT", entry: "2,348", exit: "2,332", rr: "+1.6R", grade: "A", strategy: "S23-Breaker", time: "1d ago" },
        { dir: "LONG", entry: "2,280", exit: "2,268", rr: "-1.0R", grade: "A", strategy: "S22-OB-FVG", time: "2d ago" },
      ],
    },
    {
      instrument: "SOL_USD",
      sharpe: 1.28, sortino: 1.74, maxDrawdown: 14.6, winRate: 56.2, trades: 128, avgRr: 2.6, profitFactor: 1.58,
      baseKelly: 10.4, volScaled: 4.8, portfolioScaled: 3.2, regimeScaled: 1.6, finalSize: 1.5,
      evPassed: false, ev: -0.08, pWin: 0.56, avgWin: 2.1, avgLoss: 1.0,
      regime: "volatile", regimeConfidence: 78, regimeSince: "2026-03-28", regimeMultiplier: 0.5,
      ewmaVol: 68.4, avg30dVol: 58.2, volScaleFactor: 0.78, volSparkline: [55.2, 58.1, 62.4, 60.8, 64.2, 67.1, 65.8, 66.4, 68.0, 67.2, 69.1, 68.8, 67.5, 68.4],
      correlations: [
        { instrument: "BTC_USD", value: 0.74 }, { instrument: "ETH_USD", value: 0.78 },
        { instrument: "EUR_USD", value: -0.04 }, { instrument: "XAU_USD", value: 0.12 },
      ],
      correlationBreakdown: { instrument: "BTC_USD", recent: 0.58, baseline: 0.74, broken: true },
      confluence: {
        score: 0.48,
        layers: [
          { name: "ICT Structure", weight: 0.25, score: 0.52 }, { name: "HTF Bias", weight: 0.20, score: 0.45 },
          { name: "S/D Zone", weight: 0.15, score: 0.42 }, { name: "FVG", weight: 0.10, score: 0.38 },
          { name: "Liquidity", weight: 0.10, score: 0.55 }, { name: "Session", weight: 0.10, score: 0.50 },
          { name: "ML Signal", weight: 0.10, score: 0.48 },
        ],
        sizeMultiplier: 0.6,
      },
      portfolioWeight: 3.2, sectorWeight: 22.1, portfolioVol: 11.3, targetVol: 14.0, concentrationWarning: "Crypto sector approaching 30% cap",
      deflatedSharpe: 0.94, currentDrawdown: 9.8, drawdownScaleFactor: 0.72,
      sessionPerformance: [
        { session: "US Session", trades: 48, winRate: 58.3, pnl: "+$1,042" },
        { session: "EU Session", trades: 42, winRate: 54.8, pnl: "+$380" },
        { session: "Asia Session", trades: 38, winRate: 55.3, pnl: "+$218" },
      ],
      recentTrades: [
        { dir: "LONG", entry: "142.80", exit: "140.20", rr: "-1.0R", grade: "A", strategy: "S1-Spot-Trend", time: "2h ago" },
        { dir: "SHORT", entry: "145.60", exit: "142.10", rr: "+2.4R", grade: "A+", strategy: "S5-Meme-Snipe", time: "10h ago" },
        { dir: "LONG", entry: "138.40", exit: "141.80", rr: "+1.9R", grade: "A", strategy: "S1-Spot-Trend", time: "1d ago" },
      ],
    },
  ];
  const [selected, setSelected] = useState(instrumentProfiles[0]?.instrument ?? "");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [tradeType, setTradeType] = useState<"intraday" | "swing" | "position">("intraday");
  const profile = instrumentProfiles.find((p) => p.instrument === selected);
  const showSessions = tradeType === "intraday";

  const filtered = search
    ? instrumentProfiles.filter((p) => p.instrument.toLowerCase().includes(search.toLowerCase().replace("/", "_")))
    : instrumentProfiles;

  if (!profile) {
    return (
      <Panel className="p-8" style={{ textAlign: "center" }}>
        <span className={B} style={{ color: "var(--text-muted)" }}>No instrument profiles available</span>
      </Panel>
    );
  }

  const cascadeSteps = [
    { label: "Global Kelly", value: profile.baseKelly },
    { label: "Vol Scaled", value: profile.volScaled },
    { label: "Portfolio", value: profile.portfolioScaled },
    { label: "Regime", value: profile.regimeScaled },
    { label: "Final", value: profile.finalSize },
  ];

  return (
    <div className="flex flex-col gap-4">
      {/* Instrument selector */}
      <div className="flex items-center gap-3">
        <span className={L} style={{ color: "var(--text-muted)" }}>INSTRUMENT:</span>
        <div style={{ position: "relative" }}>
          <button
            onClick={() => { setDropdownOpen((o) => !o); setSearch(""); }}
            className={`${V} cursor-pointer flex items-center gap-2`}
            style={{
              fontSize: 13, padding: "6px 12px", background: "var(--bg-elevated)", color: "var(--text-primary)",
              border: "1px solid var(--border)", borderRadius: "var(--radius-xs)",
            }}
          >
            {selected.replace("_", "/")}
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.5 }}>
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
          {dropdownOpen && (
            <>
              <div style={{ position: "fixed", inset: 0, zIndex: 49 }} onClick={() => setDropdownOpen(false)} />
              <div style={{
                position: "absolute", top: "calc(100% + 4px)", left: 0, zIndex: 50, width: 220,
                background: "var(--bg-surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)",
                overflow: "hidden",
              }}>
                <div style={{ padding: "6px 8px", borderBottom: "1px solid var(--border)" }}>
                  <input
                    autoFocus
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search..."
                    className={B}
                    style={{
                      width: "100%", padding: "4px 8px", background: "var(--bg-elevated)",
                      border: "1px solid var(--border)", borderRadius: "var(--radius-xs)",
                      color: "var(--text-primary)", outline: "none", fontSize: 11,
                    }}
                  />
                </div>
                <div style={{ maxHeight: 260, overflow: "auto" }}>
                  {filtered.map((p) => (
                    <button
                      key={p.instrument}
                      onClick={() => { setSelected(p.instrument); setDropdownOpen(false); }}
                      className={`${V} w-full text-left cursor-pointer flex items-center justify-between`}
                      style={{
                        padding: "6px 12px", fontSize: 12, border: "none",
                        background: p.instrument === selected ? "var(--bg-elevated)" : "transparent",
                        color: p.instrument === selected ? "var(--text-primary)" : "var(--text-secondary)",
                      }}
                      onMouseEnter={(e) => { if (p.instrument !== selected) e.currentTarget.style.background = "var(--bg-hover)"; }}
                      onMouseLeave={(e) => { if (p.instrument !== selected) e.currentTarget.style.background = "transparent"; }}
                    >
                      {p.instrument.replace("_", "/")}
                      <span style={{ fontSize: 9, color: p.evPassed ? "var(--accent-green)" : "var(--accent-red)", opacity: 0.7 }}>
                        {p.sharpe.toFixed(2)}
                      </span>
                    </button>
                  ))}
                  {filtered.length === 0 && (
                    <div className={B} style={{ padding: "12px", color: "var(--text-muted)", textAlign: "center" }}>No matches</div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
        <div className="w-px h-5" style={{ background: "var(--border)" }} />
        <div className="flex items-center gap-1" style={{ background: "var(--bg-elevated)", borderRadius: "var(--radius-xs)", padding: 2 }}>
          {(["intraday", "swing", "position"] as const).map((t) => (
            <PillButton key={t} variant="range" active={tradeType === t} label={t.charAt(0).toUpperCase() + t.slice(1)} onClick={() => setTradeType(t)} />
          ))}
        </div>
        <InfoTip text="Trade type changes which quant metrics are relevant. Intraday = session-aware sizing. Swing = regime & correlation focused. Position = macro & portfolio-level risk." />
        <Badge variant={profile.evPassed ? "green" : "red"}>
          EV {profile.evPassed ? "PASSED" : "FAILED"}
        </Badge>
        <Badge variant={profile.regime === "trending" ? "green" : profile.regime === "ranging" ? "yellow" : "red"}>
          {profile.regime.toUpperCase()}
        </Badge>
      </div>

      {/* Stats row */}
      <div className="flex items-center gap-1.5 mb-1">
        <span className={L} style={{ color: "var(--text-muted)" }}>PERFORMANCE METRICS</span>
        <InfoTip text="Sharpe >2 = excellent risk-adjusted returns. Sortino only penalizes downside volatility. Profit Factor >1.5 = strong edge. Max DD = worst peak-to-trough decline in equity." />
      </div>
      <div className="grid grid-cols-7 gap-2">
        <StatCard label="Sharpe" value={profile.sharpe.toFixed(2)} trend={profile.sharpe > 2 ? "up" : profile.sharpe < 1 ? "down" : "flat"} />
        <StatCard label="Sortino" value={profile.sortino.toFixed(2)} trend={profile.sortino > 2 ? "up" : "flat"} />
        <StatCard label="Win Rate" value={`${profile.winRate}%`} trend={profile.winRate > 65 ? "up" : "down"} />
        <StatCard label="Trades" value={String(profile.trades)} />
        <StatCard label="Avg R:R" value={profile.avgRr.toFixed(1)} />
        <StatCard label="Profit Factor" value={profile.profitFactor.toFixed(2)} trend={profile.profitFactor > 1.5 ? "up" : "flat"} />
        <StatCard label="Max Drawdown" value={`${profile.maxDrawdown}%`} trend="down" />
      </div>

      {/* Verdict */}
      {(() => {
        const flags: { text: string; type: "green" | "red" | "yellow" }[] = [];
        // EV
        if (!profile.evPassed) flags.push({ text: `EV failed (${profile.ev.toFixed(2)}R) — trades on this pair are negative expectancy`, type: "red" });
        else flags.push({ text: `EV passed (+${profile.ev.toFixed(2)}R) — positive expected value per trade`, type: "green" });
        // Sharpe
        if (profile.sharpe >= 2) flags.push({ text: `Excellent Sharpe (${profile.sharpe.toFixed(2)}) — strong risk-adjusted returns`, type: "green" });
        else if (profile.sharpe >= 1) flags.push({ text: `Decent Sharpe (${profile.sharpe.toFixed(2)}) — acceptable but room to improve`, type: "yellow" });
        else flags.push({ text: `Weak Sharpe (${profile.sharpe.toFixed(2)}) — returns don't justify the risk taken`, type: "red" });
        // Regime
        if (profile.regime === "volatile") flags.push({ text: `Volatile regime (${profile.regimeMultiplier}x) — agent is halving position size`, type: "red" });
        else if (profile.regime === "ranging") flags.push({ text: `Ranging regime (${profile.regimeMultiplier}x) — reduced sizing, fewer setups qualify`, type: "yellow" });
        else flags.push({ text: `Trending regime (${profile.regimeMultiplier}x) — ideal conditions, full position size`, type: "green" });
        // Win rate
        if (profile.winRate >= 65) flags.push({ text: `Strong win rate (${profile.winRate}%) — agent has consistent edge on this pair`, type: "green" });
        else if (profile.winRate >= 55) flags.push({ text: `Moderate win rate (${profile.winRate}%) — edge exists but thin`, type: "yellow" });
        else flags.push({ text: `Low win rate (${profile.winRate}%) — consider disabling or reviewing strategy fit`, type: "red" });
        // Correlation breakdown
        if (profile.correlationBreakdown?.broken) flags.push({ text: `Correlation breakdown with ${profile.correlationBreakdown.instrument.replace("_","/")} — historical relationship is changing, increased uncertainty`, type: "red" });
        // Final size
        if (profile.finalSize < 0.5) flags.push({ text: `Very small final size (${profile.finalSize}%) — quant layer is heavily limiting exposure`, type: "yellow" });

        const redCount = flags.filter((f) => f.type === "red").length;
        const greenCount = flags.filter((f) => f.type === "green").length;
        const verdict = redCount >= 3 ? "avoid" : redCount >= 2 ? "caution" : greenCount >= 3 ? "favorable" : "neutral";
        const verdictConfig = {
          avoid: { label: "AVOID", color: "var(--accent-red)", bg: "rgba(239,83,80,0.06)", desc: "Multiple red flags — consider disabling this instrument or reducing allocation" },
          caution: { label: "CAUTION", color: "var(--accent-yellow)", bg: "rgba(230,200,78,0.06)", desc: "Some concerns — agent is trading cautiously with reduced size" },
          neutral: { label: "NEUTRAL", color: "var(--text-secondary)", bg: "var(--bg-elevated)", desc: "Acceptable conditions — no strong signal either way" },
          favorable: { label: "FAVORABLE", color: "var(--accent-green)", bg: "rgba(46,204,142,0.06)", desc: "Strong conditions — quant metrics support active trading" },
        };
        const vc = verdictConfig[verdict];

        const greenFlags = flags.filter((f) => f.type === "green");
        const yellowFlags = flags.filter((f) => f.type === "yellow");
        const redFlags = flags.filter((f) => f.type === "red");
        const score = greenCount * 20 + flags.filter((f) => f.type === "yellow").length * 10;
        const maxScore = flags.length * 20;
        const pct = Math.round((score / maxScore) * 100);

        return (
          <Panel style={{ padding: 0, overflow: "hidden" }}>
            {/* Verdict header with score bar */}
            <div>
              <div className="flex items-center gap-4 px-5 pt-4 pb-2">
                <div className="flex flex-col items-center" style={{ minWidth: 64 }}>
                  <div style={{
                    width: 52, height: 52, borderRadius: "50%",
                    border: `3px solid ${vc.color}`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>
                    <span className={V} style={{ color: vc.color, fontSize: 18 }}>{pct}</span>
                  </div>
                  <span className={L} style={{ color: vc.color, fontSize: 8, marginTop: 4 }}>SCORE</span>
                </div>
                <div className="flex flex-col gap-1 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="heading" style={{ color: vc.color, fontSize: 13, letterSpacing: "0.15em" }}>{vc.label}</span>
                    <InfoTip text="Verdict is computed from EV gate, Sharpe ratio, market regime, win rate, correlation breakdowns, and final position size. It reflects what the quant layer is actually doing with this pair — not a manual recommendation." />
                  </div>
                  <span className={B} style={{ color: "var(--text-secondary)", lineHeight: 1.4 }}>{vc.desc}</span>
                </div>
                {/* Summary counts */}
                <div className="flex gap-4" style={{ flexShrink: 0 }}>
                  {greenFlags.length > 0 && (
                    <div className="flex items-center gap-1.5">
                      <div style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--accent-green)" }} />
                      <span className={V} style={{ color: "var(--accent-green)" }}>{greenFlags.length}</span>
                    </div>
                  )}
                  {yellowFlags.length > 0 && (
                    <div className="flex items-center gap-1.5">
                      <div style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--accent-yellow)" }} />
                      <span className={V} style={{ color: "var(--accent-yellow)" }}>{yellowFlags.length}</span>
                    </div>
                  )}
                  {redFlags.length > 0 && (
                    <div className="flex items-center gap-1.5">
                      <div style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--accent-red)" }} />
                      <span className={V} style={{ color: "var(--accent-red)" }}>{redFlags.length}</span>
                    </div>
                  )}
                </div>
              </div>
              {/* Score bar */}
              <div className="mx-5 mb-3" style={{ height: 3, borderRadius: 2, background: "var(--bg-elevated)", overflow: "hidden" }}>
                <div style={{ width: `${pct}%`, height: "100%", background: vc.color, borderRadius: 2, transition: "width 300ms ease" }} />
              </div>
            </div>

            {/* Flag details — grid layout */}
            <div className="grid gap-2 p-4" style={{ gridTemplateColumns: "1fr 1fr" }}>
              {flags.map((flag, i) => {
                const color = flag.type === "green" ? "var(--accent-green)" : flag.type === "red" ? "var(--accent-red)" : "var(--accent-yellow)";
                const bg = flag.type === "green" ? "rgba(46,204,142,0.04)" : flag.type === "red" ? "rgba(239,83,80,0.04)" : "rgba(230,200,78,0.04)";
                return (
                  <div
                    key={i}
                    className="flex items-start gap-2.5 px-3 py-2.5"
                    style={{ background: bg, borderRadius: "var(--radius-xs)" }}
                  >
                    <span className={B} style={{ color: "var(--text-secondary)", fontSize: 11, lineHeight: 1.4 }}>{flag.text}</span>
                  </div>
                );
              })}
            </div>
          </Panel>
        );
      })()}

      {/* Quant Sizing Cascade */}
      <Panel className="p-4">
        <div className="flex items-center gap-1.5 mb-3">
          <span className={L} style={{ color: "var(--text-muted)" }}>QUANT SIZING CASCADE</span>
          <InfoTip text="Shows how position size is calculated: starts with Kelly criterion (optimal math-based size), then reduced by volatility, portfolio correlation, and market regime. Final % is what the agent actually risks." />
        </div>
        <div className="flex items-center gap-2 mb-4">
          {cascadeSteps.map((step, i) => (
            <div key={step.label} className="flex items-center gap-2">
              <div className="flex flex-col items-center">
                <span className={L} style={{ color: "var(--text-muted)", fontSize: 8, marginBottom: 2 }}>{step.label}</span>
                <span className={V} style={{
                  color: i === cascadeSteps.length - 1 ? "var(--text-primary)" : "var(--text-secondary)",
                  fontSize: i === cascadeSteps.length - 1 ? 16 : 13,
                  fontWeight: i === cascadeSteps.length - 1 ? 700 : 600,
                  padding: "4px 10px",
                  background: i === cascadeSteps.length - 1 ? "var(--bg-elevated)" : "transparent",
                  borderRadius: "var(--radius-xs)",
                }}>
                  {step.value.toFixed(1)}%
                </span>
              </div>
              {i < cascadeSteps.length - 1 && (
                <span style={{ color: "var(--text-muted)", fontSize: 14 }}>&rarr;</span>
              )}
            </div>
          ))}
        </div>
        <div className="flex items-center gap-4">
          <span className={B} style={{ color: profile.evPassed ? "var(--accent-green)" : "var(--accent-red)" }}>
            EV: {profile.ev >= 0 ? "+" : ""}{profile.ev.toFixed(2)}R
          </span>
          <span className={B} style={{ color: "var(--text-muted)" }}>P(win): {(profile.pWin * 100).toFixed(0)}%</span>
          <span className={B} style={{ color: "var(--text-muted)" }}>Avg Win: {profile.avgWin.toFixed(1)}R</span>
          <span className={B} style={{ color: "var(--text-muted)" }}>Avg Loss: {profile.avgLoss.toFixed(1)}R</span>
          <span style={{ marginLeft: "auto" }}><InfoTip text="Expected Value: average profit per trade measured in R-multiples of risk. EV > 0.1R = agent will take the trade. Negative EV = losing proposition long-term." /></span>
        </div>
      </Panel>
      {/* Regime + Volatility side by side */}
      <div className="grid grid-cols-2 gap-4">
        <Panel className="p-4">
          <div className="flex items-center gap-1.5 mb-2">
          <span className={L} style={{ color: "var(--text-muted)" }}>REGIME</span>
          <InfoTip text="HMM-detected market state. Trending = full size (1.0x), Ranging = reduced (0.7x), Volatile = half size (0.5x). The agent automatically adjusts position size based on the current regime." />
        </div>
          <div className="flex items-center justify-between mb-2">
            <Badge variant={profile.regime === "trending" ? "green" : profile.regime === "ranging" ? "yellow" : "red"}>
              {profile.regime.toUpperCase()}
            </Badge>
            <span className={V} style={{ color: "var(--text-primary)" }}>{profile.regimeConfidence}%</span>
          </div>
          <ProgressBar value={profile.regimeConfidence} />
          <div className="grid grid-cols-2 gap-2 mt-3">
            <div className="flex justify-between">
              <span className={B} style={{ color: "var(--text-muted)" }}>Since</span>
              <span className={V} style={{ color: "var(--text-secondary)" }}>{profile.regimeSince}</span>
            </div>
            <div className="flex justify-between">
              <span className={B} style={{ color: "var(--text-muted)" }}>Size Mult</span>
              <span className={V} style={{ color: "var(--text-primary)" }}>{profile.regimeMultiplier.toFixed(1)}x</span>
            </div>
          </div>
        </Panel>

        <Panel className="p-4">
          <div className="flex items-center gap-1.5 mb-2">
          <span className={L} style={{ color: "var(--text-muted)" }}>VOLATILITY</span>
          <InfoTip text="EWMA (Exponentially Weighted) volatility — measures how much the price swings. Higher vol = agent takes smaller positions to control risk. Scale Factor shows the sizing adjustment (1.0 = no change, 0.5 = half size)." />
        </div>
          <div className="flex items-center justify-between mb-2">
            <span className={V} style={{ color: profile.ewmaVol > profile.avg30dVol ? "var(--accent-red)" : "var(--accent-green)", fontSize: 16 }}>
              {profile.ewmaVol.toFixed(1)}%
            </span>
            <span className={B} style={{ color: "var(--text-muted)" }}>30D Avg: {profile.avg30dVol.toFixed(1)}%</span>
          </div>
          <div className="flex items-end gap-0.5 mb-2" style={{ height: 32 }}>
            {profile.volSparkline.map((val, i) => {
              const max = Math.max(...profile.volSparkline);
              const min = Math.min(...profile.volSparkline);
              const range = max - min || 1;
              const h = ((val - min) / range) * 28 + 4;
              return <div key={i} style={{ flex: 1, height: h, background: i === profile.volSparkline.length - 1 ? "var(--text-primary)" : "var(--bg-hover)", borderRadius: 1 }} />;
            })}
          </div>
          <div className="flex justify-between">
            <span className={B} style={{ color: "var(--text-muted)" }}>Scale Factor</span>
            <span className={V} style={{ color: "var(--text-primary)" }}>{profile.volScaleFactor.toFixed(2)}x</span>
          </div>
        </Panel>
      </div>
      {/* Correlations */}
      <Panel className="p-4">
        <div className="flex items-center gap-1.5 mb-2">
          <span className={L} style={{ color: "var(--text-muted)" }}>CORRELATIONS WITH ACTIVE INSTRUMENTS</span>
          <InfoTip text="Shows how this instrument moves relative to others. +1.0 = moves identically, -1.0 = moves opposite, 0 = independent. High positive correlation means trading both doubles your risk. Breakdown alerts warn when a historical relationship is changing." />
        </div>
        <div className="flex flex-wrap gap-3 mb-3">
          {profile.correlations.map((c) => (
            <div key={c.instrument} className="flex items-center gap-1.5 px-3 py-1.5" style={{ background: "var(--bg-elevated)", borderRadius: "var(--radius-xs)" }}>
              <span className={V} style={{ color: "var(--text-secondary)", fontSize: 11 }}>{c.instrument.replace("_", "/")}</span>
              <span className={V} style={{ color: c.value >= 0.5 ? "var(--accent-green)" : c.value <= -0.5 ? "var(--accent-red)" : "var(--text-muted)", fontSize: 12 }}>
                {c.value.toFixed(2)}
              </span>
            </div>
          ))}
        </div>
        {profile.correlationBreakdown && (
          <div className="flex items-center gap-2 px-3 py-2" style={{ background: profile.correlationBreakdown.broken ? "rgba(239,83,80,0.06)" : "rgba(255,255,255,0.02)", borderRadius: "var(--radius-xs)" }}>
            <span style={{ color: profile.correlationBreakdown.broken ? "var(--accent-red)" : "var(--accent-yellow)", fontSize: 12 }}>
              {profile.correlationBreakdown.broken ? "!!!" : "!"}
            </span>
            <span className={B} style={{ color: "var(--text-secondary)" }}>
              {profile.correlationBreakdown.instrument.replace("_", "/")}: 30d={profile.correlationBreakdown.recent.toFixed(2)} vs 90d={profile.correlationBreakdown.baseline.toFixed(2)} ({profile.correlationBreakdown.broken ? "BREAKDOWN" : `\u0394${(profile.correlationBreakdown.recent - profile.correlationBreakdown.baseline).toFixed(2)}`})
            </span>
          </div>
        )}
      </Panel>
      {/* 7-Layer Confluence + Portfolio Vol + Drawdown */}
      <div className="grid grid-cols-3 gap-4">
        {/* Confluence */}
        <Panel className="p-4">
          <div className="flex items-center gap-1.5 mb-3">
            <span className={L} style={{ color: "var(--text-muted)" }}>7-LAYER CONFLUENCE</span>
            <InfoTip text="Weighted score across 7 analysis layers. Each layer contributes to the overall confidence. Score ≥0.40 = proceed. The agent won't trade if confluence is too low." />
          </div>
          <div className="flex items-center gap-2 mb-3">
            <span className={V} style={{ color: "var(--text-primary)", fontSize: 20 }}>{(profile.confluence.score * 100).toFixed(0)}</span>
            <span className={B} style={{ color: "var(--text-muted)" }}>/ 100</span>
            <Badge variant={profile.confluence.score >= 0.7 ? "green" : profile.confluence.score >= 0.4 ? "yellow" : "red"}>
              {profile.confluence.sizeMultiplier}x SIZE
            </Badge>
          </div>
          <div className="flex flex-col gap-1.5">
            {profile.confluence.layers.map((layer) => (
              <div key={layer.name} className="flex items-center gap-2">
                <div style={{ flex: 1, height: 4, borderRadius: 2, background: "var(--bg-elevated)", overflow: "hidden" }}>
                  <div style={{ width: `${layer.score * 100}%`, height: "100%", borderRadius: 2, background: layer.score >= 0.7 ? "var(--accent-green)" : layer.score >= 0.5 ? "var(--text-secondary)" : "var(--accent-red)" }} />
                </div>
                <span className={B} style={{ color: "var(--text-muted)", fontSize: 9, width: 100, flexShrink: 0, textAlign: "right" }}>{layer.name}</span>
                <span className={V} style={{ color: "var(--text-secondary)", fontSize: 10, width: 28, flexShrink: 0, textAlign: "right" }}>{(layer.score * 100).toFixed(0)}</span>
              </div>
            ))}
          </div>
        </Panel>

        {/* Portfolio Vol */}
        <Panel className="p-4">
          <div className="flex items-center gap-1.5 mb-3">
            <span className={L} style={{ color: "var(--text-muted)" }}>PORTFOLIO RISK</span>
            <InfoTip text="Shows how this instrument fits in the overall portfolio. Concentration caps prevent over-exposure: 10% per position, 30% per sector, 50% total. Target vol keeps portfolio risk within bounds." />
          </div>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div className="flex flex-col gap-0.5">
              <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>Position Weight</span>
              <span className={V} style={{ color: profile.portfolioWeight > 8 ? "var(--accent-yellow)" : "var(--text-primary)" }}>{profile.portfolioWeight}%</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>Sector Weight</span>
              <span className={V} style={{ color: profile.sectorWeight > 25 ? "var(--accent-yellow)" : "var(--text-primary)" }}>{profile.sectorWeight}%</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>Portfolio Vol</span>
              <span className={V} style={{ color: profile.portfolioVol > profile.targetVol ? "var(--accent-red)" : "var(--accent-green)" }}>{profile.portfolioVol}%</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>Target Vol</span>
              <span className={V} style={{ color: "var(--text-secondary)" }}>{profile.targetVol}%</span>
            </div>
          </div>
          {/* Concentration bars */}
          <div className="flex flex-col gap-2">
            <div>
              <div className="flex justify-between mb-0.5">
                <span className={B} style={{ color: "var(--text-muted)", fontSize: 9 }}>Position (cap 10%)</span>
                <span className={V} style={{ fontSize: 9 }}>{profile.portfolioWeight}%</span>
              </div>
              <ProgressBar value={profile.portfolioWeight * 10} />
            </div>
            <div>
              <div className="flex justify-between mb-0.5">
                <span className={B} style={{ color: "var(--text-muted)", fontSize: 9 }}>Sector (cap 30%)</span>
                <span className={V} style={{ fontSize: 9 }}>{profile.sectorWeight}%</span>
              </div>
              <ProgressBar value={(profile.sectorWeight / 30) * 100} />
            </div>
          </div>
          {profile.concentrationWarning && (
            <div className="mt-2 px-2 py-1.5" style={{ background: "rgba(230,200,78,0.06)", borderRadius: "var(--radius-xs)" }}>
              <span className={B} style={{ color: "var(--accent-yellow)", fontSize: 10 }}>{profile.concentrationWarning}</span>
            </div>
          )}
        </Panel>

        {/* Deflated Sharpe + Drawdown */}
        <Panel className="p-4">
          <div className="flex items-center gap-1.5 mb-3">
            <span className={L} style={{ color: "var(--text-muted)" }}>RISK ADJUSTMENTS</span>
            <InfoTip text="Deflated Sharpe corrects for multiple testing — the more instruments you test, the more likely one looks good by chance. Drawdown scaling automatically reduces position size as equity drops." />
          </div>
          <div className="flex flex-col gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className={B} style={{ color: "var(--text-muted)" }}>Deflated Sharpe</span>
                <span className={V} style={{ color: profile.deflatedSharpe >= 1.5 ? "var(--accent-green)" : profile.deflatedSharpe >= 1 ? "var(--text-primary)" : "var(--accent-red)", fontSize: 16 }}>
                  {profile.deflatedSharpe.toFixed(2)}
                </span>
              </div>
              <span className={B} style={{ color: "var(--text-muted)", fontSize: 9 }}>
                Raw Sharpe {profile.sharpe.toFixed(2)} &rarr; Deflated {profile.deflatedSharpe.toFixed(2)} ({profile.deflatedSharpe < profile.sharpe ? `−${((1 - profile.deflatedSharpe / profile.sharpe) * 100).toFixed(0)}%` : "no penalty"})
              </span>
            </div>
            <div style={{ borderTop: "1px solid var(--border)", paddingTop: 12 }}>
              <div className="flex items-center justify-between mb-1">
                <span className={B} style={{ color: "var(--text-muted)" }}>Current Drawdown</span>
                <span className={V} style={{ color: "var(--accent-red)" }}>{profile.currentDrawdown}%</span>
              </div>
              <div className="flex items-center justify-between mb-2">
                <span className={B} style={{ color: "var(--text-muted)" }}>Size Scale Factor</span>
                <span className={V} style={{ color: profile.drawdownScaleFactor < 0.8 ? "var(--accent-red)" : "var(--text-primary)" }}>{profile.drawdownScaleFactor.toFixed(2)}x</span>
              </div>
              <ProgressBar value={profile.drawdownScaleFactor * 100} />
              <span className={B} style={{ color: "var(--text-muted)", fontSize: 9, marginTop: 4, display: "block" }}>
                {profile.drawdownScaleFactor < 0.8 ? "Agent is significantly reducing size due to drawdown" : profile.drawdownScaleFactor < 0.95 ? "Mild size reduction active" : "No drawdown scaling — full size available"}
              </span>
            </div>
          </div>
        </Panel>
      </div>

      {/* Session Performance + Recent Trades */}
      <div className="grid gap-4" style={{ gridTemplateColumns: showSessions ? "1fr 1fr" : "1fr" }}>
          {showSessions && (
            <Panel style={{ overflow: "hidden" }}>
              <div className="px-4 py-3" style={{ borderBottom: "1px solid var(--border)" }}>
                <span className={L} style={{ color: "var(--text-muted)" }}>SESSION PERFORMANCE</span>
              </div>
              <DataTable
                columns={[
                  { key: "session", label: "Session", render: (r: typeof profile.sessionPerformance[0]) => <span className={V} style={{ color: "var(--text-primary)" }}>{r.session}</span> },
                  { key: "trades", label: "Trades", align: "right" as const },
                  { key: "winRate", label: "Win Rate", align: "right" as const, render: (r: typeof profile.sessionPerformance[0]) => <span className={V} style={{ color: r.winRate > 65 ? "var(--accent-green)" : "var(--text-primary)" }}>{r.winRate.toFixed(1)}%</span> },
                  { key: "pnl", label: "P&L", align: "right" as const, render: (r: typeof profile.sessionPerformance[0]) => <span className={V} style={{ color: r.pnl.startsWith("+") ? "var(--accent-green)" : "var(--accent-red)" }}>{r.pnl}</span> },
                ]}
                data={profile.sessionPerformance}
                rowKey={(r) => r.session}
              />
            </Panel>
          )}

          <Panel style={{ overflow: "hidden" }}>
            <div className="px-4 py-3" style={{ borderBottom: "1px solid var(--border)" }}>
              <span className={L} style={{ color: "var(--text-muted)" }}>RECENT TRADES</span>
            </div>
            <DataTable
              columns={[
                { key: "dir", label: "Dir", render: (r: typeof profile.recentTrades[0]) => <Badge variant={r.dir === "LONG" ? "green" : "red"}>{r.dir}</Badge> },
                { key: "entry", label: "Entry", align: "right" as const },
                { key: "exit", label: "Exit", align: "right" as const },
                { key: "rr", label: "R:R", align: "right" as const, render: (r: typeof profile.recentTrades[0]) => <span className={V} style={{ color: r.rr.startsWith("-") ? "var(--accent-red)" : "var(--text-primary)" }}>{r.rr}</span> },
                { key: "grade", label: "Grade", render: (r: typeof profile.recentTrades[0]) => <Badge variant={r.grade === "A+" ? "green" : "default"}>{r.grade}</Badge> },
                { key: "strategy", label: "Strategy", render: (r: typeof profile.recentTrades[0]) => <span className={B} style={{ color: "var(--text-secondary)", fontSize: 10 }}>{r.strategy}</span> },
                { key: "time", label: "When", render: (r: typeof profile.recentTrades[0]) => <span className={B} style={{ color: "var(--text-muted)" }}>{r.time}</span> },
              ]}
              data={profile.recentTrades}
              rowKey={(r) => `${r.dir}-${r.entry}-${r.time}`}
            />
          </Panel>
        </div>
    </div>
  );
}

// ── 1. Correlation Matrix ─────────────────────────────────────────────

function CorrelationTool() {
  const m: CorrelationMatrix = {
    instruments: ["EUR_USD", "GBP_USD", "BTC_USD", "ETH_USD", "XAU_USD", "SOL_USD"],
    values: [
      [ 1.00,  0.82, -0.15, -0.08,  0.34, -0.04],
      [ 0.82,  1.00, -0.12, -0.05,  0.28, -0.02],
      [-0.15, -0.12,  1.00,  0.89,  0.21,  0.74],
      [-0.08, -0.05,  0.89,  1.00,  0.18,  0.78],
      [ 0.34,  0.28,  0.21,  0.18,  1.00,  0.12],
      [-0.04, -0.02,  0.74,  0.78,  0.12,  1.00],
    ],
  };
  const [selectedPair, setSelectedPair] = useState<{ a: number; b: number } | null>(null);

  const colorScale = (v: number) => {
    if (v >= 0.5) return `rgba(46, 204, 142, ${0.2 + v * 0.6})`;
    if (v >= 0) return `rgba(46, 204, 142, ${v * 0.4})`;
    if (v >= -0.5) return `rgba(239, 83, 80, ${Math.abs(v) * 0.4})`;
    return `rgba(239, 83, 80, ${0.2 + Math.abs(v) * 0.6})`;
  };

  // Generate normalized price series for both assets showing real movement
  const overlayData = useMemo(() => {
    if (!selectedPair) return [];
    if (!m.values[selectedPair.a] || m.values[selectedPair.a]![selectedPair.b] === undefined) return [];
    const corr = m.values[selectedPair.a]![selectedPair.b]!;
    const pts: { day: number; assetA: number; assetB: number }[] = [];
    // Seeded random for consistency per pair
    let seed = (selectedPair.a + 1) * 137 + (selectedPair.b + 1) * 251;
    const rng = () => { seed = (seed * 16807 + 0) % 2147483647; return seed / 2147483647; };
    let a = 50, b = 50;
    for (let i = 1; i <= 60; i++) {
      const shared = (rng() - 0.46) * 6;
      const indepA = (rng() - 0.5) * 4 * (1 - Math.abs(corr));
      const indepB = (rng() - 0.5) * 4 * (1 - Math.abs(corr));
      a += shared + indepA;
      b += shared * Math.sign(corr) + indepB;
      a = Math.max(15, Math.min(85, a));
      b = Math.max(15, Math.min(85, b));
      pts.push({ day: i, assetA: Math.round(a * 100) / 100, assetB: Math.round(b * 100) / 100 });
    }
    return pts;
  }, [selectedPair, m.values]);

  return (
    <div className="flex flex-col gap-4">
      <Panel className="p-4">
        <div className="flex items-center justify-between mb-4">
          <span className={L} style={{ color: "var(--text-muted)" }}>CORRELATION MATRIX — 30D ROLLING</span>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1">
              <div style={{ width: 12, height: 12, background: "rgba(239, 83, 80, 0.6)", borderRadius: 2 }} />
              <span className={B} style={{ color: "var(--text-muted)", fontSize: 9 }}>-1.0</span>
            </div>
            <div className="flex items-center gap-1">
              <div style={{ width: 12, height: 12, background: "rgba(255,255,255,0.05)", borderRadius: 2 }} />
              <span className={B} style={{ color: "var(--text-muted)", fontSize: 9 }}>0.0</span>
            </div>
            <div className="flex items-center gap-1">
              <div style={{ width: 12, height: 12, background: "rgba(46, 204, 142, 0.6)", borderRadius: 2 }} />
              <span className={B} style={{ color: "var(--text-muted)", fontSize: 9 }}>+1.0</span>
            </div>
          </div>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ borderCollapse: "collapse", width: "100%" }}>
            <thead>
              <tr>
                <th style={{ width: 70 }} />
                {m.instruments.map((inst) => (
                  <th key={inst} style={{ padding: "6px 4px", fontSize: 9, color: "var(--text-muted)", fontWeight: 500, textAlign: "center" }}>
                    {inst.replace("_", "/")}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {m.instruments.map((rowInst, ri) => (
                <tr key={rowInst}>
                  <td style={{ padding: "4px 8px", fontSize: 10, color: "var(--text-secondary)", fontWeight: 600, fontFamily: "var(--font-mono, monospace)" }}>
                    {rowInst.replace("_", "/")}
                  </td>
                  {m.values[ri]!.map((val, ci) => {
                    const isSelected = selectedPair && ((selectedPair.a === ri && selectedPair.b === ci) || (selectedPair.a === ci && selectedPair.b === ri));
                    return (
                      <td
                        key={ci}
                        onClick={() => ri !== ci && setSelectedPair({ a: ri, b: ci })}
                        style={{
                          padding: 4,
                          textAlign: "center",
                          fontSize: 10,
                          fontWeight: 600,
                          fontFamily: "var(--font-mono, monospace)",
                          color: ri === ci ? "var(--text-muted)" : "var(--text-primary)",
                          background: ri === ci ? "transparent" : colorScale(val),
                          borderRadius: 3,
                          cursor: ri === ci ? "default" : "pointer",
                          outline: isSelected ? "2px solid var(--text-primary)" : "none",
                          outlineOffset: -1,
                        }}
                      >
                        {val.toFixed(2)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!selectedPair && (
          <div className="mt-3">
            <span className={B} style={{ color: "var(--text-muted)", fontSize: 10 }}>Click any cell to see the 30-day rolling correlation chart</span>
          </div>
        )}
      </Panel>

      {/* Overlay price comparison chart for selected pair */}
      {selectedPair && m.instruments.length > 0 && (() => {
        const nameA = (m.instruments[selectedPair.a] ?? "").replace("_", "/");
        const nameB = (m.instruments[selectedPair.b] ?? "").replace("_", "/");
        const corr = m.values[selectedPair.a]?.[selectedPair.b] ?? 0;
        return (
          <Panel style={{ padding: "16px 16px 8px" }}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-4">
                <span className={L} style={{ color: "var(--text-muted)" }}>PRICE OVERLAY — 60 DAYS NORMALIZED</span>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <div style={{ width: 12, height: 3, background: "var(--accent-green)", borderRadius: 1 }} />
                    <span className={V} style={{ color: "var(--accent-green)", fontSize: 10 }}>{nameA}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div style={{ width: 12, height: 3, background: "var(--accent-red)", borderRadius: 1 }} />
                    <span className={V} style={{ color: "var(--accent-red)", fontSize: 10 }}>{nameB}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>CORRELATION</span>
                <span className={V} style={{ color: corr >= 0 ? "var(--accent-green)" : "var(--accent-red)", fontSize: 16 }}>
                  {corr.toFixed(2)}
                </span>
                <button
                  onClick={() => setSelectedPair(null)}
                  className="cursor-pointer"
                  style={{ background: "none", border: "none", color: "var(--text-muted)", fontSize: 16, padding: "0 4px", lineHeight: 1 }}
                >
                  &times;
                </button>
              </div>
            </div>
            <div style={{ width: "100%", height: 260 }}>
              <ResponsiveContainer>
                <AreaChart data={overlayData} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
                  <defs>
                    <linearGradient id="gradA" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--accent-green)" stopOpacity={0.12} />
                      <stop offset="100%" stopColor="var(--accent-green)" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gradB" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--accent-red)" stopOpacity={0.12} />
                      <stop offset="100%" stopColor="var(--accent-red)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 9, fill: "var(--text-muted)" }} axisLine={{ stroke: "var(--border)" }} tickLine={false} />
                  <YAxis tick={{ fontSize: 9, fill: "var(--text-muted)" }} axisLine={false} tickLine={false} domain={["dataMin - 3", "dataMax + 3"]} width={28} hide />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0]!.payload as { day: number; assetA: number; assetB: number };
                      return (
                        <div style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-light)", borderRadius: "var(--radius-xs)", padding: "8px 12px", fontSize: 11, fontFamily: "var(--font-mono, monospace)" }}>
                          <div style={{ color: "var(--text-muted)", fontSize: 9, marginBottom: 4 }}>Day {d.day}</div>
                          <div className="flex items-center gap-2 mb-1">
                            <div style={{ width: 8, height: 3, background: "var(--accent-green)", borderRadius: 1 }} />
                            <span style={{ color: "var(--accent-green)", fontWeight: 600 }}>{nameA}: {d.assetA.toFixed(2)}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div style={{ width: 8, height: 3, background: "var(--accent-red)", borderRadius: 1 }} />
                            <span style={{ color: "var(--accent-red)", fontWeight: 600 }}>{nameB}: {d.assetB.toFixed(2)}</span>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Area type="monotone" dataKey="assetA" stroke="var(--accent-green)" strokeWidth={2} fill="url(#gradA)" dot={false} activeDot={{ r: 3, fill: "var(--accent-green)", stroke: "var(--bg-surface)", strokeWidth: 2 }} />
                  <Area type="monotone" dataKey="assetB" stroke="var(--accent-red)" strokeWidth={2} fill="url(#gradB)" dot={false} activeDot={{ r: 3, fill: "var(--accent-red)", stroke: "var(--bg-surface)", strokeWidth: 2 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        );
      })()}
    </div>
  );
}

// ── 2. Regime Detection ───────────────────────────────────────────────

function RegimeTool() {
  const regimeColor = (r: string) =>
    r === "trending" ? "var(--accent-green)" : r === "ranging" ? "var(--accent-yellow)" : "var(--accent-red)";

  return (
    <div className="grid grid-cols-3 gap-3">
      {([
        {
          instrument: "EUR_USD", regime: "trending" as const, confidence: 82, since: "2026-03-18",
          history: [
            { date: "Mar 1", regime: "ranging" }, { date: "Mar 5", regime: "ranging" }, { date: "Mar 9", regime: "trending" },
            { date: "Mar 13", regime: "trending" }, { date: "Mar 17", regime: "ranging" }, { date: "Mar 18", regime: "trending" },
            { date: "Mar 22", regime: "trending" }, { date: "Mar 26", regime: "trending" }, { date: "Mar 30", regime: "trending" },
            { date: "Apr 3", regime: "trending" },
          ],
        },
        {
          instrument: "GBP_USD", regime: "ranging" as const, confidence: 71, since: "2026-03-25",
          history: [
            { date: "Mar 1", regime: "trending" }, { date: "Mar 5", regime: "trending" }, { date: "Mar 9", regime: "volatile" },
            { date: "Mar 13", regime: "ranging" }, { date: "Mar 17", regime: "trending" }, { date: "Mar 21", regime: "trending" },
            { date: "Mar 25", regime: "ranging" }, { date: "Mar 29", regime: "ranging" }, { date: "Apr 2", regime: "ranging" },
            { date: "Apr 3", regime: "ranging" },
          ],
        },
        {
          instrument: "BTC_USD", regime: "trending" as const, confidence: 76, since: "2026-03-12",
          history: [
            { date: "Mar 1", regime: "volatile" }, { date: "Mar 5", regime: "volatile" }, { date: "Mar 9", regime: "ranging" },
            { date: "Mar 12", regime: "trending" }, { date: "Mar 16", regime: "trending" }, { date: "Mar 20", regime: "trending" },
            { date: "Mar 24", regime: "trending" }, { date: "Mar 28", regime: "trending" }, { date: "Apr 1", regime: "trending" },
            { date: "Apr 3", regime: "trending" },
          ],
        },
        {
          instrument: "ETH_USD", regime: "trending" as const, confidence: 69, since: "2026-03-20",
          history: [
            { date: "Mar 1", regime: "ranging" }, { date: "Mar 5", regime: "volatile" }, { date: "Mar 9", regime: "volatile" },
            { date: "Mar 13", regime: "ranging" }, { date: "Mar 17", regime: "ranging" }, { date: "Mar 20", regime: "trending" },
            { date: "Mar 24", regime: "trending" }, { date: "Mar 28", regime: "trending" }, { date: "Apr 1", regime: "trending" },
            { date: "Apr 3", regime: "trending" },
          ],
        },
        {
          instrument: "XAU_USD", regime: "trending" as const, confidence: 88, since: "2026-03-05",
          history: [
            { date: "Mar 1", regime: "ranging" }, { date: "Mar 5", regime: "trending" }, { date: "Mar 9", regime: "trending" },
            { date: "Mar 13", regime: "trending" }, { date: "Mar 17", regime: "trending" }, { date: "Mar 21", regime: "trending" },
            { date: "Mar 25", regime: "trending" }, { date: "Mar 29", regime: "trending" }, { date: "Apr 2", regime: "trending" },
            { date: "Apr 3", regime: "trending" },
          ],
        },
        {
          instrument: "SOL_USD", regime: "volatile" as const, confidence: 78, since: "2026-03-28",
          history: [
            { date: "Mar 1", regime: "trending" }, { date: "Mar 5", regime: "trending" }, { date: "Mar 9", regime: "ranging" },
            { date: "Mar 13", regime: "ranging" }, { date: "Mar 17", regime: "volatile" }, { date: "Mar 21", regime: "trending" },
            { date: "Mar 25", regime: "ranging" }, { date: "Mar 28", regime: "volatile" }, { date: "Apr 1", regime: "volatile" },
            { date: "Apr 3", regime: "volatile" },
          ],
        },
      ] as RegimeState[]).map((rs) => (
        <Panel key={rs.instrument} className="p-4">
          <div className="flex items-center justify-between mb-3">
            <span className={V} style={{ color: "var(--text-primary)" }}>{rs.instrument.replace("_", "/")}</span>
            <Badge variant={rs.regime === "trending" ? "green" : rs.regime === "ranging" ? "yellow" : "red"}>
              {rs.regime.toUpperCase()}
            </Badge>
          </div>

          <div className="flex items-center justify-between mb-2">
            <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>Confidence</span>
            <span className={V} style={{ color: "var(--text-primary)" }}>{rs.confidence}%</span>
          </div>
          <ProgressBar value={rs.confidence} />

          <div className="flex items-center justify-between mt-3">
            <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>Since</span>
            <span className={B} style={{ color: "var(--text-secondary)" }}>{rs.since}</span>
          </div>

          {/* Timeline bar */}
          <div className="flex mt-3 gap-0.5" style={{ height: 6, borderRadius: 3, overflow: "hidden" }}>
            {rs.history.map((h, i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  background: regimeColor(h.regime),
                  opacity: 0.6,
                }}
                title={`${h.date}: ${h.regime}`}
              />
            ))}
          </div>
        </Panel>
      ))}
    </div>
  );
}

// ── 3. Volatility Dashboard ───────────────────────────────────────────

function VolatilityTool() {
  return (
    <div className="grid grid-cols-3 gap-3">
      {([
        { instrument: "EUR_USD", ewmaVol: 6.8, avg30d: 7.2, sparkline: [7.1, 6.9, 7.3, 7.0, 6.5, 6.8, 7.4, 7.1, 6.6, 6.8, 7.0, 6.9, 6.7, 6.8] },
        { instrument: "GBP_USD", ewmaVol: 8.9, avg30d: 8.1, sparkline: [8.0, 8.2, 8.5, 8.1, 8.8, 9.2, 8.7, 9.0, 8.6, 8.9, 9.1, 8.8, 8.5, 8.9] },
        { instrument: "BTC_USD", ewmaVol: 42.1, avg30d: 38.5, sparkline: [36.2, 38.1, 40.5, 39.2, 41.8, 43.0, 42.4, 41.1, 40.8, 42.1, 43.5, 42.0, 41.6, 42.1] },
        { instrument: "ETH_USD", ewmaVol: 52.8, avg30d: 48.3, sparkline: [46.1, 48.5, 50.2, 49.1, 51.8, 53.2, 52.0, 51.4, 50.8, 52.1, 53.8, 52.5, 52.0, 52.8] },
        { instrument: "XAU_USD", ewmaVol: 14.2, avg30d: 13.8, sparkline: [13.5, 13.8, 14.1, 13.9, 14.5, 14.2, 13.8, 14.0, 14.3, 14.1, 13.9, 14.2, 14.0, 14.2] },
        { instrument: "SOL_USD", ewmaVol: 68.4, avg30d: 58.2, sparkline: [55.2, 58.1, 62.4, 60.8, 64.2, 67.1, 65.8, 66.4, 68.0, 67.2, 69.1, 68.8, 67.5, 68.4] },
      ] as VolatilityData[]).map((vd) => (
        <Panel key={vd.instrument} className="p-4">
          <div className="flex items-center justify-between mb-3">
            <span className={V} style={{ color: "var(--text-primary)" }}>{vd.instrument.replace("_", "/")}</span>
            <span className={V} style={{ color: vd.ewmaVol > vd.avg30d ? "var(--accent-red)" : "var(--accent-green)" }}>
              {vd.ewmaVol.toFixed(1)}%
            </span>
          </div>

          <div className="flex items-center justify-between mb-1">
            <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>30D Avg</span>
            <span className={B} style={{ color: "var(--text-secondary)" }}>{vd.avg30d.toFixed(1)}%</span>
          </div>

          <div className="flex items-center justify-between mb-3">
            <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>vs Avg</span>
            <span className={V} style={{ color: vd.ewmaVol > vd.avg30d ? "var(--accent-red)" : "var(--accent-green)", fontSize: 10 }}>
              {vd.ewmaVol > vd.avg30d ? "+" : ""}{((vd.ewmaVol / vd.avg30d - 1) * 100).toFixed(1)}%
            </span>
          </div>

          {/* Sparkline */}
          <div className="flex items-end gap-0.5" style={{ height: 28 }}>
            {vd.sparkline.map((val, i) => {
              const max = Math.max(...vd.sparkline);
              const min = Math.min(...vd.sparkline);
              const range = max - min || 1;
              const h = ((val - min) / range) * 24 + 4;
              return (
                <div
                  key={i}
                  style={{
                    flex: 1,
                    height: h,
                    background: i === vd.sparkline.length - 1 ? "var(--text-primary)" : "var(--bg-hover)",
                    borderRadius: 1,
                  }}
                />
              );
            })}
          </div>
        </Panel>
      ))}
    </div>
  );
}

// ── 4. Kelly Sizing ───────────────────────────────────────────────────

function KellyTool() {
  const kellyColumns: Column<KellyData>[] = [
    {
      key: "instrument", label: "Instrument", render: (r) => (
        <span className={V} style={{ color: "var(--text-primary)" }}>{r.instrument.replace("_", "/")}</span>
      ),
    },
    {
      key: "kellyPercent", label: "Kelly %", align: "right", render: (r) => (
        <span className={V} style={{ color: "var(--accent-green)" }}>{r.kellyPercent.toFixed(1)}%</span>
      ),
    },
    {
      key: "optimalFraction", label: "Optimal f", align: "right", render: (r) => (
        <span className={V}>{r.optimalFraction.toFixed(3)}</span>
      ),
    },
    {
      key: "edge", label: "Edge", align: "right", render: (r) => (
        <span className={V} style={{ color: r.edge > 0.3 ? "var(--accent-green)" : "var(--text-secondary)" }}>
          {r.edge.toFixed(2)}
        </span>
      ),
    },
    {
      key: "recentWinRate", label: "Win Rate", align: "right", render: (r) => (
        <span className={V}>{r.recentWinRate.toFixed(1)}%</span>
      ),
    },
    {
      key: "suggestedSize", label: "Suggested %", align: "right", render: (r) => (
        <span className={V} style={{ color: "var(--text-primary)", fontWeight: 700 }}>{r.suggestedSize.toFixed(1)}%</span>
      ),
    },
  ];

  return (
    <Panel style={{ overflow: "hidden" }}>
      <div className="px-4 py-3" style={{ borderBottom: "1px solid var(--border)" }}>
        <span className={L} style={{ color: "var(--text-muted)" }}>KELLY CRITERION — GLOBAL QUARTER-KELLY SIZING</span>
      </div>
      <DataTable columns={kellyColumns} data={[
        { instrument: "EUR_USD", kellyPercent: 8.4, optimalFraction: 0.084, edge: 0.38, recentWinRate: 68.2, suggestedSize: 4.8 },
        { instrument: "GBP_USD", kellyPercent: 7.1, optimalFraction: 0.071, edge: 0.24, recentWinRate: 63.8, suggestedSize: 3.0 },
        { instrument: "BTC_USD", kellyPercent: 9.8, optimalFraction: 0.098, edge: 0.52, recentWinRate: 61.4, suggestedSize: 3.9 },
        { instrument: "ETH_USD", kellyPercent: 8.2, optimalFraction: 0.082, edge: 0.31, recentWinRate: 58.9, suggestedSize: 3.1 },
        { instrument: "XAU_USD", kellyPercent: 9.2, optimalFraction: 0.092, edge: 0.46, recentWinRate: 71.4, suggestedSize: 5.4 },
        { instrument: "SOL_USD", kellyPercent: 10.4, optimalFraction: 0.104, edge: -0.08, recentWinRate: 56.2, suggestedSize: 1.5 },
      ] as KellyData[]} rowKey={(r) => r.instrument} />
    </Panel>
  );
}

// ── 5. EV Distribution ────────────────────────────────────────────────

function EvTool() {
  const evData: EvDataPoint[] = [
    { ev: 0.42, pnl: 1.8, taken: true }, { ev: 0.38, pnl: 2.3, taken: true }, { ev: 0.15, pnl: -1.0, taken: true },
    { ev: 0.52, pnl: 2.6, taken: true }, { ev: -0.12, pnl: -0.8, taken: false }, { ev: 0.28, pnl: 1.4, taken: true },
    { ev: 0.61, pnl: 1.9, taken: true }, { ev: -0.35, pnl: -1.2, taken: false }, { ev: 0.19, pnl: -1.0, taken: true },
    { ev: 0.45, pnl: 2.1, taken: true }, { ev: -0.08, pnl: 0.3, taken: false }, { ev: 0.33, pnl: 1.6, taken: true },
    { ev: 0.72, pnl: 2.8, taken: true }, { ev: -0.22, pnl: -1.4, taken: false }, { ev: 0.11, pnl: -1.0, taken: true },
    { ev: 0.55, pnl: 1.2, taken: true }, { ev: 0.08, pnl: 0.5, taken: false }, { ev: 0.48, pnl: 2.4, taken: true },
    { ev: -0.41, pnl: -1.8, taken: false }, { ev: 0.36, pnl: 1.1, taken: true }, { ev: 0.64, pnl: 3.1, taken: true },
    { ev: -0.18, pnl: -0.6, taken: false }, { ev: 0.29, pnl: -1.0, taken: true }, { ev: 0.41, pnl: 1.7, taken: true },
    { ev: 0.57, pnl: 2.2, taken: true }, { ev: -0.28, pnl: -1.1, taken: false }, { ev: 0.22, pnl: 1.5, taken: true },
    { ev: 0.39, pnl: 0.8, taken: true }, { ev: 0.68, pnl: 2.9, taken: true }, { ev: -0.15, pnl: -0.4, taken: false },
  ];
  const takenData = evData.filter((d) => d.taken);
  const skippedData = evData.filter((d) => !d.taken);
  const meanEv = evData.length > 0 ? evData.reduce((s, d) => s + d.ev, 0) / evData.length : 0;
  const meanTakenEv = takenData.length > 0 ? takenData.reduce((s, d) => s + d.ev, 0) / takenData.length : 0;

  // Histogram buckets
  const histogram = useMemo(() => {
    const buckets: { range: string; count: number; midpoint: number }[] = [];
    for (let lo = -2; lo < 3; lo += 0.5) {
      const hi = lo + 0.5;
      const count = evData.filter((d) => d.ev >= lo && d.ev < hi).length;
      buckets.push({ range: `${lo.toFixed(1)}`, count, midpoint: (lo + hi) / 2 });
    }
    return buckets;
  }, []);

  return (
    <div className="flex flex-col gap-4">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <StatCard label="Mean EV (All)" value={`${meanEv.toFixed(2)}R`} trend={meanEv > 0 ? "up" : "down"} />
        <StatCard label="Mean EV (Taken)" value={`${meanTakenEv.toFixed(2)}R`} trend={meanTakenEv > 0 ? "up" : "down"} />
        <StatCard label="Taken / Total" value={`${takenData.length} / ${evData.length}`} />
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* EV Histogram */}
        <Panel style={{ padding: "16px 16px 8px" }}>
          <span className={L} style={{ color: "var(--text-muted)", display: "block", marginBottom: 12 }}>EV DISTRIBUTION</span>
          <div style={{ width: "100%", height: 200 }}>
            <ResponsiveContainer>
              <BarChart data={histogram} margin={{ top: 4, right: 8, bottom: 0, left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="range" tick={{ fontSize: 8, fill: "var(--text-muted)" }} axisLine={{ stroke: "var(--border)" }} tickLine={false} />
                <YAxis tick={{ fontSize: 9, fill: "var(--text-muted)" }} axisLine={false} tickLine={false} width={24} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0]!.payload as { range: string; count: number };
                    return (
                      <div style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-light)", borderRadius: "var(--radius-xs)", padding: "6px 10px", fontSize: 11 }}>
                        <div style={{ color: "var(--text-muted)", fontSize: 9 }}>EV {d.range}</div>
                        <div style={{ color: "var(--text-primary)", fontWeight: 600 }}>{d.count} trades</div>
                      </div>
                    );
                  }}
                  cursor={{ fill: "rgba(255,255,255,0.03)" }}
                />
                <Bar dataKey="count" radius={[2, 2, 0, 0]} maxBarSize={20}>
                  {histogram.map((entry, i) => (
                    <Cell key={i} fill={entry.midpoint >= 0 ? "var(--accent-green)" : "var(--accent-red)"} fillOpacity={0.6} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        {/* EV vs Actual P&L Scatter */}
        <Panel style={{ padding: "16px 16px 8px" }}>
          <span className={L} style={{ color: "var(--text-muted)", display: "block", marginBottom: 12 }}>EV vs ACTUAL P&L</span>
          <div style={{ width: "100%", height: 200 }}>
            <ResponsiveContainer>
              <ScatterChart margin={{ top: 4, right: 8, bottom: 0, left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  dataKey="ev" name="EV" type="number"
                  tick={{ fontSize: 9, fill: "var(--text-muted)" }}
                  axisLine={{ stroke: "var(--border)" }}
                  tickLine={false}
                  label={{ value: "EV (R)", position: "bottom", offset: -2, style: { fontSize: 8, fill: "var(--text-muted)" } }}
                />
                <YAxis
                  dataKey="pnl" name="P&L" type="number"
                  tick={{ fontSize: 9, fill: "var(--text-muted)" }}
                  axisLine={false}
                  tickLine={false}
                  width={32}
                  label={{ value: "P&L (R)", angle: -90, position: "insideLeft", style: { fontSize: 8, fill: "var(--text-muted)" } }}
                />
                <ZAxis range={[20, 20]} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0]!.payload as { ev: number; pnl: number; taken: boolean };
                    return (
                      <div style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-light)", borderRadius: "var(--radius-xs)", padding: "6px 10px", fontSize: 11 }}>
                        <div style={{ color: "var(--text-muted)", fontSize: 9 }}>EV: {d.ev.toFixed(2)}R | P&L: {d.pnl.toFixed(2)}R</div>
                        <div style={{ color: d.taken ? "var(--accent-green)" : "var(--text-muted)", fontWeight: 600 }}>{d.taken ? "Taken" : "Skipped"}</div>
                      </div>
                    );
                  }}
                />
                <Scatter data={takenData} fill="var(--accent-green)" fillOpacity={0.6} />
                <Scatter data={skippedData} fill="var(--text-muted)" fillOpacity={0.3} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>
    </div>
  );
}

// ── 6. Lead-Lag Analysis ──────────────────────────────────────────────

function LeadLagTool() {
  const leadLagPairs: LeadLagPair[] = [
    {
      instrumentA: "BTC_USD", instrumentB: "ETH_USD",
      lags: [
        { lag: -5, correlation: 0.42 }, { lag: -4, correlation: 0.51 }, { lag: -3, correlation: 0.62 },
        { lag: -2, correlation: 0.74 }, { lag: -1, correlation: 0.85 }, { lag: 0, correlation: 0.89 },
        { lag: 1, correlation: 0.78 }, { lag: 2, correlation: 0.65 }, { lag: 3, correlation: 0.52 },
        { lag: 4, correlation: 0.41 }, { lag: 5, correlation: 0.33 },
      ],
    },
    {
      instrumentA: "BTC_USD", instrumentB: "SOL_USD",
      lags: [
        { lag: -5, correlation: 0.28 }, { lag: -4, correlation: 0.38 }, { lag: -3, correlation: 0.48 },
        { lag: -2, correlation: 0.61 }, { lag: -1, correlation: 0.72 }, { lag: 0, correlation: 0.74 },
        { lag: 1, correlation: 0.68 }, { lag: 2, correlation: 0.55 }, { lag: 3, correlation: 0.42 },
        { lag: 4, correlation: 0.31 }, { lag: 5, correlation: 0.22 },
      ],
    },
    {
      instrumentA: "DXY", instrumentB: "EUR_USD",
      lags: [
        { lag: -5, correlation: 0.55 }, { lag: -4, correlation: 0.64 }, { lag: -3, correlation: 0.72 },
        { lag: -2, correlation: 0.82 }, { lag: -1, correlation: 0.91 }, { lag: 0, correlation: 0.95 },
        { lag: 1, correlation: 0.88 }, { lag: 2, correlation: 0.76 }, { lag: 3, correlation: 0.62 },
        { lag: 4, correlation: 0.48 }, { lag: 5, correlation: 0.38 },
      ],
    },
    {
      instrumentA: "XAU_USD", instrumentB: "EUR_USD",
      lags: [
        { lag: -5, correlation: 0.12 }, { lag: -4, correlation: 0.18 }, { lag: -3, correlation: 0.24 },
        { lag: -2, correlation: 0.30 }, { lag: -1, correlation: 0.34 }, { lag: 0, correlation: 0.34 },
        { lag: 1, correlation: 0.31 }, { lag: 2, correlation: 0.26 }, { lag: 3, correlation: 0.20 },
        { lag: 4, correlation: 0.15 }, { lag: 5, correlation: 0.10 },
      ],
    },
    {
      instrumentA: "ETH_USD", instrumentB: "SOL_USD",
      lags: [
        { lag: -5, correlation: 0.35 }, { lag: -4, correlation: 0.45 }, { lag: -3, correlation: 0.56 },
        { lag: -2, correlation: 0.67 }, { lag: -1, correlation: 0.76 }, { lag: 0, correlation: 0.78 },
        { lag: 1, correlation: 0.71 }, { lag: 2, correlation: 0.58 }, { lag: 3, correlation: 0.44 },
        { lag: 4, correlation: 0.34 }, { lag: 5, correlation: 0.25 },
      ],
    },
    {
      instrumentA: "BTC_USD", instrumentB: "XAU_USD",
      lags: [
        { lag: -5, correlation: 0.08 }, { lag: -4, correlation: 0.12 }, { lag: -3, correlation: 0.16 },
        { lag: -2, correlation: 0.19 }, { lag: -1, correlation: 0.21 }, { lag: 0, correlation: 0.21 },
        { lag: 1, correlation: 0.18 }, { lag: 2, correlation: 0.14 }, { lag: 3, correlation: 0.10 },
        { lag: 4, correlation: 0.07 }, { lag: 5, correlation: 0.05 },
      ],
    },
  ];
  const [selectedPair, setSelectedPair] = useState(0);
  const pair = leadLagPairs[selectedPair];

  if (!pair) {
    return (
      <Panel className="p-8" style={{ textAlign: "center" }}>
        <span className={B} style={{ color: "var(--text-muted)" }}>No lead-lag data available</span>
      </Panel>
    );
  }

  const data = pair.lags.map((l) => ({ lag: l.lag, correlation: l.correlation }));
  const peakLag = pair.lags.length > 0
    ? pair.lags.reduce((max, l) => l.correlation > max.correlation ? l : max, pair.lags[0]!)
    : { lag: 0, correlation: 0 };

  return (
    <div className="flex flex-col gap-4">
      {/* Pair selector */}
      <div className="flex items-center gap-3">
        <span className={L} style={{ color: "var(--text-muted)" }}>PAIR:</span>
        {leadLagPairs.map((p, i) => (
          <button
            key={i}
            onClick={() => setSelectedPair(i)}
            className="heading cursor-pointer"
            style={{
              fontSize: 10,
              padding: "6px 14px",
              borderRadius: "var(--radius-xs)",
              border: "1px solid",
              borderColor: selectedPair === i ? "var(--text-primary)" : "var(--border)",
              background: selectedPair === i ? "var(--text-primary)" : "transparent",
              color: selectedPair === i ? "var(--bg-primary)" : "var(--text-muted)",
              transition: "all 150ms ease",
            }}
          >
            {p.instrumentA.replace("_", "/")} / {p.instrumentB.replace("_", "/")}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-3">
        <StatCard label="Peak Correlation" value={peakLag.correlation.toFixed(2)} trend="up" />
        <StatCard label="Peak Lag" value={`${peakLag.lag} bars`} />
        <StatCard
          label="Lead/Lag"
          value={peakLag.lag < 0 ? `${pair.instrumentA} leads` : peakLag.lag > 0 ? `${pair.instrumentB} leads` : "Synchronous"}
        />
      </div>

      <Panel style={{ padding: "16px 16px 8px" }}>
        <span className={L} style={{ color: "var(--text-muted)", display: "block", marginBottom: 12 }}>
          CROSS-CORRELATION FUNCTION
        </span>
        <div style={{ width: "100%", height: 240 }}>
          <ResponsiveContainer>
            <LineChart data={data} margin={{ top: 4, right: 16, bottom: 0, left: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis
                dataKey="lag"
                tick={{ fontSize: 10, fill: "var(--text-muted)" }}
                axisLine={{ stroke: "var(--border)" }}
                tickLine={false}
                label={{ value: "Lag (bars)", position: "bottom", offset: -2, style: { fontSize: 9, fill: "var(--text-muted)" } }}
              />
              <YAxis
                tick={{ fontSize: 10, fill: "var(--text-muted)" }}
                axisLine={false}
                tickLine={false}
                domain={[0, 1]}
                width={36}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const d = payload[0]!.payload as { lag: number; correlation: number };
                  return (
                    <div style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-light)", borderRadius: "var(--radius-xs)", padding: "6px 10px", fontSize: 11 }}>
                      <div style={{ color: "var(--text-muted)", fontSize: 9 }}>Lag: {d.lag}</div>
                      <div style={{ color: "var(--text-primary)", fontWeight: 600 }}>r = {d.correlation.toFixed(3)}</div>
                    </div>
                  );
                }}
              />
              <Line
                type="monotone"
                dataKey="correlation"
                stroke="var(--text-primary)"
                strokeWidth={2}
                dot={{ r: 4, fill: "var(--bg-surface)", stroke: "var(--text-primary)", strokeWidth: 2 }}
                activeDot={{ r: 5, fill: "var(--text-primary)" }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Panel>
    </div>
  );
}

// ── 7. Strategy Monitor ───────────────────────────────────────────────

function StrategyTool() {
  const [modeFilter, setModeFilter] = useState("all");
  const strategies: StrategyInfo[] = [
    { id: "S1", name: "Spot Trend Following", mode: "Crypto", description: "Buy/sell on HTF trend + ML confirmation across DEXes", status: "active", trades: 187, winRate: 61.4, avgRr: 2.4, pnl: "+$8,142" },
    { id: "S4", name: "Perps Swing", mode: "Crypto", description: "Leveraged positions on Hyperliquid with ICT structure entries", status: "active", trades: 94, winRate: 58.5, avgRr: 2.8, pnl: "+$5,240" },
    { id: "S6", name: "News Snap Trade", mode: "Cross-Market", description: "Trade breaking news and economic events with sentiment analysis", status: "active", trades: 42, winRate: 64.3, avgRr: 1.8, pnl: "+$2,180" },
    { id: "S20", name: "Risk Rotation", mode: "Cross-Market", description: "Auto-rotate between risk-on crypto and risk-off gold based on VIX + macro", status: "active", trades: 38, winRate: 71.1, avgRr: 1.6, pnl: "+$3,420" },
    { id: "S22", name: "OB-FVG Sniper", mode: "ICT/SMC", description: "Order block + fair value gap confluence entries on forex majors", status: "active", trades: 142, winRate: 68.2, avgRr: 2.1, pnl: "+$6,840" },
    { id: "S23", name: "Breaker Reversal", mode: "ICT/SMC", description: "Breaker block reversals after liquidity sweeps with HTF alignment", status: "active", trades: 76, winRate: 65.8, avgRr: 2.3, pnl: "+$4,180" },
    { id: "S24", name: "Liquidity Sweep", mode: "ICT/SMC", description: "Trap equal highs/lows sweeps into OBs with displacement confirmation", status: "active", trades: 68, winRate: 63.2, avgRr: 2.5, pnl: "+$3,920" },
    { id: "S25", name: "Silver Bullet", mode: "ICT/SMC", description: "10:00-11:00 NY time FVG entries during high-volume window", status: "paused", trades: 31, winRate: 58.1, avgRr: 1.9, pnl: "+$1,240" },
    { id: "S3", name: "Cross-DEX Arb", mode: "Arbitrage", description: "Exploit price differences across DEXes with CCTP bridging", status: "active", trades: 156, winRate: 82.1, avgRr: 0.8, pnl: "+$4,680" },
    { id: "S2", name: "APR Farming", mode: "Yield", description: "Auto-compound yield across Cetus, Turbos, Raydium pools", status: "active", trades: 0, winRate: 0, avgRr: 0, pnl: "+$2,840" },
  ];
  const modes = ["all", ...new Set(strategies.map((s) => s.mode))];

  const filtered = modeFilter === "all" ? strategies : strategies.filter((s) => s.mode === modeFilter);
  const activeCount = strategies.filter((s) => s.status === "active").length;
  const totalPnl = strategies.length > 0 ? strategies.reduce((s, st) => s + parseFloat(st.pnl.replace(/[$,+]/g, "")), 0) : 0;

  const strategyColumns: Column<StrategyInfo>[] = [
    { key: "id", label: "ID", render: (r) => <span className={V} style={{ color: "var(--text-muted)" }}>{r.id}</span> },
    { key: "name", label: "Strategy", render: (r) => <span className={V} style={{ color: "var(--text-primary)" }}>{r.name}</span> },
    { key: "mode", label: "Mode", render: (r) => <Badge variant="default">{r.mode}</Badge> },
    {
      key: "status", label: "Status", render: (r) => (
        <Badge variant={r.status === "active" ? "green" : r.status === "paused" ? "yellow" : "default"}>
          {r.status.toUpperCase()}
        </Badge>
      ),
    },
    { key: "trades", label: "Trades", align: "right" },
    {
      key: "winRate", label: "Win Rate", align: "right", render: (r) => (
        <span className={V} style={{ color: r.winRate > 65 ? "var(--accent-green)" : r.winRate > 0 ? "var(--text-primary)" : "var(--text-muted)" }}>
          {r.winRate > 0 ? `${r.winRate.toFixed(1)}%` : "—"}
        </span>
      ),
    },
    {
      key: "avgRr", label: "Avg R:R", align: "right", render: (r) => (
        <span className={V}>{r.avgRr > 0 ? r.avgRr.toFixed(1) : "—"}</span>
      ),
    },
    {
      key: "pnl", label: "P&L", align: "right", render: (r) => (
        <span className={V} style={{ color: r.pnl.startsWith("+") ? "var(--accent-green)" : r.pnl.startsWith("-") ? "var(--accent-red)" : "var(--text-muted)" }}>
          {r.pnl}
        </span>
      ),
    },
    {
      key: "description", label: "Description", render: (r) => (
        <span className={B} style={{ color: "var(--text-muted)", fontSize: 10 }}>{r.description}</span>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-3 gap-3">
        <StatCard label="Active Strategies" value={`${activeCount} / ${strategies.length}`} />
        <StatCard label="Total Strategy P&L" value={`+$${totalPnl.toFixed(2)}`} trend="up" />
        <StatCard label="Modes Active" value={String(modes.length - 1)} />
      </div>

      {/* Mode filter */}
      <div className="flex items-center gap-2 flex-wrap">
        {modes.map((m) => (
          <PillButton
            key={m}
            variant="toggle"
            active={modeFilter === m}
            label={m === "all" ? "All" : m}
            onClick={() => setModeFilter(m)}
          />
        ))}
      </div>

      <Panel style={{ overflow: "hidden" }}>
        <DataTable columns={strategyColumns} data={filtered} rowKey={(r) => r.id} />
        <div className="px-4 py-2" style={{ borderTop: "1px solid var(--border)" }}>
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 10 }}>
            {filtered.length} strategies &middot; 10 execution modes &middot; S1-S27
          </span>
        </div>
      </Panel>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────

export default function ToolsPage() {
  const [activeTab, setActiveTab] = useState<ToolTab>("instrument");

  return (
    <div className="flex flex-col gap-4 h-full overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <SectionLabel className="mb-0">Quant Tools</SectionLabel>
        <div className="flex items-center gap-1" style={{ background: "var(--bg-elevated)", borderRadius: "var(--radius-xs)", padding: 2 }}>
          {TABS.map((tab) => (
            <PillButton key={tab.key} variant="tab" active={activeTab === tab.key} label={tab.label} onClick={() => setActiveTab(tab.key)} />
          ))}
        </div>
      </div>

      {/* Active tool content */}
      {activeTab === "instrument" && <InstrumentTool />}
      {activeTab === "correlation" && <CorrelationTool />}
      {activeTab === "regime" && <RegimeTool />}
      {activeTab === "volatility" && <VolatilityTool />}
      {activeTab === "kelly" && <KellyTool />}
      {activeTab === "ev" && <EvTool />}
      {activeTab === "lead-lag" && <LeadLagTool />}
      {activeTab === "strategies" && <StrategyTool />}
    </div>
  );
}
