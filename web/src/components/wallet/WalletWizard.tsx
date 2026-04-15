import { useState } from "react";
import { authHeaders, API_ORIGIN } from "@/lib/api";

const API = API_ORIGIN ? `${API_ORIGIN}/api` : "/api";

interface WalletWizardProps {
  onComplete: (data: { chains: any[]; addresses: Record<string, string> }) => void;
  onClose: () => void;
}

type Step = "choose" | "create-backup" | "import-phrase" | "confirm" | "ready";

const FAUCETS: Record<string, string> = {
  Solana: "https://faucet.solana.com",
  Sui: "https://faucet.testnet.sui.io",
  Base: "https://www.coinbase.com/faucets/base-ethereum-goerli-faucet",
  Ethereum: "https://cloud.google.com/application/web3/faucet/ethereum/sepolia",
  Bitcoin: "https://bitcoinfaucet.uo1.net",
};

export function WalletWizard({ onComplete, onClose }: WalletWizardProps) {
  const [step, setStep] = useState<Step>("choose");
  const [mnemonic, setMnemonic] = useState("");
  const [importPhrase, setImportPhrase] = useState("");
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [creating, setCreating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [walletData, setWalletData] = useState<{ chains: any[]; addresses: Record<string, string> } | null>(null);
  const [copiedAddr, setCopiedAddr] = useState<string | null>(null);

  const handleCreate = async () => {
    setCreating(true);
    try {
      const res = await fetch(`${API}/wallet/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
      });
      const data = await res.json();
      if (data.ok && data.mnemonic) {
        setMnemonic(data.mnemonic);
        // Fetch balances for addresses
        const bRes = await fetch(`${API}/wallet/balances`, { headers: { ...authHeaders() } });
        const bData = await bRes.json();
        const addrs: Record<string, string> = {};
        (bData.chains ?? []).forEach((c: any) => { if (c.address) addrs[c.label ?? c.id] = c.address; });
        setWalletData({ chains: bData.chains ?? [], addresses: addrs });
        setStep("create-backup");
      } else if (data.ok && !data.mnemonic) {
        // Wallet already exists
        const bRes = await fetch(`${API}/wallet/balances`, { headers: { ...authHeaders() } });
        const bData = await bRes.json();
        const addrs: Record<string, string> = {};
        (bData.chains ?? []).forEach((c: any) => { if (c.address) addrs[c.label ?? c.id] = c.address; });
        setWalletData({ chains: bData.chains ?? [], addresses: addrs });
        setStep("ready");
      }
    } catch {
      setImportError("Failed to create wallet. Try again.");
    } finally {
      setCreating(false);
    }
  };

  const handleImport = async () => {
    const words = importPhrase.trim().split(/\s+/);
    if (words.length !== 24) {
      setImportError("Recovery phrase must be exactly 24 words.");
      return;
    }
    setCreating(true);
    setImportError(null);
    try {
      const res = await fetch(`${API}/wallet/import`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ mnemonic: importPhrase.trim() }),
      });
      const data = await res.json();
      if (data.ok) {
        const bRes = await fetch(`${API}/wallet/balances`, { headers: { ...authHeaders() } });
        const bData = await bRes.json();
        const addrs: Record<string, string> = {};
        (bData.chains ?? []).forEach((c: any) => { if (c.address) addrs[c.label ?? c.id] = c.address; });
        setWalletData({ chains: bData.chains ?? [], addresses: addrs });
        setStep("ready");
      } else {
        setImportError(data.error ?? "Invalid recovery phrase.");
      }
    } catch {
      setImportError("Connection error. Try again.");
    } finally {
      setCreating(false);
    }
  };

  const stepNumber = step === "choose" ? 1 : step === "create-backup" || step === "import-phrase" ? 2 : step === "confirm" ? 3 : 4;
  const stepLabels = ["Method", step === "import-phrase" ? "Import" : "Backup", "Confirm", "Ready"];

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 9999, background: "rgba(0,0,0,0.85)", backdropFilter: "blur(8px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <div style={{ background: "#111", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 14, width: "100%", maxWidth: 520, maxHeight: "90vh", overflow: "auto" }}>

        {/* Header */}
        <div className="flex items-center justify-between" style={{ padding: "16px 20px", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
          <div className="flex items-center gap-3">
            <div style={{ width: 30, height: 30, borderRadius: 8, background: "rgba(200,202,208,0.06)", border: "1px solid rgba(200,202,208,0.1)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 800, color: "#c8cad0" }}>K</div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600, color: "#c8cad0" }}>OWS Wallet Setup</div>
              <div style={{ fontSize: 10, color: "#3e4352" }}>Open Wallet Standard</div>
            </div>
          </div>
          <button onClick={onClose} style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 6, padding: "4px 8px", cursor: "pointer", color: "#6b7080", fontSize: 11 }}>
            Cancel
          </button>
        </div>

        {/* Progress bar */}
        <div className="flex items-center gap-1" style={{ padding: "12px 20px" }}>
          {stepLabels.map((label, i) => (
            <div key={i} className="flex items-center gap-1" style={{ flex: 1 }}>
              <div style={{
                width: 20, height: 20, borderRadius: "50%", fontSize: 9, fontWeight: 600,
                display: "flex", alignItems: "center", justifyContent: "center",
                background: i + 1 <= stepNumber ? "rgba(200,202,208,0.15)" : "rgba(255,255,255,0.03)",
                color: i + 1 <= stepNumber ? "#c8cad0" : "#3e4352",
                border: `1px solid ${i + 1 === stepNumber ? "rgba(200,202,208,0.3)" : "rgba(255,255,255,0.05)"}`,
              }}>{i + 1}</div>
              <span style={{ fontSize: 9, color: i + 1 <= stepNumber ? "#6b7080" : "#2a2d38", letterSpacing: "0.04em" }}>{label}</span>
              {i < 3 && <div style={{ flex: 1, height: 1, background: i + 1 < stepNumber ? "rgba(200,202,208,0.2)" : "rgba(255,255,255,0.04)", margin: "0 4px" }} />}
            </div>
          ))}
        </div>

        {/* Content */}
        <div style={{ padding: "8px 20px 24px" }}>

          {/* Step 1: Choose */}
          {step === "choose" && (
            <div className="flex flex-col gap-3">
              <div style={{ fontSize: 11, color: "#6b7080", lineHeight: 1.5, marginBottom: 4 }}>
                One seed phrase derives addresses for all 13 supported chains. Your keys are encrypted locally and never leave the device.
              </div>
              <button
                onClick={handleCreate}
                disabled={creating}
                style={{
                  padding: "16px 20px", borderRadius: 8, cursor: "pointer", textAlign: "left",
                  background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)",
                  transition: "all 0.12s",
                }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = "rgba(200,202,208,0.2)"; e.currentTarget.style.background = "rgba(255,255,255,0.04)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.06)"; e.currentTarget.style.background = "rgba(255,255,255,0.02)"; }}
              >
                <div style={{ fontSize: 13, fontWeight: 600, color: "#c8cad0", marginBottom: 3 }}>
                  {creating ? "Generating..." : "Create New Wallet"}
                </div>
                <div style={{ fontSize: 10, color: "#3e4352", lineHeight: 1.4 }}>
                  Generate a fresh 24-word recovery phrase with addresses on all chains.
                </div>
              </button>
              <button
                onClick={() => setStep("import-phrase")}
                style={{
                  padding: "16px 20px", borderRadius: 8, cursor: "pointer", textAlign: "left",
                  background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)",
                  transition: "all 0.12s",
                }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = "rgba(200,202,208,0.2)"; e.currentTarget.style.background = "rgba(255,255,255,0.04)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.06)"; e.currentTarget.style.background = "rgba(255,255,255,0.02)"; }}
              >
                <div style={{ fontSize: 13, fontWeight: 600, color: "#c8cad0", marginBottom: 3 }}>Import Existing Wallet</div>
                <div style={{ fontSize: 10, color: "#3e4352", lineHeight: 1.4 }}>
                  Restore a wallet by entering your 24-word recovery phrase.
                </div>
              </button>
            </div>
          )}

          {/* Step 2a: Backup mnemonic */}
          {step === "create-backup" && (
            <div className="flex flex-col gap-3">
              <div style={{ fontSize: 11, color: "#f59e0b", lineHeight: 1.5, padding: "8px 12px", background: "rgba(245,158,11,0.06)", border: "1px solid rgba(245,158,11,0.1)", borderRadius: 6 }}>
                Write down these 24 words in order. This is the ONLY way to recover your wallet. Never share it with anyone.
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 4, padding: 14, background: "rgba(10,10,10,0.6)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 8 }}>
                {mnemonic.split(" ").map((word, i) => (
                  <div key={i} className="flex items-center gap-1.5" style={{ padding: "3px 0" }}>
                    <span style={{ fontSize: 9, color: "#3e4352", width: 16, textAlign: "right" }}>{i + 1}</span>
                    <span style={{ fontSize: 11, color: "#c8cad0", fontFamily: "monospace" }}>{word}</span>
                  </div>
                ))}
              </div>
              <button onClick={() => { navigator.clipboard.writeText(mnemonic); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
                style={{ padding: "7px 0", background: "transparent", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 6, color: "#c8cad0", fontSize: 11, cursor: "pointer" }}>
                {copied ? "Copied" : "Copy to clipboard"}
              </button>
              <button onClick={() => setStep("confirm")}
                style={{ padding: "10px 0", borderRadius: 6, background: "#c8cad0", color: "#0a0a0a", border: "none", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
                I've written it down
              </button>
            </div>
          )}

          {/* Step 2b: Import phrase */}
          {step === "import-phrase" && (
            <div className="flex flex-col gap-3">
              <div style={{ fontSize: 11, color: "#6b7080", lineHeight: 1.5 }}>
                Enter your 24-word recovery phrase, separated by spaces.
              </div>
              <textarea
                value={importPhrase}
                onChange={(e) => { setImportPhrase(e.target.value); setImportError(null); }}
                placeholder="word1 word2 word3 ... word24"
                rows={4}
                style={{
                  padding: "12px", borderRadius: 8, resize: "none",
                  background: "rgba(10,10,10,0.6)", border: "1px solid rgba(255,255,255,0.06)",
                  color: "#c8cad0", fontSize: 12, fontFamily: "monospace", outline: "none", lineHeight: 1.6,
                }}
              />
              <div className="flex items-center justify-between">
                <span style={{ fontSize: 10, color: importPhrase.trim().split(/\s+/).filter(Boolean).length === 24 ? "#22c55e" : "#3e4352" }}>
                  {importPhrase.trim().split(/\s+/).filter(Boolean).length}/24 words
                </span>
                {importError && <span style={{ fontSize: 10, color: "#ef4444" }}>{importError}</span>}
              </div>
              <div className="flex gap-2">
                <button onClick={() => setStep("choose")}
                  style={{ flex: 1, padding: "10px 0", borderRadius: 6, background: "transparent", border: "1px solid rgba(255,255,255,0.08)", color: "#6b7080", fontSize: 12, cursor: "pointer" }}>
                  Back
                </button>
                <button onClick={handleImport} disabled={creating}
                  style={{ flex: 2, padding: "10px 0", borderRadius: 6, background: "#c8cad0", color: "#0a0a0a", border: "none", fontSize: 12, fontWeight: 600, cursor: "pointer", opacity: creating ? 0.5 : 1 }}>
                  {creating ? "Importing..." : "Import Wallet"}
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Confirm */}
          {step === "confirm" && (
            <div className="flex flex-col gap-3">
              <div style={{ fontSize: 11, color: "#6b7080", lineHeight: 1.5 }}>
                Confirm that you've securely stored your recovery phrase before proceeding.
              </div>
              <label className="flex items-start gap-2.5 cursor-pointer" style={{ padding: "12px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 8 }}>
                <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} style={{ marginTop: 2, accentColor: "#c8cad0" }} />
                <span style={{ fontSize: 11, color: "#c8cad0", lineHeight: 1.5 }}>
                  I have written down my 24-word recovery phrase and stored it securely. I understand that if I lose it, my wallet cannot be recovered.
                </span>
              </label>
              <button onClick={() => setStep("ready")} disabled={!confirmed}
                style={{ padding: "10px 0", borderRadius: 6, background: confirmed ? "#c8cad0" : "rgba(200,202,208,0.1)", color: confirmed ? "#0a0a0a" : "#3e4352", border: "none", fontSize: 12, fontWeight: 600, cursor: confirmed ? "pointer" : "not-allowed" }}>
                Continue
              </button>
            </div>
          )}

          {/* Step 4: Ready — deposit guidance */}
          {step === "ready" && walletData && (
            <div className="flex flex-col gap-3">
              <div style={{ fontSize: 11, color: "#22c55e", padding: "8px 12px", background: "rgba(34,197,94,0.06)", border: "1px solid rgba(34,197,94,0.1)", borderRadius: 6, display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ width: 7, height: 7, borderRadius: "50%", background: "#22c55e", boxShadow: "0 0 4px #22c55e" }} />
                Wallet connected — 13 chains active
              </div>

              <div style={{ fontSize: 10, color: "#6b7080", lineHeight: 1.5 }}>
                Copy any address below and send testnet tokens to start trading. The AI agent will detect deposits automatically.
              </div>

              <div style={{ maxHeight: 240, overflow: "auto", display: "flex", flexDirection: "column", gap: 2 }}>
                {walletData.chains.map((c: any) => {
                  const addr = c.address ?? walletData.addresses[c.label ?? c.id] ?? "";
                  const faucet = FAUCETS[c.label ?? c.id];
                  return (
                    <div key={c.id ?? c.label} className="flex items-center gap-2" style={{ padding: "6px 10px", background: "rgba(255,255,255,0.015)", borderRadius: 6, border: "1px solid rgba(255,255,255,0.03)" }}>
                      <span style={{ fontSize: 11, fontWeight: 500, color: "#c8cad0", width: 70, flexShrink: 0 }}>{c.label ?? c.id}</span>
                      <span style={{ fontSize: 9, fontFamily: "monospace", color: "#3e4352", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{addr}</span>
                      <button
                        onClick={() => { navigator.clipboard.writeText(addr); setCopiedAddr(c.label ?? c.id); setTimeout(() => setCopiedAddr(null), 1500); }}
                        style={{ fontSize: 9, color: copiedAddr === (c.label ?? c.id) ? "#22c55e" : "#6b7080", background: "none", border: "none", cursor: "pointer", flexShrink: 0 }}>
                        {copiedAddr === (c.label ?? c.id) ? "copied" : "copy"}
                      </button>
                      {faucet && (
                        <a href={faucet} target="_blank" rel="noopener noreferrer"
                          style={{ fontSize: 8, color: "#2962ff", textDecoration: "none", flexShrink: 0 }}>
                          faucet
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>

              <div style={{ padding: "10px 12px", background: "rgba(255,255,255,0.015)", borderRadius: 6, border: "1px solid rgba(255,255,255,0.04)" }}>
                <div style={{ fontSize: 10, fontWeight: 600, color: "#6b7080", marginBottom: 4 }}>How to fund your wallet</div>
                <div style={{ fontSize: 10, color: "#3e4352", lineHeight: 1.6 }}>
                  1. Copy an address above{"\n"}
                  2. Use a testnet faucet or send tokens from another wallet{"\n"}
                  3. Your balance updates automatically{"\n"}
                  4. The AI agent can bridge funds across chains via CCTP
                </div>
              </div>

              <button onClick={() => { if (walletData) onComplete(walletData); }}
                style={{ padding: "10px 0", borderRadius: 6, background: "#c8cad0", color: "#0a0a0a", border: "none", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
                Done
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
