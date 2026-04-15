
import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { setApiAccessToken } from "@/lib/api";

// ── Types ───────────────────────────────────────────────────────────────

interface AuthUser {
  id: string;
  email?: string;
  tier: string;
  walletAddress?: string;
  authProvider?: string;
}

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

interface AuthContextType extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | null>(null);

// ── Constants ───────────────────────────────────────────────────────────

const API_BASE = "/api";
const REFRESH_TOKEN_KEY = "krait_refresh_token";
const REFRESH_MARGIN_MS = 60_000; // refresh 1 minute before expiry

// ── Helpers ─────────────────────────────────────────────────────────────

function decodeJwtExp(token: string): number | null {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]!));
    return typeof payload.exp === "number" ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

// ── Provider ────────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    accessToken: null,
    isLoading: true,
    isAuthenticated: false,
  });

  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Schedule auto-refresh before token expires
  const scheduleRefresh = useCallback((token: string) => {
    if (refreshTimer.current) clearTimeout(refreshTimer.current);

    const exp = decodeJwtExp(token);
    if (!exp) return;

    const delay = Math.max(exp - Date.now() - REFRESH_MARGIN_MS, 5000);
    refreshTimer.current = setTimeout(() => {
      refreshAuth().catch(() => {
        // Refresh failed — user will be redirected to login on next API call
        setState((s) => ({
          ...s,
          user: null,
          accessToken: null,
          isAuthenticated: false,
        }));
      });
    }, delay);
  }, []);

  // Set auth state from a successful auth response
  const setAuthFromResponse = useCallback(
    (data: { user: AuthUser; accessToken: string; refreshToken: string }) => {
      localStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken);
      setApiAccessToken(data.accessToken);
      setState({
        user: data.user,
        accessToken: data.accessToken,
        isLoading: false,
        isAuthenticated: true,
      });
      scheduleRefresh(data.accessToken);
    },
    [scheduleRefresh],
  );

  // ── Login ─────────────────────────────────────────────────────────

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({ error: "Login failed" }));
        throw new Error(body.error ?? "Login failed");
      }

      const data = await res.json();
      setAuthFromResponse(data);
    },
    [setAuthFromResponse],
  );

  // ── Register ──────────────────────────────────────────────────────

  const register = useCallback(
    async (email: string, password: string) => {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({ error: "Registration failed" }));
        throw new Error(body.error ?? "Registration failed");
      }

      const data = await res.json();
      setAuthFromResponse(data);
    },
    [setAuthFromResponse],
  );

  // ── Logout ────────────────────────────────────────────────────────

  const logout = useCallback(async () => {
    if (refreshTimer.current) clearTimeout(refreshTimer.current);

    const token = state.accessToken;
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    setApiAccessToken(null);
    setState({
      user: null,
      accessToken: null,
      isLoading: false,
      isAuthenticated: false,
    });

    // Best-effort server-side logout
    if (token) {
      fetch(`${API_BASE}/auth/logout`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
  }, [state.accessToken]);

  // ── Refresh ───────────────────────────────────────────────────────

  const refreshAuth = useCallback(async (): Promise<boolean> => {
    const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
    if (!refreshToken) {
      setState((s) => ({ ...s, isLoading: false }));
      return false;
    }

    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
        signal: AbortSignal.timeout(3000),
      });

      if (!res.ok) {
        localStorage.removeItem(REFRESH_TOKEN_KEY);
        setState({
          user: null,
          accessToken: null,
          isLoading: false,
          isAuthenticated: false,
        });
        return false;
      }

      const data = await res.json();
      localStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken);

      // Decode user from the new access token
      try {
        const payload = JSON.parse(atob(data.accessToken.split(".")[1]!));
        setApiAccessToken(data.accessToken);
        setState({
          user: {
            id: payload.sub,
            email: payload.email,
            tier: payload.tier,
          },
          accessToken: data.accessToken,
          isLoading: false,
          isAuthenticated: true,
        });
        scheduleRefresh(data.accessToken);
      } catch {
        setState((s) => ({ ...s, isLoading: false }));
        return false;
      }

      return true;
    } catch {
      setState((s) => ({ ...s, isLoading: false }));
      return false;
    }
  }, [scheduleRefresh]);

  // ── Mount: try to restore session from refresh token ──────────────

  const mountedRef = useRef(false);
  useEffect(() => {
    if (mountedRef.current) return;
    mountedRef.current = true;
    refreshAuth();
    return () => {
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount only
  }, []);

  return (
    <AuthContext.Provider
      value={{
        ...state,
        login,
        register,
        logout,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
