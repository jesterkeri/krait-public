export type DrawingTool =
  | "cursor"
  | "horizontal-line"
  | "trend-line"
  | "horizontal-ray"
  | "rectangle"
  | "fibonacci"
  | "text"
  | "measure"
  | "eraser";

export interface DrawingPoint {
  time: number;  // unix seconds
  price: number;
}

export interface Drawing {
  id: string;
  type: Exclude<DrawingTool, "cursor" | "eraser">;
  points: DrawingPoint[];
  color: string;
  lineWidth: number;
  lineStyle: "solid" | "dashed" | "dotted";
  text?: string;
  locked: boolean;
}

export const DRAWING_COLORS = [
  "#2962ff", // blue
  "#ef5350", // red
  "#26a69a", // green
  "#ffeb3b", // yellow
  "#ab47bc", // purple
  "#ff9800", // orange
  "#ffffff", // white
  "#787b86", // gray
];

export const DEFAULT_DRAWING_COLOR = "#2962ff";

export const FIBONACCI_LEVELS = [
  { level: 0, label: "0" },
  { level: 0.236, label: "0.236" },
  { level: 0.382, label: "0.382" },
  { level: 0.5, label: "0.5" },
  { level: 0.618, label: "0.618" },
  { level: 0.786, label: "0.786" },
  { level: 1, label: "1" },
];
