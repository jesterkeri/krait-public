import { useState, useMemo, useCallback, useEffect, lazy, Suspense } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area, LineChart, Line,
} from "recharts";
import type { IChartApi, ISeriesApi } from "lightweight-charts";
import { Panel } from "@/components/ui/Panel";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { StatCard } from "@/components/ui/StatCard";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { PillButton } from "@/components/ui/PillButton";
import { ChartTooltip } from "@/components/ui/ChartTooltip";
import { InfoTip } from "@/components/ui/InfoTip";
import { V, L, B } from "@/components/ui/typography";
import { formatTimeAgo } from "@/lib/formatters";
import { fetchCandles, generateMockCandles } from "@/lib/api";
import type { DeployedModel, BacktestResult, TrainingJobSummary, BacktestTrade } from "@/types/dashboard";
import { INSTRUMENT_GROUPS, TIMEFRAMES } from "@/types/chart";
import type { Candle, Timeframe, AnalyzeResponse } from "@/types/chart";
import { useReplay } from "@/hooks/useReplay";
import { useTrainingReplay } from "@/hooks/useTrainingReplay";
import { useDrawings } from "@/hooks/useDrawings";
import { CandlestickChart } from "@/components/chart/CandlestickChart";
import { ReplayControls } from "@/components/chart/ReplayControls";
import { TrainingPanel } from "@/components/training/TrainingPanel";

const VolumePanel = lazy(() => import("@/components/chart/VolumePanel"));
const AnnotationOverlay = lazy(() => import("@/components/chart/AnnotationOverlay").then((m) => ({ default: m.AnnotationOverlay })));
const DrawingToolbar = lazy(() => import("@/components/chart/DrawingToolbar").then((m) => ({ default: m.DrawingToolbar })));
const DrawingCanvas = lazy(() => import("@/components/chart/DrawingCanvas").then((m) => ({ default: m.DrawingCanvas })));
const DrawingEditor = lazy(() => import("@/components/chart/DrawingEditor").then((m) => ({ default: m.DrawingEditor })));

// ── Tab types ─────────────────────────────────────────────────────────

type TrainTab = "train" | "backtest" | "models" | "replay";

// ── Toolbar helpers (match chart page) ────────────────────────────────

function btnStyle(active: boolean): React.CSSProperties {
  return {
    background: active ? "var(--text-primary)" : "var(--bg-elevated)",
    color: active ? "var(--bg-primary)" : "var(--text-secondary)",
    border: `1px solid ${active ? "var(--text-primary)" : "var(--border)"}`,
    borderRadius: "var(--radius-xs)",
    padding: "5px 10px",
    fontSize: 11,
    fontWeight: active ? 600 : 400,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    gap: 5,
    transition: "all 150ms ease",
  };
}

function IconPen() {
  return <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M11.5 1.5l3 3L5 14H2v-3L11.5 1.5z" /></svg>;
}
function IconBarChart() {
  return <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="2" y="8" width="3" height="6" rx="0.5" /><rect x="6.5" y="4" width="3" height="10" rx="0.5" /><rect x="11" y="6" width="3" height="8" rx="0.5" /></svg>;
}

// ── Flat instruments for selects ──────────────────────────────────────

const allInstruments = INSTRUMENT_GROUPS.flatMap((g) => g.instruments);

// ── 1. Train Model ────────────────────────────────────────────────────

