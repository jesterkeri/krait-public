import { V } from "./typography";

interface PnlCellProps {
  value: string;
}

export function PnlCell({ value }: PnlCellProps) {
  const isPositive = value.startsWith("+");
  const isNegative = value.startsWith("-");
  return (
    <span
      className={V}
      style={{
        color: isPositive ? "var(--accent-green)" : isNegative ? "var(--accent-red)" : "var(--text-primary)",
      }}
    >
      {value}
    </span>
  );
}
