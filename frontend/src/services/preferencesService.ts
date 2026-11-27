import { UserSettings } from '../types';

const STORAGE_KEY = 'gestureflow_ai_settings_v2';

export const DEFAULT_SETTINGS: UserSettings = {
  selectedDeviceId: '',
  preferredHand: 'both',
  trackingSensitivity: 0.7,
  confidenceThreshold: 0.6,
  particleDensity: 1.0,
  animationSpeed: 1.0,
  visualIntensity: 1.0,
  particleQuality: 'high',
  graphicsQuality: 'high',
  showCameraPreview: true,
  backgroundPreset: 'void-obsidian',
  useCustomMlModel: false,
};

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function resetSettings(): UserSettings {
  const defaults = { ...DEFAULT_SETTINGS };
  saveSettings(defaults);
  return defaults;
}
