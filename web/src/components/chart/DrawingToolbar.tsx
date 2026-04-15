
import { useState, useRef, useEffect, useCallback } from "react";
import type { DrawingTool } from "@/types/drawing";
import { DRAWING_COLORS } from "@/types/drawing";

interface Props {
  visible: boolean;
  activeTool: DrawingTool;
  activeColor: string;
  canUndo: boolean;
  canRedo: boolean;
  onToolChange: (tool: DrawingTool) => void;
  onColorChange: (color: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  onClearAll: () => void;
  onClose: () => void;
}

// ── SVG Icons (18x18) ──────────────────────────────────────────────────

function IconCursor() { return <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.3"><path d="M4 3l5 14 2.5-5.5L17 9L4 3z" /></svg>; }
function IconHLine() { return <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.3"><line x1="2" y1="10" x2="18" y2="10" /><circle cx="2" cy="10" r="1.5" fill="currentColor" /><circle cx="18" cy="10" r="1.5" fill="currentColor" /></svg>; }
function IconTrend() { return <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.3"><line x1="3" y1="16" x2="17" y2="4" /><circle cx="3" cy="16" r="1.5" fill="currentColor" /><circle cx="17" cy="4" r="1.5" fill="currentColor" /></svg>; }
function IconRay() { return <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.3"><line x1="3" y1="10" x2="18" y2="10" /><circle cx="3" cy="10" r="1.5" fill="currentColor" /><path d="M15 7l3 3-3 3" /></svg>; }
function IconRect() { return <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.3"><rect x="3" y="5" width="14" height="10" rx="0.5" /></svg>; }
function IconFib() { return <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.3" strokeDasharray="2.5 2"><line x1="2" y1="4" x2="18" y2="4" /><line x1="2" y1="8" x2="18" y2="8" /><line x1="2" y1="10" x2="18" y2="10" strokeDasharray="0" /><line x1="2" y1="12.5" x2="18" y2="12.5" /><line x1="2" y1="16" x2="18" y2="16" /></svg>; }
function IconText() { return <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.3"><path d="M5 4h10M10 4v12M7 16h6" /></svg>; }
function IconMeasure() { return <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.3"><path d="M3 17L17 3" /><path d="M3 17v-5M3 17h5" /><path d="M17 3v5M17 3h-5" /></svg>; }
function IconEraser() { return <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.3"><path d="M13 3l4 4-8 8H5L3 11l10-8z" /><line x1="9" y1="15" x2="17" y2="15" /></svg>; }
function IconUndo() { return <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M5 9l-4-4 4-4" /><path d="M1 5h12a5 5 0 010 10H7" /></svg>; }
function IconRedo() { return <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M15 9l4-4-4-4" /><path d="M19 5H7a5 5 0 000 10h6" /></svg>; }
function IconTrash() { return <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.3"><path d="M3 5h14M7 5V4a1 1 0 011-1h4a1 1 0 011 1v1M8 9v5M12 9v5" /><path d="M4 5l1 12a1 1 0 001 1h8a1 1 0 001-1l1-12" /></svg>; }
function IconGrip() { return <svg width="10" height="10" viewBox="0 0 16 16" fill="currentColor" opacity="0.4"><circle cx="5" cy="4" r="1.2"/><circle cx="11" cy="4" r="1.2"/><circle cx="5" cy="8" r="1.2"/><circle cx="11" cy="8" r="1.2"/><circle cx="5" cy="12" r="1.2"/><circle cx="11" cy="12" r="1.2"/></svg>; }

interface ToolDef { tool: DrawingTool; icon: React.FC; label: string; shortcut?: string }
const TOOL_GROUPS: { tools: ToolDef[] }[] = [
  { tools: [{ tool: "cursor", icon: IconCursor, label: "Cursor", shortcut: "Esc" }] },
  { tools: [{ tool: "horizontal-line", icon: IconHLine, label: "H-Line", shortcut: "H" }, { tool: "trend-line", icon: IconTrend, label: "Trend", shortcut: "T" }, { tool: "horizontal-ray", icon: IconRay, label: "Ray" }] },
  { tools: [{ tool: "rectangle", icon: IconRect, label: "Rect", shortcut: "R" }, { tool: "fibonacci", icon: IconFib, label: "Fib", shortcut: "F" }] },
  { tools: [{ tool: "text", icon: IconText, label: "Text" }, { tool: "measure", icon: IconMeasure, label: "Measure" }] },
  { tools: [{ tool: "eraser", icon: IconEraser, label: "Eraser" }] },
];

function ColorPicker({ activeColor, onChange }: { activeColor: string; onChange: (c: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div ref={ref} style={{ position: "relative", display: "flex", alignItems: "center" }}>
      <button onClick={() => setOpen(!open)} title="Drawing color" style={{ width: 20, height: 20, borderRadius: "50%", background: activeColor, border: "2px solid rgba(255,255,255,0.15)", cursor: "pointer", padding: 0 }} />
      {open && (
        <div style={{ position: "absolute", top: "calc(100% + 8px)", left: "50%", transform: "translateX(-50%)", display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6, padding: 8, background: "var(--bg-surface)", border: "1px solid var(--border-light)", borderRadius: "var(--radius-sm)", zIndex: 40 }}>
          {DRAWING_COLORS.map((color) => (
            <button key={color} onClick={() => { onChange(color); setOpen(false); }} style={{ width: 24, height: 24, borderRadius: "50%", background: color, border: activeColor === color ? "2px solid var(--text-primary)" : "2px solid transparent", cursor: "pointer", padding: 0 }} />
          ))}
        </div>
      )}
    </div>
  );
}

function Divider() { return <div style={{ width: 1, height: 20, background: "var(--border)", margin: "0 2px", flexShrink: 0 }} />; }

// ── Drag hook ──────────────────────────────────────────────────────────

function useDraggable(initialPos: { x: number; y: number }) {
  const [pos, setPos] = useState(initialPos);
  const dragging = useRef(false);
  const offset = useRef({ x: 0, y: 0 });

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    dragging.current = true;
    offset.current = { x: e.clientX - pos.x, y: e.clientY - pos.y };
    e.preventDefault();
  }, [pos]);

  useEffect(() => {
    const move = (e: MouseEvent) => {
      if (!dragging.current) return;
      setPos({ x: e.clientX - offset.current.x, y: e.clientY - offset.current.y });
    };
    const up = () => { dragging.current = false; };
    document.addEventListener("mousemove", move);
    document.addEventListener("mouseup", up);
    return () => { document.removeEventListener("mousemove", move); document.removeEventListener("mouseup", up); };
  }, []);

  return { pos, onMouseDown };
}

// ── Main Component ─────────────────────────────────────────────────────

export function DrawingToolbar({ visible, activeTool, activeColor, canUndo, canRedo, onToolChange, onColorChange, onUndo, onRedo, onClearAll, onClose }: Props) {
  const { pos, onMouseDown } = useDraggable({ x: 12, y: 12 });
  const ref = useRef<HTMLDivElement>(null);

  // Close on click outside
  useEffect(() => {
    if (!visible) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    // Delay to avoid closing immediately on the same click that opened it
    const timer = setTimeout(() => document.addEventListener("mousedown", handler), 50);
    return () => { clearTimeout(timer); document.removeEventListener("mousedown", handler); };
  }, [visible, onClose]);

  if (!visible) return null;

  return (
    <div
      ref={ref}
      style={{
        position: "absolute", top: pos.y, left: pos.x, zIndex: 30,
        display: "flex", alignItems: "center", gap: 2, padding: "4px 6px",
        background: "rgba(20, 20, 20, 0.92)", backdropFilter: "blur(8px)",
        border: "1px solid var(--border-light)", borderRadius: "var(--radius)",
        animation: "toolbarIn 150ms ease",
      }}
      data-drawing-toolbar
      onMouseDown={(e) => e.stopPropagation()}
    >
      {/* Drag handle */}
      <div
        onMouseDown={onMouseDown}
        style={{ cursor: "grab", padding: "4px 2px", display: "flex", alignItems: "center", flexShrink: 0 }}
        title="Drag to move"
      >
        <IconGrip />
      </div>
      <Divider />

      {TOOL_GROUPS.map((group, gi) => (
        <div key={gi} style={{ display: "contents" }}>
          {gi > 0 && <Divider />}
          {group.tools.map(({ tool, icon: Icon, label, shortcut }) => (
            <button
              key={tool} onClick={() => onToolChange(tool)}
              title={`${label}${shortcut ? ` (${shortcut})` : ""}`}
              style={{
                width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center",
                background: activeTool === tool ? "var(--text-primary)" : "transparent",
                color: activeTool === tool ? "var(--bg-primary)" : "var(--text-muted)",
                border: "none", borderRadius: "var(--radius-xs)", cursor: "pointer", transition: "all 120ms ease",
              }}
              onMouseEnter={(e) => { if (activeTool !== tool) { e.currentTarget.style.background = "var(--bg-hover)"; e.currentTarget.style.color = "var(--text-secondary)"; } }}
              onMouseLeave={(e) => { if (activeTool !== tool) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--text-muted)"; } }}
            >
              <Icon />
            </button>
          ))}
        </div>
      ))}

      <Divider />
      <ColorPicker activeColor={activeColor} onChange={onColorChange} />
      <Divider />

      <button onClick={onUndo} disabled={!canUndo} title="Undo" style={{ width: 32, height: 36, display: "flex", alignItems: "center", justifyContent: "center", background: "transparent", color: canUndo ? "var(--text-secondary)" : "var(--text-muted)", border: "none", borderRadius: "var(--radius-xs)", cursor: canUndo ? "pointer" : "default", opacity: canUndo ? 1 : 0.3 }}><IconUndo /></button>
      <button onClick={onRedo} disabled={!canRedo} title="Redo" style={{ width: 32, height: 36, display: "flex", alignItems: "center", justifyContent: "center", background: "transparent", color: canRedo ? "var(--text-secondary)" : "var(--text-muted)", border: "none", borderRadius: "var(--radius-xs)", cursor: canRedo ? "pointer" : "default", opacity: canRedo ? 1 : 0.3 }}><IconRedo /></button>
      <button onClick={onClearAll} title="Clear all" style={{ width: 32, height: 36, display: "flex", alignItems: "center", justifyContent: "center", background: "transparent", color: "var(--accent-red)", border: "none", borderRadius: "var(--radius-xs)", cursor: "pointer" }}><IconTrash /></button>

      <style>{`@keyframes toolbarIn { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }`}</style>
    </div>
  );
}
