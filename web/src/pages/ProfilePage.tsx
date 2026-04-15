import { useState, useEffect } from "react";
import { Panel } from "@/components/ui/Panel";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { Badge } from "@/components/ui/Badge";
import { Toggle } from "@/components/ui/Toggle";
import { V, L, B } from "@/components/ui/typography";
import type { NotificationChannel, UserProfile } from "@/types/dashboard";
import { formatTimeAgo } from "@/lib/formatters";
import { authHeaders } from "@/lib/api";

/** OWS-supported chain metadata. */
interface OwsChainInfo {
  id: string;
  label: string;
  sublabel?: string;
  color: string;
  address: string;
  enabled: boolean;
}

const OWS_CHAINS: OwsChainInfo[] = [
  { id: "sui", label: "Sui", color: "#06b6d4", address: "", enabled: false },
  { id: "base", label: "Base", color: "#2962ff", address: "", enabled: false },
  { id: "solana", label: "Solana", color: "#9945FF", address: "", enabled: false },
  { id: "monad", label: "Monad", color: "#6f7390", address: "", enabled: false },
];

function truncateAddress(addr: string): string {
  if (addr.length <= 12) return addr;
  return addr.slice(0, 6) + "..." + addr.slice(-4);
}

const sectionLabelStyle = {
  color: "var(--text-muted)",
  display: "block" as const,
  marginBottom: 12,
  fontSize: 9,
  textTransform: "uppercase" as const,
  letterSpacing: "0.1em",
  fontWeight: 600,
};

const rowStyle = {
  display: "flex",
  alignItems: "center" as const,
  justifyContent: "space-between" as const,
  padding: "8px 10px",
  background: "var(--bg-elevated)",
  borderRadius: "var(--radius-xs)",
};

const outlineBtn = {
  padding: "6px 16px",
  background: "transparent",
  border: "1px solid var(--border)",
  borderRadius: "var(--radius-xs)",
  color: "var(--text-muted)",
  fontSize: 10,
  textTransform: "uppercase" as const,
  letterSpacing: "0.1em",
  fontWeight: 600,
  cursor: "pointer",
  transition: "all 150ms ease",
};

const dashedBtn = {
  width: "100%",
  padding: "8px",
  background: "transparent",
  border: "1px dashed var(--border-light)",
  borderRadius: "var(--radius-xs)",
  color: "var(--text-muted)",
  fontSize: 10,
  textTransform: "uppercase" as const,
  letterSpacing: "0.1em",
  fontWeight: 600,
  cursor: "pointer",
};

// ── OWS Wallet Panel ──────────────────────────────────────────────────

