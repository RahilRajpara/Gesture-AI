import React from 'react';
import { Play, Sparkles } from 'lucide-react';
import { VisualModeId } from '../types';
import { VISUAL_MODES } from '../utils/visualModes';

interface VisualLibraryPageProps {
  activeMode: VisualModeId;
  onLaunchMode: (mode: VisualModeId) => void;
}

const THUMBNAIL_SVGS: Record<VisualModeId, React.ReactNode> = {
  'particle-universe': (
    <svg viewBox="0 0 240 120" className="h-full w-full">
      <defs>
        <radialGradient id="puGrad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#00D9FF" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#070A12" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="240" height="120" fill="#070A12" />
      <circle cx="120" cy="60" r="56" fill="url(#puGrad)" />
      {[
        [75, 42, 2.2, '#00D9FF'],
        [95, 72, 1.8, '#168BFF'],
        [120, 60, 3.2, '#F5F7FF'],
        [148, 45, 2.4, '#865BFF'],
        [162, 78, 2.0, '#00D9FF'],
        [62, 80, 1.6, '#865BFF'],
        [130, 28, 2.0, '#168BFF'],
        [110, 92, 1.8, '#00D9FF'],
        [178, 52, 1.6, '#168BFF'],
        [88, 30, 1.5, '#00D9FF'],
      ].map(([cx, cy, r, fill], idx) => (
        <circle key={idx} cx={cx} cy={cy} r={r} fill={String(fill)} opacity="0.9" />
      ))}
    </svg>
  ),
  'galaxy-simulation': (
    <svg viewBox="0 0 240 120" className="h-full w-full">
      <rect width="240" height="120" fill="#070A12" />
      <ellipse cx="120" cy="60" rx="78" ry="28" transform="rotate(-14 120 60)" fill="none" stroke="#865BFF" strokeOpacity="0.4" strokeWidth="1.5" strokeDasharray="3 4" />
      <ellipse cx="120" cy="60" rx="52" ry="18" transform="rotate(-14 120 60)" fill="none" stroke="#168BFF" strokeOpacity="0.6" strokeWidth="1.5" strokeDasharray="2 3" />
      <circle cx="120" cy="60" r="10" fill="#00D9FF" opacity="0.8" />
      <circle cx="120" cy="60" r="22" fill="#00D9FF" opacity="0.18" />
    </svg>
  ),
  'fluid-simulation': (
    <svg viewBox="0 0 240 120" className="h-full w-full">
      <rect width="240" height="120" fill="#070A12" />
      <path d="M 15 80 C 65 20, 110 105, 165 40 C 190 12, 215 65, 228 50" fill="none" stroke="#00D9FF" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
      <path d="M 15 55 C 75 95, 125 15, 180 80 C 200 100, 218 45, 230 65" fill="none" stroke="#865BFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.6" />
      <path d="M 30 68 C 85 45, 130 82, 200 32" fill="none" stroke="#168BFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
    </svg>
  ),
  fireworks: (
    <svg viewBox="0 0 240 120" className="h-full w-full">
      <rect width="240" height="120" fill="#070A12" />
      {Array.from({ length: 16 }).map((_, i) => {
        const a = (i / 16) * Math.PI * 2;
        return (
          <line
            key={i}
            x1="120"
            y1="56"
            x2={120 + Math.cos(a) * 40}
            y2={56 + Math.sin(a) * 40}
            stroke={i % 2 === 0 ? '#00D9FF' : '#865BFF'}
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity="0.85"
          />
        );
      })}
      <circle cx="120" cy="56" r="4" fill="#F5F7FF" />
    </svg>
  ),
  'geometric-universe': (
    <svg viewBox="0 0 240 120" className="h-full w-full">
      <rect width="240" height="120" fill="#070A12" />
      <polygon points="120,20 162,45 162,85 120,104 78,85 78,45" fill="none" stroke="#865BFF" strokeWidth="1.8" />
      <polygon points="120,32 148,60 120,88 92,60" fill="none" stroke="#00D9FF" strokeWidth="1.8" />
      <circle cx="120" cy="60" r="44" fill="none" stroke="#168BFF" strokeOpacity="0.45" strokeDasharray="4 4" />
    </svg>
  ),
  'dna-helix': (
    <svg viewBox="0 0 240 120" className="h-full w-full">
      <rect width="240" height="120" fill="#070A12" />
      <path d="M 30 35 Q 75 95 120 35 T 210 35" fill="none" stroke="#00D9FF" strokeWidth="2.5" />
      <path d="M 30 85 Q 75 25 120 85 T 210 85" fill="none" stroke="#865BFF" strokeWidth="2.5" />
      {[55, 85, 115, 145, 175].map((x, idx) => (
        <line key={idx} x1={x} y1="42" x2={x} y2="78" stroke="#168BFF" strokeWidth="1.5" strokeOpacity="0.65" />
      ))}
    </svg>
  ),
  'energy-waves': (
    <svg viewBox="0 0 240 120" className="h-full w-full">
      <rect width="240" height="120" fill="#070A12" />
      {[18, 32, 46, 60].map((r, idx) => (
        <ellipse
          key={idx}
          cx="120"
          cy="60"
          rx={r * 1.45}
          ry={r * 0.68}
          fill="none"
          stroke={idx % 2 === 0 ? '#00D9FF' : '#168BFF'}
          strokeOpacity={0.85 - idx * 0.16}
          strokeWidth="1.5"
        />
      ))}
    </svg>
  ),
  'drawing-studio': (
    <svg viewBox="0 0 240 120" className="h-full w-full">
      <rect width="240" height="120" fill="#070A12" />
      <path
        d="M 45 85 C 65 25, 105 25, 120 60 C 135 95, 175 95, 195 35"
        fill="none"
        stroke="#00D9FF"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="195" cy="35" r="5" fill="#F5F7FF" />
    </svg>
  ),
};

