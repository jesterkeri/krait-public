import { useMemo } from "react";
import { Panel } from "@/components/ui/Panel";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { V, L, B } from "@/components/ui/typography";
import { formatTimeAgo, formatTimeUntil } from "@/lib/formatters";
import type { ScheduledJob, TrainingJobSummary } from "@/types/dashboard";

const jobStatusVariant = (s: string) =>
  s === "running" || s === "collecting" || s === "training" ? "yellow"
  : s === "complete" || s === "idle" ? "green"
  : s === "error" ? "red"
  : "default";

// ── Scheduled Jobs columns ────────────────────────────────────────────

const scheduledColumns: Column<ScheduledJob>[] = [
  {
    key: "name", label: "Job", render: (r) => (
      <span className={V} style={{ color: "var(--text-primary)" }}>{r.name}</span>
    ),
  },
  {
    key: "schedule", label: "Schedule", render: (r) => (
      <span className={B} style={{ color: "var(--text-secondary)", fontSize: 11 }}>{r.scheduleHuman}</span>
    ),
  },
  {
    key: "lastRun", label: "Last Run", render: (r) => (
      <span className={B} style={{ color: "var(--text-muted)" }}>{formatTimeAgo(r.lastRun)}</span>
    ),
  },
  {
    key: "nextRun", label: "Next Run", render: (r) => (
      <span className={B} style={{ color: "var(--text-secondary)" }}>{formatTimeUntil(r.nextRun)}</span>
    ),
  },
  {
    key: "lastDuration", label: "Duration", align: "right", render: (r) => (
      <span className={V} style={{ color: "var(--text-muted)" }}>{r.lastDuration ?? "—"}</span>
    ),
  },
  {
    key: "status", label: "Status", render: (r) => (
      <Badge variant={jobStatusVariant(r.status)}>
        {r.status.toUpperCase()}
      </Badge>
    ),
  },
  {
    key: "trigger", label: "", align: "right", render: (r) => (
      <button
        className={`${L} cursor-pointer`}
        disabled={r.status === "running"}
        style={{
          padding: "4px 12px",
          fontSize: 9,
          textTransform: "uppercase",
          letterSpacing: "0.1em",
          background: r.status === "running" ? "transparent" : "var(--bg-elevated)",
          color: r.status === "running" ? "var(--text-muted)" : "var(--text-secondary)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-xs)",
          opacity: r.status === "running" ? 0.4 : 1,
        }}
      >
        Trigger
      </button>
    ),
  },
];

// ── Training Jobs columns ─────────────────────────────────────────────

const trainingColumns: Column<TrainingJobSummary>[] = [
  {
    key: "id", label: "ID", render: (r) => (
      <span className={V} style={{ color: "var(--text-muted)" }}>{r.id}</span>
    ),
  },
  {
    key: "instrument", label: "Instrument", render: (r) => (
      <span className={V} style={{ color: "var(--text-primary)" }}>{r.instrument.replace("_", "/")}</span>
    ),
  },
  { key: "timeframe", label: "TF" },
  {
    key: "strategy", label: "Strategy", render: (r) => (
      <span className={B} style={{ color: "var(--text-secondary)", fontSize: 11 }}>{r.strategy}</span>
    ),
  },
  {
    key: "status", label: "Status", render: (r) => (
      <Badge variant={jobStatusVariant(r.status)}>
        {r.status.toUpperCase()}
      </Badge>
    ),
  },
  {
    key: "progress", label: "Progress", render: (r) => (
      <div className="flex items-center gap-2" style={{ width: 100 }}>
        <ProgressBar value={r.progress ?? 0} />
        <span className={V} style={{ color: "var(--text-muted)", fontSize: 10, flexShrink: 0 }}>
          {r.progress ?? 0}%
        </span>
      </div>
    ),
  },
  {
    key: "accuracy", label: "Accuracy", align: "right", render: (r) => (
      <span className={V} style={{ color: r.accuracy ? "var(--text-primary)" : "var(--text-muted)" }}>
        {r.accuracy ? `${r.accuracy.toFixed(1)}%` : "—"}
      </span>
    ),
  },
  {
    key: "createdAt", label: "Created", render: (r) => (
      <span className={B} style={{ color: "var(--text-muted)" }}>{formatTimeAgo(r.createdAt)}</span>
    ),
  },
];

// ── Main Page ──────────────────────────────────────────────────────────

export default function JobsPage() {
  const scheduledJobs: ScheduledJob[] = [];
  const trainingJobs: TrainingJobSummary[] = [];

  const running = useMemo(() =>
    scheduledJobs.filter((j) => j.status === "running").length +
    trainingJobs.filter((j) => j.status === "collecting" || j.status === "training").length,
  [scheduledJobs, trainingJobs]);

  return (
    <div className="flex flex-col gap-4 h-full overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <SectionLabel className="mb-0">Jobs</SectionLabel>
        {running > 0 && (
          <Badge variant="yellow">{running} Running</Badge>
        )}
      </div>

      {/* Scheduled Jobs */}
      <Panel style={{ overflow: "hidden" }}>
        <div className="px-4 py-3" style={{ borderBottom: "1px solid var(--border)" }}>
          <span className={L} style={{ color: "var(--text-muted)" }}>SCHEDULED JOBS</span>
        </div>
        <DataTable
          columns={scheduledColumns}
          data={scheduledJobs}
          rowKey={(r) => r.name}
        />
      </Panel>

      {/* Training Jobs */}
      <Panel style={{ overflow: "hidden" }}>
        <div className="px-4 py-3" style={{ borderBottom: "1px solid var(--border)" }}>
          <span className={L} style={{ color: "var(--text-muted)" }}>TRAINING JOBS</span>
        </div>
        <DataTable
          columns={trainingColumns}
          data={trainingJobs}
          rowKey={(r) => r.id}
        />
      </Panel>
    </div>
  );
}
