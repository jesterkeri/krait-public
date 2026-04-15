import type {
  BrokerTrade, CryptoTrade, BrokerPosition, CryptoPosition,
  FarmingPosition, BridgeTransfer, PerformanceMetrics, MonthlyPnl,
  BreakdownRow, Approval, AgentStatus, AgentHealth, ScheduledJob,
  TrainingJobSummary, DailySummary, CorrelationMatrix, RegimeState,
  VolatilityData, KellyData, EvDataPoint, LeadLagPair, FeedbackRule,
  DeployedModel, BacktestResult, BacktestTrade,
  EconomicEvent, SentimentAlert, MacroSnapshot, StrategyInfo,
  AgentActivityEntry, InstrumentProfile,
  LeaderboardEntry, UserProfile,
  WalletActivity, TrackedWallet,
} from "@/types/dashboard";

// ── Dashboard Stats ────────────────────────────────────────────────────

export const mockDashboardStats = {
  todayPnl: 166.50,
  todayPnlPercent: 1.47,
  totalPnl: 2841.30,
  winRate: 66.7,
  activePositions: 3,
  sharpeRatio: 1.84,
  maxDrawdown: -4.2,
};

export const mockPortfolioBreakdown = {
  broker: 6245,
  cryptoTrading: 2100,
  farming: 1650,
  idle: 250,
};

// Generate mock equity curve — 30 days
export const mockEquityCurve: number[] = (() => {
  const pts: number[] = [];
  let v = 8000;
  for (let i = 0; i < 90; i++) {
    v += (Math.random() - 0.42) * 80;
    pts.push(Math.round(v * 100) / 100);
  }
  return pts;
})();

export const mockDailyPnl: number[] = [
  45, -12, 78, 23, -34, 92, 15, -8, 67, 41, -19, 88, 33, 56,
];

export const mockWinRateTrend: number[] = [
  62, 64, 61, 65, 63, 67, 66, 68, 64, 66, 67, 65, 68, 67, 66, 69, 68, 65, 67, 66, 68, 67, 69, 66, 67, 68, 66, 67, 68, 67,
];

// ── Agent ──────────────────────────────────────────────────────────────

export const mockAgentStatus: AgentStatus = {
  running: true,
  mode: "autopilot",
  uptime: "4h 12m",
  ticks: 1542,
  instruments: 15,
  winRate: "66.7%",
  streak: "3W",
  todayPnl: "+1.47%",
};

export const mockAgentHealth: AgentHealth = {
  tickAvg: "245ms",
  p95: "510ms",
  errorsPerHour: 0,
  memory: "187MB",
};

// ── Broker Trades ──────────────────────────────────────────────────────

export const mockBrokerTrades: BrokerTrade[] = [
  { id: "bt1", instrument: "EUR_USD", direction: "long", lots: "0.50", entryPrice: "1.08542", exitPrice: "1.08742", pips: "+20.0", pnl: "+$100.00", fees: "$2.40", duration: "2h 15m", broker: "OANDA", strategy: "ict-ob-fvg", grade: "A+", status: "closed", openedAt: Date.now() - 7200000, closedAt: Date.now() - 3600000, reasoning: "H4 bullish OB with FVG confluence at discount. London killzone entry. HTF D1 bullish structure intact.", quantBreakdown: { confluenceScore: 0.87, mlConfidence: 0.78, kellySizing: 2.8, ev: 1.4, rr: 3.2 } },
  { id: "bt2", instrument: "XAU_USD", direction: "short", lots: "0.10", entryPrice: "2341.50", exitPrice: "2318.20", pips: "+23.3", pnl: "+$233.00", fees: "$4.10", duration: "5h 40m", broker: "OANDA", strategy: "ict-sweep-ob", grade: "A", status: "closed", openedAt: Date.now() - 28800000, closedAt: Date.now() - 10800000, reasoning: "Weekly supply zone sweep into H4 bearish OB. NY session. D1 showing distribution.", quantBreakdown: { confluenceScore: 0.82, mlConfidence: 0.74, kellySizing: 2.4, ev: 1.2, rr: 2.8 } },
  { id: "bt3", instrument: "GBP_USD", direction: "long", lots: "1.00", entryPrice: "1.26320", exitPrice: "1.26505", pips: "+18.5", pnl: "+$185.00", fees: "$3.20", duration: "1h 45m", broker: "OANDA", strategy: "ict-fvg-fill", grade: "A+", status: "closed", openedAt: Date.now() - 86400000, closedAt: Date.now() - 72000000, reasoning: "M15 bullish FVG fill in OTE zone. H4 bullish BOS confirmed. London-NY overlap.", quantBreakdown: { confluenceScore: 0.91, mlConfidence: 0.82, kellySizing: 3.1, ev: 1.6, rr: 3.5 } },
  { id: "bt4", instrument: "USD_JPY", direction: "short", lots: "0.30", entryPrice: "154.820", exitPrice: "154.510", pips: "+31.0", pnl: "+$60.50", fees: "$1.80", duration: "3h 20m", broker: "OANDA", strategy: "ict-killzone", grade: "A", status: "closed", openedAt: Date.now() - 172800000, closedAt: Date.now() - 162000000, reasoning: "Asian session high swept, bearish displacement into H1 supply. D1 bearish bias.", quantBreakdown: { confluenceScore: 0.79, mlConfidence: 0.71, kellySizing: 2.1, ev: 1.1, rr: 2.5 } },
  { id: "bt5", instrument: "NAS100", direction: "long", lots: "0.50", entryPrice: "18245.0", exitPrice: "18177.7", pips: "-67.3", pnl: "-$336.50", fees: "$5.40", duration: "4h 10m", broker: "OANDA", strategy: "ict-structure-break", grade: "A", status: "closed", openedAt: Date.now() - 259200000, closedAt: Date.now() - 245000000, reasoning: "H4 bullish BOS but failed at D1 supply. Trade invalidated by structure shift.", quantBreakdown: { confluenceScore: 0.76, mlConfidence: 0.68, kellySizing: 1.9, ev: 0.8, rr: 2.2 } },
  { id: "bt6", instrument: "EUR_USD", direction: "short", lots: "0.30", entryPrice: "1.08610", exitPrice: null, pips: null, pnl: "+$20.40", fees: "$0.00", duration: "45m", broker: "OANDA", strategy: "ict-ob-fvg", grade: "A", status: "open", openedAt: Date.now() - 2700000, closedAt: null, reasoning: "H1 bearish OB retest with M15 confirmation. NY session open.", quantBreakdown: { confluenceScore: 0.84, mlConfidence: 0.76, kellySizing: 2.5, ev: 1.3, rr: 3.0 } },
  { id: "bt7", instrument: "XAU_USD", direction: "long", lots: "0.15", entryPrice: "2305.80", exitPrice: "2322.50", pips: "+16.7", pnl: "+$250.50", fees: "$3.80", duration: "3h 50m", broker: "OANDA", strategy: "ict-fvg-fill", grade: "A+", status: "closed", openedAt: Date.now() - 345600000, closedAt: Date.now() - 332000000, reasoning: "H4 bullish FVG fill at 0.705 OTE. D1 demand zone holding. London session.", quantBreakdown: { confluenceScore: 0.90, mlConfidence: 0.80, kellySizing: 3.0, ev: 1.5, rr: 3.4 } },
  { id: "bt8", instrument: "GBP_USD", direction: "short", lots: "0.50", entryPrice: "1.26810", exitPrice: "1.26520", pips: "+29.0", pnl: "+$145.00", fees: "$2.90", duration: "2h 30m", broker: "OANDA", strategy: "ict-killzone", grade: "A", status: "closed", openedAt: Date.now() - 432000000, closedAt: Date.now() - 423000000, reasoning: "NY killzone entry. H1 supply zone with bearish displacement. M15 BOS confirmed.", quantBreakdown: { confluenceScore: 0.85, mlConfidence: 0.77, kellySizing: 2.7, ev: 1.4, rr: 3.1 } },
  { id: "bt9", instrument: "USD_JPY", direction: "long", lots: "0.20", entryPrice: "153.420", exitPrice: "153.780", pips: "+36.0", pnl: "+$47.20", fees: "$1.50", duration: "4h 5m", broker: "OANDA", strategy: "ict-ob-fvg", grade: "A", status: "closed", openedAt: Date.now() - 518400000, closedAt: Date.now() - 504000000, reasoning: "H4 bullish OB + FVG overlap. Asian session liquidity sweep into demand.", quantBreakdown: { confluenceScore: 0.81, mlConfidence: 0.73, kellySizing: 2.3, ev: 1.2, rr: 2.7 } },
  { id: "bt10", instrument: "EUR_USD", direction: "long", lots: "0.40", entryPrice: "1.08120", exitPrice: "1.08045", pips: "-7.5", pnl: "-$30.00", fees: "$2.10", duration: "1h 10m", broker: "OANDA", strategy: "ict-structure-break", grade: "A", status: "closed", openedAt: Date.now() - 604800000, closedAt: Date.now() - 600600000, reasoning: "M15 bullish BOS but SL hit before continuation. H4 bias was correct.", quantBreakdown: { confluenceScore: 0.77, mlConfidence: 0.70, kellySizing: 2.0, ev: 0.9, rr: 2.4 } },
  { id: "bt11", instrument: "NAS100", direction: "short", lots: "0.20", entryPrice: "18312.0", exitPrice: "18265.5", pips: "+46.5", pnl: "+$93.00", fees: "$4.60", duration: "2h 55m", broker: "OANDA", strategy: "ict-sweep-ob", grade: "A+", status: "closed", openedAt: Date.now() - 691200000, closedAt: Date.now() - 680400000, reasoning: "D1 premium zone. H4 equal highs swept into supply OB. Strong displacement.", quantBreakdown: { confluenceScore: 0.88, mlConfidence: 0.79, kellySizing: 2.9, ev: 1.4, rr: 3.2 } },
  { id: "bt12", instrument: "GBP_USD", direction: "long", lots: "0.60", entryPrice: "1.25940", exitPrice: "1.26180", pips: "+24.0", pnl: "+$144.00", fees: "$3.40", duration: "3h 15m", broker: "OANDA", strategy: "ict-fvg-fill", grade: "A", status: "closed", openedAt: Date.now() - 777600000, closedAt: Date.now() - 766000000, reasoning: "London-NY overlap. H1 FVG fill at discount. D1 bullish structure intact.", quantBreakdown: { confluenceScore: 0.83, mlConfidence: 0.75, kellySizing: 2.5, ev: 1.2, rr: 2.8 } },
  { id: "bt13", instrument: "XAU_USD", direction: "short", lots: "0.08", entryPrice: "2358.40", exitPrice: "2362.10", pips: "-3.7", pnl: "-$29.60", fees: "$2.20", duration: "50m", broker: "OANDA", strategy: "ict-killzone", grade: "A", status: "closed", openedAt: Date.now() - 864000000, closedAt: Date.now() - 861000000, reasoning: "Asian range sweep but no displacement. SL hit on volatility spike.", quantBreakdown: { confluenceScore: 0.75, mlConfidence: 0.67, kellySizing: 1.8, ev: 0.7, rr: 2.1 } },
  { id: "bt14", instrument: "USD_JPY", direction: "short", lots: "0.40", entryPrice: "155.240", exitPrice: "154.880", pips: "+36.0", pnl: "+$93.60", fees: "$2.00", duration: "5h 20m", broker: "OANDA", strategy: "ict-ob-fvg", grade: "A+", status: "closed", openedAt: Date.now() - 950400000, closedAt: Date.now() - 931200000, reasoning: "Weekly bearish OB retest. H4 supply confirmed. London session momentum.", quantBreakdown: { confluenceScore: 0.92, mlConfidence: 0.83, kellySizing: 3.2, ev: 1.7, rr: 3.6 } },
  { id: "bt15", instrument: "EUR_USD", direction: "long", lots: "0.35", entryPrice: "1.07890", exitPrice: "1.08110", pips: "+22.0", pnl: "+$77.00", fees: "$2.30", duration: "2h 40m", broker: "OANDA", strategy: "ict-structure-break", grade: "A", status: "closed", openedAt: Date.now() - 1036800000, closedAt: Date.now() - 1027200000, reasoning: "H4 bullish BOS. M15 entry at discount OB. NY AM session.", quantBreakdown: { confluenceScore: 0.80, mlConfidence: 0.74, kellySizing: 2.4, ev: 1.1, rr: 2.6 } },
];

