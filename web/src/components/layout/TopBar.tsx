
import { useState, useEffect } from "react";
import { authHeaders } from "@/lib/api";

function getCurrentSession(): { label: string; color: string } {
  const utcH = new Date().getUTCHours();
  if (utcH >= 12 && utcH < 16) return { label: "London / NY Overlap", color: "var(--accent-green)" };
  if (utcH >= 7 && utcH < 16) return { label: "London Session", color: "var(--text-primary)" };
  if (utcH >= 16 && utcH < 21) return { label: "New York Session", color: "var(--accent-blue)" };
  if (utcH >= 23 || utcH < 7) return { label: "Asian Session", color: "var(--accent-yellow)" };
  return { label: "Off-Session", color: "var(--text-muted)" };
}

interface AccountSummary {
  balance: number;
  equity: number;
  todayPnl: number;
  openPnl: number;
  margin: number;
}

function formatUsd(n: number): string {
  if (n === 0) return "$0";
  const sign = n < 0 ? "-" : n > 0 ? "+" : "";
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(1)}K`;
  return `${sign}$${abs.toFixed(2)}`;
}

function pnlColor(n: number): string {
  if (n > 0) return "#22c55e";
  if (n < 0) return "#ef4444";
  return "var(--text-primary)";
}

interface TopBarProps {
  agentRunning?: boolean;
  chatOpen?: boolean;
  onToggleChat?: () => void;
}

export function TopBar({ agentRunning, chatOpen, onToggleChat }: TopBarProps) {
  const session = getCurrentSession();
  const [account, setAccount] = useState<AccountSummary | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch("/api/account/summary", {
          headers: { ...authHeaders() },
          signal: AbortSignal.timeout(3000),
        });
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) setAccount(data);
        }
      } catch { /* silent */ }
    };
    load();
    const id = setInterval(load, 15000);
    return () => { cancelled = true; clearInterval(id); };
  }, []);

  return (
    <header
      className="flex items-center h-11 px-4 gap-5 shrink-0"
      style={{
        background: "var(--bg-surface)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-sm)",
      }}
    >
      {/* Agent status */}
      <div className="flex items-center gap-2">
        <div
          className="w-[6px] h-[6px] rounded-full"
          style={{ background: agentRunning ? "#22c55e" : "#ef4444" }}
        />
        <span className="text-[11px] tracking-[0.1em] uppercase font-medium" style={{ color: "var(--text-secondary)" }}>
          {agentRunning ? "Agent Active" : "Agent Stopped"}
        </span>
      </div>

      <div className="w-px h-4" style={{ background: "var(--border)" }} />

      {/* Account metrics */}
      <div className="flex items-center gap-5">
        <MetricItem label="Balance" value={account ? formatUsd(account.balance) : "—"} />
        <MetricItem label="Equity" value={account ? formatUsd(account.equity) : "—"} />
        <MetricItem label="Today P&L" value={account ? formatUsd(account.todayPnl) : "—"} color={account ? pnlColor(account.todayPnl) : undefined} />
        <MetricItem label="Open P&L" value={account ? formatUsd(account.openPnl) : "—"} color={account ? pnlColor(account.openPnl) : undefined} />
        <MetricItem label="Margin" value={account ? formatUsd(account.margin) : "—"} />
      </div>

      {/* Right side */}
      <div className="ml-auto flex items-center gap-3">
        <div className="flex items-center gap-1.5 px-2 py-0.5" style={{ background: "var(--bg-elevated)", borderRadius: "var(--radius-xs)" }}>
          <div className="w-[5px] h-[5px] rounded-full" style={{ background: session.color }} />
          <span className="text-[10px] uppercase tracking-[0.1em] font-medium" style={{ color: session.color }}>
            {session.label}
          </span>
        </div>
        <div className="w-px h-4" style={{ background: "var(--border)" }} />
        <span className="text-[11px] px-2 py-0.5 tracking-wide uppercase" style={{ background: "var(--bg-elevated)", color: "var(--text-secondary)", borderRadius: "var(--radius-xs)" }}>
          autopilot
        </span>
        <div className="w-px h-4" style={{ background: "var(--border)" }} />
        <button
          onClick={onToggleChat}
          className="flex items-center gap-1.5 px-2 py-0.5 cursor-pointer"
          style={{
            background: chatOpen ? "rgba(200,202,208,0.12)" : "var(--bg-elevated)",
            border: "none",
            borderRadius: "var(--radius-xs)",
          }}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={chatOpen ? "#c8cad0" : "var(--text-muted)"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
          </svg>
          <span className="text-[11px] tracking-wide uppercase" style={{ color: chatOpen ? "var(--text-primary)" : "var(--text-secondary)" }}>
            AI Chat
          </span>
        </button>
      </div>
    </header>
  );
}

function MetricItem({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[10px] uppercase tracking-[0.1em] font-medium" style={{ color: "var(--text-muted)" }}>{label}</span>
      <span className="text-[12px] font-mono font-semibold" style={{ color: color ?? "var(--text-primary)" }}>
        {value}
      </span>
    </div>
  );
}
