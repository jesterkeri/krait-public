
import { H } from "./typography";

interface SectionLabelProps {
  children: React.ReactNode;
  className?: string;
}

export function SectionLabel({ children, className = "" }: SectionLabelProps) {
  return (
    <div className={`${H} mb-3 ${className}`} style={{ color: "var(--text-muted)" }}>
      {children}
    </div>
  );
}
