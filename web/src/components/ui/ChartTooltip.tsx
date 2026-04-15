interface ChartTooltipProps {
  active?: boolean;
  label?: string;
  value?: number;
  format?: (v: number) => string;
  payload?: { value: number }[];
}

export function ChartTooltip({ active, label, payload, format }: ChartTooltipProps) {
  if (!active || !payload?.length) return null;
  const val = payload[0]!.value;
  const formatted = format ? format(val) : `${val >= 0 ? "+" : ""}$${val.toFixed(2)}`;
  const isPositive = val >= 0;

  return (
    <div style={{
      background: "var(--bg-elevated)",
      border: "1px solid var(--border-light)",
      borderRadius: "var(--radius-xs)",
      padding: "6px 10px",
      fontSize: 11,
      fontFamily: "var(--font-mono, monospace)",
    }}>
      {label && <div style={{ color: "var(--text-muted)", fontSize: 9, marginBottom: 2 }}>{label}</div>}
      <div style={{ color: isPositive ? "var(--accent-green)" : "var(--accent-red)", fontWeight: 600 }}>
        {formatted}
      </div>
    </div>
  );
}
