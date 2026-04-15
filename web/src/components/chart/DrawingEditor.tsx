
import { useState, useRef, useEffect, useCallback } from "react";
import type { Drawing } from "@/types/drawing";
import { DRAWING_COLORS } from "@/types/drawing";

interface Props {
  drawing: Drawing;
  position: { x: number; y: number };
  onUpdate: (id: string, updates: Partial<Drawing>) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

function IconTrash() { return <svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.3"><path d="M3 5h14M7 5V4a1 1 0 011-1h4a1 1 0 011 1v1M8 9v5M12 9v5" /><path d="M4 5l1 12a1 1 0 001 1h8a1 1 0 001-1l1-12" /></svg>; }
function IconLock() { return <svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.3"><rect x="4" y="9" width="12" height="9" rx="1" /><path d="M7 9V6a3 3 0 016 0v3" /></svg>; }
function IconUnlock() { return <svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.3"><rect x="4" y="9" width="12" height="9" rx="1" /><path d="M7 9V6a3 3 0 016 0" /></svg>; }
function IconGrip() { return <svg width="10" height="10" viewBox="0 0 16 16" fill="currentColor" opacity="0.4"><circle cx="5" cy="4" r="1.2"/><circle cx="11" cy="4" r="1.2"/><circle cx="5" cy="8" r="1.2"/><circle cx="11" cy="8" r="1.2"/><circle cx="5" cy="12" r="1.2"/><circle cx="11" cy="12" r="1.2"/></svg>; }

const LINE_WIDTHS = [1, 2, 3];
const LINE_STYLES: { value: Drawing["lineStyle"]; dash: string }[] = [
  { value: "solid", dash: "" },
  { value: "dashed", dash: "4 3" },
  { value: "dotted", dash: "2 2" },
];

export function DrawingEditor({ drawing, position, onUpdate, onDelete, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState(position);
  const dragging = useRef(false);
  const startClient = useRef({ x: 0, y: 0 });
  const startPos = useRef({ x: 0, y: 0 });

  // Drag — track delta from initial mousedown
  const onDragStart = useCallback((e: React.MouseEvent) => {
    dragging.current = true;
    startClient.current = { x: e.clientX, y: e.clientY };
    startPos.current = { x: pos.x, y: pos.y };
    e.preventDefault();
  }, [pos]);

  useEffect(() => {
    const move = (e: MouseEvent) => {
      if (!dragging.current) return;
      const dx = e.clientX - startClient.current.x;
      const dy = e.clientY - startClient.current.y;
      setPos({ x: startPos.current.x + dx, y: startPos.current.y + dy });
    };
    const up = () => { dragging.current = false; };
    document.addEventListener("mousemove", move);
    document.addEventListener("mouseup", up);
    return () => { document.removeEventListener("mousemove", move); document.removeEventListener("mouseup", up); };
  }, []);

  // Close on click outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const timer = setTimeout(() => document.addEventListener("mousedown", handler), 50);
    return () => { clearTimeout(timer); document.removeEventListener("mousedown", handler); };
  }, [onClose]);

  return (
    <div
      ref={ref}
      style={{
        position: "absolute",
        top: pos.y,
        left: pos.x,
        zIndex: 40,
        background: "rgba(20, 20, 20, 0.95)",
        backdropFilter: "blur(12px)",
        border: "1px solid var(--border-light)",
        borderRadius: "var(--radius)",
        padding: "8px 12px",
        display: "flex",
        flexDirection: "column",
        gap: 8,
        minWidth: 220,
        animation: "editorIn 120ms ease",
      }}
      data-drawing-editor
      onMouseDown={(e) => e.stopPropagation()}
    >
      {/* Header — entire row is draggable */}
      <div
        onMouseDown={onDragStart}
        style={{ display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "grab", userSelect: "none" }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <IconGrip />
          <span className="heading" style={{ fontSize: 9, textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--text-muted)" }}>
            {drawing.type.replace("-", " ")}
          </span>
        </div>
        <button onClick={(e) => { e.stopPropagation(); onClose(); }} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: 14, padding: 0, lineHeight: 1 }}>
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M3 3l10 10M13 3L3 13" /></svg>
        </button>
      </div>

      {/* Color */}
      <div>
        <div style={{ fontSize: 10, color: "var(--text-muted)", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.08em" }}>Color</div>
        <div style={{ display: "flex", gap: 4 }}>
          {DRAWING_COLORS.map((c) => (
            <button key={c} onClick={() => onUpdate(drawing.id, { color: c })} style={{ width: 22, height: 22, borderRadius: "50%", background: c, border: drawing.color === c ? "2px solid var(--text-primary)" : "2px solid transparent", cursor: "pointer", padding: 0, transition: "border-color 100ms" }} />
          ))}
        </div>
      </div>

      {/* Width */}
      <div>
        <div style={{ fontSize: 10, color: "var(--text-muted)", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.08em" }}>Width</div>
        <div style={{ display: "flex", gap: 4 }}>
          {LINE_WIDTHS.map((w) => (
            <button key={w} onClick={() => onUpdate(drawing.id, { lineWidth: w })} style={{ width: 32, height: 28, display: "flex", alignItems: "center", justifyContent: "center", background: drawing.lineWidth === w ? "var(--bg-hover)" : "transparent", border: drawing.lineWidth === w ? "1px solid var(--border-light)" : "1px solid var(--border)", borderRadius: "var(--radius-xs)", cursor: "pointer" }}>
              <div style={{ width: 16, height: w, background: "var(--text-primary)", borderRadius: 1 }} />
            </button>
          ))}
        </div>
      </div>

      {/* Style */}
      <div>
        <div style={{ fontSize: 10, color: "var(--text-muted)", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.08em" }}>Style</div>
        <div style={{ display: "flex", gap: 4 }}>
          {LINE_STYLES.map((s) => (
            <button key={s.value} onClick={() => onUpdate(drawing.id, { lineStyle: s.value })} style={{ flex: 1, height: 28, display: "flex", alignItems: "center", justifyContent: "center", background: drawing.lineStyle === s.value ? "var(--bg-hover)" : "transparent", border: drawing.lineStyle === s.value ? "1px solid var(--border-light)" : "1px solid var(--border)", borderRadius: "var(--radius-xs)", cursor: "pointer" }}>
              <svg width="28" height="2" viewBox="0 0 28 2"><line x1="0" y1="1" x2="28" y2="1" stroke="var(--text-primary)" strokeWidth="1.5" strokeDasharray={s.dash} /></svg>
            </button>
          ))}
        </div>
      </div>

      <div style={{ height: 1, background: "var(--border)" }} />

      {/* Actions */}
      <div style={{ display: "flex", gap: 4 }}>
        <button onClick={() => onUpdate(drawing.id, { locked: !drawing.locked })} style={{ flex: 1, height: 30, display: "flex", alignItems: "center", justifyContent: "center", gap: 5, background: "var(--bg-elevated)", color: drawing.locked ? "var(--accent-yellow)" : "var(--text-secondary)", border: "1px solid var(--border)", borderRadius: "var(--radius-xs)", fontSize: 10, cursor: "pointer" }}>
          {drawing.locked ? <IconLock /> : <IconUnlock />} {drawing.locked ? "Locked" : "Lock"}
        </button>
        <button onClick={() => { onDelete(drawing.id); onClose(); }} style={{ flex: 1, height: 30, display: "flex", alignItems: "center", justifyContent: "center", gap: 5, background: "rgba(239, 83, 80, 0.08)", color: "var(--accent-red)", border: "1px solid rgba(239, 83, 80, 0.2)", borderRadius: "var(--radius-xs)", fontSize: 10, cursor: "pointer" }}>
          <IconTrash /> Delete
        </button>
      </div>

      <style>{`@keyframes editorIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }`}</style>
    </div>
  );
}
