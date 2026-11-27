import { Landmark3D } from '../types';

interface SmoothedSlot {
  landmarks: Landmark3D[];
  lastSeenMs: number;
}

/**
 * Exponential Moving Average (EMA) smoother per hand key.
 * Reduces high-frequency MediaPipe jitter while keeping fast gesture response.
 */
export class LandmarkSmoother {
  private slots = new Map<string, SmoothedSlot>();
  private readonly staleTimeoutMs = 350;

  smooth(key: string, raw: Landmark3D[], sensitivity: number, nowMs: number): Landmark3D[] {
    // sensitivity 0.2..1.0 maps to alpha 0.25..0.85
    const alpha = Math.min(0.9, Math.max(0.2, 0.15 + sensitivity * 0.7));
    const existing = this.slots.get(key);

    if (
      !existing ||
      nowMs - existing.lastSeenMs > this.staleTimeoutMs ||
      existing.landmarks.length !== raw.length
    ) {
      const cloned = raw.map((pt) => ({ ...pt }));
      this.slots.set(key, { landmarks: cloned, lastSeenMs: nowMs });
      return cloned;
    }

    const smoothed = raw.map((pt, i) => {
      const prev = existing.landmarks[i];
      return {
        x: prev.x + alpha * (pt.x - prev.x),
        y: prev.y + alpha * (pt.y - prev.y),
        z: prev.z + alpha * (pt.z - prev.z),
      };
    });

    this.slots.set(key, { landmarks: smoothed, lastSeenMs: nowMs });
    return smoothed;
  }

  prune(nowMs: number): void {
    for (const [key, slot] of this.slots.entries()) {
      if (nowMs - slot.lastSeenMs > this.staleTimeoutMs) {
        this.slots.delete(key);
      }
    }
  }

  reset(): void {
    this.slots.clear();
  }
}
