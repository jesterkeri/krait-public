// ── Shared types for all dashboard pages ──────────────────────────────

// ── Trades ─────────────────────────────────────────────────────────────

export interface BrokerTrade {
  id: string;
  instrument: string;
  direction: "long" | "short";
  lots: string;
  entryPrice: string;
  exitPrice: string | null;
  pips: string | null;
  pnl: string;
  fees: string;
  duration: string;
  broker: string;
  strategy: string;
  grade: string;
  status: "open" | "closed" | "cancelled";
  openedAt: number;
  closedAt: number | null;
  reasoning: string;
  quantBreakdown: QuantBreakdown;
}

export interface CryptoTrade {
  id: string;
  instrument: string;
  direction: "long" | "short";
  size: string;
  entryPrice: string;
  exitPrice: string | null;
  pnl: string;
  gasFees: string;
  chain: string;
  dex: string;
  mode: string;
  strategy: string;
  grade: string;
  status: "open" | "closed" | "cancelled";
  openedAt: number;
  closedAt: number | null;
  reasoning: string;
  quantBreakdown: QuantBreakdown;
}

export interface QuantBreakdown {
  confluenceScore: number;
  mlConfidence: number;
  kellySizing: number;
  ev: number;
  rr: number;
}

// ── Positions ──────────────────────────────────────────────────────────

export interface BrokerPosition {
  id: string;
  instrument: string;
  direction: "long" | "short";
  lots: string;
  entryPrice: string;
  currentPrice: string;
  unrealizedPl: string;
  sl: string;
  tp: string;
  marginPercent: string;
  broker: string;
  openedAt: number;
}

export interface CryptoPosition {
  id: string;
  instrument: string;
  direction: "long" | "short";
  size: string;
  entryPrice: string;
  currentPrice: string;
  unrealizedPl: string;
  chain: string;
  dex: string;
  openedAt: number;
}

export interface FarmingPosition {
  id: string;
  protocol: string;
  pool: string;
  deposited: string;
  currentValue: string;
  apr: string;
  earned: string;
  chain: string;
  startedAt: number;
  status: "active" | "pending_harvest";
}

export interface BridgeTransfer {
  id: string;
  fromChain: string;
  toChain: string;
  amount: string;
  token: string;
  bridge: string;
  status: "pending" | "confirming" | "complete";
  eta: string;
  initiatedAt: number;
}

// ── Performance ────────────────────────────────────────────────────────

export interface PerformanceMetrics {
  sharpe: number;
  sortino: number;
  winRate: number;
  maxDrawdown: number;
  totalPnl: number;
  totalTrades: number;
  totalWins: number;
  totalLosses: number;
}

export interface EquityCurvePoint {
  time: number;
  value: number;
}

export interface MonthlyPnl {
  month: string;
  pnl: number;
}

export interface BreakdownRow {
  label: string;
  trades: number;
  wins: number;
  losses: number;
  winRate: string;
  pnl: string;
}

// ── Approvals ──────────────────────────────────────────────────────────

export interface Approval {
  id: string;
  instrument: string;
  direction: "long" | "short";
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  rr: number;
  confluenceGrade: string;
  mlConfidence: number;
  ev: number;
  positionSize: string;
  strategy: string;
  reasoning: string;
  status: "pending" | "approved" | "rejected" | "expired";
  requestedAt: number;
  expiresAt: number;
  respondedAt?: number;
  respondedVia?: string;
}

// ── Agent ──────────────────────────────────────────────────────────────

export interface AgentStatus {
  running: boolean;
  mode: "autopilot" | "approval" | "hybrid";
  uptime: string;
  ticks: number;
  instruments: number;
  winRate: string;
  streak: string;
  todayPnl: string;
}

export interface AgentHealth {
  tickAvg: string;
  p95: string;
  errorsPerHour: number;
  memory: string;
}

// ── Jobs ───────────────────────────────────────────────────────────────

export interface ScheduledJob {
  name: string;
  schedule: string;
  scheduleHuman: string;
  lastRun: number | null;
  nextRun: number;
  status: "idle" | "running" | "error";
  lastDuration: string | null;
}

export interface TrainingJobSummary {
  id: string;
  instrument: string;
  timeframe: string;
  strategy: string;
  status: "pending" | "collecting" | "training" | "complete" | "error";
  progress: number | null;
  accuracy: number | null;
  createdAt: number;
  completedAt: number | null;
}

// ── Daily Summary ──────────────────────────────────────────────────────

