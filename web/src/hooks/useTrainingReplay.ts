
import { useState, useRef, useEffect, useCallback } from "react";
import { analyzeChart } from "@/lib/api";
import type { Candle, AnalyzeResponse } from "@/types/chart";

/** A detected setup being tracked during training replay */
export interface TrackedSetup {
  id: string;
  barIndex: number;
  timestamp: number;
  direction: "bullish" | "bearish" | "long" | "short";
  grade: string;
  signalCount: number;
  entry: number;
  sl: number;
  tp: number;
  rr: number;
  /**
   * Trade lifecycle:
   * "pending"  — entry/SL/TP drawn, waiting for price to touch entry
   * "active"   — entry was triggered, tracking price toward SL or TP
   * "win"      — TP was hit
   * "loss"     — SL was hit
   * "expired"  — price never reached entry within expiry window
   */
  status: "pending" | "active" | "win" | "loss" | "expired";
  /** Bar index where a candle first touched the entry price (trade activated) */
  activationBar?: number;
  /** Bar index where SL or TP was hit */
  outcomeBar?: number;
  pnlPips?: number;
  /** Close prices from activation bar to outcome/current — for drawing trace line */
  pricePath?: Array<{ barIndex: number; price: number }>;
  /** Whether SL has been moved to breakeven */
  beActive?: boolean;
  /** Current effective SL (may be moved to BE) */
  currentSl?: number;
  /** Reason for cancellation/invalidation */
  cancelReason?: string;
  // Legacy compat
  outcome: "win" | "loss" | null;
}

export interface TrainingReplayState {
  /** Whether training replay analysis is active */
  isActive: boolean;
  /** All detected setups */
  setups: TrackedSetup[];
  /** Currently active (unresolved) setups */
  activeSetups: TrackedSetup[];
  /** Latest analysis result (for drawing on chart) */
  currentAnalysis: AnalyzeResponse | null;
  /** Stats */
  wins: number;
  losses: number;
  totalSetups: number;
  /** Is analysis running right now */
  analyzing: boolean;
  /** Last analyzed bar index */
  lastAnalyzedBar: number;
}

const ANALYZE_EVERY_N_BARS = 5; // Run analysis every 5 bars for balance of speed vs coverage
const MIN_CANDLES_FOR_ANALYSIS = 50;

