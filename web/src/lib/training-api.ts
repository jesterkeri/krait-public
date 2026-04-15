import type { TrainingJob, TrainingResults } from "@/types/training";

/** Direct API base — bypass Next.js proxy for SSE (it buffers streaming) */
const getApiBase = () =>
  typeof window !== "undefined" && window.location.port === "3003"
    ? "http://localhost:3000"
    : "";

/** Start a training job — uses provided candles or fetches server-side */
export async function startTrainingJob(
  instrument: string,
  timeframe: string,
  options?: {
    count?: number;
    strategy?: "ict" | "classic-ta";
    windowSize?: number;
    maxBars?: number;
    slAtrMultiplier?: number;
    rrRatio?: number;
    /** Pass candles from chart to avoid re-fetching */
    candles?: Array<{ timestamp: number; open: number; high: number; low: number; close: number; volume: number }>;
  },
): Promise<{ jobId: string; candleCount: number; estimatedWindows: number }> {
  const base = getApiBase();
  const res = await fetch(`${base}/api/training/start`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ instrument, timeframe, ...options }),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Unknown error" }));
    throw new Error(body.error || `Training start failed (${res.status})`);
  }

  return res.json();
}

/** Trigger XGBoost training on collected data */
export async function triggerModelTraining(jobId: string): Promise<void> {
  const base = getApiBase();
  const res = await fetch(`${base}/api/training/train`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jobId }),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Unknown error" }));
    throw new Error(body.error || `Training trigger failed (${res.status})`);
  }
}

/** Get training results for a job */
export async function getTrainingResults(jobId: string): Promise<{
  jobId: string;
  instrument: string;
  timeframe: string;
  status: string;
  collection: (TrainingJob["collectionSummary"] & { winRate: number }) | null;
  training: TrainingResults["metrics"] | null;
  results: TrainingResults | null;
  error: string | null;
}> {
  const base = getApiBase();
  const res = await fetch(`${base}/api/training/results/${jobId}`);
  if (!res.ok) throw new Error("Failed to fetch results");
  return res.json();
}

/** List all training jobs */
export async function listTrainingJobs(): Promise<{ jobs: TrainingJob[] }> {
  const base = getApiBase();
  const res = await fetch(`${base}/api/training/jobs`);
  if (!res.ok) throw new Error("Failed to fetch jobs");
  return res.json();
}

/** Create SSE connection for training progress */
export function createTrainingProgressStream(
  jobId: string,
  onEvent: (event: any) => void,
  onError?: (error: Event) => void,
): EventSource {
  const base = getApiBase();
  const es = new EventSource(`${base}/api/training/progress/${jobId}`);

  es.addEventListener("progress", (event) => {
    try {
      const data = JSON.parse(event.data);
      onEvent(data);
    } catch { /* ignore */ }
  });

  es.addEventListener("error", (event) => {
    try {
      const data = JSON.parse((event as any).data);
      onEvent(data);
    } catch { /* ignore */ }
  });

  if (onError) {
    es.onerror = onError;
  }

  return es;
}
