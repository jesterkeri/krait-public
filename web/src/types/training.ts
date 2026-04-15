/** Training job status */
export type TrainingJobStatus =
  | "pending"
  | "collecting"
  | "collected"
  | "training"
  | "exporting"
  | "evaluating"
  | "complete"
  | "error";

/** Collection progress from SSE */
export interface CollectionProgress {
  windowIndex: number;
  totalWindows: number;
  setupsFound: number;
  wins: number;
  losses: number;
  neutrals: number;
  htfFiltered: number;
  currentTimestamp: number;
  latestDirection?: "bullish" | "bearish";
  latestGrade?: string;
  latestLabel?: 1 | -1 | 0;
}

/** Collection summary after all windows processed */
export interface CollectionSummary {
  totalWindows: number;
  setupsFound: number;
  labeled: number;
  wins: number;
  losses: number;
  neutrals: number;
  timeouts: number;
  htfFiltered: number;
}

/** Training fold result */
export interface FoldResult {
  fold: number;
  accuracy: number;
  auc: number;
  trainSize: number;
  testSize: number;
}

/** Final training metrics */
export interface TrainingMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  rocAuc: number;
  folds: FoldResult[];
}

/** Feature importance entry */
export interface FeatureImportance {
  feature: string;
  importance: number;
}

/** Full training results */
export interface TrainingResults {
  metrics: TrainingMetrics;
  featureImportance: FeatureImportance[];
  equityCurve: number[];
  modelVersion: number;
  onnxPath: string;
  trainedAt: string;
  dataHash: string;
}

/** Training job from API */
export interface TrainingJob {
  id: string;
  instrument: string;
  timeframe: string;
  strategy: string;
  status: TrainingJobStatus;
  progress: { windowIndex: number; totalWindows: number; setupsFound: number } | null;
  collectionSummary: CollectionSummary | null;
  createdAt: number;
  completedAt: number | null;
  error: string | null;
}

/** SSE event types */
export type TrainingEvent =
  | { type: "window"; data: CollectionProgress }
  | { type: "collection-done"; data: CollectionSummary }
  | { type: "training-started" }
  | { type: "fold"; data: FoldResult }
  | { type: "training-done"; data: TrainingMetrics }
  | { type: "export-done"; data: { onnxPath: string } }
  | { type: "evaluation-done"; data: { featureImportance: FeatureImportance[]; equityCurve: number[] } }
  | { type: "complete"; data: TrainingResults }
  | { type: "error"; data: { message: string } };
