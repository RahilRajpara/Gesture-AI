import React from 'react';
import {
  LayoutDashboard,
  Sparkles,
  Grid,
  FlaskConical,
  BarChart3,
  Settings,
  Hand,
  Menu,
  X,
} from 'lucide-react';
import { AppPage } from '../types';

interface SidebarProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  collapsed?: boolean;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

const NAV_ITEMS: Array<{ id: AppPage; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'landing', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'studio', label: 'Live Studio', icon: Sparkles },
  { id: 'library', label: 'Visual Library', icon: Grid },
  { id: 'lab', label: 'Gesture Lab', icon: FlaskConical },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  currentPage,
  onNavigate,
  mobileOpen,
  setMobileOpen,
}) => {
  const renderNavContent = (onSelectExtra?: () => void) => (
    <div className="flex h-full flex-col justify-between p-3">
      <div>
        <button
          onClick={() => {
            onNavigate('landing');
            onSelectExtra?.();
          }}
          className="mb-6 flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left hover:bg-white/5 transition cursor-pointer"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#00D9FF]/25 to-[#865BFF]/25 border border-[#00D9FF]/35">
            <Hand className="h-4 w-4 text-[#00D9FF]" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-sm font-semibold tracking-tight text-[#F5F7FF] truncate">
              GestureFlow <span className="text-[#00D9FF]">AI</span>
            </div>
            <div className="text-[10px] text-[#8996AA] truncate">Spatial Studio</div>
          </div>
        </button>

        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onNavigate(item.id);
                  onSelectExtra?.();
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium transition cursor-pointer ${
                  active
                    ? 'bg-[#168BFF]/15 text-[#00D9FF] border border-[#00D9FF]/30 shadow-[0_0_16px_-6px_rgba(0,217,255,0.45)]'
                    : 'text-[#8996AA] hover:bg-white/5 hover:text-[#F5F7FF] border border-transparent'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#070A12]/60 p-3">
        <div className="flex items-center gap-2 text-[11px] font-medium text-[#F5F7FF]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#00D9FF]" />
          Client-Side Vision
        </div>
        <p className="mt-1 text-[10px] leading-relaxed text-[#8996AA]">
          MediaPipe 21-landmark inference runs locally in WebAssembly.
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Header Trigger */}
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        aria-label="Toggle navigation"
        className="fixed top-3 left-3 z-50 flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-[#0D1320]/90 text-[#F5F7FF] backdrop-blur-md lg:hidden cursor-pointer"
      >
        {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
      </button>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-56 lg:shrink-0 lg:flex-col border-r border-white/10 bg-[#0D1320]/85 backdrop-blur-xl">
        {renderNavContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 w-64 border-r border-white/10 bg-[#0D1320] pt-12">
            {renderNavContent(() => setMobileOpen(false))}
          </aside>
        </div>
      )}
    </>
  );
};
