
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { AiChat } from "../chat/AiChat";
import { useState, useEffect } from "react";
import { authHeaders } from "@/lib/api";
import { AnimatePresence, motion } from "framer-motion";

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const [agentRunning, setAgentRunning] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const poll = () => {
      fetch("/api/account/summary", { headers: { ...authHeaders() }, signal: AbortSignal.timeout(3000) })
        .then((r) => r.json())
        .then((data) => { if (!cancelled && data.agent) setAgentRunning(data.agent.running); })
        .catch(() => {});
    };
    poll();
    const id = setInterval(poll, 10_000);
    return () => { cancelled = true; clearInterval(id); };
  }, []);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatWidth, setChatWidth] = useState(380);
  const [chatMessages, setChatMessages] = useState<Array<{ id: string; role: "user" | "ai"; content: string; timestamp: number; actions?: any[]; suggestions?: string[] }>>([
    {
      id: "welcome",
      role: "ai" as const,
      content: "I'm your autonomous trading agent. I scan 13 chains, 24+ DEXes, and 229 perp markets continuously.\n\nI can analyze opportunities, execute trades, manage yield positions, and optimize your cross-chain portfolio.",
      timestamp: Date.now(),
      suggestions: ["Scan for opportunities", "Portfolio overview", "Market analysis", "What can you do?"],
    },
  ]);

  return (
    <div className="h-screen flex" style={{ background: "var(--bg-primary)" }}>
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 gap-2.5 p-2.5 pl-0">
        {/* Testnet banner */}
        <div className="flex items-center justify-center gap-2 py-1 shrink-0" style={{ background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.15)", borderRadius: "var(--radius-sm)" }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#f59e0b" }} />
          <span style={{ fontSize: 10, color: "#f59e0b", letterSpacing: "0.1em", fontWeight: 600 }}>TESTNET / DEMO MODE</span>
          <span style={{ fontSize: 10, color: "rgba(245,158,11,0.6)" }}>Crypto on testnet, FX on broker demo accounts. No real funds at risk.</span>
        </div>
        <TopBar agentRunning={agentRunning} chatOpen={chatOpen} onToggleChat={() => setChatOpen((v) => !v)} />
        <div className="flex-1 flex min-h-0" style={{ position: "relative" }}>
          <main className="flex-1 flex flex-col min-h-0 min-w-0">{children}</main>
          <AnimatePresence>
            {chatOpen && (
              <motion.div
                initial={{ x: chatWidth, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: chatWidth, opacity: 0 }}
                transition={{ type: "spring", damping: 28, stiffness: 300 }}
                style={{ position: "absolute", top: 0, right: 0, bottom: 0, zIndex: 50 }}
              >
                <AiChat open={chatOpen} onClose={() => setChatOpen(false)} width={chatWidth} onWidthChange={setChatWidth} agentRunning={agentRunning} messages={chatMessages} onMessagesChange={setChatMessages} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
