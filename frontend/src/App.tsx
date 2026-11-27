import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AppPage, UserSettings, VisualModeId } from './types';
import { loadSettings, saveSettings, resetSettings } from './services/preferencesService';
import { LandingPage } from './pages/LandingPage';
import { Sidebar } from './components/Sidebar';
import { StudioPage } from './pages/StudioPage';
import { VisualLibraryPage } from './pages/VisualLibraryPage';
import { GestureLabPage } from './pages/GestureLabPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { SettingsPage } from './pages/SettingsPage';
import { useHandTracking } from './hooks/useHandTracking';
import { useAnalyticsSession } from './hooks/useAnalyticsSession';

export function App() {
  const [currentPage, setCurrentPage] = useState<AppPage>('landing');
  const [activeMode, setActiveMode] = useState<VisualModeId>('particle-universe');
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const {
    analytics,
    recordTelemetrySample,
    recordGestureEvent,
    resetAnalytics,
  } = useAnalyticsSession();

  const {
    bindVideoElement,
    overlayCanvasRef,
    trackingRef,
    actionStateRef,
    hud,
    devices,
    startCamera,
    stopCamera,
  } = useHandTracking({
    settings,
    activeMode,
    onModeChange: setActiveMode,
    onTelemetrySample: recordTelemetrySample,
    onGestureEvent: recordGestureEvent,
  });

  const handleUpdateSettings = (patch: Partial<UserSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  };

  const handleResetSettings = () => {
    setSettings(resetSettings());
  };

  const handleLaunchStudio = (mode?: VisualModeId) => {
    if (mode) setActiveMode(mode);
    setCurrentPage('studio');
  };

  if (currentPage === 'landing') {
    return (
      <LandingPage
        onLaunchStudio={handleLaunchStudio}
        onNavigate={setCurrentPage}
      />
    );
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#070A12] text-[#F5F7FF]">
      <Sidebar
        currentPage={currentPage}
        onNavigate={setCurrentPage}
        mobileOpen={mobileMenuOpen}
        setMobileOpen={setMobileMenuOpen}
      />

      <main className="relative flex-1 overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPage}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="h-full w-full"
          >
            {currentPage === 'studio' && (
              <StudioPage
                activeMode={activeMode}
                onModeChange={setActiveMode}
                settings={settings}
                onUpdateSettings={handleUpdateSettings}
                trackingRef={trackingRef}
                actionStateRef={actionStateRef}
                bindVideoElement={bindVideoElement}
                overlayCanvasRef={overlayCanvasRef}
                hud={hud}
                onStartCamera={() => startCamera()}
                onStopCamera={stopCamera}
              />
            )}

            {currentPage === 'library' && (
              <VisualLibraryPage
                activeMode={activeMode}
                onLaunchMode={(mode) => handleLaunchStudio(mode)}
              />
            )}

            {currentPage === 'lab' && (
              <GestureLabPage
                trackingRef={trackingRef}
                bindVideoElement={bindVideoElement}
                overlayCanvasRef={overlayCanvasRef}
                hud={hud}
                onStartCamera={() => startCamera()}
                onStopCamera={stopCamera}
              />
            )}

            {currentPage === 'analytics' && (
              <AnalyticsPage
                analytics={analytics}
                onResetSession={resetAnalytics}
              />
            )}

            {currentPage === 'settings' && (
              <SettingsPage
                settings={settings}
                devices={devices}
                onUpdateSettings={handleUpdateSettings}
                onResetSettings={handleResetSettings}
                onSwitchCamera={(devId) => {
                  if (hud.cameraStatus === 'active') {
                    startCamera(devId);
                  }
                }}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

export default App;