// ── Crypto Trades ──────────────────────────────────────────────────────

export const mockCryptoTrades: CryptoTrade[] = [
  { id: "ct1", instrument: "BTC_USD", direction: "long", size: "0.02 BTC", entryPrice: "63,492.00", exitPrice: "64,120.00", pnl: "+$125.60", gasFees: "$2.80", chain: "Base", dex: "Uniswap V3", mode: "spot", strategy: "ict-structure", grade: "A", status: "closed", openedAt: Date.now() - 14400000, closedAt: Date.now() - 7200000, reasoning: "D1 bullish structure with H4 OB at discount. On-chain volume confirmation.", quantBreakdown: { confluenceScore: 0.83, mlConfidence: 0.75, kellySizing: 2.6, ev: 1.3, rr: 2.8 } },
  { id: "ct2", instrument: "SOL_USD", direction: "long", size: "15 SOL", entryPrice: "148.20", exitPrice: "152.40", pnl: "+$63.00", gasFees: "$0.12", chain: "Solana", dex: "Jupiter", mode: "spot", strategy: "trend-follow", grade: "A", status: "closed", openedAt: Date.now() - 43200000, closedAt: Date.now() - 28800000, reasoning: "SMA20 > SMA50, RSI pullback to 45, volume increasing. S/R bounce at $147.", quantBreakdown: { confluenceScore: 0.78, mlConfidence: 0.72, kellySizing: 2.2, ev: 1.1, rr: 2.5 } },
  { id: "ct3", instrument: "ETH_USD", direction: "short", size: "1.5 ETH", entryPrice: "3,420.00", exitPrice: "3,380.00", pnl: "+$60.00", gasFees: "$4.20", chain: "Base", dex: "Uniswap V3", mode: "spot", strategy: "mean-reversion", grade: "A", status: "closed", openedAt: Date.now() - 86400000, closedAt: Date.now() - 72000000, reasoning: "Price above upper BB, RSI 78. SMA200 below = risk. Mean reversion to SMA20.", quantBreakdown: { confluenceScore: 0.74, mlConfidence: 0.69, kellySizing: 1.8, ev: 0.9, rr: 2.2 } },
  { id: "ct4", instrument: "SUI_USD", direction: "long", size: "500 SUI", entryPrice: "1.82", exitPrice: "1.68", pnl: "-$70.00", gasFees: "$0.08", chain: "Sui", dex: "Aftermath", mode: "spot", strategy: "breakout", grade: "A", status: "closed", openedAt: Date.now() - 172800000, closedAt: Date.now() - 158400000, reasoning: "Breakout above $1.80 resistance. Failed — low liquidity caused false breakout.", quantBreakdown: { confluenceScore: 0.71, mlConfidence: 0.64, kellySizing: 1.5, ev: 0.6, rr: 2.0 } },
  { id: "ct5", instrument: "BTC_USD", direction: "long", size: "0.015 BTC", entryPrice: "63,800.00", exitPrice: null, pnl: "+$48.30", gasFees: "$0.00", chain: "Base", dex: "Uniswap V3", mode: "spot", strategy: "ict-structure", grade: "A+", status: "open", openedAt: Date.now() - 5400000, closedAt: null, reasoning: "H4 bullish FVG fill at OTE. D1 trend intact. Strong volume.", quantBreakdown: { confluenceScore: 0.89, mlConfidence: 0.81, kellySizing: 3.0, ev: 1.5, rr: 3.3 } },
  { id: "ct6", instrument: "ETH_USD", direction: "long", size: "2.0 ETH", entryPrice: "3,350.00", exitPrice: "3,412.00", pnl: "+$124.00", gasFees: "$3.60", chain: "Base", dex: "Uniswap V3", mode: "spot", strategy: "ict-structure", grade: "A", status: "closed", openedAt: Date.now() - 259200000, closedAt: Date.now() - 245000000, reasoning: "D1 bullish OB retest. H4 FVG confluence. On-chain volume spike.", quantBreakdown: { confluenceScore: 0.82, mlConfidence: 0.74, kellySizing: 2.5, ev: 1.2, rr: 2.8 } },
  { id: "ct7", instrument: "SOL_USD", direction: "short", size: "25 SOL", entryPrice: "155.80", exitPrice: "152.40", pnl: "+$85.00", gasFees: "$0.10", chain: "Solana", dex: "Jupiter", mode: "perps", strategy: "mean-reversion", grade: "A", status: "closed", openedAt: Date.now() - 345600000, closedAt: Date.now() - 332000000, reasoning: "RSI overbought at 82. Price at upper BB. SMA200 rejection. 2x leverage.", quantBreakdown: { confluenceScore: 0.79, mlConfidence: 0.71, kellySizing: 2.2, ev: 1.0, rr: 2.4 } },
  { id: "ct8", instrument: "SUI_USD", direction: "long", size: "1000 SUI", entryPrice: "1.72", exitPrice: "1.81", pnl: "+$90.00", gasFees: "$0.06", chain: "Sui", dex: "Aftermath", mode: "spot", strategy: "breakout", grade: "A", status: "closed", openedAt: Date.now() - 432000000, closedAt: Date.now() - 418000000, reasoning: "Breakout above $1.70 resistance with volume. SMA20 > SMA50 confirmed.", quantBreakdown: { confluenceScore: 0.76, mlConfidence: 0.68, kellySizing: 1.9, ev: 0.9, rr: 2.2 } },
  { id: "ct9", instrument: "BTC_USD", direction: "short", size: "0.01 BTC", entryPrice: "65,200.00", exitPrice: "65,580.00", pnl: "-$38.00", gasFees: "$2.40", chain: "Base", dex: "Uniswap V3", mode: "perps", strategy: "ict-structure", grade: "A", status: "closed", openedAt: Date.now() - 518400000, closedAt: Date.now() - 510000000, reasoning: "H4 supply zone test. Failed — strong buying absorbed supply. 3x leverage.", quantBreakdown: { confluenceScore: 0.73, mlConfidence: 0.66, kellySizing: 1.7, ev: 0.7, rr: 2.0 } },
  { id: "ct10", instrument: "ETH_USD", direction: "long", size: "1.0 ETH", entryPrice: "3,280.00", exitPrice: "3,310.00", pnl: "+$30.00", gasFees: "$3.80", chain: "Base", dex: "Uniswap V3", mode: "spot", strategy: "trend-follow", grade: "A", status: "closed", openedAt: Date.now() - 604800000, closedAt: Date.now() - 590000000, reasoning: "SMA20 bounce. RSI 48 — neutral with bullish structure. Volume average.", quantBreakdown: { confluenceScore: 0.74, mlConfidence: 0.67, kellySizing: 1.8, ev: 0.8, rr: 2.1 } },
  { id: "ct11", instrument: "SOL_USD", direction: "long", size: "30 SOL", entryPrice: "142.50", exitPrice: "148.20", pnl: "+$171.00", gasFees: "$0.14", chain: "Solana", dex: "Jupiter", mode: "spot", strategy: "trend-follow", grade: "A+", status: "closed", openedAt: Date.now() - 691200000, closedAt: Date.now() - 672000000, reasoning: "Daily uptrend. Pullback to SMA50. RSI reset to 42. Strong on-chain flows.", quantBreakdown: { confluenceScore: 0.86, mlConfidence: 0.78, kellySizing: 2.8, ev: 1.4, rr: 3.0 } },
  { id: "ct12", instrument: "SUI_USD", direction: "long", size: "800 SUI", entryPrice: "1.65", exitPrice: "1.58", pnl: "-$56.00", gasFees: "$0.05", chain: "Sui", dex: "Aftermath", mode: "spot", strategy: "breakout", grade: "A", status: "closed", openedAt: Date.now() - 777600000, closedAt: Date.now() - 770000000, reasoning: "Attempted breakout above $1.64. Rejected — thin order book caused slippage.", quantBreakdown: { confluenceScore: 0.70, mlConfidence: 0.63, kellySizing: 1.4, ev: 0.5, rr: 1.8 } },
];

// ── Positions ──────────────────────────────────────────────────────────

export const mockBrokerPositions: BrokerPosition[] = [
  { id: "bp1", instrument: "EUR_USD", direction: "long", lots: "0.50", entryPrice: "1.08542", currentPrice: "1.08612", unrealizedPl: "+$45.20", sl: "1.08342", tp: "1.08942", marginPercent: "4.8%", broker: "OANDA", openedAt: Date.now() - 3600000 },
  { id: "bp2", instrument: "XAU_USD", direction: "short", lots: "0.10", entryPrice: "2,341.50", currentPrice: "2,348.20", unrealizedPl: "-$22.10", sl: "2,355.00", tp: "2,320.00", marginPercent: "5.2%", broker: "OANDA", openedAt: Date.now() - 7200000 },
  { id: "bp3", instrument: "GBP_USD", direction: "long", lots: "0.30", entryPrice: "1.26320", currentPrice: "1.26405", unrealizedPl: "+$25.50", sl: "1.26120", tp: "1.26720", marginPercent: "3.1%", broker: "OANDA", openedAt: Date.now() - 5400000 },
];

export const mockCryptoPositions: CryptoPosition[] = [
  { id: "cp1", instrument: "BTC_USD", direction: "long", size: "0.015 BTC", entryPrice: "63,800.00", currentPrice: "64,020.00", unrealizedPl: "+$33.00", chain: "Base", dex: "Uniswap V3", openedAt: Date.now() - 5400000 },
  { id: "cp2", instrument: "SOL_USD", direction: "long", size: "20 SOL", entryPrice: "149.50", currentPrice: "151.20", unrealizedPl: "+$34.00", chain: "Solana", dex: "Jupiter", openedAt: Date.now() - 10800000 },
];

export const mockFarmingPositions: FarmingPosition[] = [
  { id: "fp1", protocol: "Aftermath", pool: "SUI/USDC", deposited: "$800.00", currentValue: "$824.50", apr: "12.4%", earned: "$24.50", chain: "Sui", startedAt: Date.now() - 604800000, status: "active" },
  { id: "fp2", protocol: "Uniswap V3", pool: "ETH/USDC", deposited: "$500.00", currentValue: "$512.80", apr: "8.2%", earned: "$12.80", chain: "Base", startedAt: Date.now() - 1209600000, status: "active" },
  { id: "fp3", protocol: "Jupiter", pool: "SOL/USDC", deposited: "$250.00", currentValue: "$258.40", apr: "15.6%", earned: "$8.40", chain: "Solana", startedAt: Date.now() - 432000000, status: "active" },
  { id: "fp4", protocol: "Kuru", pool: "USDC/USDT", deposited: "$100.00", currentValue: "$100.80", apr: "4.1%", earned: "$0.80", chain: "Monad", startedAt: Date.now() - 259200000, status: "pending_harvest" },
];

export const mockBridgeTransfers: BridgeTransfer[] = [
  { id: "br1", fromChain: "Base", toChain: "Sui", amount: "$500.00", token: "USDC", bridge: "CCTP v2", status: "confirming", eta: "~3 min", initiatedAt: Date.now() - 120000 },
];

// ── Performance ────────────────────────────────────────────────────────

export const mockPerformance: PerformanceMetrics = {
  sharpe: 1.84, sortino: 2.41, winRate: 66.7, maxDrawdown: -4.2,
  totalPnl: 2841.30, totalTrades: 247, totalWins: 165, totalLosses: 82,
};

export const mockMonthlyPnl: MonthlyPnl[] = [
  { month: "May", pnl: 320 }, { month: "Jun", pnl: -85 }, { month: "Jul", pnl: 445 },
  { month: "Aug", pnl: 210 }, { month: "Sep", pnl: -120 }, { month: "Oct", pnl: 380 },
  { month: "Nov", pnl: 520 }, { month: "Dec", pnl: 290 }, { month: "Jan", pnl: -45 },
  { month: "Feb", pnl: 410 }, { month: "Mar", pnl: 356 }, { month: "Apr", pnl: 160 },
];

