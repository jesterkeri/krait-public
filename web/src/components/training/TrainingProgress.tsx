
import type { CollectionProgress, CollectionSummary } from "@/types/training";

interface Props {
  progress: CollectionProgress | null;
  summary: CollectionSummary | null;
  status: string;
}

export function TrainingProgress({ progress, summary, status }: Props) {
  const data = summary ?? progress;
  if (!data && status !== "collecting") return null;

  const pct = progress
    ? Math.round((progress.windowIndex / progress.totalWindows) * 100)
    : 100;

  const wins = data?.wins ?? 0;
  const losses = data?.losses ?? 0;
  const neutrals = data?.neutrals ?? 0;
  const total = wins + losses;
  const winRate = total > 0 ? ((wins / total) * 100).toFixed(1) : "—";

  return (
    <div style={{ padding: "12px 0" }}>
      {/* Phase label */}
      <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 8, textTransform: "uppercase", letterSpacing: 1 }}>
        {status === "collecting" ? "Collecting Data" : "Collection Complete"}
      </div>

      {/* Progress bar */}
      <div style={{
        height: 6,
        background: "var(--bg-surface)",
        borderRadius: 3,
        overflow: "hidden",
        marginBottom: 12,
      }}>
        <div style={{
          height: "100%",
          width: `${pct}%`,
          background: status === "collecting"
            ? "linear-gradient(90deg, var(--text-primary), var(--accent-green))"
            : "var(--accent-green)",
          borderRadius: 3,
          transition: "width 0.3s ease",
        }} />
      </div>

      {/* Stats grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        <StatBox label="Bars" value={
          progress
            ? `${progress.windowIndex.toLocaleString()} / ${progress.totalWindows.toLocaleString()}`
            : `${data?.totalWindows?.toLocaleString() ?? 0}`
        } />
        <StatBox label="Setups" value={String(data?.setupsFound ?? 0)} color="var(--text-primary)" />
        <StatBox label="Wins" value={String(wins)} color="var(--accent-green)" />
        <StatBox label="Losses" value={String(losses)} color="var(--accent-red)" />
        <StatBox label="Neutral" value={String(neutrals)} color="var(--text-secondary)" />
        <StatBox label="Win Rate" value={`${winRate}%`} color={
          total > 0 ? (wins / total >= 0.55 ? "var(--accent-green)" : wins / total >= 0.45 ? "var(--accent-yellow)" : "var(--accent-red)") : "var(--text-secondary)"
        } />
      </div>

      {/* Latest setup indicator */}
      {progress?.latestDirection && (
        <div style={{
          marginTop: 10,
          padding: "6px 10px",
          background: "var(--bg-surface)",
          borderRadius: 4,
          fontSize: 11,
          display: "flex",
          alignItems: "center",
          gap: 8,
        }}>
          <span style={{
            color: progress.latestDirection === "bullish" ? "var(--accent-green)" : "var(--accent-red)",
            fontWeight: 600,
          }}>
            {progress.latestDirection === "bullish" ? "▲" : "▼"} {progress.latestGrade}
          </span>
          <span style={{ color: "var(--text-secondary)" }}>
            {progress.latestLabel === 1 ? "✓ Win" : progress.latestLabel === -1 ? "✕ Loss" : "— Neutral"}
          </span>
        </div>
      )}
    </div>
  );
}

function StatBox({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div style={{
      background: "var(--bg-surface)",
      borderRadius: 4,
      padding: "8px 10px",
    }}>
      <div style={{ fontSize: 10, color: "var(--text-secondary)", marginBottom: 2 }}>{label}</div>
      <div style={{ fontSize: 14, fontWeight: 600, color: color ?? "var(--text-primary)", fontFamily: "monospace" }}>
        {value}
      </div>
    </div>
  );
}
