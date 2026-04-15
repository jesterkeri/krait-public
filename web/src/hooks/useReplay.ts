
import { useState, useRef, useCallback, useEffect } from "react";
import type { Candle } from "@/types/chart";

export interface ReplayState {
  isActive: boolean;
  isSelecting: boolean; // waiting for user to click a start bar
  isPlaying: boolean;
  visibleIndex: number;
  totalBars: number;
  speed: number;
}

const SPEEDS = [
  { label: "0.25x", ms: 2000 },
  { label: "0.5x", ms: 1000 },
  { label: "1x", ms: 500 },
  { label: "2x", ms: 250 },
  { label: "4x", ms: 125 },
];

export { SPEEDS as REPLAY_SPEEDS };

export function useReplay(allCandles: Candle[]) {
  const [isActive, setIsActive] = useState(false);
  const [isSelecting, setIsSelecting] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [visibleIndex, setVisibleIndex] = useState(0);
  const [speedIndex, setSpeedIndex] = useState(2); // default 1x
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const speed = SPEEDS[speedIndex]!.ms;
  const totalBars = allCandles.length;

  // Get the visible candles slice
  const visibleCandles = isActive && !isSelecting
    ? allCandles.slice(0, visibleIndex)
    : allCandles;

  // Enter replay mode — first show all candles, let user pick start point
  const startReplay = useCallback(() => {
    setIsActive(true);
    setIsSelecting(true);
    setIsPlaying(false);
    setVisibleIndex(allCandles.length);
  }, [allCandles.length]);

  // User selected a bar to start replay from
  const selectStartBar = useCallback((barIndex: number) => {
    if (!isSelecting) return;
    setIsSelecting(false);
    setVisibleIndex(Math.max(1, Math.min(barIndex, totalBars)));
  }, [isSelecting, totalBars]);

  // Stop replay mode
  const stopReplay = useCallback(() => {
    setIsActive(false);
    setIsSelecting(false);
    setIsPlaying(false);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  // Step forward one bar
  const stepForward = useCallback(() => {
    setVisibleIndex((prev) => Math.min(prev + 1, totalBars));
  }, [totalBars]);

  // Step back one bar
  const stepBack = useCallback(() => {
    setVisibleIndex((prev) => Math.max(prev - 1, 1));
  }, []);

  // Play / pause
  const togglePlay = useCallback(() => {
    setIsPlaying((prev) => !prev);
  }, []);

  // Reset to the start point
  const reset = useCallback(() => {
    setIsPlaying(false);
    // Re-enter selection mode
    setIsSelecting(true);
    setVisibleIndex(totalBars);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, [totalBars]);

  // Cycle speed
  const cycleSpeed = useCallback(() => {
    setSpeedIndex((prev) => (prev + 1) % SPEEDS.length);
  }, []);

  // Jump to specific position
  const jumpTo = useCallback((index: number) => {
    setVisibleIndex(Math.max(1, Math.min(index, totalBars)));
  }, [totalBars]);

  // Auto-advance when playing
  useEffect(() => {
    if (!isActive || !isPlaying || isSelecting) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    intervalRef.current = setInterval(() => {
      setVisibleIndex((prev) => {
        if (prev >= totalBars) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, speed);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isActive, isPlaying, isSelecting, speed, totalBars]);

  return {
    state: {
      isActive,
      isSelecting,
      isPlaying,
      visibleIndex,
      totalBars,
      speed,
    },
    visibleCandles,
    speedLabel: SPEEDS[speedIndex]!.label,
    startReplay,
    selectStartBar,
    stopReplay,
    stepForward,
    stepBack,
    togglePlay,
    reset,
    cycleSpeed,
    jumpTo,
  };
}
