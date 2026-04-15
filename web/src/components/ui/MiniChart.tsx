import { useMemo } from "react";
import Chart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";

interface MiniChartProps {
  /** Array of y-values to plot */
  data: number[];
  /** Chart height — number (px) or "100%" to fill container */
  height?: number | string;
  /** Line/fill color — CSS variable or hex */
  color?: string;
  /** Show filled area under line */
  filled?: boolean;
  /** Chart type */
  type?: "area" | "line" | "bar";
  /** Show toolbar (zoom, pan, download) */
  toolbar?: boolean;
  /** Show x/y axes with labels */
  showAxes?: boolean;
  /** Category labels for x-axis (optional) */
  categories?: string[];
  className?: string;
}

// Resolve CSS variables to actual hex values
function resolveColor(color: string): string {
  if (!color.startsWith("var(")) return color;
  if (typeof document === "undefined") return "#c8cad0";
  const varName = color.replace("var(", "").replace(")", "").trim();
  return getComputedStyle(document.documentElement).getPropertyValue(varName).trim() || "#c8cad0";
}

export function MiniChart({
  data,
  height = 200,
  color = "var(--text-primary)",
  filled = false,
  type = "area",
  toolbar = false,
  showAxes = false,
  categories,
  className = "",
}: MiniChartProps) {
  const resolvedColor = useMemo(() => resolveColor(color), [color]);

  const options: ApexOptions = useMemo(() => ({
    chart: {
      type: type === "bar" ? "bar" : "area",
      sparkline: { enabled: !showAxes && !toolbar },
      toolbar: { show: false },
      zoom: { enabled: false },
      background: "transparent",
      animations: {
        enabled: true,
        easing: "easeinout",
        speed: 800,
        dynamicAnimation: { enabled: true, speed: 400 },
      },
      fontFamily: "-apple-system, BlinkMacSystemFont, Inter, Segoe UI, Roboto, sans-serif",
      parentHeightOffset: 0,
    },
    colors: [resolvedColor],
    stroke: {
      curve: "smooth",
      width: type === "bar" ? 0 : 2,
    },
    fill: {
      type: filled || type === "area" ? "gradient" : "solid",
      opacity: filled || type === "area" ? 1 : 0,
      gradient: {
        shadeIntensity: 1,
        opacityFrom: 0.3,
        opacityTo: 0.02,
        stops: [0, 100],
      },
    },
    grid: {
      show: showAxes,
      borderColor: "rgba(255,255,255,0.04)",
      strokeDashArray: 3,
      padding: { top: 0, right: showAxes ? 20 : 0, bottom: showAxes ? 12 : 0, left: showAxes ? 24 : 0 },
    },
    xaxis: {
      categories: categories,
      labels: {
        show: showAxes && !!categories,
        style: { colors: "#4a4f5e", fontSize: "10px", fontFamily: "inherit" },
        rotate: 0,
        hideOverlappingLabels: true,
        maxHeight: 20,
      },
      tickAmount: categories ? Math.min(categories.length, 8) : undefined,
      axisBorder: { show: false },
      axisTicks: { show: false },
      crosshairs: { show: true, stroke: { color: "rgba(255,255,255,0.1)", width: 1, dashArray: 3 } },
    },
    yaxis: {
      show: showAxes,
      opposite: true,
      labels: {
        style: { colors: "#4a4f5e", fontSize: "10px", fontFamily: "monospace" },
        formatter: (val: number) => {
          if (Math.abs(val) >= 1000) return `$${(val / 1000).toFixed(1)}k`;
          if (Math.abs(val) < 10) return val.toFixed(1);
          return `$${val.toFixed(0)}`;
        },
      },
    },
    tooltip: {
      enabled: true,
      theme: "dark",
      style: { fontSize: "11px" },
      x: { show: !!categories },
      y: {
        formatter: (val: number) => {
          if (Math.abs(val) >= 1000) return `$${val.toLocaleString()}`;
          if (Math.abs(val) < 10) return val.toFixed(2);
          return val.toFixed(1);
        },
      },
    },
    plotOptions: {
      bar: {
        borderRadius: 2,
        columnWidth: "60%",
        colors: {
          ranges: [
            { from: -Infinity, to: 0, color: "#ef5350" },
            { from: 0, to: Infinity, color: resolvedColor },
          ],
        },
      },
    },
    dataLabels: { enabled: false },
  }), [resolvedColor, filled, type, toolbar, showAxes, categories]);

  const series = useMemo(() => [{
    name: "Value",
    data: data,
  }], [data]);

  if (data.length < 2) {
    return (
      <div className={className} style={{ height, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <span className="text-[10px]" style={{ color: "var(--text-muted)" }}>No data</span>
      </div>
    );
  }

  return (
    <div className={className} style={{ height: height === "100%" ? "100%" : undefined }}>
      <Chart
        options={options}
        series={series}
        type={type === "bar" ? "bar" : "area"}
        height={height === "100%" ? "100%" : height}
        width="100%"
      />
    </div>
  );
}