export const mockBreakdownByInstrument: BreakdownRow[] = [
  { label: "EUR_USD", trades: 62, wins: 42, losses: 20, winRate: "67.7%", pnl: "+$842.30" },
  { label: "XAU_USD", trades: 38, wins: 26, losses: 12, winRate: "68.4%", pnl: "+$621.50" },
  { label: "GBP_USD", trades: 45, wins: 28, losses: 17, winRate: "62.2%", pnl: "+$412.80" },
  { label: "BTC_USD", trades: 35, wins: 24, losses: 11, winRate: "68.6%", pnl: "+$388.20" },
  { label: "NAS100", trades: 22, wins: 14, losses: 8, winRate: "63.6%", pnl: "+$245.60" },
  { label: "SOL_USD", trades: 28, wins: 18, losses: 10, winRate: "64.3%", pnl: "+$198.40" },
  { label: "USD_JPY", trades: 17, wins: 13, losses: 4, winRate: "76.5%", pnl: "+$132.50" },
];

export const mockBreakdownByMode: BreakdownRow[] = [
  { label: "Forex", trades: 124, wins: 83, losses: 41, winRate: "66.9%", pnl: "+$1,387.60" },
  { label: "Spot", trades: 68, wins: 46, losses: 22, winRate: "67.6%", pnl: "+$786.40" },
  { label: "Commodities", trades: 38, wins: 26, losses: 12, winRate: "68.4%", pnl: "+$621.50" },
  { label: "Indices", trades: 17, wins: 10, losses: 7, winRate: "58.8%", pnl: "+$45.80" },
];

export const mockBreakdownByTradeType: BreakdownRow[] = [
  { label: "M15/H4/D1", trades: 98, wins: 68, losses: 30, winRate: "69.4%", pnl: "+$1,420.30" },
  { label: "H1/H4/D1", trades: 82, wins: 54, losses: 28, winRate: "65.9%", pnl: "+$945.80" },
  { label: "H1/D1/W1", trades: 45, wins: 28, losses: 17, winRate: "62.2%", pnl: "+$362.40" },
  { label: "M15/H1/H4", trades: 22, wins: 15, losses: 7, winRate: "68.2%", pnl: "+$112.80" },
];

// ── Approvals ──────────────────────────────────────────────────────────

export const mockPendingApprovals: Approval[] = [
  { id: "ap1", instrument: "EUR_USD", direction: "long", entryPrice: 1.08542, stopLoss: 1.08342, takeProfit: 1.08942, rr: 2.0, confluenceGrade: "A+", mlConfidence: 0.78, ev: 1.2, positionSize: "0.50 lots", strategy: "ict-ob-fvg", reasoning: "H4 bullish OB with FVG confluence at discount. London killzone. HTF D1 bullish.", status: "pending", requestedAt: Date.now() - 300000, expiresAt: Date.now() + 600000 },
  { id: "ap2", instrument: "XAU_USD", direction: "short", entryPrice: 2341.50, stopLoss: 2355.00, takeProfit: 2320.00, rr: 1.6, confluenceGrade: "A", mlConfidence: 0.72, ev: 0.9, positionSize: "0.10 lots", strategy: "ict-sweep-ob", reasoning: "Weekly supply sweep into H4 bearish OB. NY session. D1 distribution.", status: "pending", requestedAt: Date.now() - 180000, expiresAt: Date.now() + 480000 },
];

export const mockApprovalHistory: Approval[] = [
  { id: "ah1", instrument: "GBP_USD", direction: "long", entryPrice: 1.2632, stopLoss: 1.2612, takeProfit: 1.2672, rr: 2.0, confluenceGrade: "A+", mlConfidence: 0.82, ev: 1.6, positionSize: "1.00 lots", strategy: "ict-fvg-fill", reasoning: "", status: "approved", requestedAt: Date.now() - 86400000, expiresAt: 0, respondedAt: Date.now() - 86100000, respondedVia: "web" },
  { id: "ah2", instrument: "USD_JPY", direction: "short", entryPrice: 154.82, stopLoss: 155.10, takeProfit: 154.10, rr: 2.6, confluenceGrade: "A", mlConfidence: 0.71, ev: 1.1, positionSize: "0.30 lots", strategy: "ict-killzone", reasoning: "", status: "approved", requestedAt: Date.now() - 172800000, expiresAt: 0, respondedAt: Date.now() - 172500000, respondedVia: "telegram" },
  { id: "ah3", instrument: "NAS100", direction: "long", entryPrice: 18245, stopLoss: 18175, takeProfit: 18385, rr: 2.0, confluenceGrade: "A", mlConfidence: 0.68, ev: 0.8, positionSize: "0.50 lots", strategy: "ict-structure", reasoning: "", status: "rejected", requestedAt: Date.now() - 259200000, expiresAt: 0, respondedAt: Date.now() - 258900000, respondedVia: "web" },
];

// ── Tools / Quant ──────────────────────────────────────────────────────

export const mockCorrelationMatrix: CorrelationMatrix = {
  instruments: ["EUR_USD", "GBP_USD", "XAU_USD", "BTC_USD", "NAS100", "SOL_USD", "USD_JPY", "ETH_USD"],
  values: [
    [ 1.00,  0.87, 0.42,  0.15, 0.22,  0.18, -0.72,  0.12],
    [ 0.87,  1.00, 0.38,  0.12, 0.19,  0.14, -0.68,  0.10],
    [ 0.42,  0.38, 1.00, -0.08, 0.05, -0.05, -0.45, -0.06],
    [ 0.15,  0.12,-0.08,  1.00, 0.65,  0.82,  0.10,  0.91],
    [ 0.22,  0.19, 0.05,  0.65, 1.00,  0.58,  0.08,  0.60],
    [ 0.18,  0.14,-0.05,  0.82, 0.58,  1.00,  0.12,  0.78],
    [-0.72, -0.68,-0.45,  0.10, 0.08,  0.12,  1.00,  0.08],
    [ 0.12,  0.10,-0.06,  0.91, 0.60,  0.78,  0.08,  1.00],
  ],
};

export const mockRegimeStates: RegimeState[] = [
  { instrument: "EUR_USD", regime: "trending", confidence: 78, since: "Mar 22", history: [{ date: "Feb", regime: "ranging" }, { date: "Mar 1", regime: "volatile" }, { date: "Mar 22", regime: "trending" }] },
  { instrument: "GBP_USD", regime: "ranging", confidence: 65, since: "Mar 28", history: [{ date: "Feb", regime: "trending" }, { date: "Mar 15", regime: "trending" }, { date: "Mar 28", regime: "ranging" }] },
  { instrument: "XAU_USD", regime: "volatile", confidence: 82, since: "Mar 30", history: [{ date: "Feb", regime: "ranging" }, { date: "Mar 10", regime: "trending" }, { date: "Mar 30", regime: "volatile" }] },
  { instrument: "BTC_USD", regime: "trending", confidence: 71, since: "Mar 18", history: [{ date: "Feb", regime: "volatile" }, { date: "Mar 5", regime: "ranging" }, { date: "Mar 18", regime: "trending" }] },
  { instrument: "SOL_USD", regime: "volatile", confidence: 74, since: "Apr 1", history: [{ date: "Feb", regime: "trending" }, { date: "Mar 20", regime: "ranging" }, { date: "Apr 1", regime: "volatile" }] },
  { instrument: "NAS100", regime: "trending", confidence: 69, since: "Mar 25", history: [{ date: "Feb", regime: "ranging" }, { date: "Mar 12", regime: "volatile" }, { date: "Mar 25", regime: "trending" }] },
];

export const mockVolatilityData: VolatilityData[] = [
  { instrument: "EUR_USD", ewmaVol: 8.2, avg30d: 7.8, sparkline: [7.5, 7.8, 8.1, 7.9, 8.4, 8.0, 8.2, 8.5, 8.1, 8.2] },
  { instrument: "GBP_USD", ewmaVol: 9.4, avg30d: 9.1, sparkline: [8.8, 9.2, 9.0, 9.5, 9.1, 9.3, 9.6, 9.2, 9.4, 9.4] },
  { instrument: "XAU_USD", ewmaVol: 15.8, avg30d: 14.2, sparkline: [13.5, 14.0, 14.8, 15.2, 14.5, 15.0, 15.5, 16.0, 15.4, 15.8] },
  { instrument: "BTC_USD", ewmaVol: 52.4, avg30d: 48.6, sparkline: [45, 47, 50, 48, 52, 49, 51, 54, 50, 52] },
  { instrument: "SOL_USD", ewmaVol: 68.2, avg30d: 62.5, sparkline: [58, 62, 60, 65, 63, 68, 64, 70, 66, 68] },
  { instrument: "NAS100", ewmaVol: 18.5, avg30d: 17.2, sparkline: [16, 17, 16.5, 18, 17.5, 18.2, 17.8, 19, 18, 18.5] },
];

export const mockKellyData: KellyData[] = [
  { instrument: "EUR_USD", kellyPercent: 2.8, optimalFraction: 0.112, edge: 0.34, recentWinRate: 67.7, suggestedSize: 2.8 },
  { instrument: "XAU_USD", kellyPercent: 2.4, optimalFraction: 0.096, edge: 0.37, recentWinRate: 68.4, suggestedSize: 2.4 },
  { instrument: "GBP_USD", kellyPercent: 2.1, optimalFraction: 0.084, edge: 0.24, recentWinRate: 62.2, suggestedSize: 2.1 },
  { instrument: "BTC_USD", kellyPercent: 3.0, optimalFraction: 0.120, edge: 0.39, recentWinRate: 68.6, suggestedSize: 3.0 },
  { instrument: "SOL_USD", kellyPercent: 1.8, optimalFraction: 0.072, edge: 0.28, recentWinRate: 64.3, suggestedSize: 1.8 },
  { instrument: "NAS100", kellyPercent: 1.5, optimalFraction: 0.060, edge: 0.18, recentWinRate: 58.8, suggestedSize: 1.5 },
];

export const mockEvData: EvDataPoint[] = (() => {
  const pts: EvDataPoint[] = [];
  for (let i = 0; i < 50; i++) {
    const ev = (Math.random() - 0.35) * 3;
    const taken = ev > 0.1;
    const pnl = taken ? ev * (0.8 + Math.random() * 0.8) + (Math.random() - 0.4) * 0.5 : 0;
    pts.push({ ev: Math.round(ev * 100) / 100, pnl: Math.round(pnl * 100) / 100, taken });
  }
  return pts;
})();

export const mockLeadLagPairs: LeadLagPair[] = [
  { instrumentA: "EUR_USD", instrumentB: "GBP_USD", lags: [{ lag: -5, correlation: 0.42 }, { lag: -4, correlation: 0.51 }, { lag: -3, correlation: 0.60 }, { lag: -2, correlation: 0.72 }, { lag: -1, correlation: 0.81 }, { lag: 0, correlation: 0.87 }, { lag: 1, correlation: 0.79 }, { lag: 2, correlation: 0.68 }, { lag: 3, correlation: 0.55 }, { lag: 4, correlation: 0.44 }, { lag: 5, correlation: 0.35 }] },
  { instrumentA: "BTC_USD", instrumentB: "ETH_USD", lags: [{ lag: -5, correlation: 0.55 }, { lag: -4, correlation: 0.64 }, { lag: -3, correlation: 0.72 }, { lag: -2, correlation: 0.80 }, { lag: -1, correlation: 0.87 }, { lag: 0, correlation: 0.91 }, { lag: 1, correlation: 0.85 }, { lag: 2, correlation: 0.76 }, { lag: 3, correlation: 0.65 }, { lag: 4, correlation: 0.54 }, { lag: 5, correlation: 0.45 }] },
];

// ── Settings ───────────────────────────────────────────────────────────

export const mockConfig = {
  agentMode: "autopilot" as const,
  enabledChains: ["base", "sui"] as string[],
  enabledModes: ["spot", "forex", "commodities", "indices", "perps"] as string[],
  risk: { maxTradePercent: 3, dailyLossLimit: 5, drawdownHalt: 10, maxOpenPositions: 5 },
};

export const mockFeedbackRules: FeedbackRule[] = [
  { rule: "Never trade during NFP release", createdAt: Date.now() - 604800000 },
  { rule: "Reduce size on GBP pairs during Asian session", instrument: "GBP_USD", session: "asian", createdAt: Date.now() - 259200000 },
];

export const mockBlacklist = ["XRP_USD", "DOGE_USD"];

