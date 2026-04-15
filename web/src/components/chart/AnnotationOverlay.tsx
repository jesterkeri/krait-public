
import { useEffect, useRef } from "react";
import type { IChartApi, ISeriesApi } from "lightweight-charts";
import type { AnalyzeResponse, Candle } from "@/types/chart";
import type { TrackedSetup } from "@/hooks/useTrainingReplay";

interface Props {
  chart: IChartApi | null;
  series: ISeriesApi<"Candlestick"> | null;
  analysis: AnalyzeResponse | null;
  candles: Candle[];
  setups?: TrackedSetup[];
}

/**
 * Canvas overlay that draws time-bounded ICT annotations on the chart.
 *
 * Follows the chart-viewer.ts pattern:
 * - OBs/FVGs/Breakers drawn as bounded rectangles (start candle → +N candles)
 * - R:R zone is ~80px wide starting at entry time
 * - BOS labels at specific candle positions
 * - Structure breaks as horizontal dashed lines between swing and break candle
 */
export function AnnotationOverlay({ chart, series, analysis, candles, setups }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!chart || !series || !analysis || !canvasRef.current || candles.length === 0) return;

    const canvas = canvasRef.current;

    function draw() {
      if (!chart || !series || !analysis || candles.length === 0) return;

      const container = canvas.parentElement;
      if (!container) return;

      const rect = container.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      canvas.style.width = rect.width + "px";
      canvas.style.height = rect.height + "px";

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, rect.width, rect.height);

      const ts = chart.timeScale();
      const ict = analysis.analysis?.ict as IctData | undefined;

      // Coordinate helpers
      function tx(timestampMs: number): number {
        const c = ts.timeToCoordinate(timestampMs / 1000 as any);
        return c !== null ? c : -999;
      }
      function py(price: number): number {
        const c = series!.priceToCoordinate(price);
        return c !== null ? c : -999;
      }
      function candleTime(index: number): number {
        const idx = Math.max(0, Math.min(index, candles.length - 1));
        return candles[idx].timestamp;
      }

      // Helper: draw a filled zone rectangle with optional label and midline
      function drawZone(
        x1: number, w: number, high: number, low: number,
        fill: string, stroke: string, label?: string, labelColor?: string,
        midPrice?: number, midStroke?: string,
      ) {
        if (!ctx) return;
        const y1 = py(high);
        const y2 = py(low);
        if (x1 < -100 || y1 < -100) return;
        const h = Math.max(Math.abs(y2 - y1), 2);
        const top = Math.min(y1, y2);
        ctx.fillStyle = fill;
        ctx.fillRect(x1, top, w, h);
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1;
        ctx.strokeRect(x1, top, w, h);
        if (midPrice != null && midStroke) {
          const yMid = py(midPrice);
          if (yMid > -100) {
            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = midStroke;
            ctx.beginPath();
            ctx.moveTo(x1, yMid);
            ctx.lineTo(x1 + w, yMid);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
        if (label && labelColor) {
          ctx.font = "10px -apple-system, Inter, sans-serif";
          ctx.fillStyle = labelColor;
          ctx.textAlign = "left";
          ctx.fillText(label, x1 + 4, top + 12);
        }
      }

      // Helper: check if any candle after index closed through a price level
      function wasInvalidated(index: number, type: "bullish" | "bearish", high: number, low: number): boolean {
        for (let i = Math.max(0, index) + 1; i < candles.length; i++) {
          // Bullish zone invalidated if a candle closes below its low
          if (type === "bullish" && candles[i].close < low) return true;
          // Bearish zone invalidated if a candle closes above its high
          if (type === "bearish" && candles[i].close > high) return true;
        }
        return false;
      }

      // Helper: check if FVG has been filled (price traded through the entire gap)
      function wasFvgFilled(index: number, type: "bullish" | "bearish", high: number, low: number): boolean {
        for (let i = Math.max(0, index) + 1; i < candles.length; i++) {
          // Bullish FVG filled when price drops below its low
          if (type === "bullish" && candles[i].low <= low) return true;
          // Bearish FVG filled when price rises above its high
          if (type === "bearish" && candles[i].high >= high) return true;
        }
        return false;
      }

      // =========================================================
      // 0a. Premium / Discount Zones — full width bands (hidden when trade is active)
      // =========================================================
      const hasActiveTrade = setups?.some(s => s.status === "active") ?? false;
      const structure = analysis.analysis?.structure as StructureData | undefined;
      if (!hasActiveTrade && structure?.swingPoints && structure.swingPoints.length >= 2) {
        const highs = structure.swingPoints.filter((sp: any) => sp.type === "high").map((sp: any) => sp.price);
        const lows = structure.swingPoints.filter((sp: any) => sp.type === "low").map((sp: any) => sp.price);
        if (highs.length > 0 && lows.length > 0) {
          // Use most recent swing high + low only (current trading range)
          const rangeHigh = highs[highs.length - 1];
          const rangeLow = lows[lows.length - 1];
          const equilibrium = (rangeHigh + rangeLow) / 2;

          const eqY = py(equilibrium);
          const highY = py(rangeHigh);
          const lowY = py(rangeLow);

          // Premium band (faint white)
          if (highY > -100 && eqY > -100) {
            const top = Math.min(highY, eqY);
            const h = Math.abs(eqY - highY);
            ctx.fillStyle = "rgba(255, 255, 255, 0.03)";
            ctx.fillRect(0, top, rect.width, h);
          }

          // Discount band (faint yellow)
          if (lowY > -100 && eqY > -100) {
            const top = Math.min(eqY, lowY);
            const h = Math.abs(lowY - eqY);
            ctx.fillStyle = "rgba(255, 235, 59, 0.03)";
            ctx.fillRect(0, top, rect.width, h);
          }

          // Equilibrium line (dashed, grey)
          if (eqY > -100) {
            ctx.strokeStyle = "rgba(120, 123, 134, 0.4)";
            ctx.lineWidth = 1;
            ctx.setLineDash([8, 4]);
            ctx.beginPath();
            ctx.moveTo(0, eqY);
            ctx.lineTo(rect.width, eqY);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = "rgba(120, 123, 134, 0.5)";
            ctx.font = "8px -apple-system, Inter, sans-serif";
            ctx.textAlign = "right";
            ctx.fillText("EQ", rect.width - 65, eqY - 3);
          }

          // Premium/Discount labels (subtle)
          if (highY > -100) {
            ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
            ctx.font = "8px -apple-system, Inter, sans-serif";
            ctx.textAlign = "right";
            ctx.fillText("PREMIUM", rect.width - 65, highY + 10);
          }
          if (lowY > -100) {
            ctx.fillStyle = "rgba(255, 235, 59, 0.25)";
            ctx.font = "8px -apple-system, Inter, sans-serif";
            ctx.textAlign = "right";
            ctx.fillText("DISCOUNT", rect.width - 65, lowY - 4);
          }
        }
      }

      // =========================================================
      // 0b. Supply/Demand Zones — real zones from base detection
      // =========================================================
      const sdZones = (analysis.analysis?.liquidity as any)?.supplyDemandZones as SdZoneData[] | undefined;
      if (sdZones) {
        for (const sdz of sdZones) {
          if (sdz.invalidated) continue;
          if (sdz.startIndex == null) continue;

          const x1 = tx(candleTime(sdz.startIndex));
          if (x1 < -100) continue;
          const yH = py(sdz.high);
          const yL = py(sdz.low);
          if (yH < -100 || yL < -100) continue;

          const top = Math.min(yH, yL);
          const h = Math.max(Math.abs(yL - yH), 2);
          const isDemand = sdz.type === "demand";

          // S/D band from zone start to right edge (low opacity purple)
          ctx.fillStyle = isDemand ? "rgba(147, 51, 234, 0.05)" : "rgba(168, 85, 247, 0.05)";
          ctx.fillRect(x1, top, rect.width - x1, h);

          // Top/bottom border lines
          ctx.strokeStyle = isDemand ? "rgba(147, 51, 234, 0.2)" : "rgba(168, 85, 247, 0.2)";
          ctx.lineWidth = 1;
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.moveTo(x1, top);
          ctx.lineTo(rect.width, top);
          ctx.moveTo(x1, top + h);
          ctx.lineTo(rect.width, top + h);
          ctx.stroke();

          // Label with retest count and strength
          ctx.fillStyle = isDemand ? "rgba(147, 51, 234, 0.5)" : "rgba(168, 85, 247, 0.5)";
          ctx.font = "bold 9px -apple-system, Inter, sans-serif";
          ctx.textAlign = "left";
          const label = `${sdz.type.toUpperCase()} ZONE${sdz.retestCount > 0 ? ` (${sdz.retestCount} retest${sdz.retestCount > 1 ? "s" : ""})` : ""}`;
          ctx.fillText(label, x1 + 4, top + 11);
        }
      }

      // =========================================================
      // 1. Order Blocks — bounded rectangles, ~20 candles wide
      // =========================================================
      if (ict?.orderBlocks) {
        const validObs = ict.orderBlocks.filter(ob => {
          if (ob.invalidated || ob.mitigated || ob.wickMitigated) return false;
          // 2+ touches without reaching 50% = zone chipped away, unreliable
          if ((ob.timesTouched ?? 0) >= 2) return false;
          if (ob.index == null) return false;
          // Forward scan: any candle after OB formed that closed through it = invalidated
          return !wasInvalidated(ob.index, ob.type, ob.high, ob.low);
        });
        const recentObs = validObs.slice(-3);
        for (const ob of recentObs) {
          if (ob.index == null || ob.index < 0) continue;
          const x1 = tx(candleTime(ob.index));
          const x2 = tx(candleTime(Math.min(ob.index + 20, candles.length - 1)));
          if (x1 < -100) continue;
          const w = Math.max(x2 - x1, 40);
          const isBull = ob.type === "bullish";
          drawZone(
            x1, w, ob.high, ob.low,
            isBull ? "rgba(38, 166, 154, 0.12)" : "rgba(239, 83, 80, 0.12)",
            isBull ? "rgba(38, 166, 154, 0.5)" : "rgba(239, 83, 80, 0.5)",
            isBull ? "BULLISH OB" : "BEARISH OB",
            isBull ? "rgba(38, 166, 154, 0.9)" : "rgba(239, 83, 80, 0.9)",
            ob.meanThreshold,
            isBull ? "rgba(38, 166, 154, 0.7)" : "rgba(239, 83, 80, 0.7)",
          );
        }
      }

      // =========================================================
      // 2. FVGs — bounded rectangles, ~15 candles wide
      // =========================================================
      if (ict?.fairValueGaps) {
        const unfilled = ict.fairValueGaps.filter(fvg => {
          if (fvg.filled) return false;
          // >50% filled past the CE = weakened, remove unless it's an IFVG
          if (!fvg.inverted && (fvg.fillPercentage ?? 0) > 50) return false;
          if (fvg.index == null) return false;
          // Forward scan: check if price fully traded through the FVG
          return !wasFvgFilled(fvg.index, fvg.type, fvg.high, fvg.low);
        });
        const recentFvgs = unfilled.slice(-4);
        for (const fvg of recentFvgs) {
          if (fvg.index == null || fvg.index < 0) continue;
          const x1 = tx(candleTime(fvg.index));
          const x2 = tx(candleTime(Math.min(fvg.index + 15, candles.length - 1)));
          if (x1 < -100) continue;
          const w = Math.max(x2 - x1, 40);
          const isBull = fvg.type === "bullish";
          drawZone(
            x1, w, fvg.high, fvg.low,
            isBull ? "rgba(33, 150, 243, 0.10)" : "rgba(255, 152, 0, 0.10)",
            isBull ? "rgba(33, 150, 243, 0.4)" : "rgba(255, 152, 0, 0.4)",
            fvg.inverted ? "IFVG" : "FVG",
            isBull ? "rgba(33, 150, 243, 0.9)" : "rgba(255, 152, 0, 0.9)",
            fvg.ce,
            isBull ? "rgba(33, 150, 243, 0.5)" : "rgba(255, 152, 0, 0.5)",
          );
        }
      }

      // =========================================================
      // 3. Breaker Blocks — bounded rectangles, ~20 candles wide
      // =========================================================
      if (ict?.breakerBlocks) {
        const valid = ict.breakerBlocks.filter(bb => {
          if (bb.invalidated) return false;
          if (bb.index == null) return false;
          // Forward scan: any candle after breaker that closed through it = invalidated
          return !wasInvalidated(bb.index, bb.type, bb.high, bb.low);
        });
        const recentBrk = valid.slice(-2);
        for (const bb of recentBrk) {
          if (bb.index == null || bb.index < 0) continue;
          const x1 = tx(candleTime(bb.index));
          const x2 = tx(candleTime(Math.min(bb.index + 20, candles.length - 1)));
          if (x1 < -100) continue;
          const w = Math.max(x2 - x1, 40);
          const isBull = bb.type === "bullish";
          drawZone(
            x1, w, bb.high, bb.low,
            isBull ? "rgba(0, 188, 212, 0.12)" : "rgba(255, 152, 0, 0.12)",
            isBull ? "rgba(0, 188, 212, 0.5)" : "rgba(255, 152, 0, 0.5)",
            `${bb.type.toUpperCase()} BREAKER`,
            isBull ? "rgba(0, 188, 212, 0.9)" : "rgba(255, 152, 0, 0.9)",
          );
        }
      }

      // =========================================================
      // 4. Structure Breaks — proper swing-to-break horizontal lines
      // =========================================================
      if (ict?.structureBreaks && structure?.swingPoints) {
        const swingPts = structure.swingPoints as Array<{ index: number; price: number; type: string }>;
        const recentBreaks = ict.structureBreaks.slice(-5);

        for (const sb of recentBreaks) {
          if (sb.index == null || sb.index < 0) continue;
          const breakX = tx(candleTime(sb.index));
          const y = py(sb.price);
          if (breakX < -100 || y < -100) continue;

          // Find the swing point that was broken — search backward from break candle
          let swingIdx = Math.max(0, sb.index - 30);
          for (let j = swingPts.length - 1; j >= 0; j--) {
            if (swingPts[j].index < sb.index) {
              const priceDiff = Math.abs(swingPts[j].price - sb.price);
              const priceRange = sb.price * 0.005; // 0.5% tolerance
              if (priceDiff < priceRange) {
                swingIdx = swingPts[j].index;
                break;
              }
            }
          }

          const swingX = tx(candleTime(swingIdx));
          const isBull = sb.direction === "bullish";
          const color = isBull ? "rgba(38, 166, 154, 0.7)" : "rgba(239, 83, 80, 0.7)";

          // Line style by significance
          const isMajor = sb.significance === "major";
          const isMinor = sb.significance === "minor";
          ctx.strokeStyle = color;
          ctx.lineWidth = isMajor ? 2 : isMinor ? 1 : 1.5;
          ctx.setLineDash(isMinor ? [4, 3] : []);

          // Horizontal line from swing point to break candle
          ctx.beginPath();
          ctx.moveTo(Math.max(0, swingX), y);
          ctx.lineTo(breakX, y);
          ctx.stroke();
          ctx.setLineDash([]);

          // Label below/above the line at the break candle
          ctx.fillStyle = color;
          ctx.font = `bold ${isMajor ? 10 : 9}px -apple-system, Inter, sans-serif`;
          ctx.textAlign = "center";
          const labelY = isBull ? y + 12 : y - 5;
          ctx.fillText(sb.type, breakX, labelY);
        }
      }

      // =========================================================
      // 5. Liquidity Sweeps — marker at specific candle
      // =========================================================
      if (analysis.analysis?.liquidity) {
        const liq = analysis.analysis.liquidity as LiquidityData;
        if (liq.sweeps) {
          const recentSweeps = liq.sweeps.slice(-2);
          for (const sweep of recentSweeps) {
            if (sweep.sweepIndex == null) continue;
            const x = tx(candleTime(sweep.sweepIndex));
            const y = py(sweep.sweepPrice);
            if (x < -100 || y < -100) continue;

            ctx.strokeStyle = "rgba(251, 191, 36, 0.7)";
            ctx.lineWidth = 1.5;
            ctx.setLineDash([6, 3]);
            ctx.beginPath();
            ctx.moveTo(Math.max(0, x - 40), y);
            ctx.lineTo(x + 40, y);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = "rgba(251, 191, 36, 0.9)";
            ctx.font = "9px -apple-system, Inter, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(
              `${sweep.direction === "buy-side" ? "▲" : "▼"} Sweep`,
              x, y - 5,
            );
          }
        }
      }

      // =========================================================
      // 5b. Inducements — trap levels (swept and unswept)
      // =========================================================
      if (ict?.inducements) {
        const recentIdm = ict.inducements.slice(-4);
        for (const idm of recentIdm) {
          if (idm.index == null || idm.index < 0) continue;
          const x = tx(candleTime(idm.index));
          const y = py(idm.price);
          if (x < -100 || y < -100) continue;

          const swept = idm.swept;
          const color = swept ? "rgba(251, 191, 36, 0.7)" : "rgba(251, 191, 36, 0.35)";

          // Horizontal line at inducement price
          ctx.strokeStyle = color;
          ctx.lineWidth = 1;
          ctx.setLineDash(swept ? [6, 3] : [3, 3]);
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(swept && idm.sweepIndex != null ? tx(candleTime(idm.sweepIndex)) : x + 60, y);
          ctx.stroke();
          ctx.setLineDash([]);

          // Label
          ctx.fillStyle = color;
          ctx.font = "8px -apple-system, Inter, sans-serif";
          ctx.textAlign = "left";
          ctx.fillText(swept ? "IDM ✓" : "IDM", x + 4, y - 3);
        }
      }

      // =========================================================
      // 6. R:R Zone — bounded width (~80px) starting at entry candle
      // =========================================================
      const tl = analysis.tradeLevels;
      if (tl) {
        const entryY = py(tl.entry);
        const slY = py(tl.sl);
        const tpY = py(tl.tp);

        // Find the entry candle (last candle in the analysis window)
        const entryTime = candles[candles.length - 1]?.timestamp ?? 0;
        const rrX1 = tx(entryTime);
        const rrBoxWidth = Math.min(80, Math.max(rect.width - 60 - rrX1, 20));

        if (rrX1 > 0 && entryY > 0 && rrBoxWidth > 10) {
          // SL zone (red)
          if (slY > 0) {
            const stopTop = Math.min(entryY, slY);
            const stopH = Math.abs(slY - entryY);
            ctx.fillStyle = "rgba(239, 83, 80, 0.15)";
            ctx.fillRect(rrX1, stopTop, rrBoxWidth, stopH);
            ctx.strokeStyle = "rgba(239, 83, 80, 0.4)";
            ctx.lineWidth = 1;
            ctx.strokeRect(rrX1, stopTop, rrBoxWidth, stopH);

            // SL label
            ctx.fillStyle = "#ef5350";
            ctx.font = "bold 10px -apple-system, Inter, sans-serif";
            ctx.textAlign = "left";
            ctx.fillText(`SL ${tl.sl.toFixed(5)}`, rrX1 + 4, slY + (slY > entryY ? -4 : 12));
          }

          // TP zone (green)
          if (tpY > 0) {
            const tpTop = Math.min(entryY, tpY);
            const tpH = Math.abs(tpY - entryY);
            ctx.fillStyle = "rgba(38, 166, 154, 0.15)";
            ctx.fillRect(rrX1, tpTop, rrBoxWidth, tpH);
            ctx.strokeStyle = "rgba(38, 166, 154, 0.4)";
            ctx.lineWidth = 1;
            ctx.strokeRect(rrX1, tpTop, rrBoxWidth, tpH);

            // TP label
            ctx.fillStyle = "#26a69a";
            ctx.font = "bold 10px -apple-system, Inter, sans-serif";
            ctx.textAlign = "left";
            ctx.fillText(`TP ${tl.tp.toFixed(5)}`, rrX1 + 4, tpY + (tpY < entryY ? -4 : 12));
          }

          // Entry dashed line
          ctx.strokeStyle = "#ffeb3b";
          ctx.lineWidth = 1.5;
          ctx.setLineDash([5, 3]);
          ctx.beginPath();
          ctx.moveTo(rrX1, entryY);
          ctx.lineTo(rrX1 + rrBoxWidth, entryY);
          ctx.stroke();
          ctx.setLineDash([]);

          // R:R label next to entry
          ctx.fillStyle = "#ffeb3b";
          ctx.font = "bold 11px -apple-system, Inter, sans-serif";
          ctx.textAlign = "left";
          ctx.fillText(`R:R 1:${tl.rr.toFixed(1)}`, rrX1 + rrBoxWidth + 6, entryY + 4);
        }
      }

      // =========================================================
      // 7. Confluence grade badge + Direction badge
      // =========================================================
      const isLong = analysis.direction === "long" || analysis.direction === "bullish";

      if (analysis.confluenceZones.length > 0) {
        const best = analysis.confluenceZones[0] as any;
        const tb = best.tierBreakdown;

        // Build descriptive label showing what each tier contributes
        const parts: string[] = [`${best.grade} ${analysis.direction.toUpperCase()}`];
        if (tb) {
          if (tb.tier1?.length > 0) parts.push(`Zone: ${tb.tier1.map((s: any) => s.detail.split(" ")[0]).join(", ")}`);
          if (tb.tier2?.length > 0) parts.push(`Entry: ${tb.tier2.map((s: any) => s.type === "order-block" ? "OB" : s.type === "fvg" ? "FVG" : s.type === "ifvg" ? "IFVG" : s.type === "breaker-block" ? "BRK" : "Void").join("+")}`);
          if (tb.tier3?.length > 0) parts.push(`Confirm: ${tb.tier3.map((s: any) => s.type === "structure-break" ? "BOS" : s.type === "displacement" ? "Displ" : s.type === "liquidity-sweep" ? "Sweep" : s.type === "inducement" ? "IDM" : s.type === "cisd" ? "CISD" : s.type).join(", ")}`);
          if (tb.tier4?.length > 0) parts.push(`Timing: ${tb.tier4.map((s: any) => s.detail.split(" ")[1] || s.type).join(", ")}`);
        } else {
          parts.push(`${best.signalCount} signals`);
        }
        const label = parts.join(" | ");

        ctx.fillStyle = isLong ? "rgba(16, 185, 129, 0.9)" : "rgba(244, 63, 94, 0.9)";
        ctx.font = "bold 10px -apple-system, Inter, sans-serif";
        const tw = ctx.measureText(label).width + 12;
        ctx.beginPath();
        ctx.roundRect(8, 8, tw, 20, 4);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.textAlign = "left";
        ctx.fillText(label, 14, 22);
      }

      // =========================================================
      // 8. All tracked setups — entry/SL/TP zones + trace lines
      //    Every setup draws its own levels so they persist after resolution
      // =========================================================
      if (setups && setups.length > 0) {
        for (const setup of setups) {
          if (setup.status === "expired") continue;

          const isWin = setup.status === "win";
          const isLoss = setup.status === "loss";
          const isActive = setup.status === "active";
          const isPending = setup.status === "pending";

          const eY = py(setup.entry);
          const sY = py(setup.sl);
          const tY = py(setup.tp);
          if (eY < -100) continue;

          // Determine X bounds for the R:R box
          const startBar = setup.activationBar ?? setup.barIndex;
          const endBar = setup.outcomeBar ?? Math.min(startBar + 30, candles.length - 1);
          const x1 = tx(candleTime(startBar));
          const x2 = tx(candleTime(endBar));
          if (x1 < -100) continue;
          const boxW = isPending
            ? Math.max(rect.width - 60 - x1, 40)  // Pending: extend to right edge
            : Math.max(x2 - x1, 40);               // Active/resolved: bounded

          const alpha = isPending ? 0.08 : isWin || isLoss ? 0.12 : 0.15;

          // --- SL zone ---
          if (sY > -100) {
            const slTop = Math.min(eY, sY);
            const slH = Math.abs(sY - eY);
            ctx.fillStyle = `rgba(239, 83, 80, ${alpha})`;
            ctx.fillRect(x1, slTop, boxW, slH);
            if (!isPending) {
              ctx.strokeStyle = "rgba(239, 83, 80, 0.4)";
              ctx.lineWidth = 1;
              ctx.strokeRect(x1, slTop, boxW, slH);
            }
            // SL price label
            ctx.fillStyle = "rgba(239, 83, 80, 0.8)";
            ctx.font = "9px -apple-system, Inter, sans-serif";
            ctx.textAlign = "left";
            ctx.fillText(`SL ${setup.sl.toFixed(5)}`, x1 + 4, sY + (sY > eY ? -3 : 10));
          }

          // --- TP zone ---
          if (tY > -100) {
            const tpTop = Math.min(eY, tY);
            const tpH = Math.abs(tY - eY);
            ctx.fillStyle = `rgba(38, 166, 154, ${alpha})`;
            ctx.fillRect(x1, tpTop, boxW, tpH);
            if (!isPending) {
              ctx.strokeStyle = "rgba(38, 166, 154, 0.4)";
              ctx.lineWidth = 1;
              ctx.strokeRect(x1, tpTop, boxW, tpH);
            }
            // TP price label
            ctx.fillStyle = "rgba(38, 166, 154, 0.8)";
            ctx.font = "9px -apple-system, Inter, sans-serif";
            ctx.textAlign = "left";
            ctx.fillText(`TP ${setup.tp.toFixed(5)}`, x1 + 4, tY + (tY < eY ? -3 : 10));
          }

          // --- Entry line ---
          const entryColor = isPending ? "rgba(255, 235, 59, 0.5)" : "#ffeb3b";
          ctx.strokeStyle = entryColor;
          ctx.lineWidth = isPending ? 1 : 1.5;
          ctx.setLineDash(isPending ? [3, 3] : [5, 3]);
          ctx.beginPath();
          ctx.moveTo(x1, eY);
          ctx.lineTo(x1 + boxW, eY);
          ctx.stroke();
          ctx.setLineDash([]);

          // --- R:R + status label ---
          const statusText = isWin ? "WIN" : isLoss ? "LOSS" : isActive ? "ACTIVE" : "PENDING";
          const statusColor = isWin ? "#26a69a" : isLoss ? "#ef5350" : isActive ? "#ff9800" : "#ffeb3b";
          ctx.fillStyle = statusColor;
          ctx.font = "bold 9px -apple-system, Inter, sans-serif";
          ctx.textAlign = "left";
          ctx.fillText(`${statusText} R:R 1:${setup.rr.toFixed(1)}`, x1 + 4, eY - 4);

          // --- Trace line (active + resolved only) ---
          if (setup.pricePath && setup.pricePath.length >= 2) {
            const traceColor = isWin ? "#26a69a" : isLoss ? "#ef5350" : "#ffeb3b";
            ctx.strokeStyle = traceColor;
            ctx.lineWidth = 1.5;
            ctx.setLineDash([4, 2]);
            ctx.beginPath();

            let started = false;
            for (const pt of setup.pricePath) {
              const ptX = tx(candleTime(pt.barIndex));
              const ptY = py(pt.price);
              if (ptX < -100 || ptY < -100) continue;
              if (!started) {
                ctx.moveTo(ptX, ptY);
                started = true;
              } else {
                ctx.lineTo(ptX, ptY);
              }
            }
            ctx.stroke();
            ctx.setLineDash([]);
          }

          // --- Entry activation marker ---
          if (setup.activationBar != null) {
            const actX = tx(candleTime(setup.activationBar));
            if (actX > -100 && eY > -100) {
              ctx.fillStyle = "#ffeb3b";
              ctx.beginPath();
              ctx.arc(actX, eY, 4, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // --- Outcome marker ---
          if (setup.outcomeBar != null && (isWin || isLoss)) {
            const outX = tx(candleTime(setup.outcomeBar));
            const outPrice = isWin ? setup.tp : setup.sl;
            const outY = py(outPrice);
            if (outX > -100 && outY > -100) {
              ctx.fillStyle = isWin ? "#26a69a" : "#ef5350";
              ctx.beginPath();
              ctx.arc(outX, outY, 5, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = "#fff";
              ctx.font = "bold 8px -apple-system, Inter, sans-serif";
              ctx.textAlign = "center";
              ctx.fillText(isWin ? "W" : "L", outX, outY + 3);
            }
          }
        }
      }
    }

    draw();

    // Redraw on scroll/zoom
    chart.timeScale().subscribeVisibleLogicalRangeChange(draw);
    // Redraw on any crosshair movement (catches drag scrolling)
    chart.subscribeCrosshairMove(draw);
    // Redraw on resize
    const ro = new ResizeObserver(draw);
    if (canvasRef.current?.parentElement) {
      ro.observe(canvasRef.current.parentElement);
    }

    return () => {
      chart.timeScale().unsubscribeVisibleLogicalRangeChange(draw);
      chart.unsubscribeCrosshairMove(draw);
      ro.disconnect();
    };
  }, [chart, series, analysis, candles, setups]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: 3,
      }}
    />
  );
}

