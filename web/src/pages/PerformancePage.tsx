import { useState, useMemo, useEffect } from "react";
import { authHeaders } from "@/lib/api";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Cell, AreaChart, Area,
} from "recharts";
import { Panel } from "@/components/ui/Panel";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { StatCard } from "@/components/ui/StatCard";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { PillButton } from "@/components/ui/PillButton";
import { ChartTooltip } from "@/components/ui/ChartTooltip";
import { V, L, B } from "@/components/ui/typography";
import type { BreakdownRow } from "@/types/dashboard";

const performanceDefault = {
  sharpe: 0, sortino: 0, winRate: 0, maxDrawdown: 0, totalPnl: 0,
  totalTrades: 0, totalWins: 0, totalLosses: 0,
};
const equityCurveDefault: number[] = [];
const monthlyPnlDefault: { month: string; pnl: number }[] = [];
const breakdownByInstrumentDefault: BreakdownRow[] = [];
const breakdownByModeDefault: BreakdownRow[] = [];
const breakdownByTradeTypeDefault: BreakdownRow[] = [];
const breakdownBySessionDefault: BreakdownRow[] = [];

// ── P&L Distribution (generated deterministically) ────────────────────

// P&L distribution — empty until real trade data is available
const pnlDistribution: { range: string; count: number; midpoint: number }[] = [];

type CategoryFilter = "all" | "broker" | "crypto";
type DateRange = "7D" | "30D" | "90D" | "ALL";
type BreakdownTab = "instrument" | "mode" | "tradeType" | "session";

// ── Breakdown columns ─────────────────────────────────────────────────

const breakdownColumns: Column<BreakdownRow>[] = [
  {
    key: "label", label: "Label", render: (r) => (
      <span className={V} style={{ color: "var(--text-primary)" }}>{r.label}</span>
    ),
  },
  { key: "trades", label: "Trades", align: "right" },
  { key: "wins", label: "Wins", align: "right" },
  { key: "losses", label: "Losses", align: "right" },
  {
    key: "winRate", label: "Win Rate", align: "right", render: (r) => (
      <span className={V} style={{ color: "var(--text-primary)" }}>{r.winRate}</span>
    ),
  },
  {
    key: "pnl", label: "P&L", align: "right", render: (r) => (
      <span className={V} style={{ color: r.pnl.startsWith("+") ? "var(--accent-green)" : "var(--accent-red)" }}>
        {r.pnl}
      </span>
    ),
  },
];

// ── Main Page ──────────────────────────────────────────────────────────

