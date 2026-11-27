import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AnyGesture,
  CameraStatus,
  DynamicGesture,
  HandFrameData,
  StaticGesture,
  TrackingSnapshot,
  UserSettings,
  VisualActionState,
  VisualModeId,
} from '../types';
import {
  listVideoDevices,
  startWebcamStream,
  stopWebcamStream,
  VideoDeviceInfo,
} from '../vision/cameraManager';
import { HandTrackerEngine } from '../vision/handTracker';
import { LandmarkSmoother } from '../vision/landmarkSmoother';
import { drawHandSkeletonOverlay } from '../vision/skeletonRenderer';
import { extractHandFeatures } from '../gestures/featureExtractor';
import { classifyStaticGestureRules } from '../gestures/staticClassifier';
import { DynamicGestureTracker } from '../gestures/dynamicClassifier';
import {
  loadExportedMlpModel,
  predictWithExportedMlp,
} from '../gestures/mlpInference';
import {
  createInitialVisualActionState,
  GestureActionMapper,
} from '../gestures/actionMapper';

export interface TrackingHudState {
  cameraStatus: CameraStatus;
  cameraError: string | null;
  modelLoading: boolean;
  modelError: string | null;
  fps: number;
  inferenceLatencyMs: number;
  trackingStability: number;
  detectedHandsCount: number;
  activeStaticGesture: StaticGesture;
  activeDynamicGesture: DynamicGesture;
  confidence: number;
  inferenceSource: 'rules' | 'mlp-model';
  handsSummary: Array<{
    handedness: 'Left' | 'Right';
    score: number;
    gesture: StaticGesture;
  }>;
}

const INITIAL_SNAPSHOT: TrackingSnapshot = {
  timestamp: 0,
  hands: [],
  fps: 0,
  inferenceLatencyMs: 0,
  trackingStability: 0,
  activeStaticGesture: 'NONE',
  activeDynamicGesture: 'NONE',
  confidence: 0,
  inferenceSource: 'rules',
  twoHandDistance: null,
};

interface UseHandTrackingOptions {
  settings: UserSettings;
  activeMode: VisualModeId;
  onModeChange: (nextMode: VisualModeId) => void;
  onTelemetrySample?: (fps: number, latencyMs: number, stability: number) => void;
  onGestureEvent?: (
    gesture: AnyGesture,
    confidence: number,
    source: 'rules' | 'mlp-model'
  ) => void;
}

