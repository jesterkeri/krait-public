
interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  className?: string;
}

export function Toggle({ checked, onChange, label, className = "" }: ToggleProps) {
  return (
    <label className={`flex items-center gap-2 cursor-pointer ${className}`}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className="relative shrink-0"
        style={{
          width: 36,
          height: 20,
          borderRadius: 10,
          background: checked ? "var(--text-primary)" : "var(--bg-elevated)",
          border: `1px solid ${checked ? "var(--text-primary)" : "var(--border-light)"}`,
          transition: "background 200ms ease, border-color 200ms ease",
        }}
      >
        <span
          style={{
            position: "absolute",
            top: 2,
            left: checked ? 18 : 2,
            width: 14,
            height: 14,
            borderRadius: "50%",
            background: checked ? "var(--bg-primary)" : "var(--text-muted)",
            transition: "left 200ms ease, background 200ms ease",
          }}
        />
      </button>
      {label && (
        <span className="text-[11px] uppercase tracking-[0.1em] font-medium" style={{ color: "var(--text-secondary)" }}>
          {label}
        </span>
      )}
    </label>
  );
}
