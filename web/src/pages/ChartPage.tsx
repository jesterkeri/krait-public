
import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import type { IChartApi, ISeriesApi } from "lightweight-charts";
import { CandlestickChart } from "@/components/chart/CandlestickChart";
import { AnnotationOverlay } from "@/components/chart/AnnotationOverlay";
import { InstrumentSelector } from "@/components/chart/InstrumentSelector";
import { TimeframeSelector } from "@/components/chart/TimeframeSelector";
import { useLivePrice } from "@/hooks/useLivePrice";
import { lazy, Suspense } from "react";
import { AiTerminal } from "@/components/ai/AiTerminal";
import { DrawingToolbar } from "@/components/chart/DrawingToolbar";
import { DrawingCanvas } from "@/components/chart/DrawingCanvas";
import { DrawingEditor } from "@/components/chart/DrawingEditor";
import { Orderbook } from "@/components/chart/Orderbook";
import { useDrawings } from "@/hooks/useDrawings";
import { INSTRUMENT_GROUPS } from "@/types/chart";

const VolumePanel = lazy(() => import("@/components/chart/VolumePanel"));
import { fetchCandles, generateMockCandles, analyzeChart, authHeaders } from "@/lib/api";
import type { Candle, Timeframe, AnalyzeResponse } from "@/types/chart";

