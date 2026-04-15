
import { useState, useRef, useEffect, useMemo } from "react";
import { INSTRUMENT_GROUPS, type InstrumentGroup, type InstrumentEntry } from "@/types/chart";

interface Props {
  value: string;
  onChange: (instrument: string) => void;
  groups?: InstrumentGroup[];
}

function getCategoryColor(groupLabel: string): string {
  if (groupLabel.startsWith("Forex")) return "var(--accent-green)";
  if (groupLabel === "Commodities") return "var(--accent-yellow)";
  if (groupLabel === "Indices") return "var(--accent-blue)";
  if (groupLabel.startsWith("Spot") || groupLabel.startsWith("Perps")) return "#ff9800";
  return "var(--text-muted)";
}

function findInstrument(groups: InstrumentGroup[], value: string): { entry: InstrumentEntry; group: InstrumentGroup } | null {
  for (const g of groups) {
    const found = g.instruments.find((i) => i.value === value);
    if (found) return { entry: found, group: g };
  }
  // Fallback: search all groups
  for (const g of INSTRUMENT_GROUPS) {
    const found = g.instruments.find((i) => i.value === value);
    if (found) return { entry: found, group: g };
  }
  return null;
}

function IconChevron() {
  return (
    <svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M4 6l4 4 4-4" />
    </svg>
  );
}

export function InstrumentSelector({ value, onChange, groups: groupsProp }: Props) {
  const sourceGroups = groupsProp ?? INSTRUMENT_GROUPS;
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpen(false); setSearch(""); }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open]);

  // Focus search on open
  useEffect(() => {
    if (open) searchRef.current?.focus();
  }, [open]);

  // Filter instruments from the source groups
  const filteredGroups = useMemo(() => {
    if (!search.trim()) return sourceGroups;
    const q = search.toLowerCase();
    return sourceGroups
      .map((g) => ({
        ...g,
        instruments: g.instruments.filter(
          (i) => i.value.toLowerCase().includes(q) || i.label.toLowerCase().includes(q) || i.source.toLowerCase().includes(q),
        ),
      }))
      .filter((g) => g.instruments.length > 0);
  }, [search, sourceGroups]);

  const found = findInstrument(sourceGroups, value);
  const dotColor = found ? getCategoryColor(found.group.label) : "var(--text-muted)";
  const displayLabel = found?.entry.label ?? value.replace("_", "/");
  const displaySource = found?.entry.source ?? "";
  const displayType = found?.entry.type;

  return (
    <div ref={containerRef} style={{ position: "relative" }}>
      {/* Trigger */}
      <button
        onClick={() => setOpen(!open)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "6px 12px",
          background: "var(--bg-elevated)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-xs)",
          cursor: "pointer",
          transition: "border-color 150ms ease",
        }}
      >
        <span style={{ width: 6, height: 6, borderRadius: "50%", background: dotColor, flexShrink: 0 }} />
        <span style={{ fontFamily: "monospace", fontWeight: 600, fontSize: 13, color: "var(--text-primary)" }}>
          {displayLabel}
        </span>
        {displaySource && (
          <span style={{ fontSize: 9, color: "var(--text-muted)", letterSpacing: "0.04em" }}>
            {displaySource}
          </span>
        )}
        {displayType === "perps" && (
          <span style={{
            fontSize: 8, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em",
            color: "var(--accent-yellow)", background: "rgba(230, 200, 78, 0.1)",
            padding: "1px 4px", borderRadius: 3,
          }}>
            Perp
          </span>
        )}
        <span style={{ color: "var(--text-muted)", transition: "transform 150ms", transform: open ? "rotate(180deg)" : "none" }}>
          <IconChevron />
        </span>
      </button>

      {/* Dropdown */}
      {open && (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + 6px)",
            left: 0,
            width: 320,
            maxHeight: 460,
            overflowY: "auto",
            background: "var(--bg-surface)",
            border: "1px solid var(--border-light)",
            borderRadius: "var(--radius)",
            zIndex: 50,
            padding: "8px 0",
          }}
        >
          {/* Search */}
          <div style={{ padding: "0 8px 8px" }}>
            <input
              ref={searchRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search instruments..."
              style={{
                width: "100%",
                padding: "8px 10px",
                background: "var(--bg-elevated)",
                color: "var(--text-primary)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-sm)",
                fontSize: 12,
                outline: "none",
                fontFamily: "inherit",
              }}
            />
          </div>

          {/* Groups */}
          {filteredGroups.map((group) => (
            <div key={group.label}>
              <div
                className="heading"
                style={{
                  fontSize: 9,
                  textTransform: "uppercase",
                  letterSpacing: "0.2em",
                  color: "var(--text-muted)",
                  padding: "8px 14px 4px",
                }}
              >
                {group.label}
              </div>
              {group.instruments.map((inst) => {
                const isSelected = inst.value === value;
                return (
                  <button
                    key={inst.value}
                    onClick={() => {
                      onChange(inst.value);
                      setOpen(false);
                      setSearch("");
                    }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      width: "100%",
                      height: 34,
                      padding: "0 14px",
                      background: "transparent",
                      border: "none",
                      borderLeft: isSelected ? "2px solid var(--text-primary)" : "2px solid transparent",
                      cursor: "pointer",
                      transition: "background 100ms ease",
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = "var(--bg-hover)"}
                    onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
                  >
                    <span style={{ width: 5, height: 5, borderRadius: "50%", background: getCategoryColor(group.label), flexShrink: 0 }} />
                    <span style={{
                      fontFamily: "monospace",
                      fontSize: 12,
                      fontWeight: isSelected ? 600 : 400,
                      color: isSelected ? "var(--text-primary)" : "var(--text-secondary)",
                    }}>
                      {inst.label}
                    </span>
                    <div style={{ flex: 1 }} />
                    <span style={{ fontSize: 9, color: "var(--text-muted)" }}>
                      {inst.source}
                    </span>
                    {inst.type === "perps" && (
                      <span style={{
                        fontSize: 8, fontWeight: 600, textTransform: "uppercase",
                        color: "var(--accent-yellow)", background: "rgba(230, 200, 78, 0.1)",
                        padding: "1px 4px", borderRadius: 3, marginLeft: 2,
                      }}>
                        Perp
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}

          {filteredGroups.length === 0 && (
            <div style={{ padding: "16px", textAlign: "center", color: "var(--text-muted)", fontSize: 11 }}>
              No instruments found
            </div>
          )}
        </div>
      )}
    </div>
  );
}
