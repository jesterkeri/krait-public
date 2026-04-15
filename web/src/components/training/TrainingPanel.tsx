
import type { TrainingReplayState } from "@/hooks/useTrainingReplay";
import { SetupCard } from "./SetupCard";
import { ManualTradeLogger } from "./ManualTradeLogger";

interface Props {
  state: TrainingReplayState;
  instrument: string;
  timeframe: string;
  aiMode: boolean;
  currentPrice: number;
  onLogManualTrade: (direction: "long" | "short", entry: number, sl: number, tp: number) => void;
}

export function TrainingPanel({ state, instrument, timeframe, aiMode, currentPrice, onLogManualTrade }: Props) {
  const { setups, activeSetups, wins, losses, totalSetups, analyzing, lastAnalyzedBar } = state;
  const total = wins + losses;
  const winRate = total > 0 ? ((wins / total) * 100).toFixed(1) : "—";

  // Split setups by source
  const aiSetups = setups.filter((s) => s.grade !== "USER");
  const userSetups = setups.filter((s) => s.grade === "USER");

  return (
    <div style={{
      height: "100%",
      display: "flex",
      flexDirection: "column",
      background: "var(--bg-primary)",
      borderLeft: "1px solid var(--border)",
    }}>
      {/* Header */}
      <div style={{
        padding: "12px 16px",
        borderBottom: "1px solid var(--border)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{
            width: 8, height: 8, borderRadius: "50%",
            background: aiMode ? "var(--text-primary)" : "var(--accent-yellow)",
          }} />
          <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)" }}>
            {aiMode ? "AI Learning" : "Manual Learning"}
          </div>
        </div>
        <div style={{ fontSize: 11, color: "var(--text-secondary)", marginTop: 2 }}>
          {instrument} · {timeframe}
          {aiMode && analyzing && <span style={{ color: "var(--text-primary)" }}> · Analyzing...</span>}
        </div>
      </div>

      {/* Stats bar — always visible in both modes */}
      <div style={{
        padding: "8px 16px",
        borderBottom: "1px solid var(--border)",
        display: "flex",
        gap: 12,
        fontSize: 11,
      }}>
        <StatBadge label="Setups" value={String(totalSetups)} color="var(--text-primary)" />
        <StatBadge label="Pending" value={String(activeSetups.filter(s => s.status === "pending").length)} color="var(--accent-yellow)" />
        <StatBadge label="Active" value={String(activeSetups.filter(s => s.status === "active").length)} color="var(--accent-yellow)" />
        <StatBadge label="W" value={String(wins)} color="var(--accent-green)" />
        <StatBadge label="L" value={String(losses)} color="var(--accent-red)" />
        <StatBadge label="WR" value={`${winRate}%`} color={
          total > 0 ? (wins / total >= 0.5 ? "var(--accent-green)" : wins / total >= 0.4 ? "var(--accent-yellow)" : "var(--accent-red)") : "var(--text-secondary)"
        } />
      </div>

      {/* Adoption indicator — shows when user's manual trades qualify */}
      {!aiMode && userSetups.length >= 5 && total > 0 && (
        <div style={{
          margin: "8px 12px 0",
          padding: "6px 10px",
          borderRadius: 4,
          fontSize: 10,
          background: wins / total >= 0.5
            ? "rgba(46, 204, 142, 0.1)"
            : "rgba(239, 83, 80, 0.1)",
          border: `1px solid ${wins / total >= 0.5 ? "rgba(46, 204, 142, 0.3)" : "rgba(239, 83, 80, 0.3)"}`,
          color: wins / total >= 0.5 ? "var(--accent-green)" : "var(--accent-red)",
        }}>
          {wins / total >= 0.5
            ? `AI will adopt your strategy — ${winRate}% WR qualifies (≥50% with R:R ≥1:3)`
            : `WR too low for AI adoption — needs ≥50% (currently ${winRate}%)`}
        </div>
      )}

      {/* Manual trade logger — only in Manual mode */}
      {!aiMode && (
        <div style={{ padding: "8px 12px" }}>
          <ManualTradeLogger
            currentPrice={currentPrice}
            onLogTrade={onLogManualTrade}
            instrument={instrument}
          />
        </div>
      )}

      {/* Setup cards list */}
      <div style={{ flex: 1, overflowY: "auto", padding: "8px 12px" }}>
        {setups.length === 0 ? (
          <div style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            height: "100%",
            gap: 12,
            color: "var(--text-secondary)",
            fontSize: 12,
            textAlign: "center",
            padding: "0 20px",
          }}>
            <div className="heading" style={{ fontSize: 10, opacity: 0.3, textTransform: "uppercase", letterSpacing: "0.15em" }}>{aiMode ? "AI MODE" : "MANUAL MODE"}</div>
            <div>
              {aiMode
                ? "Step through bars — the AI will detect ICT setups and show them here."
                : "Log your trades as you step through. The AI learns from your decisions."}
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {[...setups].reverse().map((setup) => (
              <SetupCard key={setup.id} setup={setup} />
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div style={{
        padding: "8px 16px",
        borderTop: "1px solid var(--border)",
        fontSize: 10,
        color: "var(--text-secondary)",
        display: "flex",
        justifyContent: "space-between",
      }}>
        <span>{aiMode ? `AI: ${aiSetups.length} setups` : `User: ${userSetups.length} trades`}</span>
        <span>AI always learning</span>
      </div>
    </div>
  );
}

function StatBadge({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
      <span style={{ color: "var(--text-secondary)" }}>{label}</span>
      <span style={{ color, fontWeight: 600, fontFamily: "monospace" }}>{value}</span>
    </div>
  );
}
