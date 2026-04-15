
interface Tab {
  key: string;
  label: string;
  count?: number;
}

interface TabBarProps {
  tabs: Tab[];
  activeKey: string;
  onTabChange: (key: string) => void;
  className?: string;
}

export function TabBar({ tabs, activeKey, onTabChange, className = "" }: TabBarProps) {
  return (
    <div
      className={`flex items-center h-9 px-4 gap-5 ${className}`}
      style={{ borderBottom: "1px solid var(--border)" }}
    >
      {tabs.map((tab) => (
        <button
          key={tab.key}
          onClick={() => onTabChange(tab.key)}
          className="heading uppercase tracking-[0.15em] cursor-pointer h-full"
          style={{
            fontSize: 9,
            color: activeKey === tab.key ? "var(--text-primary)" : "var(--text-muted)",
            background: "none",
            border: "none",
            borderBottom: activeKey === tab.key
              ? "2px solid var(--text-primary)"
              : "2px solid transparent",
          }}
        >
          {tab.label}{tab.count != null ? ` (${tab.count})` : ""}
        </button>
      ))}
    </div>
  );
}