function TrainModelTab() {
  const [instrument, setInstrument] = useState("EUR_USD");
  const [timeframe, setTimeframe] = useState("H1");
  const [strategy, setStrategy] = useState<"ict" | "classic-ta">("ict");
  const [windowSize, setWindowSize] = useState(200);
  const [maxBars, setMaxBars] = useState(5000);
  const [slAtr, setSlAtr] = useState(1.5);
  const [rrRatio, setRrRatio] = useState(3.0);

  const selectStyle = {
    padding: "6px 10px", background: "var(--bg-elevated)", color: "var(--text-primary)",
    border: "1px solid var(--border)", borderRadius: "var(--radius-xs)", outline: "none",
    fontSize: 12, width: "100%",
  };

  return (
    <div className="flex flex-col gap-4">
      <Panel className="p-4">
        <div className="flex items-center gap-1.5 mb-3">
          <span className={L} style={{ color: "var(--text-muted)" }}>CONFIGURE TRAINING</span>
          <InfoTip text="Configure the ML training job. The agent collects labeled data by running TA analysis on historical candles, then trains an XGBoost model using walk-forward validation." />
        </div>
        <div className="grid grid-cols-4 gap-4 mb-3">
          <div className="flex flex-col gap-1">
            <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>Instrument</span>
            <select value={instrument} onChange={(e) => setInstrument(e.target.value)} className={V} style={selectStyle}>
              {INSTRUMENT_GROUPS.map((g) => (
                <optgroup key={g.label} label={g.label}>
                  {g.instruments.map((inst) => (
                    <option key={inst.value} value={inst.value}>{inst.label} ({inst.source})</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>Timeframe</span>
            <select value={timeframe} onChange={(e) => setTimeframe(e.target.value)} className={V} style={selectStyle}>
              {TIMEFRAMES.map((tf) => <option key={tf.value} value={tf.value}>{tf.label}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>Strategy</span>
            <select value={strategy} onChange={(e) => setStrategy(e.target.value as "ict" | "classic-ta")} className={V} style={selectStyle}>
              <option value="ict">ICT / SMC</option>
              <option value="classic-ta">Classic TA</option>
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>Window Size</span>
            <input type="number" value={windowSize} onChange={(e) => setWindowSize(Number(e.target.value))} className={V} style={selectStyle} />
          </div>
        </div>
        <div className="grid grid-cols-4 gap-4 mb-4">
          <div className="flex flex-col gap-1">
            <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>Max Bars</span>
            <input type="number" value={maxBars} onChange={(e) => setMaxBars(Number(e.target.value))} className={V} style={selectStyle} />
          </div>
          <div className="flex flex-col gap-1">
            <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>SL ATR Multiplier</span>
            <input type="number" step={0.1} value={slAtr} onChange={(e) => setSlAtr(Number(e.target.value))} className={V} style={selectStyle} />
          </div>
          <div className="flex flex-col gap-1">
            <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>R:R Ratio</span>
            <input type="number" step={0.1} value={rrRatio} onChange={(e) => setRrRatio(Number(e.target.value))} className={V} style={selectStyle} />
          </div>
          <div className="flex items-end">
            <button className="heading cursor-pointer w-full" style={{
              padding: "8px 24px", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.12em",
              background: "var(--text-primary)", color: "var(--bg-primary)", border: "none", borderRadius: "var(--radius-xs)",
            }}>
              Start Training
            </button>
          </div>
        </div>
        <span className={B} style={{ color: "var(--text-muted)", fontSize: 10 }}>
          {strategy === "ict" ? "ICT/SMC: OBs, FVGs, structure breaks, HTF bias filtering. Best for forex & high-liquidity crypto." : "Classic TA: MAs + RSI + MACD + Bollinger + S/R. Best for low-liquidity crypto."}
        </span>
      </Panel>

      {/* Active jobs */}
      {([] as TrainingJobSummary[]).filter((j) => j.status !== "complete").map((job) => (
        <Panel key={job.id} className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className={V} style={{ color: "var(--text-primary)" }}>
              {job.instrument.replace("_", "/")} {job.timeframe} — {job.strategy}
            </span>
            <Badge variant="yellow">{job.status.toUpperCase()}</Badge>
          </div>
          <ProgressBar value={job.progress ?? 0} />
          <div className="flex items-center justify-between mt-2">
            <span className={B} style={{ color: "var(--text-muted)", fontSize: 10 }}>{job.progress}% complete</span>
            <span className={B} style={{ color: "var(--text-muted)", fontSize: 10 }}>Started {formatTimeAgo(job.createdAt)}</span>
          </div>
        </Panel>
      ))}

      {/* Completed jobs */}
      <Panel style={{ overflow: "hidden" }}>
        <div className="px-4 py-3" style={{ borderBottom: "1px solid var(--border)" }}>
          <span className={L} style={{ color: "var(--text-muted)" }}>COMPLETED JOBS</span>
        </div>
        <DataTable
          columns={[
            { key: "instrument", label: "Instrument", render: (r) => <span className={V} style={{ color: "var(--text-primary)" }}>{r.instrument.replace("_", "/")}</span> },
            { key: "timeframe", label: "TF" },
            { key: "strategy", label: "Strategy" },
            { key: "status", label: "Status", render: (r) => <Badge variant={r.status === "complete" ? "green" : "yellow"}>{r.status.toUpperCase()}</Badge> },
            { key: "accuracy", label: "Accuracy", align: "right" as const, render: (r) => <span className={V}>{r.accuracy ? `${r.accuracy}%` : "—"}</span> },
            { key: "createdAt", label: "Created", render: (r) => <span className={B} style={{ color: "var(--text-muted)" }}>{formatTimeAgo(r.createdAt)}</span> },
          ]}
          data={([] as TrainingJobSummary[]).filter((j) => j.status === "complete")}
          rowKey={(r) => r.id}
        />
      </Panel>
    </div>
  );
}

// ── 2. Backtest ───────────────────────────────────────────────────────

function BacktestTab() {
  const [bt] = useState<BacktestResult | null>(null);

  if (!bt) {
    return (
      <Panel className="p-8" style={{ textAlign: "center" }}>
        <span className={B} style={{ color: "var(--text-muted)" }}>No backtest results available. Run a backtest to see results here.</span>
      </Panel>
    );
  }

  const equityData = bt.equityCurve.map((v: number, i: number) => ({ trade: i + 1, value: v }));

  const tradeColumns: Column<BacktestTrade>[] = [
    { key: "num", label: "#", render: (r) => <span className={V} style={{ color: "var(--text-muted)" }}>{r.num}</span> },
    { key: "entry", label: "Entry", align: "right" },
    { key: "exit", label: "Exit", align: "right" },
    { key: "direction", label: "Dir", render: (r) => <Badge variant={r.direction === "long" ? "green" : "red"}>{r.direction.toUpperCase()}</Badge> },
    { key: "pnl", label: "P&L", align: "right", render: (r) => <span className={V} style={{ color: r.pnl.startsWith("+") ? "var(--accent-green)" : "var(--accent-red)" }}>{r.pnl}</span> },
    { key: "rMultiple", label: "R", align: "right", render: (r) => <span className={V}>{r.rMultiple}</span> },
    { key: "duration", label: "Duration" },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-4 gap-3">
        <StatCard label="Win Rate" value={`${bt.winRate}%`} trend={bt.winRate > 60 ? "up" : "down"} />
        <StatCard label="Sharpe" value={bt.sharpe.toFixed(2)} trend={bt.sharpe > 1.5 ? "up" : "flat"} />
        <StatCard label="Max Drawdown" value={`${bt.maxDrawdown}%`} trend="down" />
        <StatCard label="Profit Factor" value={bt.profitFactor.toFixed(2)} trend={bt.profitFactor > 1.5 ? "up" : "flat"} />
      </div>
      <div className="grid grid-cols-3 gap-3">
        <StatCard label="Total P&L" value={`+$${bt.totalPnl.toLocaleString()}`} trend="up" />
        <StatCard label="Trades" value={String(bt.trades)} />
        <StatCard label="Avg R:R" value={bt.avgRr.toFixed(1)} />
      </div>
      <Panel style={{ padding: "16px 16px 8px" }}>
        <span className={L} style={{ color: "var(--text-muted)", display: "block", marginBottom: 12 }}>BACKTEST EQUITY CURVE</span>
        <div style={{ width: "100%", height: 220 }}>
          <ResponsiveContainer>
            <AreaChart data={equityData} margin={{ top: 4, right: 8, bottom: 0, left: 8 }}>
              <defs>
                <linearGradient id="btGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--accent-green)" stopOpacity={0.15} />
                  <stop offset="100%" stopColor="var(--accent-green)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="trade" tick={{ fontSize: 9, fill: "var(--text-muted)" }} axisLine={{ stroke: "var(--border)" }} tickLine={false} />
              <YAxis tick={{ fontSize: 9, fill: "var(--text-muted)" }} axisLine={false} tickLine={false} tickFormatter={(v: number) => `$${v}`} width={44} />
              <Tooltip content={<ChartTooltip format={(v) => `$${v.toFixed(2)}`} />} />
              <Area type="monotone" dataKey="value" stroke="var(--accent-green)" strokeWidth={1.5} fill="url(#btGrad)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Panel>
      <Panel style={{ overflow: "hidden" }}>
        <div className="px-4 py-3" style={{ borderBottom: "1px solid var(--border)" }}>
          <span className={L} style={{ color: "var(--text-muted)" }}>TRADE LIST — {bt.instrument.replace("_", "/")} {bt.timeframe} {bt.strategy}</span>
        </div>
        <DataTable columns={tradeColumns} data={bt.tradeList} rowKey={(r) => String(r.num)} />
      </Panel>
    </div>
  );
}

// ── 3. Models ─────────────────────────────────────────────────────────

function ModelsTab() {
  const driftData = Array.from({ length: 20 }, (_, i) => ({ pred: i + 1, accuracy: 55 + Math.random() * 20 }));
  const featureImportance = [
    { name: "RSI_14", importance: 0.142 }, { name: "ATR_14", importance: 0.128 },
    { name: "MACD_hist", importance: 0.115 }, { name: "BB_width", importance: 0.098 },
    { name: "SMA20_dist", importance: 0.087 }, { name: "ADX_14", importance: 0.076 },
    { name: "Volume_ratio", importance: 0.065 }, { name: "OBV_slope", importance: 0.058 },
    { name: "Stoch_K", importance: 0.052 }, { name: "SMA200_dist", importance: 0.048 },
  ];

  return (
    <div className="flex flex-col gap-4">
      {([] as DeployedModel[]).map((model) => (
        <Panel key={`${model.instrument}-${model.timeframe}`} className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className={V} style={{ color: "var(--text-primary)", fontSize: 14 }}>{model.instrument.replace("_", "/")} {model.timeframe}</span>
              <Badge variant="default">{model.version}</Badge>
            </div>
            <Badge variant={model.driftStatus === "ok" ? "green" : model.driftStatus === "warning" ? "yellow" : "red"}>
              Drift: {model.driftStatus.toUpperCase()}
            </Badge>
          </div>
          <div className="grid grid-cols-6 gap-3">
            {[["Accuracy", `${model.accuracy}%`], ["AUC", String(model.auc)], ["F1", String(model.f1)], ["Features", String(model.features)], ["Samples", String(model.samples)], ["Trained", model.trainedAt]].map(([label, val]) => (
              <div key={label} className="flex flex-col gap-0.5">
                <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>{label}</span>
                <span className={V} style={{ color: "var(--text-primary)" }}>{val}</span>
              </div>
            ))}
          </div>
        </Panel>
      ))}
      <div className="grid grid-cols-2 gap-4">
        <Panel style={{ padding: "16px 16px 8px" }}>
          <span className={L} style={{ color: "var(--text-muted)", display: "block", marginBottom: 12 }}>TOP 10 FEATURES (SHAP)</span>
          <div style={{ width: "100%", height: 240 }}>
            <ResponsiveContainer>
              <BarChart data={featureImportance} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 70 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 9, fill: "var(--text-muted)" }} axisLine={false} tickLine={false} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 9, fill: "var(--text-secondary)" }} axisLine={false} tickLine={false} width={65} />
                <Bar dataKey="importance" radius={[0, 3, 3, 0]} maxBarSize={16} fill="var(--text-secondary)" fillOpacity={0.5} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel style={{ padding: "16px 16px 8px" }}>
          <span className={L} style={{ color: "var(--text-muted)", display: "block", marginBottom: 12 }}>DRIFT MONITOR — ROLLING ACCURACY</span>
          <div style={{ width: "100%", height: 240 }}>
            <ResponsiveContainer>
              <LineChart data={driftData} margin={{ top: 4, right: 8, bottom: 0, left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="pred" tick={{ fontSize: 9, fill: "var(--text-muted)" }} axisLine={{ stroke: "var(--border)" }} tickLine={false} />
                <YAxis tick={{ fontSize: 9, fill: "var(--text-muted)" }} axisLine={false} tickLine={false} domain={[40, 80]} width={32} tickFormatter={(v: number) => `${v}%`} />
                <Line type="monotone" dataKey={() => 55} stroke="var(--accent-red)" strokeWidth={1} strokeDasharray="4 3" dot={false} />
                <Line type="monotone" dataKey="accuracy" stroke="var(--text-primary)" strokeWidth={2} dot={false} activeDot={{ r: 3, fill: "var(--text-primary)" }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center gap-4 mt-2">
            <div className="flex items-center gap-1.5">
              <div style={{ width: 12, height: 2, background: "var(--text-primary)" }} />
              <span className={B} style={{ color: "var(--text-muted)", fontSize: 9 }}>Rolling Accuracy</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div style={{ width: 12, height: 2, background: "var(--accent-red)", borderTop: "1px dashed var(--accent-red)" }} />
              <span className={B} style={{ color: "var(--text-muted)", fontSize: 9 }}>Retrain Threshold (55%)</span>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}

// ── 4. Replay (REAL — embedded chart + training) ─────────────────────

function ReplayTab() {
  const [instrument, setInstrument] = useState("EUR_USD");
  const [timeframe, setTimeframe] = useState<Timeframe>("H1");
  const [aiMode, setAiMode] = useState(true);
  const [candles, setCandles] = useState<Candle[]>([]);
  const [loading, setLoading] = useState(false);
  const [chartApi, setChartApi] = useState<IChartApi | null>(null);
  const [seriesApi, setSeriesApi] = useState<ISeriesApi<"Candlestick"> | null>(null);
  const [showPanel, setShowPanel] = useState(true);
  const [showDrawingTools, setShowDrawingTools] = useState(false);
  const [showVolume, setShowVolume] = useState(true);
  const drawings = useDrawings(instrument, timeframe);

  // Load candles on instrument/timeframe change
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchCandles(instrument, timeframe, 500).then((res) => {
      if (!cancelled) {
        setCandles(res.candles);
        setLoading(false);
      }
    }).catch(() => {
      if (!cancelled) {
        const mock = generateMockCandles(instrument, timeframe, 500);
        setCandles(mock.candles);
        setLoading(false);
      }
    });
    return () => { cancelled = true; };
  }, [instrument, timeframe]);

  // Replay hook
  const replay = useReplay(candles);

  // Training replay hook
  const training = useTrainingReplay(
    instrument, timeframe,
    replay.visibleCandles,
    replay.state.isActive,
    replay.state.isSelecting,
    replay.state.visibleIndex,
  );

  const handleChartReady = useCallback((chart: IChartApi, series: ISeriesApi<"Candlestick">) => {
    setChartApi(chart);
    setSeriesApi(series);
  }, []);

  const handleBarClick = useCallback((barIndex: number) => {
    if (replay.state.isSelecting) {
      replay.selectStartBar(barIndex);
      if (aiMode) training.start();
    }
  }, [replay, training, aiMode]);

  const handleToggleAi = useCallback(() => {
    setAiMode((prev) => !prev);
  }, []);

  const currentPrice = replay.visibleCandles.length > 0
    ? replay.visibleCandles[replay.visibleCandles.length - 1]!.close
    : 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
      {/* ── Top Bar (matches chart page) ── */}
      <div style={{
        display: "flex", alignItems: "center", gap: 8,
        padding: "8px 16px",
        borderBottom: "1px solid var(--border)",
        background: "var(--bg-surface)",
        flexShrink: 0,
      }}>
        {/* AI / Manual mode toggle */}
        <div style={{ display: "flex", background: "var(--bg-elevated)", borderRadius: "var(--radius-xs)", border: "1px solid var(--border)", overflow: "hidden" }}>
          <button onClick={() => setAiMode(true)} className="heading cursor-pointer" style={{
            padding: "5px 12px", fontSize: 11, fontWeight: aiMode ? 600 : 400, border: "none",
            background: aiMode ? "var(--text-primary)" : "transparent",
            color: aiMode ? "var(--bg-primary)" : "var(--text-muted)",
            transition: "all 150ms ease",
          }}>AI Replay</button>
          <button onClick={() => setAiMode(false)} className="heading cursor-pointer" style={{
            padding: "5px 12px", fontSize: 11, fontWeight: !aiMode ? 600 : 400, border: "none",
            background: !aiMode ? "var(--text-primary)" : "transparent",
            color: !aiMode ? "var(--bg-primary)" : "var(--text-muted)",
            transition: "all 150ms ease",
          }}>Manual</button>
        </div>

        {/* Instrument selector */}
        <select value={instrument} onChange={(e) => setInstrument(e.target.value)} className={V} style={{
          padding: "5px 10px", background: "var(--bg-elevated)", color: "var(--text-primary)",
          border: "1px solid var(--border)", borderRadius: "var(--radius-xs)", outline: "none", fontSize: 12,
        }}>
          {INSTRUMENT_GROUPS.map((g) => (
            <optgroup key={g.label} label={g.label}>
              {g.instruments.map((inst) => <option key={inst.value} value={inst.value}>{inst.label}</option>)}
            </optgroup>
          ))}
        </select>

        {/* Timeframe - segmented like chart page */}
        <div style={{ display: "flex", background: "var(--bg-elevated)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)", padding: 2 }}>
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf.value}
              onClick={() => setTimeframe(tf.value)}
              className="cursor-pointer"
              style={{
                padding: "4px 8px", fontSize: 11, fontFamily: "monospace", fontWeight: timeframe === tf.value ? 600 : 400,
                border: "none", borderRadius: "var(--radius-xs)",
                background: timeframe === tf.value ? "var(--text-primary)" : "transparent",
                color: timeframe === tf.value ? "var(--bg-primary)" : "var(--text-muted)",
                transition: "all 150ms ease",
              }}
            >
              {tf.label}
            </button>
          ))}
        </div>

        <div style={{ width: 1, height: 18, background: "var(--border)", margin: "0 4px", flexShrink: 0 }} />

        {/* Replay start/stop */}
        {!replay.state.isActive ? (
          <button onClick={replay.startReplay} className="cursor-pointer" style={{
            ...btnStyle(false),
            background: "var(--text-primary)", color: "var(--bg-primary)", border: "1px solid var(--text-primary)",
            fontWeight: 600,
          }}>
            Start Replay
          </button>
        ) : (
          <button onClick={() => { replay.stopReplay(); training.stop(); }} className="cursor-pointer" style={{
            ...btnStyle(false), color: "var(--accent-red)", border: "1px solid rgba(239,83,80,0.25)",
          }}>
            Stop
          </button>
        )}

        {replay.state.isSelecting && (
          <span style={{ color: "var(--accent-yellow)", fontSize: 11 }}>Click a bar to set start</span>
        )}

        <div style={{ width: 1, height: 18, background: "var(--border)", margin: "0 4px", flexShrink: 0 }} />

        {/* Draw + Vol */}
        <button onClick={() => setShowDrawingTools((v) => !v)} className="cursor-pointer" style={btnStyle(showDrawingTools || drawings.activeTool !== "cursor")}>
          <IconPen /> Draw
        </button>
        <button onClick={() => setShowVolume((v) => !v)} className="cursor-pointer" style={btnStyle(showVolume)}>
          <IconBarChart /> Vol
        </button>

        {/* Spacer */}
        <div style={{ flex: 1 }} />

        {/* Instrument label */}
        <span style={{ color: "var(--text-muted)", fontSize: 11, fontFamily: "monospace" }}>
          {instrument.replace("_", "/")} · {timeframe}
        </span>

        <div style={{ width: 1, height: 18, background: "var(--border)", margin: "0 4px", flexShrink: 0 }} />

        {/* AI Panel toggle */}
        <button onClick={() => setShowPanel((v) => !v)} className="cursor-pointer" style={btnStyle(showPanel)}>
          AI Panel
        </button>
      </div>

      {/* Main content: Chart + Training Panel */}
      <div style={{ display: "flex", gap: 0, flex: 1, minHeight: 0 }}>
        {/* Chart area */}
        <div className="flex flex-col flex-1 min-w-0">
          <div style={{ position: "relative", flex: 1, minHeight: 0 }}>
            <CandlestickChart
              candles={replay.state.isActive ? replay.visibleCandles : candles}
              instrument={instrument}
              timeframe={timeframe}
              replayMode={replay.state.isActive}
              onChartReady={handleChartReady}
              onBarClick={handleBarClick}
            />
            {/* Drawing toolbar */}
            {showDrawingTools && chartApi && seriesApi && (
              <Suspense fallback={null}>
                <DrawingToolbar
                  visible={showDrawingTools}
                  activeTool={drawings.activeTool}
                  activeColor={drawings.activeColor}
                  canUndo={drawings.canUndo}
                  canRedo={drawings.canRedo}
                  onToolChange={drawings.setActiveTool}
                  onColorChange={drawings.setActiveColor}
                  onUndo={drawings.undo}
                  onRedo={drawings.redo}
                  onClearAll={drawings.clearAll}
                  onClose={() => setShowDrawingTools(false)}
                />
              </Suspense>
            )}
            {/* Drawing canvas */}
            {chartApi && seriesApi && (
              <Suspense fallback={null}>
                <DrawingCanvas
                  chart={chartApi}
                  series={seriesApi}
                  drawings={drawings.drawings}
                  activeTool={showDrawingTools ? drawings.activeTool : "cursor"}
                  activeColor={drawings.activeColor}
                  onAddDrawing={drawings.addDrawing}
                  selectedId={drawings.selectedId}
                  onSelectDrawing={drawings.setSelectedId}
                  onUpdateDrawing={drawings.updateDrawing}
                  onRemoveDrawing={drawings.removeDrawing}
                />
              </Suspense>
            )}
            {/* Annotations */}
            {chartApi && seriesApi && (
              <Suspense fallback={null}>
                <AnnotationOverlay
                  chart={chartApi}
                  series={seriesApi}
                  analysis={training.state.currentAnalysis}
                  candles={replay.state.isActive ? replay.visibleCandles : candles}
                  setups={training.state.setups}
                />
              </Suspense>
            )}
          </div>
          {/* Volume */}
          {showVolume && chartApi && (
            <Suspense fallback={null}>
              <VolumePanel
                candles={replay.state.isActive ? replay.visibleCandles : candles}
                mainChart={chartApi}
                height={60}
              />
            </Suspense>
          )}
          {/* Replay controls */}
          {replay.state.isActive && !replay.state.isSelecting && (
            <div className="shrink-0 mt-1">
              <ReplayControls
                state={replay.state}
                speedLabel={replay.speedLabel}
                aiMode={aiMode}
                onToggleAiMode={handleToggleAi}
                onTogglePlay={replay.togglePlay}
                onStepForward={replay.stepForward}
                onStepBack={replay.stepBack}
                onReset={replay.reset}
                onCycleSpeed={replay.cycleSpeed}
                onStop={() => { replay.stopReplay(); training.stop(); }}
                onJumpTo={replay.jumpTo}
              />
            </div>
          )}
        </div>

        {/* Training Panel — toggleable */}
        {showPanel && (
          <div style={{ width: 300, flexShrink: 0, overflow: "auto", background: "var(--bg-surface)", borderLeft: "1px solid var(--border)" }}>
            <TrainingPanel
              state={training.state}
              instrument={instrument}
              timeframe={timeframe}
              aiMode={aiMode}
              currentPrice={currentPrice}
              onLogManualTrade={training.logManualTrade}
            />
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────

export default function TrainingPage() {
  const [activeTab, setActiveTab] = useState<TrainTab>("replay");

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Tab bar — compact, always visible */}
      <div className="flex items-center justify-between shrink-0 px-1 mb-1">
        <SectionLabel className="mb-0">AI Training & Backtesting</SectionLabel>
        <div className="flex items-center gap-1" style={{ background: "var(--bg-elevated)", borderRadius: "var(--radius-xs)", padding: 2 }}>
          <PillButton variant="tab" active={activeTab === "replay"} label="Replay" onClick={() => setActiveTab("replay")} />
          <PillButton variant="tab" active={activeTab === "train"} label="Train Model" onClick={() => setActiveTab("train")} />
          <PillButton variant="tab" active={activeTab === "backtest"} label="Backtest" onClick={() => setActiveTab("backtest")} />
          <PillButton variant="tab" active={activeTab === "models"} label="Models" onClick={() => setActiveTab("models")} />
        </div>
      </div>

      {/* Replay fills remaining space; other tabs scroll */}
      {activeTab === "replay" && <ReplayTab />}
      {activeTab === "train" && <div className="flex-1 overflow-y-auto p-1"><TrainModelTab /></div>}
      {activeTab === "backtest" && <div className="flex-1 overflow-y-auto p-1"><BacktestTab /></div>}
      {activeTab === "models" && <div className="flex-1 overflow-y-auto p-1"><ModelsTab /></div>}
    </div>
  );
}
