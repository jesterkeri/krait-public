
import { TIMEFRAMES, type Timeframe } from "@/types/chart";

interface Props {
  value: Timeframe;
  onChange: (tf: Timeframe) => void;
}

export function TimeframeSelector({ value, onChange }: Props) {
  return (
    <div
      style={{
        display: "flex",
        background: "var(--bg-elevated)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-sm)",
        padding: 2,
        gap: 0,
      }}
    >
      {TIMEFRAMES.map((tf) => (
        <button
          key={tf.value}
          onClick={() => onChange(tf.value)}
          style={{
            background: value === tf.value ? "var(--text-primary)" : "transparent",
            color: value === tf.value ? "var(--bg-primary)" : "var(--text-secondary)",
            border: "none",
            borderRadius: "var(--radius-xs)",
            padding: "5px 10px",
            fontSize: 11,
            fontFamily: "monospace",
            fontWeight: value === tf.value ? 600 : 400,
            cursor: "pointer",
            transition: "all 150ms ease",
          }}
          onMouseEnter={(e) => {
            if (value !== tf.value) e.currentTarget.style.background = "rgba(255,255,255,0.04)";
          }}
          onMouseLeave={(e) => {
            if (value !== tf.value) e.currentTarget.style.background = "transparent";
          }}
        >
          {tf.label}
        </button>
      ))}
    </div>
  );
}
