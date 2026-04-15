
import type { TrainingMetrics, FeatureImportance, FoldResult } from "@/types/training";

interface Props {
  metrics: TrainingMetrics | null;
  featureImportance: FeatureImportance[];
  equityCurve: number[];
  folds: FoldResult[];
  onnxPath: string | null;
  status: string;
}

export function TrainingResults({ metrics, featureImportance, equityCurve, folds, onnxPath, status }: Props) {
  const isTraining = status === "training" || status === "exporting" || status === "evaluating";

  return (
    <div style={{ padding: "12px 0" }}>
      {/* Phase label */}
      <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 8, textTransform: "uppercase", letterSpacing: 1 }}>
        {isTraining ? "Training Model" : status === "complete" ? "Training Complete" : "Results"}
      </div>

      {/* Fold results (stream in real-time) */}
      {folds.length > 0 && (
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 6 }}>Walk-Forward Folds</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {folds.map((f) => (
              <div key={f.fold} style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "4px 8px",
                background: "var(--bg-surface)",
                borderRadius: 4,
                fontSize: 12,
              }}>
                <span style={{ color: "var(--text-secondary)" }}>Fold {f.fold}</span>
                <span style={{
                  color: f.accuracy >= 0.7 ? "var(--accent-green)" : f.accuracy >= 0.55 ? "var(--accent-yellow)" : "var(--accent-red)",
                  fontWeight: 600,
                  fontFamily: "monospace",
                }}>
                  {(f.accuracy * 100).toFixed(1)}%
                </span>
                <span style={{ color: "var(--text-secondary)", fontSize: 10 }}>
                  AUC {f.auc.toFixed(3)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Final metrics card */}
      {metrics && (
        <div style={{
          background: "var(--bg-surface)",
          borderRadius: 6,
          padding: 12,
          marginBottom: 12,
          border: `1px solid ${metrics.accuracy >= 0.7 ? "rgba(46, 204, 142, 0.2)" : "rgba(239, 83, 80, 0.2)"}`,
        }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <MetricItem
              label="Accuracy"
              value={`${(metrics.accuracy * 100).toFixed(1)}%`}
              target={70}
              actual={metrics.accuracy * 100}
            />
            <MetricItem
              label="Precision"
              value={`${(metrics.precision * 100).toFixed(1)}%`}
              target={60}
              actual={metrics.precision * 100}
            />
            <MetricItem
              label="Recall"
              value={`${(metrics.recall * 100).toFixed(1)}%`}
              target={60}
              actual={metrics.recall * 100}
            />
            <MetricItem
              label="ROC-AUC"
              value={metrics.rocAuc.toFixed(3)}
              target={0.7}
              actual={metrics.rocAuc}
              isRatio
            />
          </div>
        </div>
      )}

      {/* Feature importance */}
      {featureImportance.length > 0 && (
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 6 }}>Top Features (SHAP)</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
            {featureImportance.slice(0, 10).map((f, i) => {
              const maxImp = featureImportance[0].importance;
              const barWidth = maxImp > 0 ? (f.importance / maxImp) * 100 : 0;
              return (
                <div key={f.feature} style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  fontSize: 11,
                }}>
                  <span style={{ color: "var(--text-secondary)", width: 16, textAlign: "right" }}>{i + 1}</span>
                  <div style={{ flex: 1, position: "relative", height: 18 }}>
                    <div style={{
                      position: "absolute",
                      height: "100%",
                      width: `${barWidth}%`,
                      background: "rgba(200, 202, 208, 0.15)",
                      borderRadius: 2,
                    }} />
                    <span style={{
                      position: "relative",
                      paddingLeft: 6,
                      color: "var(--text-primary)",
                      lineHeight: "18px",
                    }}>
                      {f.feature.replace(/_/g, " ")}
                    </span>
                  </div>
                  <span style={{ color: "var(--text-secondary)", fontFamily: "monospace", fontSize: 10, width: 40, textAlign: "right" }}>
                    {f.importance.toFixed(3)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Equity curve mini chart */}
      {equityCurve.length > 1 && (
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 6 }}>Simulated Equity Curve</div>
          <EquityCurveMini data={equityCurve} />
        </div>
      )}

      {/* Model info */}
      {onnxPath && status === "complete" && (
        <div style={{
          padding: "8px 10px",
          background: "rgba(46, 204, 142, 0.1)",
          borderRadius: 4,
          border: "1px solid rgba(46, 204, 142, 0.3)",
          fontSize: 11,
          color: "var(--accent-green)",
        }}>
          Model saved — ready for inference
        </div>
      )}

      {/* Training spinner */}
      {isTraining && !metrics && (
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "10px 0",
          color: "var(--text-secondary)",
          fontSize: 12,
        }}>
          <span style={{ animation: "spin 1s linear infinite", display: "inline-block" }}>⟳</span>
          {status === "training" ? "Training XGBoost..." : status === "exporting" ? "Exporting ONNX..." : "Evaluating model..."}
        </div>
      )}
    </div>
  );
}

function MetricItem({ label, value, target, actual, isRatio }: {
  label: string;
  value: string;
  target: number;
  actual: number;
  isRatio?: boolean;
}) {
  const passed = isRatio ? actual >= target : actual >= target;
  return (
    <div>
      <div style={{ fontSize: 10, color: "var(--text-secondary)" }}>{label}</div>
      <div style={{
        fontSize: 16,
        fontWeight: 700,
        fontFamily: "monospace",
        color: passed ? "var(--accent-green)" : actual >= target * 0.85 ? "var(--accent-yellow)" : "var(--accent-red)",
      }}>
        {value}
      </div>
    </div>
  );
}

function EquityCurveMini({ data }: { data: number[] }) {
  const width = 300;
  const height = 60;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;

  const points = data.map((v, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((v - min) / range) * height;
    return `${x},${y}`;
  }).join(" ");

  const isPositive = data[data.length - 1] >= data[0];

  return (
    <svg width={width} height={height} style={{ display: "block", background: "var(--bg-surface)", borderRadius: 4 }}>
      <polyline
        points={points}
        fill="none"
        stroke={isPositive ? "var(--accent-green)" : "var(--accent-red)"}
        strokeWidth={1.5}
      />
    </svg>
  );
}
