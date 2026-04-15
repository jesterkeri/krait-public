import { Link, useLocation } from "react-router-dom";
import { useState } from "react";

// ── Icons ───────────────────────────────────────────────────────────────

function IconDashboard({ filled }: { filled?: boolean }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></svg>;
}
function IconChart({ filled }: { filled?: boolean }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="12" width="4" height="9" rx="1" /><rect x="10" y="5" width="4" height="16" rx="1" /><rect x="17" y="8" width="4" height="13" rx="1" /></svg>;
}
function IconTraining({ filled }: { filled?: boolean }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z" /><path d="M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z" /></svg>;
}
function IconTrades({ filled }: { filled?: boolean }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M8 6h13M8 12h13M8 18h13" /><circle cx="3.5" cy="6" r="1.5" fill="currentColor" /><circle cx="3.5" cy="12" r="1.5" fill="currentColor" /><circle cx="3.5" cy="18" r="1.5" fill="currentColor" /></svg>;
}
function IconPositions({ filled }: { filled?: boolean }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2L2 7l10 5 10-5-10-5z" /><path d="M2 17l10 5 10-5" /><path d="M2 12l10 5 10-5" /></svg>;
}
function IconPerformance({ filled }: { filled?: boolean }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12" /></svg>;
}
function IconTools({ filled }: { filled?: boolean }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z" /></svg>;
}
function IconNews({ filled }: { filled?: boolean }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 22h16a2 2 0 002-2V4a2 2 0 00-2-2H8a2 2 0 00-2 2v16a2 2 0 01-2 2zm0 0a2 2 0 01-2-2V9" /><path d="M10 6h8M10 10h8M10 14h4" /></svg>;
}
function IconApprovals({ filled }: { filled?: boolean }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 11-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>;
}
function IconArbitrage({ filled }: { filled?: boolean }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="17 1 21 5 17 9" /><path d="M3 11V9a4 4 0 014-4h14" /><polyline points="7 23 3 19 7 15" /><path d="M21 13v2a4 4 0 01-4 4H3" /></svg>;
}
function IconSettings({ filled }: { filled?: boolean }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" stroke="currentColor" /><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" /></svg>;
}
function IconJobs({ filled }: { filled?: boolean }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>;
}
function IconSummary({ filled }: { filled?: boolean }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>;
}
function IconLeaderboard({ filled }: { filled?: boolean }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9H4.5a2.5 2.5 0 010-5C7 4 7 7 7 7" /><path d="M18 9h1.5a2.5 2.5 0 000-5C17 4 17 7 17 7" /><path d="M4 22h16" /><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20 7 22" /><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20 17 22" /><path d="M18 2H6v7a6 6 0 1012 0V2z" /></svg>;
}
function IconProfile({ filled }: { filled?: boolean }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>;
}

// ── Nav groups ──────────────────────────────────────────────────────────

interface NavItem { href: string; label: string; icon: React.ComponentType<{ filled?: boolean }> }

const MAIN_NAV: NavItem[] = [
  { href: "/", label: "Dashboard", icon: IconDashboard },
  { href: "/chart", label: "Chart", icon: IconChart },
  { href: "/arbitrage", label: "Arb & Yield", icon: IconArbitrage },
  { href: "/training", label: "Training", icon: IconTraining },
];
const DATA_NAV: NavItem[] = [
  { href: "/trades", label: "Trades", icon: IconTrades },
  { href: "/positions", label: "Positions", icon: IconPositions },
  { href: "/performance", label: "Performance", icon: IconPerformance },
  { href: "/tools", label: "Tools", icon: IconTools },
  { href: "/news", label: "News", icon: IconNews },
  { href: "/approvals", label: "Approvals", icon: IconApprovals },
];
const SYSTEM_NAV: NavItem[] = [
  { href: "/settings", label: "Settings", icon: IconSettings },
  { href: "/jobs", label: "Jobs", icon: IconJobs },
  { href: "/daily-summary", label: "Summary", icon: IconSummary },
  { href: "/leaderboard", label: "Leaderboard", icon: IconLeaderboard },
  { href: "/profile", label: "Profile", icon: IconProfile },
];

