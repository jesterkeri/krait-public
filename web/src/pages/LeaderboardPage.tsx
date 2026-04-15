import { useState, useMemo } from "react";
import { Panel } from "@/components/ui/Panel";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { StatCard } from "@/components/ui/StatCard";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { PillButton } from "@/components/ui/PillButton";
import { V, L, B } from "@/components/ui/typography";
import type { LeaderboardEntry } from "@/types/dashboard";

const MOCK_TIER = "basic" as "basic" | "pro";

const MEDAL_COLORS: Record<number, string> = {
  1: "#FFD700",
  2: "#C0C0C0",
  3: "#CD7F32",
};

const columns: Column<LeaderboardEntry>[] = [
  {
    key: "rank",
    label: "#",
    render: (r) => (
      <span
        className={V}
        style={{
          color: MEDAL_COLORS[r.rank] ?? "var(--text-primary)",
          fontSize: r.rank <= 3 ? 16 : 12,
          fontWeight: 700,
        }}
      >
        {r.rank}
      </span>
    ),
  },
  {
    key: "handle",
    label: "Trader",
    render: (r) => (
      <div className="flex items-center gap-2">
        <div
          style={{
            width: 28,
            height: 28,
            borderRadius: "50%",
            background: r.avatarColor,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#fff",
            fontSize: 10,
            fontWeight: 600,
            flexShrink: 0,
          }}
        >
          {r.avatarInitials}
        </div>
        <span className={V} style={{ color: "var(--text-primary)" }}>
          {r.handle}
        </span>
      </div>
    ),
  },
  {
    key: "sharpe",
    label: "Sharpe",
    align: "right",
    render: (r) => (
      <span className={V} style={{ color: r.sharpe >= 2.0 ? "var(--accent-green)" : "var(--text-primary)" }}>
        {r.sharpe.toFixed(2)}
      </span>
    ),
  },
  {
    key: "winRate",
    label: "Win Rate",
    align: "right",
    render: (r) => <span className={V}>{r.winRate.toFixed(1)}%</span>,
  },
  {
    key: "totalPnl",
    label: "Total P&L",
    align: "right",
    render: (r) => (
      <span className={V} style={{ color: r.totalPnl >= 0 ? "var(--accent-green)" : "var(--accent-red)" }}>
        ${r.totalPnl.toLocaleString()}
      </span>
    ),
  },
  {
    key: "monthlyReturn",
    label: "Monthly",
    align: "right",
    render: (r) => (
      <span className={V} style={{ color: r.monthlyReturn >= 0 ? "var(--accent-green)" : "var(--accent-red)" }}>
        {r.monthlyReturn >= 0 ? "+" : ""}{r.monthlyReturn.toFixed(1)}%
      </span>
    ),
  },
  {
    key: "trades",
    label: "Trades",
    align: "right",
    render: (r) => <span className={V}>{r.trades}</span>,
  },
  {
    key: "maxDrawdown",
    label: "Max DD",
    align: "right",
    render: (r) => (
      <span className={V} style={{ color: "var(--accent-red)" }}>
        {r.maxDrawdown.toFixed(1)}%
      </span>
    ),
  },
  {
    key: "streak",
    label: "Streak",
    render: (r) => (
      <Badge variant={r.streak.endsWith("W") ? "green" : "red"}>
        {r.streak}
      </Badge>
    ),
  },
  {
    key: "isFollowing",
    label: "",
    align: "right",
    render: (r) => {
      const disabled = MOCK_TIER !== "pro";
      const following = r.isFollowing;
      return (
        <button
          className="heading"
          style={{
            padding: "4px 12px",
            borderRadius: "var(--radius-xs)",
            fontSize: 10,
            textTransform: "uppercase",
            letterSpacing: "0.1em",
            fontWeight: 600,
            cursor: disabled ? "not-allowed" : "pointer",
            opacity: disabled ? 0.4 : 1,
            background: following ? "rgba(46, 204, 142, 0.15)" : "transparent",
            color: disabled ? "var(--text-muted)" : "var(--accent-green)",
            border: `1px solid ${disabled ? "var(--border)" : following ? "rgba(46, 204, 142, 0.25)" : "rgba(46, 204, 142, 0.4)"}`,
            transition: "all 150ms ease",
          }}
        >
          {following ? "Following" : "Follow"}
        </button>
      );
    },
  },
];

export default function LeaderboardPage() {
  const [timeFilter, setTimeFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const leaderboard: LeaderboardEntry[] = [];

  const filtered = useMemo(() => {
    if (!searchQuery) return leaderboard;
    const q = searchQuery.toLowerCase();
    return leaderboard.filter((e) => e.handle.toLowerCase().includes(q));
  }, [searchQuery, leaderboard]);

  return (
    <div className="flex flex-col gap-4 h-full overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <SectionLabel className="mb-0">Leaderboard</SectionLabel>
        <Badge variant="blue">{MOCK_TIER.toUpperCase()}</Badge>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        <StatCard label="Total Traders" value="—" />
        <StatCard label="Avg Sharpe" value="—" />
        <StatCard label="Top Monthly" value="—" />
        <StatCard label="Your Rank" value="—" />
      </div>

      {/* Info */}
      <Panel className="p-3">
        <div className="flex items-center gap-2">
          <span style={{ color: "var(--accent-blue)", fontSize: 14 }}>&#9432;</span>
          <span className={B} style={{ color: "var(--text-secondary)", lineHeight: 1.5 }}>
            The agent retrains weekly from the top 50 performers' anonymized trading patterns.
            Pro tier users can follow top strategies for automated signal mirroring.
          </span>
        </div>
      </Panel>

      {/* Controls */}
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          {(["all", "month", "week"] as const).map((f) => (
            <PillButton
              key={f}
              active={timeFilter === f}
              onClick={() => setTimeFilter(f)}
              label={f === "all" ? "All Time" : f === "month" ? "This Month" : "This Week"}
            />
          ))}
        </div>
        <input
          className={B}
          placeholder="Search traders..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            width: 200,
            padding: "6px 10px",
            background: "var(--bg-elevated)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-xs)",
            color: "var(--text-primary)",
            outline: "none",
            fontSize: 11,
          }}
        />
      </div>

      {/* Table */}
      <Panel style={{ overflow: "hidden" }}>
        <DataTable
          columns={columns}
          data={filtered}
          rowKey={(r) => String(r.rank)}
        />
      </Panel>
    </div>
  );
}