// ── Jobs ───────────────────────────────────────────────────────────────

export const mockScheduledJobs: ScheduledJob[] = [
  { name: "daily-summary", schedule: "0 0 * * *", scheduleHuman: "Daily at 00:00 UTC", lastRun: Date.now() - 7200000, nextRun: Date.now() + 79200000, status: "idle", lastDuration: "1.2s" },
  { name: "portfolio-rebalance", schedule: "0 */4 * * *", scheduleHuman: "Every 4 hours", lastRun: Date.now() - 3600000, nextRun: Date.now() + 10800000, status: "idle", lastDuration: "0.8s" },
  { name: "model-retrain", schedule: "0 3 * * 0", scheduleHuman: "Weekly Sun 03:00", lastRun: Date.now() - 259200000, nextRun: Date.now() + 345600000, status: "idle", lastDuration: "45.3s" },
  { name: "drift-monitor", schedule: "0 */6 * * *", scheduleHuman: "Every 6 hours", lastRun: Date.now() - 21600000, nextRun: Date.now() + 600000, status: "running", lastDuration: null },
];

export const mockTrainingJobs: TrainingJobSummary[] = [
  { id: "tj1", instrument: "EUR_USD", timeframe: "H1", strategy: "ICT", status: "complete", progress: 100, accuracy: 62.4, createdAt: Date.now() - 172800000, completedAt: Date.now() - 86400000 },
  { id: "tj2", instrument: "XAU_USD", timeframe: "H1", strategy: "ICT", status: "collecting", progress: 68, accuracy: null, createdAt: Date.now() - 3600000, completedAt: null },
  { id: "tj3", instrument: "BTC_USD", timeframe: "H4", strategy: "Classic TA", status: "complete", progress: 100, accuracy: 58.1, createdAt: Date.now() - 604800000, completedAt: Date.now() - 518400000 },
];

// ── Daily Summary ──────────────────────────────────────────────────────

export const mockDailySummary: DailySummary = {
  date: "2026-04-01",
  totalPnl: 166.50,
  tradeCount: 7,
  winCount: 5,
  lossCount: 2,
  winRate: 71.4,
  avgDuration: "1h 42m",
  totalFees: 14.20,
  bestTrade: { instrument: "XAU_USD", direction: "short", pnl: 233.00, duration: "5h 40m" },
  worstTrade: { instrument: "SUI_USD", direction: "long", pnl: -70.00, duration: "4h" },
  intradayEquity: [0, 45, 38, 120, 95, 145, 178, 210, 188, 195, 166, 155, 166],
  byInstrument: [
    { label: "EUR_USD", trades: 2, wins: 2, losses: 0, winRate: "100%", pnl: "+$120.40" },
    { label: "XAU_USD", trades: 1, wins: 1, losses: 0, winRate: "100%", pnl: "+$233.00" },
    { label: "BTC_USD", trades: 2, wins: 1, losses: 1, winRate: "50%", pnl: "+$55.60" },
    { label: "SUI_USD", trades: 1, wins: 0, losses: 1, winRate: "0%", pnl: "-$70.00" },
    { label: "SOL_USD", trades: 1, wins: 1, losses: 0, winRate: "100%", pnl: "+$63.00" },
  ],
  byMode: [
    { label: "Forex", trades: 3, wins: 3, losses: 0, winRate: "100%", pnl: "+$353.40" },
    { label: "Spot", trades: 4, wins: 2, losses: 2, winRate: "50%", pnl: "+$48.60" },
  ],
};

// ── Training / Models ──────────────────────────────────────────────────

export const mockDeployedModels: DeployedModel[] = [
  { instrument: "EUR_USD", timeframe: "H1", version: "v3", trainedAt: "2026-03-28", accuracy: 62.4, auc: 0.71, f1: 0.58, features: 42, samples: 578, driftStatus: "ok", rollingAccuracy: 68 },
  { instrument: "BTC_USD", timeframe: "H4", version: "v1", trainedAt: "2026-03-15", accuracy: 58.1, auc: 0.64, f1: 0.52, features: 42, samples: 312, driftStatus: "warning", rollingAccuracy: 54 },
];

export const mockBacktestResult: BacktestResult = {
  instrument: "EUR_USD", timeframe: "H1", strategy: "ICT", trades: 50,
  winRate: 64, sharpe: 1.72, maxDrawdown: -3.8, totalPnl: 1240.50, avgRr: 2.4, profitFactor: 1.78,
  equityCurve: (() => { let v = 0; return Array.from({ length: 50 }, () => { v += (Math.random() - 0.36) * 60; return Math.round(v * 100) / 100; }); })(),
  tradeList: Array.from({ length: 15 }, (_, i): BacktestTrade => ({
    num: i + 1,
    entry: (1.08 + Math.random() * 0.01).toFixed(5),
    exit: (1.08 + Math.random() * 0.01).toFixed(5),
    direction: Math.random() > 0.5 ? "long" : "short",
    pnl: `${Math.random() > 0.36 ? "+" : "-"}$${(Math.random() * 80 + 5).toFixed(2)}`,
    rMultiple: `${Math.random() > 0.36 ? "+" : "-"}${(Math.random() * 3 + 0.2).toFixed(1)}R`,
    duration: `${Math.floor(Math.random() * 8 + 1)}h ${Math.floor(Math.random() * 59)}m`,
  })),
};

// ── News & Sentiment ──────────────────────────────────────────────────

export const mockEconomicEvents: EconomicEvent[] = [
  { id: "e1", time: "2026-04-02 13:30", currency: "USD", event: "Non-Farm Payrolls", impact: "high", forecast: "180K", previous: "151K", actual: null },
  { id: "e2", time: "2026-04-02 13:30", currency: "USD", event: "Unemployment Rate", impact: "high", forecast: "4.1%", previous: "4.1%", actual: null },
  { id: "e3", time: "2026-04-02 15:00", currency: "USD", event: "ISM Manufacturing PMI", impact: "high", forecast: "49.8", previous: "50.3", actual: null },
  { id: "e4", time: "2026-04-02 10:00", currency: "EUR", event: "CPI Flash Estimate YoY", impact: "high", forecast: "2.1%", previous: "2.3%", actual: "2.2%" },
  { id: "e5", time: "2026-04-02 09:30", currency: "GBP", event: "Manufacturing PMI", impact: "medium", forecast: "44.6", previous: "44.9", actual: "44.5" },
  { id: "e6", time: "2026-04-02 08:00", currency: "EUR", event: "German Retail Sales MoM", impact: "medium", forecast: "0.3%", previous: "-0.2%", actual: "0.8%" },
  { id: "e7", time: "2026-04-03 02:00", currency: "AUD", event: "Trade Balance", impact: "medium", forecast: "5.6B", previous: "5.0B", actual: null },
  { id: "e8", time: "2026-04-03 12:15", currency: "USD", event: "ADP Employment Change", impact: "medium", forecast: "148K", previous: "140K", actual: null },
];

export const mockSentimentAlerts: SentimentAlert[] = [
  { id: "s1", source: "twitter", content: "Fed Chair Powell signals potential rate pause at May FOMC — dovish undertone noted by institutional desks", instruments: ["EUR_USD", "XAU_USD", "USD_JPY"], sentiment: "bearish", urgency: "critical", timestamp: Date.now() - 1800000 },
  { id: "s2", source: "news", content: "China PMI beats expectations at 51.2, risk-on sentiment spreading across Asian markets", instruments: ["AUD_USD", "NAS100", "BTC_USD"], sentiment: "bullish", urgency: "high", timestamp: Date.now() - 3600000 },
  { id: "s3", source: "twitter", content: "Large BTC whale moves 12,000 BTC to exchange — potential sell pressure incoming", instruments: ["BTC_USD", "ETH_USD", "SOL_USD"], sentiment: "bearish", urgency: "high", timestamp: Date.now() - 5400000 },
  { id: "s4", source: "news", content: "ECB Lagarde reaffirms June cut expectations, EUR weakness likely to continue", instruments: ["EUR_USD", "EUR_GBP"], sentiment: "bearish", urgency: "normal", timestamp: Date.now() - 7200000 },
  { id: "s5", source: "telegram", content: "Solana DEX volume hits ATH — Jupiter aggregator processing $2.8B daily", instruments: ["SOL_USD"], sentiment: "bullish", urgency: "normal", timestamp: Date.now() - 10800000 },
  { id: "s6", source: "news", content: "Gold hits new all-time high as geopolitical tensions escalate in Middle East", instruments: ["XAU_USD", "XAG_USD"], sentiment: "bullish", urgency: "critical", timestamp: Date.now() - 14400000 },
];

export const mockMacroSnapshot: MacroSnapshot[] = [
  { label: "DXY", value: "104.32", change: "-0.18%", trend: "down" },
  { label: "US 10Y", value: "4.21%", change: "+2bp", trend: "up" },
  { label: "VIX", value: "18.4", change: "+1.2", trend: "up" },
  { label: "Fed Funds", value: "5.25%", change: "0bp", trend: "flat" },
  { label: "BTC Dom", value: "54.2%", change: "+0.3%", trend: "up" },
  { label: "ETH/BTC", value: "0.0512", change: "-1.1%", trend: "down" },
  { label: "Total3", value: "$842B", change: "+2.4%", trend: "up" },
  { label: "Fear/Greed", value: "62", change: "+4", trend: "up" },
];

// ── Strategies ────────────────────────────────────────────────────────

export const mockStrategies: StrategyInfo[] = [
  { id: "S1", name: "Trend Following", mode: "Spot", description: "EMA crossovers with ADX trending confirmation", status: "active", trades: 42, winRate: 64.3, avgRr: 2.1, pnl: "+$386.40" },
  { id: "S2", name: "Mean Reversion", mode: "Spot", description: "RSI + Bollinger Band extremes", status: "active", trades: 28, winRate: 67.9, avgRr: 1.6, pnl: "+$212.80" },
  { id: "S3", name: "Breakout", mode: "Spot", description: "Volume-confirmed consolidation breakouts", status: "active", trades: 18, winRate: 55.6, avgRr: 2.8, pnl: "+$145.20" },
  { id: "S4", name: "Scalping", mode: "Spot", description: "Micro-momentum on low-fee chains", status: "paused", trades: 65, winRate: 58.5, avgRr: 1.2, pnl: "+$98.60" },
  { id: "S5", name: "Momentum Catch", mode: "Meme", description: "DexScreener boost detection", status: "active", trades: 12, winRate: 41.7, avgRr: 4.2, pnl: "+$67.40" },
  { id: "S6", name: "Grid Trading", mode: "Spot", description: "Multi-level buy/sell grid", status: "disabled", trades: 0, winRate: 0, avgRr: 0, pnl: "$0.00" },
  { id: "S7", name: "Smart DCA", mode: "Spot", description: "AI-timed dollar cost averaging", status: "active", trades: 8, winRate: 75.0, avgRr: 1.8, pnl: "+$124.00" },
  { id: "S8", name: "Cross-Chain Arb", mode: "Arbitrage", description: "Bridge-based price exploitation", status: "active", trades: 6, winRate: 83.3, avgRr: 1.1, pnl: "+$52.80" },
  { id: "S9", name: "London Breakout", mode: "Forex", description: "HP-filtered MA + ICT killzone", status: "active", trades: 34, winRate: 70.6, avgRr: 2.0, pnl: "+$482.30" },
  { id: "S10", name: "NY Momentum", mode: "Forex", description: "ADX trending + HP-filtered MAs", status: "active", trades: 28, winRate: 64.3, avgRr: 2.2, pnl: "+$365.20" },
  { id: "S11", name: "Asian Range", mode: "Forex", description: "Mean-reversion JPY/AUD pairs", status: "active", trades: 15, winRate: 60.0, avgRr: 1.4, pnl: "+$89.40" },
  { id: "S12", name: "Carry Trade", mode: "Forex", description: "UIRP interest rate differentials", status: "paused", trades: 3, winRate: 66.7, avgRr: 3.5, pnl: "+$142.00" },
  { id: "S13", name: "Correlation Divergence", mode: "Forex", description: "DXY divergence reversion", status: "active", trades: 10, winRate: 70.0, avgRr: 1.9, pnl: "+$134.60" },
  { id: "S14", name: "Safe Haven Flow", mode: "Commodities", description: "VIX spike flight-to-safety gold", status: "active", trades: 8, winRate: 75.0, avgRr: 2.4, pnl: "+$286.00" },
  { id: "S15", name: "DXY Inverse", mode: "Commodities", description: "Gold long when DXY trends down", status: "active", trades: 12, winRate: 66.7, avgRr: 2.0, pnl: "+$198.40" },
  { id: "S16", name: "Inflation Hedge", mode: "Commodities", description: "CA formula gold scaling", status: "disabled", trades: 0, winRate: 0, avgRr: 0, pnl: "$0.00" },
  { id: "S17", name: "Opening Range Breakout", mode: "Indices", description: "NY session opening range", status: "active", trades: 14, winRate: 57.1, avgRr: 2.6, pnl: "+$122.80" },
  { id: "S18", name: "Gap Fill", mode: "Indices", description: "Fade overnight index gaps", status: "active", trades: 8, winRate: 62.5, avgRr: 1.3, pnl: "+$45.60" },
  { id: "S19", name: "Event Trading", mode: "News", description: "FOMC/NFP/CPI event windows", status: "active", trades: 6, winRate: 66.7, avgRr: 3.2, pnl: "+$210.40" },
  { id: "S20", name: "Risk Rotation", mode: "Cross-Market", description: "Macro regime allocation", status: "active", trades: 0, winRate: 0, avgRr: 0, pnl: "$0.00" },
  { id: "S21", name: "Crypto-Equity Corr", mode: "Cross-Market", description: "BTC lag-play after NAS100", status: "active", trades: 5, winRate: 80.0, avgRr: 1.6, pnl: "+$88.00" },
  { id: "S22", name: "Sweep + OB", mode: "ICT", description: "Liquidity sweep into order block", status: "active", trades: 22, winRate: 72.7, avgRr: 2.4, pnl: "+$396.80" },
  { id: "S23", name: "FVG Fill", mode: "ICT", description: "Fair Value Gap 50% CE entry", status: "active", trades: 18, winRate: 66.7, avgRr: 2.0, pnl: "+$245.60" },
  { id: "S24", name: "Structure Break", mode: "ICT", description: "BOS/ChoCH reversal pullback", status: "active", trades: 16, winRate: 68.8, avgRr: 2.2, pnl: "+$312.40" },
  { id: "S25", name: "ICT Killzone", mode: "ICT", description: "London/NY killzone entries", status: "active", trades: 20, winRate: 65.0, avgRr: 2.1, pnl: "+$278.00" },
  { id: "S26", name: "OTE Entry", mode: "ICT", description: "Fibonacci 62-79% OTE zone", status: "active", trades: 14, winRate: 71.4, avgRr: 2.6, pnl: "+$342.20" },
  { id: "S27", name: "Inducement", mode: "ICT", description: "Retail trap + mitigation block", status: "active", trades: 10, winRate: 60.0, avgRr: 2.8, pnl: "+$186.00" },
];

