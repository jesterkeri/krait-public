
import { useState, useRef, useEffect } from "react";
import { ChatMessage } from "./ChatMessage";
import { useWebSocket } from "@/hooks/useWebSocket";

interface Props {
  onAnnotations?: (data: string) => void;
}

function IconSend() {
  return <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2L7 9" /><path d="M14 2l-5 12-2-5-5-2 12-5z" /></svg>;
}

export function AiTerminal({ onAnnotations }: Props) {
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { connected, messages, sendMessage, clearChat, setOnAnnotations } = useWebSocket(
    typeof window !== "undefined"
      ? `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${window.location.host}/ws/chat`
      : "ws://localhost:3005/ws/chat",
  );

  useEffect(() => {
    setOnAnnotations(onAnnotations ?? null);
  }, [onAnnotations, setOnAnnotations]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = () => {
    const text = input.trim();
    if (!text) return;
    sendMessage(text);
    setInput("");
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        background: "var(--bg-primary)",
        borderLeft: "1px solid var(--border)",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "14px 16px 12px",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span
            className="heading"
            style={{
              fontSize: 9,
              textTransform: "uppercase",
              letterSpacing: "0.2em",
              color: "var(--text-muted)",
            }}
          >
            GLM-5 Terminal
          </span>
          <span
            style={{
              width: 5,
              height: 5,
              borderRadius: "50%",
              background: connected ? "var(--accent-green)" : "var(--accent-red)",
              flexShrink: 0,
            }}
          />
        </div>
        <button
          onClick={clearChat}
          style={{
            background: "transparent",
            color: "var(--text-muted)",
            border: "none",
            padding: 0,
            fontSize: 10,
            cursor: "pointer",
            textTransform: "uppercase",
            letterSpacing: "0.1em",
          }}
        >
          Clear
        </button>
      </div>

      <div style={{ height: 1, background: "var(--border)", margin: "0 16px" }} />

      {/* Messages */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "12px 0",
        }}
      >
        {messages.length === 0 && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              height: "100%",
              padding: "0 24px",
              gap: 12,
            }}
          >
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: "50%",
                border: "1px solid var(--border)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2a7 7 0 017 7c0 3-2 5-3.5 6.5L12 19l-3.5-3.5C7 14 5 12 5 9a7 7 0 017-7z" />
                <circle cx="12" cy="9" r="2" />
              </svg>
            </div>
            <span
              style={{
                fontSize: 11,
                color: "var(--text-muted)",
                textAlign: "center",
                lineHeight: 1.6,
              }}
            >
              Ask GLM-5 to analyze the chart, explain setups, or discuss trading strategy.
            </span>
          </div>
        )}
        {messages.map((msg, i) => (
          <ChatMessage key={i} message={msg} />
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div style={{ padding: "12px 12px 14px", flexShrink: 0 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 0,
            background: "var(--bg-surface)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-sm)",
            overflow: "hidden",
            transition: "border-color 200ms ease",
          }}
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder={connected ? "Ask about the chart..." : "Connecting..."}
            disabled={!connected}
            style={{
              flex: 1,
              background: "transparent",
              color: "var(--text-primary)",
              border: "none",
              padding: "10px 14px",
              fontSize: 12,
              outline: "none",
              fontFamily: "inherit",
            }}
          />
          <button
            onClick={handleSend}
            disabled={!connected || !input.trim()}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 36,
              height: 36,
              margin: 2,
              background: connected && input.trim() ? "var(--text-primary)" : "transparent",
              color: connected && input.trim() ? "var(--bg-primary)" : "var(--text-muted)",
              border: "none",
              borderRadius: "var(--radius-xs)",
              cursor: connected && input.trim() ? "pointer" : "default",
              transition: "all 200ms ease",
              flexShrink: 0,
            }}
          >
            <IconSend />
          </button>
        </div>
      </div>

      <style>{`
        @keyframes blink {
          0%, 50% { opacity: 1; }
          51%, 100% { opacity: 0; }
        }
      `}</style>
    </div>
  );
}
