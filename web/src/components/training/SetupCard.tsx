
import type { TrackedSetup } from "@/hooks/useTrainingReplay";

interface Props {
  setup: TrackedSetup;
}

export function SetupCard({ setup }: Props) {
  const isLong = setup.direction === "bullish" || setup.direction === "long";
  const dirColor = isLong ? "var(--accent-green)" : "var(--accent-red)";
  const status = setup.status ?? (setup.outcome === null ? "pending" : setup.outcome);
  const outcomeColor =
    status === "win" ? "var(--accent-green)" :
    status === "loss" ? "var(--accent-red)" :
    status === "active" ? "var(--accent-yellow)" :
    status === "expired" ? "var(--text-secondary)" :
    "var(--accent-yellow)"; // pending = yellow

  const date = new Date(setup.timestamp);
  const timeStr = `${date.getMonth() + 1}/${date.getDate()} ${date.getHours().toString().padStart(2, "0")}:${date.getMinutes().toString().padStart(2, "0")}`;

  return (
    <div style={{
      background: "var(--bg-surface)",
      borderRadius: 6,
      padding: "8px 10px",
      borderLeft: `3px solid ${outcomeColor}`,
      fontSize: 11,
    }}>
      {/* Header: direction + grade + time */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ color: dirColor, fontWeight: 700, fontSize: 13 }}>
            {isLong ? "▲" : "▼"}
          </span>
          <span style={{
            background: setup.grade === "A+" ? "rgba(46, 204, 142, 0.15)" : "var(--bg-elevated)",
            color: setup.grade === "A+" ? "var(--accent-green)" : "var(--text-primary)",
            padding: "1px 6px",
            borderRadius: 3,
            fontWeight: 600,
            fontSize: 10,
          }}>
            {setup.grade}
          </span>
          <span style={{ color: "var(--text-secondary)" }}>{setup.signalCount} signals</span>
        </div>
        <span style={{ color: "var(--text-secondary)", fontSize: 10 }}>{timeStr}</span>
      </div>

      {/* Entry / SL / TP */}
      <div style={{ display: "flex", gap: 12, color: "var(--text-primary)", fontFamily: "monospace", fontSize: 11 }}>
        <span>E: {setup.entry.toFixed(5)}</span>
        <span style={{ color: "var(--accent-red)" }}>SL: {setup.sl.toFixed(5)}</span>
        <span style={{ color: "var(--accent-green)" }}>TP: {setup.tp.toFixed(5)}</span>
      </div>

      {/* R:R + Outcome */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 4 }}>
        <span style={{ color: "var(--text-secondary)" }}>R:R 1:{setup.rr.toFixed(1)}</span>
        <span style={{
          color: outcomeColor,
          fontWeight: 600,
          fontSize: 12,
        }}>
          {status === "win" ? "✓ WIN" :
           status === "loss" ? "✕ LOSS" :
           status === "active" ? (setup.beActive ? "● ACTIVE (BE)" : "● ACTIVE") :
           status === "expired" ? `○ ${setup.cancelReason ?? "EXPIRED"}` :
           "◌ PENDING"}
        </span>
      </div>
    </div>
  );
}
