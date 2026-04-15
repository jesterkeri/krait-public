
import { useEffect, useRef, useCallback } from "react";

interface LivePriceEvent {
  price: number;
  timestamp: number;
}

/**
 * Hook that subscribes to live price updates via SSE from Pyth oracle.
 * Calls onTick every ~1 second with the latest price.
 */
export function useLivePrice(
  instrument: string,
  onTick: (price: number, timestamp: number) => void,
) {
  const eventSourceRef = useRef<EventSource | null>(null);
  const onTickRef = useRef(onTick);
  onTickRef.current = onTick;

  useEffect(() => {
    // Connect directly to the API server for SSE — Next.js proxy buffers streaming responses
    const apiBase = typeof window !== "undefined" && window.location.port === "3003"
      ? "http://localhost:3000"
      : "";
    const url = `${apiBase}/api/price-stream?instrument=${encodeURIComponent(instrument)}`;
    const es = new EventSource(url);
    eventSourceRef.current = es;

    es.addEventListener("price", (event) => {
      try {
        const data: LivePriceEvent = JSON.parse(event.data);
        onTickRef.current(data.price, data.timestamp);
      } catch {
        // ignore parse errors
      }
    });

    es.onerror = () => {
      // EventSource auto-reconnects
    };

    return () => {
      es.close();
      eventSourceRef.current = null;
    };
  }, [instrument]);
}
