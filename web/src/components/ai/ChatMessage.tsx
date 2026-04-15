
import type { ChatMessage as ChatMessageType } from "@/hooks/useWebSocket";

interface Props {
  message: ChatMessageType;
}

export function ChatMessage({ message }: Props) {
  const isUser = message.role === "user";
  const isSystem = message.role === "system";

  return (
    <div
      style={{
        display: "flex",
        justifyContent: isUser ? "flex-end" : "flex-start",
        padding: "3px 14px",
      }}
    >
      {/* Role indicator for AI messages */}
      {!isUser && !isSystem && (
        <div
          style={{
            width: 18,
            height: 18,
            borderRadius: "50%",
            border: "1px solid var(--border)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginRight: 8,
            marginTop: 2,
            flexShrink: 0,
          }}
        >
          <svg width="8" height="8" viewBox="0 0 16 16" fill="var(--text-muted)">
            <circle cx="4" cy="5" r="1.5" />
            <circle cx="12" cy="5" r="1.5" />
            <path d="M4 11c0-2 3.5-3 4-3s4 1 4 3" stroke="var(--text-muted)" strokeWidth="1.2" fill="none" />
          </svg>
        </div>
      )}

      <div
        style={{
          maxWidth: isUser ? "80%" : "88%",
          padding: isUser ? "8px 12px" : "6px 0",
          borderRadius: isUser ? "var(--radius-sm)" : 0,
          fontSize: 12,
          lineHeight: 1.65,
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
          background: isUser
            ? "var(--bg-elevated)"
            : isSystem
              ? "transparent"
              : "transparent",
          color: isUser
            ? "var(--text-primary)"
            : isSystem
              ? message.isToolCall
                ? "var(--accent-yellow)"
                : "var(--accent-red)"
              : "var(--text-secondary)",
          border: isUser ? "1px solid var(--border-light)" : "none",
        }}
      >
        {/* System messages get a subtle prefix */}
        {isSystem && (
          <span
            style={{
              fontSize: 9,
              textTransform: "uppercase",
              letterSpacing: "0.1em",
              color: message.isToolCall ? "var(--accent-yellow)" : "var(--accent-red)",
              opacity: 0.7,
              marginRight: 6,
            }}
          >
            {message.isToolCall ? "tool" : "sys"}
          </span>
        )}
        {message.content}
        {message.isStreaming && (
          <span
            style={{
              display: "inline-block",
              width: 2,
              height: 13,
              background: "var(--text-secondary)",
              marginLeft: 2,
              animation: "blink 1s infinite",
              verticalAlign: "text-bottom",
              borderRadius: 1,
            }}
          />
        )}
      </div>
    </div>
  );
}
