import { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { authHeaders } from "@/lib/api";
import { Panel } from "@/components/ui/Panel";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { TogglePill } from "@/components/ui/TogglePill";
import { PnlCell } from "@/components/ui/PnlCell";
import { V, L, B } from "@/components/ui/typography";
import type { BrokerTrade, CryptoTrade, QuantBreakdown } from "@/types/dashboard";

const brokerTradesDefault: BrokerTrade[] = [];
const cryptoTradesDefault: CryptoTrade[] = [];

// ── Filter Select ──────────────────────────────────────────────────────

function FilterSelect({ label, value, options, onChange }: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${B} font-mono cursor-pointer`}
        style={{
          background: "var(--bg-elevated)",
          color: "var(--text-secondary)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-xs)",
          padding: "3px 8px",
          fontSize: 11,
          outline: "none",
        }}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}

// ── Quant Breakdown Panel ──────────────────────────────────────────────

function QuantPanel({ q }: { q: QuantBreakdown }) {
  const items = [
    { label: "Confluence", value: `${(q.confluenceScore * 100).toFixed(0)}%` },
    { label: "ML Confidence", value: `${(q.mlConfidence * 100).toFixed(0)}%` },
    { label: "Kelly Size", value: `${q.kellySizing.toFixed(1)}%` },
    { label: "EV", value: `${q.ev.toFixed(2)}R` },
    { label: "R:R", value: q.rr.toFixed(1) },
  ];
  return (
    <div className="flex gap-6 flex-wrap">
      {items.map((it) => (
        <div key={it.label} className="flex flex-col gap-0.5">
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>{it.label}</span>
          <span className={V} style={{ color: "var(--text-primary)" }}>{it.value}</span>
        </div>
      ))}
    </div>
  );
}

// ── Expanded Row ───────────────────────────────────────────────────────

function ExpandedRow({ reasoning, quantBreakdown }: { reasoning: string; quantBreakdown: QuantBreakdown }) {
  return (
    <div
      style={{
        background: "var(--bg-elevated)",
        borderTop: "1px solid var(--border)",
        padding: "12px 16px",
      }}
    >
      <div className="flex flex-col gap-3">
        <div>
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 9, display: "block", marginBottom: 4 }}>
            REASONING
          </span>
          <span className={B} style={{ color: "var(--text-secondary)", lineHeight: 1.5 }}>
            {reasoning}
          </span>
        </div>
        <div>
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 9, display: "block", marginBottom: 6 }}>
            QUANT BREAKDOWN
          </span>
          <QuantPanel q={quantBreakdown} />
        </div>
      </div>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────

export default function TradesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const view = (searchParams.get("view") as "broker" | "crypto") || "broker";
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [brokerTrades, setBrokerTrades] = useState<BrokerTrade[]>(brokerTradesDefault);
  const [cryptoTrades, setCryptoTrades] = useState<CryptoTrade[]>(cryptoTradesDefault);

  // Fetch trades on mount
  useEffect(() => {
    fetch("/api/trades/demo", { headers: { ...authHeaders() }, signal: AbortSignal.timeout(5000) })
      .then((r) => r.json())
      .then((data) => {
        if (data.trades && Array.isArray(data.trades)) {
          const broker: BrokerTrade[] = [];
          const crypto: CryptoTrade[] = [];
          for (const t of data.trades) {
            if (t.chain || t.dex || t.gasFees !== undefined) {
              crypto.push(t as CryptoTrade);
            } else {
              broker.push(t as BrokerTrade);
            }
          }
          setBrokerTrades(broker);
          setCryptoTrades(crypto);
        }
      })
      .catch(() => {});
  }, []);

  // Filters
  const [brokerFilters, setBrokerFilters] = useState({
    instrument: "all",
    direction: "all",
    status: "all",
    strategy: "all",
  });
  const [cryptoFilters, setCryptoFilters] = useState({
    instrument: "all",
    direction: "all",
    status: "all",
    chain: "all",
    dex: "all",
    mode: "all",
  });
  const [showFilters, setShowFilters] = useState(false);

  // Derive filter options from data
  const brokerInstruments = useMemo(() => [...new Set(brokerTrades.map((t) => t.instrument))], [brokerTrades]);
  const brokerStrategies = useMemo(() => [...new Set(brokerTrades.map((t) => t.strategy))], [brokerTrades]);
  const cryptoInstruments = useMemo(() => [...new Set(cryptoTrades.map((t) => t.instrument))], [cryptoTrades]);
  const cryptoChains = useMemo(() => [...new Set(cryptoTrades.map((t) => t.chain))], [cryptoTrades]);
  const cryptoDexes = useMemo(() => [...new Set(cryptoTrades.map((t) => t.dex))], [cryptoTrades]);
  const cryptoModes = useMemo(() => [...new Set(cryptoTrades.map((t) => t.mode))], [cryptoTrades]);

  // Filtered data
  const filteredBrokerTrades = useMemo(() => {
    let data = [...brokerTrades];
    if (brokerFilters.instrument !== "all") data = data.filter((t) => t.instrument === brokerFilters.instrument);
    if (brokerFilters.direction !== "all") data = data.filter((t) => t.direction === brokerFilters.direction);
    if (brokerFilters.status !== "all") data = data.filter((t) => t.status === brokerFilters.status);
    if (brokerFilters.strategy !== "all") data = data.filter((t) => t.strategy === brokerFilters.strategy);
    return data;
  }, [brokerFilters, brokerTrades]);

  const filteredCryptoTrades = useMemo(() => {
    let data = [...cryptoTrades];
    if (cryptoFilters.instrument !== "all") data = data.filter((t) => t.instrument === cryptoFilters.instrument);
    if (cryptoFilters.direction !== "all") data = data.filter((t) => t.direction === cryptoFilters.direction);
    if (cryptoFilters.status !== "all") data = data.filter((t) => t.status === cryptoFilters.status);
    if (cryptoFilters.chain !== "all") data = data.filter((t) => t.chain === cryptoFilters.chain);
    if (cryptoFilters.dex !== "all") data = data.filter((t) => t.dex === cryptoFilters.dex);
    if (cryptoFilters.mode !== "all") data = data.filter((t) => t.mode === cryptoFilters.mode);
    return data;
  }, [cryptoFilters, cryptoTrades]);

  const setView = (v: "broker" | "crypto") => {
    setSearchParams({ view: v });
    setExpandedId(null);
  };

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  // ── Broker columns ─────────────────────────────────────────────────

  const brokerColumns: Column<BrokerTrade>[] = useMemo(() => [
    {
      key: "instrument", label: "Instrument", render: (r) => (
        <span className={V} style={{ color: "var(--text-primary)" }}>{r.instrument.replace("_", "/")}</span>
      ),
    },
    {
      key: "direction", label: "Dir", render: (r) => (
        <Badge variant={r.direction === "long" ? "green" : "red"}>
          {r.direction.toUpperCase()}
        </Badge>
      ),
    },
    { key: "lots", label: "Lots", align: "right" as const },
    { key: "entryPrice", label: "Entry", align: "right" as const },
    {
      key: "exitPrice", label: "Exit", align: "right" as const, render: (r) => (
        <span className={V} style={{ color: "var(--text-secondary)" }}>
          {r.exitPrice ?? "—"}
        </span>
      ),
    },
    {
      key: "pips", label: "Pips", align: "right" as const, render: (r) => (
        <PnlCell value={r.pips ?? "—"} />
      ),
    },
    {
      key: "pnl", label: "P&L", align: "right" as const, render: (r) => (
        <PnlCell value={r.pnl} />
      ),
    },
    { key: "fees", label: "Fees", align: "right" as const },
    { key: "duration", label: "Duration" },
    { key: "strategy", label: "Strategy", render: (r) => (
      <span className={B} style={{ color: "var(--text-secondary)", fontSize: 11 }}>{r.strategy}</span>
    )},
    {
      key: "grade", label: "Grade", render: (r) => (
        <Badge variant={r.grade === "A+" ? "green" : "default"}>{r.grade}</Badge>
      ),
    },
    {
      key: "status", label: "Status", render: (r) => (
        <Badge variant={r.status === "open" ? "blue" : r.status === "closed" ? "default" : "yellow"}>
          {r.status.toUpperCase()}
        </Badge>
      ),
    },
  ], []);

  // ── Crypto columns ─────────────────────────────────────────────────

  const cryptoColumns: Column<CryptoTrade>[] = useMemo(() => [
    {
      key: "instrument", label: "Instrument", render: (r) => (
        <span className={V} style={{ color: "var(--text-primary)" }}>{r.instrument.replace("_", "/")}</span>
      ),
    },
    {
      key: "direction", label: "Dir", render: (r) => (
        <Badge variant={r.direction === "long" ? "green" : "red"}>
          {r.direction.toUpperCase()}
        </Badge>
      ),
    },
    { key: "size", label: "Size", align: "right" as const },
    { key: "entryPrice", label: "Entry", align: "right" as const },
    {
      key: "exitPrice", label: "Exit", align: "right" as const, render: (r) => (
        <span className={V} style={{ color: "var(--text-secondary)" }}>
          {r.exitPrice ?? "—"}
        </span>
      ),
    },
    {
      key: "pnl", label: "P&L", align: "right" as const, render: (r) => (
        <PnlCell value={r.pnl} />
      ),
    },
    { key: "gasFees", label: "Gas", align: "right" as const },
    {
      key: "chain", label: "Chain", render: (r) => (
        <Badge variant="default">{r.chain}</Badge>
      ),
    },
    {
      key: "dex", label: "DEX", render: (r) => (
        <span className={B} style={{ color: "var(--text-secondary)", fontSize: 11 }}>{r.dex}</span>
      ),
    },
    {
      key: "mode", label: "Mode", render: (r) => (
        <Badge variant={r.mode === "perps" ? "yellow" : "default"}>
          {r.mode.toUpperCase()}
        </Badge>
      ),
    },
    { key: "strategy", label: "Strategy", render: (r) => (
      <span className={B} style={{ color: "var(--text-secondary)", fontSize: 11 }}>{r.strategy}</span>
    )},
    {
      key: "grade", label: "Grade", render: (r) => (
        <Badge variant={r.grade === "A+" ? "green" : "default"}>{r.grade}</Badge>
      ),
    },
  ], []);

  const activeTrades = view === "broker" ? filteredBrokerTrades : filteredCryptoTrades;
  const totalBroker = brokerTrades.length;
  const totalCrypto = cryptoTrades.length;

  // Render expanded content for any trade
  const renderExpanded = (trade: BrokerTrade | CryptoTrade) => (
    <ExpandedRow reasoning={trade.reasoning} quantBreakdown={trade.quantBreakdown} />
  );

  return (
    <div className="flex flex-col gap-4 h-full overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <SectionLabel className="mb-0">Trade History</SectionLabel>

        <div className="flex items-center gap-2">
          <TogglePill active={view === "broker"} label="Broker" count={totalBroker} onClick={() => setView("broker")} />
          <TogglePill active={view === "crypto"} label="Crypto" count={totalCrypto} onClick={() => setView("crypto")} />

          <div style={{ width: 1, height: 20, background: "var(--border)", margin: "0 4px" }} />

          <button
            onClick={() => setShowFilters((p) => !p)}
            className="heading cursor-pointer"
            style={{
              fontSize: 9,
              textTransform: "uppercase",
              letterSpacing: "0.12em",
              padding: "5px 10px",
              borderRadius: "var(--radius-xs)",
              border: "1px solid var(--border)",
              background: showFilters ? "var(--bg-elevated)" : "transparent",
              color: showFilters ? "var(--text-secondary)" : "var(--text-muted)",
              transition: "all 200ms ease",
            }}
          >
            Filters
          </button>
        </div>
      </div>

      {/* Filters */}
      {showFilters && (
        <Panel className="px-4 py-3">
          {view === "broker" ? (
            <div className="flex items-center gap-4 flex-wrap">
              <FilterSelect
                label="Instrument"
                value={brokerFilters.instrument}
                options={[{ value: "all", label: "All" }, ...brokerInstruments.map((i) => ({ value: i, label: i.replace("_", "/") }))]}
                onChange={(v) => setBrokerFilters((p) => ({ ...p, instrument: v }))}
              />
              <FilterSelect
                label="Direction"
                value={brokerFilters.direction}
                options={[{ value: "all", label: "All" }, { value: "long", label: "Long" }, { value: "short", label: "Short" }]}
                onChange={(v) => setBrokerFilters((p) => ({ ...p, direction: v }))}
              />
              <FilterSelect
                label="Status"
                value={brokerFilters.status}
                options={[{ value: "all", label: "All" }, { value: "open", label: "Open" }, { value: "closed", label: "Closed" }]}
                onChange={(v) => setBrokerFilters((p) => ({ ...p, status: v }))}
              />
              <FilterSelect
                label="Strategy"
                value={brokerFilters.strategy}
                options={[{ value: "all", label: "All" }, ...brokerStrategies.map((s) => ({ value: s, label: s }))]}
                onChange={(v) => setBrokerFilters((p) => ({ ...p, strategy: v }))}
              />
            </div>
          ) : (
            <div className="flex items-center gap-4 flex-wrap">
              <FilterSelect
                label="Instrument"
                value={cryptoFilters.instrument}
                options={[{ value: "all", label: "All" }, ...cryptoInstruments.map((i) => ({ value: i, label: i.replace("_", "/") }))]}
                onChange={(v) => setCryptoFilters((p) => ({ ...p, instrument: v }))}
              />
              <FilterSelect
                label="Direction"
                value={cryptoFilters.direction}
                options={[{ value: "all", label: "All" }, { value: "long", label: "Long" }, { value: "short", label: "Short" }]}
                onChange={(v) => setCryptoFilters((p) => ({ ...p, direction: v }))}
              />
              <FilterSelect
                label="Status"
                value={cryptoFilters.status}
                options={[{ value: "all", label: "All" }, { value: "open", label: "Open" }, { value: "closed", label: "Closed" }]}
                onChange={(v) => setCryptoFilters((p) => ({ ...p, status: v }))}
              />
              <FilterSelect
                label="Chain"
                value={cryptoFilters.chain}
                options={[{ value: "all", label: "All" }, ...cryptoChains.map((c) => ({ value: c, label: c }))]}
                onChange={(v) => setCryptoFilters((p) => ({ ...p, chain: v }))}
              />
              <FilterSelect
                label="DEX"
                value={cryptoFilters.dex}
                options={[{ value: "all", label: "All" }, ...cryptoDexes.map((d) => ({ value: d, label: d }))]}
                onChange={(v) => setCryptoFilters((p) => ({ ...p, dex: v }))}
              />
              <FilterSelect
                label="Mode"
                value={cryptoFilters.mode}
                options={[{ value: "all", label: "All" }, ...cryptoModes.map((m) => ({ value: m, label: m.charAt(0).toUpperCase() + m.slice(1) }))]}
                onChange={(v) => setCryptoFilters((p) => ({ ...p, mode: v }))}
              />
            </div>
          )}
        </Panel>
      )}

      {/* Table */}
      <Panel style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <div style={{ flex: 1, overflow: "auto" }}>
          {view === "broker" ? (
            <DataTable
              columns={brokerColumns}
              data={filteredBrokerTrades}
              rowKey={(r) => r.id}
              onRowClick={(r) => toggleExpand(r.id)}
              expandedKey={expandedId}
              renderExpanded={renderExpanded}
            />
          ) : (
            <DataTable
              columns={cryptoColumns}
              data={filteredCryptoTrades}
              rowKey={(r) => r.id}
              onRowClick={(r) => toggleExpand(r.id)}
              expandedKey={expandedId}
              renderExpanded={renderExpanded}
            />
          )}
        </div>

        {/* Footer */}
        <div
          className="flex items-center justify-between px-4 py-2"
          style={{ borderTop: "1px solid var(--border)" }}
        >
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 10 }}>
            Showing {activeTrades.length} of {view === "broker" ? totalBroker : totalCrypto} trades
          </span>
          <span className={L} style={{ color: "var(--text-muted)", fontSize: 9 }}>
            Click row to expand
          </span>
        </div>
      </Panel>
    </div>
  );
}
