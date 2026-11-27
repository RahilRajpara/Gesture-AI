import {
  AnyGesture,
  DynamicGesture,
  StaticGesture,
  TrackingSnapshot,
  VisualActionState,
  VisualModeId,
} from '../types';
import { MODE_ORDER } from '../utils/visualModes';

export interface ActionMapperCallbacks {
  onModeChange: (nextMode: VisualModeId) => void;
  onGestureEvent: (
    gesture: AnyGesture,
    confidence: number,
    source: 'rules' | 'mlp-model'
  ) => void;
}

export function createInitialVisualActionState(): VisualActionState {
  return {
    explosionPulse: 0,
    attractionStrength: 0,
    geometricModePulse: 0,
    energyWavePulse: 0,
    fireworkTrigger: 0,
    pinchZoom: 1.0,
    cameraZoom: 1.0,
    pointerActive: false,
    pointerNdc: { x: 0, y: 0 },
    pointerTrail: [],
    orbitDelta: { x: 0, y: 0 },
    twoHandScale: 1.0,
    isAnimationPaused: false,
    clearDrawingPulse: 0,
    colorShiftIndex: 0,
    brushSize: 6,
  };
}

/**
 * Centralized Gesture-to-Visual Action Mapping Engine.
 * Enforces confidence thresholds, multi-frame debouncing, cooldowns,
 * and temporal smoothing while keeping CV recognition isolated from Three.js rendering.
 */
export class GestureActionMapper {
  private lastTriggerTimes = new Map<string, number>();
  private debounceStatic: { gesture: StaticGesture; count: number } = {
    gesture: 'NONE',
    count: 0,
  };
  private debounceDynamic: { gesture: DynamicGesture; count: number } = {
    gesture: 'NONE',
    count: 0,
  };
  private fistHoldStartMs: number | null = null;

  private readonly discreteCooldownMs = 800;
  private readonly modeSwitchCooldownMs = 1100;
  private readonly requiredDebounceFrames = 2;

  private canTrigger(key: string, nowMs: number, cooldownMs: number): boolean {
    const last = this.lastTriggerTimes.get(key) ?? 0;
    if (nowMs - last < cooldownMs) return false;
    this.lastTriggerTimes.set(key, nowMs);
    return true;
  }