// ── Session Performance ───────────────────────────────────────────────

export const mockBreakdownBySession: BreakdownRow[] = [
  { label: "London", trades: 86, wins: 60, losses: 26, winRate: "69.8%", pnl: "+$1,142.30" },
  { label: "New York", trades: 72, wins: 47, losses: 25, winRate: "65.3%", pnl: "+$824.60" },
  { label: "London/NY Overlap", trades: 38, wins: 28, losses: 10, winRate: "73.7%", pnl: "+$562.40" },
  { label: "Asian", trades: 28, wins: 16, losses: 12, winRate: "57.1%", pnl: "+$148.20" },
  { label: "Crypto 24/7", trades: 23, wins: 14, losses: 9, winRate: "60.9%", pnl: "+$163.80" },
];

// ── Agent Activity Log ────────────────────────────────────────────────

export const mockAgentActivity: AgentActivityEntry[] = [
  { id: "a1", type: "trade_close", message: "Closed EUR/USD LONG +$67.20 (2.1R) — TP hit at H4 supply zone", instrument: "EUR_USD", timestamp: Date.now() - 180000 },
  { id: "a2", type: "analysis", message: "H4 bearish OB forming on XAU/USD — monitoring for London killzone entry", instrument: "XAU_USD", timestamp: Date.now() - 420000 },
  { id: "a3", type: "trade_open", message: "Opened GBP/USD SHORT 0.30 lots @ 1.26405 — ICT sweep + OB confluence (A+)", instrument: "GBP_USD", timestamp: Date.now() - 900000 },
  { id: "a4", type: "approval", message: "Trade approval requested: XAU/USD SHORT — waiting for user response", instrument: "XAU_USD", timestamp: Date.now() - 1200000 },
  { id: "a5", type: "alert", message: "SA Sentinel: NFP release in 2 hours — pausing new entries on USD pairs", timestamp: Date.now() - 1800000 },
  { id: "a6", type: "tick", message: "Tick #1542 complete — scanned 15 instruments, 0 setups qualified", timestamp: Date.now() - 2400000 },
  { id: "a7", type: "trade_close", message: "Closed BTC/USD LONG +$33.00 — structure break invalidated, manual BE exit", instrument: "BTC_USD", timestamp: Date.now() - 3600000 },
  { id: "a8", type: "rebalance", message: "Bridge initiated: $500 USDC Base → Sui via CCTP v2", timestamp: Date.now() - 5400000 },
  { id: "a9", type: "analysis", message: "D1 structure shift detected on USD/JPY — switching bias from bearish to bullish", instrument: "USD_JPY", timestamp: Date.now() - 7200000 },
  { id: "a10", type: "error", message: "OANDA API timeout on candle fetch — retrying in 5s", timestamp: Date.now() - 9000000 },
  { id: "a11", type: "trade_open", message: "Opened SOL/USD LONG 20 SOL @ $149.50 — trend following + volume spike on Jupiter", instrument: "SOL_USD", timestamp: Date.now() - 10800000 },
  { id: "a12", type: "alert", message: "Twitter Sentinel: Large BTC whale transfer detected — flagging crypto positions", timestamp: Date.now() - 14400000 },
];

// ── Instrument Profiles (per-pair quant deep dive) ────────────────────

// Helper to generate profiles for instruments without hand-crafted data
function genProfile(inst: string, seed: number): InstrumentProfile {
  const r = (min: number, max: number) => { seed = (seed * 16807) % 2147483647; return min + (seed / 2147483647) * (max - min); };
  const isCrypto = ["BTC","ETH","SOL","SUI","LINK","BNB","XRP","ADA","AVAX","DOGE","DOT"].some((t) => inst.startsWith(t));
  const isPerp = inst.includes("PERP");
  const isMento = inst.includes("MENTO");
  const baseVol = isCrypto ? r(35, 75) : inst.includes("XAU") || inst.includes("XAG") ? r(12, 18) : inst.includes("NAS") || inst.includes("US30") || inst.includes("SPX") ? r(14, 22) : r(6, 12);
  const winRate = r(52, 74);
  const avgRr = r(1.2, 2.8);
  const trades = Math.floor(r(5, 50));
  const sharpe = r(0.6, 2.2);
  const ev = r(-0.1, 0.7);
  const sparkline = Array.from({ length: 10 }, () => { seed = (seed * 16807) % 2147483647; return Math.round((baseVol + (seed / 2147483647 - 0.5) * 4) * 10) / 10; });
  const sessions = isCrypto ? [{ session: "Crypto 24/7", trades, winRate: Math.round(winRate * 10) / 10, pnl: `+$${Math.round(r(40, 400))}` }]
    : [{ session: "London", trades: Math.floor(trades * 0.4), winRate: Math.round(r(58, 76) * 10) / 10, pnl: `+$${Math.round(r(60, 300))}` },
       { session: "New York", trades: Math.floor(trades * 0.3), winRate: Math.round(r(55, 72) * 10) / 10, pnl: `+$${Math.round(r(40, 250))}` },
       { session: "Asian", trades: Math.floor(trades * 0.2), winRate: Math.round(r(45, 65) * 10) / 10, pnl: `+$${Math.round(r(10, 80))}` }];
  const baseKelly = r(1.0, 3.5);
  const volScale = Math.min(1, 12 / baseVol);
  return {
    instrument: inst, sharpe: Math.round(sharpe * 100) / 100, sortino: Math.round(sharpe * 1.25 * 100) / 100,
    maxDrawdown: -Math.round(r(2, 10) * 10) / 10, winRate: Math.round(winRate * 10) / 10, trades, avgRr: Math.round(avgRr * 10) / 10,
    profitFactor: Math.round(r(0.9, 2.2) * 100) / 100,
    baseKelly: Math.round(baseKelly * 10) / 10, volScaled: Math.round(baseKelly * volScale * 10) / 10,
    portfolioScaled: Math.round(baseKelly * volScale * 0.85 * 10) / 10, regimeScaled: Math.round(baseKelly * volScale * 0.85 * r(0.5, 1.0) * 10) / 10,
    finalSize: Math.round(baseKelly * volScale * 0.85 * r(0.5, 1.0) * 10) / 10,
    evPassed: ev > 0.1, ev: Math.round(ev * 100) / 100, pWin: Math.round(winRate) / 100, avgWin: Math.round(avgRr * 10) / 10, avgLoss: 1.0,
    regime: r(0, 1) > 0.6 ? "trending" : r(0, 1) > 0.3 ? "ranging" : "volatile",
    regimeConfidence: Math.round(r(55, 85)), regimeSince: `Mar ${Math.floor(r(15, 31))}`,
    regimeMultiplier: r(0, 1) > 0.5 ? 1.0 : r(0, 1) > 0.3 ? 0.7 : 0.5,
    ewmaVol: Math.round(baseVol * 10) / 10, avg30dVol: Math.round((baseVol - r(0, 2)) * 10) / 10,
    volScaleFactor: Math.round(volScale * 100) / 100, volSparkline: sparkline,
    correlations: [], correlationBreakdown: null,
    confluence: {
      score: Math.round(r(0.35, 0.92) * 100) / 100,
      layers: [
        { name: "Primary Signal (ICT)", weight: 0.20, score: Math.round(r(0.4, 1.0) * 100) / 100 },
        { name: "Secondary Pair", weight: 0.15, score: Math.round(r(0.3, 0.9) * 100) / 100 },
        { name: "Cross Pair", weight: 0.15, score: Math.round(r(0.3, 0.8) * 100) / 100 },
        { name: "DXY / Master Index", weight: 0.15, score: Math.round(r(0.3, 0.9) * 100) / 100 },
        { name: "VIX / Risk Sentiment", weight: 0.15, score: Math.round(r(0.3, 0.8) * 100) / 100 },
        { name: "Macro (Rates)", weight: 0.10, score: 0.5 },
        { name: "Info Theory", weight: 0.10, score: 0.5 },
      ],
      sizeMultiplier: r(0.4, 0.9) > 0.6 ? 1.5 : 1.0,
    },
    portfolioWeight: Math.round(r(2, 12) * 10) / 10,
    sectorWeight: Math.round(r(10, 35) * 10) / 10,
    portfolioVol: Math.round(r(8, 18) * 10) / 10,
    targetVol: 12,
    concentrationWarning: r(0, 1) > 0.8 ? "Position weight approaching 10% cap" : null,
    deflatedSharpe: Math.round(sharpe * r(0.6, 0.9) * 100) / 100,
    currentDrawdown: -Math.round(r(0, 6) * 10) / 10,
    drawdownScaleFactor: Math.round(r(0.6, 1.0) * 100) / 100,
    sessionPerformance: sessions,
    recentTrades: [
      { dir: r(0,1) > 0.5 ? "LONG" : "SHORT", entry: isCrypto ? String(Math.round(r(10, 65000))) : r(0.5, 160).toFixed(isMento || inst.includes("JPY") ? 3 : 5), exit: "—", rr: `${r(0,1)>0.4?"+":"-"}${r(0.3,2.5).toFixed(1)}R`, grade: r(0,1)>0.5 ? "A+" : "A", strategy: isPerp ? "Perps Trend" : isCrypto ? "Trend Following" : "ICT Killzone", time: `${Math.floor(r(1,24))}h ago` },
    ],
  };
}