// ── NavGroup ────────────────────────────────────────────────────────────

function NavGroup({ items, pathname, expanded }: { items: NavItem[]; pathname: string; expanded: boolean }) {
  const isActive = (href: string) => href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 6,
        padding: "10px 6px",
        background: "#141414",
        borderRadius: 24,
        width: expanded ? 170 : 54,
        transition: "width 250ms ease",
        overflow: "hidden",
      }}
    >
      {items.map((item) => {
        const active = isActive(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            to={item.href}
            title={item.label}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: expanded ? 158 : 42,
              height: 42,
              borderRadius: expanded ? 14 : 21,
              color: active ? "#0b0e11" : "#4a4f5e",
              background: active ? "#c8cad0" : "transparent",
              transition: "all 250ms ease",
              textDecoration: "none",
              overflow: "hidden",
              flexShrink: 0,
            }}
          >
            {/* Icon always centered via fixed 42px box */}
            <span style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 42, height: 42, flexShrink: 0 }}>
              <Icon filled={active} />
            </span>
            {/* Label slides in */}
            <span
              style={{
                fontSize: 11,
                fontWeight: 500,
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                whiteSpace: "nowrap",
                color: active ? "#0b0e11" : "#4a4f5e",
                opacity: expanded ? 1 : 0,
                width: expanded ? 100 : 0,
                transition: "opacity 200ms ease 80ms, width 250ms ease",
                overflow: "hidden",
              }}
            >
              {item.label}
            </span>
          </Link>
        );
      })}
    </div>
  );
}

// ── Sidebar ─────────────────────────────────────────────────────────────

export function Sidebar() {
  const { pathname } = useLocation();
  const [expanded, setExpanded] = useState(false);

  return (
    <aside
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        height: "100%",
        width: expanded ? 190 : 68,
        paddingTop: 16,
        paddingBottom: 10,
        flexShrink: 0,
        overflow: "hidden",
        transition: "width 250ms ease",
      }}
    >
      {/* Logo */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          marginBottom: 24,
          overflow: "hidden",
          width: expanded ? 170 : 54,
          justifyContent: "center",
          transition: "width 250ms ease",
        }}
      >
        {/* Use same structure as nav items: 42px icon box centered in container */}
        <span style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 42, height: 42, flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 42, height: 42, borderRadius: "50%", background: "#c8cad0" }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path d="M12 2L4 7v10l8 5 8-5V7l-8-5z" fill="#0b0e11" stroke="#0b0e11" strokeWidth="1.5" strokeLinejoin="round" />
              <path d="M12 7v10" stroke="#c8cad0" strokeWidth="1.5" strokeLinecap="round" />
              <path d="M7 9.5l5 3 5-3" stroke="#c8cad0" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </span>
        <span
          className="heading"
          style={{
            fontSize: 10,
            textTransform: "uppercase",
            letterSpacing: "0.2em",
            color: "#4a4f5e",
            opacity: expanded ? 1 : 0,
            width: expanded ? 100 : 0,
            whiteSpace: "nowrap",
            overflow: "hidden",
            transition: "opacity 200ms ease 80ms, width 250ms ease",
          }}
        >
          KRAIT
        </span>
      </div>

      {/* Group 1 */}
      <NavGroup items={MAIN_NAV} pathname={pathname} expanded={expanded} />
      <div style={{ height: 64 }} />
      {/* Group 2 */}
      <NavGroup items={DATA_NAV} pathname={pathname} expanded={expanded} />
      {/* Spacer */}
      <div style={{ flex: 1 }} />
      {/* Group 3 */}
      <NavGroup items={SYSTEM_NAV} pathname={pathname} expanded={expanded} />
    </aside>
  );
}
