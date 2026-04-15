interface TogglePillProps {
  active: boolean;
  label: string;
  count?: number;
  onClick: () => void;
}

export function TogglePill({ active, label, count, onClick }: TogglePillProps) {
  return (
    <button
      onClick={onClick}
      className="heading cursor-pointer"
      style={{
        fontSize: 10,
        textTransform: "uppercase",
        letterSpacing: "0.12em",
        padding: "6px 14px",
        borderRadius: "var(--radius-xs)",
        border: "1px solid",
        borderColor: active ? "var(--text-primary)" : "var(--border)",
        background: active ? "var(--text-primary)" : "transparent",
        color: active ? "var(--bg-primary)" : "var(--text-muted)",
        transition: "all 200ms ease",
      }}
    >
      {label}{count != null ? ` (${count})` : ""}
    </button>
  );
}
