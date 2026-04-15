
import { useEffect, useRef, useCallback } from "react";
import {
  createChart,
  CrosshairMode,
  ColorType,
  type IChartApi,
  type ISeriesApi,
  type CandlestickData,
  type Time,
} from "lightweight-charts";
import type { Candle } from "@/types/chart";

interface Props {
  candles: Candle[];
  instrument: string;
  timeframe: string;
  width?: number;
  height?: number;
  livePrice?: number | null;
  /** When true, chart won't auto-fit on every candle update (replay mode) */
  replayMode?: boolean;
  onChartReady?: (chart: IChartApi, series: ISeriesApi<"Candlestick">) => void;
  onRequestMoreData?: () => void;
  onBarClick?: (barIndex: number) => void;
}

/**
 * Get pip-based price formatting for an instrument.
 *
 * TradingView shows prices in pip increments:
 *   EUR/USD: 1.15420 (5 decimals — pip = 0.0001, pipette = 0.00001)
 *   USD/JPY: 149.123 (3 decimals — pip = 0.01, pipette = 0.001)
 *   XAU/USD: 3045.50 (2 decimals — pip = 0.10)
 *
 * The minMove controls the smallest price increment the chart recognizes.
 * Setting it to the pipette value makes the axis tick in pipette steps.
 */
function getInstrumentFormat(instrument: string): {
  precision: number;
  minMove: number;
} {
  // JPY pairs: pip = 0.01, pipette = 0.001
  if (instrument.includes("JPY"))
    return { precision: 3, minMove: 0.001 };

  // Gold: pip = 0.10, show 2 decimals
  if (instrument === "XAU_USD")
    return { precision: 2, minMove: 0.01 };

  // Silver: pip = 0.001, pipette = 0.0001
  if (instrument === "XAG_USD")
    return { precision: 4, minMove: 0.0001 };

  // Indices: whole number pips
  if (["NAS100", "US30", "SPX500"].includes(instrument))
    return { precision: 1, minMove: 0.1 };

  // BTC: moves in $1 increments
  if (instrument.startsWith("BTC"))
    return { precision: 1, minMove: 0.1 };

  // ETH: moves in $0.01
  if (instrument.startsWith("ETH"))
    return { precision: 2, minMove: 0.01 };

  // Other crypto perps
  if (instrument.endsWith("-PERP"))
    return { precision: 2, minMove: 0.01 };

  // Other crypto spot (SOL, SUI, etc.)
  if (["SOL_USD", "SUI_USD", "BNB_USD", "XRP_USD", "ADA_USD",
       "AVAX_USD", "LINK_USD", "DOGE_USD", "DOT_USD"].includes(instrument))
    return { precision: 4, minMove: 0.0001 };

  // Forex majors: pip = 0.0001, pipette = 0.00001
  return { precision: 5, minMove: 0.00001 };
}

function toChartData(candles: Candle[]): CandlestickData<Time>[] {
  return candles.map((c) => ({
    time: (c.timestamp / 1000) as Time,
    open: c.open,
    high: c.high,
    low: c.low,
    close: c.close,
  }));
}

/** Get the candle period duration in seconds for a given timeframe */
function getTimeframeSec(tf: string): number {
  switch (tf) {
    case "M1": return 60;
    case "M5": return 300;
    case "M15": return 900;
    case "M30": return 1800;
    case "H1": return 3600;
    case "H4": return 14400;
    case "D1": return 86400;
    case "W1": return 604800;
    default: return 3600;
  }
}