// All instruments from INSTRUMENT_GROUPS
const allInstruments = [
  "EUR_USD","GBP_USD","USD_JPY","AUD_USD","NZD_USD","USD_CAD","USD_CHF",
  "EUR_GBP","EUR_JPY","GBP_JPY","EUR_AUD","GBP_AUD","EUR_CAD","AUD_JPY","GBP_NZD",
  "XAU_USD","XAG_USD","NAS100","US30","SPX500",
  "BTC_USD","ETH_USD","LINK_USD","SOL_USD","BNB_USD","XRP_USD","ADA_USD","AVAX_USD","DOGE_USD","DOT_USD","SUI_USD",
  "BTC_USD_PERP_HL","ETH_USD_PERP_HL","SOL_USD_PERP_HL","SUI_USD_PERP_HL",
  "BTC_USD_PERP_JUP","SOL_USD_PERP_JUP","ETH_USD_PERP_JUP",
  "EUR_USD_MENTO","GBP_USD_MENTO","BRL_USD_MENTO","KES_USD_MENTO","XAU_USD_MENTO",
];

// Hand-crafted profiles for key instruments, generated for the rest
const handCrafted: InstrumentProfile[] = [
  {
    instrument: "EUR_USD", sharpe: 1.72, sortino: 2.14, maxDrawdown: -3.8, winRate: 67.7, trades: 62, avgRr: 2.1, profitFactor: 1.78,
    baseKelly: 2.8, volScaled: 2.1, portfolioScaled: 1.8, regimeScaled: 1.8, finalSize: 1.8,
    evPassed: true, ev: 0.42, pWin: 0.65, avgWin: 2.3, avgLoss: 1.0,
    regime: "trending", regimeConfidence: 78, regimeSince: "Mar 22", regimeMultiplier: 1.0,
    ewmaVol: 8.2, avg30dVol: 7.8, volScaleFactor: 0.95, volSparkline: [7.5, 7.8, 8.1, 7.9, 8.4, 8.0, 8.2, 8.5, 8.1, 8.2],
    correlations: [{ instrument: "GBP_USD", value: 0.87 }, { instrument: "USD_JPY", value: -0.72 }, { instrument: "XAU_USD", value: 0.42 }, { instrument: "BTC_USD", value: 0.15 }, { instrument: "NAS100", value: 0.22 }, { instrument: "SOL_USD", value: 0.18 }, { instrument: "ETH_USD", value: 0.12 }],
    correlationBreakdown: { instrument: "GBP_USD", recent: 0.72, baseline: 0.87, broken: false },
    confluence: { score: 0.82, layers: [{ name: "Primary Signal (ICT)", weight: 0.20, score: 0.95 }, { name: "Secondary Pair", weight: 0.15, score: 0.78 }, { name: "Cross Pair", weight: 0.15, score: 0.72 }, { name: "DXY / Master Index", weight: 0.15, score: 0.85 }, { name: "VIX / Risk Sentiment", weight: 0.15, score: 0.68 }, { name: "Macro (Rates)", weight: 0.10, score: 0.82 }, { name: "Info Theory", weight: 0.10, score: 0.50 }], sizeMultiplier: 1.5 },
    portfolioWeight: 8.2, sectorWeight: 24.5, portfolioVol: 11.4, targetVol: 12, concentrationWarning: null,
    deflatedSharpe: 1.48, currentDrawdown: -1.2, drawdownScaleFactor: 0.95,
    sessionPerformance: [{ session: "London", trades: 24, winRate: 70.8, pnl: "+$342.30" }, { session: "New York", trades: 18, winRate: 66.7, pnl: "+$248.60" }, { session: "Overlap", trades: 12, winRate: 75.0, pnl: "+$186.40" }, { session: "Asian", trades: 8, winRate: 50.0, pnl: "+$65.00" }],
    recentTrades: [{ dir: "LONG", entry: "1.08542", exit: "1.08942", rr: "2.1R", grade: "A+", strategy: "ICT Sweep+OB", time: "3m ago" }, { dir: "SHORT", entry: "1.08810", exit: "1.08610", rr: "1.1R", grade: "A", strategy: "FVG Fill", time: "5h ago" }, { dir: "LONG", entry: "1.08320", exit: "1.08620", rr: "1.8R", grade: "A", strategy: "OTE Entry", time: "1d ago" }, { dir: "SHORT", entry: "1.09100", exit: "1.08850", rr: "1.4R", grade: "A+", strategy: "Structure Break", time: "1d ago" }, { dir: "LONG", entry: "1.08150", exit: "1.07950", rr: "-0.8R", grade: "A", strategy: "London Breakout", time: "2d ago" }],
  },
  {
    instrument: "GBP_USD", sharpe: 1.45, sortino: 1.82, maxDrawdown: -4.6, winRate: 62.2, trades: 45, avgRr: 1.9, profitFactor: 1.52,
    baseKelly: 2.1, volScaled: 1.6, portfolioScaled: 1.4, regimeScaled: 0.98, finalSize: 0.98,
    evPassed: true, ev: 0.28, pWin: 0.62, avgWin: 1.9, avgLoss: 1.0,
    regime: "ranging", regimeConfidence: 65, regimeSince: "Mar 28", regimeMultiplier: 0.7,
    ewmaVol: 9.4, avg30dVol: 9.1, volScaleFactor: 0.82, volSparkline: [8.8, 9.2, 9.0, 9.5, 9.1, 9.3, 9.6, 9.2, 9.4, 9.4],
    correlations: [{ instrument: "EUR_USD", value: 0.87 }, { instrument: "USD_JPY", value: -0.68 }, { instrument: "XAU_USD", value: 0.38 }, { instrument: "BTC_USD", value: 0.12 }, { instrument: "NAS100", value: 0.19 }, { instrument: "SOL_USD", value: 0.14 }, { instrument: "ETH_USD", value: 0.10 }],
    correlationBreakdown: null,
    confluence: { score: 0.64, layers: [{ name: "Primary Signal (ICT)", weight: 0.20, score: 0.80 }, { name: "Secondary Pair", weight: 0.15, score: 0.65 }, { name: "Cross Pair", weight: 0.15, score: 0.58 }, { name: "DXY / Master Index", weight: 0.15, score: 0.62 }, { name: "VIX / Risk Sentiment", weight: 0.15, score: 0.55 }, { name: "Macro (Rates)", weight: 0.10, score: 0.50 }, { name: "Info Theory", weight: 0.10, score: 0.50 }], sizeMultiplier: 1.0 },
    portfolioWeight: 5.8, sectorWeight: 24.5, portfolioVol: 11.4, targetVol: 12, concentrationWarning: null,
    deflatedSharpe: 1.12, currentDrawdown: -2.4, drawdownScaleFactor: 0.88,
    sessionPerformance: [{ session: "London", trades: 18, winRate: 66.7, pnl: "+$198.40" }, { session: "New York", trades: 14, winRate: 57.1, pnl: "+$112.20" }, { session: "Overlap", trades: 8, winRate: 75.0, pnl: "+$86.40" }, { session: "Asian", trades: 5, winRate: 40.0, pnl: "+$15.80" }],
    recentTrades: [{ dir: "SHORT", entry: "1.26405", exit: "1.26105", rr: "2.0R", grade: "A+", strategy: "ICT Sweep+OB", time: "15m ago" }, { dir: "LONG", entry: "1.26320", exit: "1.26505", rr: "1.5R", grade: "A", strategy: "FVG Fill", time: "2h ago" }, { dir: "LONG", entry: "1.26100", exit: "1.25900", rr: "-0.6R", grade: "A", strategy: "London Breakout", time: "1d ago" }],
  },
  {
    instrument: "XAU_USD", sharpe: 1.92, sortino: 2.58, maxDrawdown: -5.1, winRate: 68.4, trades: 38, avgRr: 2.4, profitFactor: 2.12,
    baseKelly: 3.2, volScaled: 1.8, portfolioScaled: 1.5, regimeScaled: 0.75, finalSize: 0.75,
    evPassed: true, ev: 0.58, pWin: 0.68, avgWin: 2.4, avgLoss: 1.0,
    regime: "volatile", regimeConfidence: 82, regimeSince: "Mar 30", regimeMultiplier: 0.5,
    ewmaVol: 15.8, avg30dVol: 14.2, volScaleFactor: 0.56, volSparkline: [13.5, 14.0, 14.8, 15.2, 14.5, 15.0, 15.5, 16.0, 15.4, 15.8],
    correlations: [{ instrument: "EUR_USD", value: 0.42 }, { instrument: "GBP_USD", value: 0.38 }, { instrument: "USD_JPY", value: -0.45 }, { instrument: "BTC_USD", value: -0.08 }, { instrument: "NAS100", value: 0.05 }, { instrument: "SOL_USD", value: -0.05 }, { instrument: "ETH_USD", value: -0.06 }],
    correlationBreakdown: { instrument: "USD_JPY", recent: -0.58, baseline: -0.45, broken: false },
    confluence: { score: 0.76, layers: [{ name: "Primary Signal (ICT)", weight: 0.20, score: 0.90 }, { name: "Secondary Pair", weight: 0.15, score: 0.50 }, { name: "Cross Pair", weight: 0.15, score: 0.50 }, { name: "DXY / Master Index", weight: 0.15, score: 0.88 }, { name: "VIX / Risk Sentiment", weight: 0.15, score: 0.82 }, { name: "Macro (Rates)", weight: 0.10, score: 0.75 }, { name: "Info Theory", weight: 0.10, score: 0.50 }], sizeMultiplier: 1.5 },
    portfolioWeight: 6.4, sectorWeight: 12.2, portfolioVol: 11.4, targetVol: 12, concentrationWarning: null,
    deflatedSharpe: 1.62, currentDrawdown: -0.8, drawdownScaleFactor: 0.98,
    sessionPerformance: [{ session: "London", trades: 14, winRate: 71.4, pnl: "+$286.00" }, { session: "New York", trades: 12, winRate: 66.7, pnl: "+$198.40" }, { session: "Overlap", trades: 8, winRate: 75.0, pnl: "+$124.60" }, { session: "Asian", trades: 4, winRate: 50.0, pnl: "+$12.50" }],
    recentTrades: [{ dir: "SHORT", entry: "2,341.50", exit: "2,320.00", rr: "3.2R", grade: "A+", strategy: "Safe Haven Flow", time: "2h ago" }, { dir: "LONG", entry: "2,295.00", exit: "2,312.00", rr: "1.8R", grade: "A", strategy: "DXY Inverse", time: "6h ago" }],
  },
  {
    instrument: "BTC_USD", sharpe: 1.38, sortino: 1.65, maxDrawdown: -6.2, winRate: 68.6, trades: 35, avgRr: 2.0, profitFactor: 1.64,
    baseKelly: 2.6, volScaled: 0.9, portfolioScaled: 0.8, regimeScaled: 0.8, finalSize: 0.8,
    evPassed: true, ev: 0.36, pWin: 0.69, avgWin: 2.0, avgLoss: 1.0,
    regime: "trending", regimeConfidence: 71, regimeSince: "Mar 18", regimeMultiplier: 1.0,
    ewmaVol: 52.4, avg30dVol: 48.6, volScaleFactor: 0.34, volSparkline: [45, 47, 50, 48, 52, 49, 51, 54, 50, 52],
    correlations: [{ instrument: "ETH_USD", value: 0.91 }, { instrument: "SOL_USD", value: 0.82 }, { instrument: "NAS100", value: 0.65 }, { instrument: "EUR_USD", value: 0.15 }, { instrument: "GBP_USD", value: 0.12 }, { instrument: "XAU_USD", value: -0.08 }, { instrument: "USD_JPY", value: 0.10 }],
    correlationBreakdown: { instrument: "NAS100", recent: 0.52, baseline: 0.65, broken: false },
    confluence: { score: 0.71, layers: [{ name: "Primary Signal (ICT)", weight: 0.20, score: 0.85 }, { name: "Secondary Pair", weight: 0.15, score: 0.72 }, { name: "Cross Pair", weight: 0.15, score: 0.65 }, { name: "DXY / Master Index", weight: 0.15, score: 0.50 }, { name: "VIX / Risk Sentiment", weight: 0.15, score: 0.62 }, { name: "Macro (Rates)", weight: 0.10, score: 0.50 }, { name: "Info Theory", weight: 0.10, score: 0.50 }], sizeMultiplier: 1.0 },
    portfolioWeight: 4.2, sectorWeight: 18.5, portfolioVol: 11.4, targetVol: 12, concentrationWarning: null,
    deflatedSharpe: 1.05, currentDrawdown: -3.1, drawdownScaleFactor: 0.82,
    sessionPerformance: [{ session: "Crypto 24/7", trades: 35, winRate: 68.6, pnl: "+$388.20" }],
    recentTrades: [{ dir: "LONG", entry: "63,800", exit: "64,020", rr: "1.4R", grade: "A", strategy: "Trend Following", time: "3h ago" }, { dir: "SHORT", entry: "65,100", exit: "64,600", rr: "2.2R", grade: "A+", strategy: "Structure Break", time: "1d ago" }],
  },
  {
    instrument: "SOL_USD", sharpe: 0.92, sortino: 1.18, maxDrawdown: -8.4, winRate: 64.3, trades: 28, avgRr: 1.8, profitFactor: 1.34,
    baseKelly: 1.8, volScaled: 0.5, portfolioScaled: 0.45, regimeScaled: 0.23, finalSize: 0.23,
    evPassed: false, ev: 0.08, pWin: 0.64, avgWin: 1.8, avgLoss: 1.0,
    regime: "volatile", regimeConfidence: 74, regimeSince: "Apr 1", regimeMultiplier: 0.5,
    ewmaVol: 68.2, avg30dVol: 62.5, volScaleFactor: 0.26, volSparkline: [58, 62, 60, 65, 63, 68, 64, 70, 66, 68],
    correlations: [{ instrument: "BTC_USD", value: 0.82 }, { instrument: "ETH_USD", value: 0.78 }, { instrument: "NAS100", value: 0.58 }, { instrument: "EUR_USD", value: 0.18 }, { instrument: "GBP_USD", value: 0.14 }, { instrument: "XAU_USD", value: -0.05 }, { instrument: "USD_JPY", value: 0.12 }],
    correlationBreakdown: { instrument: "BTC_USD", recent: 0.68, baseline: 0.82, broken: true },
    confluence: { score: 0.48, layers: [{ name: "Primary Signal (ICT)", weight: 0.20, score: 0.60 }, { name: "Secondary Pair", weight: 0.15, score: 0.55 }, { name: "Cross Pair", weight: 0.15, score: 0.40 }, { name: "DXY / Master Index", weight: 0.15, score: 0.50 }, { name: "VIX / Risk Sentiment", weight: 0.15, score: 0.35 }, { name: "Macro (Rates)", weight: 0.10, score: 0.50 }, { name: "Info Theory", weight: 0.10, score: 0.50 }], sizeMultiplier: 0.0 },
    portfolioWeight: 2.8, sectorWeight: 18.5, portfolioVol: 11.4, targetVol: 12, concentrationWarning: null,
    deflatedSharpe: 0.58, currentDrawdown: -5.2, drawdownScaleFactor: 0.65,
    sessionPerformance: [{ session: "Crypto 24/7", trades: 28, winRate: 64.3, pnl: "+$198.40" }],
    recentTrades: [{ dir: "LONG", entry: "149.50", exit: "152.40", rr: "2.0R", grade: "A", strategy: "Momentum Catch", time: "4h ago" }, { dir: "LONG", entry: "145.20", exit: "143.80", rr: "-1.0R", grade: "A", strategy: "Trend Following", time: "1d ago" }],
  },
  {
    instrument: "NAS100", sharpe: 1.15, sortino: 1.42, maxDrawdown: -5.8, winRate: 63.6, trades: 22, avgRr: 2.6, profitFactor: 1.48,
    baseKelly: 2.2, volScaled: 1.4, portfolioScaled: 1.2, regimeScaled: 1.2, finalSize: 1.2,
    evPassed: true, ev: 0.32, pWin: 0.64, avgWin: 2.6, avgLoss: 1.0,
    regime: "trending", regimeConfidence: 69, regimeSince: "Mar 25", regimeMultiplier: 1.0,
    ewmaVol: 18.5, avg30dVol: 17.2, volScaleFactor: 0.65, volSparkline: [16, 17, 16.5, 18, 17.5, 18.2, 17.8, 19, 18, 18.5],
    correlations: [{ instrument: "BTC_USD", value: 0.65 }, { instrument: "SOL_USD", value: 0.58 }, { instrument: "ETH_USD", value: 0.60 }, { instrument: "EUR_USD", value: 0.22 }, { instrument: "GBP_USD", value: 0.19 }, { instrument: "XAU_USD", value: 0.05 }, { instrument: "USD_JPY", value: 0.08 }],
    correlationBreakdown: null,
    confluence: { score: 0.68, layers: [{ name: "Primary Signal (ICT)", weight: 0.20, score: 0.75 }, { name: "Secondary Pair", weight: 0.15, score: 0.50 }, { name: "Cross Pair", weight: 0.15, score: 0.50 }, { name: "DXY / Master Index", weight: 0.15, score: 0.72 }, { name: "VIX / Risk Sentiment", weight: 0.15, score: 0.78 }, { name: "Macro (Rates)", weight: 0.10, score: 0.65 }, { name: "Info Theory", weight: 0.10, score: 0.50 }], sizeMultiplier: 1.0 },
    portfolioWeight: 3.5, sectorWeight: 8.2, portfolioVol: 11.4, targetVol: 12, concentrationWarning: null,
    deflatedSharpe: 0.88, currentDrawdown: -2.8, drawdownScaleFactor: 0.85,
    sessionPerformance: [{ session: "New York", trades: 16, winRate: 68.8, pnl: "+$198.40" }, { session: "Overlap", trades: 6, winRate: 50.0, pnl: "+$47.20" }],
    recentTrades: [{ dir: "LONG", entry: "18,245", exit: "18,385", rr: "2.0R", grade: "A", strategy: "Opening Range", time: "6h ago" }, { dir: "SHORT", entry: "18,520", exit: "18,380", rr: "2.6R", grade: "A+", strategy: "Gap Fill", time: "1d ago" }],
  },
  {
    instrument: "USD_JPY", sharpe: 1.85, sortino: 2.32, maxDrawdown: -2.8, winRate: 76.5, trades: 17, avgRr: 1.6, profitFactor: 2.24,
    baseKelly: 3.4, volScaled: 2.8, portfolioScaled: 2.4, regimeScaled: 2.4, finalSize: 2.4,
    evPassed: true, ev: 0.62, pWin: 0.77, avgWin: 1.6, avgLoss: 1.0,
    regime: "trending", regimeConfidence: 72, regimeSince: "Mar 20", regimeMultiplier: 1.0,
    ewmaVol: 10.2, avg30dVol: 9.8, volScaleFactor: 0.82, volSparkline: [9.0, 9.5, 9.8, 10.0, 9.6, 10.2, 9.8, 10.4, 10.0, 10.2],
    correlations: [{ instrument: "EUR_USD", value: -0.72 }, { instrument: "GBP_USD", value: -0.68 }, { instrument: "XAU_USD", value: -0.45 }, { instrument: "BTC_USD", value: 0.10 }, { instrument: "NAS100", value: 0.08 }, { instrument: "SOL_USD", value: 0.12 }, { instrument: "ETH_USD", value: 0.08 }],
    correlationBreakdown: null,
    confluence: { score: 0.78, layers: [{ name: "Primary Signal (ICT)", weight: 0.20, score: 0.88 }, { name: "Secondary Pair", weight: 0.15, score: 0.72 }, { name: "Cross Pair", weight: 0.15, score: 0.68 }, { name: "DXY / Master Index", weight: 0.15, score: 0.82 }, { name: "VIX / Risk Sentiment", weight: 0.15, score: 0.70 }, { name: "Macro (Rates)", weight: 0.10, score: 0.85 }, { name: "Info Theory", weight: 0.10, score: 0.50 }], sizeMultiplier: 1.5 },
    portfolioWeight: 4.8, sectorWeight: 24.5, portfolioVol: 11.4, targetVol: 12, concentrationWarning: null,
    deflatedSharpe: 1.55, currentDrawdown: -0.4, drawdownScaleFactor: 0.99,
    sessionPerformance: [{ session: "Asian", trades: 8, winRate: 87.5, pnl: "+$68.40" }, { session: "London", trades: 5, winRate: 60.0, pnl: "+$32.10" }, { session: "New York", trades: 4, winRate: 75.0, pnl: "+$32.00" }],
    recentTrades: [{ dir: "SHORT", entry: "154.82", exit: "154.10", rr: "2.6R", grade: "A", strategy: "ICT Killzone", time: "8h ago" }, { dir: "LONG", entry: "153.50", exit: "154.20", rr: "1.4R", grade: "A", strategy: "Asian Range", time: "1d ago" }],
  },
  {
    instrument: "ETH_USD", sharpe: 1.08, sortino: 1.34, maxDrawdown: -7.1, winRate: 65.0, trades: 20, avgRr: 1.7, profitFactor: 1.38,
    baseKelly: 2.0, volScaled: 0.7, portfolioScaled: 0.6, regimeScaled: 0.42, finalSize: 0.42,
    evPassed: true, ev: 0.18, pWin: 0.65, avgWin: 1.7, avgLoss: 1.0,
    regime: "ranging", regimeConfidence: 58, regimeSince: "Mar 26", regimeMultiplier: 0.7,
    ewmaVol: 48.6, avg30dVol: 44.2, volScaleFactor: 0.36, volSparkline: [42, 44, 46, 45, 48, 46, 49, 47, 50, 48],
    correlations: [{ instrument: "BTC_USD", value: 0.91 }, { instrument: "SOL_USD", value: 0.78 }, { instrument: "NAS100", value: 0.60 }, { instrument: "EUR_USD", value: 0.12 }, { instrument: "GBP_USD", value: 0.10 }, { instrument: "XAU_USD", value: -0.06 }, { instrument: "USD_JPY", value: 0.08 }],
    correlationBreakdown: null,
    confluence: { score: 0.58, layers: [{ name: "Primary Signal (ICT)", weight: 0.20, score: 0.70 }, { name: "Secondary Pair", weight: 0.15, score: 0.62 }, { name: "Cross Pair", weight: 0.15, score: 0.55 }, { name: "DXY / Master Index", weight: 0.15, score: 0.50 }, { name: "VIX / Risk Sentiment", weight: 0.15, score: 0.48 }, { name: "Macro (Rates)", weight: 0.10, score: 0.50 }, { name: "Info Theory", weight: 0.10, score: 0.50 }], sizeMultiplier: 1.0 },
    portfolioWeight: 3.1, sectorWeight: 18.5, portfolioVol: 11.4, targetVol: 12, concentrationWarning: null,
    deflatedSharpe: 0.78, currentDrawdown: -4.2, drawdownScaleFactor: 0.72,
    sessionPerformance: [{ session: "Crypto 24/7", trades: 20, winRate: 65.0, pnl: "+$142.60" }],
    recentTrades: [{ dir: "LONG", entry: "3,420", exit: "3,480", rr: "1.5R", grade: "A", strategy: "Trend Following", time: "5h ago" }, { dir: "SHORT", entry: "3,520", exit: "3,490", rr: "0.8R", grade: "A", strategy: "Mean Reversion", time: "1d ago" }],
  },
];

