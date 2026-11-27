import React, { useState } from 'react';
import {
  Camera,
  CameraOff,
  Maximize2,
  Minimize2,
  RefreshCw,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { TrackingHudState } from '../hooks/useHandTracking';

interface CameraPreviewCardProps {
  bindVideoElement: (el: HTMLVideoElement | null) => void;
  overlayCanvasRef: React.MutableRefObject<HTMLCanvasElement | null>;
  hud: TrackingHudState;
  onStartCamera: () => void;
  onStopCamera: () => void;
  visible: boolean;
}

export const CameraPreviewCard: React.FC<CameraPreviewCardProps> = ({
  bindVideoElement,
  overlayCanvasRef,
  hud,
  onStartCamera,
  onStopCamera,
  visible,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [minimized, setMinimized] = useState(false);

  if (!visible) return null;

  if (minimized) {
    return (
      <div className="glass-panel flex items-center gap-3 rounded-2xl px-3.5 py-2 shadow-2xl">
        <span
          className={`h-2 w-2 rounded-full ${
            hud.cameraStatus === 'active'
              ? 'bg-[#00D9FF] animate-pulse'
              : 'bg-[#8996AA]'
          }`}
        />
        <span className="text-xs font-medium text-[#F5F7FF]">
          Camera {hud.cameraStatus === 'active' ? 'Live' : 'Off'}
        </span>
        <button
          onClick={() => setMinimized(false)}
          className="rounded-lg p-1 text-[#8996AA] hover:bg-white/10 hover:text-[#F5F7FF] cursor-pointer"
          title="Show camera preview"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div
      className={`glass-panel overflow-hidden rounded-2xl transition-all duration-300 ${
        expanded ? 'w-[380px] sm:w-[440px]' : 'w-[250px] sm:w-[280px]'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
        <div className="flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${
              hud.cameraStatus === 'active'
                ? 'bg-[#00D9FF] shadow-[0_0_8px_#00D9FF]'
                : hud.cameraStatus === 'denied' || hud.cameraStatus === 'error'
                ? 'bg-rose-500'
                : 'bg-[#8996AA]'
            }`}
          />
          <span className="text-[11px] font-medium text-[#F5F7FF]">
            Vision Feed
          </span>
          {hud.detectedHandsCount > 0 && (
            <span className="rounded bg-[#00D9FF]/15 px-1.5 py-0.5 font-mono text-[10px] text-[#00D9FF]">
              {hud.detectedHandsCount}H
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          {hud.cameraStatus === 'active' ? (
            <button
              onClick={onStopCamera}
              title="Stop camera"
              className="rounded-lg p-1 text-[#8996AA] hover:bg-rose-500/20 hover:text-rose-300 cursor-pointer"
            >
              <CameraOff className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              onClick={onStartCamera}
              title="Start camera"
              className="rounded-lg p-1 text-[#00D9FF] hover:bg-[#00D9FF]/15 cursor-pointer"
            >
              <Camera className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            onClick={() => setExpanded((e) => !e)}
            title={expanded ? 'Compact preview' : 'Expand preview'}
            className="rounded-lg p-1 text-[#8996AA] hover:bg-white/10 hover:text-[#F5F7FF] cursor-pointer"
          >
            {expanded ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            onClick={() => setMinimized(true)}
            title="Minimize preview"
            className="rounded-lg px-1.5 py-0.5 text-[10px] text-[#8996AA] hover:bg-white/10 hover:text-[#F5F7FF] cursor-pointer"
          >
            —
          </button>
        </div>
      </div>

      {/* Video + Skeleton Canvas */}
      <div className="relative aspect-video w-full bg-[#070A12]">
        <video
          ref={bindVideoElement}
          playsInline
          muted
          className={`h-full w-full object-cover -scale-x-100 ${
            hud.cameraStatus === 'active' ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <canvas
          ref={overlayCanvasRef}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        />

        {hud.cameraStatus === 'idle' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 p-4 text-center">
            <Camera className="h-6 w-6 text-[#00D9FF]" />
            <p className="text-[11px] text-[#8996AA]">
              Enable webcam to activate 21-point hand tracking
            </p>
            <button
              onClick={onStartCamera}
              className="rounded-full bg-[#168BFF] px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#00D9FF] hover:text-[#070A12] transition cursor-pointer"
            >
              Enable Webcam
            </button>
          </div>
        )}

        {(hud.cameraStatus === 'requesting' || hud.modelLoading) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#070A12]/80 p-4 text-center">
            <Loader2 className="h-5 w-5 animate-spin text-[#00D9FF]" />
            <p className="text-[11px] text-[#8996AA]">
              {hud.modelLoading
                ? 'Loading MediaPipe Hand Landmarker...'
                : 'Requesting camera permission...'}
            </p>
          </div>
        )}

        {(hud.cameraStatus === 'denied' ||
          hud.cameraStatus === 'not-found' ||
          hud.cameraStatus === 'error' ||
          hud.modelError) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#070A12]/90 p-3 text-center">
            <AlertCircle className="h-5 w-5 text-rose-400" />
            <p className="text-[11px] leading-snug text-rose-200 line-clamp-3">
              {hud.cameraError || hud.modelError}
            </p>
            <button
              onClick={onStartCamera}
              className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] text-[#F5F7FF] hover:bg-white/10 cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" /> Retry
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