export default function ChartInner({ candles, instrument, timeframe, livePrice, height, replayMode, onChartReady, onRequestMoreData, onBarClick }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);

  // Use refs so handlers always call the latest callback
  const onRequestMoreDataRef = useRef(onRequestMoreData);
  onRequestMoreDataRef.current = onRequestMoreData;
  const onBarClickRef = useRef(onBarClick);
  onBarClickRef.current = onBarClick;

  // Initialize chart
  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: "#0a0a0a" },
        textColor: "#6b7080",
      },
      grid: {
        vertLines: { color: "rgba(255,255,255,0.03)" },
        horzLines: { color: "rgba(255,255,255,0.03)" },
      },
      crosshair: { mode: CrosshairMode.Normal },
      timeScale: {
        timeVisible: true,
        borderColor: "rgba(255,255,255,0.06)",
        rightOffset: replayMode ? 20 : 5,
      },
      rightPriceScale: {
        borderColor: "rgba(255,255,255,0.06)",
        scaleMargins: { top: 0.1, bottom: 0.1 },
        entireTextOnly: true,
      },
      width: containerRef.current.clientWidth,
      height: height ?? containerRef.current.clientHeight,
    });

    const { precision, minMove } = getInstrumentFormat(instrument);

    const series = chart.addCandlestickSeries({
      upColor: "#26a69a",
      downColor: "#ef5350",
      borderUpColor: "#26a69a",
      borderDownColor: "#ef5350",
      wickUpColor: "#26a69a",
      wickDownColor: "#ef5350",
      priceFormat: {
        type: "price",
        precision,
        minMove,
      },
    });

    chartRef.current = chart;
    seriesRef.current = series;
    onChartReady?.(chart, series);

    // Bar click handler — used for replay start point selection
    chart.subscribeClick((param) => {
      if (onBarClickRef.current && param.time) {
        // Find the index of the clicked bar in the candles array
        const clickedTime = (param.time as number) * 1000;
        // We'll pass the logical index — the parent will match by time
        const logicalPoint = param.logical;
        if (logicalPoint !== undefined && logicalPoint !== null) {
          onBarClickRef.current(logicalPoint);
        }
      }
    });

    // Lazy load: detect when user scrolls to the left edge
    const rangeHandler = (range: { from: number; to: number } | null) => {
      if (range && range.from < 5) {
        onRequestMoreDataRef.current?.();
      }
    };
    chart.timeScale().subscribeVisibleLogicalRangeChange(rangeHandler);

    // Resize handler
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: w } = entry.contentRect;
        chart.applyOptions({ width: w });
      }
    });
    ro.observe(containerRef.current);

    return () => {
      chart.timeScale().unsubscribeVisibleLogicalRangeChange(rangeHandler);
      ro.disconnect();
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, [height, instrument]);

  // Track previous candle count to detect prepend vs initial load
  const prevCandleCountRef = useRef(0);

  // Update data when candles change
  useEffect(() => {
    if (!seriesRef.current || candles.length === 0) return;

    // Deduplicate by timestamp and sort ascending
    const seen = new Set<number>();
    const unique = candles.filter((c) => {
      const key = c.timestamp;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    unique.sort((a, b) => a.timestamp - b.timestamp);

    const data = toChartData(unique);
    seriesRef.current.setData(data);

    // Only fitContent on initial load, not when prepending or during replay
    const isPrepend = prevCandleCountRef.current > 0 && candles.length > prevCandleCountRef.current;
    if (!isPrepend && !replayMode) {
      chartRef.current?.timeScale().fitContent();
    } else if (replayMode && prevCandleCountRef.current === 0) {
      // First replay load — fit once then let user zoom/scroll freely
      chartRef.current?.timeScale().fitContent();
    } else if (replayMode) {
      // Replay step — DON'T auto-scroll. Let the user control the view.
      // Only scroll if the latest candle is off-screen to the right.
      const vr = chartRef.current?.timeScale().getVisibleLogicalRange();
      if (vr && candles.length > 0) {
        const logicalEnd = candles.length - 1;
        if (logicalEnd > vr.to + 5) {
          // User hasn't scrolled away — gently keep up
          chartRef.current?.timeScale().scrollToPosition(5, false);
        }
      }
    }
    prevCandleCountRef.current = candles.length;
  }, [candles]);

  // Track the live candle state so we can update high/low correctly
  const liveCandleRef = useRef<{ time: number; open: number; high: number; low: number } | null>(null);

  // Live price tick — update current candle or create new one
  useEffect(() => {
    if (!seriesRef.current || !livePrice || candles.length === 0) return;

    const periodSec = getTimeframeSec(timeframe);
    const now = Math.floor(Date.now() / 1000);
    const currentCandleTime = Math.floor(now / periodSec) * periodSec;
    const lastCandle = candles[candles.length - 1]!;
    const lastCandleTime = Math.floor(lastCandle.timestamp / 1000);

    // Use the later of currentCandleTime and lastCandleTime to avoid "update oldest data" error
    const updateTime = Math.max(currentCandleTime, lastCandleTime);

    if (updateTime === lastCandleTime) {
      // Update the last existing candle
      seriesRef.current.update({
        time: updateTime as Time,
        open: lastCandle.open,
        high: Math.max(lastCandle.high, livePrice),
        low: Math.min(lastCandle.low, livePrice),
        close: livePrice,
      });
    } else {
      // New candle period
      if (!liveCandleRef.current || liveCandleRef.current.time !== updateTime) {
        // First tick of new candle
        liveCandleRef.current = { time: updateTime, open: livePrice, high: livePrice, low: livePrice };
      } else {
        // Subsequent ticks — track high/low
        liveCandleRef.current.high = Math.max(liveCandleRef.current.high, livePrice);
        liveCandleRef.current.low = Math.min(liveCandleRef.current.low, livePrice);
      }

      seriesRef.current.update({
        time: updateTime as Time,
        open: liveCandleRef.current.open,
        high: liveCandleRef.current.high,
        low: liveCandleRef.current.low,
        close: livePrice,
      });
    }
  }, [livePrice, candles, timeframe]);

  return (
    <div
      ref={containerRef}
      style={{
        width: "100%",
        height: height ?? "100%",
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
      }}
    />
  );
}
