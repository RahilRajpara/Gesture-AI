import { Landmark3D, StaticGesture } from '../types';
import { ExtractedHandFeatures } from './featureExtractor';

export interface StaticPrediction {
  gesture: StaticGesture;
  confidence: number;
}

/**
 * Geometric & kinematic rule-based static gesture classifier.
 * Tuned for 3D invariance across camera angles, lighting, and left/right hands.
 */
export function classifyStaticGestureRules(
  landmarks: Landmark3D[],
  features: ExtractedHandFeatures
): StaticPrediction {
  const { fingerExtension, pinchDistance, jointAngles, tipToWristDistances } = features;
  const { thumb, index, middle, ring, pinky } = fingerExtension;

  const extendedNonThumbCount = [index, middle, ring, pinky].filter(Boolean).length;
  const avgFingerTipDist =
    (tipToWristDistances[1] +
      tipToWristDistances[2] +
      tipToWristDistances[3] +
      tipToWristDistances[4]) /
    4;

  // 1. THUMBS_UP: thumb extended clearly upward above wrist/index MCP, 4 fingers curled
  const thumbTip = landmarks[4];
  const wrist = landmarks[0];
  const indexMcp = landmarks[5];
  if (
    thumb &&
    extendedNonThumbCount === 0 &&
    thumbTip.y < indexMcp.y - 0.025 &&
    thumbTip.y < wrist.y - 0.05
  ) {
    const uprightness = Math.min(1, (wrist.y - thumbTip.y) / (features.palmSize * 1.3));
    return {
      gesture: 'THUMBS_UP',
      confidence: Math.min(0.97, 0.75 + uprightness * 0.22),
    };
  }

  // 2. FIST: all 4 non-thumb fingers curled & fingertips tucked close to palm/wrist
  if (extendedNonThumbCount === 0 && avgFingerTipDist < 1.38) {
    const curlScore = Math.max(0.72, 1.0 - Math.max(0, avgFingerTipDist - 0.75) * 0.45);
    return {
      gesture: 'FIST',
      confidence: Math.min(0.97, curlScore),
    };
  }

  // 3. PINCH: thumb tip and index tip touching while at least one other finger is open
  //    (so a closed fist never gets misclassified as a pinch)
  const otherOpenCount = [middle, ring, pinky].filter(Boolean).length;
  if (pinchDistance < 0.36 && otherOpenCount >= 1) {
    const conf = Math.min(0.98, Math.max(0.72, 1.0 - pinchDistance * 0.95));
    return { gesture: 'PINCH', confidence: conf };
  }

  // 4. OPEN_PALM: all 4 fingers open and thumb extended (or tips widely open)
  if (index && middle && ring && pinky && (thumb || features.tipToWristDistances[0] > 1.05)) {
    const spreadBonus = Math.min(0.14, features.interTipDistances[1] * 0.2);
    return {
      gesture: 'OPEN_PALM',
      confidence: Math.min(0.98, 0.84 + spreadBonus),
    };
  }

  // 5. FOUR_FINGERS: 4 fingers extended, thumb tucked in
  if (!thumb && index && middle && ring && pinky) {
    return { gesture: 'FOUR_FINGERS', confidence: 0.91 };
  }

  // 6. THREE_FINGERS: index, middle, ring extended, pinky curled
  if (index && middle && ring && !pinky) {
    return { gesture: 'THREE_FINGERS', confidence: 0.9 };
  }

  // 7. PEACE: index + middle extended, ring + pinky curled
  if (index && middle && !ring && !pinky) {
    const vSpread = Math.min(0.14, features.interTipDistances[1] * 0.25);
    return {
      gesture: 'PEACE',
      confidence: Math.min(0.96, 0.82 + vSpread),
    };
  }

  // 8. POINTING: only index extended, middle + ring + pinky curled
  if (index && !middle && !ring && !pinky) {
    const straightness = jointAngles[3];
    return {
      gesture: 'POINTING',
      confidence: Math.min(0.96, 0.78 + straightness * 0.18),
    };
  }

  // Soft fallback for slightly wider pinch when other 3 fingers are open
  if (pinchDistance < 0.44 && middle && ring && pinky) {
    return { gesture: 'PINCH', confidence: 0.74 };
  }

  return { gesture: 'NONE', confidence: 0 };
}
