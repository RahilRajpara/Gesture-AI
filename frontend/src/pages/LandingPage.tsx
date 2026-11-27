import React from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Camera,
  Cpu,
  Hand,
  Layers,
  Sparkles,
  Activity,
  Code2,
  Play,
  ChevronRight,
} from 'lucide-react';
import { AppPage, VisualModeId } from '../types';
import { VISUAL_MODES } from '../utils/visualModes';
import { HeroParticleSphere } from '../components/HeroParticleSphere';

interface LandingPageProps {
  onLaunchStudio: (mode?: VisualModeId) => void;
  onNavigate: (page: AppPage) => void;
}

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Browser Webcam Capture',
    desc: 'Zero-latency WebRTC video stream processed locally in your browser—no frames ever leave your device.',
    icon: Camera,
    accent: '#00D9FF',
  },
  {
    step: '02',
    title: '21-Point Hand Landmarker',
    desc: 'MediaPipe extracts 3D skeletal landmarks, handedness, finger angles, and fingertip trajectories in real time.',
    icon: Hand,
    accent: '#168BFF',
  },
  {
    step: '03',
    title: 'Hybrid AI Recognition',
    desc: 'Geometric kinematics paired with custom PyTorch MLP & LSTM models classify 8 static and 6 dynamic gestures.',
    icon: Cpu,
    accent: '#865BFF',
  },
  {
    step: '04',
    title: 'GPU Holographic Rendering',
    desc: 'Debounced gesture actions drive Three.js particle universes, GLSL fluid shaders, and 3D spatial canvases.',
    icon: Sparkles,
    accent: '#00D9FF',
  },
];

const TECH_STACK = [
  {
    group: 'Frontend & UI',
    items: ['React 18', 'TypeScript', 'Vite', 'Tailwind CSS', 'Framer Motion'],
  },
  {
    group: 'Computer Vision',
    items: ['MediaPipe Hand Landmarker', 'WebRTC getUserMedia', '21-Landmark Kinematics'],
  },
  {
    group: 'AI / Machine Learning',
    items: ['Python', 'PyTorch (MLP & LSTM)', 'NumPy & Pandas', 'Scikit-learn'],
  },
  {
    group: '3D Graphics & Backend',
    items: ['Three.js & React Three Fiber', 'Drei & WebGL', 'GLSL Shaders', 'FastAPI'],
  },
];

