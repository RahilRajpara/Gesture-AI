import React, { useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Maximize,
  Minimize,
  SlidersHorizontal,
  Sparkles,
  Hand,
  Activity,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import {
  TrackingSnapshot,
  UserSettings,
  VisualActionState,
  VisualModeId,
} from '../types';
import { TrackingHudState } from '../hooks/useHandTracking';
import { VISUAL_MODES } from '../utils/visualModes';
import { VisualCanvasHost } from '../effects/VisualCanvasHost';
import { CameraPreviewCard } from '../components/CameraPreviewCard';

interface StudioPageProps {
  activeMode: VisualModeId;
  onModeChange: (mode: VisualModeId) => void;
  settings: UserSettings;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  trackingRef: React.MutableRefObject<TrackingSnapshot>;
  actionStateRef: React.MutableRefObject<VisualActionState>;
  bindVideoElement: (el: HTMLVideoElement | null) => void;
  overlayCanvasRef: React.MutableRefObject<HTMLCanvasElement | null>;
  hud: TrackingHudState;
  onStartCamera: () => void;
  onStopCamera: () => void;
}

export const StudioPage: React.FC<StudioPageProps> = ({
  activeMode,
  onModeChange,
  settings,
  onUpdateSettings,
  trackingRef,
  actionStateRef,
  bindVideoElement,
  overlayCanvasRef,
  hud,
  onStartCamera,
  onStopCamera,
}) => {
  const studioContainerRef = useRef<HTMLDivElement | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [panelCollapsed, setPanelCollapsed] = useState(false);

  const currentModeMeta =
    VISUAL_MODES.find((m) => m.id === activeMode) ?? VISUAL_MODES[0];

  const toggleFullscreen = async () => {
    if (!studioContainerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await studioContainerRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Fullscreen rejected by browser policy
    }
  };

  return (
    <div
      ref={studioContainerRef}
      className="relative flex h-full w-full flex-col overflow-hidden bg-[#070A12]"
    >
      {/* Top Floating Bar inside Canvas Area */}
      <div className="flex flex-1 min-h-0 relative overflow-hidden">
        {/* MAIN 3D VISUAL CANVAS */}
        <div className="relative flex-1 min-w-0 h-full">
          <VisualCanvasHost
            mode={activeMode}
            trackingRef={trackingRef}
            actionStateRef={actionStateRef}
            settings={settings}
          />

          {/* Top-left Mode Selector Bar */}
          <div className="pointer-events-none absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 z-20">
            <div className="pointer-events-auto glass-panel flex items-center gap-2 rounded-2xl px-3 py-1.5 max-w-full overflow-x-auto">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#00D9FF]" />
              <div className="flex items-center gap-1">
                {VISUAL_MODES.map((m) => {
                  const selected = m.id === activeMode;
                  return (
                    <button
                      key={m.id}
                      onClick={() => onModeChange(m.id)}
                      className={`whitespace-nowrap rounded-xl px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                        selected
                          ? 'bg-[#168BFF] text-white shadow-sm shadow-[#168BFF]/40'
                          : 'text-[#8996AA] hover:bg-white/5 hover:text-[#F5F7FF]'
                      }`}
                    >
                      {m.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              <button
                onClick={toggleFullscreen}
                title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
                className="glass-panel flex h-8 w-8 items-center justify-center rounded-xl text-[#F5F7FF] hover:border-[#00D9FF]/40 cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize className="h-3.5 w-3.5" />
                ) : (
                  <Maximize className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                onClick={() => setPanelCollapsed((p) => !p)}
                title={panelCollapsed ? 'Show Controls' : 'Hide Controls'}
                className="glass-panel flex h-8 items-center gap-1 rounded-xl px-2.5 text-[11px] text-[#F5F7FF] hover:border-[#00D9FF]/40 cursor-pointer"
              >
                {panelCollapsed ? (
                  <ChevronLeft className="h-3.5 w-3.5" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" />
                )}
                <span className="hidden sm:inline">Controls</span>
              </button>
            </div>
          </div>

          {/* Floating Camera Preview (Bottom-Right of Canvas, unobtrusive) */}
          <div className="absolute bottom-4 right-4 z-20">
            <CameraPreviewCard
              bindVideoElement={bindVideoElement}
              overlayCanvasRef={overlayCanvasRef}
              hud={hud}
              onStartCamera={onStartCamera}
              onStopCamera={onStopCamera}
              visible={settings.showCameraPreview}
            />
          </div>

          {/* Subtle Gesture Hint Pill (Bottom-Left of Canvas) */}
          {activeMode !== 'drawing-studio' && (
            <div className="pointer-events-none hidden md:flex items-center gap-2 absolute bottom-4 left-4 z-10 rounded-xl border border-white/10 bg-[#070A12]/70 px-3 py-1.5 text-[11px] text-[#8996AA] backdrop-blur-md max-w-md">
              <Hand className="h-3.5 w-3.5 shrink-0 text-[#00D9FF]" />
              <span className="truncate">{currentModeMeta.controlsHint}</span>
            </div>
          )}
        </div>

        {/* RIGHT CONTROL PANEL */}
        {!panelCollapsed && (
          <aside className="w-72 shrink-0 border-l border-white/10 bg-[#0D1320]/90 backdrop-blur-xl p-4 overflow-y-auto flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-[#00D9FF]" />
                <h2 className="font-display text-sm font-semibold text-[#F5F7FF]">
                  Studio Controls
                </h2>
              </div>
              {hud.cameraStatus === 'active' ? (
                <button
                  onClick={onStopCamera}
                  className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[10px] font-medium text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                >
                  <CameraOff className="h-3 w-3" />
                  Stop
                </button>
              ) : (
                <button
                  onClick={onStartCamera}
                  className="inline-flex items-center gap-1 rounded-full bg-[#168BFF] px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-[#00D9FF] hover:text-[#070A12] transition cursor-pointer"
                >
                  <Camera className="h-3 w-3" />
                  Enable Cam
                </button>
              )}
            </div>

            {/* Recognition Readout Card */}
            <div className="glass-card rounded-2xl p-3.5 space-y-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#8996AA]">Camera Status</span>
                <span
                  className={`font-medium capitalize ${
                    hud.cameraStatus === 'active'
                      ? 'text-[#00D9FF]'
                      : hud.cameraStatus === 'denied' || hud.cameraStatus === 'error'
                      ? 'text-rose-400'
                      : 'text-[#8996AA]'
                  }`}
                >
                  {hud.cameraStatus}
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#8996AA]">Hand Detection</span>
                <span className="font-mono text-[#F5F7FF]">
                  {hud.detectedHandsCount > 0
                    ? `${hud.detectedHandsCount} Hand${hud.detectedHandsCount > 1 ? 's' : ''}`
                    : 'No Hand'}
                </span>
              </div>

              <div className="pt-1 border-t border-white/10">
                <div className="text-[10px] uppercase tracking-wider text-[#8996AA]">
                  Active Gesture
                </div>
                <div className="mt-1 flex items-center justify-between">
                  <span className="font-mono text-sm font-semibold text-[#00D9FF]">
                    {hud.activeStaticGesture}
                  </span>
                  <span className="font-mono text-xs text-[#F5F7FF]">
                    {Math.round(hud.confidence * 100)}%
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#168BFF] to-[#00D9FF] transition-all duration-100"
                    style={{ width: `${Math.round(hud.confidence * 100)}%` }}
                  />
                </div>
                {hud.activeDynamicGesture !== 'NONE' && (
                  <div className="mt-2 inline-flex items-center gap-1 rounded-md bg-[#865BFF]/20 border border-[#865BFF]/40 px-2 py-0.5 font-mono text-[10px] text-[#c4b5fd]">
                    <Activity className="h-3 w-3" />
                    {hud.activeDynamicGesture}
                  </div>
                )}
              </div>
            </div>

            {/* Selected Effect Card */}
            <div className="glass-card rounded-2xl p-3.5 space-y-2">
              <div className="text-[10px] uppercase tracking-wider text-[#8996AA]">
                Selected Visual Effect
              </div>
              <div className="font-display text-sm font-semibold text-[#F5F7FF]">
                {currentModeMeta.name}
              </div>
              <p className="text-[11px] leading-relaxed text-[#8996AA]">
                {currentModeMeta.shortDesc}
              </p>
            </div>

            {/* Sliders */}
            <div className="glass-card rounded-2xl p-3.5 space-y-4">
              <div>
                <div className="flex justify-between text-[11px] mb-1.5">
                  <span className="text-[#8996AA]">Tracking Sensitivity</span>
                  <span className="font-mono text-[#00D9FF]">
                    {Math.round(settings.trackingSensitivity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={1.0}
                  step={0.05}
                  value={settings.trackingSensitivity}
                  onChange={(e) =>
                    onUpdateSettings({ trackingSensitivity: Number(e.target.value) })
                  }
                  className="gf-slider w-full"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-1.5">
                  <span className="text-[#8996AA]">Particle Density</span>
                  <span className="font-mono text-[#00D9FF]">
                    {settings.particleDensity.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.25}
                  max={1.5}
                  step={0.05}
                  value={settings.particleDensity}
                  onChange={(e) =>
                    onUpdateSettings({ particleDensity: Number(e.target.value) })
                  }
                  className="gf-slider w-full"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-1.5">
                  <span className="text-[#8996AA]">Animation Speed</span>
                  <span className="font-mono text-[#00D9FF]">
                    {settings.animationSpeed.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.25}
                  max={2.0}
                  step={0.05}
                  value={settings.animationSpeed}
                  onChange={(e) =>
                    onUpdateSettings({ animationSpeed: Number(e.target.value) })
                  }
                  className="gf-slider w-full"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-1.5">
                  <span className="text-[#8996AA]">Visual Intensity</span>
                  <span className="font-mono text-[#00D9FF]">
                    {settings.visualIntensity.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.3}
                  max={1.8}
                  step={0.05}
                  value={settings.visualIntensity}
                  onChange={(e) =>
                    onUpdateSettings({ visualIntensity: Number(e.target.value) })
                  }
                  className="gf-slider w-full"
                />
              </div>
            </div>

            {/* Supported Gestures Quick Reference */}
            <div className="glass-card rounded-2xl p-3.5 space-y-2">
              <div className="text-[10px] uppercase tracking-wider text-[#8996AA]">
                Mode Gestures
              </div>
              <ul className="space-y-1.5">
                {currentModeMeta.supportedGestures.map((g) => (
                  <li
                    key={g}
                    className="flex items-center gap-2 text-[11px] text-[#F5F7FF]"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-[#00D9FF]" />
                    <span>{g}</span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        )}
      </div>

      {/* BOTTOM STATUS BAR */}
      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 bg-[#0D1320]/95 px-4 py-2 text-[11px] text-[#8996AA]">
        <div className="flex flex-wrap items-center gap-5">
          <div className="flex items-center gap-1.5">
            <span className="text-[#8996AA]">FPS:</span>
            <span className="font-mono text-[#00D9FF]">{hud.fps}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[#8996AA]">Camera:</span>
            <span className="font-mono text-[#F5F7FF] uppercase">
              {hud.cameraStatus}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[#8996AA]">Hands:</span>
            <span className="font-mono text-[#F5F7FF]">{hud.detectedHandsCount}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[#8996AA]">Tracking:</span>
            <span className="font-mono text-[#F5F7FF]">
              {hud.detectedHandsCount > 0
                ? `LOCKED (${Math.round(hud.trackingStability * 100)}%)`
                : hud.cameraStatus === 'active'
                ? 'SEARCHING'
                : 'STANDBY'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span>Classifier:</span>
            <span className="font-mono text-[#865BFF] uppercase">
              {hud.inferenceSource}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span>Latency:</span>
            <span className="font-mono text-[#00D9FF]">
              {hud.inferenceLatencyMs.toFixed(1)} ms
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};
