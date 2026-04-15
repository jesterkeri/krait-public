import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { setApiAccessToken, API_BASE } from "@/lib/api";

export default function GoogleCallbackPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();

  useEffect(() => {
    const code = params.get("code");

    if (!code) {
      navigate("/auth/register?error=google_auth_failed", { replace: true });
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/auth/google/exchange`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code }),
        });
        if (!res.ok) throw new Error("exchange_failed");
        const { accessToken, refreshToken } = await res.json() as {
          accessToken: string;
          refreshToken: string;
        };
        if (cancelled) return;
        localStorage.setItem("krait_refresh_token", refreshToken);
        setApiAccessToken(accessToken);
        navigate("/", { replace: true });
      } catch {
        if (!cancelled) navigate("/auth/register?error=google_auth_failed", { replace: true });
      }
    })();

    return () => { cancelled = true; };
  }, [params, navigate]);

  return (
    <div style={{ height: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#0a0a0a" }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ width: 20, height: 20, border: "2px solid #1e1e1e", borderTopColor: "#c8cad0", borderRadius: "50%", animation: "spin 0.6s linear infinite", margin: "0 auto 12px" }} />
        <p style={{ color: "#6b7080", fontSize: 13 }}>Completing sign in...</p>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
