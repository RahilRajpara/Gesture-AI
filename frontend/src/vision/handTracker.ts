import {
  FilesetResolver,
  HandLandmarker,
  HandLandmarkerResult,
} from '@mediapipe/tasks-vision';

const LOCAL_WASM_PATH = '/mediapipe/wasm';
const CDN_WASM_PATH =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.20/wasm';

const LOCAL_MODEL_PATH = '/mediapipe/hand_landmarker.task';
const CDN_MODEL_PATH =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

async function resolveModelAssetPath(): Promise<string> {
  try {
    const res = await fetch(LOCAL_MODEL_PATH, { method: 'HEAD' });
    if (res.ok && res.headers.get('content-type') !== 'text/html') {
      return LOCAL_MODEL_PATH;
    }
  } catch {
    // Fall back to official MediaPipe CDN model
  }
  return CDN_MODEL_PATH;
}

export class HandTrackerEngine {
  private landmarker: HandLandmarker | null = null;
  private initPromise: Promise<HandLandmarker> | null = null;
  private lastVideoTime = -1;

  async initialize(): Promise<HandLandmarker> {
    if (this.landmarker) return this.landmarker;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      let vision;
      try {
        vision = await FilesetResolver.forVisionTasks(LOCAL_WASM_PATH);
      } catch {
        vision = await FilesetResolver.forVisionTasks(CDN_WASM_PATH);
      }

      const modelAssetPath = await resolveModelAssetPath();

      try {
        this.landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath,
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: 0.5,
          minHandPresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
      } catch {
        // Fallback to CPU delegate if WebGL delegate fails on device
        this.landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath,
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: 0.5,
          minHandPresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
      }

      return this.landmarker;
    })();

    try {
      return await this.initPromise;
    } catch (err) {
      this.initPromise = null;
      throw err;
    }
  }

  detectFrame(
    video: HTMLVideoElement,
    timestampMs: number
  ): HandLandmarkerResult | null {
    if (!this.landmarker) return null;
    if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
      return null;
    }

    if (video.currentTime === this.lastVideoTime) {
      return null;
    }
    this.lastVideoTime = video.currentTime;

    return this.landmarker.detectForVideo(video, timestampMs);
  }

  dispose(): void {
    if (this.landmarker) {
      try {
        this.landmarker.close();
      } catch {
        // Ignore close error
      }
      this.landmarker = null;
    }
    this.initPromise = null;
    this.lastVideoTime = -1;
  }
}
