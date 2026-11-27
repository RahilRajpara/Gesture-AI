import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  CheckCircle2,
  CircleDot,
  Download,
  FlaskConical,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  GestureSampleRecord,
  HandFrameData,
  StaticGesture,
  TrackingSnapshot,
} from '../types';
import { TrackingHudState } from '../hooks/useHandTracking';
import { extractHandFeatures } from '../gestures/featureExtractor';

interface GestureLabPageProps {
  trackingRef: React.MutableRefObject<TrackingSnapshot>;
  bindVideoElement: (el: HTMLVideoElement | null) => void;
  overlayCanvasRef: React.MutableRefObject<HTMLCanvasElement | null>;
  hud: TrackingHudState;
  onStartCamera: () => void;
  onStopCamera: () => void;
}

const STATIC_LABELS: StaticGesture[] = [
  'OPEN_PALM',
  'FIST',
  'PEACE',
  'POINTING',
  'THUMBS_UP',
  'PINCH',
  'THREE_FINGERS',
  'FOUR_FINGERS',
];

const LANDMARK_NAMES = [
  'WRIST',
  'THUMB_CMC',
  'THUMB_MCP',
  'THUMB_IP',
  'THUMB_TIP',
  'INDEX_MCP',
  'INDEX_PIP',
  'INDEX_DIP',
  'INDEX_TIP',
  'MIDDLE_MCP',
  'MIDDLE_PIP',
  'MIDDLE_DIP',
  'MIDDLE_TIP',
  'RING_MCP',
  'RING_PIP',
  'RING_DIP',
  'RING_TIP',
  'PINKY_MCP',
  'PINKY_PIP',
  'PINKY_DIP',
  'PINKY_TIP',
];

