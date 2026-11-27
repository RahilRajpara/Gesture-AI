import { FingerExtensionState, Landmark3D } from '../types';

export interface ExtractedHandFeatures {
  normalizedLandmarks: Landmark3D[];
  palmSize: number;
  palmCenter: Landmark3D;
  palmOrientationDeg: number;
  pinchDistance: number;
  fingerExtension: FingerExtensionState;
  jointAngles: number[];
  tipToWristDistances: number[];
  interTipDistances: number[];
  featureVector: number[]; // 83-dim deterministic vector for MLP / dataset export
}

export function dist3D(a: Landmark3D, b: Landmark3D): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

export function dist2D(a: Landmark3D, b: Landmark3D): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function angleAtJoint(a: Landmark3D, b: Landmark3D, c: Landmark3D): number {
  const v1x = a.x - b.x;
  const v1y = a.y - b.y;
  const v1z = a.z - b.z;
  const v2x = c.x - b.x;
  const v2y = c.y - b.y;
  const v2z = c.z - b.z;

  const mag1 = Math.hypot(v1x, v1y, v1z) || 1e-6;
  const mag2 = Math.hypot(v2x, v2y, v2z) || 1e-6;
  const dot = (v1x * v2x + v1y * v2y + v1z * v2z) / (mag1 * mag2);
  const clamped = Math.max(-1, Math.min(1, dot));
  return Math.acos(clamped) / Math.PI; // normalized [0, 1]
}

/**
 * Extracts normalized 3D coordinates, joint angles, fingertip distances,
 * palm orientation, and an 83-element feature vector matching the Python ML pipeline.
 */
export function extractHandFeatures(
  landmarks: Landmark3D[],
  handedness: 'Left' | 'Right'
): ExtractedHandFeatures {
  const wrist = landmarks[0];
  const middleMcp = landmarks[9];
  const indexMcp = landmarks[5];
  const pinkyMcp = landmarks[17];

  const palmSize = Math.max(dist3D(wrist, middleMcp), 0.04);

  const normalizedLandmarks: Landmark3D[] = landmarks.map((lm) => ({
    x: (lm.x - wrist.x) / palmSize,
    y: (lm.y - wrist.y) / palmSize,
    z: (lm.z - wrist.z) / palmSize,
  }));

  const palmCenter: Landmark3D = {
    x: (wrist.x + indexMcp.x + middleMcp.x + pinkyMcp.x) / 4,
    y: (wrist.y + indexMcp.y + middleMcp.y + pinkyMcp.y) / 4,
    z: (wrist.z + indexMcp.z + middleMcp.z + pinkyMcp.z) / 4,
  };

  // Orientation in degrees [-180, 180] from wrist to middle MCP
  const palmOrientationDeg =
    (Math.atan2(middleMcp.y - wrist.y, middleMcp.x - wrist.x) * 180) / Math.PI;

  // Normalized pinch distance between thumb tip (4) and index tip (8)
  const pinchDistance = dist3D(landmarks[4], landmarks[8]) / palmSize;

  // Finger extension via 3D-invariant MCP-PIP-TIP geometry & wrist distance comparison
  const isExtended = (mcpIdx: number, pipIdx: number, tipIdx: number): boolean => {
    const wristToTip = dist3D(wrist, landmarks[tipIdx]);
    const wristToPip = dist3D(wrist, landmarks[pipIdx]);
    const wristToMcp = dist3D(wrist, landmarks[mcpIdx]);
    const pipAngle = angleAtJoint(landmarks[mcpIdx], landmarks[pipIdx], landmarks[tipIdx]);
    const mcpAngle = angleAtJoint(wrist, landmarks[mcpIdx], landmarks[pipIdx]);
    return (
      wristToTip > wristToPip * 1.05 &&
      wristToTip > wristToMcp * 1.22 &&
      pipAngle > 0.58 &&
      mcpAngle > 0.52
    );
  };

  // Thumb extension checks 3D lateral spread from pinky/index MCP & IP straightness
  const thumbIpAngle = angleAtJoint(landmarks[2], landmarks[3], landmarks[4]);
  const thumbOutDist = dist3D(landmarks[4], pinkyMcp) / palmSize;
  const thumbToIndexMcp = dist3D(landmarks[4], indexMcp) / palmSize;
  const thumbToWrist = dist3D(landmarks[4], wrist) / palmSize;
  const thumbMcpToWrist = dist3D(landmarks[2], wrist) / palmSize;
  const thumbExtended =
    thumbIpAngle > 0.64 &&
    thumbToWrist > thumbMcpToWrist * 1.12 &&
    (thumbOutDist > 0.78 || thumbToIndexMcp > 0.42);
  void handedness;

  const fingerExtension: FingerExtensionState = {
    thumb: thumbExtended,
    index: isExtended(5, 6, 8),
    middle: isExtended(9, 10, 12),
    ring: isExtended(13, 14, 16),
    pinky: isExtended(17, 18, 20),
  };

  // 10 joint angles (2 per finger)
  const jointAngles: number[] = [
    angleAtJoint(landmarks[1], landmarks[2], landmarks[3]),
    angleAtJoint(landmarks[2], landmarks[3], landmarks[4]),
    angleAtJoint(landmarks[0], landmarks[5], landmarks[6]),
    angleAtJoint(landmarks[5], landmarks[6], landmarks[7]),
    angleAtJoint(landmarks[0], landmarks[9], landmarks[10]),
    angleAtJoint(landmarks[9], landmarks[10], landmarks[11]),
    angleAtJoint(landmarks[0], landmarks[13], landmarks[14]),
    angleAtJoint(landmarks[13], landmarks[14], landmarks[15]),
    angleAtJoint(landmarks[0], landmarks[17], landmarks[18]),
    angleAtJoint(landmarks[17], landmarks[18], landmarks[19]),
  ];

  // 5 normalized fingertip-to-wrist distances
  const tipIndices = [4, 8, 12, 16, 20];
  const tipToWristDistances = tipIndices.map(
    (idx) => dist3D(wrist, landmarks[idx]) / palmSize
  );

  // 4 adjacent fingertip distances
  const interTipDistances = [
    dist3D(landmarks[4], landmarks[8]) / palmSize,
    dist3D(landmarks[8], landmarks[12]) / palmSize,
    dist3D(landmarks[12], landmarks[16]) / palmSize,
    dist3D(landmarks[16], landmarks[20]) / palmSize,
  ];

  const featureVector: number[] = [];
  for (const lm of normalizedLandmarks) {
    featureVector.push(lm.x, lm.y, lm.z);
  }
  featureVector.push(...jointAngles);
  featureVector.push(...tipToWristDistances);
  featureVector.push(...interTipDistances);
  featureVector.push(palmOrientationDeg / 180);

  return {
    normalizedLandmarks,
    palmSize,
    palmCenter,
    palmOrientationDeg,
    pinchDistance,
    fingerExtension,
    jointAngles,
    tipToWristDistances,
    interTipDistances,
    featureVector,
  };
}
