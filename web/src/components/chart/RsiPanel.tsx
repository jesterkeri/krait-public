
import { useEffect, useRef } from "react";
import {
  createChart,
  ColorType,
  type IChartApi,
  type ISeriesApi,
  type LineData,
  type Time,
  type LogicalRange,
  LineStyle,
} from "lightweight-charts";
import type { Candle } from "@/types/chart";
import { calcRSI } from "@/lib/indicators";

interface Props {
  candles: Candle[];
  mainChart: IChartApi | null;
  height?: number;
}

function toRsiData(candles: Candle[]): LineData<Time>[] {
  const closes = candles.map((c) => c.close);
  const rsi = calcRSI(closes, 14);

  return candles
    .map((c, i) => ({
      time: (c.timestamp / 1000) as Time,
      value: rsi[i]!,
    }))
    .filter((d) => !isNaN(d.value));
}

export default function RsiPanel({ candles, mainChart, height = 80 }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Line"> | null>(null);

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
        scaleMargins: { top: 0.05, bottom: 0.05 },
      },
      crosshair: { mode: 0 },
      width: containerRef.current.clientWidth,
      height,
    });

    const series = chart.addLineSeries({
      color: "#7b61ff",
      lineWidth: 1,
      priceFormat: { type: "price", precision: 0, minMove: 1 },
    });

    // Overbought / oversold lines
    series.createPriceLine({
      price: 70,
      color: "rgba(239, 83, 80, 0.4)",
      lineWidth: 1,
      lineStyle: LineStyle.Dashed,
      axisLabelVisible: true,
      title: "",
    });
    series.createPriceLine({
      price: 30,
      color: "rgba(46, 204, 142, 0.4)",
      lineWidth: 1,
      lineStyle: LineStyle.Dashed,
      axisLabelVisible: true,
      title: "",
    });
    // Midline
    series.createPriceLine({
      price: 50,
      color: "rgba(107, 112, 128, 0.2)",
      lineWidth: 1,
      lineStyle: LineStyle.Dotted,
      axisLabelVisible: false,
      title: "",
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

    seriesRef.current.setData(toRsiData(unique));
  }, [candles]);

  return (
    <div style={{ position: "relative", borderTop: "1px solid var(--border)" }}>
      <span style={{
        position: "absolute", top: 4, left: 8, zIndex: 2,
        color: "#7b61ff", fontSize: 11, fontWeight: 600,
      }}>
        RSI (14)
      </span>
      <div ref={containerRef} style={{ width: "100%", height }} />
    </div>
  );
}
