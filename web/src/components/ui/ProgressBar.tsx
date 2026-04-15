
interface ProgressBarProps {
  /** 0-100 */
  value: number;
  className?: string;
}

export function ProgressBar({ value, className = "" }: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div
      className={`h-1.5 w-full overflow-hidden ${className}`}
      style={{ background: "var(--bg-elevated)", borderRadius: "var(--radius-xs)" }}
    >
      <div
        style={{
          width: `${clamped}%`,
          height: "100%",
          background: "var(--text-secondary)",
          borderRadius: "var(--radius-xs)",
          transition: "width 300ms ease",
        }}
      />
    </div>
  );
}