export const GestureLabPage: React.FC<GestureLabPageProps> = ({
  trackingRef,
  bindVideoElement,
  overlayCanvasRef,
  hud,
  onStartCamera,
  onStopCamera,
}) => {
  const [liveHand, setLiveHand] = useState<HandFrameData | null>(null);
  const [targetTestGesture, setTargetTestGesture] =
    useState<StaticGesture>('OPEN_PALM');
  const [recordLabel, setRecordLabel] = useState<StaticGesture>('OPEN_PALM');
  const [samples, setSamples] = useState<GestureSampleRecord[]>([]);
  const [isBurstRecording, setIsBurstRecording] = useState(false);
  const [backendStatus, setBackendStatus] = useState<string | null>(null);

  const burstTimerRef = useRef<number | null>(null);

  // Poll trackingRef at ~10 Hz exclusively for Gesture Lab diagnostic tables
  useEffect(() => {
    const id = window.setInterval(() => {
      const h = trackingRef.current.hands[0] ?? null;
      setLiveHand(h ? { ...h } : null);
    }, 100);
    return () => window.clearInterval(id);
  }, [trackingRef]);

  useEffect(() => {
    return () => {
      if (burstTimerRef.current) window.clearInterval(burstTimerRef.current);
    };
  }, []);

  const captureSingleSample = (labelOverride?: StaticGesture) => {
    const h = trackingRef.current.hands[0];
    if (!h) return false;
    const feats = extractHandFeatures(h.landmarks, h.handedness);
    const rec: GestureSampleRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: labelOverride ?? recordLabel,
      handedness: h.handedness,
      timestamp: Date.now(),
      features: feats.featureVector,
      landmarks: h.landmarks.map((l) => ({ ...l })),
    };
    setSamples((prev) => [...prev, rec]);
    return true;
  };

  const startBurstCapture = () => {
    if (isBurstRecording) return;
    setIsBurstRecording(true);
    let remaining = 20;
    burstTimerRef.current = window.setInterval(() => {
      captureSingleSample(recordLabel);
      remaining -= 1;
      if (remaining <= 0) {
        if (burstTimerRef.current) window.clearInterval(burstTimerRef.current);
        burstTimerRef.current = null;
        setIsBurstRecording(false);
      }
    }, 100);
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(samples, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gestureflow-dataset-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportCsv = () => {
    if (samples.length === 0) return;
    const featLen = samples[0].features.length;
    const headers = [
      'label',
      'handedness',
      'timestamp',
      ...Array.from({ length: featLen }, (_, i) => `f_${i}`),
    ];
    const rows = samples.map((s) =>
      [s.label, s.handedness, s.timestamp, ...s.features.map((v) => v.toFixed(6))].join(
        ','
      )
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gestureflow-dataset-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const sendToBackend = async () => {
    if (samples.length === 0) return;
    setBackendStatus('Uploading samples to FastAPI...');
    try {
      const res = await fetch('http://localhost:8000/api/datasets/samples', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ samples }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setBackendStatus(
        `Saved ${data.added ?? samples.length} samples to backend dataset.`
      );
    } catch {
      setBackendStatus(
        'FastAPI backend unreachable on localhost:8000. Export CSV/JSON locally or start backend.'
      );
    }
  };

  const labelCounts = samples.reduce<Record<string, number>>((acc, s) => {
    acc[s.label] = (acc[s.label] ?? 0) + 1;
    return acc;
  }, {});

  const testMatch =
    liveHand && liveHand.staticGesture === targetTestGesture && hud.confidence >= 0.65;

  return (
    <div className="h-full w-full overflow-y-auto bg-[#070A12] p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#00D9FF]">
              <FlaskConical className="h-3.5 w-3.5" />
              Gesture Lab
            </div>
            <h1 className="mt-1 font-display text-2xl font-bold text-[#F5F7FF]">
              Kinematics Diagnostics & Dataset Recorder
            </h1>
          </div>

          <div className="flex items-center gap-3">
            {hud.cameraStatus === 'active' ? (
              <button
                onClick={onStopCamera}
                className="inline-flex items-center gap-2 rounded-full border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
              >
                <CameraOff className="h-3.5 w-3.5" />
                Stop Webcam
              </button>
            ) : (
              <button
                onClick={onStartCamera}
                className="inline-flex items-center gap-2 rounded-full bg-[#168BFF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#00D9FF] hover:text-[#070A12] transition cursor-pointer"
              >
                <Camera className="h-3.5 w-3.5" />
                Enable Webcam
              </button>
            )}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Live Webcam + 21 Landmark Skeleton */}
          <div className="lg:col-span-6 space-y-5">
            <div className="glass-card overflow-hidden rounded-2xl">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
                <span className="text-xs font-medium text-[#F5F7FF]">
                  21-Point Landmark Preview
                </span>
                <span className="font-mono text-[11px] text-[#00D9FF]">
                  {hud.fps} FPS • {hud.inferenceLatencyMs.toFixed(1)} ms
                </span>
              </div>
              <div className="relative aspect-video w-full bg-[#0D1320]">
                <video
                  ref={bindVideoElement}
                  playsInline
                  muted
                  className={`h-full w-full object-cover -scale-x-100 ${
                    hud.cameraStatus === 'active' ? 'opacity-100' : 'opacity-0'
                  }`}
                />
                <canvas
                  ref={overlayCanvasRef}
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                />
                {hud.cameraStatus !== 'active' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center">
                    <Camera className="h-7 w-7 text-[#00D9FF]" />
                    <p className="text-xs text-[#8996AA]">
                      {hud.cameraError ||
                        'Start your webcam to inspect real-time 21-landmark hand telemetry.'}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Gesture Testing Panel */}
            <div className="glass-card rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-semibold text-[#F5F7FF]">
                  Gesture Testing Panel
                </h2>
                {testMatch ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Matched!
                  </span>
                ) : (
                  <span className="text-[11px] text-[#8996AA]">
                    Perform target gesture in front of camera
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {STATIC_LABELS.map((g) => (
                  <button
                    key={g}
                    onClick={() => setTargetTestGesture(g)}
                    className={`rounded-lg px-2.5 py-1.5 font-mono text-[11px] transition cursor-pointer ${
                      targetTestGesture === g
                        ? 'bg-[#168BFF] text-white'
                        : 'border border-white/10 bg-[#070A12]/70 text-[#8996AA] hover:text-[#F5F7FF]'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            {/* Dataset Recording & Export */}
            <div className="glass-card rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-semibold text-[#F5F7FF]">
                  Custom Dataset Recorder
                </h2>
                <span className="font-mono text-xs text-[#00D9FF]">
                  {samples.length} samples
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={recordLabel}
                  onChange={(e) => setRecordLabel(e.target.value as StaticGesture)}
                  className="rounded-xl border border-white/15 bg-[#070A12] px-3 py-2 font-mono text-xs text-[#F5F7FF] outline-none"
                >
                  {STATIC_LABELS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>

                <button
                  disabled={!liveHand}
                  onClick={() => captureSingleSample()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#00D9FF]/40 bg-[#00D9FF]/15 px-3 py-2 text-xs font-medium text-[#00D9FF] disabled:opacity-40 cursor-pointer"
                >
                  <CircleDot className="h-3.5 w-3.5" />
                  Capture Frame
                </button>

                <button
                  disabled={!liveHand || isBurstRecording}
                  onClick={startBurstCapture}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#865BFF] px-3 py-2 text-xs font-semibold text-white disabled:opacity-40 cursor-pointer"
                >
                  {isBurstRecording ? 'Recording (20)...' : 'Record 20 Burst'}
                </button>
              </div>

              {samples.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(labelCounts).map(([lbl, cnt]) => (
                    <span
                      key={lbl}
                      className="rounded-md border border-white/10 bg-[#070A12]/80 px-2 py-0.5 font-mono text-[10px] text-[#8996AA]"
                    >
                      {lbl}: {cnt}
                    </span>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
                <button
                  disabled={samples.length === 0}
                  onClick={exportCsv}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-[#F5F7FF] hover:bg-white/10 disabled:opacity-40 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export CSV
                </button>
                <button
                  disabled={samples.length === 0}
                  onClick={exportJson}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-[#F5F7FF] hover:bg-white/10 disabled:opacity-40 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export JSON
                </button>
                <button
                  disabled={samples.length === 0}
                  onClick={sendToBackend}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#168BFF]/40 bg-[#168BFF]/15 px-3 py-1.5 text-xs text-[#00D9FF] hover:bg-[#168BFF]/25 disabled:opacity-40 cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Sync to Backend
                </button>
                <button
                  disabled={samples.length === 0}
                  onClick={() => setSamples([])}
                  className="ml-auto inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs text-rose-300 hover:bg-rose-500/15 disabled:opacity-40 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear
                </button>
              </div>
              {backendStatus && (
                <p className="text-[11px] text-[#8996AA]">{backendStatus}</p>
              )}
            </div>
          </div>

          {/* Right: Telemetry, Finger Status, Distances, & 21 Landmark Coordinates */}
          <div className="lg:col-span-6 space-y-5">
            {/* Classification & Kinematics */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="glass-card rounded-2xl p-4 space-y-2">
                <div className="text-[10px] uppercase tracking-wider text-[#8996AA]">
                  Classification Result
                </div>
                <div className="font-mono text-lg font-bold text-[#00D9FF]">
                  {liveHand ? liveHand.staticGesture : 'NO_HAND'}
                </div>
                <div className="flex items-center justify-between text-xs text-[#8996AA]">
                  <span>
                    Confidence:{' '}
                    <strong className="font-mono text-[#F5F7FF]">
                      {liveHand ? `${Math.round(liveHand.staticConfidence * 100)}%` : '0%'}
                    </strong>
                  </span>
                  <span className="font-mono text-[10px] text-[#865BFF] uppercase">
                    {hud.inferenceSource}
                  </span>
                </div>
              </div>

              <div className="glass-card rounded-2xl p-4 space-y-1.5 text-xs">
                <div className="text-[10px] uppercase tracking-wider text-[#8996AA]">
                  Orientation & Distances
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8996AA]">Handedness</span>
                  <span className="font-mono text-[#F5F7FF]">
                    {liveHand ? liveHand.handedness : '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8996AA]">Palm Orientation</span>
                  <span className="font-mono text-[#00D9FF]">
                    {liveHand ? `${liveHand.palmOrientationDeg.toFixed(1)}°` : '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8996AA]">Pinch Distance (norm)</span>
                  <span className="font-mono text-[#F5F7FF]">
                    {liveHand ? liveHand.pinchDistance.toFixed(3) : '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8996AA]">Speed / Accel</span>
                  <span className="font-mono text-[#F5F7FF]">
                    {liveHand
                      ? `${liveHand.velocity.speed.toFixed(2)} / ${liveHand.acceleration.toFixed(1)}`
                      : '—'}
                  </span>
                </div>
              </div>
            </div>

            {/* Finger Extension Status */}
            <div className="glass-card rounded-2xl p-4 space-y-3">
              <div className="text-[10px] uppercase tracking-wider text-[#8996AA]">
                Finger Extension Status
              </div>
              <div className="grid grid-cols-5 gap-2">
                {(['thumb', 'index', 'middle', 'ring', 'pinky'] as const).map((f) => {
                  const ext = liveHand?.fingerExtension[f] ?? false;
                  return (
                    <div
                      key={f}
                      className={`rounded-xl border p-2.5 text-center transition ${
                        ext
                          ? 'border-[#00D9FF]/45 bg-[#00D9FF]/15 text-[#00D9FF]'
                          : 'border-white/10 bg-[#070A12]/60 text-[#8996AA]'
                      }`}
                    >
                      <div className="text-[10px] uppercase font-semibold">{f}</div>
                      <div className="mt-1 font-mono text-[11px]">
                        {ext ? 'EXT' : 'CURL'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 21 Landmark Coordinates Table */}
            <div className="glass-card rounded-2xl overflow-hidden">
              <div className="border-b border-white/10 px-4 py-2.5 flex items-center justify-between">
                <span className="text-xs font-medium text-[#F5F7FF]">
                  21 Hand Landmark Coordinates (Normalized Video Space)
                </span>
              </div>
              <div className="max-h-[340px] overflow-y-auto">
                <table className="w-full text-left font-mono text-[11px]">
                  <thead className="sticky top-0 bg-[#0D1320] text-[#8996AA] border-b border-white/10">
                    <tr>
                      <th className="px-3 py-2">#</th>
                      <th className="px-3 py-2">Joint</th>
                      <th className="px-3 py-2">X</th>
                      <th className="px-3 py-2">Y</th>
                      <th className="px-3 py-2">Z</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {Array.from({ length: 21 }).map((_, idx) => {
                      const lm = liveHand?.landmarks[idx];
                      return (
                        <tr key={idx} className="hover:bg-white/5">
                          <td className="px-3 py-1.5 text-[#8996AA]">{idx}</td>
                          <td className="px-3 py-1.5 text-[#F5F7FF]">
                            {LANDMARK_NAMES[idx]}
                          </td>
                          <td className="px-3 py-1.5 text-[#00D9FF]">
                            {lm ? lm.x.toFixed(4) : '—'}
                          </td>
                          <td className="px-3 py-1.5 text-[#00D9FF]">
                            {lm ? lm.y.toFixed(4) : '—'}
                          </td>
                          <td className="px-3 py-1.5 text-[#865BFF]">
                            {lm ? lm.z.toFixed(4) : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
