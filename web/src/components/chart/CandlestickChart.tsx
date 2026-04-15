import { lazy, Suspense } from "react";
import type { IChartApi, ISeriesApi } from "lightweight-charts";
import type { Candle } from "@/types/chart";

const ChartInner = lazy(() => import("./ChartInner"));

interface Props {
  candles: Candle[];
  instrument: string;
  timeframe: string;
  livePrice?: number | null;
  height?: number;
  replayMode?: boolean;
  onChartReady?: (chart: IChartApi, series: ISeriesApi<"Candlestick">) => void;
  onRequestMoreData?: () => void;
  onBarClick?: (barIndex: number) => void;
}

export function CandlestickChart({ candles, instrument, timeframe, livePrice, height, replayMode, onChartReady, onRequestMoreData, onBarClick }: Props) {
  return (
    <Suspense fallback={<div style={{ height: height ?? "100%", background: "#0a0a0a" }} />}>
      <ChartInner
        candles={candles}
        instrument={instrument}
        timeframe={timeframe}
        livePrice={livePrice}
        height={height}
        replayMode={replayMode}
        onChartReady={onChartReady}
        onRequestMoreData={onRequestMoreData}
        onBarClick={onBarClick}
      />
    </Suspense>
  );
}
