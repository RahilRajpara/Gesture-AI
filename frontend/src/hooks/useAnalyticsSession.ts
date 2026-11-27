import { useCallback, useRef, useState } from 'react';
import { AnyGesture, GestureEventRecord, SessionAnalytics } from '../types';

function createEmptyAnalytics(): SessionAnalytics {
  return {
    sessionStartMs: Date.now(),
    totalDetectedGestures: 0,
    gestureCounts: {},
    confidenceHistory: [],
    fpsHistory: [],
    latencyHistory: [],
    recentEvents: [],
    avgFps: 0,
    avgLatencyMs: 0,
    avgConfidence: 0,
    trackingStability: 0,
  };
}

export function useAnalyticsSession() {
  const dataRef = useRef<SessionAnalytics>(createEmptyAnalytics());
  const [analytics, setAnalytics] = useState<SessionAnalytics>(() =>
    createEmptyAnalytics()
  );

  const fpsSumRef = useRef(0);
  const fpsCountRef = useRef(0);
  const latSumRef = useRef(0);
  const latCountRef = useRef(0);
  const confSumRef = useRef(0);
  const confCountRef = useRef(0);
  const lastUiPushRef = useRef(0);

  const recordTelemetrySample = useCallback(
    (fps: number, latencyMs: number, trackingStability: number) => {
      const now = Date.now();
      const d = dataRef.current;

      if (fps > 0) {
        fpsSumRef.current += fps;
        fpsCountRef.current += 1;
        d.avgFps = fpsSumRef.current / fpsCountRef.current;
      }
      if (latencyMs > 0) {
        latSumRef.current += latencyMs;
        latCountRef.current += 1;
        d.avgLatencyMs = latSumRef.current / latCountRef.current;
      }
      d.trackingStability = trackingStability;

      // Sample time series roughly once per second
      const lastFpsT = d.fpsHistory[d.fpsHistory.length - 1]?.t ?? 0;
      if (now - lastFpsT >= 1000) {
        d.fpsHistory = [...d.fpsHistory.slice(-59), { t: now, fps: Math.round(fps) }];
        d.latencyHistory = [
          ...d.latencyHistory.slice(-59),
          { t: now, latencyMs: Number(latencyMs.toFixed(1)) },
        ];
      }

      if (now - lastUiPushRef.current >= 1000) {
        lastUiPushRef.current = now;
        setAnalytics({ ...d });
      }
    },
    []
  );

  const recordGestureEvent = useCallback(
    (gesture: AnyGesture, confidence: number, source: 'rules' | 'mlp-model') => {
      if (gesture === 'NONE') return;
      const now = Date.now();
      const d = dataRef.current;

      d.totalDetectedGestures += 1;
      d.gestureCounts = {
        ...d.gestureCounts,
        [gesture]: (d.gestureCounts[gesture] ?? 0) + 1,
      };

      confSumRef.current += confidence;
      confCountRef.current += 1;
      d.avgConfidence = confSumRef.current / confCountRef.current;

      d.confidenceHistory = [
        ...d.confidenceHistory.slice(-49),
        { t: now, confidence: Number((confidence * 100).toFixed(1)) },
      ];

      const ev: GestureEventRecord = {
        id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
        gesture,
        confidence,
        timestamp: now,
        source,
      };
      d.recentEvents = [ev, ...d.recentEvents.slice(0, 24)];
      setAnalytics({ ...d });
    },
    []
  );

  const resetAnalytics = useCallback(() => {
    fpsSumRef.current = 0;
    fpsCountRef.current = 0;
    latSumRef.current = 0;
    latCountRef.current = 0;
    confSumRef.current = 0;
    confCountRef.current = 0;
    const fresh = createEmptyAnalytics();
    dataRef.current = fresh;
    setAnalytics(fresh);
  }, []);

  return {
    analytics,
    recordTelemetrySample,
    recordGestureEvent,
    resetAnalytics,
  };
}