const GESTURE_CAPABILITIES = [
  {
    category: 'Static Postures (MLP / Geometry)',
    items: [
      'OPEN_PALM',
      'FIST',
      'PEACE',
      'POINTING',
      'THUMBS_UP',
      'PINCH',
      'THREE_FINGERS',
      'FOUR_FINGERS',
    ],
  },
  {
    category: 'Dynamic Trajectories (LSTM / Temporal)',
    items: [
      'SWIPE_LEFT',
      'SWIPE_RIGHT',
      'SWIPE_UP',
      'SWIPE_DOWN',
      'CIRCULAR_MOTION',
      'HAND_ROTATION',
      'TWO_HANDS_APART',
      'TWO_HANDS_TOGETHER',
    ],
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onLaunchStudio,
  onNavigate,
}) => {
  const scrollToTech = () => {
    document.getElementById('technology-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#070A12] text-[#F5F7FF] overflow-x-hidden">
      {/* Subtle Ambient Background Glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/4 h-[480px] w-[480px] rounded-full bg-[#168BFF]/10 blur-[140px]" />
        <div className="absolute top-1/3 -right-32 h-[420px] w-[420px] rounded-full bg-[#865BFF]/10 blur-[140px]" />
      </div>

      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-white/5 bg-[#070A12]/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#00D9FF]/20 to-[#865BFF]/20 border border-[#00D9FF]/30">
              <Hand className="h-4 w-4 text-[#00D9FF]" />
            </div>
            <div>
              <span className="font-display text-base font-semibold tracking-tight text-[#F5F7FF]">
                GestureFlow <span className="text-[#00D9FF]">AI</span>
              </span>
              <span className="ml-2 hidden rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#8996AA] sm:inline-block">
                Spatial CV Lab
              </span>
            </div>
          </div>

          <nav className="hidden items-center gap-7 text-sm text-[#8996AA] md:flex">
            <a href="#how-it-works" className="hover:text-[#F5F7FF] transition-colors">
              How It Works
            </a>
            <a href="#experiences" className="hover:text-[#F5F7FF] transition-colors">
              Experiences
            </a>
            <a href="#technology-section" className="hover:text-[#F5F7FF] transition-colors">
              Technology
            </a>
            <button
              onClick={() => onNavigate('lab')}
              className="hover:text-[#F5F7FF] transition-colors cursor-pointer"
            >
              Gesture Lab
            </button>
          </nav>

          <button
            onClick={() => onLaunchStudio('particle-universe')}
            className="inline-flex items-center gap-2 rounded-full bg-[#168BFF] px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-[#168BFF]/25 transition hover:bg-[#00D9FF] hover:text-[#070A12] cursor-pointer"
          >
            Launch Studio
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* 1. HERO SECTION */}
      <section className="relative mx-auto max-w-7xl px-6 pt-12 pb-20 lg:pt-16 lg:pb-24">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-6 space-y-6 z-10"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-[#00D9FF]/25 bg-[#0D1320]/90 px-3.5 py-1.5 text-xs font-medium text-[#00D9FF]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#00D9FF] animate-pulse" />
              Real-Time Client-Side Computer Vision + WebGL
            </div>

            <h1 className="font-display text-4xl font-bold leading-[1.08] tracking-tight text-[#F5F7FF] sm:text-5xl lg:text-6xl">
              Your Hands.{' '}
              <span className="bg-gradient-to-r from-[#00D9FF] via-[#168BFF] to-[#865BFF] bg-clip-text text-transparent">
                Your Imagination.
              </span>{' '}
              Your Reality.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[#8996AA] sm:text-lg">
              An AI-powered interactive experience controlled entirely through hand gestures.
              Sculpt particle universes, warp galaxies, paint in mid-air, and drive real-time
              GLSL fluid simulations using only your webcam.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={() => onLaunchStudio('particle-universe')}
                className="group inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-[#168BFF] to-[#00D9FF] px-6 py-3.5 text-sm font-semibold text-[#070A12] shadow-xl shadow-[#168BFF]/25 transition hover:brightness-110 cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                Launch Experience
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>

              <button
                onClick={scrollToTech}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#0D1320]/80 px-6 py-3.5 text-sm font-medium text-[#F5F7FF] transition hover:border-[#00D9FF]/50 hover:bg-[#111B2B] cursor-pointer"
              >
                Explore Technology
                <ChevronRight className="h-4 w-4 text-[#8996AA]" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-white/10 max-w-lg">
              <div>
                <div className="font-display text-2xl font-bold text-[#F5F7FF]">21</div>
                <div className="text-xs text-[#8996AA]">3D Landmarks / Hand</div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold text-[#00D9FF]">14+</div>
                <div className="text-xs text-[#8996AA]">Static & Dynamic Gestures</div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold text-[#865BFF]">8</div>
                <div className="text-xs text-[#8996AA]">WebGL Visual Worlds</div>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
            className="lg:col-span-6 relative h-[420px] lg:h-[540px] rounded-3xl border border-white/10 bg-[#0D1320]/50 overflow-hidden"
          >
            <HeroParticleSphere />
            <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-2xl border border-white/10 bg-[#070A12]/70 px-4 py-2.5 backdrop-blur-md">
              <div className="flex items-center gap-2 text-xs text-[#8996AA]">
                <span className="h-2 w-2 rounded-full bg-[#00D9FF]" />
                Interactive Particle Sphere — Move cursor to perturb field
              </div>
              <span className="font-mono text-[11px] text-[#00D9FF]">3,200 PTS</span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. HOW IT WORKS */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-6 py-20 border-t border-white/5">
        <div className="mb-12 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#00D9FF]">
            Pipeline
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            How It Works
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#8996AA] sm:text-base">
            Every frame travels through a decoupled four-stage spatial pipeline designed for
            low-latency interaction in the browser.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="glass-card rounded-2xl p-6 transition hover:border-[#00D9FF]/35"
              >
                <div className="flex items-center justify-between">
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10"
                    style={{ backgroundColor: `${item.accent}18` }}
                  >
                    <Icon className="h-5 w-5" style={{ color: item.accent }} />
                  </div>
                  <span className="font-mono text-xs text-[#8996AA]">{item.step}</span>
                </div>
                <h3 className="mt-5 font-display text-lg font-semibold text-[#F5F7FF]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#8996AA]">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. INTERACTIVE EXPERIENCES */}
      <section id="experiences" className="mx-auto max-w-7xl px-6 py-20 border-t border-white/5">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#865BFF]">
              Visual Library
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Interactive Experiences
            </h2>
            <p className="mt-3 text-sm text-[#8996AA] sm:text-base">
              Eight GPU-accelerated 3D worlds and creative canvases engineered for direct spatial
              manipulation.
            </p>
          </div>
          <button
            onClick={() => onNavigate('library')}
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#111B2B] px-4 py-2 text-xs font-medium text-[#F5F7FF] hover:border-[#00D9FF]/40 transition cursor-pointer"
          >
            Open Full Library
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {VISUAL_MODES.map((mode) => (
            <button
              key={mode.id}
              onClick={() => onLaunchStudio(mode.id)}
              className="group glass-card rounded-2xl p-5 text-left transition hover:-translate-y-0.5 hover:border-[#00D9FF]/40 cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#8996AA]">
                  {mode.category}
                </span>
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{
                    backgroundColor: mode.accentColor,
                    boxShadow: `0 0 12px ${mode.accentColor}`,
                  }}
                />
              </div>
              <h3 className="mt-4 font-display text-base font-semibold text-[#F5F7FF] group-hover:text-[#00D9FF] transition-colors">
                {mode.name}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#8996AA] line-clamp-2">
                {mode.shortDesc}
              </p>
              <div className="mt-4 flex items-center gap-1 text-xs font-medium text-[#168BFF] group-hover:text-[#00D9FF]">
                Launch mode <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 4. GESTURE RECOGNITION TECHNOLOGY */}
      <section
        id="technology-section"
        className="mx-auto max-w-7xl px-6 py-20 border-t border-white/5"
      >
        <div className="grid gap-10 lg:grid-cols-12 items-start">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#00D9FF]">
              AI & Kinematics
            </p>
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Gesture Recognition Technology
            </h2>
            <p className="text-sm leading-relaxed text-[#8996AA] sm:text-base">
              Landmarks are wrist-centered, scale-normalized, and converted into joint angles,
              fingertip distances, palm orientation, velocity, and acceleration vectors. Temporal
              buffers feed dynamic motion classifiers alongside a custom PyTorch MLP & LSTM
              training pipeline.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                onClick={() => onNavigate('lab')}
                className="inline-flex items-center gap-2 rounded-full border border-[#00D9FF]/30 bg-[#00D9FF]/10 px-4 py-2 text-xs font-semibold text-[#00D9FF] hover:bg-[#00D9FF]/20 transition cursor-pointer"
              >
                <Activity className="h-3.5 w-3.5" />
                Inspect in Gesture Lab
              </button>
              <button
                onClick={() => onNavigate('analytics')}
                className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#111B2B] px-4 py-2 text-xs font-medium text-[#F5F7FF] hover:border-white/25 transition cursor-pointer"
              >
                View Telemetry & Metrics
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 grid gap-5 sm:grid-cols-2">
            {GESTURE_CAPABILITIES.map((group) => (
              <div key={group.category} className="glass-card rounded-2xl p-6">
                <h3 className="font-display text-sm font-semibold text-[#F5F7FF] flex items-center gap-2">
                  <Layers className="h-4 w-4 text-[#00D9FF]" />
                  {group.category}
                </h3>
                <div className="mt-4 flex flex-wrap gap-2">
                  {group.items.map((g) => (
                    <span
                      key={g}
                      className="rounded-lg border border-white/10 bg-[#070A12]/70 px-2.5 py-1 font-mono text-[11px] text-[#8996AA]"
                    >
                      {g}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. TECHNOLOGY STACK */}
      <section className="mx-auto max-w-7xl px-6 py-20 border-t border-white/5">
        <div className="mb-10">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#168BFF]">
            Architecture
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Technology Stack
          </h2>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {TECH_STACK.map((stack) => (
            <div key={stack.group} className="glass-card rounded-2xl p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#F5F7FF]">
                <Code2 className="h-4 w-4 text-[#865BFF]" />
                {stack.group}
              </div>
              <ul className="mt-4 space-y-2 text-xs text-[#8996AA]">
                {stack.items.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <span className="h-1 w-1 rounded-full bg-[#00D9FF]" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* 6. LAUNCH EXPERIENCE CTA */}
      <section className="mx-auto max-w-7xl px-6 pb-24 pt-10">
        <div className="relative overflow-hidden rounded-3xl border border-[#00D9FF]/25 bg-gradient-to-br from-[#0D1320] via-[#111B2B] to-[#0D1320] p-10 text-center sm:p-14">
          <div className="relative z-10 mx-auto max-w-2xl space-y-5">
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Ready to Command the Canvas?
            </h2>
            <p className="text-sm text-[#8996AA] sm:text-base">
              Enable your webcam in the Interactive Studio to start controlling 3D particle
              simulations and spatial shaders with natural hand movements.
            </p>
            <div className="pt-2">
              <button
                onClick={() => onLaunchStudio('particle-universe')}
                className="inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-[#168BFF] to-[#00D9FF] px-7 py-3.5 text-sm font-semibold text-[#070A12] shadow-xl shadow-[#00D9FF]/20 transition hover:brightness-110 cursor-pointer"
              >
                Launch Experience
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
