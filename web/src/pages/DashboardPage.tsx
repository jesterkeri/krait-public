import { useState, useEffect } from "react";
import { authHeaders } from "@/lib/api";
import { WalletWizard } from "@/components/wallet/WalletWizard";
import { Panel } from "@/components/ui/Panel";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { StatCard } from "@/components/ui/StatCard";
import { MiniChart } from "@/components/ui/MiniChart";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { PillButton } from "@/components/ui/PillButton";
import { B, V, L } from "@/components/ui/typography";

// ── Recent Trades ─────────────────────────────────────────────────────

const recentTradesDefault: { id: string; instrument: string; dir: string; pnl: string; rr: string; strategy: string; grade: string; time: string }[] = [];

const tradeColumns: Column<typeof recentTradesDefault[0]>[] = [
  { key: "instrument", label: "Instrument", render: (r) => <span className={V} style={{ color: "var(--text-primary)" }}>{r.instrument.replace("_", "/")}</span> },
  { key: "dir", label: "Dir", render: (r) => <Badge variant={r.dir === "LONG" ? "green" : "red"}>{r.dir}</Badge> },
  { key: "pnl", label: "P&L", align: "right", render: (r) => <span className={`${V} font-bold`} style={{ color: r.pnl.startsWith("+") ? "var(--accent-green)" : "var(--accent-red)" }}>{r.pnl}</span> },
  { key: "rr", label: "R:R", align: "right", render: (r) => <span className={V} style={{ color: r.rr.startsWith("-") ? "var(--accent-red)" : "var(--text-primary)" }}>{r.rr}</span> },
  { key: "strategy", label: "Strategy", render: (r) => <span className={B} style={{ color: "var(--text-secondary)", fontSize: 11 }}>{r.strategy}</span> },
  { key: "grade", label: "Grade", render: (r) => <Badge variant={r.grade === "A+" ? "green" : "default"}>{r.grade}</Badge> },
  { key: "time", label: "When", align: "right", render: (r) => <span className={B} style={{ color: "var(--text-muted)" }}>{r.time}</span> },
];

// ── Activity icons ────────────────────────────────────────────────────

const typeIcons: Record<string, { icon: string; color: string }> = {
  trade_open: { icon: "O", color: "var(--accent-green)" },
  trade_close: { icon: "C", color: "var(--accent-blue)" },
  analysis: { icon: "A", color: "var(--text-secondary)" },
  approval: { icon: "?", color: "var(--accent-yellow)" },
  alert: { icon: "!", color: "var(--accent-yellow)" },
  tick: { icon: "T", color: "var(--text-muted)" },
  error: { icon: "E", color: "var(--accent-red)" },
  rebalance: { icon: "R", color: "var(--accent-teal)" },
};

// ── Broker instruments ─────────────────────────────────────────────────

const brokerInstruments: { name: string; label: string; category: string; enabled: boolean }[] = [];

// ── Crypto chain data ─────────────────────────────────────────────────

type ChainData = {
  chain: string; balance: string;
  assets: { token: string; amount: string; value: string; status: "idle" | "spot" | "perps" | "farming"; leverage?: string; direction?: "long" | "short" }[];
};
const cryptoChainDataDefault: ChainData[] = [];

// ── Chart config — each stat card maps to a different chart ───────────

type PanelView = "chart" | "broker" | "crypto";
type ChartView = "balance" | "todayPnl" | "totalPnl" | "winRate" | "sharpe" | "drawdown";
type TimePeriod = "1W" | "1M" | "3M" | "1Y";

const PERIOD_DAYS: Record<TimePeriod, number> = { "1W": 7, "1M": 30, "3M": 90, "1Y": 365 };

function datesBack(n: number): string[] {
  const d = new Date();
  return Array.from({ length: n }, (_, i) => {
    const dt = new Date(d);
    dt.setDate(dt.getDate() - (n - 1 - i));
    return dt.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  });
}

function emptyChartData(days: number): number[] {
  return new Array(days).fill(0);
}

interface ChartConfig {
  label: string;
  color: string;
  filled: boolean;
  getData: (period: TimePeriod) => { data: number[]; categories: string[] };
}

const chartConfig: Record<ChartView, ChartConfig> = {
  balance: {
    label: "Total Balance",
    color: "var(--text-primary)",
    filled: true,
    getData: (p) => ({ data: emptyChartData(PERIOD_DAYS[p]), categories: datesBack(PERIOD_DAYS[p]) }),
  },
  todayPnl: {
    label: "Daily P&L",
    color: "var(--accent-green)",
    filled: true,
    getData: (p) => ({ data: emptyChartData(PERIOD_DAYS[p]), categories: datesBack(PERIOD_DAYS[p]) }),
  },
  totalPnl: {
    label: "Portfolio Equity",
    color: "var(--text-primary)",
    filled: true,
    getData: (p) => ({ data: emptyChartData(PERIOD_DAYS[p]), categories: datesBack(PERIOD_DAYS[p]) }),
  },
  winRate: {
    label: "Win Rate Trend",
    color: "var(--text-secondary)",
    filled: false,
    getData: (p) => ({ data: emptyChartData(PERIOD_DAYS[p]), categories: datesBack(PERIOD_DAYS[p]) }),
  },
  sharpe: {
    label: "Sharpe Ratio Trend",
    color: "var(--accent-blue)",
    filled: true,
    getData: (p) => ({ data: emptyChartData(PERIOD_DAYS[p]), categories: datesBack(PERIOD_DAYS[p]) }),
  },
  drawdown: {
    label: "Drawdown History",
    color: "var(--accent-red)",
    filled: true,
    getData: (p) => ({ data: emptyChartData(PERIOD_DAYS[p]), categories: datesBack(PERIOD_DAYS[p]) }),
  },
};

