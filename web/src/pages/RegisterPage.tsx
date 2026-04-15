
import { useState, type FormEvent } from "react";
import { useAuth } from "@/providers/AuthProvider";
import { Link, useNavigate } from "react-router-dom";
import { API_ORIGIN } from "@/lib/api";

function Eye() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOff() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}

const STATS = [
  { value: "4", label: "Chains" },
  { value: "FX+Crypto", label: "Markets" },
  { value: "24/7", label: "Agent" },
  { value: "Non-custodial", label: "Vaults" },
];

const FEATURES = [
  "Cross-chain arbitrage on Sui, Base, Solana",
  "On-chain FX via Mento on Monad",
  "Perps on Hyperliquid",
  "AI reasoning over charts, news, and past outcomes",
  "Non-custodial vaults — you own your funds",
  "Zero-fee USDC movement via Circle CCTP",
];

export default function RegisterPage() {
  const { register, isLoading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!ageConfirmed) { setError("You must confirm you are at least 18 years old"); return; }
    if (password !== confirm) { setError("Passwords do not match"); return; }
    if (password.length < 8) { setError("Password must be at least 8 characters"); return; }
    setSubmitting(true);
    try {
      await register(email, password);
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setSubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <div style={{ height: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#0a0a0a" }}>
        <div style={{ width: 20, height: 20, border: "2px solid #1e1e1e", borderTopColor: "#c8cad0", borderRadius: "50%", animation: "spin 0.6s linear infinite" }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "10px 12px",
    borderRadius: 8,
    background: "rgba(10,10,10,0.6)",
    border: "1px solid rgba(255,255,255,0.06)",
    color: "#c8cad0",
    fontSize: 13,
    outline: "none",
  };

  return (
    <div
      style={{
        height: "100vh",
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        background: "#0a0a0a",
        overflow: "hidden",
      }}
    >
      {/* ── Left: Branding ── */}
      <div
        style={{
          padding: "48px 52px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          borderRight: "1px solid rgba(255,255,255,0.04)",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* World map bg */}
        <div
          style={{
            position: "absolute", inset: 0, pointerEvents: "none",
            backgroundImage: "url(/map.svg)",
            backgroundSize: "cover",
            backgroundPosition: "center",
            backgroundRepeat: "no-repeat",
            opacity: 0.3,
            transform: "rotate(-30deg) scale(1.1)",
            maskImage: "radial-gradient(ellipse 90% 80% at 50% 50%, black 30%, transparent 80%)",
            WebkitMaskImage: "radial-gradient(ellipse 90% 80% at 50% 50%, black 30%, transparent 80%)",
          }}
        />

        <div style={{ position: "relative", zIndex: 1, flex: 1, display: "flex", flexDirection: "column", justifyContent: "center" }}>
          {/* Logo */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 48 }}>
            <div style={{
              width: 34, height: 34, borderRadius: 8, background: "#c8cad0",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontWeight: 800, fontSize: 16, color: "#0a0a0a",
            }}>
              K
            </div>
            <span style={{ fontSize: 20, fontWeight: 400, color: "#c8cad0", letterSpacing: "0.08em", fontFamily: "'Bruno Ace', sans-serif" }}>KRAIT</span>
          </div>

          {/* Headline */}
          <h1 style={{ fontSize: 30, fontWeight: 600, color: "#c8cad0", lineHeight: 1.25, marginBottom: 12, fontFamily: "'Inter', sans-serif" }}>
            Autonomous cross-chain
            <br />trading agent
          </h1>
          <p style={{ fontSize: 13, color: "#3e4352", lineHeight: 1.6, marginBottom: 36, maxWidth: 340 }}>
            Powered by Open Wallet Standard and Circle CCTP.
            One wallet. Ten chains. Zero manual bridging.
          </p>

          {/* Stats */}
          <div style={{ display: "flex", gap: 32, marginBottom: 36 }}>
            {STATS.map((s) => (
              <div key={s.label}>
                <div style={{ fontSize: 22, fontWeight: 700, color: "#c8cad0" }}>{s.value}</div>
                <div style={{ fontSize: 9, color: "#3e4352", letterSpacing: "0.12em", textTransform: "uppercase", marginTop: 2 }}>{s.label}</div>
              </div>
            ))}
          </div>

          {/* Features */}
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {FEATURES.map((f) => (
              <div key={f} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 4, height: 4, borderRadius: "50%", background: "#6b7080", flexShrink: 0 }} />
                <span style={{ fontSize: 12, color: "#6b7080" }}>{f}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ position: "relative", zIndex: 1, fontSize: 11, color: "#3e4352", letterSpacing: "0.05em" }}>
          OWS Hackathon 2026 &middot; Track B7: Cross-chain Arbitrage Agent
        </div>
      </div>

      {/* ── Right: Form ── */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "48px 40px",
          position: "relative",
          overflow: "auto",
        }}
      >
        {/* Subtle glow */}
        <div style={{
          position: "absolute", width: 500, height: 500, top: "50%", left: "50%",
          transform: "translate(-50%, -50%)", pointerEvents: "none",
          background: "radial-gradient(circle, rgba(200,202,208,0.02) 0%, transparent 70%)",
        }} />

        <div style={{ width: "100%", maxWidth: 380, position: "relative", zIndex: 1 }}>
          <h2 style={{ fontSize: 18, fontWeight: 600, color: "#c8cad0", marginBottom: 4 }}>
            Create your account
          </h2>
          <p style={{ fontSize: 12, color: "#3e4352", marginBottom: 28 }}>
            Start trading forex and crypto in under a minute.
          </p>

          {error && (
            <div style={{
              marginBottom: 16, padding: "8px 12px", borderRadius: 8,
              background: "rgba(239,83,80,0.06)", color: "#ef5350",
              border: "1px solid rgba(239,83,80,0.1)", fontSize: 12,
            }}>
              {error}
            </div>
          )}
          {info && (
            <div style={{
              marginBottom: 16, padding: "8px 12px", borderRadius: 8,
              background: "rgba(200,202,208,0.06)", color: "#6b7080",
              border: "1px solid rgba(255,255,255,0.06)", fontSize: 12,
            }}>
              {info}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <label style={{ display: "block", marginBottom: 6, fontSize: 11, color: "#6b7080", fontWeight: 500, letterSpacing: "0.06em" }}>EMAIL</label>
              <input
                type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                required autoComplete="email" placeholder="you@example.com"
                style={inputStyle}
                onFocus={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.15)")}
                onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.06)")}
              />
            </div>
            <div>
              <label style={{ display: "block", marginBottom: 6, fontSize: 11, color: "#6b7080", fontWeight: 500, letterSpacing: "0.06em" }}>PASSWORD</label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPw ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)}
                  required autoComplete="new-password" minLength={8} placeholder="Min 8 characters"
                  style={{ ...inputStyle, paddingRight: 36 }}
                  onFocus={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.15)")}
                  onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.06)")}
                />
                <button type="button" onClick={() => setShowPw(!showPw)} style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", padding: 4, color: "#6b7080" }}>
                  {showPw ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </div>
            <div>
              <label style={{ display: "block", marginBottom: 6, fontSize: 11, color: "#6b7080", fontWeight: 500, letterSpacing: "0.06em" }}>CONFIRM PASSWORD</label>
              <div style={{ position: "relative" }}>
                <input
                  type={showConfirm ? "text" : "password"} value={confirm} onChange={(e) => setConfirm(e.target.value)}
                  required autoComplete="new-password" minLength={8} placeholder="Repeat password"
                  style={{ ...inputStyle, paddingRight: 36 }}
                  onFocus={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.15)")}
                  onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.06)")}
                />
                <button type="button" onClick={() => setShowConfirm(!showConfirm)} style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", padding: 4, color: "#6b7080" }}>
                  {showConfirm ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </div>

            {/* Age confirmation */}
            <label style={{ display: "flex", alignItems: "flex-start", gap: 10, cursor: "pointer", marginTop: 4 }}>
              <input
                type="checkbox"
                checked={ageConfirmed}
                onChange={(e) => setAgeConfirmed(e.target.checked)}
                style={{ marginTop: 2, accentColor: "#c8cad0" }}
              />
              <span style={{ fontSize: 12, color: "#6b7080", lineHeight: 1.5 }}>
                I confirm that I am at least <span style={{ color: "#c8cad0", fontWeight: 500 }}>18 years old</span> and agree to the terms of service.
              </span>
            </label>

            <button
              type="submit" disabled={submitting || !ageConfirmed}
              style={{
                width: "100%", padding: "10px 0", borderRadius: 8, fontWeight: 600,
                background: ageConfirmed ? "#c8cad0" : "#2a2a2a", color: ageConfirmed ? "#0a0a0a" : "#3e4352", border: "none",
                fontSize: 13, letterSpacing: "0.03em", cursor: submitting || !ageConfirmed ? "not-allowed" : "pointer",
                marginTop: 4, opacity: submitting ? 0.5 : 1,
                transition: "background 0.2s, color 0.2s",
              }}
            >
              {submitting ? "Creating account..." : "Create account"}
            </button>
          </form>

          {/* Divider */}
          <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "20px 0" }}>
            <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.06)" }} />
            <span style={{ fontSize: 10, color: "#3e4352", letterSpacing: "0.1em" }}>OR</span>
            <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.06)" }} />
          </div>

          {/* Social sign-in */}
          <div style={{ display: "flex", gap: 10 }}>
            <a
              href={`${API_ORIGIN}/api/auth/google`}
              style={{
                flex: 1, padding: "10px 0", borderRadius: 8,
                background: "transparent", border: "1px solid rgba(255,255,255,0.08)",
                color: "#c8cad0", fontSize: 12, cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                textDecoration: "none",
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              Google
            </a>

            <button
              type="button"
              onClick={() => { setInfo("Apple sign-in coming soon"); setTimeout(() => setInfo(null), 3000); }}
              style={{
                flex: 1, padding: "10px 0", borderRadius: 8,
                background: "transparent", border: "1px solid rgba(255,255,255,0.08)",
                color: "#c8cad0", fontSize: 12, cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="#c8cad0">
                <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
              </svg>
              Apple
            </button>
          </div>

          <p style={{ marginTop: 20, textAlign: "center", fontSize: 12, color: "#3e4352" }}>
            Already have an account?{" "}
            <Link to="/auth/login" style={{ color: "#c8cad0", fontWeight: 500, textDecoration: "none" }}>Sign in</Link>
          </p>
        </div>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