/** Trade panel — buy/sell from the chart page. */
function TradePanel({ instrument, livePrice, onClose }: { instrument: string; livePrice: number | null; onClose: () => void }) {
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [amount, setAmount] = useState("100");
  const [executing, setExecuting] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const chain = instrument.includes("SOL") ? "solana" : instrument.includes("SUI") ? "sui" : "base";
  const estFee = (parseFloat(amount) || 0) * 0.003 + 0.05;

  const handleExecute = async () => {
    setExecuting(true);
    setResult(null);
    try {
      const res = await fetch("/api/trade/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ instrument, side, amount: parseFloat(amount), chain, type: "market" }),
      });
      const data = await res.json();
      if (data.ok) {
        setResult(`Filled: ${side.toUpperCase()} $${amount} at $${data.trade.fillPrice.toFixed(4)}`);
      } else {
        setResult(data.error ?? "Trade failed");
      }
    } catch {
      setResult("Connection error");
    } finally {
      setExecuting(false);
    }
  };

  return (
    <div style={{ width: 260, flexShrink: 0, background: "var(--bg-surface)", borderLeft: "1px solid var(--border)", display: "flex", flexDirection: "column" }}>
      <div className="flex items-center justify-between" style={{ padding: "10px 12px", borderBottom: "1px solid var(--border)" }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-primary)", letterSpacing: "0.05em" }}>TRADE</span>
        <button onClick={onClose} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: 14 }}>x</button>
      </div>

      <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 10 }}>
        {/* Instrument + Price */}
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)" }}>{instrument.replace("_", "/")}</div>
          <div style={{ fontSize: 18, fontWeight: 700, fontFamily: "monospace", color: "var(--text-primary)", marginTop: 2 }}>
            {livePrice?.toFixed(instrument.includes("JPY") ? 3 : 5) ?? "—"}
          </div>
          <div style={{ fontSize: 9, color: "var(--text-muted)", marginTop: 2 }}>Chain: {chain}</div>
        </div>

        {/* Buy/Sell toggle */}
        <div className="flex" style={{ borderRadius: 6, overflow: "hidden", border: "1px solid var(--border)" }}>
          <button
            onClick={() => setSide("buy")}
            style={{
              flex: 1, padding: "8px 0", border: "none", cursor: "pointer", fontSize: 12, fontWeight: 600,
              background: side === "buy" ? "#22c55e" : "transparent",
              color: side === "buy" ? "#000" : "var(--text-muted)",
            }}
          >BUY</button>
          <button
            onClick={() => setSide("sell")}
            style={{
              flex: 1, padding: "8px 0", border: "none", cursor: "pointer", fontSize: 12, fontWeight: 600,
              background: side === "sell" ? "#ef4444" : "transparent",
              color: side === "sell" ? "#fff" : "var(--text-muted)",
            }}
          >SELL</button>
        </div>

        {/* Amount */}
        <div>
          <label style={{ fontSize: 10, color: "var(--text-muted)", letterSpacing: "0.06em" }}>AMOUNT (USD)</label>
          <div style={{ position: "relative", marginTop: 4 }}>
            <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)", fontSize: 12 }}>$</span>
            <input
              type="text"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
              style={{
                width: "100%", padding: "8px 10px 8px 22px", borderRadius: 6,
                background: "var(--bg-primary)", border: "1px solid var(--border)",
                color: "var(--text-primary)", fontSize: 13, outline: "none",
              }}
            />
          </div>
        </div>

        {/* Quick amounts */}
        <div className="flex gap-1.5">
          {["100", "250", "500", "1000"].map((v) => (
            <button
              key={v}
              onClick={() => setAmount(v)}
              style={{
                flex: 1, padding: "4px 0", borderRadius: 4, fontSize: 10,
                background: amount === v ? "rgba(200,202,208,0.12)" : "transparent",
                border: "1px solid var(--border)", color: "var(--text-secondary)", cursor: "pointer",
              }}
            >${v}</button>
          ))}
        </div>

        {/* Fees estimate */}
        <div style={{ padding: "8px 10px", background: "var(--bg-elevated)", borderRadius: 6 }}>
          <div className="flex justify-between" style={{ fontSize: 10, color: "var(--text-muted)" }}>
            <span>Gas</span><span>~$0.05</span>
          </div>
          <div className="flex justify-between" style={{ fontSize: 10, color: "var(--text-muted)", marginTop: 2 }}>
            <span>Swap fee (0.3%)</span><span>~${((parseFloat(amount) || 0) * 0.003).toFixed(2)}</span>
          </div>
          <div className="flex justify-between" style={{ fontSize: 10, color: "var(--text-secondary)", marginTop: 4, fontWeight: 600 }}>
            <span>Total cost</span><span>~${estFee.toFixed(2)}</span>
          </div>
        </div>

        {/* Execute */}
        <button
          onClick={handleExecute}
          disabled={executing || !parseFloat(amount)}
          style={{
            padding: "10px 0", borderRadius: 6, border: "none", cursor: executing ? "wait" : "pointer",
            background: side === "buy" ? "#22c55e" : "#ef4444",
            color: side === "buy" ? "#000" : "#fff",
            fontSize: 13, fontWeight: 700, opacity: executing ? 0.5 : 1,
          }}
        >
          {executing ? "Executing..." : `${side.toUpperCase()} ${instrument.replace("_", "/")}`}
        </button>

        {/* Result */}
        {result && (
          <div style={{
            padding: "8px 10px", borderRadius: 6, fontSize: 11,
            background: result.startsWith("Filled") ? "rgba(34,197,94,0.08)" : "rgba(239,68,68,0.08)",
            color: result.startsWith("Filled") ? "#22c55e" : "#ef4444",
            border: `1px solid ${result.startsWith("Filled") ? "rgba(34,197,94,0.15)" : "rgba(239,68,68,0.15)"}`,
          }}>
            {result}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Helpers ────────────────────────────────────────────────────────────

type ChartMode = "fx" | "crypto";

const FX_GROUP_PREFIXES = ["Forex", "Commodities", "Indices"];
const CRYPTO_GROUP_PREFIXES = ["Spot", "Perps", "FX · Monad"];

function isFxGroup(label: string): boolean {
  return FX_GROUP_PREFIXES.some((p) => label.startsWith(p));
}

function isCryptoGroup(label: string): boolean {
  return CRYPTO_GROUP_PREFIXES.some((p) => label.startsWith(p));
}

function getDefaultInstrument(mode: ChartMode): string {
  return mode === "fx" ? "EUR_USD" : "BTC_USD";
}

function isCryptoInstrument(value: string): boolean {
  return INSTRUMENT_GROUPS
    .filter((g) => isCryptoGroup(g.label))
    .some((g) => g.instruments.some((i) => i.value === value));
}

function toolbarBtn(active: boolean): React.CSSProperties {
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

// ── SVG Icons ──────────────────────────────────────────────────────────

function IconPen() {
  return <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M11.5 1.5l3 3L5 14H2v-3L11.5 1.5z" /></svg>;
}
function IconBarChart() {
  return <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="2" y="8" width="3" height="6" rx="0.5" /><rect x="6.5" y="4" width="3" height="10" rx="0.5" /><rect x="11" y="6" width="3" height="8" rx="0.5" /></svg>;
}
function IconBook() {
  return <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M2 2h4.5a1.5 1.5 0 011.5 1.5v11l-1.5-1-1.5 1-1.5-1-1.5 1V2z" /><path d="M14 2h-4.5A1.5 1.5 0 008 3.5v11l1.5-1 1.5 1 1.5-1 1.5 1V2z" /></svg>;
}

function ToolbarDivider() {
  return <div style={{ width: 1, height: 18, background: "var(--border)", margin: "0 4px", flexShrink: 0 }} />;
}

// ── Mode Toggle ────────────────────────────────────────────────────────

function ModeToggle({ mode, onChange }: { mode: ChartMode; onChange: (m: ChartMode) => void }) {
  return (
    <div style={{
      display: "flex",
      background: "var(--bg-elevated)",
      border: "1px solid var(--border)",
      borderRadius: "var(--radius-xs)",
      padding: 2,
      gap: 0,
    }}>
      {(["fx", "crypto"] as const).map((m) => (
        <button
          key={m}
          onClick={() => onChange(m)}
          style={{
            background: mode === m ? "var(--text-primary)" : "transparent",
            color: mode === m ? "var(--bg-primary)" : "var(--text-secondary)",
            border: "none",
            borderRadius: 4,
            padding: "4px 12px",
            fontSize: 10,
            fontWeight: mode === m ? 600 : 400,
            cursor: "pointer",
            textTransform: "uppercase",
            letterSpacing: "0.08em",
            transition: "all 150ms ease",
          }}
        >
          {m === "fx" ? "FX" : "Crypto"}
        </button>
      ))}
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────

export default function ChartPage() {
  const [chartMode, setChartMode] = useState<ChartMode>(() => {
    return (sessionStorage.getItem("krait-chart-mode") as ChartMode) || "fx";
  });
  const [instrument, setInstrument] = useState(() => {
    return sessionStorage.getItem("krait-chart-instrument") || "EUR_USD";
  });
  const [timeframe, setTimeframe] = useState<Timeframe>(() => {
    return (sessionStorage.getItem("krait-chart-timeframe") as Timeframe) || "H1";
  });

  // Persist selections across page navigations
  useEffect(() => { sessionStorage.setItem("krait-chart-mode", chartMode); }, [chartMode]);
  useEffect(() => { sessionStorage.setItem("krait-chart-instrument", instrument); }, [instrument]);
  useEffect(() => { sessionStorage.setItem("krait-chart-timeframe", timeframe); }, [timeframe]);
  const [candles, setCandles] = useState<Candle[]>([]);
  const [livePrice, setLivePrice] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Analysis
  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  // Panel toggles
  const [showTerminal, setShowTerminal] = useState(false);
  const [showDrawingTools, setShowDrawingTools] = useState(false);
  const [showVolume, setShowVolume] = useState(false);
  const [showOrderbook, setShowOrderbook] = useState(false);
  const [showTradePanel, setShowTradePanel] = useState(false);

  // Drawing tools
  const drawingState = useDrawings(instrument, timeframe);

  // Drawing editor position
  const [editorPos, setEditorPos] = useState<{ x: number; y: number } | null>(null);
  const chartContainerRef = useRef<HTMLDivElement>(null);

  // Filter instrument groups by mode
  const filteredGroups = useMemo(() => {
    const filterFn = chartMode === "fx" ? isFxGroup : isCryptoGroup;
    return INSTRUMENT_GROUPS.filter((g) => filterFn(g.label));
  }, [chartMode]);

  // Handle mode switch
  const handleModeChange = useCallback((newMode: ChartMode) => {
    setChartMode(newMode);
    // If current instrument doesn't match the new mode, switch to default
    const isCrypto = isCryptoInstrument(instrument);
    if ((newMode === "fx" && isCrypto) || (newMode === "crypto" && !isCrypto)) {
      setInstrument(getDefaultInstrument(newMode));
    }
    // Auto-hide orderbook in FX mode
    if (newMode === "fx") setShowOrderbook(false);
  }, [instrument]);

  // When instrument changes, sync mode
  const handleInstrumentChange = useCallback((inst: string) => {
    setInstrument(inst);
    if (isCryptoInstrument(inst) && chartMode !== "crypto") setChartMode("crypto");
    if (!isCryptoInstrument(inst) && chartMode !== "fx") setChartMode("fx");
  }, [chartMode]);

  // Auto-show drawing toolbar when a tool is selected
  useEffect(() => {
    if (drawingState.activeTool !== "cursor") setShowDrawingTools(true);
  }, [drawingState.activeTool]);

  // Track editor position when drawing is selected
  useEffect(() => {
    if (!drawingState.selectedId || !chartContainerRef.current) {
      setEditorPos(null);
      return;
    }
    // Position editor near the center of the chart (safe default)
    const rect = chartContainerRef.current.getBoundingClientRect();
    setEditorPos({ x: rect.width / 2 - 100, y: 60 });
  }, [drawingState.selectedId]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key === "Escape") {
        drawingState.setActiveTool("cursor");
        drawingState.setSelectedId(null);
      } else if (e.key === "d" || e.key === "D") {
        setShowDrawingTools((v) => !v);
      } else if (e.key === "h" || e.key === "H") {
        setShowDrawingTools(true);
        drawingState.setActiveTool("horizontal-line");
      } else if (e.key === "t" || e.key === "T") {
        setShowDrawingTools(true);
        drawingState.setActiveTool("trend-line");
      } else if (e.key === "r" || e.key === "R") {
        setShowDrawingTools(true);
        drawingState.setActiveTool("rectangle");
      } else if (e.key === "f" || e.key === "F") {
        setShowDrawingTools(true);
        drawingState.setActiveTool("fibonacci");
      } else if ((e.key === "Delete" || e.key === "Backspace") && drawingState.selectedId) {
        drawingState.removeDrawing(drawingState.selectedId);
      } else if (e.key === "z" && (e.metaKey || e.ctrlKey) && !e.shiftKey) {
        e.preventDefault();
        drawingState.undo();
      } else if (e.key === "z" && (e.metaKey || e.ctrlKey) && e.shiftKey) {
        e.preventDefault();
        drawingState.redo();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [drawingState]);

  // Chart refs
  const chartApiRef = useRef<IChartApi | null>(null);
  const seriesApiRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const loadingMoreRef = useRef(false);
  const noMoreDataRef = useRef(false);

  const loadCandles = useCallback(async () => {
    setLoading(true);
    setError(null);
    setLivePrice(null);
    setAnalysis(null);
    loadingMoreRef.current = false;
    noMoreDataRef.current = false;
    try {
      const data = await fetchCandles(instrument, timeframe, 500);
      setCandles(data.candles);
    } catch {
      // API unavailable — use mock data so chart still renders
      const mock = generateMockCandles(instrument, timeframe, 500);
      setCandles(mock.candles);
    } finally {
      setLoading(false);
    }
  }, [instrument, timeframe]);

  useEffect(() => { loadCandles(); }, [loadCandles]);

  const candlesRef = useRef(candles);
  candlesRef.current = candles;

  const handleRequestMoreData = useCallback(async () => {
    if (loadingMoreRef.current || noMoreDataRef.current || candlesRef.current.length === 0) return;
    loadingMoreRef.current = true;
    try {
      const oldestTimestamp = candlesRef.current[0]!.timestamp;
      const data = await fetchCandles(instrument, timeframe, 500, oldestTimestamp);
      if (data.candles.length === 0) { noMoreDataRef.current = true; return; }
      const existingTimes = new Set(candlesRef.current.map((c) => c.timestamp));
      const newCandles = data.candles.filter((c) => !existingTimes.has(c.timestamp));
      if (newCandles.length === 0) { noMoreDataRef.current = true; return; }
      setCandles((prev) => [...newCandles, ...prev]);
    } catch (err) {
      console.error("Failed to load more candles:", err);
    } finally {
      loadingMoreRef.current = false;
    }
  }, [instrument, timeframe]);

  useLivePrice(instrument, (price) => { setLivePrice(price); });

  const handleAnalyze = useCallback(async () => {
    if (candles.length < 50) { setError("Need at least 50 candles"); return; }
    setAnalyzing(true);
    setError(null);
    try {
      const result = await analyzeChart(instrument, timeframe, candles);
      setAnalysis(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setAnalyzing(false);
    }
  }, [candles, instrument, timeframe]);

  const handleChartReady = useCallback(
    (chart: IChartApi, series: ISeriesApi<"Candlestick">) => {
      chartApiRef.current = chart;
      seriesApiRef.current = series;
    },
    [],
  );

  const handleAiAnnotations = useCallback((data: string) => {
    try {
      const parsed = JSON.parse(data);
      if (parsed.analysis) setAnalysis(parsed.analysis);
    } catch { /* ignore */ }
  }, []);

  const displayName = instrument.replace("_", "/").replace("-PERP", " Perp");
  const selectedDrawing = drawingState.selectedId
    ? drawingState.drawings.find((d) => d.id === drawingState.selectedId) ?? null
    : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", background: "var(--bg-primary)" }}>

      {/* ── Top Bar ────────────────────────────────────────────── */}
      <div style={{
        display: "flex", alignItems: "center", gap: 8,
        padding: "8px 16px",
        borderBottom: "1px solid var(--border)",
        background: "var(--bg-surface)",
        flexShrink: 0,
      }}>
        {/* FX / Crypto toggle */}
        <ModeToggle mode={chartMode} onChange={handleModeChange} />

        <InstrumentSelector
          value={instrument}
          onChange={handleInstrumentChange}
          groups={filteredGroups}
        />
        <TimeframeSelector value={timeframe} onChange={setTimeframe} />

        <ToolbarDivider />

        <button
          onClick={handleAnalyze}
          disabled={analyzing || candles.length < 50}
          style={{ ...toolbarBtn(false), opacity: candles.length < 50 ? 0.4 : 1, cursor: analyzing ? "wait" : candles.length < 50 ? "not-allowed" : "pointer" }}
        >
          {analyzing ? "Analyzing..." : "Analyze"}
        </button>
        {analysis && (
          <button onClick={() => setAnalysis(null)} style={{ ...toolbarBtn(false), color: "var(--text-muted)" }}>Clear</button>
        )}

        <ToolbarDivider />

        <button onClick={() => setShowDrawingTools((v) => !v)} style={toolbarBtn(showDrawingTools || drawingState.activeTool !== "cursor")}>
          <IconPen /> Draw
        </button>
        <button onClick={() => setShowVolume((v) => !v)} style={toolbarBtn(showVolume)}>
          <IconBarChart /> Vol
        </button>
        {chartMode === "crypto" && (
          <button onClick={() => setShowOrderbook((v) => !v)} style={toolbarBtn(showOrderbook)}>
            <IconBook /> Book
          </button>
        )}

        <div style={{ flex: 1 }} />

        {livePrice !== null && (
          <span style={{ color: "var(--accent-green)", fontSize: 14, fontWeight: 600, fontFamily: "monospace", fontVariantNumeric: "tabular-nums" }}>
            {livePrice.toFixed(instrument.includes("JPY") ? 3 : instrument === "XAU_USD" ? 2 : instrument.startsWith("BTC") ? 1 : 5)}
          </span>
        )}
        {analysis && (
          <span style={{ fontSize: 11, color: "var(--text-secondary)" }}>
            <span style={{ color: analysis.direction === "bullish" || analysis.direction === "long" ? "var(--accent-green)" : "var(--accent-red)", fontWeight: 600 }}>
              {analysis.direction.toUpperCase()}
            </span>
            {" · "}{analysis.confluenceZones.length} zones
            {analysis.tradeLevels && ` · R:R 1:${analysis.tradeLevels.rr}`}
          </span>
        )}
        <span style={{ color: "var(--text-muted)", fontSize: 11, fontFamily: "monospace" }}>
          {displayName} · {timeframe}{loading && " · ..."}
        </span>

        <ToolbarDivider />

        <button onClick={() => setShowTradePanel((v) => !v)} style={{ ...toolbarBtn(showTradePanel), color: showTradePanel ? "#22c55e" : undefined }}>Trade</button>
      </div>

      {/* ── Main Content ───────────────────────────────────────── */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>

        {/* Chart + Volume column */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div ref={chartContainerRef} style={{ flex: 1, position: "relative" }}>
            {error && (
              <div style={{
                position: "absolute", top: 16, left: "50%", transform: "translateX(-50%)",
                background: "rgba(239, 83, 80, 0.15)", color: "var(--accent-red)",
                padding: "8px 16px", borderRadius: "var(--radius-xs)", fontSize: 12, zIndex: 10,
                maxWidth: "80%", textAlign: "center",
              }}>
                {error}
              </div>
            )}

            {candles.length > 0 ? (
              <>
                <CandlestickChart
                  candles={candles} instrument={instrument} timeframe={timeframe}
                  livePrice={livePrice} onChartReady={handleChartReady} onRequestMoreData={handleRequestMoreData}
                />
                <AnnotationOverlay
                  chart={chartApiRef.current} series={seriesApiRef.current}
                  analysis={analysis} candles={candles} setups={[]}
                />
                <DrawingCanvas
                  chart={chartApiRef.current} series={seriesApiRef.current}
                  drawings={drawingState.drawings} activeTool={drawingState.activeTool}
                  activeColor={drawingState.activeColor} selectedId={drawingState.selectedId}
                  onAddDrawing={drawingState.addDrawing} onUpdateDrawing={drawingState.updateDrawing}
                  onRemoveDrawing={drawingState.removeDrawing} onSelectDrawing={drawingState.setSelectedId}
                />
              </>
            ) : (
              !loading && !error && (
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: "var(--text-muted)", fontSize: 12 }}>
                  Select an instrument to load chart data
                </div>
              )
            )}

            {/* Floating drawing toolbar */}
            <DrawingToolbar
              visible={showDrawingTools}
              activeTool={drawingState.activeTool} activeColor={drawingState.activeColor}
              canUndo={drawingState.canUndo} canRedo={drawingState.canRedo}
              onToolChange={drawingState.setActiveTool} onColorChange={drawingState.setActiveColor}
              onUndo={drawingState.undo} onRedo={drawingState.redo} onClearAll={drawingState.clearAll}
              onClose={() => setShowDrawingTools(false)}
            />

            {/* Drawing editor popover */}
            {selectedDrawing && editorPos && (
              <DrawingEditor
                drawing={selectedDrawing}
                position={editorPos}
                onUpdate={drawingState.updateDrawing}
                onDelete={drawingState.removeDrawing}
                onClose={() => drawingState.setSelectedId(null)}
              />
            )}
          </div>

          {showVolume && candles.length > 0 && candles.some((c) => c.volume > 0) && (
            <Suspense fallback={null}>
              <VolumePanel candles={candles} mainChart={chartApiRef.current} height={120} />
            </Suspense>
          )}
        </div>

        {/* Orderbook (crypto only) */}
        {showOrderbook && chartMode === "crypto" && (
          <div style={{ width: 300, flexShrink: 0 }}>
            <Orderbook instrument={instrument} />
          </div>
        )}

        {/* Trade Panel */}
        {showTradePanel && (
          <TradePanel instrument={instrument} livePrice={livePrice} onClose={() => setShowTradePanel(false)} />
        )}

      </div>
    </div>
  );
}
