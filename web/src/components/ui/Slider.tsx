
import { L, V } from "./typography";

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
  className?: string;
}

export function Slider({ label, value, min, max, step = 1, unit = "", onChange, className = "" }: SliderProps) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <div className="flex items-center justify-between">
        <span className={L} style={{ color: "var(--text-muted)" }}>{label}</span>
        <span className={V} style={{ color: "var(--text-primary)" }}>{value}{unit}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
        style={{
          appearance: "none",
          height: 4,
          borderRadius: 2,
          background: `linear-gradient(to right, var(--text-secondary) ${((value - min) / (max - min)) * 100}%, var(--bg-elevated) ${((value - min) / (max - min)) * 100}%)`,
          outline: "none",
          cursor: "pointer",
        }}
      />
    </div>
  );
}