export default function PerformancePage() {
  const [dateRange, setDateRange] = useState<DateRange>("90D");
  const [breakdownTab, setBreakdownTab] = useState<BreakdownTab>("instrument");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [performance, setPerformance] = useState(performanceDefault);
  const [equityCurve, setEquityCurve] = useState(equityCurveDefault);
  const [monthlyPnl, setMonthlyPnl] = useState(monthlyPnlDefault);
  const [breakdownByInstrument, setBreakdownByInstrument] = useState(breakdownByInstrumentDefault);
  const [breakdownByMode, setBreakdownByMode] = useState(breakdownByModeDefault);
  const [breakdownByTradeType, setBreakdownByTradeType] = useState(breakdownByTradeTypeDefault);
  const [breakdownBySession, setBreakdownBySession] = useState(breakdownBySessionDefault);

  // Fetch account summary for performance metrics
  useEffect(() => {
    fetch("/api/account/summary", { headers: { ...authHeaders() }, signal: AbortSignal.timeout(5000) })
      .then((r) => r.json())
      .then((data) => {
        setPerformance({
          sharpe: data.sharpeRatio ?? data.sharpe ?? 0,
          sortino: data.sortino ?? 0,
          winRate: data.winRate ?? 0,
          maxDrawdown: data.maxDrawdown ?? 0,
          totalPnl: data.totalPnl ?? 0,
          totalTrades: data.totalTrades ?? 0,
          totalWins: data.totalWins ?? 0,
          totalLosses: data.totalLosses ?? 0,
        });
        if (Array.isArray(data.equityCurve)) setEquityCurve(data.equityCurve);
        if (Array.isArray(data.monthlyPnl)) setMonthlyPnl(data.monthlyPnl);
        if (Array.isArray(data.breakdownByInstrument)) setBreakdownByInstrument(data.breakdownByInstrument);
        if (Array.isArray(data.breakdownByMode)) setBreakdownByMode(data.breakdownByMode);
        if (Array.isArray(data.breakdownByTradeType)) setBreakdownByTradeType(data.breakdownByTradeType);
        if (Array.isArray(data.breakdownBySession)) setBreakdownBySession(data.breakdownBySession);
      })
      .catch(() => {});
  }, []);

  const p = performance;

  // Equity curve data — slice by date range
  const equityData = useMemo(() => {
    const sliceMap: Record<DateRange, number> = { "7D": 7, "30D": 30, "90D": 90, ALL: equityCurve.length || 1 };
    const count = sliceMap[dateRange];
    const sliced = equityCurve.slice(-count);
    return sliced.map((v, i) => ({ day: i + 1, value: v }));
  }, [dateRange, equityCurve]);

  // Monthly P&L for bar chart
  const monthlyData = useMemo(() => monthlyPnl.map((m) => ({ ...m })), [monthlyPnl]);

  // Active breakdown data
  const breakdownData = useMemo(() => {
    if (breakdownTab === "instrument") return breakdownByInstrument;
    if (breakdownTab === "mode") return breakdownByMode;
    if (breakdownTab === "session") return breakdownBySession;
    return breakdownByTradeType;
  }, [breakdownTab, breakdownByInstrument, breakdownByMode, breakdownBySession, breakdownByTradeType]);

  return (
    <div className="flex flex-col gap-4 h-full overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <SectionLabel className="mb-0">Performance</SectionLabel>
        <div className="flex items-center gap-2">
          <PillButton variant="toggle" active={categoryFilter === "all"} label="All" onClick={() => setCategoryFilter("all")} />
          <PillButton variant="toggle" active={categoryFilter === "broker"} label="Broker Only" onClick={() => setCategoryFilter("broker")} />
          <PillButton variant="toggle" active={categoryFilter === "crypto"} label="Crypto Only" onClick={() => setCategoryFilter("crypto")} />
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-5 gap-3">
        <StatCard label="Sharpe Ratio" value={p.sharpe ? p.sharpe.toFixed(2) : "—"} trend={p.sharpe > 1.5 ? "up" : undefined} />
        <StatCard label="Sortino Ratio" value={p.sortino ? p.sortino.toFixed(2) : "—"} trend={p.sortino > 2 ? "up" : undefined} />
        <StatCard label="Win Rate" value={p.winRate ? `${p.winRate}%` : "—"} trend={p.winRate > 60 ? "up" : undefined} />
        <StatCard label="Max Drawdown" value={p.maxDrawdown ? `${p.maxDrawdown}%` : "—"} trend={p.maxDrawdown ? "down" : undefined} />
        <StatCard label="Total P&L" value={p.totalPnl ? `+$${p.totalPnl.toLocaleString()}` : "$0"} trend={p.totalPnl > 0 ? "up" : undefined} />
      </div>

      {/* Equity Curve */}
      <Panel style={{ padding: "16px 16px 8px" }}>
        <div className="flex items-center justify-between mb-3">
          <span className={L} style={{ color: "var(--text-muted)" }}>EQUITY CURVE</span>
          <div className="flex items-center gap-1" style={{ background: "var(--bg-elevated)", borderRadius: "var(--radius-xs)", padding: 2 }}>
            {(["7D", "30D", "90D", "ALL"] as DateRange[]).map((r) => (
              <PillButton variant="range" key={r} active={dateRange === r} label={r} onClick={() => setDateRange(r)} />
            ))}
          </div>
        </div>
        <div style={{ width: "100%", height: 240 }}>
          <ResponsiveContainer>
            <AreaChart data={equityData} margin={{ top: 4, right: 8, bottom: 0, left: 8 }}>
              <defs>
                <linearGradient id="equityGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--text-secondary)" stopOpacity={0.15} />
                  <stop offset="100%" stopColor="var(--text-secondary)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="day"
                tick={{ fontSize: 9, fill: "var(--text-muted)" }}
                axisLine={{ stroke: "var(--border)" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 9, fill: "var(--text-muted)" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v: number) => `$${(v / 1000).toFixed(1)}k`}
                domain={["dataMin - 100", "dataMax + 100"]}
                width={52}
              />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  const val = payload[0]!.value as number;
                  return (
                    <div style={{
                      background: "var(--bg-elevated)",
                      border: "1px solid var(--border-light)",
                      borderRadius: "var(--radius-xs)",
                      padding: "6px 10px",
                      fontSize: 11,
                      fontFamily: "var(--font-mono, monospace)",
                    }}>
                      <div style={{ color: "var(--text-muted)", fontSize: 9, marginBottom: 2 }}>Day {label}</div>
                      <div style={{ color: "var(--text-primary)", fontWeight: 600 }}>${val.toLocaleString()}</div>
                    </div>
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke="var(--text-secondary)"
                strokeWidth={1.5}
                fill="url(#equityGrad)"
                dot={false}
                activeDot={{ r: 3, fill: "var(--text-primary)", stroke: "var(--bg-surface)", strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Panel>

      {/* Monthly P&L + P&L Distribution */}
      <div className="grid grid-cols-2 gap-4">
        {/* Monthly P&L Bar Chart */}
        <Panel style={{ padding: "16px 16px 8px" }}>
          <span className={L} style={{ color: "var(--text-muted)", display: "block", marginBottom: 12 }}>
            MONTHLY P&L
          </span>
          <div style={{ width: "100%", height: 200 }}>
            <ResponsiveContainer>
              <BarChart data={monthlyData} margin={{ top: 4, right: 8, bottom: 0, left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 9, fill: "var(--text-muted)" }}
                  axisLine={{ stroke: "var(--border)" }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 9, fill: "var(--text-muted)" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => `$${v}`}
                  width={44}
                />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
                <Bar dataKey="pnl" radius={[2, 2, 0, 0]} maxBarSize={28}>
                  {monthlyData.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={entry.pnl >= 0 ? "var(--accent-green)" : "var(--accent-red)"}
                      fillOpacity={0.7}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        {/* P&L Distribution Histogram */}
        <Panel style={{ padding: "16px 16px 8px" }}>
          <span className={L} style={{ color: "var(--text-muted)", display: "block", marginBottom: 12 }}>
            P&L DISTRIBUTION
          </span>
          <div style={{ width: "100%", height: 200 }}>
            <ResponsiveContainer>
              <BarChart data={pnlDistribution} margin={{ top: 4, right: 8, bottom: 0, left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="range"
                  tick={{ fontSize: 7, fill: "var(--text-muted)" }}
                  axisLine={{ stroke: "var(--border)" }}
                  tickLine={false}
                  interval={1}
                />
                <YAxis
                  tick={{ fontSize: 9, fill: "var(--text-muted)" }}
                  axisLine={false}
                  tickLine={false}
                  width={28}
                />
                <Tooltip content={<ChartTooltip format={(v) => `${v} trades`} />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
                <Bar dataKey="count" radius={[2, 2, 0, 0]} maxBarSize={24}>
                  {pnlDistribution.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={entry.midpoint >= 0 ? "var(--accent-green)" : "var(--accent-red)"}
                      fillOpacity={0.6}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      {/* Breakdown Tables */}
      <Panel style={{ overflow: "hidden" }}>
        <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: "1px solid var(--border)" }}>
          <span className={L} style={{ color: "var(--text-muted)" }}>BREAKDOWN</span>
          <div className="flex items-center gap-1" style={{ background: "var(--bg-elevated)", borderRadius: "var(--radius-xs)", padding: 2 }}>
            <PillButton variant="tab" active={breakdownTab === "instrument"} label="By Instrument" onClick={() => setBreakdownTab("instrument")} />
            <PillButton variant="tab" active={breakdownTab === "mode"} label="By Mode" onClick={() => setBreakdownTab("mode")} />
            <PillButton variant="tab" active={breakdownTab === "tradeType"} label="By Trade Type" onClick={() => setBreakdownTab("tradeType")} />
            <PillButton variant="tab" active={breakdownTab === "session"} label="By Session" onClick={() => setBreakdownTab("session")} />
          </div>
        </div>
        <DataTable
          columns={breakdownColumns}
          data={breakdownData}
          rowKey={(r) => r.label}
        />
        <div className="px-4 py-2" style={{ borderTop: "1px solid var(--border)" }}>
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 10 }}>
            {p.totalTrades} total trades &middot; {p.totalWins}W / {p.totalLosses}L
          </span>
        </div>
      </Panel>
    </div>
  );
}
