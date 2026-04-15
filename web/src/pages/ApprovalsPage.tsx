import { useState } from "react";
import { Panel } from "@/components/ui/Panel";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { StatCard } from "@/components/ui/StatCard";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { V, L, B } from "@/components/ui/typography";
import { formatCountdown, formatTimeAgo } from "@/lib/formatters";
import type { Approval } from "@/types/dashboard";

const pendingApprovals: Approval[] = [];
const approvalHistory: Approval[] = [];

// ── Approval Card ─────────────────────────────────────────────────────

function ApprovalCard({ approval, onApprove, onReject }: {
  approval: Approval;
  onApprove: () => void;
  onReject: () => void;
}) {
  const isLong = approval.direction === "long";

  return (
    <Panel style={{ padding: 0, overflow: "hidden" }}>
      {/* Top accent bar */}
      <div style={{
        height: 3,
        background: isLong ? "var(--accent-green)" : "var(--accent-red)",
        opacity: 0.6,
      }} />

      <div className="flex flex-col gap-3 p-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className={V} style={{ color: "var(--text-primary)", fontSize: 14 }}>
              {approval.instrument.replace("_", "/")}
            </span>
            <Badge variant={isLong ? "green" : "red"}>
              {approval.direction.toUpperCase()}
            </Badge>
          </div>
          <Badge variant={approval.confluenceGrade === "A+" ? "green" : "default"}>
            {approval.confluenceGrade}
          </Badge>
        </div>

        {/* Price levels */}
        <div className="grid grid-cols-3 gap-3">
          <div className="flex flex-col gap-0.5">
            <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>Entry</span>
            <span className={V} style={{ color: "var(--text-primary)" }}>{approval.entryPrice}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>Stop Loss</span>
            <span className={V} style={{ color: "var(--accent-red)" }}>{approval.stopLoss}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>Take Profit</span>
            <span className={V} style={{ color: "var(--accent-green)" }}>{approval.takeProfit}</span>
          </div>
        </div>

        {/* Quant metrics */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: 8,
            padding: "8px 0",
            borderTop: "1px solid var(--border)",
            borderBottom: "1px solid var(--border)",
          }}
        >
          <div className="flex flex-col gap-0.5">
            <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>ML Conf</span>
            <span className={V} style={{ color: "var(--text-primary)" }}>{(approval.mlConfidence * 100).toFixed(0)}%</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>EV</span>
            <span className={V} style={{ color: "var(--text-primary)" }}>{approval.ev.toFixed(2)}R</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>R:R</span>
            <span className={V} style={{ color: "var(--text-primary)" }}>{approval.rr.toFixed(1)}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>Size</span>
            <span className={V} style={{ color: "var(--text-primary)" }}>{approval.positionSize}</span>
          </div>
        </div>

        {/* Reasoning */}
        <div>
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 9, display: "block", marginBottom: 4 }}>REASONING</span>
          <span className={B} style={{ color: "var(--text-secondary)", lineHeight: 1.5 }}>
            {approval.reasoning}
          </span>
        </div>

        {/* Strategy + Expiry */}
        <div className="flex items-center justify-between">
          <span className={B} style={{ color: "var(--text-muted)", fontSize: 10 }}>
            {approval.strategy} &middot; Expires in {formatCountdown(approval.expiresAt)}
          </span>
        </div>

        {/* Action buttons */}
        <div className="flex gap-2">
          <button
            onClick={onApprove}
            className={`${L} cursor-pointer flex-1`}
            style={{
              padding: "8px 16px",
              background: "rgba(46, 204, 142, 0.1)",
              color: "var(--accent-green)",
              border: "1px solid rgba(46, 204, 142, 0.25)",
              borderRadius: "var(--radius-xs)",
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              transition: "all 150ms ease",
            }}
          >
            Approve
          </button>
          <button
            onClick={onReject}
            className={`${L} cursor-pointer flex-1`}
            style={{
              padding: "8px 16px",
              background: "rgba(239, 83, 80, 0.08)",
              color: "var(--accent-red)",
              border: "1px solid rgba(239, 83, 80, 0.2)",
              borderRadius: "var(--radius-xs)",
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              transition: "all 150ms ease",
            }}
          >
            Reject
          </button>
        </div>
      </div>
    </Panel>
  );
}

// ── History columns ───────────────────────────────────────────────────

const historyColumns: Column<Approval>[] = [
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
  {
    key: "confluenceGrade", label: "Grade", render: (r) => (
      <Badge variant={r.confluenceGrade === "A+" ? "green" : "default"}>
        {r.confluenceGrade}
      </Badge>
    ),
  },
  { key: "strategy", label: "Strategy", render: (r) => (
    <span className={B} style={{ color: "var(--text-secondary)", fontSize: 11 }}>{r.strategy}</span>
  )},
  {
    key: "rr", label: "R:R", align: "right", render: (r) => (
      <span className={V}>{r.rr.toFixed(1)}</span>
    ),
  },
  {
    key: "ev", label: "EV", align: "right", render: (r) => (
      <span className={V}>{r.ev.toFixed(2)}R</span>
    ),
  },
  {
    key: "status", label: "Decision", render: (r) => (
      <Badge variant={r.status === "approved" ? "green" : r.status === "rejected" ? "red" : "yellow"}>
        {r.status.toUpperCase()}
      </Badge>
    ),
  },
  {
    key: "respondedVia", label: "Via", render: (r) => (
      <span className={B} style={{ color: "var(--text-muted)", fontSize: 11 }}>
        {r.respondedVia ?? "—"}
      </span>
    ),
  },
  {
    key: "respondedAt", label: "When", render: (r) => (
      <span className={B} style={{ color: "var(--text-muted)" }}>
        {r.respondedAt ? formatTimeAgo(r.respondedAt) : "—"}
      </span>
    ),
  },
];

// ── Main Page ──────────────────────────────────────────────────────────

export default function ApprovalsPage() {
  const [pending, setPending] = useState(pendingApprovals);

  const handleApprove = (id: string) => {
    setPending((prev) => prev.filter((a) => a.id !== id));
  };
  const handleReject = (id: string) => {
    setPending((prev) => prev.filter((a) => a.id !== id));
  };

  return (
    <div className="flex flex-col gap-4 h-full overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <SectionLabel className="mb-0">Pending Approvals ({pending.length})</SectionLabel>
        <Badge variant="yellow">Mode: Hybrid</Badge>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        <StatCard label="Pending" value={String(pending.length)} />
        <StatCard label="Approved Today" value="3" trend="up" />
        <StatCard label="Rejected Today" value="1" />
        <StatCard label="Avg Response Time" value="4.2m" />
      </div>

      {/* Pending Cards */}
      {pending.length > 0 ? (
        <div className="grid grid-cols-2 gap-4">
          {pending.map((approval) => (
            <ApprovalCard
              key={approval.id}
              approval={approval}
              onApprove={() => handleApprove(approval.id)}
              onReject={() => handleReject(approval.id)}
            />
          ))}
        </div>
      ) : (
        <Panel className="px-4 py-8 text-center">
          <span className={B} style={{ color: "var(--text-muted)" }}>
            No pending approvals. The agent is operating in autopilot for qualified setups.
          </span>
        </Panel>
      )}

      {/* History */}
      <SectionLabel>Approval History</SectionLabel>
      <Panel style={{ overflow: "hidden" }}>
        <DataTable
          columns={historyColumns}
          data={approvalHistory}
          rowKey={(r) => r.id}
        />
      </Panel>
    </div>
  );
}