export const VisualLibraryPage: React.FC<VisualLibraryPageProps> = ({
  activeMode,
  onLaunchMode,
}) => {
  return (
    <div className="h-full w-full overflow-y-auto bg-[#070A12] p-6 lg:p-10">
      <div className="mx-auto max-w-7xl space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#00D9FF]">
              <Sparkles className="h-3.5 w-3.5" />
              Visual Library
            </div>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#F5F7FF]">
              Interactive Visual Worlds
            </h1>
            <p className="mt-1.5 text-sm text-[#8996AA]">
              Every experience below runs live in WebGL / Canvas and responds to your real-time
              hand gestures.
            </p>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {VISUAL_MODES.map((mode) => {
            const isCurrent = mode.id === activeMode;
            return (
              <div
                key={mode.id}
                className={`glass-card flex flex-col justify-between overflow-hidden rounded-2xl transition hover:-translate-y-0.5 hover:border-[#00D9FF]/45 ${
                  isCurrent ? 'ring-1 ring-[#00D9FF]/50' : ''
                }`}
              >
                <div>
                  {/* Preview Thumbnail */}
                  <div className="relative h-32 w-full border-b border-white/10 overflow-hidden">
                    {THUMBNAIL_SVGS[mode.id]}
                    <span className="absolute top-2.5 left-2.5 rounded-full border border-white/15 bg-[#070A12]/80 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#8996AA] backdrop-blur-md">
                      {mode.category}
                    </span>
                    {isCurrent && (
                      <span className="absolute top-2.5 right-2.5 rounded-full bg-[#00D9FF]/20 border border-[#00D9FF]/40 px-2 py-0.5 text-[10px] font-semibold text-[#00D9FF]">
                        Active
                      </span>
                    )}
                  </div>

                  <div className="p-4 space-y-2.5">
                    <h2 className="font-display text-base font-semibold text-[#F5F7FF]">
                      {mode.name}
                    </h2>
                    <p className="text-xs leading-relaxed text-[#8996AA]">
                      {mode.shortDesc}
                    </p>

                    <div className="pt-1">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#8996AA] mb-1.5">
                        Supported Gestures
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {mode.supportedGestures.map((g) => (
                          <span
                            key={g}
                            className="rounded-md border border-white/10 bg-[#070A12]/70 px-2 py-0.5 font-mono text-[10px] text-[#8996AA]"
                          >
                            {g}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-4 pt-0">
                  <button
                    onClick={() => onLaunchMode(mode.id)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#168BFF] py-2.5 text-xs font-semibold text-white transition hover:bg-[#00D9FF] hover:text-[#070A12] cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Launch {mode.name}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
