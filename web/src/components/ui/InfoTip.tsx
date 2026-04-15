import { useRef, useState, useCallback } from "react";
import { B } from "./typography";

interface InfoTipProps {
  text: string;
}

export function InfoTip({ text }: InfoTipProps) {
  const [show, setShow] = useState(false);
  const [align, setAlign] = useState<"left" | "right">("left");
  const iconRef = useRef<HTMLSpanElement>(null);

  const handleEnter = useCallback(() => {
    if (iconRef.current) {
      const rect = iconRef.current.getBoundingClientRect();
      // If less than 620px to the right edge, flip to right-aligned
      setAlign(window.innerWidth - rect.left < 620 ? "right" : "left");
    }
    setShow(true);
  }, []);

  return (
    <span
      ref={iconRef}
      style={{ position: "relative", display: "inline-flex" }}
      onMouseEnter={handleEnter}
      onMouseLeave={() => setShow(false)}
    >
      <svg
        width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        style={{ color: "var(--text-muted)", cursor: "help", opacity: 0.5 }}
      >
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="16" x2="12" y2="12" />
        <line x1="12" y1="8" x2="12.01" y2="8" />
      </svg>
      {show && (
        <span
          className={B}
          style={{
            position: "absolute",
            top: "calc(100% + 6px)",
            ...(align === "left" ? { left: 0 } : { right: 0 }),
            maxWidth: 600,
            minWidth: 280,
            whiteSpace: "normal",
            padding: "8px 12px",
            background: "var(--bg-elevated)",
            border: "1px solid var(--border-light)",
            borderRadius: "var(--radius-xs)",
            color: "var(--text-secondary)",
            fontSize: 12,
            lineHeight: 1.4,
            zIndex: 60,
            pointerEvents: "none",
            boxShadow: "0 2px 8px rgba(0,0,0,0.3)",
          }}
        >
          {text}
        </span>
      )}
    </span>
  );
}
