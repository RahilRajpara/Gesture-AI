export type AppPage =
  | 'landing'
  | 'studio'
  | 'library'
  | 'lab'
  | 'analytics'
  | 'settings';

export type VisualModeId =
  | 'particle-universe'
  | 'galaxy-simulation'
  | 'fluid-simulation'
  | 'fireworks'
  | 'geometric-universe'
  | 'dna-helix'
  | 'energy-waves'
  | 'drawing-studio';

export type StaticGesture =
  | 'NONE'
  | 'OPEN_PALM'
  | 'FIST'
  | 'PEACE'
  | 'POINTING'
  | 'THUMBS_UP'
  | 'PINCH'
  | 'THREE_FINGERS'
  | 'FOUR_FINGERS';

export type DynamicGesture =
  | 'NONE'
  | 'SWIPE_LEFT'
  | 'SWIPE_RIGHT'
  | 'SWIPE_UP'
  | 'SWIPE_DOWN'
  | 'CIRCULAR_MOTION'
  | 'HAND_ROTATION'
  | 'TWO_HANDS_APART'
  | 'TWO_HANDS_TOGETHER';

export type AnyGesture = StaticGesture | DynamicGesture;

export interface Landmark3D {
  x: number;
  y: number;
  z: number;
}

export interface FingerExtensionState {
  thumb: boolean;
  index: boolean;
  middle: boolean;
  ring: boolean;
  pinky: boolean;
}

export interface HandFrameData {
  id: number;
  handedness: 'Left' | 'Right';
  score: number;
  landmarks: Landmark3D[];
  worldLandmarks: Landmark3D[];
  fingerExtension: FingerExtensionState;
  palmCenter: Landmark3D;
  palmOrientationDeg: number;
  pinchDistance: number;
  velocity: { x: number; y: number; speed: number };
  acceleration: number;
  staticGesture: StaticGesture;
  staticConfidence: number;
}

export interface TrackingSnapshot {
  timestamp: number;
  hands: HandFrameData[];
  fps: number;
  inferenceLatencyMs: number;
  trackingStability: number;
  activeStaticGesture: StaticGesture;
  activeDynamicGesture: DynamicGesture;
  confidence: number;
  inferenceSource: 'rules' | 'mlp-model';
  twoHandDistance: number | null;
}

export type CameraStatus =
  | 'idle'
  | 'requesting'
  | 'active'
  | 'denied'
  | 'not-found'
  | 'error';

export type GraphicsQuality = 'low' | 'medium' | 'high';
export type BackgroundPreset = 'void-obsidian' | 'deep-nebula' | 'grid-horizon';

export interface UserSettings {
  selectedDeviceId: string;
  preferredHand: 'both' | 'Left' | 'Right';
  trackingSensitivity: number; // 0.2 - 1.0 (smoothing responsiveness)
  confidenceThreshold: number; // 0.4 - 0.95
  particleDensity: number; // 0.25 - 1.5
  animationSpeed: number; // 0.25 - 2.0
  visualIntensity: number; // 0.3 - 1.8
  particleQuality: GraphicsQuality;
  graphicsQuality: GraphicsQuality;
  showCameraPreview: boolean;
  backgroundPreset: BackgroundPreset;
  useCustomMlModel: boolean;
}

export interface VisualActionState {
  explosionPulse: number; // timestamp of last open palm explosion
  attractionStrength: number; // 0..1 when fist
  geometricModePulse: number; // peace sign toggle/pulse
  energyWavePulse: number; // four fingers pulse
  fireworkTrigger: number; // timestamp of pinch firework
  pinchZoom: number; // 0.4..2.2 continuous zoom
  cameraZoom: number; // 0.45 (zoomed out) .. 2.35 (zoomed in) controlled by Fist / Open Palm
  pointerActive: boolean;
  pointerNdc: { x: number; y: number }; // -1..1
  pointerTrail: Array<{ x: number; y: number; t: number }>;
  orbitDelta: { x: number; y: number };
  twoHandScale: number; // 0.5..2.0
  isAnimationPaused: boolean;
  clearDrawingPulse: number;
  colorShiftIndex: number;
  brushSize: number;
}

export interface GestureEventRecord {
  id: string;
  gesture: AnyGesture;
  confidence: number;
  timestamp: number;
  source: 'rules' | 'mlp-model';
}

export interface SessionAnalytics {
  sessionStartMs: number;
  totalDetectedGestures: number;
  gestureCounts: Record<string, number>;
  confidenceHistory: Array<{ t: number; confidence: number }>;
  fpsHistory: Array<{ t: number; fps: number }>;
  latencyHistory: Array<{ t: number; latencyMs: number }>;
  recentEvents: GestureEventRecord[];
  avgFps: number;
  avgLatencyMs: number;
  avgConfidence: number;
  trackingStability: number;
}

export interface ModelEvaluationReport {
  available: boolean;
  modelType: string;
  trainedAt: string | null;
  datasetSamples: number;
  numClasses: number;
  classes: string[];
  accuracy: number | null;
  precision: number | null;
  recall: number | null;
  f1Score: number | null;
  confusionMatrix: number[][] | null;
  note: string;
}

export interface GestureSampleRecord {
  id: string;
  label: StaticGesture | string;
  handedness: 'Left' | 'Right';
  timestamp: number;
  features: number[];
  landmarks: Landmark3D[];
}
