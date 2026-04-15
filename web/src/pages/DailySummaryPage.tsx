import { useState, useMemo, useCallback } from "react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Panel } from "@/components/ui/Panel";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { StatCard } from "@/components/ui/StatCard";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { V, L, B } from "@/components/ui/typography";
import type { BreakdownRow } from "@/types/dashboard";

const defaultSummary = {
  date: new Date().toISOString().slice(0, 10),
  totalPnl: 0,
  tradeCount: 0,
  winRate: 0,
  avgDuration: "—",
  bestTrade: { instrument: "—", direction: "long", pnl: 0, duration: "—" },
  worstTrade: { instrument: "—", direction: "long", pnl: 0, duration: "—" },
  intradayEquity: [] as number[],
  byInstrument: [] as BreakdownRow[],
  byMode: [] as BreakdownRow[],
  totalFees: 0,
};

// ── Calendar Picker ───────────────────────────────────────────────────

const DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function CalendarPicker({ selectedDate, onSelect, onClose }: {
  selectedDate: string; onSelect: (date: string) => void; onClose: () => void;
}) {
  const sel = new Date(selectedDate + "T00:00:00");
  const [viewYear, setViewYear] = useState(sel.getFullYear());
  const [viewMonth, setViewMonth] = useState(sel.getMonth());

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

  const cells: { day: number; inMonth: boolean; dateStr: string }[] = [];
  // Previous month trailing days
  for (let i = firstDay - 1; i >= 0; i--) {
    const d = prevMonthDays - i;
    const dt = new Date(viewYear, viewMonth - 1, d);
    cells.push({ day: d, inMonth: false, dateStr: dt.toISOString().slice(0, 10) });
  }
  // Current month
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(viewYear, viewMonth, d);
    cells.push({ day: d, inMonth: true, dateStr: dt.toISOString().slice(0, 10) });
  }
  // Next month leading days
  const remaining = 42 - cells.length;
  for (let d = 1; d <= remaining; d++) {
    const dt = new Date(viewYear, viewMonth + 1, d);
    cells.push({ day: d, inMonth: false, dateStr: dt.toISOString().slice(0, 10) });
  }

  const prevMonth = () => {
    if (viewMonth === 0) { setViewYear((y) => y - 1); setViewMonth(11); }
    else setViewMonth((m) => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewYear((y) => y + 1); setViewMonth(0); }
    else setViewMonth((m) => m + 1);
  };

  return (
    <>
      <div style={{ position: "fixed", inset: 0, zIndex: 49 }} onClick={onClose} />
      <div style={{
        position: "absolute", top: "calc(100% + 6px)", right: 0, zIndex: 50, width: 280,
        background: "var(--bg-surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)",
        padding: 12, boxShadow: "0 4px 20px rgba(0,0,0,0.4)",
      }}>
        {/* Month/Year nav */}
        <div className="flex items-center justify-between mb-3">
          <button onClick={prevMonth} className="cursor-pointer" style={{ background: "none", border: "none", color: "var(--text-secondary)", fontSize: 16, padding: "2px 6px" }}>&lsaquo;</button>
          <span className={V} style={{ color: "var(--text-primary)", fontSize: 12 }}>{MONTHS[viewMonth]} {viewYear}</span>
          <button onClick={nextMonth} className="cursor-pointer" style={{ background: "none", border: "none", color: "var(--text-secondary)", fontSize: 16, padding: "2px 6px" }}>&rsaquo;</button>
        </div>

        {/* Day headers */}
        <div className="grid grid-cols-7 gap-0 mb-1">
          {DAYS.map((d) => (
            <div key={d} className="text-center" style={{ fontSize: 9, color: "var(--text-muted)", padding: "2px 0", fontWeight: 600 }}>{d}</div>
          ))}
        </div>

        {/* Day grid */}
        <div className="grid grid-cols-7 gap-0">
          {cells.map((cell, i) => {
            const isSelected = cell.dateStr === selectedDate;
            const isToday = cell.dateStr === today.toISOString().slice(0, 10);
            const isFuture = new Date(cell.dateStr) > today;
            return (
              <button
                key={i}
                onClick={() => { if (!isFuture && cell.inMonth) { onSelect(cell.dateStr); onClose(); } }}
                disabled={isFuture || !cell.inMonth}
                className="cursor-pointer"
                style={{
                  width: 36, height: 32, display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 11, fontWeight: isSelected ? 700 : 400, border: "none",
                  fontFamily: "var(--font-mono, monospace)",
                  background: isSelected ? "var(--text-primary)" : "transparent",
                  color: isSelected ? "var(--bg-primary)"
                    : !cell.inMonth ? "var(--border-light)"
                    : isFuture ? "var(--border-light)"
                    : isToday ? "var(--accent-green)"
                    : "var(--text-secondary)",
                  borderRadius: "var(--radius-xs)",
                  cursor: isFuture || !cell.inMonth ? "default" : "pointer",
                  opacity: isFuture || !cell.inMonth ? 0.3 : 1,
                }}
                onMouseEnter={(e) => { if (!isSelected && cell.inMonth && !isFuture) e.currentTarget.style.background = "var(--bg-elevated)"; }}
                onMouseLeave={(e) => { if (!isSelected) e.currentTarget.style.background = "transparent"; }}
              >
                {cell.day}
              </button>
            );
          })}
        </div>

        {/* Today shortcut */}
        <div className="flex justify-center mt-2">
          <button
            onClick={() => { onSelect(today.toISOString().slice(0, 10)); onClose(); }}
            className={`${L} cursor-pointer`}
            style={{ fontSize: 9, color: "var(--accent-green)", background: "none", border: "none", padding: "4px 8px" }}
          >
            TODAY
          </button>
        </div>
      </div>
    </>
  );
}