export function useTrainingReplay(
  instrument: string,
  timeframe: string,
  visibleCandles: Candle[],
  replayActive: boolean,
  replaySelecting: boolean,
  visibleIndex: number,
) {
  const [isActive, setIsActive] = useState(false);
  const [setups, setSetups] = useState<TrackedSetup[]>([]);
  const [currentAnalysis, setCurrentAnalysis] = useState<AnalyzeResponse | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [lastAnalyzedBar, setLastAnalyzedBar] = useState(0);

  const setupIdCounter = useRef(0);
  const analyzingRef = useRef(false);
  const setupsRef = useRef(setups);
  setupsRef.current = setups;

  // Derived stats
  const activeSetups = setups.filter((s) => s.status === "pending" || s.status === "active");
  const wins = setups.filter((s) => s.status === "win").length;
  const losses = setups.filter((s) => s.status === "loss").length;

  /** Start training replay mode */
  const start = useCallback(() => {
    setIsActive(true);
    setSetups([]);
    setCurrentAnalysis(null);
    setLastAnalyzedBar(0);
    setupIdCounter.current = 0;
  }, []);

  /** Stop training replay mode */
  const stop = useCallback(() => {
    setIsActive(false);
    setCurrentAnalysis(null);
  }, []);

  /** Reset all data */
  const reset = useCallback(() => {
    setSetups([]);
    setCurrentAnalysis(null);
    setLastAnalyzedBar(0);
    setupIdCounter.current = 0;
  }, []);

  // Trade management constants
  const EXPIRY_BARS = 60;          // Cancel pending if entry not triggered within 60 bars
  const MAX_CONCURRENT = 3;        // Max pending + active trades at once
  const BE_STRUCTURE_MIN_RR = 1.0; // Start looking for structure-confirmed BE at 1R
  const FORCE_BE_RR = 2.0;         // Force breakeven at 2R regardless (no structure needed)
  const DISPLACEMENT_ATR_MULT = 1.5; // Cancel pending if candle body > 1.5x ATR moves against it

  /**
   * Check if recent candles show confirming structure for BE move.
   * Looks back N candles from current position for:
   * - BOS: higher high (bullish) or lower low (bearish) relative to recent swings
   * - Displacement: large-body candle in trade direction (body > 1x stop distance)
   * - FVG: gap between candle [i-2].high/low and candle [i].low/high in trade direction
   */
  function hasConfirmingStructure(
    candles: Candle[],
    fromIdx: number,
    dir: "long" | "short",
    stopDist: number,
  ): boolean {
    const lookback = 10; // Check last 10 candles
    const start = Math.max(0, fromIdx - lookback);

    for (let i = start; i <= fromIdx && i < candles.length; i++) {
      const c = candles[i];

      // Displacement candle in trade direction (strong move confirming continuation)
      const body = Math.abs(c.close - c.open);
      if (body > stopDist * 0.8) {
        if (dir === "long" && c.close > c.open) return true;  // bullish displacement
        if (dir === "short" && c.close < c.open) return true;  // bearish displacement
      }

      // BOS check: new high (bullish) or new low (bearish) relative to prior candles
      if (i >= start + 2) {
        const priorHigh = Math.max(...candles.slice(start, i).map(cc => cc.high));
        const priorLow = Math.min(...candles.slice(start, i).map(cc => cc.low));
        if (dir === "long" && c.high > priorHigh) return true;   // broke above recent high
        if (dir === "short" && c.low < priorLow) return true;    // broke below recent low
      }

      // FVG check (3-candle gap)
      if (i >= 2) {
        const c0 = candles[i - 2];
        const c2 = candles[i];
        if (dir === "long" && c2.low > c0.high) return true;    // bullish FVG
        if (dir === "short" && c2.high < c0.low) return true;   // bearish FVG
      }
    }

    return false;
  }

  // Trade lifecycle: pending → active → win/loss (with BE, invalidation, conflict checks)

  useEffect(() => {
    if (!replayActive || replaySelecting || visibleCandles.length === 0) return;
    if (setupsRef.current.length === 0) return;

    setSetups((prev) => {
      // Count current active/pending for max concurrent check
      const activePendingCount = prev.filter(s => s.status === "pending" || s.status === "active").length;

      return prev.map((setup) => {
        // Already resolved — skip
        if (setup.status === "win" || setup.status === "loss" || setup.status === "expired") return setup;

        const dir = setup.direction === "bullish" || setup.direction === "long" ? "long" : "short";
        const effectiveSl = setup.currentSl ?? setup.sl;
        const stopDist = Math.abs(setup.entry - setup.sl);

        // --- PENDING: check invalidation conditions, then entry trigger ---
        if (setup.status === "pending") {
          for (let i = setup.barIndex + 1; i < visibleCandles.length; i++) {
            const c = visibleCandles[i];
            if (!c) continue;

            // (4) Invalidate on displacement candle against trade direction
            // Large candle body moving against the trade = price will blast through entry
            const bodySize = Math.abs(c.close - c.open);
            const atrEstimate = stopDist; // rough ATR proxy from stop distance
            if (bodySize > atrEstimate * DISPLACEMENT_ATR_MULT) {
              const isBearishCandle = c.close < c.open;
              const isBullishCandle = c.close > c.open;
              if (dir === "long" && isBearishCandle) {
                return { ...setup, status: "expired" as const, outcome: null, cancelReason: "Displacement candle against trade" };
              }
              if (dir === "short" && isBullishCandle) {
                return { ...setup, status: "expired" as const, outcome: null, cancelReason: "Displacement candle against trade" };
              }
            }

            // (5) Invalidate if price moves past SL before entry is triggered
            // This means market structure has shifted completely against the setup
            if (dir === "long" && c.close < setup.sl) {
              return { ...setup, status: "expired" as const, outcome: null, cancelReason: "Price broke past SL before entry" };
            }
            if (dir === "short" && c.close > setup.sl) {
              return { ...setup, status: "expired" as const, outcome: null, cancelReason: "Price broke past SL before entry" };
            }

            // Check entry trigger
            const entryHit = c.low <= setup.entry && c.high >= setup.entry;

            if (entryHit) {
              // Rushing liquidity check: look at the last 2 candles BEFORE entry candle.
              // If either is a displacement candle rushing TOWARD the entry, cancel —
              // too much momentum will blast through entry and run to SL.
              // If displacement is 3+ candles back, liquidity has died down — let it play.
              let rushingLiquidity = false;
              for (let k = Math.max(setup.barIndex + 1, i - 2); k < i; k++) {
                const prevC = visibleCandles[k];
                if (!prevC) continue;
                const prevBody = Math.abs(prevC.close - prevC.open);
                if (prevBody > stopDist * DISPLACEMENT_ATR_MULT) {
                  // Large candle — check if it's rushing toward our entry
                  const rushingToward = dir === "long"
                    ? prevC.close < prevC.open  // bearish displacement rushing down toward buy entry
                    : prevC.close > prevC.open; // bullish displacement rushing up toward sell entry
                  if (rushingToward) {
                    rushingLiquidity = true;
                    break;
                  }
                }
              }
              if (rushingLiquidity) {
                return { ...setup, status: "expired" as const, outcome: null, cancelReason: "Rushing liquidity before entry" };
              }
              const path: Array<{ barIndex: number; price: number }> = [
                { barIndex: i, price: setup.entry },
              ];
              let currentSl = setup.sl;
              let beActive = false;

              // Scan forward from activation
              for (let j = i; j < visibleCandles.length; j++) {
                const cc = visibleCandles[j];
                if (!cc) continue;
                if (j > i) path.push({ barIndex: j, price: cc.close });

                // (1) Breakeven logic
                if (!beActive && stopDist > 0) {
                  const maxFav = dir === "long" ? cc.high : cc.low;
                  const currentRR = dir === "long"
                    ? (maxFav - setup.entry) / stopDist
                    : (setup.entry - maxFav) / stopDist;

                  // IMPORTANT: Don't set BE on a candle that also hits the current SL.
                  // With OHLC data we can't know which happened first, so conservatively
                  // assume SL was hit before BE could activate.
                  const slAlsoHitThisCandle = dir === "long"
                    ? cc.low <= currentSl
                    : cc.high >= currentSl;

                  if (!slAlsoHitThisCandle) {
                    if (currentRR >= FORCE_BE_RR) {
                      // 2R+ — force BE regardless of structure
                      beActive = true;
                      currentSl = setup.entry;
                    } else if (currentRR >= BE_STRUCTURE_MIN_RR) {
                      // 1R+ — only move to BE if confirming structure exists
                      if (hasConfirmingStructure(visibleCandles, j, dir, stopDist)) {
                        beActive = true;
                        currentSl = setup.entry;
                      }
                    }
                  }
                }

                // Check SL (using current effective SL which may be at BE)
                if (dir === "long") {
                  if (cc.low <= currentSl) {
                    const pnl = currentSl - setup.entry;
                    const isBreakeven = beActive && Math.abs(pnl) < stopDist * 0.1;
                    return {
                      ...setup,
                      status: isBreakeven ? "expired" as const : "loss" as const,
                      outcome: isBreakeven ? null : "loss" as const,
                      activationBar: i, outcomeBar: j,
                      pnlPips: pnl, pricePath: path,
                      beActive, currentSl,
                      cancelReason: isBreakeven ? "Breakeven exit" : undefined,
                    };
                  }
                  if (cc.high >= setup.tp) {
                    return { ...setup, status: "win", outcome: "win", activationBar: i, outcomeBar: j, pnlPips: setup.tp - setup.entry, pricePath: path, beActive, currentSl };
                  }
                } else {
                  if (cc.high >= currentSl) {
                    const pnl = setup.entry - currentSl;
                    const isBreakeven = beActive && Math.abs(pnl) < stopDist * 0.1;
                    return {
                      ...setup,
                      status: isBreakeven ? "expired" as const : "loss" as const,
                      outcome: isBreakeven ? null : "loss" as const,
                      activationBar: i, outcomeBar: j,
                      pnlPips: pnl, pricePath: path,
                      beActive, currentSl,
                      cancelReason: isBreakeven ? "Breakeven exit" : undefined,
                    };
                  }
                  if (cc.low <= setup.tp) {
                    return { ...setup, status: "win", outcome: "win", activationBar: i, outcomeBar: j, pnlPips: setup.entry - setup.tp, pricePath: path, beActive, currentSl };
                  }
                }
              }

              return { ...setup, status: "active" as const, outcome: null, activationBar: i, pricePath: path, beActive, currentSl };
            }

            // Expire if entry not triggered within EXPIRY_BARS
            if (i - setup.barIndex >= EXPIRY_BARS) {
              return { ...setup, status: "expired" as const, outcome: null, cancelReason: "Entry not triggered" };
            }
          }
          return setup;
        }

        // --- ACTIVE: check BE progression, SL/TP ---
        if (setup.status === "active") {
          const path = [...(setup.pricePath ?? [])];
          const lastPathBar = path.length > 0 ? path[path.length - 1].barIndex : (setup.activationBar ?? setup.barIndex);
          let currentSl = setup.currentSl ?? setup.sl;
          let beActive = setup.beActive ?? false;

          for (let i = lastPathBar + 1; i < visibleCandles.length; i++) {
            const c = visibleCandles[i];
            if (!c) continue;
            path.push({ barIndex: i, price: c.close });

            // (1) Breakeven progression
            if (!beActive && stopDist > 0) {
              const maxFav = dir === "long" ? c.high : c.low;
              const currentRR = dir === "long"
                ? (maxFav - setup.entry) / stopDist
                : (setup.entry - maxFav) / stopDist;

              if (currentRR >= BE_STRUCTURE_MIN_RR) {
                beActive = true;
                currentSl = setup.entry;
              }
            }

            // Check SL (with BE)
            if (dir === "long") {
              if (c.low <= currentSl) {
                const pnl = currentSl - setup.entry;
                const isBreakeven = beActive && Math.abs(pnl) < stopDist * 0.1;
                return {
                  ...setup,
                  status: isBreakeven ? "expired" as const : "loss" as const,
                  outcome: isBreakeven ? null : "loss" as const,
                  outcomeBar: i, pnlPips: pnl, pricePath: path, beActive, currentSl,
                  cancelReason: isBreakeven ? "Breakeven exit" : undefined,
                };
              }
              if (c.high >= setup.tp) {
                return { ...setup, status: "win", outcome: "win", outcomeBar: i, pnlPips: setup.tp - setup.entry, pricePath: path, beActive, currentSl };
              }
            } else {
              if (c.high >= currentSl) {
                const pnl = setup.entry - currentSl;
                const isBreakeven = beActive && Math.abs(pnl) < stopDist * 0.1;
                return {
                  ...setup,
                  status: isBreakeven ? "expired" as const : "loss" as const,
                  outcome: isBreakeven ? null : "loss" as const,
                  outcomeBar: i, pnlPips: pnl, pricePath: path, beActive, currentSl,
                  cancelReason: isBreakeven ? "Breakeven exit" : undefined,
                };
              }
              if (c.low <= setup.tp) {
                return { ...setup, status: "win", outcome: "win", outcomeBar: i, pnlPips: setup.entry - setup.tp, pricePath: path, beActive, currentSl };
              }
            }
          }

          return { ...setup, pricePath: path, beActive, currentSl };
        }

        return setup;
      });
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps -- setups accessed via setSetups(prev =>), not read directly
  }, [replayActive, replaySelecting, visibleCandles, visibleIndex]);

  // Run analysis every N bars
  useEffect(() => {
    if (!isActive || !replayActive || replaySelecting) return;
    if (visibleCandles.length < MIN_CANDLES_FOR_ANALYSIS) return;
    if (visibleIndex - lastAnalyzedBar < ANALYZE_EVERY_N_BARS) return;
    if (analyzingRef.current) return;

    analyzingRef.current = true;
    setAnalyzing(true);

    analyzeChart(instrument, timeframe, visibleCandles)
      .then((result) => {
        setCurrentAnalysis(result);
        setLastAnalyzedBar(visibleIndex);

        // Check if we found a new A/A+ setup
        if (result.tradeLevels && result.confluenceZones.length > 0) {
          const bestZone = result.confluenceZones[0]; // already filtered to A/A+ by API
          if (bestZone) {
            const newSetup: TrackedSetup = {
              id: `setup_${++setupIdCounter.current}`,
              barIndex: visibleIndex,
              timestamp: visibleCandles[visibleCandles.length - 1]!.timestamp,
              direction: result.direction,
              grade: bestZone.grade,
              signalCount: bestZone.signalCount,
              entry: result.tradeLevels.entry,
              sl: result.tradeLevels.sl,
              tp: result.tradeLevels.tp,
              rr: result.tradeLevels.rr,
              status: "pending",
              outcome: null,
            };

            // Trade management filters before adding
            setSetups((prev) => {
              const openSetups = prev.filter(s => s.status === "pending" || s.status === "active");

              // (2) Max concurrent trades
              if (openSetups.length >= MAX_CONCURRENT) return prev;

              // Duplicate check (within 0.1% of existing entry)
              const isDuplicate = openSetups.some(
                (s) =>
                  s.direction === newSetup.direction &&
                  Math.abs(s.entry - newSetup.entry) / s.entry < 0.001,
              );
              if (isDuplicate) return prev;

              // (3) Conflicting trade filter — don't take opposite direction
              // if there's already an active trade in a similar price range
              const hasConflict = openSetups.some((s) => {
                const sDir = s.direction === "bullish" || s.direction === "long" ? "long" : "short";
                const newDir = newSetup.direction === "bullish" || newSetup.direction === "long" ? "long" : "short";
                if (sDir === newDir) return false; // same direction = not a conflict
                // Opposite direction within overlapping SL/TP range = conflict
                const sRange = Math.max(s.tp, s.sl) - Math.min(s.tp, s.sl);
                const overlap = Math.abs(s.entry - newSetup.entry) < sRange;
                return overlap;
              });
              if (hasConflict) return prev;

              return [...prev, newSetup];
            });
          }
        }
      })
      .catch(() => {
        // Analysis failed — skip this bar
      })
      .finally(() => {
        analyzingRef.current = false;
        setAnalyzing(false);
      });
  }, [isActive, replayActive, replaySelecting, visibleCandles, visibleIndex, lastAnalyzedBar, instrument, timeframe]);

  /** Manually log a user trade (for Manual mode) */
  const logManualTrade = useCallback((
    direction: "long" | "short",
    entry: number,
    sl: number,
    tp: number,
  ) => {
    const lastCandle = visibleCandles[visibleCandles.length - 1];
    if (!lastCandle) return;

    const rr = Math.abs(tp - entry) / Math.abs(entry - sl);
    const newSetup: TrackedSetup = {
      id: `manual_${++setupIdCounter.current}`,
      barIndex: visibleIndex,
      timestamp: lastCandle.timestamp,
      direction: direction === "long" ? "bullish" : "bearish",
      grade: "USER",
      signalCount: 0,
      entry,
      sl,
      tp,
      rr,
      status: "pending",
      outcome: null,
    };

    setSetups((prev) => [...prev, newSetup]);
  }, [visibleCandles, visibleIndex]);

  return {
    state: {
      isActive,
      setups,
      activeSetups,
      currentAnalysis,
      wins,
      losses,
      totalSetups: setups.length,
      analyzing,
      lastAnalyzedBar,
    } as TrainingReplayState,
    start,
    stop,
    reset,
    logManualTrade,
  };
}
