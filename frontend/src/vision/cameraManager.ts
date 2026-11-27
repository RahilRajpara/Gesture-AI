import { CameraStatus } from '../types';

export interface VideoDeviceInfo {
  deviceId: string;
  label: string;
}

export interface CameraStartResult {
  stream: MediaStream | null;
  status: CameraStatus;
  errorMessage: string | null;
}

export async function listVideoDevices(): Promise<VideoDeviceInfo[]> {
  if (!navigator.mediaDevices?.enumerateDevices) {
    return [];
  }
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices
      .filter((d) => d.kind === 'videoinput')
      .map((d, idx) => ({
        deviceId: d.deviceId,
        label: d.label || `Camera ${idx + 1}`,
      }));
  } catch {
    return [];
  }
}

export async function startWebcamStream(
  deviceId?: string
): Promise<CameraStartResult> {
  if (!navigator.mediaDevices?.getUserMedia) {
    return {
      stream: null,
      status: 'error',
      errorMessage:
        'WebRTC getUserMedia is not supported in this browser or requires a secure (HTTPS/localhost) context.',
    };
  }

  try {
    const videoConstraints: MediaTrackConstraints = {
      width: { ideal: 1280 },
      height: { ideal: 720 },
      frameRate: { ideal: 60, min: 24 },
      ...(deviceId ? { deviceId: { exact: deviceId } } : { facingMode: 'user' }),
    };

    const stream = await navigator.mediaDevices.getUserMedia({
      video: videoConstraints,
      audio: false,
    });

    return {
      stream,
      status: 'active',
      errorMessage: null,
    };
  } catch (err) {
    const domErr = err as DOMException | Error;
    const name = domErr?.name ?? '';

    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      return {
        stream: null,
        status: 'denied',
        errorMessage:
          'Camera permission was denied. Allow webcam access in your browser address bar and click Retry.',
      };
    }

    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      return {
        stream: null,
        status: 'not-found',
        errorMessage:
          'No webcam device was detected. Connect a camera or select another input device in Settings.',
      };
    }

    if (name === 'NotReadableError' || name === 'TrackStartError') {
      return {
        stream: null,
        status: 'error',
        errorMessage:
          'Webcam is currently in use by another application. Close other video apps and retry.',
      };
    }

    return {
      stream: null,
      status: 'error',
      errorMessage: domErr?.message || 'Unable to start webcam stream.',
    };
  }
}

export function stopWebcamStream(stream: MediaStream | null): void {
  if (!stream) return;
  stream.getTracks().forEach((track) => {
    try {
      track.stop();
    } catch {
      // Ignore already stopped track
    }
  });
}