// ── Best/Worst Trade Card ─────────────────────────────────────────────

function TradeHighlight({ label, trade }: {
  label: string;
  trade: { instrument: string; direction: string; pnl: number; duration: string };
}) {
  const isPositive = trade.pnl >= 0;
  return (
    <Panel className="p-4">
      <span className={L} style={{ color: "var(--text-muted)", display: "block", marginBottom: 8, fontSize: 9 }}>
        {label}
      </span>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={V} style={{ color: "var(--text-primary)" }}>{trade.instrument.replace("_", "/")}</span>
          <Badge variant={trade.direction === "long" ? "green" : "red"}>
            {trade.direction.toUpperCase()}
          </Badge>
        </div>
        <span className={V} style={{ color: isPositive ? "var(--accent-green)" : "var(--accent-red)", fontSize: 14 }}>
          {isPositive ? "+" : ""}${trade.pnl.toFixed(2)}
        </span>
      </div>
      <span className={B} style={{ color: "var(--text-muted)", fontSize: 10, marginTop: 4, display: "block" }}>
        Duration: {trade.duration}
      </span>
    </Panel>
  );
}

// ── Breakdown columns ─────────────────────────────────────────────────

const breakdownColumns: Column<BreakdownRow>[] = [
  {
    key: "label", label: "Label", render: (r) => (
      <span className={V} style={{ color: "var(--text-primary)" }}>{r.label.replace("_", "/")}</span>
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

export default function DailySummaryPage() {
  const [selectedDate, setSelectedDate] = useState(defaultSummary.date);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const summary = defaultSummary;

  // Intraday equity chart data
  const equityData = useMemo(() =>
    summary.intradayEquity.map((v, i) => ({
      hour: `${String(i * 2).padStart(2, "0")}:00`,
      value: v,
    })),
  [summary.intradayEquity]);

  const navigateDate = useCallback((dir: -1 | 1) => {
    setSelectedDate((prev) => {
      const d = new Date(prev + "T00:00:00");
      d.setDate(d.getDate() + dir);
      return d.toISOString().slice(0, 10);
    });
  }, []);

  const today = new Date().toISOString().slice(0, 10);
  const isToday = selectedDate >= today;

  const [breakdownView, setBreakdownView] = useState<"instrument" | "mode">("instrument");

  return (
    <div className="flex flex-col gap-4 h-full overflow-y-auto">
      {/* Header with date nav */}
      <div className="flex items-center justify-between">
        <SectionLabel className="mb-0">Daily Summary</SectionLabel>
        <div className="flex items-center gap-2" style={{ position: "relative" }}>
          <button
            onClick={() => navigateDate(-1)}
            className="cursor-pointer"
            style={{
              width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center",
              background: "var(--bg-elevated)", border: "1px solid var(--border)", borderRadius: "var(--radius-xs)",
              color: "var(--text-secondary)", fontSize: 14,
            }}
          >
            &lsaquo;
          </button>
          <button
            onClick={() => setCalendarOpen((o) => !o)}
            className={`${V} cursor-pointer`}
            style={{
              color: "var(--text-primary)", padding: "4px 12px",
              background: calendarOpen ? "var(--bg-elevated)" : "transparent",
              border: "1px solid var(--border)", borderRadius: "var(--radius-xs)",
            }}
          >
            {selectedDate}
          </button>
          <button
            onClick={() => navigateDate(1)}
            className="cursor-pointer"
            disabled={isToday}
            style={{
              width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center",
              background: "var(--bg-elevated)", border: "1px solid var(--border)", borderRadius: "var(--radius-xs)",
              color: isToday ? "var(--text-muted)" : "var(--text-secondary)", fontSize: 14,
              opacity: isToday ? 0.4 : 1,
            }}
          >
            &rsaquo;
          </button>
          {calendarOpen && (
            <CalendarPicker
              selectedDate={selectedDate}
              onSelect={setSelectedDate}
              onClose={() => setCalendarOpen(false)}
            />
          )}
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-4 gap-3">
        <StatCard
          label="Day P&L"
          value={`${summary.totalPnl >= 0 ? "+" : ""}$${summary.totalPnl.toFixed(2)}`}
          trend={summary.totalPnl >= 0 ? "up" : "down"}
        />
        <StatCard label="Trades" value={String(summary.tradeCount)} />
        <StatCard
          label="Win Rate"
          value={`${summary.winRate.toFixed(1)}%`}
          trend={summary.winRate > 60 ? "up" : "down"}
        />
        <StatCard label="Avg Duration" value={summary.avgDuration} />
      </div>

      {/* Best / Worst */}
      <div className="grid grid-cols-2 gap-4">
        <TradeHighlight label="BEST TRADE" trade={summary.bestTrade} />
        <TradeHighlight label="WORST TRADE" trade={summary.worstTrade} />
      </div>

      {/* Intraday Equity */}
      <Panel style={{ padding: "16px 16px 8px" }}>
        <span className={L} style={{ color: "var(--text-muted)", display: "block", marginBottom: 12 }}>
          INTRADAY EQUITY
        </span>
        <div style={{ width: "100%", height: 180 }}>
          <ResponsiveContainer>
            <AreaChart data={equityData} margin={{ top: 4, right: 8, bottom: 0, left: 8 }}>
              <defs>
                <linearGradient id="intradayGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={summary.totalPnl >= 0 ? "var(--accent-green)" : "var(--accent-red)"} stopOpacity={0.15} />
                  <stop offset="100%" stopColor={summary.totalPnl >= 0 ? "var(--accent-green)" : "var(--accent-red)"} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="hour"
                tick={{ fontSize: 9, fill: "var(--text-muted)" }}
                axisLine={{ stroke: "var(--border)" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 9, fill: "var(--text-muted)" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v: number) => `$${v}`}
                width={40}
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
                      <div style={{ color: "var(--text-muted)", fontSize: 9, marginBottom: 2 }}>{label}</div>
                      <div style={{ color: val >= 0 ? "var(--accent-green)" : "var(--accent-red)", fontWeight: 600 }}>
                        {val >= 0 ? "+" : ""}${val.toFixed(2)}
                      </div>
                    </div>
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke={summary.totalPnl >= 0 ? "var(--accent-green)" : "var(--accent-red)"}
                strokeWidth={1.5}
                fill="url(#intradayGrad)"
                dot={false}
                activeDot={{ r: 3, fill: "var(--text-primary)", stroke: "var(--bg-surface)", strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Panel>

      {/* Breakdown Tables */}
      <div className="grid grid-cols-2 gap-4">
        <Panel style={{ overflow: "hidden" }}>
          <div className="px-4 py-3 flex items-center justify-between" style={{ borderBottom: "1px solid var(--border)" }}>
            <span className={L} style={{ color: "var(--text-muted)" }}>BY INSTRUMENT</span>
          </div>
          <DataTable
            columns={breakdownColumns}
            data={summary.byInstrument}
            rowKey={(r) => r.label}
          />
        </Panel>

        <Panel style={{ overflow: "hidden" }}>
          <div className="px-4 py-3 flex items-center justify-between" style={{ borderBottom: "1px solid var(--border)" }}>
            <span className={L} style={{ color: "var(--text-muted)" }}>BY MODE</span>
          </div>
          <DataTable
            columns={breakdownColumns}
            data={summary.byMode}
            rowKey={(r) => r.label}
          />
        </Panel>
      </div>

      {/* Fees summary */}
      <div className="flex justify-end">
        <span className={B} style={{ color: "var(--text-muted)", fontSize: 10 }}>
          Total fees: ${summary.totalFees.toFixed(2)} &middot; Net P&L: ${(summary.totalPnl - summary.totalFees).toFixed(2)}
        </span>
      </div>
    </div>
  );
}
