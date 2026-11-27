import React, { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Clock,
  Cpu,
  Gauge,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { ModelEvaluationReport, SessionAnalytics } from '../types';

interface AnalyticsPageProps {
  analytics: SessionAnalytics;
  onResetSession: () => void;
}

const SparklineChart: React.FC<{
  data: number[];
  color: string;
  unit?: string;
  height?: number;
}> = ({ data, color, unit = '', height = 110 }) => {
  if (data.length < 2) {
    return (
      <div
        className="flex items-center justify-center rounded-xl border border-white/5 bg-[#070A12]/60 text-[11px] text-[#8996AA]"
        style={{ height }}
      >
        Waiting for live telemetry samples...
      </div>
    );
  }

  const width = 420;
  const minVal = Math.min(...data);
  const maxVal = Math.max(...data);
  const span = Math.max(1e-3, maxVal - minVal);

  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - 14 - ((v - minVal) / span) * (height - 28);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const areaPts = `0,${height} ${pts.join(' ')} ${width},${height}`;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible rounded-xl bg-[#070A12]/60"
        style={{ height }}
      >
        <polygon points={areaPts} fill={color} fillOpacity="0.12" />
        <polyline
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinejoin="round"
          points={pts.join(' ')}
        />
      </svg>
      <div className="mt-1.5 flex justify-between font-mono text-[10px] text-[#8996AA]">
        <span>
          Min: {minVal.toFixed(1)}
          {unit}
        </span>
        <span>
          Latest: {data[data.length - 1].toFixed(1)}
          {unit}
        </span>
        <span>
          Max: {maxVal.toFixed(1)}
          {unit}
        </span>
      </div>
    </div>
  );
};

export const AnalyticsPage: React.FC<AnalyticsPageProps> = ({
  analytics,
  onResetSession,
}) => {
  const [elapsedSec, setElapsedSec] = useState(0);
  const [modelReport, setModelReport] = useState<ModelEvaluationReport | null>(null);

  useEffect(() => {
    const update = () => {
      setElapsedSec(
        Math.max(0, Math.floor((Date.now() - analytics.sessionStartMs) / 1000))
      );
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [analytics.sessionStartMs]);

  useEffect(() => {
    let active = true;
    const fetchReport = async () => {
      try {
        const res = await fetch('/models/evaluation_report.json');
        if (res.ok) {
          const data = (await res.json()) as ModelEvaluationReport;
          if (active) setModelReport(data);
          return;
        }
      } catch {
        // Fallback to backend API
      }

      try {
        const res = await fetch('http://localhost:8000/api/models/metrics');
        if (res.ok) {
          const data = (await res.json()) as ModelEvaluationReport;
          if (active) setModelReport(data);
          return;
        }
      } catch {
        // Backend offline
      }

      if (active) {
        setModelReport({
          available: false,
          modelType: 'PyTorch Static MLP + Dynamic LSTM',
          trainedAt: null,
          datasetSamples: 0,
          numClasses: 0,
          classes: [],
          accuracy: null,
          precision: null,
          recall: null,
          f1Score: null,
          confusionMatrix: null,
          note: 'No trained model evaluation report loaded yet. Run the Python ML training pipeline (ml/training/) to generate measured evaluation metrics.',
        });
      }
    };
    fetchReport();
    return () => {
      active = false;
    };
  }, []);

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const gestureEntries = Object.entries(analytics.gestureCounts).sort(
    (a, b) => b[1] - a[1]
  );
  const maxGestureCount = Math.max(1, ...gestureEntries.map((e) => e[1]));

  return (
    <div className="h-full w-full overflow-y-auto bg-[#070A12] p-6 lg:p-10">
      <div className="mx-auto max-w-7xl space-y-8">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#00D9FF]">
              <BarChart3 className="h-3.5 w-3.5" />
              Telemetry & Evaluation
            </div>
            <h1 className="mt-1 font-display text-3xl font-bold text-[#F5F7FF]">
              Analytics Dashboard
            </h1>
            <p className="mt-1 text-sm text-[#8996AA]">
              Live session performance metrics are strictly measured in-browser and separated
              from offline ML model evaluation reports.
            </p>
          </div>
          <button
            onClick={onResetSession}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs text-[#F5F7FF] hover:bg-white/10 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Session Stats
          </button>
        </div>

        {/* SECTION 1: LIVE SESSION STATISTICS */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#00D9FF]" />
            <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-[#F5F7FF]">
              Live Session Statistics (Measured In-Browser)
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="glass-card rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs text-[#8996AA]">
                <span>Detected Gestures</span>
                <Activity className="h-4 w-4 text-[#00D9FF]" />
              </div>
              <div className="mt-2 font-display text-2xl font-bold text-[#F5F7FF]">
                {analytics.totalDetectedGestures}
              </div>
            </div>

            <div className="glass-card rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs text-[#8996AA]">
                <span>Avg Confidence</span>
                <ShieldCheck className="h-4 w-4 text-[#168BFF]" />
              </div>
              <div className="mt-2 font-display text-2xl font-bold text-[#F5F7FF]">
                {analytics.totalDetectedGestures > 0
                  ? `${(analytics.avgConfidence * 100).toFixed(1)}%`
                  : '—'}
              </div>
            </div>

            <div className="glass-card rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs text-[#8996AA]">
                <span>Average FPS</span>
                <Gauge className="h-4 w-4 text-[#00D9FF]" />
              </div>
              <div className="mt-2 font-display text-2xl font-bold text-[#00D9FF]">
                {analytics.avgFps > 0 ? analytics.avgFps.toFixed(1) : '—'}
              </div>
            </div>

            <div className="glass-card rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs text-[#8996AA]">
                <span>Avg Inference Latency</span>
                <Cpu className="h-4 w-4 text-[#865BFF]" />
              </div>
              <div className="mt-2 font-display text-2xl font-bold text-[#F5F7FF]">
                {analytics.avgLatencyMs > 0
                  ? `${analytics.avgLatencyMs.toFixed(1)} ms`
                  : '—'}
              </div>
            </div>

            <div className="glass-card rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs text-[#8996AA]">
                <span>Stability / Duration</span>
                <Clock className="h-4 w-4 text-[#168BFF]" />
              </div>
              <div className="mt-2 font-display text-xl font-bold text-[#F5F7FF]">
                {Math.round(analytics.trackingStability * 100)}%{' '}
                <span className="font-mono text-xs font-normal text-[#8996AA]">
                  • {formatDuration(elapsedSec)}
                </span>
              </div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid gap-5 lg:grid-cols-3">
            <div className="glass-card rounded-2xl p-5 space-y-3">
              <h3 className="text-xs font-semibold text-[#F5F7FF]">FPS Over Time</h3>
              <SparklineChart
                data={analytics.fpsHistory.map((p) => p.fps)}
                color="#00D9FF"
                unit=" fps"
              />
            </div>

            <div className="glass-card rounded-2xl p-5 space-y-3">
              <h3 className="text-xs font-semibold text-[#F5F7FF]">
                Inference Latency (ms)
              </h3>
              <SparklineChart
                data={analytics.latencyHistory.map((p) => p.latencyMs)}
                color="#865BFF"
                unit=" ms"
              />
            </div>

            <div className="glass-card rounded-2xl p-5 space-y-3">
              <h3 className="text-xs font-semibold text-[#F5F7FF]">
                Recognition Confidence (%)
              </h3>
              <SparklineChart
                data={analytics.confidenceHistory.map((p) => p.confidence)}
                color="#168BFF"
                unit="%"
              />
            </div>
          </div>

          {/* Gesture Distribution + Recent Events */}
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="glass-card rounded-2xl p-5 lg:col-span-7 space-y-4">
              <h3 className="text-xs font-semibold text-[#F5F7FF]">
                Gesture Distribution
              </h3>
              {gestureEntries.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#8996AA]">
                  No gestures triggered in this session yet. Enable the webcam in Live Studio
                  or Gesture Lab to collect live gesture statistics.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {gestureEntries.map(([name, cnt]) => (
                    <div key={name} className="space-y-1">
                      <div className="flex justify-between font-mono text-[11px]">
                        <span className="text-[#F5F7FF]">{name}</span>
                        <span className="text-[#00D9FF]">{cnt}</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-white/5">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#168BFF] to-[#00D9FF]"
                          style={{ width: `${(cnt / maxGestureCount) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="glass-card rounded-2xl p-5 lg:col-span-5 space-y-3">
              <h3 className="text-xs font-semibold text-[#F5F7FF]">
                Recent Triggered Events
              </h3>
              {analytics.recentEvents.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#8996AA]">
                  No discrete gesture events recorded yet.
                </p>
              ) : (
                <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                  {analytics.recentEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="flex items-center justify-between rounded-xl border border-white/5 bg-[#070A12]/65 px-3 py-2 text-[11px]"
                    >
                      <span className="font-mono text-[#00D9FF]">{ev.gesture}</span>
                      <div className="flex items-center gap-2 font-mono text-[#8996AA]">
                        <span>{Math.round(ev.confidence * 100)}%</span>
                        <span className="text-[10px] uppercase text-[#865BFF]">
                          {ev.source}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* SECTION 2: TRAINED ML MODEL METRICS */}
        <section className="space-y-4 pt-2 border-t border-white/10">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#865BFF]" />
            <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-[#F5F7FF]">
              Trained Model Evaluation Metrics (Held-Out Test Set)
            </h2>
          </div>

          {!modelReport?.available ? (
            <div className="glass-card rounded-2xl p-6 text-xs text-[#8996AA]">
              <div className="font-semibold text-[#F5F7FF] mb-1">
                Model Status: Rule-Based Fallback Active
              </div>
              <p>{modelReport?.note}</p>
            </div>
          ) : (
            <div className="glass-card rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="font-display text-base font-semibold text-[#F5F7FF]">
                    {modelReport.modelType}
                  </div>
                  <div className="text-xs text-[#8996AA]">
                    Evaluated on {modelReport.datasetSamples} samples across{' '}
                    {modelReport.numClasses} gesture classes
                    {modelReport.trainedAt ? ` • Trained ${modelReport.trainedAt}` : ''}
                  </div>
                </div>
                <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-[11px] font-semibold text-emerald-300">
                  Exported Weights Active
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                {[
                  ['Accuracy', modelReport.accuracy],
                  ['Precision (Macro)', modelReport.precision],
                  ['Recall (Macro)', modelReport.recall],
                  ['F1-Score (Macro)', modelReport.f1Score],
                ].map(([label, val]) => (
                  <div
                    key={String(label)}
                    className="rounded-xl border border-white/10 bg-[#070A12]/70 p-4"
                  >
                    <div className="text-[11px] text-[#8996AA]">{label}</div>
                    <div className="mt-1 font-mono text-xl font-bold text-[#00D9FF]">
                      {typeof val === 'number' ? `${(val * 100).toFixed(2)}%` : '—'}
                    </div>
                  </div>
                ))}
              </div>

              {modelReport.confusionMatrix && (
                <div className="space-y-2 overflow-x-auto">
                  <div className="text-xs font-medium text-[#F5F7FF]">
                    Confusion Matrix (Rows: True, Cols: Predicted)
                  </div>
                  <table className="font-mono text-[10px] border-collapse">
                    <thead>
                      <tr>
                        <th className="p-1.5 text-[#8996AA]"></th>
                        {modelReport.classes.map((c) => (
                          <th key={c} className="p-1.5 text-[#8996AA] font-normal">
                            {c.slice(0, 6)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {modelReport.confusionMatrix.map((row, rIdx) => (
                        <tr key={rIdx}>
                          <td className="p-1.5 text-[#8996AA] pr-3">
                            {modelReport.classes[rIdx]?.slice(0, 8)}
                          </td>
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className={`p-1.5 text-center border border-white/5 ${
                                rIdx === cIdx
                                  ? 'bg-[#00D9FF]/20 text-[#00D9FF] font-semibold'
                                  : cell > 0
                                  ? 'bg-rose-500/15 text-rose-300'
                                  : 'text-[#8996AA]/50'
                              }`}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <p className="text-[11px] text-[#8996AA]">{modelReport.note}</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
