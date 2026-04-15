import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/providers/AuthProvider";

// Lazy-load pages
const DashboardPage = lazy(() => import("@/pages/DashboardPage"));
const ChartPage = lazy(() => import("@/pages/ChartPage"));
const TradesPage = lazy(() => import("@/pages/TradesPage"));
const PositionsPage = lazy(() => import("@/pages/PositionsPage"));
const PerformancePage = lazy(() => import("@/pages/PerformancePage"));
const ApprovalsPage = lazy(() => import("@/pages/ApprovalsPage"));
const ToolsPage = lazy(() => import("@/pages/ToolsPage"));
const SettingsPage = lazy(() => import("@/pages/SettingsPage"));
const JobsPage = lazy(() => import("@/pages/JobsPage"));
const DailySummaryPage = lazy(() => import("@/pages/DailySummaryPage"));
const NewsPage = lazy(() => import("@/pages/NewsPage"));
const TrainingPage = lazy(() => import("@/pages/TrainingPage"));
const ArbitragePage = lazy(() => import("@/pages/ArbitragePage"));
const LeaderboardPage = lazy(() => import("@/pages/LeaderboardPage"));
const ProfilePage = lazy(() => import("@/pages/ProfilePage"));
const LoginPage = lazy(() => import("@/pages/LoginPage"));
const RegisterPage = lazy(() => import("@/pages/RegisterPage"));
const GoogleCallbackPage = lazy(() => import("@/pages/GoogleCallbackPage"));

function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}

function PageLoader() {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: "var(--text-muted)" }}>
      Loading...
    </div>
  );
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <PageLoader />;
  if (!isAuthenticated) return <Navigate to="/auth/register" replace />;
  return <>{children}</>;
}

export function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Auth routes — no shell */}
        <Route path="/auth/login" element={<LoginPage />} />
        <Route path="/auth/register" element={<RegisterPage />} />
        <Route path="/auth/callback/google" element={<GoogleCallbackPage />} />

        {/* Dashboard routes — require auth + wrapped in AppShell */}
        <Route path="/*" element={
          <RequireAuth>
          <DashboardLayout>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/" element={<DashboardPage />} />
                <Route path="/chart" element={<ChartPage />} />
                <Route path="/arbitrage" element={<ArbitragePage />} />
                <Route path="/trades" element={<TradesPage />} />
                <Route path="/positions" element={<PositionsPage />} />
                <Route path="/performance" element={<PerformancePage />} />
                <Route path="/approvals" element={<ApprovalsPage />} />
                <Route path="/tools" element={<ToolsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/jobs" element={<JobsPage />} />
                <Route path="/daily-summary" element={<DailySummaryPage />} />
                <Route path="/news" element={<NewsPage />} />
                <Route path="/training" element={<TrainingPage />} />
                <Route path="/leaderboard" element={<LeaderboardPage />} />
                <Route path="/profile" element={<ProfilePage />} />
              </Routes>
            </Suspense>
          </DashboardLayout>
          </RequireAuth>
        } />
      </Routes>
    </Suspense>
  );
}
