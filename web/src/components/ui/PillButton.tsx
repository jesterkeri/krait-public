interface PillButtonProps {
  active: boolean;
  label: string;
  onClick: () => void;
  /** "toggle" = bordered pill, "tab" = bg-only inside a container, "range" = subtle bg */
  variant?: "toggle" | "tab" | "range";
}

const styles = {
  toggle: (active: boolean) => ({
    fontSize: 9,
    textTransform: "uppercase" as const,
    letterSpacing: "0.12em",
    padding: "4px 12px",
    borderRadius: "var(--radius-xs)",
    border: "1px solid",
    borderColor: active ? "var(--text-primary)" : "var(--border)",
    background: active ? "var(--text-primary)" : "transparent",
    color: active ? "var(--bg-primary)" : "var(--text-muted)",
    transition: "all 200ms ease",
  }),
  tab: (active: boolean) => ({
    fontSize: 10,
    textTransform: "uppercase" as const,
    letterSpacing: "0.1em",
    padding: "7px 16px",
    borderRadius: "var(--radius-xs)",
    border: "none",
    background: active ? "var(--text-primary)" : "transparent",
    color: active ? "var(--bg-primary)" : "var(--text-muted)",
    transition: "all 150ms ease",
  }),
  range: (active: boolean) => ({
    fontSize: 9,
    letterSpacing: "0.1em",
    padding: "3px 10px",
    borderRadius: "var(--radius-xs)",
    border: "none",
    background: active ? "var(--bg-elevated)" : "transparent",
    color: active ? "var(--text-primary)" : "var(--text-muted)",
    transition: "all 150ms ease",
  }),
};

export function PillButton({ active, label, onClick, variant = "toggle" }: PillButtonProps) {
  return (
    <button
      onClick={onClick}
      className="heading cursor-pointer"
      style={styles[variant](active)}
    >
      {label}
    </button>
  );
}
