import React from 'react';
import { RotateCcw, Settings as SettingsIcon } from 'lucide-react';
import {
  BackgroundPreset,
  GraphicsQuality,
  UserSettings,
} from '../types';
import { VideoDeviceInfo } from '../vision/cameraManager';

interface SettingsPageProps {
  settings: UserSettings;
  devices: VideoDeviceInfo[];
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onResetSettings: () => void;
  onSwitchCamera: (deviceId: string) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  devices,
  onUpdateSettings,
  onResetSettings,
  onSwitchCamera,
}) => {
  return (
    <div className="h-full w-full overflow-y-auto bg-[#070A12] p-6 lg:p-10">
      <div className="mx-auto max-w-4xl space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#00D9FF]">
              <SettingsIcon className="h-3.5 w-3.5" />
              Configuration
            </div>
            <h1 className="mt-1 font-display text-3xl font-bold text-[#F5F7FF]">
              Studio Settings
            </h1>
            <p className="mt-1 text-sm text-[#8996AA]">
              Preferences are stored locally in your browser via localStorage.
            </p>
          </div>

          <button
            onClick={onResetSettings}
            className="inline-flex items-center gap-2 rounded-full border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Settings
          </button>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Camera & Tracking */}
          <div className="glass-card rounded-2xl p-6 space-y-5">
            <h2 className="font-display text-base font-semibold text-[#F5F7FF]">
              Camera & Tracking
            </h2>

            <div className="space-y-1.5">
              <label className="text-xs text-[#8996AA]">Camera Selection</label>
              <select
                value={settings.selectedDeviceId}
                onChange={(e) => {
                  const devId = e.target.value;
                  onUpdateSettings({ selectedDeviceId: devId });
                  onSwitchCamera(devId);
                }}
                className="w-full rounded-xl border border-white/15 bg-[#070A12] px-3 py-2 text-xs text-[#F5F7FF] outline-none"
              >
                <option value="">Default System Camera</option>
                {devices.map((d) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-[#8996AA]">Hand Preference</label>
              <div className="grid grid-cols-3 gap-2">
                {(['both', 'Left', 'Right'] as const).map((pref) => (
                  <button
                    key={pref}
                    onClick={() => onUpdateSettings({ preferredHand: pref })}
                    className={`rounded-xl py-2 text-xs font-medium capitalize transition cursor-pointer ${
                      settings.preferredHand === pref
                        ? 'bg-[#168BFF] text-white'
                        : 'border border-white/10 bg-[#070A12]/70 text-[#8996AA] hover:text-[#F5F7FF]'
                    }`}
                  >
                    {pref}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-[#8996AA]">Hand Tracking Sensitivity</span>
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
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-[#8996AA]">Gesture Confidence Threshold</span>
                <span className="font-mono text-[#00D9FF]">
                  {Math.round(settings.confidenceThreshold * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.45}
                max={0.95}
                step={0.05}
                value={settings.confidenceThreshold}
                onChange={(e) =>
                  onUpdateSettings({ confidenceThreshold: Number(e.target.value) })
                }
                className="gf-slider w-full"
              />
            </div>

            <label className="flex items-center justify-between pt-2 border-t border-white/10 cursor-pointer">
              <span className="text-xs text-[#F5F7FF]">Show Camera Preview in Studio</span>
              <input
                type="checkbox"
                checked={settings.showCameraPreview}
                onChange={(e) =>
                  onUpdateSettings({ showCameraPreview: e.target.checked })
                }
                className="h-4 w-4 accent-[#00D9FF]"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-xs text-[#F5F7FF]">
                Enable Custom PyTorch MLP Inference
              </span>
              <input
                type="checkbox"
                checked={settings.useCustomMlModel}
                onChange={(e) =>
                  onUpdateSettings({ useCustomMlModel: e.target.checked })
                }
                className="h-4 w-4 accent-[#00D9FF]"
              />
            </label>
          </div>

          {/* Rendering & Environment */}
          <div className="glass-card rounded-2xl p-6 space-y-5">
            <h2 className="font-display text-base font-semibold text-[#F5F7FF]">
              Graphics & Environment
            </h2>

            <div className="space-y-1.5">
              <label className="text-xs text-[#8996AA]">Particle Quality</label>
              <div className="grid grid-cols-3 gap-2">
                {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                  <button
                    key={q}
                    onClick={() => onUpdateSettings({ particleQuality: q })}
                    className={`rounded-xl py-2 text-xs font-medium capitalize transition cursor-pointer ${
                      settings.particleQuality === q
                        ? 'bg-[#168BFF] text-white'
                        : 'border border-white/10 bg-[#070A12]/70 text-[#8996AA] hover:text-[#F5F7FF]'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-[#8996AA]">Graphics Quality (DPR / AA)</label>
              <div className="grid grid-cols-3 gap-2">
                {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                  <button
                    key={q}
                    onClick={() => onUpdateSettings({ graphicsQuality: q })}
                    className={`rounded-xl py-2 text-xs font-medium capitalize transition cursor-pointer ${
                      settings.graphicsQuality === q
                        ? 'bg-[#865BFF] text-white'
                        : 'border border-white/10 bg-[#070A12]/70 text-[#8996AA] hover:text-[#F5F7FF]'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-[#8996AA]">Background Settings</label>
              <div className="grid grid-cols-1 gap-2">
                {(
                  [
                    ['void-obsidian', 'Void Obsidian (#070A12)'],
                    ['deep-nebula', 'Deep Nebula + Starfield'],
                    ['grid-horizon', 'Holographic Spatial Grid'],
                  ] as Array<[BackgroundPreset, string]>
                ).map(([id, label]) => (
                  <button
                    key={id}
                    onClick={() => onUpdateSettings({ backgroundPreset: id })}
                    className={`rounded-xl px-3.5 py-2.5 text-left text-xs font-medium transition cursor-pointer ${
                      settings.backgroundPreset === id
                        ? 'border border-[#00D9FF]/45 bg-[#00D9FF]/15 text-[#00D9FF]'
                        : 'border border-white/10 bg-[#070A12]/70 text-[#8996AA] hover:text-[#F5F7FF]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
