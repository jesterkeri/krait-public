
import { useMemo } from "react";

interface Props {
  instrument: string;
}

interface Level {
  price: number;
  size: number;
  total: number;
}

function generateMockLevels(basePrice: number, side: "bid" | "ask", count: number): Level[] {
  const levels: Level[] = [];
  let total = 0;
  const tick = basePrice > 1000 ? 12.8 : basePrice > 100 ? 0.8 : basePrice > 10 ? 0.05 : 0.002;
  for (let i = 0; i < count; i++) {
    const offset = (i + 1) * tick;
    const price = side === "bid" ? basePrice - offset : basePrice + offset;
    const size = Math.round((Math.random() * 8 + 0.3) * 1000) / 1000;
    total += size;
    levels.push({ price, size, total });
  }
  return levels;
}

function getDecimals(instrument: string): number {
  if (instrument.startsWith("BTC")) return 1;
  if (instrument.startsWith("ETH") || instrument.startsWith("SOL") || instrument.startsWith("BNB")) return 2;
  if (instrument.startsWith("SUI") || instrument.startsWith("ADA") || instrument.startsWith("XRP") || instrument.startsWith("DOGE") || instrument.startsWith("DOT")) return 4;
  return 2;
}

function getBasePrice(instrument: string): number {
  const bases: Record<string, number> = {
    BTC_USD: 64120, ETH_USD: 3410, SOL_USD: 151, SUI_USD: 1.78,
    BNB_USD: 612, XRP_USD: 0.62, ADA_USD: 0.48, AVAX_USD: 38.5,
    LINK_USD: 15.2, DOGE_USD: 0.165, DOT_USD: 7.8,
  };
  return bases[instrument] ?? 100;
}

function formatSize(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return n.toFixed(3);
}

export function Orderbook({ instrument }: Props) {
  const decimals = getDecimals(instrument);
  const basePrice = getBasePrice(instrument);

  const { asks, bids, maxSize } = useMemo(() => {
    const a = generateMockLevels(basePrice, "ask", 20);
    const b = generateMockLevels(basePrice, "bid", 20);
    const maxS = Math.max(...a.map((l) => l.size), ...b.map((l) => l.size));
    return { asks: a.reverse(), bids: b, maxSize: maxS };
  }, [basePrice]);

  const spread = Math.abs(asks[asks.length - 1]!.price - bids[0]!.price);
  const spreadPct = ((spread / basePrice) * 100).toFixed(3);

  return (
    <div style={{
      display: "flex",
      flexDirection: "column",
      height: "100%",
      background: "var(--bg-primary)",
      borderLeft: "1px solid var(--border)",
      userSelect: "none",
    }}>
      {/* Header */}
      <div style={{
        padding: "10px 12px 6px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexShrink: 0,
      }}>
        <span className="heading" style={{ fontSize: 9, textTransform: "uppercase", letterSpacing: "0.2em", color: "var(--text-muted)" }}>
          Order Book
        </span>
        <span style={{ fontSize: 9, fontFamily: "monospace", color: "var(--text-muted)" }}>
          {instrument.replace("_", "/")}
        </span>
      </div>

      {/* Column headers */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr 1fr",
        padding: "0 12px 4px",
        fontSize: 9,
        textTransform: "uppercase",
        letterSpacing: "0.08em",
        color: "var(--text-muted)",
      }}>
        <span>Price</span>
        <span style={{ textAlign: "right" }}>Size</span>
        <span style={{ textAlign: "right" }}>Total</span>
      </div>

      {/* Asks (sells) — lowest at bottom */}
      <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
        {asks.map((level, i) => (
          <Row key={`a${i}`} level={level} side="ask" decimals={decimals} maxSize={maxSize} />
        ))}
      </div>

      {/* Spread bar */}
      <div style={{
        padding: "8px 12px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        background: "var(--bg-surface)",
        borderTop: "1px solid var(--border)",
        borderBottom: "1px solid var(--border)",
        flexShrink: 0,
      }}>
        <span style={{
          fontSize: 15,
          fontFamily: "monospace",
          fontWeight: 700,
          color: "var(--text-primary)",
          letterSpacing: "-0.02em",
        }}>
          {basePrice.toFixed(decimals)}
        </span>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 1 }}>
          <span style={{ fontSize: 10, fontFamily: "monospace", color: "var(--text-secondary)" }}>
            {spread.toFixed(decimals)}
          </span>
          <span style={{ fontSize: 9, color: "var(--text-muted)" }}>
            {spreadPct}%
          </span>
        </div>
      </div>

      {/* Bids (buys) */}
      <div style={{ flex: 1, overflow: "hidden" }}>
        {bids.map((level, i) => (
          <Row key={`b${i}`} level={level} side="bid" decimals={decimals} maxSize={maxSize} />
        ))}
      </div>
    </div>
  );
}

function Row({ level, side, decimals, maxSize }: {
  level: Level;
  side: "bid" | "ask";
  decimals: number;
  maxSize: number;
}) {
  const barWidth = (level.size / maxSize) * 100;
  const barColor = side === "bid" ? "rgba(46, 204, 142, 0.12)" : "rgba(239, 83, 80, 0.12)";
  const priceColor = side === "bid" ? "var(--accent-green)" : "var(--accent-red)";

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr 1fr",
        padding: "0 12px",
        height: 22,
        alignItems: "center",
        fontSize: 11,
        fontFamily: "monospace",
        position: "relative",
        cursor: "pointer",
      }}
      onMouseEnter={(e) => e.currentTarget.style.background = "rgba(255,255,255,0.03)"}
      onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
    >
      {/* Depth bar — anchored to right */}
      <div style={{
        position: "absolute",
        right: 0,
        top: 0,
        bottom: 0,
        width: `${barWidth}%`,
        background: barColor,
        transition: "width 300ms ease",
      }} />
      <span style={{ color: priceColor, position: "relative", fontWeight: 500 }}>
        {level.price.toFixed(decimals)}
      </span>
      <span style={{ textAlign: "right", color: "var(--text-secondary)", position: "relative" }}>
        {formatSize(level.size)}
      </span>
      <span style={{ textAlign: "right", color: "var(--text-muted)", position: "relative" }}>
        {formatSize(level.total)}
      </span>
    </div>
  );
}
