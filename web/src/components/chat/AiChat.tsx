import { useState, useRef, useEffect, type FormEvent } from "react";
import { authHeaders } from "@/lib/api";

interface ChatMessage {
  id: string;
  role: "user" | "ai";
  content: string;
  timestamp: number;
  actions?: Array<{ type: string; label: string; data: any }>;
  suggestions?: string[];
}

/** Simple markdown → HTML for chat messages. */
function renderMarkdown(text: string): string {
  return text
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;") // escape HTML
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>") // **bold**
    .replace(/\*(.+?)\*/g, "<em>$1</em>") // *italic*
    .replace(/`(.+?)`/g, '<code style="background:rgba(255,255,255,0.06);padding:1px 4px;border-radius:3px;font-size:11px">$1</code>') // `code`
    .replace(/^- (.+)$/gm, '• $1') // - bullets
    .replace(/^(\d+)\. (.+)$/gm, '$1. $2'); // numbered lists
}

interface AiChatProps {
  open: boolean;
  onClose: () => void;
  width: number;
  onWidthChange: (w: number) => void;
  agentRunning?: boolean;
  messages: ChatMessage[];
  onMessagesChange: (msgs: ChatMessage[] | ((prev: ChatMessage[]) => ChatMessage[])) => void;
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function AiChat({ open, onClose, width, onWidthChange, agentRunning = true, messages, onMessagesChange: setMessages }: AiChatProps) {
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const resizing = useRef(false);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  useEffect(() => {
    if (open && inputRef.current) setTimeout(() => inputRef.current?.focus(), 150);
  }, [open]);

  const handleMouseDown = () => {
    resizing.current = true;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    const onMove = (e: MouseEvent) => {
      if (!resizing.current) return;
      onWidthChange(Math.max(320, Math.min(640, window.innerWidth - e.clientX)));
    };
    const onUp = () => {
      resizing.current = false;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  const sendMessage = async (text: string) => {
    if (!text.trim() || sending) return;
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: "user", content: text.trim(), timestamp: Date.now() }]);
    setInput("");
    setSending(true);
    try {
      const headers = authHeaders() as Record<string, string>;
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...headers },
        body: JSON.stringify({ message: text.trim(), context: { page: window.location.pathname } }),
        signal: AbortSignal.timeout(35000),
      });
      if (res.status === 401) {
        setMessages((prev) => [...prev, { id: `e-${Date.now()}`, role: "ai", content: "Session expired. Please refresh the page.", timestamp: Date.now() }]);
        setSending(false);
        return;
      }
      const data = await res.json();
      setMessages((prev) => [...prev, {
        id: `a-${Date.now()}`, role: "ai", content: data.reply ?? data.error ?? "No response from GLM-5.",
        timestamp: Date.now(), actions: data.actions, suggestions: data.suggestions,
      }]);
    } catch {
      setMessages((prev) => [...prev, { id: `e-${Date.now()}`, role: "ai", content: "Connection lost. Retrying...", timestamp: Date.now() }]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => { e.preventDefault(); sendMessage(input); };

  if (!open) return null;

  return (
    <div style={{
      width, flexShrink: 0, display: "flex", flexDirection: "column", height: "100%",
      background: "#0c0c0c", borderLeft: "1px solid rgba(255,255,255,0.06)",
    }}>
      {/* Resize handle */}
      <div onMouseDown={handleMouseDown} style={{
        position: "absolute", left: -4, top: 0, bottom: 0, width: 8, cursor: "col-resize", zIndex: 10,
      }}>
        <div style={{ position: "absolute", left: 3, top: "50%", transform: "translateY(-50%)", width: 2, height: 40, borderRadius: 1, background: "rgba(255,255,255,0.06)" }} />
      </div>

      {/* Header */}
      <div style={{
        padding: "14px 16px 12px", borderBottom: "1px solid rgba(255,255,255,0.06)",
        background: "rgba(14,14,14,1)",
      }}>
        <div className="flex items-center justify-between" style={{ marginBottom: 8 }}>
          <div className="flex items-center gap-2.5">
            <div style={{
              width: 28, height: 28, borderRadius: 8, background: "rgba(200,202,208,0.06)",
              display: "flex", alignItems: "center", justifyContent: "center",
              border: "1px solid rgba(200,202,208,0.08)",
            }}>
              <span style={{ fontSize: 13, fontWeight: 800, color: "#c8cad0" }}>K</span>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span style={{ fontSize: 13, fontWeight: 600, color: "#c8cad0", letterSpacing: "0.02em" }}>Krait AI</span>
                <span style={{
                  fontSize: 8, padding: "1px 5px", borderRadius: 3,
                  background: agentRunning ? "rgba(34,197,94,0.1)" : "rgba(239,68,68,0.1)",
                  color: agentRunning ? "#22c55e" : "#ef4444",
                  fontWeight: 600, letterSpacing: "0.05em",
                }}>{agentRunning ? "ONLINE" : "OFFLINE"}</span>
              </div>
              <span style={{ fontSize: 9, color: "#3e4352", letterSpacing: "0.04em" }}>GLM-5 via 0G Network</span>
            </div>
          </div>
          <button onClick={onClose} style={{
            background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)",
            borderRadius: 6, cursor: "pointer", color: "#6b7080", padding: "4px 6px",
            display: "flex", alignItems: "center",
          }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M13 17l5-5-5-5M6 17l5-5-5-5" />
            </svg>
          </button>
        </div>

        {/* Status bar */}
        <div className="flex items-center gap-3" style={{ padding: "6px 10px", background: "rgba(255,255,255,0.02)", borderRadius: 6, border: "1px solid rgba(255,255,255,0.04)" }}>
          <div className="flex items-center gap-1.5">
            <div style={{ width: 5, height: 5, borderRadius: "50%", background: agentRunning ? "#22c55e" : "#ef4444", boxShadow: agentRunning ? "0 0 4px #22c55e" : "none" }} />
            <span style={{ fontSize: 9, color: "#6b7080" }}>{agentRunning ? "13 chains" : "stopped"}</span>
          </div>
          {agentRunning && (
            <>
              <div style={{ width: 1, height: 10, background: "rgba(255,255,255,0.06)" }} />
              <span style={{ fontSize: 9, color: "#6b7080" }}>24 DEXes</span>
              <div style={{ width: 1, height: 10, background: "rgba(255,255,255,0.06)" }} />
              <span style={{ fontSize: 9, color: "#6b7080" }}>229 perps</span>
              <div style={{ width: 1, height: 10, background: "rgba(255,255,255,0.06)" }} />
              <span style={{ fontSize: 9, color: "#6b7080", animation: "pulse 2s ease-in-out infinite" }}>scanning</span>
            </>
          )}
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} style={{ flex: 1, overflow: "auto", padding: "16px 14px" }}>
        {messages.map((msg) => (
          <div key={msg.id} style={{ marginBottom: 16 }}>
            {/* Avatar + name row */}
            <div className="flex items-center gap-2" style={{ marginBottom: 6 }}>
              {msg.role === "ai" ? (
                <div style={{
                  width: 20, height: 20, borderRadius: 5,
                  background: "rgba(200,202,208,0.08)", border: "1px solid rgba(200,202,208,0.1)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 9, fontWeight: 800, color: "#c8cad0",
                }}>K</div>
              ) : (
                <div style={{
                  width: 20, height: 20, borderRadius: 5,
                  background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.15)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 9, fontWeight: 700, color: "#818cf8",
                }}>U</div>
              )}
              <span style={{ fontSize: 10, fontWeight: 600, color: msg.role === "ai" ? "#c8cad0" : "#818cf8" }}>
                {msg.role === "ai" ? "Krait" : "You"}
              </span>
              <span style={{ fontSize: 9, color: "#2a2d38" }}>{formatTime(msg.timestamp)}</span>
            </div>

            {/* Message bubble */}
            <div style={{
              padding: "10px 13px", marginLeft: 28,
              borderRadius: "2px 10px 10px 10px",
              background: msg.role === "ai"
                ? "rgba(255,255,255,0.025)"
                : "rgba(99,102,241,0.06)",
              border: `1px solid ${msg.role === "ai" ? "rgba(255,255,255,0.05)" : "rgba(99,102,241,0.1)"}`,
              fontSize: 12, lineHeight: 1.6, color: "#c8cad0", whiteSpace: "pre-wrap",
            }}
            dangerouslySetInnerHTML={{ __html: renderMarkdown(msg.content) }}
            />

            {/* Action buttons */}
            {msg.actions && msg.actions.length > 0 && (
              <div className="flex flex-wrap gap-2" style={{ marginTop: 8, marginLeft: 28 }}>
                {msg.actions.map((a, i) => (
                  <button key={i} onClick={() => sendMessage(`Execute: ${a.label}`)} style={{
                    padding: "6px 12px", borderRadius: 6,
                    background: "rgba(200,202,208,0.06)",
                    border: "1px solid rgba(200,202,208,0.1)",
                    color: "#c8cad0", fontSize: 11, fontWeight: 500, cursor: "pointer",
                    transition: "all 0.15s",
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(200,202,208,0.12)"; e.currentTarget.style.borderColor = "rgba(200,202,208,0.2)"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(200,202,208,0.06)"; e.currentTarget.style.borderColor = "rgba(200,202,208,0.1)"; }}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            )}

            {/* Suggestion pills */}
            {msg.suggestions && msg.suggestions.length > 0 && (
              <div className="flex flex-wrap gap-1.5" style={{ marginTop: 8, marginLeft: 28 }}>
                {msg.suggestions.map((s, i) => (
                  <button key={i} onClick={() => sendMessage(s)} style={{
                    padding: "4px 11px", borderRadius: 20,
                    background: "transparent",
                    border: "1px solid rgba(255,255,255,0.06)",
                    color: "#4a4e5c", fontSize: 10, cursor: "pointer",
                    transition: "all 0.15s",
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.15)"; e.currentTarget.style.color = "#6b7080"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.06)"; e.currentTarget.style.color = "#4a4e5c"; }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}

        {/* Typing indicator */}
        {sending && (
          <div style={{ marginBottom: 16 }}>
            <div className="flex items-center gap-2" style={{ marginBottom: 6 }}>
              <div style={{
                width: 20, height: 20, borderRadius: 5,
                background: "rgba(200,202,208,0.08)", border: "1px solid rgba(200,202,208,0.1)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 9, fontWeight: 800, color: "#c8cad0",
              }}>K</div>
              <span style={{ fontSize: 10, fontWeight: 600, color: "#c8cad0" }}>Krait</span>
            </div>
            <div style={{
              padding: "12px 13px", marginLeft: 28, borderRadius: "2px 10px 10px 10px",
              background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.04)",
              display: "flex", gap: 5, alignItems: "center",
            }}>
              <span style={{ fontSize: 10, color: "#3e4352" }}>Analyzing</span>
              {[0, 0.15, 0.3].map((d) => (
                <div key={d} style={{
                  width: 4, height: 4, borderRadius: "50%", background: "#3e4352",
                  animation: `chatPulse 1.2s ease-in-out infinite ${d}s`,
                }} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Input area */}
      <div style={{
        padding: "12px 14px", borderTop: "1px solid rgba(255,255,255,0.06)",
        background: "rgba(12,12,12,1)",
      }}>
        <form onSubmit={handleSubmit} style={{
          display: "flex", gap: 8, padding: "8px 10px",
          background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)",
          borderRadius: 10,
        }}>
          <input
            ref={inputRef} type="text" value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Message Krait AI..."
            disabled={sending}
            style={{
              flex: 1, padding: "4px 0", background: "transparent", border: "none",
              color: "#c8cad0", fontSize: 12, outline: "none",
            }}
          />
          <button type="submit" disabled={sending || !input.trim()} style={{
            padding: "5px 10px", borderRadius: 6, border: "none",
            background: input.trim() ? "#c8cad0" : "rgba(200,202,208,0.06)",
            color: input.trim() ? "#0a0a0a" : "#2a2d38",
            fontSize: 11, fontWeight: 600, cursor: input.trim() ? "pointer" : "default",
            transition: "all 0.15s",
          }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </form>
        <div className="flex items-center justify-center gap-2" style={{ marginTop: 8 }}>
          <span style={{ fontSize: 8, color: "#2a2d38", letterSpacing: "0.08em" }}>POWERED BY GLM-5 ON 0G NETWORK</span>
        </div>
      </div>

      <style>{`
        @keyframes chatPulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.3; transform: scale(0.8); } }
      `}</style>
    </div>
  );
}