function OwsWalletPanel() {
  const [chains, setChains] = useState(OWS_CHAINS);
  const [walletCreated, setWalletCreated] = useState(false);
  const [creating, setCreating] = useState(false);
  const [walletError, setWalletError] = useState<string | null>(null);

  // Check if wallet already exists on mount
  useEffect(() => {
    fetch("/api/wallet", { headers: { ...authHeaders() }, signal: AbortSignal.timeout(5000) })
      .then((r) => r.json())
      .then((data) => {
        if (data.connected && data.chains) {
          setChains(data.chains.map((c: any) => ({
            id: c.id, label: c.label, sublabel: c.sublabel, color: c.color,
            address: c.address ?? "", enabled: c.connected ?? false,
          })));
          setWalletCreated(true);
        }
      })
      .catch(() => {});
  }, []);

  const handleCreateWallet = async () => {
    setCreating(true);
    setWalletError(null);
    try {
      const res = await fetch("/api/wallet/create", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
      });
      if (!res.ok) throw new Error("Failed to create wallet");
      const data = await res.json();
      if (data.chains) {
        setChains(data.chains.map((c: any) => ({
          id: c.id, label: c.label, sublabel: c.sublabel, color: c.color,
          address: c.address ?? "", enabled: c.connected ?? false,
        })));
        setWalletCreated(true);
      }
    } catch (err) {
      setWalletError(err instanceof Error ? err.message : "Wallet creation failed");
    } finally {
      setCreating(false);
    }
  };

  const toggleChain = (id: string) => {
    setChains((prev) => prev.map((c) => c.id === id ? { ...c, enabled: !c.enabled } : c));
  };

  const enabledCount = chains.filter((c) => c.enabled).length;

  return (
    <Panel className="p-4">
      <div className="flex items-center justify-between" style={{ marginBottom: 12 }}>
        <span className={L} style={{ ...sectionLabelStyle, marginBottom: 0 }}>OWS WALLET</span>
        <Badge variant={walletCreated ? "green" : "default"}>{walletCreated ? "CONNECTED" : "NOT CONNECTED"}</Badge>
      </div>

      {!walletCreated ? (
        <div className="flex flex-col items-center gap-3" style={{ padding: "20px 0" }}>
          <div style={{ padding: "12px 16px", background: "var(--bg-elevated)", borderRadius: "var(--radius-sm)", maxWidth: 320, textAlign: "center" }}>
            <span className={B} style={{ color: "var(--text-secondary)", fontSize: 11, lineHeight: 1.5 }}>
              Provision a non-custodial wallet with addresses on Krait&apos;s four launch chains. No raw keys exposed.
            </span>
          </div>
          {walletError && (
            <span style={{ fontSize: 11, color: "var(--accent-red)" }}>{walletError}</span>
          )}
          <button
            onClick={handleCreateWallet}
            disabled={creating}
            className="heading"
            style={{
              ...outlineBtn,
              color: "var(--text-primary)",
              border: "1px solid rgba(200, 202, 208, 0.3)",
              opacity: creating ? 0.5 : 1,
            }}
          >
            {creating ? "Creating wallet..." : "Create OWS Wallet"}
          </button>
        </div>
      ) : (
        <>
          {/* Wallet identity */}
          <div className="flex items-center justify-between" style={{ marginBottom: 16 }}>
            <div className="flex items-center gap-2">
              <div style={{
                width: 32, height: 32, borderRadius: "50%", background: "var(--bg-elevated)",
                border: "1px solid var(--border)",
                display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, color: "var(--text-primary)",
              }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="6" width="20" height="14" rx="2" />
                  <path d="M22 10H2" />
                </svg>
              </div>
              <div className="flex flex-col">
                <span className={V} style={{ color: "var(--text-primary)" }}>OWS Wallet</span>
                <span className={B} style={{ color: "var(--text-muted)", fontSize: 9 }}>
                  {enabledCount} / {chains.length} chains active
                </span>
              </div>
            </div>
            <div className="flex gap-2">
              <button className={B} style={{ ...outlineBtn, fontSize: 9, padding: "4px 10px" }}>Backup</button>
            </div>
          </div>

          {/* Chain toggles */}
          <div className="flex flex-col gap-1.5">
            {chains.map((chain) => (
              <div
                key={chain.id}
                style={{
                  ...rowStyle,
                  opacity: chain.enabled ? 1 : 0.5,
                  transition: "opacity 150ms ease",
                }}
              >
                <div className="flex items-center gap-2" style={{ flex: 1 }}>
                  <div style={{
                    width: 8, height: 8, borderRadius: "50%",
                    background: chain.color, flexShrink: 0,
                  }} />
                  <div className="flex flex-col">
                    <span className={V} style={{ color: "var(--text-primary)", fontSize: 11 }}>
                      {chain.label}
                    </span>
                    {chain.sublabel && (
                      <span className={B} style={{ color: "var(--text-muted)", fontSize: 8 }}>{chain.sublabel}</span>
                    )}
                  </div>
                </div>
                <span className={V} style={{ color: "var(--text-secondary)", fontSize: 10, flex: 1, textAlign: "center" }}>
                  {chain.address}
                </span>
                <Toggle checked={chain.enabled} onChange={() => toggleChain(chain.id)} />
              </div>
            ))}
          </div>

          {/* Copy all addresses */}
          <button className="heading" style={{ ...dashedBtn, marginTop: 8 }}>
            Copy All Addresses
          </button>

          {/* Spend Policies */}
          <div style={{ marginTop: 16 }}>
            <span className={L} style={{ ...sectionLabelStyle }}>SPEND POLICIES</span>
            <div className="flex flex-col gap-1.5">
              {[
                { label: "Max Trade Size", value: "5% of vault" },
                { label: "Daily Loss Limit", value: "8%" },
                { label: "Drawdown Halt", value: "15%" },
                { label: "Approved Contracts", value: "12" },
              ].map((p) => (
                <div key={p.label} style={rowStyle}>
                  <span className={B} style={{ color: "var(--text-secondary)", fontSize: 10 }}>{p.label}</span>
                  <div className="flex items-center gap-2">
                    <span className={V} style={{ color: "var(--text-primary)", fontSize: 11 }}>{p.value}</span>
                    <button className={B} style={{ background: "none", border: "none", color: "var(--accent-blue)", cursor: "pointer", fontSize: 9 }}>
                      Edit
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

    </Panel>
  );
}

// ── Broker Panel (one at a time) ──────────────────────────────────────


const BASIC_FEATURES = ["Agent trading", "5 instruments", "Email alerts", "Basic analytics"];
const PRO_FEATURES = ["Everything in Basic", "Follow top strategies", "15 instruments", "All notification channels", "API access", "Priority support"];

const defaultProfile: UserProfile = {
  username: "",
  email: "",
  avatarInitials: "",
  avatarColor: "var(--text-muted)",
  memberSince: "",
  tier: "basic",
  wallets: [],
  brokers: [],
  apiKeys: [],
  notifications: [],
};

export default function ProfilePage() {
  const [notifications, setNotifications] = useState<NotificationChannel[]>([]);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const profile = defaultProfile;

  const toggleNotification = (channel: string) => {
    setNotifications((prev) =>
      prev.map((n) => n.channel === channel ? { ...n, enabled: !n.enabled } : n)
    );
  };

  return (
    <div className="flex flex-col gap-4 h-full overflow-y-auto">
      {/* Header */}
      <SectionLabel className="mb-0">Profile & Settings</SectionLabel>

      {/* Account Info */}
      <Panel className="p-4">
        <span className={L} style={sectionLabelStyle}>ACCOUNT</span>
        <div className="flex items-center gap-4">
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: "50%",
              background: profile.avatarColor,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#fff",
              fontSize: 18,
              fontWeight: 600,
              flexShrink: 0,
            }}
          >
            {profile.avatarInitials}
          </div>
          <div className="flex flex-col gap-1">
            <span className={V} style={{ color: "var(--text-primary)" }}>{profile.username}</span>
            <span className={B} style={{ color: "var(--text-secondary)" }}>{profile.email}</span>
            <span className={B} style={{ color: "var(--text-muted)", fontSize: 10 }}>Member since {profile.memberSince}</span>
          </div>
          <div style={{ flex: 1 }} />
          <button className="heading" style={outlineBtn}>Edit</button>
        </div>
      </Panel>

      {/* Subscription */}
      <Panel className="p-4">
        <span className={L} style={sectionLabelStyle}>SUBSCRIPTION</span>
        <div className="flex items-center gap-3" style={{ marginBottom: 12 }}>
          <Badge variant={profile.tier === "pro" ? "green" : "blue"}>
            {profile.tier.toUpperCase()}
          </Badge>
          <span className={V} style={{ color: "var(--text-primary)" }}>
            {profile.tier === "basic" ? "$9" : "$29"}/mo
          </span>
        </div>
        <div className="grid grid-cols-2 gap-4" style={{ marginBottom: 12 }}>
          {/* Basic */}
          <div
            style={{
              padding: 12,
              borderRadius: "var(--radius-xs)",
              background: profile.tier === "basic" ? "var(--bg-elevated)" : "transparent",
              border: `1px solid ${profile.tier === "basic" ? "var(--border-light)" : "var(--border)"}`,
            }}
          >
            <span className={L} style={{ color: "var(--text-muted)", fontSize: 9, display: "block", marginBottom: 8 }}>BASIC — $9/MO</span>
            {BASIC_FEATURES.map((f) => (
              <div key={f} className="flex items-center gap-2" style={{ marginBottom: 4 }}>
                <span style={{ color: "var(--accent-green)", fontSize: 11 }}>&#10003;</span>
                <span className={B} style={{ color: "var(--text-secondary)", fontSize: 11 }}>{f}</span>
              </div>
            ))}
          </div>
          {/* Pro */}
          <div
            style={{
              padding: 12,
              borderRadius: "var(--radius-xs)",
              background: profile.tier === "pro" ? "var(--bg-elevated)" : "transparent",
              border: `1px solid ${profile.tier === "pro" ? "var(--border-light)" : "var(--border)"}`,
            }}
          >
            <span className={L} style={{ color: "var(--text-muted)", fontSize: 9, display: "block", marginBottom: 8 }}>PRO — $29/MO</span>
            {PRO_FEATURES.map((f) => (
              <div key={f} className="flex items-center gap-2" style={{ marginBottom: 4 }}>
                <span style={{ color: "var(--accent-green)", fontSize: 11 }}>&#10003;</span>
                <span className={B} style={{ color: "var(--text-secondary)", fontSize: 11 }}>{f}</span>
              </div>
            ))}
          </div>
        </div>
        {profile.tier === "basic" && (
          <button
            className="heading"
            style={{
              ...outlineBtn,
              color: "var(--accent-green)",
              border: "1px solid rgba(46, 204, 142, 0.4)",
            }}
          >
            Upgrade to Pro
          </button>
        )}
      </Panel>

      {/* Broker — single line */}
      <Panel className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className={L} style={{ color: "var(--text-muted)", fontSize: 9, textTransform: "uppercase", letterSpacing: "0.1em", fontWeight: 600 }}>BROKER</span>
            {profile.brokers.find((b) => b.status === "connected") ? (
              <>
                <span className={V} style={{ color: "var(--text-primary)" }}>{profile.brokers.find((b) => b.status === "connected")!.name}</span>
                <Badge variant="green">CONNECTED</Badge>
                <span className={B} style={{ color: "var(--text-muted)", fontSize: 10 }}>{profile.brokers.find((b) => b.status === "connected")!.apiKeyMasked}</span>
              </>
            ) : (
              <span className={B} style={{ color: "var(--text-muted)", fontSize: 11 }}>No broker connected</span>
            )}
          </div>
          <button
            className={B}
            style={{
              background: "none",
              border: "none",
              color: profile.brokers.find((b) => b.status === "connected") ? "var(--accent-red)" : "var(--accent-green)",
              cursor: "pointer",
              fontSize: 10,
            }}
          >
            {profile.brokers.find((b) => b.status === "connected") ? "Disconnect" : "Connect Broker"}
          </button>
        </div>
      </Panel>

      {/* OWS Wallet */}
      <OwsWalletPanel />

      {/* API Keys */}
      <Panel className="p-4">
        <span className={L} style={sectionLabelStyle}>API KEYS</span>
        <div className="flex flex-col gap-2">
          {profile.apiKeys.map((k) => (
            <div key={k.id} style={rowStyle}>
              <div className="flex items-center gap-3">
                <span className={V} style={{ color: "var(--text-primary)" }}>{k.name}</span>
                <span className={B} style={{ color: "var(--text-muted)", fontSize: 10 }}>
                  Created {formatTimeAgo(k.createdAt)}
                </span>
                <span className={B} style={{ color: "var(--text-muted)", fontSize: 10 }}>
                  Last used: {k.lastUsedAt ? formatTimeAgo(k.lastUsedAt) : "Never"}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className={V} style={{ color: "var(--text-secondary)", fontFamily: "monospace", fontSize: 11 }}>
                  {k.keyMasked}
                </span>
                <button className={B} style={{ background: "none", border: "none", color: "var(--text-secondary)", cursor: "pointer", fontSize: 10 }}>
                  Copy
                </button>
                <button className={B} style={{ background: "none", border: "none", color: "var(--accent-red)", cursor: "pointer", fontSize: 10 }}>
                  Revoke
                </button>
              </div>
            </div>
          ))}
          <button className="heading" style={dashedBtn}>+ Generate New Key</button>
        </div>
      </Panel>

      {/* Notifications */}
      <Panel className="p-4">
        <span className={L} style={sectionLabelStyle}>NOTIFICATIONS</span>
        <div className="flex flex-col gap-2">
          {notifications.map((n) => (
            <div key={n.channel} style={rowStyle}>
              <span className={V} style={{ color: "var(--text-primary)", textTransform: "capitalize" }}>
                {n.channel}
              </span>
              <div className="flex items-center gap-3">
                {n.enabled && n.threshold !== null && (
                  <span className={B} style={{ color: "var(--text-muted)", fontSize: 10 }}>
                    Alert at ${n.threshold}+ P&L
                  </span>
                )}
                <Toggle
                  checked={n.enabled}
                  onChange={() => toggleNotification(n.channel)}
                />
              </div>
            </div>
          ))}
        </div>
      </Panel>

      {/* Danger Zone */}
      <Panel className="p-4" style={{ border: "1px solid rgba(239, 83, 80, 0.3)" }}>
        <span className={L} style={{ ...sectionLabelStyle, color: "var(--accent-red)" }}>DANGER ZONE</span>
        <span className={B} style={{ color: "var(--text-secondary)", display: "block", marginBottom: 12, lineHeight: 1.5 }}>
          Permanently delete your account and all associated data. This action cannot be undone.
        </span>
        {!showDeleteConfirm ? (
          <button
            className="heading"
            onClick={() => setShowDeleteConfirm(true)}
            style={{
              padding: "8px 16px",
              background: "rgba(239, 83, 80, 0.08)",
              color: "var(--accent-red)",
              border: "1px solid rgba(239, 83, 80, 0.25)",
              borderRadius: "var(--radius-xs)",
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              cursor: "pointer",
              transition: "all 150ms ease",
            }}
          >
            Delete Account
          </button>
        ) : (
          <div className="flex items-center gap-3">
            <span className={B} style={{ color: "var(--accent-red)" }}>Are you sure?</span>
            <button
              className="heading"
              style={{
                padding: "6px 16px",
                background: "var(--accent-red)",
                color: "#fff",
                border: "none",
                borderRadius: "var(--radius-xs)",
                fontSize: 10,
                fontWeight: 600,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                cursor: "pointer",
              }}
            >
              Yes, Delete
            </button>
            <button
              className="heading"
              onClick={() => setShowDeleteConfirm(false)}
              style={{ ...outlineBtn }}
            >
              Cancel
            </button>
          </div>
        )}
      </Panel>
    </div>
  );
}