  processFrame(
    snapshot: TrackingSnapshot,
    state: VisualActionState,
    currentMode: VisualModeId,
    confidenceThreshold: number,
    callbacks: ActionMapperCallbacks
  ): void {
    const now = snapshot.timestamp;
    const primaryHand = snapshot.hands[0] ?? null;

    // Decay transient continuous forces smoothly when no hand or different gesture
    state.orbitDelta.x *= 0.88;
    state.orbitDelta.y *= 0.88;

    // Prune old pointer trail entries (> 900ms)
    while (state.pointerTrail.length > 0 && now - state.pointerTrail[0].t > 900) {
      state.pointerTrail.shift();
    }

    if (!primaryHand) {
      state.attractionStrength *= 0.9;
      state.pointerActive = false;
      this.debounceStatic = { gesture: 'NONE', count: 0 };
      this.debounceDynamic = { gesture: 'NONE', count: 0 };
      this.fistHoldStartMs = null;
      return;
    }

    // Continuous fingertip tracking (index tip 8) for pointer & fluid/drawing
    const indexTip = primaryHand.landmarks[8];
    if (indexTip) {
      // Mirror X so moving hand right moves cursor right
      const ndcX = (1 - indexTip.x) * 2 - 1;
      const ndcY = -(indexTip.y * 2 - 1);
      state.pointerNdc.x += (ndcX - state.pointerNdc.x) * 0.45;
      state.pointerNdc.y += (ndcY - state.pointerNdc.y) * 0.45;
    }

    // Two-hand expansion / contraction continuous scaling
    if (snapshot.twoHandDistance !== null) {
      const targetScale = Math.min(2.0, Math.max(0.55, snapshot.twoHandDistance * 2.2));
      state.twoHandScale += (targetScale - state.twoHandScale) * 0.16;
    } else {
      state.twoHandScale += (1.0 - state.twoHandScale) * 0.03;
    }

    // Debounce static gesture
    const rawStatic =
      snapshot.confidence >= confidenceThreshold ? snapshot.activeStaticGesture : 'NONE';
    if (rawStatic === this.debounceStatic.gesture) {
      this.debounceStatic.count++;
    } else {
      this.debounceStatic = { gesture: rawStatic, count: 1 };
    }

    const stableStatic =
      this.debounceStatic.count >= this.requiredDebounceFrames
        ? this.debounceStatic.gesture
        : 'NONE';

    // Continuous & discrete static mappings
    if (stableStatic === 'POINTING') {
      state.pointerActive = true;
      state.pointerTrail.push({
        x: state.pointerNdc.x,
        y: state.pointerNdc.y,
        t: now,
      });
      if (state.pointerTrail.length > 48) state.pointerTrail.shift();
    } else {
      state.pointerActive = false;
    }

    if (stableStatic === 'FIST') {
      // Closed Fist -> Zoom IN continuously
      state.cameraZoom = Math.min(2.35, state.cameraZoom + 0.032);
      state.attractionStrength = Math.min(1, state.attractionStrength + 0.12);
      if (this.fistHoldStartMs === null) {
        this.fistHoldStartMs = now;
      } else if (
        currentMode === 'drawing-studio' &&
        now - this.fistHoldStartMs > 1200 &&
        this.canTrigger('CLEAR_DRAWING', now, 1500)
      ) {
        state.clearDrawingPulse = now;
      }
    } else {
      state.attractionStrength *= 0.85;
      this.fistHoldStartMs = null;
    }

    if (stableStatic === 'PINCH') {
      // Pinch distance controls zoom continuously & triggers fireworks on entry
      const targetZoom = Math.min(
        2.1,
        Math.max(0.45, 1.5 - primaryHand.pinchDistance * 1.8)
      );
      state.pinchZoom += (targetZoom - state.pinchZoom) * 0.15;

      if (this.canTrigger('PINCH_ACTION', now, this.discreteCooldownMs)) {
        state.fireworkTrigger = now;
        if (currentMode === 'drawing-studio') {
          state.colorShiftIndex = (state.colorShiftIndex + 1) % 6;
          state.brushSize = state.brushSize >= 14 ? 4 : state.brushSize + 2;
        }
        callbacks.onGestureEvent('PINCH', snapshot.confidence, snapshot.inferenceSource);
      }
    }

    if (stableStatic === 'OPEN_PALM') {
      // Open Palm -> Zoom OUT continuously + burst pulse on entry
      state.cameraZoom = Math.max(0.45, state.cameraZoom - 0.032);
      if (this.canTrigger('OPEN_PALM', now, this.discreteCooldownMs)) {
        state.explosionPulse = now;
        callbacks.onGestureEvent('OPEN_PALM', snapshot.confidence, snapshot.inferenceSource);
      }
    }

    if (
      stableStatic === 'PEACE' &&
      this.canTrigger('PEACE', now, this.discreteCooldownMs)
    ) {
      state.geometricModePulse = now;
      state.colorShiftIndex = (state.colorShiftIndex + 1) % 6;
      callbacks.onGestureEvent('PEACE', snapshot.confidence, snapshot.inferenceSource);
    }

    if (
      stableStatic === 'THUMBS_UP' &&
      this.canTrigger('THUMBS_UP', now, this.discreteCooldownMs)
    ) {
      state.isAnimationPaused = false;
      callbacks.onGestureEvent('THUMBS_UP', snapshot.confidence, snapshot.inferenceSource);
    }

    if (
      stableStatic === 'THREE_FINGERS' &&
      this.canTrigger('MODE_NEXT', now, this.modeSwitchCooldownMs)
    ) {
      const idx = MODE_ORDER.indexOf(currentMode);
      const next = MODE_ORDER[(idx + 1) % MODE_ORDER.length];
      callbacks.onModeChange(next);
      callbacks.onGestureEvent('THREE_FINGERS', snapshot.confidence, snapshot.inferenceSource);
    }

    if (
      stableStatic === 'FOUR_FINGERS' &&
      this.canTrigger('FOUR_FINGERS', now, this.discreteCooldownMs)
    ) {
      state.energyWavePulse = now;
      callbacks.onGestureEvent('FOUR_FINGERS', snapshot.confidence, snapshot.inferenceSource);
    }

    // Dynamic gesture handling
    const rawDyn = snapshot.activeDynamicGesture;
    if (rawDyn === this.debounceDynamic.gesture) {
      this.debounceDynamic.count++;
    } else {
      this.debounceDynamic = { gesture: rawDyn, count: 1 };
    }

    if (rawDyn === 'CIRCULAR_MOTION' || rawDyn === 'HAND_ROTATION') {
      state.orbitDelta.x += primaryHand.velocity.x * 0.04;
      state.orbitDelta.y += primaryHand.velocity.y * 0.04;
      if (this.canTrigger(rawDyn, now, 900)) {
        callbacks.onGestureEvent(rawDyn, 0.85, 'rules');
      }
    }

    if (this.debounceDynamic.count >= 2) {
      if (
        rawDyn === 'SWIPE_LEFT' &&
        this.canTrigger('MODE_PREV', now, this.modeSwitchCooldownMs)
      ) {
        const idx = MODE_ORDER.indexOf(currentMode);
        const prev = MODE_ORDER[(idx - 1 + MODE_ORDER.length) % MODE_ORDER.length];
        callbacks.onModeChange(prev);
        callbacks.onGestureEvent('SWIPE_LEFT', 0.88, 'rules');
      } else if (
        rawDyn === 'SWIPE_RIGHT' &&
        this.canTrigger('MODE_NEXT', now, this.modeSwitchCooldownMs)
      ) {
        const idx = MODE_ORDER.indexOf(currentMode);
        const next = MODE_ORDER[(idx + 1) % MODE_ORDER.length];
        callbacks.onModeChange(next);
        callbacks.onGestureEvent('SWIPE_RIGHT', 0.88, 'rules');
      } else if (
        (rawDyn === 'TWO_HANDS_APART' || rawDyn === 'TWO_HANDS_TOGETHER') &&
        this.canTrigger(rawDyn, now, 900)
      ) {
        callbacks.onGestureEvent(rawDyn, 0.86, 'rules');
      }
    }
  }
}
