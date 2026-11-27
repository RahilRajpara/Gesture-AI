import { HandFrameData } from '../types';

export const HAND_CONNECTIONS: Array<[number, number]> = [
  // Thumb
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  // Index
  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  // Middle
  [0, 9],
  [9, 10],
  [10, 11],
  [11, 12],
  // Ring
  [0, 13],
  [13, 14],
  [14, 15],
  [15, 16],
  // Pinky
  [0, 17],
  [17, 18],
  [18, 19],
  [19, 20],
  // Palm bridge
  [5, 9],
  [9, 13],
  [13, 17],
];

const FINGERTIP_INDICES = new Set([4, 8, 12, 16, 20]);

export function drawHandSkeletonOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  hands: HandFrameData[],
  mirrored = true
): void {
  ctx.clearRect(0, 0, width, height);
  if (hands.length === 0) return;

  for (const hand of hands) {
    const primary = hand.handedness === 'Right' ? '#00D9FF' : '#865BFF';
    const glow = hand.handedness === 'Right' ? 'rgba(0, 217, 255, 0.55)' : 'rgba(134, 91, 255, 0.55)';

    const toPx = (x: number, y: number) => ({
      px: (mirrored ? 1 - x : x) * width,
      py: y * height,
    });

    // Connections
    ctx.save();
    ctx.strokeStyle = primary;
    ctx.lineWidth = 2;
    ctx.shadowColor = glow;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    for (const [aIdx, bIdx] of HAND_CONNECTIONS) {
      const a = hand.landmarks[aIdx];
      const b = hand.landmarks[bIdx];
      if (!a || !b) continue;
      const pa = toPx(a.x, a.y);
      const pb = toPx(b.x, b.y);
      ctx.moveTo(pa.px, pa.py);
      ctx.lineTo(pb.px, pb.py);
    }
    ctx.stroke();
    ctx.restore();

    // Landmarks
    for (let i = 0; i < hand.landmarks.length; i++) {
      const lm = hand.landmarks[i];
      const { px, py } = toPx(lm.x, lm.y);
      const isTip = FINGERTIP_INDICES.has(i);

      ctx.beginPath();
      ctx.arc(px, py, isTip ? 4.5 : 2.8, 0, Math.PI * 2);
      ctx.fillStyle = isTip ? '#F5F7FF' : primary;
      ctx.fill();

      if (isTip) {
        ctx.beginPath();
        ctx.arc(px, py, 7.5, 0, Math.PI * 2);
        ctx.strokeStyle = primary;
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }
    }

    // Hand label near wrist
    const wrist = hand.landmarks[0];
    if (wrist) {
      const wp = toPx(wrist.x, wrist.y);
      const label = `${hand.handedness} • ${hand.staticGesture} (${Math.round(
        hand.staticConfidence * 100
      )}%)`;
      ctx.font = '500 11px "JetBrains Mono", monospace';
      const tw = ctx.measureText(label).width;
      const bx = Math.min(Math.max(8, wp.px - tw / 2), width - tw - 16);
      const by = Math.min(height - 10, wp.py + 22);

      ctx.fillStyle = 'rgba(7, 10, 18, 0.78)';
      ctx.fillRect(bx - 6, by - 12, tw + 12, 17);
      ctx.fillStyle = primary;
      ctx.fillText(label, bx, by);
    }
  }
}
