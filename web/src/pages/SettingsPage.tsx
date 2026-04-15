import { useState } from "react";
import { Panel } from "@/components/ui/Panel";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { V, L, B } from "@/components/ui/typography";
import { Badge } from "@/components/ui/Badge";
import type { FeedbackRule } from "@/types/dashboard";

// ── Radio Group ───────────────────────────────────────────────────────

function RadioOption({ value, label, description, selected, onSelect }: {
  value: string; label: string; description: string; selected: boolean; onSelect: () => void;
}) {
  return (
    <button
      onClick={onSelect}
      className="flex items-start gap-3 text-left cursor-pointer"
      style={{
        width: "100%",
        padding: "10px 12px",
        background: selected ? "var(--bg-elevated)" : "transparent",
        border: selected ? "1px solid var(--border-light)" : "1px solid var(--border)",
        borderRadius: "var(--radius-xs)",
        transition: "all 150ms ease",
      }}
    >
      <div
        style={{
          width: 16, height: 16, borderRadius: "50%", marginTop: 1,
          border: selected ? "5px solid var(--text-primary)" : "2px solid var(--border-light)",
          background: selected ? "var(--bg-primary)" : "transparent",
          transition: "all 150ms ease",
          flexShrink: 0,
        }}
      />
      <div className="flex flex-col gap-0.5">
        <span className={V} style={{ color: selected ? "var(--text-primary)" : "var(--text-secondary)" }}>{label}</span>
        <span className={B} style={{ color: "var(--text-muted)", fontSize: 10, lineHeight: 1.4 }}>{description}</span>
      </div>
    </button>
  );
}

// ── Slider ────────────────────────────────────────────────────────────

function RiskSlider({ label, value, min, max, unit, onChange }: {
  label: string; value: number; min: number; max: number; unit: string; onChange: (v: number) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>{label}</span>
        <span className={V} style={{ color: "var(--text-primary)" }}>{value}{unit}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{
          width: "100%",
          height: 4,
          appearance: "none",
          background: "var(--bg-elevated)",
          borderRadius: 2,
          outline: "none",
          cursor: "pointer",
          accentColor: "var(--text-primary)",
        }}
      />
      <div className="flex justify-between">
        <span className={B} style={{ color: "var(--text-muted)", fontSize: 9 }}>{min}{unit}</span>
        <span className={B} style={{ color: "var(--text-muted)", fontSize: 9 }}>{max}{unit}</span>
      </div>
    </div>
  );
}

// ── Toggle ────────────────────────────────────────────────────────────

function Toggle({ label, checked, onChange }: {
  label: string; checked: boolean; onChange: (v: boolean) => void;
}) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className="flex items-center gap-2 cursor-pointer"
      style={{ background: "none", border: "none", padding: "4px 0" }}
    >
      <div
        style={{
          width: 32, height: 18, borderRadius: 9, padding: 2,
          background: checked ? "var(--text-primary)" : "var(--bg-elevated)",
          border: checked ? "none" : "1px solid var(--border-light)",
          transition: "all 150ms ease",
          display: "flex", alignItems: "center",
        }}
      >
        <div
          style={{
            width: 14, height: 14, borderRadius: "50%",
            background: checked ? "var(--bg-primary)" : "var(--text-muted)",
            transform: checked ? "translateX(14px)" : "translateX(0)",
            transition: "all 150ms ease",
          }}
        />
      </div>
      <span className={B} style={{ color: checked ? "var(--text-primary)" : "var(--text-muted)" }}>
        {label}
      </span>
    </button>
  );
}

// ── Preset selector ───────────────────────────────────────────────────

type Preset = "conservative" | "moderate" | "aggressive" | "custom";

const PRESETS: Record<Exclude<Preset, "custom">, { maxTrade: number; dailyLoss: number; drawdown: number; maxPos: number }> = {
  conservative: { maxTrade: 1, dailyLoss: 2, drawdown: 5, maxPos: 3 },
  moderate: { maxTrade: 3, dailyLoss: 5, drawdown: 10, maxPos: 5 },
  aggressive: { maxTrade: 5, dailyLoss: 8, drawdown: 15, maxPos: 8 },
};

// ── Main Page ──────────────────────────────────────────────────────────

