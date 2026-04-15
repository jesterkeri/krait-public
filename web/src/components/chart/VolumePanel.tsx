
import { useEffect, useRef } from "react";
import {
  createChart,
  ColorType,
  type IChartApi,
  type ISeriesApi,
  type HistogramData,
  type Time,
  type LogicalRange,
} from "lightweight-charts";
import type { Candle } from "@/types/chart";

interface Props {
  candles: Candle[];
  mainChart: IChartApi | null;
  height?: number;
}

function toVolumeData(candles: Candle[]): HistogramData<Time>[] {
  return candles.map((c) => ({
    time: (c.timestamp / 1000) as Time,
    value: c.volume,
    color: c.close >= c.open ? "rgba(46, 204, 142, 0.5)" : "rgba(239, 83, 80, 0.5)",
  }));
}

export default function VolumePanel({ candles, mainChart, height = 80 }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Histogram"> | null>(null);

  // Create chart
  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: "#0a0a0a" },
        textColor: "#6b7080",
        attributionLogo: false,
      },
      grid: {
        vertLines: { color: "rgba(255,255,255,0.03)" },
        horzLines: { color: "rgba(255,255,255,0.03)" },
      },
      timeScale: {
        visible: false,
        borderColor: "rgba(255,255,255,0.06)",
      },
      rightPriceScale: {
        borderColor: "rgba(255,255,255,0.06)",
        scaleMargins: { top: 0.2, bottom: 0 },
      },
      crosshair: { mode: 0 },
      width: containerRef.current.clientWidth,
      height,
    });

    const series = chart.addHistogramSeries({
      priceFormat: { type: "volume" },
      priceScaleId: "right",
    });

    chartRef.current = chart;
    seriesRef.current = series;

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        chart.applyOptions({ width: entry.contentRect.width });
      }
    });
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, [height]);

  // Sync time scale with main chart
  useEffect(() => {
    if (!mainChart || !chartRef.current) return;

    const handler = (range: LogicalRange | null) => {
      if (range && chartRef.current) {
        chartRef.current.timeScale().setVisibleLogicalRange(range);
      }
    };

    mainChart.timeScale().subscribeVisibleLogicalRangeChange(handler);
    return () => {
      mainChart.timeScale().unsubscribeVisibleLogicalRangeChange(handler);
    };
  }, [mainChart]);

  // Update data
  useEffect(() => {
    if (!seriesRef.current || candles.length === 0) return;

    const seen = new Set<number>();
    const unique = candles.filter((c) => {
      if (seen.has(c.timestamp)) return false;
      seen.add(c.timestamp);
      return true;
    });
    unique.sort((a, b) => a.timestamp - b.timestamp);

    seriesRef.current.setData(toVolumeData(unique));
  }, [candles]);

  return (
    <div style={{ position: "relative", borderTop: "1px solid var(--border)" }}>
      <span style={{
        position: "absolute", top: 4, left: 8, zIndex: 2,
        color: "var(--text-secondary)", fontSize: 11, fontWeight: 600,
      }}>
        Vol
      </span>
      <div ref={containerRef} style={{ width: "100%", height }} />
    </div>
  );
}
