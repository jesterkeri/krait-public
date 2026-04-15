
import { useState } from "react";

interface Props {
  currentPrice: number;
  onLogTrade: (direction: "long" | "short", entry: number, sl: number, tp: number) => void;
  instrument: string;
}

export function ManualTradeLogger({ currentPrice, onLogTrade, instrument }: Props) {
  const [direction, setDirection] = useState<"long" | "short">("long");
  const [slPips, setSlPips] = useState(20);
  const [rrRatio, setRrRatio] = useState(3);
  const [expanded, setExpanded] = useState(false);

  const pipValue = instrument.includes("JPY") ? 0.01 : instrument === "XAU_USD" ? 0.1 : 0.0001;
  const slDistance = slPips * pipValue;
  const tpDistance = slDistance * rrRatio;

  const entry = currentPrice;
  const sl = direction === "long" ? entry - slDistance : entry + slDistance;
  const tp = direction === "long" ? entry + tpDistance : entry - tpDistance;

  const handleLog = () => {
    onLogTrade(direction, entry, sl, tp);
  };

  if (!expanded) {
    return (
      <button
        onClick={() => setExpanded(true)}
        style={{
          width: "100%",
          padding: "10px 0",
          background: "var(--bg-elevated)",
          color: "var(--text-primary)",
          border: "1px solid var(--border)",
          borderRadius: 6,
          fontSize: 12,
          cursor: "pointer",
          fontWeight: 600,
        }}
      >
        + Log Trade
      </button>
    );
  }

  return (
    <div style={{
      background: "var(--bg-surface)",
      borderRadius: 6,
      padding: 12,
      border: "1px solid var(--border)",
    }}>
      <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 8 }}>Mark your trade setup</div>

      {/* Direction toggle */}
      <div style={{ display: "flex", gap: 4, marginBottom: 8 }}>
        <button
          onClick={() => setDirection("long")}
          style={{
            flex: 1,
            padding: "6px 0",
            background: direction === "long" ? "rgba(46, 204, 142, 0.15)" : "var(--bg-elevated)",
            color: direction === "long" ? "var(--accent-green)" : "var(--text-secondary)",
            border: `1px solid ${direction === "long" ? "var(--accent-green)" : "var(--border)"}`,
            borderRadius: 4,
            fontSize: 12,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          ▲ Long
        </button>
        <button
          onClick={() => setDirection("short")}
          style={{
            flex: 1,
            padding: "6px 0",
            background: direction === "short" ? "rgba(239, 83, 80, 0.15)" : "var(--bg-elevated)",
            color: direction === "short" ? "var(--accent-red)" : "var(--text-secondary)",
            border: `1px solid ${direction === "short" ? "var(--accent-red)" : "var(--border)"}`,
            borderRadius: 4,
            fontSize: 12,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          ▼ Short
        </button>
      </div>

      {/* SL pips + R:R */}
      <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 10, color: "var(--text-secondary)", marginBottom: 2 }}>SL (pips)</div>
          <input
            type="number"
            value={slPips}
            onChange={(e) => setSlPips(Math.max(1, parseInt(e.target.value) || 1))}
            style={{
              width: "100%",
              padding: "4px 6px",
              background: "var(--bg-primary)",
              color: "var(--text-primary)",
              border: "1px solid var(--border)",
              borderRadius: 3,
              fontSize: 12,
            }}
          />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 10, color: "var(--text-secondary)", marginBottom: 2 }}>R:R</div>
          <input
            type="number"
            value={rrRatio}
            onChange={(e) => setRrRatio(Math.max(1, parseFloat(e.target.value) || 1))}
            step={0.5}
            style={{
              width: "100%",
              padding: "4px 6px",
              background: "var(--bg-primary)",
              color: "var(--text-primary)",
              border: "1px solid var(--border)",
              borderRadius: 3,
              fontSize: 12,
            }}
          />
        </div>
      </div>

      {/* Preview */}
      <div style={{ fontSize: 10, color: "var(--text-secondary)", fontFamily: "monospace", marginBottom: 8 }}>
        E: {entry.toFixed(5)} · SL: {sl.toFixed(5)} · TP: {tp.toFixed(5)}
      </div>

      {/* Actions */}
      <div style={{ display: "flex", gap: 6 }}>
        <button
          onClick={handleLog}
          style={{
            flex: 1,
            padding: "6px 0",
            background: direction === "long" ? "var(--accent-green)" : "var(--accent-red)",
            color: "#fff",
            border: "none",
            borderRadius: 4,
            fontSize: 12,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Log {direction === "long" ? "Long" : "Short"}
        </button>
        <button
          onClick={() => setExpanded(false)}
          style={{
            padding: "6px 12px",
            background: "var(--bg-elevated)",
            color: "var(--text-secondary)",
            border: "1px solid var(--border)",
            borderRadius: 4,
            fontSize: 12,
            cursor: "pointer",
          }}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