// ── Main ──────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const [activeChart, setActiveChart] = useState<ChartView>("balance");
  const [panelView, setPanelView] = useState<PanelView>("chart");
  const [period, setPeriod] = useState<TimePeriod>("3M");
  const [instruments, setInstruments] = useState(brokerInstruments);
  const [stats, setStats] = useState({ todayPnl: 0, totalPnl: 0, winRate: 0, sharpeRatio: 0, maxDrawdown: 0 });
  const [breakdown, setBreakdown] = useState({ broker: 0, cryptoTrading: 0, farming: 0, idle: 0 });
  const [agent, setAgent] = useState({ running: false, mode: "—", uptime: "—", ticks: 0, instruments: 0, winRate: "—", streak: "—", todayPnl: "—" });
  const [health, setHealth] = useState({ tickAvg: "—", p95: "—", errorsPerHour: 0, memory: "—" });
  const [aiSystems, setAiSystems] = useState<Array<{ name: string; role: string; provider: string; status: string; lastResponse?: string; calls?: number }>>([]);
  const [recentTrades, setRecentTrades] = useState(recentTradesDefault);
  const [cryptoChainData, setCryptoChainData] = useState(cryptoChainDataDefault);
  const [walletAddresses, setWalletAddresses] = useState<Record<string, string>>({});
  const [copiedAddr, setCopiedAddr] = useState<string | null>(null);
  const [showChainManager, setShowChainManager] = useState(false);
  const [expandedChain, setExpandedChain] = useState<string | null>(null);
  const [withdrawAddr, setWithdrawAddr] = useState("");
  const [withdrawAmt, setWithdrawAmt] = useState("");
  const [chainSyncing, setChainSyncing] = useState<string | null>(null);
  const [withdrawing, setWithdrawing] = useState(false);
  const [walletMnemonic, setWalletMnemonic] = useState<string | null>(null);
  const [mnemonicConfirmed, setMnemonicConfirmed] = useState(false);
  const [showWalletWizard, setShowWalletWizard] = useState(false);
  const [enabledChains, setEnabledChains] = useState<Record<string, boolean>>(() => {
    const saved = localStorage.getItem("krait-enabled-chains");
    return saved ? JSON.parse(saved) : {};
  });
  const toggleChainEnabled = (chain: string) => {
    setEnabledChains((prev) => {
      const next = { ...prev, [chain]: !(prev[chain] ?? true) };
      localStorage.setItem("krait-enabled-chains", JSON.stringify(next));
      return next;
    });
  };
  const isChainEnabled = (chain: string) => enabledChains[chain] ?? true;

  // Fetch account summary (+ poll every 15s)
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    const fetchSummary = () => {
      fetch("/api/account/summary", { headers: { ...authHeaders() }, signal: AbortSignal.timeout(5000) })
        .then((r) => r.json())
        .then((data) => {
          setStats({
            todayPnl: data.todayPnl ?? 0,
            totalPnl: data.totalPnl ?? 0,
            winRate: data.winRate ?? 0,
            sharpeRatio: data.sharpeRatio ?? 0,
            maxDrawdown: data.maxDrawdown ?? 0,
          });
          setBreakdown({
            broker: data.broker ?? 0,
            cryptoTrading: data.cryptoTrading ?? 0,
            farming: data.farming ?? 0,
            idle: data.idle ?? 0,
          });
          if (data.agent) setAgent(data.agent);
          if (data.health) setHealth(data.health);
          if (data.aiSystems) setAiSystems(data.aiSystems);
        })
        .catch(() => {});
    };
    fetchSummary();
    timer = setInterval(fetchSummary, 15_000);
    return () => clearInterval(timer);
  }, []);

  // Fetch recent trades
  useEffect(() => {
    fetch("/api/trades/demo?limit=10", { headers: { ...authHeaders() }, signal: AbortSignal.timeout(5000) })
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.trades)) {
          setRecentTrades(
            data.trades.map((t: Record<string, unknown>) => ({
              id: t.id as string,
              instrument: t.instrument as string,
              dir: (t.side as string || t.direction as string || "").toUpperCase(),
              pnl: typeof t.pnl === "number" ? (t.pnl >= 0 ? `+$${t.pnl}` : `-$${Math.abs(t.pnl as number)}`) : String(t.pnl ?? "$0"),
              rr: String(t.rr ?? "—"),
              strategy: String(t.strategy ?? "—"),
              grade: String(t.grade ?? "—"),
              time: t.timestamp ? new Date(t.timestamp as number).toLocaleString() : "—",
            }))
          );
        }
      })
      .catch(() => {});
  }, []);

  // Fetch wallet balances for chain breakdown
  useEffect(() => {
    fetch("/api/wallet/balances", { headers: { ...authHeaders() }, signal: AbortSignal.timeout(5000) })
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.chains)) {
          const mapped: ChainData[] = data.chains.map((c: any) => ({
            chain: c.label ?? c.id ?? "Unknown",
            balance: `$${(c.totalUsd ?? 0).toLocaleString()}`,
            assets: [
              ...(c.native > 0 ? [{ token: c.nativeSymbol ?? c.id, amount: String(c.native), value: `$${(c.totalUsd - (c.usdc ?? 0)).toFixed(0)}`, status: "idle" as const }] : []),
              ...(c.usdc > 0 ? [{ token: "USDC", amount: String(c.usdc), value: `$${c.usdc.toLocaleString()}`, status: "idle" as const }] : []),
            ],
          }));
          setCryptoChainData(mapped);
          // Capture addresses for deposit display
          const addrs: Record<string, string> = {};
          data.chains.forEach((c: any) => { if (c.address) addrs[c.label ?? c.id] = c.address; });
          setWalletAddresses(addrs);
        }
      })
      .catch(() => {});
  }, []);
  const cfg = chartConfig[activeChart];
  const chartData = cfg.getData(period);

  function handleStatClick(view: ChartView) {
    setActiveChart(view);
    setPanelView("chart");
  }

  function toggleInstrument(name: string) {
    setInstruments((prev) => prev.map((i) => i.name === name ? { ...i, enabled: !i.enabled } : i));
  }

  return (
    <div className="flex flex-col h-full gap-2.5">
      {/* ── Row 1: Clickable Stats — each switches the chart ── */}
      <div className="grid grid-cols-6 gap-2.5 shrink-0">
        <StatCard label="Total Balance" value={`$${(breakdown.broker + breakdown.cryptoTrading + breakdown.farming + breakdown.idle).toLocaleString()}`} active={panelView === "chart" && activeChart === "balance"} onClick={() => handleStatClick("balance")} />
        <StatCard label="Today P&L" value={stats.todayPnl ? `+$${stats.todayPnl.toFixed(2)}` : "$0"} trend={stats.todayPnl > 0 ? "up" : undefined} active={panelView === "chart" && activeChart === "todayPnl"} onClick={() => handleStatClick("todayPnl")} />
        <StatCard label="Total P&L" value={stats.totalPnl ? `+$${stats.totalPnl.toFixed(2)}` : "$0"} trend={stats.totalPnl > 0 ? "up" : undefined} active={panelView === "chart" && activeChart === "totalPnl"} onClick={() => handleStatClick("totalPnl")} />
        <StatCard label="Win Rate" value={stats.winRate ? `${stats.winRate}%` : "—"} trend={stats.winRate > 60 ? "up" : undefined} active={panelView === "chart" && activeChart === "winRate"} onClick={() => handleStatClick("winRate")} />
        <StatCard label="Sharpe Ratio" value={stats.sharpeRatio ? `${stats.sharpeRatio}` : "—"} trend={stats.sharpeRatio > 1.5 ? "up" : undefined} active={panelView === "chart" && activeChart === "sharpe"} onClick={() => handleStatClick("sharpe")} />
        <StatCard label="Max Drawdown" value={stats.maxDrawdown ? `${stats.maxDrawdown}%` : "—"} trend={stats.maxDrawdown ? "down" : undefined} active={panelView === "chart" && activeChart === "drawdown"} onClick={() => handleStatClick("drawdown")} />
      </div>

      {/* ── Row 2: Portfolio strip — Broker/Crypto clickable ── */}
      <Panel className="flex items-center h-9 px-4 gap-1 shrink-0" style={{ borderRadius: "var(--radius-sm)" }}>
        {([
          { key: "broker" as PanelView, label: "Broker", value: breakdown.broker, connected: false, connectLabel: "Connect Broker" },
          { key: "crypto" as PanelView, label: "Crypto", value: breakdown.cryptoTrading + breakdown.farming + breakdown.idle, connected: cryptoChainData.length > 0, connectLabel: "Connect OWS Wallet" },
        ]).map((item) => (
          <button
            key={item.key}
            onClick={() => setPanelView(panelView === item.key ? "chart" : item.key)}
            className="flex items-center gap-1.5 px-3 py-1 cursor-pointer transition-all"
            style={{
              background: panelView === item.key ? "var(--bg-elevated)" : "transparent",
              border: !item.connected ? "1px dashed rgba(200,202,208,0.2)" : "none",
              borderRadius: "var(--radius-xs)",
            }}
          >
            {!item.connected ? (
              <>
                <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#ef4444" }} />
                <span className={L} style={{ color: "var(--text-muted)" }}>{item.connectLabel}</span>
              </>
            ) : (
              <>
                <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#22c55e" }} />
                <span className={L} style={{ color: panelView === item.key ? "var(--text-primary)" : "var(--text-muted)" }}>{item.label}</span>
                <span className={V} style={{ color: panelView === item.key ? "var(--text-primary)" : "var(--text-secondary)" }}>${item.value.toLocaleString()}</span>
              </>
            )}
          </button>
        ))}
        <div className="flex items-center gap-1.5 px-3">
          <span className={L} style={{ color: "var(--text-muted)" }}>Farming</span>
          <span className={V} style={{ color: "var(--text-secondary)" }}>${breakdown.farming.toLocaleString()}</span>
        </div>
        <div className="flex items-center gap-1.5 px-3">
          <span className={L} style={{ color: "var(--text-muted)" }}>Idle</span>
          <span className={V} style={{ color: "var(--text-secondary)" }}>${breakdown.idle.toLocaleString()}</span>
        </div>
      </Panel>

      {/* ── Row 3: Chart (switches on stat click) + Agent Status ── */}
      <div className="flex flex-1 min-h-0 gap-2.5">
        <Panel className="flex-1 flex flex-col overflow-hidden">
          {panelView === "broker" ? (
            breakdown.broker === 0 ? (
              <div className="flex-1 flex flex-col" style={{ padding: "20px 24px" }}>
                <div className="flex items-center gap-3" style={{ marginBottom: 20 }}>
                  <span className={L} style={{ color: "var(--text-muted)", letterSpacing: "0.1em" }}>FX BROKER</span>
                  <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
                  <span style={{ fontSize: 9, color: "#ef4444", padding: "2px 8px", background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.1)", borderRadius: 4 }}>NOT CONNECTED</span>
                </div>
                <div className="grid gap-2.5" style={{ gridTemplateColumns: "repeat(2, 1fr)" }}>
                  {[
                    { name: "OANDA", desc: "REST API", markets: "70+ forex, commodities, indices", region: "Global" },
                    { name: "Capital.com", desc: "REST API", markets: "3,700+ instruments", region: "Global (incl. Nigeria)" },
                    { name: "Exness", desc: "MT5 / MetaApi", markets: "Zero spreads, 100+ pairs", region: "Global" },
                    { name: "FXCM", desc: "REST API", markets: "Forex, CFDs", region: "US, EU, AU" },
                    { name: "Pepperstone", desc: "cTrader API", markets: "1,200+ instruments", region: "Global" },
                    { name: "IG Markets", desc: "REST API", markets: "17,000+ markets", region: "UK, EU, AU" },
                  ].map((b) => (
                    <div key={b.name} className="flex items-center gap-3 cursor-pointer" style={{
                      padding: "12px 14px", borderRadius: 8,
                      background: "rgba(255,255,255,0.015)", border: "1px solid rgba(255,255,255,0.05)",
                      transition: "all 0.15s",
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = "rgba(200,202,208,0.2)"; e.currentTarget.style.background = "rgba(255,255,255,0.03)"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.05)"; e.currentTarget.style.background = "rgba(255,255,255,0.015)"; }}
                    >
                      <div style={{ width: 36, height: 36, borderRadius: 8, background: "rgba(200,202,208,0.04)", border: "1px solid rgba(200,202,208,0.08)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 700, color: "#c8cad0", flexShrink: 0 }}>
                        {b.name[0]}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="flex items-center gap-2">
                          <span style={{ fontSize: 12, fontWeight: 600, color: "#c8cad0" }}>{b.name}</span>
                          <span style={{ fontSize: 8, color: "#3e4352" }}>{b.desc}</span>
                        </div>
                        <div style={{ fontSize: 10, color: "#3e4352", marginTop: 1 }}>{b.markets}</div>
                      </div>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#3e4352" strokeWidth="2" strokeLinecap="round"><path d="M9 18l6-6-6-6" /></svg>
                    </div>
                  ))}
                </div>
                <div style={{ marginTop: 16, padding: "8px 12px", background: "rgba(255,255,255,0.015)", borderRadius: 6, border: "1px solid rgba(255,255,255,0.04)" }}>
                  <span style={{ fontSize: 10, color: "#3e4352", lineHeight: 1.5 }}>
                    Enter your broker API key and account ID. Krait connects via official APIs — your credentials are encrypted with AES-256-GCM and never leave your device.
                  </span>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between px-3.5 pt-3">
                  <SectionLabel className="mb-0">Broker — OANDA</SectionLabel>
                  <span className={B} style={{ color: "var(--text-muted)" }}>{instruments.filter((i) => i.enabled).length} of {instruments.length} active</span>
                </div>
                <div className="flex-1 overflow-y-auto px-3.5 py-3">
                  {["Forex", "Commodities", "Indices"].map((cat) => {
                    const items = instruments.filter((i) => i.category === cat);
                    if (!items.length) return null;
                    return (
                      <div key={cat} className="mb-4">
                        <div className={`${L} mb-2`} style={{ color: "var(--text-muted)" }}>{cat}</div>
                        {items.map((inst) => (
                          <div
                            key={inst.name}
                            className="flex items-center justify-between py-1.5 px-2 cursor-pointer transition-all"
                            style={{ background: inst.enabled ? "rgba(255,255,255,0.02)" : "transparent", borderRadius: "var(--radius-xs)" }}
                            onClick={() => toggleInstrument(inst.name)}
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-2 h-2 rounded-full" style={{ background: inst.enabled ? "var(--accent-green)" : "var(--bg-elevated)" }} />
                              <span className={V} style={{ color: inst.enabled ? "var(--text-primary)" : "var(--text-muted)" }}>{inst.label}</span>
                              <span className={B} style={{ color: "var(--text-muted)" }}>{inst.name}</span>
                            </div>
                            <span className={`${L} px-2 py-0.5`} style={{ background: inst.enabled ? "rgba(46,204,142,0.1)" : "var(--bg-elevated)", color: inst.enabled ? "var(--accent-green)" : "var(--text-muted)", borderRadius: "var(--radius-xs)" }}>
                              {inst.enabled ? "Active" : "Disabled"}
                            </span>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              </>
            )
          ) : panelView === "crypto" ? (
            cryptoChainData.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-4">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#3e4352" strokeWidth="1.2"><rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="12" cy="12" r="2" /><path d="M6 6V4a2 2 0 012-2h8a2 2 0 012 2v2" /></svg>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: "#c8cad0", marginBottom: 4 }}>No Crypto Wallet Connected</div>
                  <div style={{ fontSize: 11, color: "#3e4352", maxWidth: 280 }}>Create a new OWS wallet or import an existing one to start trading across 13 chains.</div>
                </div>
                <button
                  onClick={() => setShowWalletWizard(true)}
                  style={{ padding: "9px 28px", borderRadius: 6, background: "#c8cad0", color: "#0a0a0a", border: "none", fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                >
                  Connect Wallet
                </button>
              </div>
            ) : (
              <div className="flex-1 flex flex-col" style={{ padding: "12px 16px" }}>
                {/* Header — clean, just total + 2 actions */}
                <div className="flex items-center gap-2.5" style={{ marginBottom: 10 }}>
                  <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#22c55e", boxShadow: "0 0 4px #22c55e" }} />
                  <span style={{ fontSize: 10, color: "#6b7080", letterSpacing: "0.08em", fontWeight: 500 }}>OWS WALLET</span>
                  <div style={{ flex: 1 }} />
                  <span style={{ fontSize: 14, fontWeight: 600, color: "#c8cad0" }}>
                    ${cryptoChainData.filter((c) => isChainEnabled(c.chain)).reduce((s, c) => s + (parseFloat(String(c.balance).replace(/[$,]/g, "")) || 0), 0).toLocaleString()}
                  </span>
                </div>

                {/* Compact action bar */}
                <div className="flex gap-1.5" style={{ marginBottom: 10 }}>
                  <button
                    onClick={async () => {
                      setChainSyncing("all");
                      try {
                        const res = await fetch("/api/wallet/sync", { method: "POST", headers: { ...authHeaders() }, signal: AbortSignal.timeout(15000) });
                        const data = await res.json();
                        if (data.ok && data.chains) {
                          setCryptoChainData(data.chains.map((ch: any) => ({ chain: ch.label || ch.id, balance: `$${(ch.totalUsd ?? 0).toFixed(2)}` })));
                        }
                      } catch { /* silent */ }
                      setChainSyncing(null);
                    }}
                    style={{ flex: 1, fontSize: 10, padding: "5px 0", color: "#c8cad0", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 4, cursor: "pointer" }}
                  >
                    {chainSyncing === "all" ? "Syncing..." : "Sync All Balances"}
                  </button>
                  <button
                    onClick={() => setShowChainManager((v) => !v)}
                    style={{ fontSize: 10, padding: "5px 10px", color: showChainManager ? "#c8cad0" : "#6b7080", background: showChainManager ? "rgba(200,202,208,0.08)" : "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 4, cursor: "pointer" }}
                  >
                    {showChainManager ? "Done" : "Manage"}
                  </button>
                  <button
                    onClick={() => { if (window.confirm("Disconnect OWS wallet? Your recovery phrase is the only way to reconnect.")) { setCryptoChainData([]); setWalletAddresses({}); } }}
                    style={{ fontSize: 10, padding: "5px 10px", color: "#ef4444", background: "rgba(239,68,68,0.03)", border: "1px solid rgba(239,68,68,0.08)", borderRadius: 4, cursor: "pointer" }}
                  >
                    Disconnect
                  </button>
                </div>

                {/* Chain grid — compact cards, click to expand */}
                <div className="flex-1 overflow-y-auto">
                  {(() => {
                    const colors: Record<string, string> = {
                      Base: "#2962ff", Monad: "#c8cad0", Ethereum: "#627eea", Arbitrum: "#28a0f0", Polygon: "#8247e5",
                      Solana: "#9945FF", Sui: "#06b6d4", Cosmos: "#6f7390", Tron: "#ef0027", TON: "#0098ea",
                      XRPL: "#c8cad0", Bitcoin: "#f7931a", Filecoin: "#0090ff",
                    };
                    const visibleChains = showChainManager ? cryptoChainData : cryptoChainData.filter((c) => isChainEnabled(c.chain));

                    // If a chain is expanded, show it full-width below the grid
                    const expandedData = expandedChain && !showChainManager ? visibleChains.find((c) => c.chain === expandedChain) : null;
                    const expandedAddr = expandedData ? (walletAddresses[expandedData.chain] ?? "") : "";

                    return (
                      <>
                        {/* Grid of chain cards */}
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(165px, 1fr))", gap: 5 }}>
                          {visibleChains.map((chain, ci) => {
                            const addr = walletAddresses[chain.chain] ?? "";
                            const truncAddr = addr ? `${addr.slice(0, 6)}…${addr.slice(-4)}` : "";
                            const enabled = isChainEnabled(chain.chain);
                            const chainColor = colors[chain.chain] ?? "#6b7080";
                            const isSelected = expandedChain === chain.chain;
                            const bal = String(chain.balance).replace("$", "");
                            const hasFunds = parseFloat(bal) > 0;

                            return (
                              <div
                                key={chain.chain ?? ci}
                                onClick={() => !showChainManager && setExpandedChain(isSelected ? null : chain.chain)}
                                style={{
                                  padding: "10px 12px", borderRadius: 6, cursor: showChainManager ? "default" : "pointer",
                                  background: isSelected ? `${chainColor}10` : "rgba(255,255,255,0.01)",
                                  border: isSelected ? `1px solid ${chainColor}40` : "1px solid rgba(255,255,255,0.04)",
                                  opacity: showChainManager && !enabled ? 0.35 : 1,
                                  transition: "all 0.12s",
                                }}
                                onMouseEnter={(e) => { if (!isSelected) { e.currentTarget.style.background = "rgba(255,255,255,0.025)"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"; } }}
                                onMouseLeave={(e) => { if (!isSelected) { e.currentTarget.style.background = "rgba(255,255,255,0.01)"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.04)"; } }}
                              >
                                <div className="flex items-center justify-between" style={{ marginBottom: 3 }}>
                                  <div className="flex items-center gap-1.5">
                                    {showChainManager ? (
                                      <button
                                        onClick={(e) => { e.stopPropagation(); toggleChainEnabled(chain.chain); }}
                                        style={{ width: 24, height: 13, borderRadius: 7, border: "none", cursor: "pointer", padding: 0, position: "relative", background: enabled ? "rgba(34,197,94,0.3)" : "rgba(255,255,255,0.06)" }}
                                      >
                                        <div style={{ width: 9, height: 9, borderRadius: "50%", position: "absolute", top: 2, left: enabled ? 13 : 2, background: enabled ? "#22c55e" : "#3e4352", transition: "left 0.15s" }} />
                                      </button>
                                    ) : (
                                      <div style={{ width: 6, height: 6, borderRadius: "50%", background: chainColor, flexShrink: 0 }} />
                                    )}
                                    <span style={{ fontSize: 12, fontWeight: 500, color: enabled ? "#c8cad0" : "#3e4352" }}>{chain.chain}</span>
                                  </div>
                                  <span style={{ fontSize: 13, fontWeight: 600, color: hasFunds ? "#c8cad0" : "#3e4352" }}>${bal}</span>
                                </div>
                                {!showChainManager && addr && (
                                  <div style={{ fontSize: 9, fontFamily: "monospace", color: "#3e4352", marginLeft: 14 }}>{truncAddr}</div>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {/* Expanded detail panel */}
                        {expandedData && expandedAddr && (() => {
                          const cc = colors[expandedData.chain] ?? "#6b7080";
                          return (
                            <div style={{ marginTop: 8, borderRadius: 8, overflow: "hidden", border: `1px solid ${cc}20` }}>
                              {/* Header */}
                              <div className="flex items-center" style={{ padding: "10px 16px", background: "rgba(255,255,255,0.015)" }}>
                                <div style={{ width: 8, height: 8, borderRadius: "50%", background: cc, marginRight: 10, boxShadow: `0 0 6px ${cc}40` }} />
                                <div style={{ flex: 1 }}>
                                  <div style={{ fontSize: 13, fontWeight: 600, color: "#c8cad0" }}>{expandedData.chain}</div>
                                  <div style={{ fontSize: 10, color: "#3e4352", fontFamily: "monospace", marginTop: 1 }}>{expandedAddr.slice(0, 10)}…{expandedAddr.slice(-8)}</div>
                                </div>
                                <div style={{ textAlign: "right", marginRight: 12 }}>
                                  <div style={{ fontSize: 18, fontWeight: 600, color: "#c8cad0", letterSpacing: "-0.02em" }}>{expandedData.balance}</div>
                                  <div style={{ fontSize: 9, color: "#3e4352" }}>USDC</div>
                                </div>
                                <button onClick={() => setExpandedChain(null)} style={{ color: "#3e4352", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: 4, padding: "4px 8px", cursor: "pointer", fontSize: 10 }}>Close</button>
                              </div>

                              {/* Action tabs layout */}
                              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr" }}>
                                {/* Receive */}
                                <div style={{ padding: "14px 16px", borderRight: "1px solid rgba(255,255,255,0.03)", background: "rgba(255,255,255,0.008)" }}>
                                  <div className="flex items-center gap-1.5" style={{ marginBottom: 10 }}>
                                    <span style={{ fontSize: 14, opacity: 0.6 }}>↓</span>
                                    <span style={{ fontSize: 11, fontWeight: 600, color: "#c8cad0", letterSpacing: "0.03em" }}>Receive</span>
                                  </div>

                                  <div style={{ padding: "10px", background: "rgba(0,0,0,0.3)", borderRadius: 6, border: "1px solid rgba(255,255,255,0.04)", marginBottom: 10 }}>
                                    <div style={{ fontSize: 10, fontFamily: "monospace", color: "#8a8d96", wordBreak: "break-all", lineHeight: 1.6, textAlign: "center" }}>
                                      {expandedAddr}
                                    </div>
                                  </div>

                                  <div className="flex gap-2">
                                    <button
                                      onClick={() => { navigator.clipboard.writeText(expandedAddr); setCopiedAddr(expandedData.chain); setTimeout(() => setCopiedAddr(null), 1500); }}
                                      style={{
                                        flex: 1, fontSize: 11, padding: "8px 0", fontWeight: 500, borderRadius: 6, cursor: "pointer",
                                        color: copiedAddr === expandedData.chain ? "#22c55e" : "#c8cad0",
                                        background: copiedAddr === expandedData.chain ? "rgba(34,197,94,0.08)" : "rgba(255,255,255,0.05)",
                                        border: copiedAddr === expandedData.chain ? "1px solid rgba(34,197,94,0.2)" : "1px solid rgba(255,255,255,0.08)",
                                        transition: "all 0.15s",
                                      }}
                                    >
                                      {copiedAddr === expandedData.chain ? "Copied!" : "Copy Address"}
                                    </button>
                                    <button
                                      onClick={async () => {
                                        setChainSyncing(expandedData.chain);
                                        try {
                                          const res = await fetch("/api/wallet/sync", { method: "POST", headers: { ...authHeaders() }, signal: AbortSignal.timeout(15000) });
                                          const data = await res.json();
                                          if (data.ok && data.chains) {
                                            setCryptoChainData(data.chains.map((ch: any) => ({ chain: ch.label || ch.id, balance: `$${(ch.totalUsd ?? 0).toFixed(2)}` })));
                                          }
                                        } catch { /* */ }
                                        setChainSyncing(null);
                                      }}
                                      style={{ fontSize: 11, padding: "8px 16px", fontWeight: 500, color: "#6b7080", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 6, cursor: "pointer" }}
                                    >
                                      {chainSyncing === expandedData.chain ? "..." : "Sync"}
                                    </button>
                                  </div>

                                  <div style={{ fontSize: 9, color: "#3e4352", marginTop: 8, lineHeight: 1.5 }}>
                                    Send tokens to this address from a faucet or external wallet, then tap Sync to update your balance.
                                  </div>
                                </div>

                                {/* Send */}
                                <div style={{ padding: "14px 16px", background: "rgba(255,255,255,0.008)" }}>
                                  <div className="flex items-center gap-1.5" style={{ marginBottom: 10 }}>
                                    <span style={{ fontSize: 14, opacity: 0.6 }}>↑</span>
                                    <span style={{ fontSize: 11, fontWeight: 600, color: "#c8cad0", letterSpacing: "0.03em" }}>Send</span>
                                  </div>

                                  <div className="flex flex-col gap-2.5">
                                    <div>
                                      <div style={{ fontSize: 9, color: "#3e4352", marginBottom: 3 }}>To</div>
                                      <input
                                        type="text" placeholder="0x... or wallet address"
                                        value={withdrawAddr} onChange={(e) => setWithdrawAddr(e.target.value)}
                                        style={{ width: "100%", fontSize: 11, padding: "8px 10px", background: "rgba(0,0,0,0.3)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: 6, color: "#c8cad0", outline: "none", fontFamily: "monospace" }}
                                      />
                                    </div>
                                    <div>
                                      <div style={{ fontSize: 9, color: "#3e4352", marginBottom: 3 }}>Amount</div>
                                      <div className="flex items-center" style={{ background: "rgba(0,0,0,0.3)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: 6, overflow: "hidden" }}>
                                        <input
                                          type="number" placeholder="0.00"
                                          value={withdrawAmt} onChange={(e) => setWithdrawAmt(e.target.value)}
                                          style={{ flex: 1, fontSize: 11, padding: "8px 10px", background: "transparent", border: "none", color: "#c8cad0", outline: "none" }}
                                        />
                                        <span style={{ fontSize: 10, color: "#6b7080", padding: "0 10px", borderLeft: "1px solid rgba(255,255,255,0.04)", background: "rgba(255,255,255,0.02)", alignSelf: "stretch", display: "flex", alignItems: "center" }}>USDC</span>
                                      </div>
                                    </div>
                                    <button
                                      disabled={withdrawing || !withdrawAddr || !withdrawAmt}
                                      onClick={async () => {
                                        if (!confirm(`Send ${withdrawAmt} USDC on ${expandedData.chain} to ${withdrawAddr.slice(0, 12)}...?`)) return;
                                        setWithdrawing(true);
                                        try {
                                          const res = await fetch("/api/wallet/withdraw", {
                                            method: "POST",
                                            headers: { "Content-Type": "application/json", ...authHeaders() },
                                            body: JSON.stringify({ chain: expandedData.chain.toLowerCase(), toAddress: withdrawAddr, amount: Number(withdrawAmt), token: "USDC" }),
                                          });
                                          const d = await res.json();
                                          if (d.ok) { alert(`Sent! Tx: ${d.txHash}`); setWithdrawAddr(""); setWithdrawAmt(""); }
                                          else alert(d.error || "Failed");
                                        } catch { alert("Network error"); }
                                        setWithdrawing(false);
                                      }}
                                      style={{
                                        width: "100%", fontSize: 11, padding: "9px 0", fontWeight: 500, borderRadius: 6, cursor: "pointer", border: "none", marginTop: 2,
                                        color: (!withdrawAddr || !withdrawAmt) ? "#3e4352" : "#c8cad0",
                                        background: (!withdrawAddr || !withdrawAmt) ? "rgba(255,255,255,0.02)" : "rgba(255,255,255,0.07)",
                                        transition: "all 0.15s",
                                      }}
                                    >
                                      {withdrawing ? "Sending..." : "Send USDC"}
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })()}
                      </>
                    );
                  })()}
                </div>

                {cryptoChainData.every((c) => c.balance === "$0") && !expandedChain && (
                  <div style={{ padding: "6px 10px", marginTop: 4, background: "rgba(245,158,11,0.03)", border: "1px solid rgba(245,158,11,0.06)", borderRadius: 4 }}>
                    <span style={{ fontSize: 9, color: "rgba(245,158,11,0.5)", lineHeight: 1.3 }}>
                      Click any chain to deposit or withdraw.
                    </span>
                  </div>
                )}
              </div>
            )
          ) : (
            <>
              <div className="flex items-center justify-between px-3.5 pt-3">
                <SectionLabel className="mb-0">{cfg.label}</SectionLabel>
                <div className="flex gap-1" style={{ background: "var(--bg-elevated)", borderRadius: "var(--radius-xs)", padding: 2 }}>
                  {(["1W", "1M", "3M", "1Y"] as TimePeriod[]).map((p) => (
                    <PillButton key={p} variant="range" active={period === p} label={p} onClick={() => setPeriod(p)} />
                  ))}
                </div>
              </div>
              <div className="flex-1 min-h-0">
                <MiniChart data={chartData.data} color={cfg.color} filled={cfg.filled} height="100%" showAxes categories={chartData.categories} />
              </div>
            </>
          )}
        </Panel>

        {/* Agent Status + AI Systems */}
        <Panel className="w-[280px] shrink-0 flex flex-col overflow-y-auto">
          <div className="p-3.5" style={{ borderBottom: "1px solid var(--border)" }}>
            <div className="grid grid-cols-3 gap-2 mb-3">
              {[
                { label: "Uptime", value: agent.uptime },
                { label: "Ticks", value: String(agent.ticks) },
                { label: "Latency", value: health.tickAvg },
              ].map((m) => (
                <div key={m.label} style={{ padding: "6px 8px", background: "rgba(255,255,255,0.015)", borderRadius: 4, border: "1px solid rgba(255,255,255,0.04)" }}>
                  <div style={{ fontSize: 8, color: "#3e4352", letterSpacing: "0.06em" }}>{m.label}</div>
                  <div style={{ fontSize: 12, color: "#c8cad0", fontWeight: 500 }}>{m.value}</div>
                </div>
              ))}
            </div>
          </div>

          {/* AI Subsystems */}
          <div className="p-3.5 flex-1" style={{ borderBottom: "1px solid var(--border)" }}>
            <SectionLabel>AI Systems</SectionLabel>
            <div className="flex flex-col gap-1.5">
              {aiSystems.map((sys) => (
                <div key={sys.name} style={{ padding: "8px 10px", borderRadius: 6, background: "rgba(255,255,255,0.015)", border: "1px solid rgba(255,255,255,0.03)", marginBottom: 4 }}>
                  <div className="flex items-center gap-2 mb-1">
                    <div style={{ width: 6, height: 6, borderRadius: "50%", background: sys.status === "online" ? "#22c55e" : sys.status === "idle" ? "#6b7080" : "#ef4444", boxShadow: sys.status === "online" ? "0 0 4px rgba(34,197,94,0.4)" : "none" }} />
                    <span style={{ fontSize: 11, fontWeight: 600, color: "#c8cad0", flex: 1 }}>{sys.name}</span>
                    <span style={{ fontSize: 8, color: sys.status === "online" ? "#22c55e" : sys.status === "idle" ? "#6b7080" : "#ef4444", textTransform: "uppercase", letterSpacing: "0.06em" }}>{sys.status}</span>
                  </div>
                  <div style={{ fontSize: 9, color: "#3e4352", marginBottom: 4, marginLeft: 18 }}>{sys.role}</div>
                  <div className="flex items-center gap-3" style={{ marginLeft: 18 }}>
                    <span style={{ fontSize: 8, color: "#3e4352" }}>{sys.provider}</span>
                    {sys.lastResponse && sys.lastResponse !== "—" && (
                      <span style={{ fontSize: 8, color: "#3e4352" }}>Latency: <span style={{ color: "#6b7080" }}>{sys.lastResponse}</span></span>
                    )}
                    {(sys.calls ?? 0) > 0 && (
                      <span style={{ fontSize: 8, color: "#3e4352" }}>Calls: <span style={{ color: "#6b7080" }}>{sys.calls}</span></span>
                    )}
                  </div>
                </div>
              ))}
              {aiSystems.length === 0 && (
                <span style={{ fontSize: 10, color: "#3e4352", padding: 8 }}>Loading subsystems...</span>
              )}
            </div>
          </div>

          <div className="p-3.5">
            <div className="flex flex-col gap-2">
              <button
                onClick={async () => {
                  try {
                    if (agent.running) {
                      // Stop via real agent bridge
                      await fetch("/api/agent/stop", { method: "POST", headers: { "Content-Type": "application/json", ...authHeaders() }, body: JSON.stringify({}) });
                      // Also flip the account state
                      await fetch("/api/agent/toggle", { method: "POST", headers: { ...authHeaders() } });
                      setAgent((prev) => ({ ...prev, running: false }));
                      setAiSystems((prev) => prev.map((s) => ({ ...s, status: "offline", lastResponse: "—" })));
                    } else {
                      // Start via real agent bridge with defaults
                      const res = await fetch("/api/agent/start", {
                        method: "POST",
                        headers: { "Content-Type": "application/json", ...authHeaders() },
                        body: JSON.stringify({
                          enabledChains: ["sui", "solana", "base", "monad"],
                          enabledModes: ["spot", "arbitrage", "apr_farming", "perps"],
                          agentMode: "autopilot",
                          risk: { maxTradePercent: 3, dailyLossLimit: 5, drawdownHalt: 10, maxOpenPositions: 5 },
                        }),
                      });
                      const data = await res.json();
                      // Flip account state
                      await fetch("/api/agent/toggle", { method: "POST", headers: { ...authHeaders() } });
                      setAgent((prev) => ({ ...prev, running: true, mode: "Autopilot" }));
                      if (data.warnings?.length) console.warn("[agent] Start warnings:", data.warnings);
                    }
                  } catch (err) { console.error("[agent]", err); }
                }}
                className={`w-full py-2 ${L} font-bold cursor-pointer`}
                style={{ background: "var(--bg-elevated)", color: agent.running ? "#ef4444" : "#22c55e", border: `1px solid ${agent.running ? "rgba(239,68,68,0.15)" : "rgba(34,197,94,0.15)"}`, borderRadius: "var(--radius-sm)" }}
              >
                {agent.running ? "Stop Agent" : "Start Agent"}
              </button>
            </div>
          </div>
        </Panel>
      </div>

      {/* ── Row 4: Agent Activity + Recent Trades ── */}
      <div className="grid grid-cols-2 gap-2.5 shrink-0" style={{ height: 260 }}>
        <Panel className="flex flex-col overflow-hidden">
          <div className="px-3.5 pt-3" style={{ borderBottom: "1px solid var(--border)" }}>
            <SectionLabel className="mb-1.5">Agent Activity</SectionLabel>
          </div>
          <div className="flex-1 overflow-y-auto px-3.5">
            {([] as { id: string; type: string; message: string; timestamp: number }[]).length === 0 ? (
              <div className="flex items-center justify-center h-full">
                <span className={B} style={{ color: "var(--text-muted)" }}>No recent activity</span>
              </div>
            ) : null}
          </div>
        </Panel>

        <Panel className="flex flex-col overflow-hidden">
          <div className="px-3.5 pt-3" style={{ borderBottom: "1px solid var(--border)" }}>
            <SectionLabel className="mb-1.5">Recent Trades</SectionLabel>
          </div>
          <div className="flex-1 overflow-y-auto">
            <DataTable columns={tradeColumns} data={recentTrades} rowKey={(r) => r.id} />
          </div>
        </Panel>
      </div>
      {/* Wallet Setup Wizard */}
      {showWalletWizard && (
        <WalletWizard
          onClose={() => setShowWalletWizard(false)}
          onComplete={(data) => {
            setShowWalletWizard(false);
            if (data.chains?.length) {
              const mapped: ChainData[] = data.chains.map((c: any) => ({
                chain: c.label ?? c.id, balance: `$${(c.totalUsd ?? 0).toLocaleString()}`, assets: [],
              }));
              setCryptoChainData(mapped);
              setWalletAddresses(data.addresses);
            }
          }}
        />
      )}

      {/* Mnemonic Backup Modal (legacy — kept for ProfilePage flow) */}
      {walletMnemonic && (
        <div style={{ position: "fixed", inset: 0, zIndex: 9999, background: "rgba(0,0,0,0.85)", backdropFilter: "blur(8px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
          <div style={{ background: "#141414", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 12, padding: "28px 24px", maxWidth: 480, width: "100%" }}>
            <div className="flex items-center gap-2" style={{ marginBottom: 4 }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>
              <span style={{ fontSize: 15, color: "#c8cad0", fontWeight: 600 }}>Recovery Phrase</span>
            </div>
            <p style={{ fontSize: 11, color: "#6b7080", marginBottom: 16, lineHeight: 1.5 }}>Write down these 24 words in order. This is the ONLY way to recover your wallet. Never share it.</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6, padding: 16, background: "rgba(10,10,10,0.6)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 8, marginBottom: 16 }}>
              {walletMnemonic.split(" ").map((word, i) => (
                <div key={i} className="flex items-center gap-1.5" style={{ padding: "4px 0" }}>
                  <span style={{ fontSize: 9, color: "#3e4352", width: 16, textAlign: "right" }}>{i + 1}</span>
                  <span style={{ fontSize: 12, color: "#c8cad0", fontFamily: "monospace" }}>{word}</span>
                </div>
              ))}
            </div>
            <button onClick={() => { navigator.clipboard.writeText(walletMnemonic); }} style={{ width: "100%", padding: "8px 0", marginBottom: 12, background: "transparent", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, color: "#c8cad0", fontSize: 11, cursor: "pointer" }}>
              Copy to clipboard
            </button>
            <label className="flex items-start gap-2" style={{ marginBottom: 16, cursor: "pointer" }}>
              <input type="checkbox" checked={mnemonicConfirmed} onChange={(e) => setMnemonicConfirmed(e.target.checked)} style={{ marginTop: 2, accentColor: "#c8cad0" }} />
              <span style={{ fontSize: 11, color: "#6b7080", lineHeight: 1.4 }}>I have saved my recovery phrase in a safe place.</span>
            </label>
            <button onClick={() => { setWalletMnemonic(null); setMnemonicConfirmed(false); }} disabled={!mnemonicConfirmed} style={{ width: "100%", padding: "10px 0", borderRadius: 8, background: mnemonicConfirmed ? "#c8cad0" : "rgba(200,202,208,0.15)", color: mnemonicConfirmed ? "#0a0a0a" : "#6b7080", border: "none", fontSize: 13, fontWeight: 600, cursor: mnemonicConfirmed ? "pointer" : "not-allowed" }}>
              I've backed up my phrase
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