export function useHandTracking({
  settings,
  activeMode,
  onModeChange,
  onTelemetrySample,
  onGestureEvent,
}: UseHandTrackingOptions) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const isRunningRef = useRef(false);

  const trackerRef = useRef<HandTrackerEngine | null>(null);
  const smootherRef = useRef(new LandmarkSmoother());
  const dynamicTrackerRef = useRef(new DynamicGestureTracker());
  const actionMapperRef = useRef(new GestureActionMapper());

  // 60 FPS mutable refs consumed directly by Three.js / Canvas renderers without React re-renders
  const trackingRef = useRef<TrackingSnapshot>({ ...INITIAL_SNAPSHOT });
  const actionStateRef = useRef<VisualActionState>(createInitialVisualActionState());

  // Keep latest settings/callbacks in refs for the rAF loop
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const activeModeRef = useRef(activeMode);
  activeModeRef.current = activeMode;
  const callbacksRef = useRef({ onModeChange, onTelemetrySample, onGestureEvent });
  callbacksRef.current = { onModeChange, onTelemetrySample, onGestureEvent };

  const [devices, setDevices] = useState<VideoDeviceInfo[]>([]);
  const [hud, setHud] = useState<TrackingHudState>({
    cameraStatus: 'idle',
    cameraError: null,
    modelLoading: false,
    modelError: null,
    fps: 0,
    inferenceLatencyMs: 0,
    trackingStability: 0,
    detectedHandsCount: 0,
    activeStaticGesture: 'NONE',
    activeDynamicGesture: 'NONE',
    confidence: 0,
    inferenceSource: 'rules',
    handsSummary: [],
  });

  // Stability window (last 30 frames: 1 if hand detected with score > 0.6)
  const stabilityWindowRef = useRef<number[]>([]);
  const frameTimestampsRef = useRef<number[]>([]);
  const lastHudUpdateRef = useRef(0);

  const refreshDevices = useCallback(async () => {
    const list = await listVideoDevices();
    setDevices(list);
  }, []);

  useEffect(() => {
    refreshDevices();
  }, [refreshDevices]);

  const stopCamera = useCallback(() => {
    isRunningRef.current = false;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    stopWebcamStream(streamRef.current);
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (overlayCanvasRef.current) {
      const ctx = overlayCanvasRef.current.getContext('2d');
      ctx?.clearRect(
        0,
        0,
        overlayCanvasRef.current.width,
        overlayCanvasRef.current.height
      );
    }
    smootherRef.current.reset();
    dynamicTrackerRef.current.reset();
    trackingRef.current = { ...INITIAL_SNAPSHOT };

    setHud((prev) => ({
      ...prev,
      cameraStatus: 'idle',
      cameraError: null,
      fps: 0,
      inferenceLatencyMs: 0,
      detectedHandsCount: 0,
      activeStaticGesture: 'NONE',
      activeDynamicGesture: 'NONE',
      confidence: 0,
      handsSummary: [],
    }));
  }, []);

  const attachStreamToVideo = useCallback(async (stream: MediaStream) => {
    const video = videoRef.current;
    if (!video) return;
    video.srcObject = stream;
    video.playsInline = true;
    video.muted = true;
    await video.play();
  }, []);

  const startProcessingLoop = useCallback(() => {
    if (isRunningRef.current) return;
    isRunningRef.current = true;

    const tick = () => {
      if (!isRunningRef.current) return;

      const nowMs = performance.now();
      const video = videoRef.current;
      const tracker = trackerRef.current;
      const curSettings = settingsRef.current;

      if (video && tracker && video.readyState >= 2) {
        const t0 = performance.now();
        const result = tracker.detectFrame(video, nowMs);
        const latencyMs = performance.now() - t0;

        if (result !== null) {
          // FPS calculation via rolling 1-second timestamp window
          const stamps = frameTimestampsRef.current;
          stamps.push(nowMs);
          while (stamps.length > 0 && nowMs - stamps[0] > 1000) {
            stamps.shift();
          }
          const fps = stamps.length;

          const mlpModel = curSettings.useCustomMlModel
            ? null // resolved below asynchronously via loaded cache
            : null;
          void mlpModel;

          const hands: HandFrameData[] = [];
          let inferenceSource: 'rules' | 'mlp-model' = 'rules';
          let primaryDynamic: DynamicGesture = 'NONE';

          const count = result.landmarks?.length ?? 0;
          for (let i = 0; i < count; i++) {
            const rawLm = result.landmarks[i];
            const rawWorld = result.worldLandmarks?.[i] ?? rawLm;
            const cat = result.handednesses?.[i]?.[0];
            const handedness: 'Left' | 'Right' =
              cat?.categoryName === 'Left' ? 'Left' : 'Right';
            const score = cat?.score ?? 0.9;

            // Filter by preferred hand if user chose Left or Right only
            if (
              curSettings.preferredHand !== 'both' &&
              handedness !== curSettings.preferredHand
            ) {
              continue;
            }

            const slotKey = `${handedness}-${i}`;
            const smoothedLm = smootherRef.current.smooth(
              slotKey,
              rawLm,
              curSettings.trackingSensitivity,
              nowMs
            );

            // Aspect-correct normalized coordinates so 16:9 video doesn't distort 3D angles/distances
            const aspect = (video.videoWidth || 16) / (video.videoHeight || 9);
            const isoLm = smoothedLm.map((pt) => ({
              x: pt.x * aspect,
              y: pt.y,
              z: pt.z * aspect,
            }));

            const extracted = extractHandFeatures(isoLm, handedness);
            const rulePred = classifyStaticGestureRules(isoLm, extracted);

            let staticGesture = rulePred.gesture;
            let staticConfidence = rulePred.confidence;

            // Optional custom MLP enhancement if loaded
            const loadedMlp = (window as unknown as { __gfMlpModel?: ReturnType<typeof Object> })
              .__gfMlpModel as Parameters<typeof predictWithExportedMlp>[1] | undefined;
            if (curSettings.useCustomMlModel && loadedMlp) {
              const mlpPred = predictWithExportedMlp(extracted.featureVector, loadedMlp);
              if (mlpPred && mlpPred.confidence >= curSettings.confidenceThreshold) {
                staticGesture = mlpPred.gesture;
                staticConfidence = mlpPred.confidence;
                inferenceSource = 'mlp-model';
              }
            }

            const dyn = dynamicTrackerRef.current.updateSingleHand(
              slotKey,
              extracted.palmCenter,
              extracted.palmOrientationDeg,
              nowMs
            );

            if (i === 0 && dyn.gesture !== 'NONE') {
              primaryDynamic = dyn.gesture;
            }

            hands.push({
              id: i,
              handedness,
              score,
              landmarks: smoothedLm,
              worldLandmarks: rawWorld,
              fingerExtension: extracted.fingerExtension,
              palmCenter: extracted.palmCenter,
              palmOrientationDeg: extracted.palmOrientationDeg,
              pinchDistance: extracted.pinchDistance,
              velocity: dyn.velocity,
              acceleration: dyn.acceleration,
              staticGesture,
              staticConfidence,
            });
          }

          smootherRef.current.prune(nowMs);
          dynamicTrackerRef.current.prune(nowMs);

          // Two-hand distance & dynamics
          const twoHand = dynamicTrackerRef.current.updateTwoHands(
            hands[0]?.palmCenter ?? null,
            hands[1]?.palmCenter ?? null,
            nowMs
          );
          if (twoHand.gesture !== 'NONE') {
            primaryDynamic = twoHand.gesture;
          }

          // Tracking stability calculation
          const stabWin = stabilityWindowRef.current;
          stabWin.push(hands.length > 0 ? 1 : 0);
          if (stabWin.length > 30) stabWin.shift();
          const trackingStability =
            stabWin.reduce((a, b) => a + b, 0) / Math.max(1, stabWin.length);

          const primary = hands[0] ?? null;
          const snapshot: TrackingSnapshot = {
            timestamp: nowMs,
            hands,
            fps,
            inferenceLatencyMs: latencyMs,
            trackingStability,
            activeStaticGesture: primary?.staticGesture ?? 'NONE',
            activeDynamicGesture: primaryDynamic,
            confidence: primary?.staticConfidence ?? 0,
            inferenceSource,
            twoHandDistance: twoHand.distance,
          };

          trackingRef.current = snapshot;

          // Map gestures -> visual actions
          actionMapperRef.current.processFrame(
            snapshot,
            actionStateRef.current,
            activeModeRef.current,
            curSettings.confidenceThreshold,
            {
              onModeChange: (next) => callbacksRef.current.onModeChange(next),
              onGestureEvent: (g, c, s) =>
                callbacksRef.current.onGestureEvent?.(g, c, s),
            }
          );

          // Render 21-landmark skeleton directly onto overlay canvas
          const canvas = overlayCanvasRef.current;
          if (canvas) {
            if (
              canvas.width !== video.videoWidth ||
              canvas.height !== video.videoHeight
            ) {
              canvas.width = video.videoWidth;
              canvas.height = video.videoHeight;
            }
            const ctx = canvas.getContext('2d');
            if (ctx) {
              drawHandSkeletonOverlay(ctx, canvas.width, canvas.height, hands, true);
            }
          }

          callbacksRef.current.onTelemetrySample?.(
            fps,
            latencyMs,
            trackingStability
          );

          // Throttle React HUD updates to ~10 Hz
          if (nowMs - lastHudUpdateRef.current >= 100) {
            lastHudUpdateRef.current = nowMs;
            setHud((prev) => ({
              ...prev,
              fps,
              inferenceLatencyMs: Number(latencyMs.toFixed(1)),
              trackingStability,
              detectedHandsCount: hands.length,
              activeStaticGesture: snapshot.activeStaticGesture,
              activeDynamicGesture: snapshot.activeDynamicGesture,
              confidence: snapshot.confidence,
              inferenceSource: snapshot.inferenceSource,
              handsSummary: hands.map((h) => ({
                handedness: h.handedness,
                score: h.score,
                gesture: h.staticGesture,
              })),
            }));
          }
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const startCamera = useCallback(
    async (overrideDeviceId?: string) => {
      stopCamera();
      setHud((prev) => ({
        ...prev,
        cameraStatus: 'requesting',
        cameraError: null,
        modelLoading: true,
        modelError: null,
      }));

      // Load MediaPipe HandLandmarker & optional exported MLP weights in parallel
      if (!trackerRef.current) {
        trackerRef.current = new HandTrackerEngine();
      }

      const [camResult, modelRes] = await Promise.allSettled([
        startWebcamStream(overrideDeviceId ?? settingsRef.current.selectedDeviceId),
        trackerRef.current.initialize(),
      ]);

      // Attempt optional MLP model load silently
      loadExportedMlpModel().then((m) => {
        if (m) {
          (window as unknown as { __gfMlpModel?: unknown }).__gfMlpModel = m;
        }
      });

      if (modelRes.status === 'rejected') {
        setHud((prev) => ({
          ...prev,
          modelLoading: false,
          modelError:
            'Failed to initialize MediaPipe Hand Landmarker. Ensure WebGL/WASM is enabled.',
        }));
      } else {
        setHud((prev) => ({ ...prev, modelLoading: false, modelError: null }));
      }

      if (camResult.status === 'fulfilled' && camResult.value.stream) {
        streamRef.current = camResult.value.stream;
        await attachStreamToVideo(camResult.value.stream);
        await refreshDevices();
        setHud((prev) => ({
          ...prev,
          cameraStatus: 'active',
          cameraError: null,
        }));
        startProcessingLoop();
      } else if (camResult.status === 'fulfilled') {
        setHud((prev) => ({
          ...prev,
          cameraStatus: camResult.value.status,
          cameraError: camResult.value.errorMessage,
        }));
      } else {
        setHud((prev) => ({
          ...prev,
          cameraStatus: 'error',
          cameraError: 'Unexpected camera initialization failure.',
        }));
      }
    },
    [attachStreamToVideo, refreshDevices, startProcessingLoop, stopCamera]
  );

  // Re-attach stream if video element mounts/unmounts across page switches while camera stays active
  const bindVideoElement = useCallback(
    (el: HTMLVideoElement | null) => {
      videoRef.current = el;
      if (el && streamRef.current && el.srcObject !== streamRef.current) {
        el.srcObject = streamRef.current;
        el.play().catch(() => {});
      }
    },
    []
  );

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopCamera();
      trackerRef.current?.dispose();
    };
  }, [stopCamera]);

  return {
    videoRef,
    bindVideoElement,
    overlayCanvasRef,
    trackingRef,
    actionStateRef,
    hud,
    devices,
    startCamera,
    stopCamera,
    refreshDevices,
  };
}