const handCraftedInsts = new Set(handCrafted.map((p) => p.instrument));
export const mockInstrumentProfiles: InstrumentProfile[] = [
  ...handCrafted,
  ...allInstruments.filter((inst) => !handCraftedInsts.has(inst)).map((inst, i) => genProfile(inst, (i + 1) * 7919)),
];

// ── Leaderboard ──────────────────────────────────────────────────────

export const mockLeaderboard: LeaderboardEntry[] = [
  { rank: 1, handle: "CryptoKhan", avatarInitials: "CK", avatarColor: "#FFD700", sharpe: 3.42, winRate: 78.2, totalPnl: 142580, monthlyReturn: 14.2, trades: 312, maxDrawdown: -3.1, streak: "12W", isFollowing: false },
  { rank: 2, handle: "ZeroSlippage", avatarInitials: "ZS", avatarColor: "#C0C0C0", sharpe: 3.18, winRate: 75.8, totalPnl: 118420, monthlyReturn: 12.8, trades: 287, maxDrawdown: -3.5, streak: "8W", isFollowing: true },
  { rank: 3, handle: "QuietEdge", avatarInitials: "QE", avatarColor: "#CD7F32", sharpe: 2.95, winRate: 73.4, totalPnl: 98750, monthlyReturn: 11.5, trades: 265, maxDrawdown: -4.1, streak: "6W", isFollowing: false },
  { rank: 4, handle: "NightOwlFX", avatarInitials: "NO", avatarColor: "#6b7080", sharpe: 2.81, winRate: 72.1, totalPnl: 87320, monthlyReturn: 10.8, trades: 248, maxDrawdown: -4.4, streak: "5W", isFollowing: false },
  { rank: 5, handle: "AlphaDecay", avatarInitials: "AD", avatarColor: "#4a4f5e", sharpe: 2.68, winRate: 70.5, totalPnl: 76890, monthlyReturn: 9.6, trades: 231, maxDrawdown: -4.8, streak: "4W", isFollowing: true },
  { rank: 6, handle: "OBHunter", avatarInitials: "OH", avatarColor: "#3e4352", sharpe: 2.52, winRate: 69.2, totalPnl: 65420, monthlyReturn: 8.9, trades: 218, maxDrawdown: -5.2, streak: "7W", isFollowing: false },
  { rank: 7, handle: "SilentPips", avatarInitials: "SP", avatarColor: "#6b7080", sharpe: 2.41, winRate: 68.7, totalPnl: 58900, monthlyReturn: 8.2, trades: 205, maxDrawdown: -5.5, streak: "2L", isFollowing: false },
  { rank: 8, handle: "ICTStudent99", avatarInitials: "IS", avatarColor: "#4a4f5e", sharpe: 2.35, winRate: 67.8, totalPnl: 52140, monthlyReturn: 7.8, trades: 194, maxDrawdown: -5.8, streak: "3W", isFollowing: false },
  { rank: 9, handle: "DeltaNeutral", avatarInitials: "DN", avatarColor: "#3e4352", sharpe: 2.28, winRate: 67.1, totalPnl: 47680, monthlyReturn: 7.4, trades: 186, maxDrawdown: -6.0, streak: "5W", isFollowing: false },
  { rank: 10, handle: "LiquiditySweep", avatarInitials: "LS", avatarColor: "#6b7080", sharpe: 2.19, winRate: 66.5, totalPnl: 42350, monthlyReturn: 6.9, trades: 178, maxDrawdown: -6.2, streak: "4W", isFollowing: false },
  { rank: 11, handle: "MomentumWave", avatarInitials: "MW", avatarColor: "#4a4f5e", sharpe: 2.12, winRate: 65.8, totalPnl: 38920, monthlyReturn: 6.5, trades: 165, maxDrawdown: -6.5, streak: "3W", isFollowing: false },
  { rank: 12, handle: "PatientSniper", avatarInitials: "PS", avatarColor: "#3e4352", sharpe: 2.05, winRate: 65.2, totalPnl: 35480, monthlyReturn: 6.1, trades: 158, maxDrawdown: -6.8, streak: "6W", isFollowing: false },
  { rank: 13, handle: "VoidTrader", avatarInitials: "VT", avatarColor: "#6b7080", sharpe: 1.98, winRate: 64.5, totalPnl: 31250, monthlyReturn: 5.7, trades: 148, maxDrawdown: -7.1, streak: "3L", isFollowing: false },
  { rank: 14, handle: "FVGMaster", avatarInitials: "FM", avatarColor: "#4a4f5e", sharpe: 1.92, winRate: 63.8, totalPnl: 27890, monthlyReturn: 5.4, trades: 142, maxDrawdown: -7.4, streak: "2W", isFollowing: false },
  { rank: 15, handle: "NocturnalAlpha", avatarInitials: "NA", avatarColor: "#3e4352", sharpe: 1.86, winRate: 62.9, totalPnl: 24560, monthlyReturn: 5.0, trades: 135, maxDrawdown: -7.8, streak: "4W", isFollowing: false },
  { rank: 16, handle: "BreakEvenBoss", avatarInitials: "BB", avatarColor: "#6b7080", sharpe: 1.80, winRate: 62.1, totalPnl: 21340, monthlyReturn: 4.7, trades: 128, maxDrawdown: -8.1, streak: "1L", isFollowing: false },
  { rank: 17, handle: "SessionKing", avatarInitials: "SK", avatarColor: "#4a4f5e", sharpe: 1.75, winRate: 61.4, totalPnl: 18720, monthlyReturn: 4.4, trades: 122, maxDrawdown: -8.4, streak: "3W", isFollowing: false },
  { rank: 18, handle: "TickByTick", avatarInitials: "TT", avatarColor: "#3e4352", sharpe: 1.70, winRate: 60.5, totalPnl: 16280, monthlyReturn: 4.1, trades: 115, maxDrawdown: -8.8, streak: "5W", isFollowing: false },
  { rank: 19, handle: "SmartMoney101", avatarInitials: "SM", avatarColor: "#6b7080", sharpe: 1.66, winRate: 59.2, totalPnl: 14150, monthlyReturn: 3.9, trades: 108, maxDrawdown: -9.1, streak: "2L", isFollowing: false },
  { rank: 20, handle: "RiskAverse", avatarInitials: "RA", avatarColor: "#4a4f5e", sharpe: 1.62, winRate: 57.9, totalPnl: 12580, monthlyReturn: 3.8, trades: 102, maxDrawdown: -9.5, streak: "1W", isFollowing: false },
];

