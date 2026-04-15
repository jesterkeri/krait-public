
import { L, V } from "./typography";

interface StatCardProps {
  label: string;
  value: string;
  /** Optional trend: "up" | "down" | "flat" */
  trend?: "up" | "down" | "flat";
  /** Whether this card is actively selected */
  active?: boolean;
  /** Click handler */
  onClick?: () => void;
  className?: string;
}

export function StatCard({ label, value, trend, active, onClick, className = "" }: StatCardProps) {
  const trendColor = trend === "up"
    ? "var(--accent-green)"
    : trend === "down"
      ? "var(--accent-red)"
      : "var(--text-primary)";

  return (
    <div
      className={`flex flex-col gap-1 px-4 py-3 ${onClick ? "cursor-pointer" : ""} transition-all ${className}`}
      style={{
        background: active ? "var(--bg-elevated)" : "var(--bg-surface)",
        border: active ? "1px solid var(--border-light)" : "1px solid var(--border)",
        borderRadius: "var(--radius-sm)",
      }}
      onClick={onClick}
    >
      <span className={L} style={{ color: active ? "var(--text-secondary)" : "var(--text-muted)" }}>{label}</span>
      <span className={V} style={{ color: trend ? trendColor : "var(--text-primary)" }}>
        {value}
      </span>
    </div>
  );
}