export interface DailySummary {
  date: string;
  totalPnl: number;
  tradeCount: number;
  winCount: number;
  lossCount: number;
  winRate: number;
  avgDuration: string;
  totalFees: number;
  bestTrade: { instrument: string; direction: string; pnl: number; duration: string };
  worstTrade: { instrument: string; direction: string; pnl: number; duration: string };
  intradayEquity: number[];
  byInstrument: BreakdownRow[];
  byMode: BreakdownRow[];
}

// ── Tools / Quant ──────────────────────────────────────────────────────

export interface CorrelationMatrix {
  instruments: string[];
  values: number[][];
}

export interface RegimeState {
  instrument: string;
  regime: "trending" | "ranging" | "volatile";
  confidence: number;
  since: string;
  history: { date: string; regime: string }[];
}

export interface VolatilityData {
  instrument: string;
  ewmaVol: number;
  avg30d: number;
  sparkline: number[];
}

export interface KellyData {
  instrument: string;
  kellyPercent: number;
  optimalFraction: number;
  edge: number;
  recentWinRate: number;
  suggestedSize: number;
}

export interface EvDataPoint {
  ev: number;
  pnl: number;
  taken: boolean;
}

export interface LeadLagPair {
  instrumentA: string;
  instrumentB: string;
  lags: { lag: number; correlation: number }[];
}

// ── Settings ───────────────────────────────────────────────────────────

export interface RiskConfig {
  maxTradePercent: number;
  dailyLossLimit: number;
  drawdownHalt: number;
  maxOpenPositions: number;
}

export interface FeedbackRule {
  rule: string;
  instrument?: string;
  session?: string;
  createdAt: number;
}

// ── Training ───────────────────────────────────────────────────────────

export interface DeployedModel {
  instrument: string;
  timeframe: string;
  version: string;
  trainedAt: string;
  accuracy: number;
  auc: number;
  f1: number;
  features: number;
  samples: number;
  driftStatus: "ok" | "warning" | "retrain";
  rollingAccuracy: number;
}

export interface BacktestResult {
  instrument: string;
  timeframe: string;
  strategy: string;
  trades: number;
  winRate: number;
  sharpe: number;
  maxDrawdown: number;
  totalPnl: number;
  avgRr: number;
  profitFactor: number;
  equityCurve: number[];
  tradeList: BacktestTrade[];
}

export interface BacktestTrade {
  num: number;
  entry: string;
  exit: string;
  direction: "long" | "short";
  pnl: string;
  rMultiple: string;
  duration: string;
}

// ── News & Sentiment ──────────────────────────────────────────────────

export interface EconomicEvent {
  id: string;
  time: string;
  currency: string;
  event: string;
  impact: "high" | "medium" | "low";
  forecast: string;
  previous: string;
  actual: string | null;
}

export interface SentimentAlert {
  id: string;
  source: "twitter" | "news" | "telegram";
  content: string;
  instruments: string[];
  sentiment: "bullish" | "bearish" | "neutral";
  urgency: "critical" | "high" | "normal";
  timestamp: number;
}

export interface MacroSnapshot {
  label: string;
  value: string;
  change: string;
  trend: "up" | "down" | "flat";
}

export interface StrategyInfo {
  id: string;
  name: string;
  mode: string;
  description: string;
  status: "active" | "paused" | "disabled";
  trades: number;
  winRate: number;
  avgRr: number;
  pnl: string;
}

// ── Agent Activity ────────────────────────────────────────────────────

export interface AgentActivityEntry {
  id: string;
  type: "tick" | "analysis" | "trade_open" | "trade_close" | "approval" | "alert" | "error" | "rebalance";
  message: string;
  instrument?: string;
  timestamp: number;
}

// ── Instrument Profile (per-pair quant deep dive) ─────────────────────

export interface InstrumentProfile {
  instrument: string;
  sharpe: number;
  sortino: number;
  maxDrawdown: number;
  winRate: number;
  trades: number;
  avgRr: number;
  profitFactor: number;
  baseKelly: number;
  volScaled: number;
  portfolioScaled: number;
  regimeScaled: number;
  finalSize: number;
  evPassed: boolean;
  ev: number;
  pWin: number;
  avgWin: number;
  avgLoss: number;
  regime: "trending" | "ranging" | "volatile";
  regimeConfidence: number;
  regimeSince: string;
  regimeMultiplier: number;
  ewmaVol: number;
  avg30dVol: number;
  volScaleFactor: number;
  volSparkline: number[];
  correlations: { instrument: string; value: number }[];
  correlationBreakdown: { instrument: string; recent: number; baseline: number; broken: boolean } | null;
  // 7-layer confluence
  confluence: {
    score: number;
    layers: { name: string; weight: number; score: number }[];
    sizeMultiplier: number;
  };
  // Portfolio vol targeting
  portfolioWeight: number;
  sectorWeight: number;
  portfolioVol: number;
  targetVol: number;
  concentrationWarning: string | null;
  // Deflated Sharpe
  deflatedSharpe: number;
  // Drawdown scaling
  currentDrawdown: number;
  drawdownScaleFactor: number;
  sessionPerformance: { session: string; trades: number; winRate: number; pnl: string }[];
  recentTrades: { dir: string; entry: string; exit: string; rr: string; grade: string; strategy: string; time: string }[];
}

