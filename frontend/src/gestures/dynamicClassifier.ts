import { DynamicGesture, Landmark3D } from '../types';

interface TrajectoryPoint {
  x: number;
  y: number;
  orientationDeg: number;
  t: number;
}

export interface DynamicMotionResult {
  gesture: DynamicGesture;
  confidence: number;
  velocity: { x: number; y: number; speed: number };
  acceleration: number;
  twoHandDistance: number | null;
}

/**
 * Temporal trajectory analyzer for swipes, circular motion, hand rotation,
 * and two-hand expansion/contraction.
 */
export class DynamicGestureTracker {
  private histories = new Map<string, TrajectoryPoint[]>();
  private lastSpeed = new Map<string, number>();
  private twoHandDistHistory: Array<{ dist: number; t: number }> = [];
  private readonly windowMs = 550;

  updateSingleHand(
    key: string,
    palmCenter: Landmark3D,
    orientationDeg: number,
    nowMs: number
  ): {
    gesture: DynamicGesture;
    confidence: number;
    velocity: { x: number; y: number; speed: number };
    acceleration: number;
  } {
    const list = this.histories.get(key) ?? [];
    list.push({
      x: palmCenter.x,
      y: palmCenter.y,
      orientationDeg,
      t: nowMs,
    });

    while (list.length > 0 && nowMs - list[0].t > this.windowMs) {
      list.shift();
    }
    this.histories.set(key, list);

    if (list.length < 4) {
      return {
        gesture: 'NONE',
        confidence: 0,
        velocity: { x: 0, y: 0, speed: 0 },
        acceleration: 0,
      };
    }

    const prev = list[list.length - 2];
    const curr = list[list.length - 1];
    const dt = Math.max(0.008, (curr.t - prev.t) / 1000);
    // Invert X because webcam feed is mirrored horizontally for the user
    const vx = -(curr.x - prev.x) / dt;
    const vy = (curr.y - prev.y) / dt;
    const speed = Math.hypot(vx, vy);

    const prevSpeed = this.lastSpeed.get(key) ?? speed;
    const acceleration = (speed - prevSpeed) / dt;
    this.lastSpeed.set(key, speed);

    // Total displacement over window (in mirrored screen space)
    const first = list[0];
    const totalDt = Math.max(0.05, (curr.t - first.t) / 1000);
    const dx = -(curr.x - first.x);
    const dy = curr.y - first.y;
    const netDisp = Math.hypot(dx, dy);

    // 1. Swipe detection: crisp net displacement & directional dominance
    if (netDisp > 0.22 && totalDt < 0.55) {
      const avgSpeed = netDisp / totalDt;
      if (avgSpeed > 0.55) {
        const conf = Math.min(0.95, 0.65 + (avgSpeed - 0.55) * 0.35);
        if (Math.abs(dx) > Math.abs(dy) * 1.35) {
          return {
            gesture: dx > 0 ? 'SWIPE_RIGHT' : 'SWIPE_LEFT',
            confidence: conf,
            velocity: { x: vx, y: vy, speed },
            acceleration,
          };
        }
        if (Math.abs(dy) > Math.abs(dx) * 1.35) {
          return {
            gesture: dy < 0 ? 'SWIPE_UP' : 'SWIPE_DOWN',
            confidence: conf,
            velocity: { x: vx, y: vy, speed },
            acceleration,
          };
        }
      }
    }

    // 2. Circular motion detection around trajectory centroid
    if (list.length >= 10) {
      let cx = 0;
      let cy = 0;
      for (const p of list) {
        cx += p.x;
        cy += p.y;
      }
      cx /= list.length;
      cy /= list.length;

      let totalAngleSweep = 0;
      let avgRadius = 0;
      for (let i = 1; i < list.length; i++) {
        const a0 = Math.atan2(list[i - 1].y - cy, list[i - 1].x - cx);
        const a1 = Math.atan2(list[i].y - cy, list[i].x - cx);
        let da = a1 - a0;
        if (da > Math.PI) da -= 2 * Math.PI;
        if (da < -Math.PI) da += 2 * Math.PI;
        totalAngleSweep += da;
        avgRadius += Math.hypot(list[i].x - cx, list[i].y - cy);
      }
      avgRadius /= list.length - 1;

      if (Math.abs(totalAngleSweep) > Math.PI * 1.25 && avgRadius > 0.045) {
        return {
          gesture: 'CIRCULAR_MOTION',
          confidence: Math.min(0.92, 0.7 + (Math.abs(totalAngleSweep) - Math.PI) * 0.15),
          velocity: { x: vx, y: vy, speed },
          acceleration,
        };
      }
    }

    // 3. Hand rotation: large change in palm orientation without huge translation
    let angleDeltaSum = 0;
    for (let i = 1; i < list.length; i++) {
      let d = list[i].orientationDeg - list[i - 1].orientationDeg;
      if (d > 180) d -= 360;
      if (d < -180) d += 360;
      angleDeltaSum += d;
    }
    if (Math.abs(angleDeltaSum) > 42 && netDisp < 0.16) {
      return {
        gesture: 'HAND_ROTATION',
        confidence: Math.min(0.9, 0.68 + (Math.abs(angleDeltaSum) - 42) / 120),
        velocity: { x: vx, y: vy, speed },
        acceleration,
      };
    }

    return {
      gesture: 'NONE',
      confidence: 0,
      velocity: { x: vx, y: vy, speed },
      acceleration,
    };
  }

  updateTwoHands(
    palmA: Landmark3D | null,
    palmB: Landmark3D | null,
    nowMs: number
  ): { gesture: DynamicGesture; confidence: number; distance: number | null } {
    if (!palmA || !palmB) {
      this.twoHandDistHistory = [];
      return { gesture: 'NONE', confidence: 0, distance: null };
    }

    const dist = Math.hypot(palmA.x - palmB.x, palmA.y - palmB.y);
    this.twoHandDistHistory.push({ dist, t: nowMs });
    while (
      this.twoHandDistHistory.length > 0 &&
      nowMs - this.twoHandDistHistory[0].t > 450
    ) {
      this.twoHandDistHistory.shift();
    }

    if (this.twoHandDistHistory.length >= 5) {
      const first = this.twoHandDistHistory[0];
      const delta = dist - first.dist;
      if (delta > 0.1) {
        return {
          gesture: 'TWO_HANDS_APART',
          confidence: Math.min(0.94, 0.72 + delta * 1.1),
          distance: dist,
        };
      }
      if (delta < -0.1) {
        return {
          gesture: 'TWO_HANDS_TOGETHER',
          confidence: Math.min(0.94, 0.72 + Math.abs(delta) * 1.1),
          distance: dist,
        };
      }
    }

    return { gesture: 'NONE', confidence: 0, distance: dist };
  }

  prune(nowMs: number): void {
    for (const [key, list] of this.histories.entries()) {
      if (list.length === 0 || nowMs - list[list.length - 1].t > 700) {
        this.histories.delete(key);
        this.lastSpeed.delete(key);
      }
    }
  }

  reset(): void {
    this.histories.clear();
    this.lastSpeed.clear();
    this.twoHandDistHistory = [];
  }
}
