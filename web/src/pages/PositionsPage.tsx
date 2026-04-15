import { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { authHeaders } from "@/lib/api";
import { Panel } from "@/components/ui/Panel";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { StatCard } from "@/components/ui/StatCard";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { TogglePill } from "@/components/ui/TogglePill";
import { PnlCell } from "@/components/ui/PnlCell";
import { V, L, B } from "@/components/ui/typography";
import { formatDuration } from "@/lib/formatters";
import type {
  BrokerPosition,
  CryptoPosition,
  FarmingPosition,
  BridgeTransfer,
} from "@/types/dashboard";

const brokerPositionsDefault: BrokerPosition[] = [];
const cryptoPositionsDefault: CryptoPosition[] = [];
const farmingPositionsDefault: FarmingPosition[] = [];
const bridgeTransfersDefault: BridgeTransfer[] = [];

type View = "broker" | "crypto" | "yield" | "bridge";

// ── Detail Panel ───────────────────────────────────────────────────────

function BrokerDetail({ pos, onClose }: { pos: BrokerPosition; onClose?: (id: string) => void }) {
  const entry = parseFloat(pos.entryPrice.replace(/,/g, ""));
  const current = parseFloat(pos.currentPrice.replace(/,/g, ""));
  const sl = parseFloat(pos.sl.replace(/,/g, ""));
  const tp = parseFloat(pos.tp.replace(/,/g, ""));
  const distSl = Math.abs(current - sl).toFixed(pos.instrument.includes("JPY") ? 3 : 5);
  const distTp = Math.abs(tp - current).toFixed(pos.instrument.includes("JPY") ? 3 : 5);
  const rr = (Math.abs(tp - entry) / Math.abs(entry - sl)).toFixed(1);

  return (
    <div style={{ background: "var(--bg-elevated)", borderTop: "1px solid var(--border)", padding: "12px 16px" }}>
      <div className="flex gap-8 flex-wrap">
        <div className="flex flex-col gap-0.5">
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>Dist to SL</span>
          <span className={V} style={{ color: "var(--accent-red)" }}>{distSl}</span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>Dist to TP</span>
          <span className={V} style={{ color: "var(--accent-green)" }}>{distTp}</span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>R:R at Current</span>
          <span className={V} style={{ color: "var(--text-primary)" }}>{rr}</span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>Duration</span>
          <span className={V} style={{ color: "var(--text-secondary)" }}>{formatDuration(Date.now() - pos.openedAt)}</span>
        </div>
        <div style={{ marginLeft: "auto" }}>
          <button
            onClick={() => onClose?.(pos.id)}
            className={`${L} cursor-pointer`}
            style={{
              padding: "6px 16px",
              background: "rgba(239, 83, 80, 0.08)",
              color: "var(--accent-red)",
              border: "1px solid rgba(239, 83, 80, 0.2)",
              borderRadius: "var(--radius-xs)",
              fontSize: 10,
            }}
          >
            Close Position
          </button>
        </div>
      </div>
    </div>
  );
}

function CryptoDetail({ pos, onClose }: { pos: CryptoPosition; onClose?: (id: string) => void }) {
  return (
    <div style={{ background: "var(--bg-elevated)", borderTop: "1px solid var(--border)", padding: "12px 16px" }}>
      <div className="flex gap-8 flex-wrap">
        <div className="flex flex-col gap-0.5">
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>Token Balance</span>
          <span className={V} style={{ color: "var(--text-primary)" }}>{pos.size}</span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>Chain</span>
          <span className={V} style={{ color: "var(--text-secondary)" }}>{pos.chain}</span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>DEX</span>
          <span className={V} style={{ color: "var(--text-secondary)" }}>{pos.dex}</span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>Duration</span>
          <span className={V} style={{ color: "var(--text-secondary)" }}>{formatDuration(Date.now() - pos.openedAt)}</span>
        </div>
        <div style={{ marginLeft: "auto" }}>
          <button
            onClick={() => onClose?.(pos.id)}
            className={`${L} cursor-pointer`}
            style={{
              padding: "6px 16px",
              background: "rgba(239, 83, 80, 0.08)",
              color: "var(--accent-red)",
              border: "1px solid rgba(239, 83, 80, 0.2)",
              borderRadius: "var(--radius-xs)",
              fontSize: 10,
            }}
          >
            Close Position
          </button>
        </div>
      </div>
    </div>
  );
}

function FarmingDetail({ pos }: { pos: FarmingPosition }) {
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

function BridgeDetail({ txn }: { txn: BridgeTransfer }) {
  const steps = [
    { label: "Initiated", done: true },
    { label: "Source Confirmed", done: txn.status !== "pending" },
    { label: "Relaying", done: txn.status === "complete" },
    { label: "Complete", done: txn.status === "complete" },
  ];
  return (
    <div style={{ background: "var(--bg-elevated)", borderTop: "1px solid var(--border)", padding: "12px 16px" }}>
      <div className="flex items-center gap-3">
        {steps.map((step, i) => (
          <div key={step.label} className="flex items-center gap-2">
            <div
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: step.done ? "var(--accent-green)" : "var(--bg-elevated)",
                border: step.done ? "none" : "1px solid var(--border-light)",
              }}
            />
            <span className={L} style={{ color: step.done ? "var(--text-secondary)" : "var(--text-muted)", fontSize: 10 }}>
              {step.label}
            </span>
            {i < steps.length - 1 && (
              <div style={{ width: 24, height: 1, background: step.done ? "var(--accent-green)" : "var(--border)" }} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────

export default function PositionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const view = (searchParams.get("view") as View) || "broker";
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [brokerPositions, setBrokerPositions] = useState<BrokerPosition[]>(brokerPositionsDefault);
  const [cryptoPositions, setCryptoPositions] = useState<CryptoPosition[]>(cryptoPositionsDefault);
  const [farmingPositions, setFarmingPositions] = useState<FarmingPosition[]>(farmingPositionsDefault);
  const [bridgeTransfers, setBridgeTransfers] = useState<BridgeTransfer[]>(bridgeTransfersDefault);

  // Fetch positions on mount
  useEffect(() => {
    fetch("/api/positions", { headers: { ...authHeaders() }, signal: AbortSignal.timeout(5000) })
      .then((r) => r.json())
      .then((data) => {
        if (data.positions && Array.isArray(data.positions)) {
          const broker: BrokerPosition[] = [];
          const crypto: CryptoPosition[] = [];
          for (const p of data.positions) {
            if (p.chain || p.dex) {
              crypto.push(p as CryptoPosition);
            } else {
              broker.push(p as BrokerPosition);
            }
          }
          setBrokerPositions(broker);
          setCryptoPositions(crypto);
        }
        if (data.farming && Array.isArray(data.farming)) {
          setFarmingPositions(data.farming);
        }
        if (data.bridges && Array.isArray(data.bridges)) {
          setBridgeTransfers(data.bridges);
        }
      })
      .catch(() => {});
  }, []);

  const setView = (v: View) => {
    setSearchParams({ view: v });
    setExpandedId(null);
  };

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const handleClosePosition = async (positionId: string) => {
    if (!confirm("Close this position at market price?")) return;
    try {
      const res = await fetch("/api/positions/close", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ positionId }),
        signal: AbortSignal.timeout(10000),
      });
      const data = await res.json();
      if (data.ok) {
        setBrokerPositions((prev) => prev.filter((p) => p.id !== positionId));
        setCryptoPositions((prev) => prev.filter((p) => p.id !== positionId));
        setExpandedId(null);
        alert(`Position closed. P&L: $${data.pnl?.toFixed(2) ?? "0.00"}`);
      } else {
        alert(data.error || "Failed to close position");
      }
    } catch {
      alert("Failed to close position — network error");
    }
  };

  // ── Stats per view ──────────────────────────────────────────────────

  const brokerStats = useMemo(() => {
    const total = brokerPositions.length;
    const upl = brokerPositions.reduce((s, p) => s + parseFloat(p.unrealizedPl.replace(/[$,+]/g, "")), 0);
    const marginAvg = brokerPositions.reduce((s, p) => s + parseFloat(p.marginPercent.replace("%", "")), 0) / (total || 1);
    const largest = brokerPositions.reduce((max, p) => {
      const v = Math.abs(parseFloat(p.unrealizedPl.replace(/[$,+]/g, "")));
      return v > max ? v : max;
    }, 0);
    return [
      { label: "Open Positions", value: String(total) },
      { label: "Unrealized P&L", value: `${upl >= 0 ? "+" : ""}$${upl.toFixed(2)}`, trend: (upl >= 0 ? "up" : "down") as "up" | "down" },
      { label: "Avg Margin Used", value: `${marginAvg.toFixed(1)}%` },
      { label: "Largest Position", value: `$${largest.toFixed(2)}` },
    ];
  }, [brokerPositions]);

  const cryptoStats = useMemo(() => {
    const total = cryptoPositions.length;
    const upl = cryptoPositions.reduce((s, p) => s + parseFloat(p.unrealizedPl.replace(/[$,+]/g, "")), 0);
    const chains = new Set(cryptoPositions.map((p) => p.chain)).size;
    return [
      { label: "Open Positions", value: String(total) },
      { label: "Unrealized P&L", value: `${upl >= 0 ? "+" : ""}$${upl.toFixed(2)}`, trend: (upl >= 0 ? "up" : "down") as "up" | "down" },
      { label: "Chains Active", value: String(chains) },
      { label: "Total Gas Spent", value: "$4.80" },
    ];
  }, [cryptoPositions]);

  const farmingStats = useMemo(() => {
    const deposited = farmingPositions.reduce((s, p) => s + parseFloat(p.deposited.replace(/[$,]/g, "")), 0);
    const current = farmingPositions.reduce((s, p) => s + parseFloat(p.currentValue.replace(/[$,]/g, "")), 0);
    const earned = farmingPositions.reduce((s, p) => s + parseFloat(p.earned.replace(/[$,]/g, "")), 0);
    const aprs = farmingPositions.map((p) => parseFloat(p.apr.replace("%", "")));
    const avgApr = aprs.reduce((s, a) => s + a, 0) / (aprs.length || 1);
    return [
      { label: "Total Deposited", value: `$${deposited.toFixed(2)}` },
      { label: "Current Value", value: `$${current.toFixed(2)}`, trend: "up" as const },
      { label: "Weighted Avg APR", value: `${avgApr.toFixed(1)}%` },
      { label: "Total Earned", value: `$${earned.toFixed(2)}`, trend: "up" as const },
    ];
  }, [farmingPositions]);

  const bridgeStats = useMemo(() => {
    const inTransit = bridgeTransfers.filter((b) => b.status !== "complete").length;
    const total = bridgeTransfers.reduce((s, b) => s + parseFloat(b.amount.replace(/[$,]/g, "")), 0);
    return [
      { label: "In Transit", value: String(inTransit) },
      { label: "Total Amount", value: `$${total.toFixed(2)}` },
      { label: "Avg ETA", value: "~3 min" },
    ];
  }, [bridgeTransfers]);

  // ── Broker columns ──────────────────────────────────────────────────

  const brokerColumns: Column<BrokerPosition>[] = useMemo(() => [
    {
      key: "instrument", label: "Instrument", render: (r) => (
        <span className={V} style={{ color: "var(--text-primary)" }}>{r.instrument.replace("_", "/")}</span>
      ),
    },
    {
      key: "direction", label: "Dir", render: (r) => (
        <Badge variant={r.direction === "long" ? "green" : "red"}>
          {r.direction.toUpperCase()}
        </Badge>
      ),
    },
    { key: "lots", label: "Lots", align: "right" as const },
    { key: "entryPrice", label: "Entry", align: "right" as const },
    { key: "currentPrice", label: "Current", align: "right" as const },
    {
      key: "unrealizedPl", label: "Unrealized P&L", align: "right" as const, render: (r) => (
        <PnlCell value={r.unrealizedPl} />
      ),
    },
    {
      key: "sl", label: "SL", align: "right" as const, render: (r) => (
        <span className={V} style={{ color: "var(--accent-red)" }}>{r.sl}</span>
      ),
    },
    {
      key: "tp", label: "TP", align: "right" as const, render: (r) => (
        <span className={V} style={{ color: "var(--accent-green)" }}>{r.tp}</span>
      ),
    },
    { key: "marginPercent", label: "Margin %", align: "right" as const },
    {
      key: "broker", label: "Broker", render: (r) => (
        <span className={B} style={{ color: "var(--text-secondary)", fontSize: 11 }}>{r.broker}</span>
      ),
    },
    {
      key: "duration", label: "Duration", render: (r) => (
        <span className={B} style={{ color: "var(--text-muted)" }}>{formatDuration(Date.now() - r.openedAt)}</span>
      ),
    },
  ], []);

  // ── Crypto columns ──────────────────────────────────────────────────

  const cryptoColumns: Column<CryptoPosition>[] = useMemo(() => [
    {
      key: "instrument", label: "Instrument", render: (r) => (
        <span className={V} style={{ color: "var(--text-primary)" }}>{r.instrument.replace("_", "/")}</span>
      ),
    },
    {
      key: "direction", label: "Dir", render: (r) => (
        <Badge variant={r.direction === "long" ? "green" : "red"}>
          {r.direction.toUpperCase()}
        </Badge>
      ),
    },
    { key: "size", label: "Size", align: "right" as const },
    { key: "entryPrice", label: "Entry", align: "right" as const },
    { key: "currentPrice", label: "Current", align: "right" as const },
    {
      key: "unrealizedPl", label: "Unrealized P&L", align: "right" as const, render: (r) => (
        <PnlCell value={r.unrealizedPl} />
      ),
    },
    {
      key: "chain", label: "Chain", render: (r) => (
        <Badge variant="default">{r.chain}</Badge>
      ),
    },
    {
      key: "dex", label: "DEX", render: (r) => (
        <span className={B} style={{ color: "var(--text-secondary)", fontSize: 11 }}>{r.dex}</span>
      ),
    },
    {
      key: "duration", label: "Duration", render: (r) => (
        <span className={B} style={{ color: "var(--text-muted)" }}>{formatDuration(Date.now() - r.openedAt)}</span>
      ),
    },
  ], []);

  // ── Farming columns ─────────────────────────────────────────────────

  const farmingColumns: Column<FarmingPosition>[] = useMemo(() => [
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
      key: "chain", label: "Chain", render: (r) => (
        <Badge variant="default">{r.chain}</Badge>
      ),
    },
    {
      key: "time", label: "Time in Farm", render: (r) => (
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

  // ── Bridge columns ──────────────────────────────────────────────────

  const bridgeColumns: Column<BridgeTransfer>[] = useMemo(() => [
    {
      key: "route", label: "Route", render: (r) => (
        <span className={V} style={{ color: "var(--text-primary)" }}>
          {r.fromChain} <span style={{ color: "var(--text-muted)" }}>&rarr;</span> {r.toChain}
        </span>
      ),
    },
    { key: "amount", label: "Amount", align: "right" as const },
    {
      key: "token", label: "Token", render: (r) => (
        <Badge variant="default">{r.token}</Badge>
      ),
    },
    {
      key: "bridge", label: "Bridge", render: (r) => (
        <span className={B} style={{ color: "var(--text-secondary)", fontSize: 11 }}>{r.bridge}</span>
      ),
    },
    {
      key: "status", label: "Status", render: (r) => (
        <Badge variant={r.status === "complete" ? "green" : r.status === "confirming" ? "yellow" : "blue"}>
          {r.status.toUpperCase()}
        </Badge>
      ),
    },
    {
      key: "progress", label: "Progress", render: (r) => {
        const pct = r.status === "complete" ? 100 : r.status === "confirming" ? 60 : 20;
        return (
          <div style={{ width: 80 }}>
            <ProgressBar value={pct} />
          </div>
        );
      },
    },
    { key: "eta", label: "ETA" },
    {
      key: "initiated", label: "Initiated", render: (r) => (
        <span className={B} style={{ color: "var(--text-muted)" }}>{formatDuration(Date.now() - r.initiatedAt)} ago</span>
      ),
    },
  ], []);

  // ── Active stats ────────────────────────────────────────────────────

  const activeStats: { label: string; value: string; trend?: "up" | "down" | "flat" }[] =
    view === "broker" ? brokerStats
    : view === "crypto" ? cryptoStats
    : view === "yield" ? farmingStats
    : bridgeStats;

  return (
    <div className="flex flex-col gap-4 h-full overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <SectionLabel className="mb-0">Open Positions</SectionLabel>
        <div className="flex items-center gap-2">
          <TogglePill active={view === "broker"} label="Broker" count={brokerPositions.length} onClick={() => setView("broker")} />
          <TogglePill active={view === "crypto"} label="Crypto" count={cryptoPositions.length} onClick={() => setView("crypto")} />
          <TogglePill active={view === "yield"} label="Yield" count={farmingPositions.length} onClick={() => setView("yield")} />
          <TogglePill active={view === "bridge"} label="Bridge" count={bridgeTransfers.length} onClick={() => setView("bridge")} />
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${activeStats.length}, 1fr)` }}>
        {activeStats.map((stat) => (
          <StatCard key={stat.label} label={stat.label} value={stat.value} trend={stat.trend} />
        ))}
      </div>

      {/* Table */}
      <Panel style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <div style={{ flex: 1, overflow: "auto" }}>
          {view === "broker" && (
            <DataTable
              columns={brokerColumns}
              data={brokerPositions}
              rowKey={(r) => r.id}
              onRowClick={(r) => toggleExpand(r.id)}
              expandedKey={expandedId}
              renderExpanded={(r) => <BrokerDetail pos={r} onClose={handleClosePosition} />}
            />
          )}
          {view === "crypto" && (
            <DataTable
              columns={cryptoColumns}
              data={cryptoPositions}
              rowKey={(r) => r.id}
              onRowClick={(r) => toggleExpand(r.id)}
              expandedKey={expandedId}
              renderExpanded={(r) => <CryptoDetail pos={r} onClose={handleClosePosition} />}
            />
          )}
          {view === "yield" && (
            <DataTable
              columns={farmingColumns}
              data={farmingPositions}
              rowKey={(r) => r.id}
              onRowClick={(r) => toggleExpand(r.id)}
              expandedKey={expandedId}
              renderExpanded={(r) => <FarmingDetail pos={r} />}
            />
          )}
          {view === "bridge" && (
            <DataTable
              columns={bridgeColumns}
              data={bridgeTransfers}
              rowKey={(r) => r.id}
              onRowClick={(r) => toggleExpand(r.id)}
              expandedKey={expandedId}
              renderExpanded={(r) => <BridgeDetail txn={r} />}
            />
          )}
        </div>

        {/* Footer */}
        <div
          className="flex items-center justify-between px-4 py-2"
          style={{ borderTop: "1px solid var(--border)" }}
        >
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 10 }}>
            {view === "broker" && `${brokerPositions.length} broker positions`}
            {view === "crypto" && `${cryptoPositions.length} crypto positions`}
            {view === "yield" && `${farmingPositions.length} farming positions`}
            {view === "bridge" && `${bridgeTransfers.length} bridge transfer${bridgeTransfers.length !== 1 ? "s" : ""}`}
          </span>
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>
            Click row to expand
          </span>
        </div>
      </Panel>
    </div>
  );
}