// ── Arbitrage ─────────────────────────────────────────────────────────

export interface ArbOpportunity {
  id: string;
  pair: string;
  buyChain: string;
  buyDex: string;
  sellChain: string;
  sellDex: string;
  spreadBps: number;
  netProfit: string;
  gasEstimate: string;
  liquidity: string;
  lastUpdated: number;
  sources?: {
    buy?: { url: string; provider: string };
    sell?: { url: string; provider: string };
  };
}

export interface ArbExecution {
  id: string;
  pair: string;
  buyChain: string;
  buyDex: string;
  sellChain: string;
  sellDex: string;
  amount: string;
  profit: string;
  fees: string;
  bridge: string;
  duration: string;
  status: "completed" | "failed" | "bridging";
  executedAt: number;
  txHash: string;
}

export interface FarmOpportunity {
  id: string;
  protocol: string;
  pool: string;
  chain: string;
  tvl: string;
  apr: string;
  ilRisk: "low" | "medium" | "high";
  minDeposit: string;
  aiScore?: number;
  aiReasoning?: string;
  sourceUrl?: string;
  sourceProvider?: string;
}

export interface FarmHistory {
  id: string;
  protocol: string;
  pool: string;
  action: "deposit" | "withdraw" | "harvest" | "compound";
  amount: string;
  fees: string;
  chain: string;
  executedAt: number;
  txHash: string;
}

// ── Wallet Tracking ──────────────────────────────────────────────────

export interface WalletActivity {
  id: string;
  walletLabel: string;
  walletAddress: string;
  type: "transfer" | "swap" | "deposit" | "withdraw" | "accumulate" | "distribute";
  chain: "base" | "sui" | "solana" | "monad" | "cosmos" | "tron" | "ton" | "xrpl" | "bitcoin" | "filecoin" | "ethereum";
  token: string;
  amount: string;
  usdValue: number;
  from?: string;
  to?: string;
  dex?: string;
  significance: "whale" | "smart_money" | "institution" | "fund" | "notable";
  timestamp: number;
}

export interface TrackedWallet {
  address: string;
  label: string;
  chain: "base" | "sui" | "solana" | "monad" | "cosmos" | "tron" | "ton" | "xrpl" | "bitcoin" | "filecoin" | "ethereum";
  category: "whale" | "smart_money" | "institution" | "fund" | "notable";
  pnl30d: string;
  winRate: number;
  lastActive: number;
}

// ── Leaderboard ──────────────────────────────────────────────────────

export type SubscriptionTier = "basic" | "pro";
export type Chain = "base" | "sui" | "solana" | "monad" | "cosmos" | "tron" | "ton" | "xrpl" | "bitcoin" | "filecoin";

export interface LeaderboardEntry {
  rank: number;
  handle: string;
  avatarInitials: string;
  avatarColor: string;
  sharpe: number;
  winRate: number;
  totalPnl: number;
  monthlyReturn: number;
  trades: number;
  maxDrawdown: number;
  streak: string;
  isFollowing: boolean;
}

// ── User Profile ─────────────────────────────────────────────────────

export interface ConnectedWallet {
  id: string;
  address: string;
  chain: Chain;
  isPrimary: boolean;
  connectedAt: number;
}

export interface ConnectedBroker {
  id: string;
  name: string;
  status: "connected" | "disconnected";
  apiKeyMasked: string;
  connectedAt: number | null;
}

export interface ApiKey {
  id: string;
  name: string;
  keyMasked: string;
  createdAt: number;
  lastUsedAt: number | null;
}

export interface NotificationChannel {
  channel: "telegram" | "whatsapp" | "email" | "push";
  enabled: boolean;
  threshold: number | null;
}

export interface UserProfile {
  username: string;
  email: string;
  avatarInitials: string;
  avatarColor: string;
  memberSince: string;
  tier: SubscriptionTier;
  wallets: ConnectedWallet[];
  brokers: ConnectedBroker[];
  apiKeys: ApiKey[];
  notifications: NotificationChannel[];
}
