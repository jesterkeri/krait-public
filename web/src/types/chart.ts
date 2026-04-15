export interface Candle {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface CandlesResponse {
  instrument: string;
  timeframe: string;
  source: string;
  count: number;
  candles: Candle[];
}

export type Timeframe = "M1" | "M5" | "M15" | "M30" | "H1" | "H4" | "D1" | "W1";

// ICT/SMC analysis response from POST /api/analyze
export interface AnalyzeResponse {
  instrument: string;
  timeframe: string;
  direction: "long" | "short" | "bullish" | "bearish";
  analysis: {
    indicators: {
      sma200Last: number;
      rsiLast: number;
      adxLast: number;
      atrLast: number;
    };
    structure: unknown;
    ict: unknown;
    liquidity: unknown;
    session: unknown;
    regime: string;
    dailyBias: { direction: string; confidence: string };
    composite: { direction: string; score: number };
  };
  confluenceZones: Array<{
    grade: string;
    direction: string;
    price: number;
    high: number;
    low: number;
    signalCount: number;
    signals?: Array<{ type: string; direction: string; price: number }>;
  }>;
  tradeLevels: {
    entry: number;
    sl: number;
    tp: number;
    rr: number;
    slZoneType: string;
    tpTarget: string;
  } | null;
  timestamp: number;
}

// Annotation colors matching the TV extension
export const ANNOTATION_COLORS = {
  // ICT signals — individual zones
  bullishOb: "rgba(34, 197, 94, 0.18)",
  bearishOb: "rgba(239, 68, 68, 0.18)",
  bullishObStroke: "rgba(34, 197, 94, 0.6)",
  bearishObStroke: "rgba(239, 68, 68, 0.6)",
  bullishFvg: "rgba(134, 239, 172, 0.12)",
  bearishFvg: "rgba(252, 165, 165, 0.12)",
  bullishFvgStroke: "rgba(134, 239, 172, 0.35)",
  bearishFvgStroke: "rgba(252, 165, 165, 0.35)",
  breakerFill: "rgba(168, 85, 247, 0.15)",
  breakerStroke: "rgba(168, 85, 247, 0.5)",
  sweepLine: "rgba(251, 191, 36, 0.7)",
  // Confluence label
  confluenceBull: "rgba(16, 185, 129, 0.20)",
  confluenceBear: "rgba(244, 63, 94, 0.20)",
  // Trade levels
  entryLine: "#ffeb3b",
  slFill: "rgba(239, 83, 80, 0.12)",
  slStroke: "rgba(239, 83, 80, 0.4)",
  tpFill: "rgba(38, 166, 154, 0.12)",
  tpStroke: "rgba(38, 166, 154, 0.4)",
} as const;

export interface InstrumentEntry {
  value: string;
  label: string;
  /** Source exchange/chain/broker shown next to the name */
  source: string;
  /** Spot or perps */
  type?: "spot" | "perps";
}

export interface InstrumentGroup {
  label: string;
  instruments: InstrumentEntry[];
}

export const INSTRUMENT_GROUPS: InstrumentGroup[] = [
  // ── FX ──────────────────────────────────────────────
  {
    label: "Forex Majors",
    instruments: [
      { value: "EUR_USD", label: "EUR/USD", source: "OANDA" },
      { value: "GBP_USD", label: "GBP/USD", source: "OANDA" },
      { value: "USD_JPY", label: "USD/JPY", source: "OANDA" },
      { value: "AUD_USD", label: "AUD/USD", source: "OANDA" },
      { value: "NZD_USD", label: "NZD/USD", source: "OANDA" },
      { value: "USD_CAD", label: "USD/CAD", source: "OANDA" },
      { value: "USD_CHF", label: "USD/CHF", source: "OANDA" },
    ],
  },
  {
    label: "Forex Crosses",
    instruments: [
      { value: "EUR_GBP", label: "EUR/GBP", source: "OANDA" },
      { value: "EUR_JPY", label: "EUR/JPY", source: "OANDA" },
      { value: "GBP_JPY", label: "GBP/JPY", source: "OANDA" },
      { value: "EUR_AUD", label: "EUR/AUD", source: "OANDA" },
      { value: "GBP_AUD", label: "GBP/AUD", source: "OANDA" },
      { value: "EUR_CAD", label: "EUR/CAD", source: "OANDA" },
      { value: "AUD_JPY", label: "AUD/JPY", source: "OANDA" },
      { value: "GBP_NZD", label: "GBP/NZD", source: "OANDA" },
    ],
  },
  {
    label: "Commodities",
    instruments: [
      { value: "XAU_USD", label: "XAU/USD", source: "OANDA" },
      { value: "XAG_USD", label: "XAG/USD", source: "OANDA" },
    ],
  },
  {
    label: "Indices",
    instruments: [
      { value: "NAS100", label: "NAS100", source: "OANDA" },
      { value: "US30", label: "US30", source: "OANDA" },
      { value: "SPX500", label: "SPX500", source: "OANDA" },
    ],
  },
  // ── Crypto Spot ─────────────────────────────────────
  {
    label: "Spot · Base",
    instruments: [
      { value: "BTC_USD", label: "BTC/USD", source: "Uniswap V3", type: "spot" },
      { value: "ETH_USD", label: "ETH/USD", source: "Uniswap V3", type: "spot" },
      { value: "LINK_USD", label: "LINK/USD", source: "Uniswap V3", type: "spot" },
    ],
  },
  {
    label: "Spot · Solana",
    instruments: [
      { value: "SOL_USD", label: "SOL/USD", source: "Jupiter", type: "spot" },
      { value: "BNB_USD", label: "BNB/USD", source: "Jupiter", type: "spot" },
      { value: "XRP_USD", label: "XRP/USD", source: "Jupiter", type: "spot" },
      { value: "ADA_USD", label: "ADA/USD", source: "Jupiter", type: "spot" },
      { value: "AVAX_USD", label: "AVAX/USD", source: "Jupiter", type: "spot" },
      { value: "DOGE_USD", label: "DOGE/USD", source: "Jupiter", type: "spot" },
      { value: "DOT_USD", label: "DOT/USD", source: "Jupiter", type: "spot" },
    ],
  },
  {
    label: "Spot · Sui",
    instruments: [
      { value: "SUI_USD", label: "SUI/USD", source: "Aftermath", type: "spot" },
    ],
  },
  // ── Crypto Perps ────────────────────────────────────
  {
    label: "Perps · Hyperliquid",
    instruments: [
      { value: "BTC_USD_PERP_HL", label: "BTC/USD", source: "Hyperliquid", type: "perps" },
      { value: "ETH_USD_PERP_HL", label: "ETH/USD", source: "Hyperliquid", type: "perps" },
      { value: "SOL_USD_PERP_HL", label: "SOL/USD", source: "Hyperliquid", type: "perps" },
      { value: "SUI_USD_PERP_HL", label: "SUI/USD", source: "Hyperliquid", type: "perps" },
      { value: "ARB_USD_PERP_HL", label: "ARB/USD", source: "Hyperliquid", type: "perps" },
      { value: "AVAX_USD_PERP_HL", label: "AVAX/USD", source: "Hyperliquid", type: "perps" },
      { value: "DOGE_USD_PERP_HL", label: "DOGE/USD", source: "Hyperliquid", type: "perps" },
      { value: "LINK_USD_PERP_HL", label: "LINK/USD", source: "Hyperliquid", type: "perps" },
      { value: "WIF_USD_PERP_HL", label: "WIF/USD", source: "Hyperliquid", type: "perps" },
      { value: "PEPE_USD_PERP_HL", label: "PEPE/USD", source: "Hyperliquid", type: "perps" },
      { value: "OP_USD_PERP_HL", label: "OP/USD", source: "Hyperliquid", type: "perps" },
      { value: "INJ_USD_PERP_HL", label: "INJ/USD", source: "Hyperliquid", type: "perps" },
      { value: "TIA_USD_PERP_HL", label: "TIA/USD", source: "Hyperliquid", type: "perps" },
      { value: "SEI_USD_PERP_HL", label: "SEI/USD", source: "Hyperliquid", type: "perps" },
      { value: "APT_USD_PERP_HL", label: "APT/USD", source: "Hyperliquid", type: "perps" },
      { value: "ONDO_USD_PERP_HL", label: "ONDO/USD", source: "Hyperliquid", type: "perps" },
      { value: "NEAR_USD_PERP_HL", label: "NEAR/USD", source: "Hyperliquid", type: "perps" },
      { value: "FTM_USD_PERP_HL", label: "FTM/USD", source: "Hyperliquid", type: "perps" },
      { value: "RENDER_USD_PERP_HL", label: "RENDER/USD", source: "Hyperliquid", type: "perps" },
      { value: "ATOM_USD_PERP_HL", label: "ATOM/USD", source: "Hyperliquid", type: "perps" },
    ],
  },
  {
    label: "Perps · Jupiter",
    instruments: [
      { value: "BTC_USD_PERP_JUP", label: "BTC/USD", source: "Jupiter Perps", type: "perps" },
      { value: "SOL_USD_PERP_JUP", label: "SOL/USD", source: "Jupiter Perps", type: "perps" },
      { value: "ETH_USD_PERP_JUP", label: "ETH/USD", source: "Jupiter Perps", type: "perps" },
    ],
  },
  // ── On-chain FX (Mento on Monad) ────────────────────
  {
    label: "FX · Monad (Mento)",
    instruments: [
      { value: "EUR_USD_MENTO", label: "EUR/USD", source: "Mento", type: "spot" },
      { value: "GBP_USD_MENTO", label: "GBP/USD", source: "Mento", type: "spot" },
      { value: "BRL_USD_MENTO", label: "BRL/USD", source: "Mento", type: "spot" },
      { value: "KES_USD_MENTO", label: "KES/USD", source: "Mento", type: "spot" },
      { value: "XAU_USD_MENTO", label: "XAU/USD", source: "Mento", type: "spot" },
    ],
  },
];

export const TIMEFRAMES: { value: Timeframe; label: string }[] = [
  { value: "M1", label: "1m" },
  { value: "M5", label: "5m" },
  { value: "M15", label: "15m" },
  { value: "M30", label: "30m" },
  { value: "H1", label: "1H" },
  { value: "H4", label: "4H" },
  { value: "D1", label: "1D" },
  { value: "W1", label: "1W" },
];
