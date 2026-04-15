
import type { ReplayState } from "@/hooks/useReplay";

interface Props {
  state: ReplayState;
  speedLabel: string;
  aiMode: boolean;
  onToggleAiMode: () => void;
  onTogglePlay: () => void;
  onStepForward: () => void;
  onStepBack: () => void;
  onReset: () => void;
  onCycleSpeed: () => void;
  onStop: () => void;
  onJumpTo: (index: number) => void;
}

// ── SVG Icons ──────────────────────────────────────────────────────────

function IconPlay() {
  return <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor"><path d="M4 2l10 6-10 6V2z" /></svg>;
}
function IconPause() {
  return <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor"><rect x="3" y="2" width="3.5" height="12" rx="0.5" /><rect x="9.5" y="2" width="3.5" height="12" rx="0.5" /></svg>;
}
function IconStepBack() {
  return <svg width="11" height="11" viewBox="0 0 16 16" fill="currentColor"><rect x="2" y="3" width="2" height="10" rx="0.5" /><path d="M14 3L6 8l8 5V3z" /></svg>;
}
function IconStepFwd() {
  return <svg width="11" height="11" viewBox="0 0 16 16" fill="currentColor"><rect x="12" y="3" width="2" height="10" rx="0.5" /><path d="M2 3l8 5-8 5V3z" /></svg>;
}
function IconReset() {
  return <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 7l-3-3 3-3" /><path d="M1 4h9a4 4 0 010 8H6" /></svg>;
}
function IconClose() {
  return <svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M3 3l10 10M13 3L3 13" /></svg>;
}

export function ReplayControls({
  state,
  speedLabel,
  aiMode,
  onToggleAiMode,
  onTogglePlay,
  onStepForward,
  onStepBack,
  onReset,
  onCycleSpeed,
  onStop,
  onJumpTo,
}: Props) {
  const progress = state.totalBars > 0
    ? (state.visibleIndex / state.totalBars) * 100
    : 0;

  const btnStyle: React.CSSProperties = {
    background: "var(--bg-elevated)",
    color: "var(--text-primary)",
    border: "1px solid var(--border)",
    borderRadius: "var(--radius-xs)",
    padding: "5px 10px",
    fontSize: 11,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    minWidth: 32,
  };

  // Selection mode
  if (state.isSelecting) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 12,
          padding: "8px 12px",
          background: "var(--bg-surface)",
          borderTop: "1px solid var(--border)",
          flexShrink: 0,
        }}
      >
        <span className="heading" style={{ color: "var(--accent-yellow)", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.1em" }}>
          Click on the chart to select replay start point
        </span>
        <button onClick={onStop} style={{ ...btnStyle, color: "var(--accent-red)", border: "1px solid rgba(239, 83, 80, 0.3)" }}>
          Cancel
        </button>
      </div>
    );
  }

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 4,
        padding: "5px 8px",
        background: "var(--bg-surface)",
        borderTop: "1px solid var(--border)",
        flexShrink: 0,
        overflow: "hidden",
      }}
    >
      {/* AI / Manual toggle */}
      <button
        onClick={onToggleAiMode}
        style={{
          ...btnStyle,
          background: aiMode ? "var(--text-primary)" : "var(--bg-elevated)",
          color: aiMode ? "var(--bg-primary)" : "var(--text-secondary)",
          border: aiMode ? "1px solid var(--text-primary)" : "1px solid var(--border)",
          fontWeight: 600,
          flexShrink: 0,
        }}
        title={aiMode ? "AI analyzing — click for manual" : "Manual mode — click for AI analysis"}
      >
        {aiMode ? "AI" : "Manual"}
      </button>

      <div style={{ width: 1, height: 18, background: "var(--border)", flexShrink: 0 }} />

      {/* Transport */}
      <button onClick={onStepBack} style={btnStyle} title="Step back">
        <IconStepBack />
      </button>

      <button
        onClick={onTogglePlay}
        style={{
          ...btnStyle,
          background: state.isPlaying ? "var(--accent-red)" : "var(--accent-green)",
          border: "none",
          color: "#fff",
          fontWeight: 600,
          minWidth: 36,
        }}
        title={state.isPlaying ? "Pause" : "Play"}
      >
        {state.isPlaying ? <IconPause /> : <IconPlay />}
      </button>

      <button onClick={onStepForward} style={btnStyle} title="Step forward">
        <IconStepFwd />
      </button>

      <button onClick={onCycleSpeed} style={{ ...btnStyle, fontFamily: "monospace", fontSize: 10 }} title="Speed">
        {speedLabel}
      </button>

      {/* Progress bar */}
      <div style={{ display: "flex", alignItems: "center", flex: 1, gap: 6, minWidth: 0 }}>
        <div
          style={{
            flex: 1,
            height: 4,
            background: "var(--bg-elevated)",
            borderRadius: 2,
            cursor: "pointer",
            minWidth: 60,
          }}
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const pct = (e.clientX - rect.left) / rect.width;
            onJumpTo(Math.round(pct * state.totalBars));
          }}
        >
          <div
            style={{
              width: `${progress}%`,
              height: "100%",
              background: "var(--text-primary)",
              borderRadius: 2,
              transition: "width 0.1s",
            }}
          />
        </div>

        <span style={{ color: "var(--text-muted)", fontSize: 10, whiteSpace: "nowrap", flexShrink: 0, fontFamily: "monospace" }}>
          {state.visibleIndex}/{state.totalBars}
        </span>
      </div>

      <div style={{ width: 1, height: 18, background: "var(--border)", flexShrink: 0 }} />

      <button onClick={onReset} style={btnStyle} title="Reset">
        <IconReset />
      </button>

      <button
        onClick={onStop}
        style={{ ...btnStyle, color: "var(--accent-red)", border: "1px solid rgba(239, 83, 80, 0.3)" }}
        title="Exit replay"
      >
        <IconClose />
      </button>
    </div>
  );
}