// --- Type shapes for raw ICT data ---

interface IctData {
  orderBlocks?: Array<{
    type: "bullish" | "bearish";
    high: number;
    low: number;
    meanThreshold: number;
    index: number;
    invalidated?: boolean;
    mitigated?: boolean;
    wickMitigated?: boolean;
    timesTouched?: number;
    hasFvg?: boolean;
    sweptLiquidity?: boolean;
  }>;
  fairValueGaps?: Array<{
    type: "bullish" | "bearish";
    high: number;
    low: number;
    ce: number;
    index: number;
    filled?: boolean;
    inverted?: boolean;
    fillPercentage?: number;
  }>;
  breakerBlocks?: Array<{
    type: "bullish" | "bearish";
    high: number;
    low: number;
    index: number;
    invalidated?: boolean;
    hasStructureShift?: boolean;
  }>;
  structureBreaks?: Array<{
    type: "BOS" | "ChoCH" | "MSS";
    direction: "bullish" | "bearish";
    price: number;
    index: number;
    significance?: "minor" | "intermediate" | "major";
  }>;
  inducements?: Array<{
    type: "bullish" | "bearish";
    price: number;
    index: number;
    swept: boolean;
    sweepIndex?: number;
  }>;
}

interface StructureData {
  swingPoints?: Array<{
    index: number;
    price: number;
    type: "high" | "low";
  }>;
}

interface SdZoneData {
  type: "supply" | "demand";
  high: number;
  low: number;
  startIndex: number;
  endIndex: number;
  departureStrength: number;
  retestCount: number;
  invalidated: boolean;
}

interface LiquidityData {
  sweeps?: Array<{
    sweepPrice: number;
    sweepIndex: number;
    direction: "buy-side" | "sell-side";
    outcome: "sweep" | "run";
  }>;
}