export default function SettingsPage() {
  const [agentMode, setAgentMode] = useState<"autopilot" | "approval" | "hybrid">("autopilot");
  const [risk, setRisk] = useState({ maxTradePercent: 3, dailyLossLimit: 5, drawdownHalt: 10, maxOpenPositions: 5 });
  const [chains, setChains] = useState<Record<string, boolean>>({
    base: false,
    sui: false,
    solana: false,
    monad: false,
  });
  const [modes, setModes] = useState<Record<string, boolean>>({
    spot: false,
    forex: false,
    commodities: false,
    indices: false,
    perps: false,
    meme: false,
  });
  const [feedbackRules] = useState<FeedbackRule[]>([]);
  const [blacklist] = useState<string[]>([]);
  const [activePreset, setActivePreset] = useState<Preset>("moderate");

  const applyPreset = (preset: Exclude<Preset, "custom">) => {
    const p = PRESETS[preset];
    setRisk({ maxTradePercent: p.maxTrade, dailyLossLimit: p.dailyLoss, drawdownHalt: p.drawdown, maxOpenPositions: p.maxPos });
    setActivePreset(preset);
  };

  const totalBalance = 0; // Populated from wallet balances when connected
  const riskAmount = (totalBalance * risk.maxTradePercent / 100).toFixed(0);

  return (
    <div className="flex flex-col gap-4 h-full overflow-y-auto">
      <SectionLabel className="mb-0">Settings</SectionLabel>

      <div className="grid grid-cols-2 gap-4">
        {/* Agent Mode */}
        <Panel className="p-4">
          <span className={L} style={{ color: "var(--text-muted)", display: "block", marginBottom: 12 }}>AGENT MODE</span>
          <div className="flex flex-col gap-2">
            <RadioOption
              value="autopilot" label="Autopilot" description="Agent executes all A/A+ trades automatically"
              selected={agentMode === "autopilot"} onSelect={() => setAgentMode("autopilot")}
            />
            <RadioOption
              value="approval" label="Approval" description="Every trade requires your manual approval"
              selected={agentMode === "approval"} onSelect={() => setAgentMode("approval")}
            />
            <RadioOption
              value="hybrid" label="Hybrid" description="A+ trades execute, A trades need approval"
              selected={agentMode === "hybrid"} onSelect={() => setAgentMode("hybrid")}
            />
          </div>
        </Panel>

        {/* Risk Parameters */}
        <Panel className="p-4">
          <span className={L} style={{ color: "var(--text-muted)", display: "block", marginBottom: 12 }}>RISK PARAMETERS</span>
          <div className="flex flex-col gap-4">
            <RiskSlider
              label="Max Trade Size" value={risk.maxTradePercent} min={1} max={10} unit="%"
              onChange={(v) => { setRisk((p) => ({ ...p, maxTradePercent: v })); setActivePreset("custom"); }}
            />
            <RiskSlider
              label="Daily Loss Limit" value={risk.dailyLossLimit} min={1} max={15} unit="%"
              onChange={(v) => { setRisk((p) => ({ ...p, dailyLossLimit: v })); setActivePreset("custom"); }}
            />
            <RiskSlider
              label="Drawdown Halt" value={risk.drawdownHalt} min={3} max={25} unit="%"
              onChange={(v) => { setRisk((p) => ({ ...p, drawdownHalt: v })); setActivePreset("custom"); }}
            />
            <RiskSlider
              label="Max Open Positions" value={risk.maxOpenPositions} min={1} max={10} unit=""
              onChange={(v) => { setRisk((p) => ({ ...p, maxOpenPositions: v })); setActivePreset("custom"); }}
            />
          </div>
        </Panel>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Chains */}
        <Panel className="p-4">
          <span className={L} style={{ color: "var(--text-muted)", display: "block", marginBottom: 12 }}>CHAINS</span>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(chains).map(([chain, enabled]) => (
              <Toggle
                key={chain}
                label={chain.charAt(0).toUpperCase() + chain.slice(1)}
                checked={enabled}
                onChange={(v) => setChains((p) => ({ ...p, [chain]: v }))}
              />
            ))}
          </div>
        </Panel>

        {/* Execution Modes */}
        <Panel className="p-4">
          <span className={L} style={{ color: "var(--text-muted)", display: "block", marginBottom: 12 }}>EXECUTION MODES</span>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(modes).map(([mode, enabled]) => (
              <Toggle
                key={mode}
                label={mode.charAt(0).toUpperCase() + mode.slice(1)}
                checked={enabled}
                onChange={(v) => setModes((p) => ({ ...p, [mode]: v }))}
              />
            ))}
          </div>
        </Panel>
      </div>

      {/* Trading Presets */}
      <Panel className="p-4">
        <span className={L} style={{ color: "var(--text-muted)", display: "block", marginBottom: 12 }}>TRADING PRESETS</span>
        <div className="flex gap-2 mb-3">
          {(["conservative", "moderate", "aggressive", "custom"] as Preset[]).map((preset) => (
            <button
              key={preset}
              onClick={() => preset !== "custom" && applyPreset(preset)}
              className="heading cursor-pointer"
              style={{
                flex: 1,
                padding: "8px 12px",
                fontSize: 10,
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                borderRadius: "var(--radius-xs)",
                border: "1px solid",
                borderColor: activePreset === preset ? "var(--text-primary)" : "var(--border)",
                background: activePreset === preset ? "var(--text-primary)" : "transparent",
                color: activePreset === preset ? "var(--bg-primary)" : "var(--text-muted)",
                transition: "all 150ms ease",
              }}
            >
              {preset}
            </button>
          ))}
        </div>
        <span className={B} style={{ color: "var(--text-muted)", fontSize: 11 }}>
          At ${totalBalance.toLocaleString()}, risks up to ${riskAmount} per trade &middot; Max daily loss ${(totalBalance * risk.dailyLossLimit / 100).toFixed(0)} &middot; Halt at -${(totalBalance * risk.drawdownHalt / 100).toFixed(0)}
        </span>
      </Panel>

      <div className="grid grid-cols-2 gap-4">
        {/* Feedback Rules */}
        <Panel className="p-4">
          <span className={L} style={{ color: "var(--text-muted)", display: "block", marginBottom: 12 }}>FEEDBACK RULES</span>
          <div className="flex flex-col gap-2">
            {feedbackRules.map((rule, i) => (
              <div key={i} className="flex items-center justify-between" style={{ padding: "8px 10px", background: "var(--bg-elevated)", borderRadius: "var(--radius-xs)" }}>
                <span className={B} style={{ color: "var(--text-secondary)" }}>{rule.rule}</span>
                <button className={`${B} cursor-pointer`} style={{ color: "var(--accent-red)", background: "none", border: "none", fontSize: 10 }}>
                  Remove
                </button>
              </div>
            ))}
            <button
              className={`${L} cursor-pointer`}
              style={{
                padding: "8px 12px",
                background: "transparent",
                color: "var(--text-muted)",
                border: "1px dashed var(--border)",
                borderRadius: "var(--radius-xs)",
                fontSize: 10,
                textTransform: "uppercase",
                letterSpacing: "0.1em",
              }}
            >
              + Add Rule
            </button>
          </div>
        </Panel>

        {/* Blacklist */}
        <Panel className="p-4">
          <span className={L} style={{ color: "var(--text-muted)", display: "block", marginBottom: 12 }}>INSTRUMENT BLACKLIST</span>
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap gap-2">
              {blacklist.map((inst) => (
                <div key={inst} className="flex items-center gap-2" style={{ padding: "6px 10px", background: "var(--bg-elevated)", borderRadius: "var(--radius-xs)" }}>
                  <span className={V} style={{ color: "var(--text-secondary)" }}>{inst.replace("_", "/")}</span>
                  <button className={`${B} cursor-pointer`} style={{ color: "var(--accent-red)", background: "none", border: "none", fontSize: 10 }}>
                    &times;
                  </button>
                </div>
              ))}
            </div>
            <button
              className={`${L} cursor-pointer`}
              style={{
                padding: "8px 12px",
                background: "transparent",
                color: "var(--text-muted)",
                border: "1px dashed var(--border)",
                borderRadius: "var(--radius-xs)",
                fontSize: 10,
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                marginTop: 4,
              }}
            >
              + Add Instrument
            </button>
          </div>
        </Panel>
      </div>

      {/* Save */}
      <div className="flex justify-end">
        <button
          className="heading cursor-pointer"
          style={{
            padding: "10px 32px",
            fontSize: 11,
            textTransform: "uppercase",
            letterSpacing: "0.12em",
            background: "var(--text-primary)",
            color: "var(--bg-primary)",
            border: "none",
            borderRadius: "var(--radius-xs)",
            transition: "opacity 150ms ease",
          }}
        >
          Save Changes
        </button>
      </div>
    </div>
  );
}
