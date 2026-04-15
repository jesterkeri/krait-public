
import { L } from "./typography";

interface BadgeProps {
  children: React.ReactNode;
  /** Color variant */
  variant?: "default" | "green" | "red" | "yellow" | "blue";
  className?: string;
}

const variantStyles: Record<string, { bg: string; color: string }> = {
  default: { bg: "var(--bg-elevated)", color: "var(--text-secondary)" },
  green: { bg: "rgba(46, 204, 142, 0.12)", color: "var(--accent-green)" },
  red: { bg: "rgba(239, 83, 80, 0.12)", color: "var(--accent-red)" },
  yellow: { bg: "rgba(230, 200, 78, 0.12)", color: "var(--accent-yellow)" },
  blue: { bg: "rgba(41, 98, 255, 0.12)", color: "var(--accent-blue)" },
};

export function Badge({ children, variant = "default", className = "" }: BadgeProps) {
  const style = variantStyles[variant] ?? variantStyles.default;
  return (
    <span
      className={`${L} px-2 py-0.5 font-mono inline-flex items-center ${className}`}
      style={{
        background: style.bg,
        color: style.color,
        borderRadius: "var(--radius-xs)",
      }}
    >
      {children}
    </span>
  );
}
