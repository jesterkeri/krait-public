
import { useEffect, useRef, useState, useCallback } from "react";

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
  isStreaming?: boolean;
  isToolCall?: boolean;
}

interface WsMessage {
  type: "connected" | "text" | "tool_call" | "tool_result" | "error" | "done" | "cleared" | "annotations";
  data?: string;
  sessionId?: string;
}

export function useWebSocket(url: string) {
  const wsRef = useRef<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const streamBufferRef = useRef("");
  const onAnnotationsRef = useRef<((data: string) => void) | null>(null);

  // Connect
  useEffect(() => {
    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => setConnected(true);
    ws.onclose = () => {
      setConnected(false);
      // Auto-reconnect after 3s
      setTimeout(() => {
        if (wsRef.current === ws) {
          wsRef.current = null;
        }
      }, 3000);
    };

    ws.onmessage = (event) => {
      try {
        const msg: WsMessage = JSON.parse(event.data);

        switch (msg.type) {
          case "connected":
            break;

          case "text":
            streamBufferRef.current += msg.data ?? "";
            setMessages((prev) => {
              const last = prev[prev.length - 1];
              if (last?.role === "assistant" && last.isStreaming) {
                return [
                  ...prev.slice(0, -1),
                  { ...last, content: streamBufferRef.current },
                ];
              }
              return prev;
            });
            break;

          case "tool_call":
            setMessages((prev) => [
              ...prev,
              { role: "system", content: `Analyzing: ${msg.data}`, isToolCall: true },
            ]);
            break;

          case "tool_result":
            setMessages((prev) => [
              ...prev,
              { role: "system", content: `Result: ${msg.data}`, isToolCall: true },
            ]);
            break;

          case "annotations":
            onAnnotationsRef.current?.(msg.data ?? "");
            break;

          case "error":
            setMessages((prev) => [
              ...prev,
              { role: "system", content: msg.data ?? "Unknown error" },
            ]);
            // Finalize any streaming message
            setMessages((prev) => {
              const last = prev[prev.length - 1];
              if (last?.role === "assistant" && last.isStreaming) {
                return [...prev.slice(0, -1), { ...last, isStreaming: false }];
              }
              return prev;
            });
            streamBufferRef.current = "";
            break;

          case "done":
            setMessages((prev) => {
              const last = prev[prev.length - 1];
              if (last?.role === "assistant" && last.isStreaming) {
                return [...prev.slice(0, -1), { ...last, isStreaming: false }];
              }
              return prev;
            });
            streamBufferRef.current = "";
            break;

          case "cleared":
            setMessages([]);
            streamBufferRef.current = "";
            break;
        }
      } catch {
        // ignore parse errors
      }
    };

    return () => {
      ws.close();
    };
  }, [url]);

  const sendMessage = useCallback((content: string) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;

    // Add user message
    setMessages((prev) => [...prev, { role: "user", content }]);

    // Start streaming assistant message
    streamBufferRef.current = "";
    setMessages((prev) => [
      ...prev,
      { role: "assistant", content: "", isStreaming: true },
    ]);

    wsRef.current.send(JSON.stringify({ type: "message", content }));
  }, []);

  const clearChat = useCallback(() => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ type: "clear" }));
    setMessages([]);
    streamBufferRef.current = "";
  }, []);

  const setOnAnnotations = useCallback((fn: ((data: string) => void) | null) => {
    onAnnotationsRef.current = fn;
  }, []);

  return { connected, messages, sendMessage, clearChat, setOnAnnotations };
}
