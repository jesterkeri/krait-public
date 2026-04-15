
import { useState, type FormEvent } from "react";
import { useAuth } from "@/providers/AuthProvider";
import { Link, useNavigate } from "react-router-dom";

const CHAIN_NAMES = ["Sui", "Solana", "Base", "Monad", "Cosmos", "Tron", "TON", "XRPL", "Bitcoin", "Filecoin"];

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

export default function LoginPage() {
  const { login, isLoading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPw, setShowPw] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setSubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#0a0a0a" }}>
        <div style={{ width: 20, height: 20, border: "2px solid #1e1e1e", borderTopColor: "#c8cad0", borderRadius: "50%", animation: "spin 0.6s linear infinite" }} />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden" style={{ background: "#0a0a0a" }}>
      {/* Background grid */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `
            linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px)
          `,
          backgroundSize: "64px 64px",
          maskImage: "radial-gradient(ellipse 60% 50% at 50% 50%, black 30%, transparent 70%)",
          WebkitMaskImage: "radial-gradient(ellipse 60% 50% at 50% 50%, black 30%, transparent 70%)",
        }}
      />

      {/* Subtle radial glow */}
      <div
        className="absolute pointer-events-none"
        style={{
          width: 600,
          height: 600,
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          background: "radial-gradient(circle, rgba(200,202,208,0.03) 0%, transparent 70%)",
        }}
      />

      {/* Content */}
      <div className="relative z-10 w-full" style={{ maxWidth: 420, padding: "0 24px" }}>
        {/* Logo + tagline */}
        <div className="text-center mb-10">
          <div className="flex items-center gap-2.5 justify-center mb-4">
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: "#c8cad0",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
                fontSize: 18,
                color: "#0a0a0a",
                letterSpacing: "0.03em",
              }}
            >
              K
            </div>
            <span style={{ fontSize: 24, fontWeight: 400, color: "#c8cad0", letterSpacing: "0.06em", fontFamily: "'Bruno Ace', sans-serif" }}>
              KRAIT
            </span>
          </div>
          <p style={{ fontSize: 12, color: "#3e4352", letterSpacing: "0.15em", textTransform: "uppercase" }}>
            Autonomous Trading Agent
          </p>
        </div>

        {/* Card */}
        <div
          style={{
            background: "rgba(20,20,20,0.8)",
            border: "1px solid rgba(255,255,255,0.06)",
            borderRadius: 12,
            padding: "32px 28px 28px",
            backdropFilter: "blur(20px)",
          }}
        >
          <h2 style={{ fontSize: 16, fontWeight: 600, color: "#c8cad0", marginBottom: 2, letterSpacing: "0.02em" }}>
            Welcome back
          </h2>
          <p style={{ fontSize: 12, color: "#3e4352", marginBottom: 24 }}>
            Sign in to your trading dashboard
          </p>

          {error && (
            <div
              className="mb-4 px-3 py-2.5"
              style={{
                background: "rgba(239, 83, 80, 0.06)",
                color: "#ef5350",
                border: "1px solid rgba(239, 83, 80, 0.1)",
                fontSize: 12,
                borderRadius: 8,
              }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label className="block mb-1.5" style={{ fontSize: 11, color: "#6b7080", fontWeight: 500, letterSpacing: "0.05em" }}>
                EMAIL
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                placeholder="you@example.com"
                className="w-full px-3 py-2.5 rounded-lg outline-none"
                style={{
                  background: "rgba(10,10,10,0.6)",
                  border: "1px solid rgba(255,255,255,0.06)",
                  color: "#c8cad0",
                  fontSize: 13,
                }}
                onFocus={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.15)")}
                onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.06)")}
              />
            </div>

            <div>
              <label className="block mb-1.5" style={{ fontSize: 11, color: "#6b7080", fontWeight: 500, letterSpacing: "0.05em" }}>
                PASSWORD
              </label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  minLength={8}
                  placeholder="Enter password"
                  className="w-full px-3 py-2.5 rounded-lg outline-none"
                  style={{
                    background: "rgba(10,10,10,0.6)",
                    border: "1px solid rgba(255,255,255,0.06)",
                    color: "#c8cad0",
                    fontSize: 13,
                    paddingRight: 36,
                  }}
                  onFocus={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.15)")}
                  onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.06)")}
                />
                <button type="button" onClick={() => setShowPw(!showPw)} style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", padding: 4, color: "#6b7080" }}>
                  {showPw ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-lg font-semibold cursor-pointer disabled:opacity-50"
              style={{
                background: "#c8cad0",
                color: "#0a0a0a",
                border: "none",
                fontSize: 13,
                letterSpacing: "0.03em",
                marginTop: 8,
              }}
            >
              {submitting ? "Signing in..." : "Sign in"}
            </button>
          </form>
        </div>

        {/* Divider */}
        <div className="flex items-center gap-3 mt-5">
          <div className="flex-1 h-px" style={{ background: "rgba(255,255,255,0.06)" }} />
          <span style={{ fontSize: 10, color: "#3e4352", letterSpacing: "0.1em" }}>OR</span>
          <div className="flex-1 h-px" style={{ background: "rgba(255,255,255,0.06)" }} />
        </div>

        <a
          href="http://localhost:3000/api/auth/google"
          className="w-full mt-4 py-2.5 rounded-lg"
          style={{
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
          Continue with Google
        </a>

        <p className="mt-4 text-center" style={{ fontSize: 12, color: "#3e4352" }}>
          Don&apos;t have an account?{" "}
          <Link to="/auth/register" style={{ color: "#c8cad0", fontWeight: 500 }}>
            Create account
          </Link>
        </p>

        {/* Chain strip */}
        <div className="mt-12 text-center">
          <p style={{ fontSize: 9, color: "#3e4352", letterSpacing: "0.2em", textTransform: "uppercase", marginBottom: 10 }}>
            10 chains supported
          </p>
          <div className="flex items-center justify-center gap-3 flex-wrap">
            {CHAIN_NAMES.map((c) => (
              <span
                key={c}
                style={{
                  fontSize: 10,
                  color: "#3e4352",
                  padding: "3px 8px",
                  border: "1px solid rgba(255,255,255,0.04)",
                  borderRadius: 4,
                  letterSpacing: "0.04em",
                }}
              >
                {c}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Inline keyframes */}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
