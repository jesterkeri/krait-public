
import { useState, useRef, useCallback } from "react";
import type {
  CollectionProgress,
  CollectionSummary,
  TrainingMetrics,
  TrainingResults,
  FoldResult,
  FeatureImportance,
  TrainingJobStatus,
  TrainingEvent,
} from "@/types/training";
import {
  startTrainingJob,
  triggerModelTraining,
  createTrainingProgressStream,
} from "@/lib/training-api";

export interface TrainingState {
  /** Current phase */
  status: TrainingJobStatus | "idle";
  /** Active job ID */
  jobId: string | null;
  /** Real-time collection progress */
  progress: CollectionProgress | null;
  /** Final collection summary */
  collectionSummary: CollectionSummary | null;
  /** Training fold results as they come in */
  folds: FoldResult[];
  /** Final training metrics */
  trainingMetrics: TrainingMetrics | null;
  /** Feature importance from evaluation */
  featureImportance: FeatureImportance[];
  /** Equity curve data points */
  equityCurve: number[];
  /** Full results */
  results: TrainingResults | null;
  /** ONNX model path */
  onnxPath: string | null;
  /** Error message */
  error: string | null;
}

const INITIAL_STATE: TrainingState = {
  status: "idle",
  jobId: null,
  progress: null,
  collectionSummary: null,
  folds: [],
  trainingMetrics: null,
  featureImportance: [],
  equityCurve: [],
  results: null,
  onnxPath: null,
  error: null,
};

export function useTraining() {
  const [state, setState] = useState<TrainingState>(INITIAL_STATE);
  const eventSourceRef = useRef<EventSource | null>(null);

  /** Start training on an instrument */
  const startTraining = useCallback(async (
    instrument: string,
    timeframe: string,
    options?: {
      count?: number;
      strategy?: "ict" | "classic-ta";
      windowSize?: number;
      maxBars?: number;
      slAtrMultiplier?: number;
      rrRatio?: number;
      candles?: Array<{ timestamp: number; open: number; high: number; low: number; close: number; volume: number }>;
    },
  ) => {
    // Close any existing SSE connection
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }

    setState({ ...INITIAL_STATE, status: "collecting" });

    try {
      const { jobId } = await startTrainingJob(instrument, timeframe, options);
      setState((s) => ({ ...s, jobId }));

      // Open SSE stream for progress
      const es = createTrainingProgressStream(
        jobId,
        (event: TrainingEvent) => {
          switch (event.type) {
            case "window":
              setState((s) => ({ ...s, progress: event.data }));
              break;
            case "collection-done":
              setState((s) => ({ ...s, status: "collected", collectionSummary: event.data }));
              break;
            case "training-started":
              setState((s) => ({ ...s, status: "training" }));
              break;
            case "fold":
              setState((s) => ({ ...s, folds: [...s.folds, event.data] }));
              break;
            case "training-done":
              setState((s) => ({ ...s, trainingMetrics: event.data }));
              break;
            case "export-done":
              setState((s) => ({ ...s, status: "exporting", onnxPath: event.data.onnxPath }));
              break;
            case "evaluation-done":
              setState((s) => ({
                ...s,
                featureImportance: event.data.featureImportance,
                equityCurve: event.data.equityCurve,
              }));
              break;
            case "complete":
              setState((s) => ({ ...s, status: "complete", results: event.data }));
              break;
            case "error":
              setState((s) => ({ ...s, status: "error", error: event.data.message }));
              break;
          }
        },
        () => {
          // SSE connection error — it auto-reconnects
        },
      );

      eventSourceRef.current = es;
    } catch (err) {
      setState((s) => ({
        ...s,
        status: "error",
        error: err instanceof Error ? err.message : "Failed to start training",
      }));
    }
  }, []);

  /** Trigger model training after collection */
  const trainModel = useCallback(async () => {
    if (!state.jobId) return;

    setState((s) => ({ ...s, status: "training" }));
    try {
      await triggerModelTraining(state.jobId);
    } catch (err) {
      setState((s) => ({
        ...s,
        status: "error",
        error: err instanceof Error ? err.message : "Failed to trigger training",
      }));
    }
  }, [state.jobId]);

  /** Reset to idle state */
  const reset = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    setState(INITIAL_STATE);
  }, []);

  return { state, startTraining, trainModel, reset };
}