// ── User Profile ─────────────────────────────────────────────────────

export const mockUserProfile: UserProfile = {
  username: "JoshuaZ",
  email: "joshuazekeri96@gmail.com",
  avatarInitials: "JZ",
  avatarColor: "#2962ff",
  memberSince: "Jan 2026",
  tier: "basic",
  wallets: [
    { id: "w1", address: "0x7a3b...f4c2", chain: "base", isPrimary: true, connectedAt: Date.now() - 86400000 * 30 },
    { id: "w2", address: "0x9e1d...8b3a", chain: "monad", isPrimary: false, connectedAt: Date.now() - 86400000 * 15 },
    { id: "w3", address: "Hk7x...Qm4n", chain: "solana", isPrimary: false, connectedAt: Date.now() - 86400000 * 7 },
  ],
  brokers: [
    { id: "b1", name: "OANDA", status: "connected", apiKeyMasked: "sk-...7f2a", connectedAt: Date.now() - 86400000 * 45 },
    { id: "b2", name: "Capital.com", status: "disconnected", apiKeyMasked: "", connectedAt: null },
    { id: "b3", name: "Exness", status: "disconnected", apiKeyMasked: "", connectedAt: null },
  ],
  apiKeys: [
    { id: "k1", name: "Production Key", keyMasked: "krait_pk_...a3f2", createdAt: Date.now() - 86400000 * 60, lastUsedAt: Date.now() - 3600000 },
    { id: "k2", name: "Development Key", keyMasked: "krait_dk_...9c1e", createdAt: Date.now() - 86400000 * 14, lastUsedAt: null },
  ],
  notifications: [
    { channel: "telegram", enabled: true, threshold: 50 },
    { channel: "whatsapp", enabled: false, threshold: null },
    { channel: "email", enabled: true, threshold: 100 },
    { channel: "push", enabled: false, threshold: null },
  ],
};

// ── Wallet Tracking ──────────────────────────────────────────────────

export const mockTrackedWallets: TrackedWallet[] = [
  { address: "0x28c6...9f3a", label: "Wintermute", chain: "ethereum", category: "institution", pnl30d: "+$2.4M", winRate: 74.2, lastActive: Date.now() - 180000 },
  { address: "0x7e2f...d41b", label: "Whale #0x7e", chain: "base", category: "whale", pnl30d: "+$890K", winRate: 68.5, lastActive: Date.now() - 420000 },
  { address: "Hk9z...Mn4p", label: "SM Solana #1", chain: "solana", category: "smart_money", pnl30d: "+$340K", winRate: 72.1, lastActive: Date.now() - 900000 },
  { address: "0x5a1c...e82d", label: "Jump Trading", chain: "ethereum", category: "institution", pnl30d: "+$5.1M", winRate: 71.8, lastActive: Date.now() - 60000 },
  { address: "0xf3d8...7c2e", label: "Nansen Smart $", chain: "base", category: "smart_money", pnl30d: "+$156K", winRate: 65.4, lastActive: Date.now() - 1800000 },
  { address: "0x91b4...a6f0", label: "Whale #0x91", chain: "monad", category: "whale", pnl30d: "+$420K", winRate: 62.8, lastActive: Date.now() - 3600000 },
  { address: "0x4ce2...b19d", label: "Paradigm", chain: "ethereum", category: "fund", pnl30d: "+$1.8M", winRate: 69.3, lastActive: Date.now() - 7200000 },
  { address: "8xPq...Rm2s", label: "Sui Whale #1", chain: "sui", category: "whale", pnl30d: "+$210K", winRate: 58.9, lastActive: Date.now() - 2400000 },
];

export const mockWalletActivity: WalletActivity[] = [
  { id: "wa1", walletLabel: "Wintermute", walletAddress: "0x28c6...9f3a", type: "swap", chain: "ethereum", token: "ETH", amount: "2,450 ETH", usdValue: 8575000, dex: "Uniswap V3", significance: "institution", timestamp: Date.now() - 120000 },
  { id: "wa2", walletLabel: "Whale #0x7e", walletAddress: "0x7e2f...d41b", type: "accumulate", chain: "base", token: "USDC", amount: "1.2M USDC", usdValue: 1200000, significance: "whale", timestamp: Date.now() - 300000 },
  { id: "wa3", walletLabel: "Jump Trading", walletAddress: "0x5a1c...e82d", type: "withdraw", chain: "ethereum", token: "ETH", amount: "5,800 ETH", usdValue: 20300000, from: "Binance", significance: "institution", timestamp: Date.now() - 600000 },
  { id: "wa4", walletLabel: "SM Solana #1", walletAddress: "Hk9z...Mn4p", type: "swap", chain: "solana", token: "SOL", amount: "45,000 SOL", usdValue: 6750000, dex: "Jupiter", significance: "smart_money", timestamp: Date.now() - 900000 },
  { id: "wa5", walletLabel: "Nansen Smart $", walletAddress: "0xf3d8...7c2e", type: "deposit", chain: "base", token: "ETH", amount: "320 ETH", usdValue: 1120000, to: "Aave", significance: "smart_money", timestamp: Date.now() - 1500000 },
  { id: "wa6", walletLabel: "Whale #0x91", walletAddress: "0x91b4...a6f0", type: "transfer", chain: "monad", token: "MON", amount: "2.5M MON", usdValue: 875000, significance: "whale", timestamp: Date.now() - 2400000 },
  { id: "wa7", walletLabel: "Paradigm", walletAddress: "0x4ce2...b19d", type: "accumulate", chain: "ethereum", token: "BTC", amount: "142 BTC", usdValue: 9940000, significance: "fund", timestamp: Date.now() - 3600000 },
  { id: "wa8", walletLabel: "Sui Whale #1", walletAddress: "8xPq...Rm2s", type: "swap", chain: "sui", token: "SUI", amount: "1.8M SUI", usdValue: 3420000, dex: "Cetus", significance: "whale", timestamp: Date.now() - 4200000 },
  { id: "wa9", walletLabel: "Wintermute", walletAddress: "0x28c6...9f3a", type: "distribute", chain: "ethereum", token: "USDT", amount: "4.2M USDT", usdValue: 4200000, significance: "institution", timestamp: Date.now() - 5400000 },
  { id: "wa10", walletLabel: "Jump Trading", walletAddress: "0x5a1c...e82d", type: "swap", chain: "ethereum", token: "LINK", amount: "850K LINK", usdValue: 12750000, dex: "1inch", significance: "institution", timestamp: Date.now() - 7200000 },
  { id: "wa11", walletLabel: "Whale #0x7e", walletAddress: "0x7e2f...d41b", type: "withdraw", chain: "base", token: "USDC", amount: "800K USDC", usdValue: 800000, from: "Coinbase", significance: "whale", timestamp: Date.now() - 9000000 },
  { id: "wa12", walletLabel: "SM Solana #1", walletAddress: "Hk9z...Mn4p", type: "accumulate", chain: "solana", token: "JUP", amount: "2.1M JUP", usdValue: 1680000, significance: "smart_money", timestamp: Date.now() - 10800000 },
];
