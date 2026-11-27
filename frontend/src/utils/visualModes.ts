import { VisualModeId } from '../types';

export interface VisualModeMeta {
  id: VisualModeId;
  name: string;
  shortDesc: string;
  category: 'Particles' | 'Simulation' | 'Geometry' | 'Creative';
  accentColor: string;
  supportedGestures: string[];
  controlsHint: string;
}

export const VISUAL_MODES: VisualModeMeta[] = [
  {
    id: 'particle-universe',
    name: 'Particle Universe',
    shortDesc:
      'Thousands of GPU-driven luminous particles responding to palm bursts, fist gravity, and fingertip trails.',
    category: 'Particles',
    accentColor: '#00D9FF',
    supportedGestures: [
      'OPEN_PALM (Explode)',
      'FIST (Attract)',
      'POINTING (Steer & Trail)',
      'PEACE (Lattice Form)',
      'FOUR_FINGERS (Energy Wave)',
    ],
    controlsHint: 'Open palm to burst, fist to pull inward, point to weave glowing trails.',
  },
  {
    id: 'galaxy-simulation',
    name: 'Galaxy Simulation',
    shortDesc:
      'Multi-arm spiral galaxy with a radiant core, angular momentum, pinch zoom, and chromatic shifts.',
    category: 'Particles',
    accentColor: '#865BFF',
    supportedGestures: [
      'PINCH (Zoom Core)',
      'CIRCULAR_MOTION (Spin)',
      'OPEN_PALM (Expand Arms)',
      'FIST (Compress Core)',
      'TWO_HANDS_APART / TOGETHER',
    ],
    controlsHint: 'Pinch to zoom into the galactic core, circle hand to accelerate rotation.',
  },
  {
    id: 'fluid-simulation',
    name: 'Fluid Simulation',
    shortDesc:
      'Real-time GLSL curl-noise & velocity-advected GPU fluid field with fingertip dye injection.',
    category: 'Simulation',
    accentColor: '#168BFF',
    supportedGestures: [
      'POINTING (Inject Velocity & Dye)',
      'OPEN_PALM (Turbulence Burst)',
      'FIST (Vortex Sink)',
      'FOUR_FINGERS (Harmonic Ripple)',
    ],
    controlsHint: 'Sweep index finger to inject luminous vortices and blend fluid colors.',
  },
  {
    id: 'fireworks',
    name: 'Fireworks',
    shortDesc:
      'Physics-simulated multi-burst aerial fireworks with gravity, drag, and glowing chromatic embers.',
    category: 'Particles',
    accentColor: '#00D9FF',
    supportedGestures: [
      'PINCH (Launch Firework)',
      'OPEN_PALM (Grand Burst & Zoom Out)',
      'FIST (Zoom In)',
      'POINTING (Aim Launcher)',
    ],
    controlsHint: 'Pinch anywhere to launch a firework; Open Palm for grand burst + zoom out; Fist to zoom in.',
  },
  {
    id: 'geometric-universe',
    name: '3D Geometric Universe',
    shortDesc:
      'Holographic polyhedra, torus knots, nested wireframe cubes, and orbital rings controlled in 3D space.',
    category: 'Geometry',
    accentColor: '#865BFF',
    supportedGestures: [
      'CIRCULAR_MOTION (Rotate 3D)',
      'PEACE (Morph Geometry)',
      'OPEN_PALM (Explode Facets)',
      'FIST (Lock & Contract)',
      'TWO_HANDS_APART (Scale)',
    ],
    controlsHint: 'Move hand in circles to orbit, peace sign to morph polyhedra, two hands to scale.',
  },
  {
    id: 'dna-helix',
    name: 'DNA Helix',
    shortDesc:
      'Bio-luminescent double-strand molecular helix with glowing base pairs and hand-driven torsion.',
    category: 'Geometry',
    accentColor: '#00D9FF',
    supportedGestures: [
      'HAND_ROTATION (Twist Helix)',
      'PINCH (Zoom Strand)',
      'OPEN_PALM (Unzip Strands)',
      'FIST (Tighten Coil)',
    ],
    controlsHint: 'Rotate hand or use circular motion to spin the double helix; open palm to expand.',
  },
  {
    id: 'energy-waves',
    name: 'Energy Waves',
    shortDesc:
      'GLSL interference shader & 3D reactive harmonic mesh pulsing to fingertip position and palm energy.',
    category: 'Simulation',
    accentColor: '#168BFF',
    supportedGestures: [
      'FOUR_FINGERS (Shockwave)',
      'POINTING (Ripple Origin)',
      'OPEN_PALM (Amplify Field)',
      'FIST (Dampen Wave)',
    ],
    controlsHint: 'Four fingers emit shockwaves; move index fingertip to shift the interference source.',
  },
  {
    id: 'drawing-studio',
    name: 'Virtual Drawing Studio',
    shortDesc:
      'Precision air-canvas controlled by index fingertip with pinch color/brush selection and PNG export.',
    category: 'Creative',
    accentColor: '#00D9FF',
    supportedGestures: [
      'POINTING (Air Draw)',
      'PINCH (Select Color / Brush)',
      'OPEN_PALM (Hover / Pause Stroke)',
      'FIST (Clear Canvas Hold)',
    ],
    controlsHint: 'Point with index finger to paint glowing strokes; open palm lifts the brush.',
  },
];

export const MODE_ORDER: VisualModeId[] = VISUAL_MODES.map((m) => m.id);
