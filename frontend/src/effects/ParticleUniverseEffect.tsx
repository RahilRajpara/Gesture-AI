import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  GraphicsQuality,
  TrackingSnapshot,
  VisualActionState,
} from '../types';

interface EffectProps {
  trackingRef: React.MutableRefObject<TrackingSnapshot>;
  actionStateRef: React.MutableRefObject<VisualActionState>;
  density: number;
  speed: number;
  intensity: number;
  quality: GraphicsQuality;
}

const PALETTES = [
  ['#00D9FF', '#168BFF', '#865BFF'],
  ['#38BDF8', '#818CF8', '#E879F9'],
  ['#00F5D4', '#00BBF9', '#9B5DE5'],
  ['#60A5FA', '#22D3EE', '#A78BFA'],
];

export const ParticleUniverseEffect: React.FC<EffectProps> = ({
  trackingRef,
  actionStateRef,
  density,
  speed,
  intensity,
  quality,
}) => {
  const pointsRef = useRef<THREE.Points>(null);
  const trailRef = useRef<THREE.Points>(null);
  const lastExplosionRef = useRef(0);
  const lastGeoPulseRef = useRef(0);
  const lastWavePulseRef = useRef(0);
  const explosionEnergyRef = useRef(0);
  const waveEnergyRef = useRef(0);
  const latticeBlendRef = useRef(0);
  const isLatticeModeRef = useRef(false);

  const baseCount = quality === 'high' ? 6000 : quality === 'medium' ? 3500 : 1800;
  const count = Math.max(800, Math.round(baseCount * Math.min(1.5, Math.max(0.25, density))));

  const { positions, velocities, homePos, latticePos, colors } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const home = new Float32Array(count * 3);
    const lattice = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);

    const c1 = new THREE.Color(PALETTES[0][0]);
    const c2 = new THREE.Color(PALETTES[0][1]);
    const c3 = new THREE.Color(PALETTES[0][2]);
    const side = Math.ceil(Math.cbrt(count));

    for (let i = 0; i < count; i++) {
      // Organic spherical nebula home
      const u = Math.random();
      const v = Math.random();
      const theta = u * 2 * Math.PI;
      const phi = Math.acos(2 * v - 1);
      const r = 1.1 + Math.pow(Math.random(), 0.65) * 3.1;

      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = r * Math.sin(phi) * Math.sin(theta);
      const z = r * Math.cos(phi);

      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      home[i * 3] = x;
      home[i * 3 + 1] = y;
      home[i * 3 + 2] = z;

      // 3D geometric lattice target
      const gx = (i % side) - side / 2;
      const gy = (Math.floor(i / side) % side) - side / 2;
      const gz = Math.floor(i / (side * side)) - side / 2;
      const spacing = 4.2 / side;
      lattice[i * 3] = gx * spacing;
      lattice[i * 3 + 1] = gy * spacing;
      lattice[i * 3 + 2] = gz * spacing;

      const mix = new THREE.Color();
      const t = i / count;
      if (t < 0.5) mix.lerpColors(c1, c2, t * 2);
      else mix.lerpColors(c2, c3, (t - 0.5) * 2);
      col[i * 3] = mix.r;
      col[i * 3 + 1] = mix.g;
      col[i * 3 + 2] = mix.b;
    }

    return {
      positions: pos,
      velocities: vel,
      homePos: home,
      latticePos: lattice,
      colors: col,
    };
  }, [count]);

  const trailMax = 64;
  const trailPositions = useMemo(() => new Float32Array(trailMax * 3), []);

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta) * speed;
    const t = state.clock.getElapsedTime();
    const action = actionStateRef.current;
    const snap = trackingRef.current;

    if (action.isAnimationPaused) return;

    // Discrete gesture triggers
    if (action.explosionPulse !== lastExplosionRef.current) {
      lastExplosionRef.current = action.explosionPulse;
      explosionEnergyRef.current = 1.6 * intensity;
    }
    if (action.geometricModePulse !== lastGeoPulseRef.current) {
      lastGeoPulseRef.current = action.geometricModePulse;
      isLatticeModeRef.current = !isLatticeModeRef.current;
    }
    if (action.energyWavePulse !== lastWavePulseRef.current) {
      lastWavePulseRef.current = action.energyWavePulse;
      waveEnergyRef.current = 1.5 * intensity;
    }

    explosionEnergyRef.current *= Math.pow(0.08, dt);
    waveEnergyRef.current *= Math.pow(0.18, dt);
    const targetBlend = isLatticeModeRef.current ? 1 : 0;
    latticeBlendRef.current += (targetBlend - latticeBlendRef.current) * 4 * dt;

    const ptrX = action.pointerNdc.x * 4.2;
    const ptrY = action.pointerNdc.y * 2.8;
    const hasHand = snap.hands.length > 0;
    const attract = action.attractionStrength;
    const scaleMult = action.twoHandScale * action.pinchZoom;

    if (pointsRef.current) {
      pointsRef.current.rotation.y += (0.12 + action.orbitDelta.x * 0.4) * dt;
      pointsRef.current.rotation.x += action.orbitDelta.y * 0.25 * dt;

      const posAttr = pointsRef.current.geometry.attributes
        .position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;

      for (let i = 0; i < count; i++) {
        const idx = i * 3;
        const hx =
          (homePos[idx] * (1 - latticeBlendRef.current) +
            latticePos[idx] * latticeBlendRef.current) *
          scaleMult;
        const hy =
          (homePos[idx + 1] * (1 - latticeBlendRef.current) +
            latticePos[idx + 1] * latticeBlendRef.current) *
          scaleMult;
        const hz =
          (homePos[idx + 2] * (1 - latticeBlendRef.current) +
            latticePos[idx + 2] * latticeBlendRef.current) *
          scaleMult;

        let px = arr[idx];
        let py = arr[idx + 1];
        let pz = arr[idx + 2];

        // Spring back toward target formation
        const spring = 2.6 * (1 - attract * 0.65);
        velocities[idx] += (hx - px) * spring * dt;
        velocities[idx + 1] += (hy - py) * spring * dt;
        velocities[idx + 2] += (hz - pz) * spring * dt;

        // Swirl turbulence
        const distSq = px * px + py * py + pz * pz + 0.05;
        const swirl = (0.35 + Math.sin(t * 0.5) * 0.15) * intensity;
        velocities[idx] += (-pz / distSq) * swirl * dt;
        velocities[idx + 2] += (px / distSq) * swirl * dt;

        // Open palm radial explosion
        if (explosionEnergyRef.current > 0.02) {
          const invLen = 1 / (Math.sqrt(distSq) + 0.01);
          const force = explosionEnergyRef.current * 9.5 * dt;
          velocities[idx] += px * invLen * force;
          velocities[idx + 1] += py * invLen * force;
          velocities[idx + 2] += pz * invLen * force;
        }

        // Fist gentle core focus while camera zooms in
        if (attract > 0.05) {
          const pull = attract * 3.0 * dt;
          velocities[idx] -= px * pull;
          velocities[idx + 1] -= py * pull;
          velocities[idx + 2] -= pz * pull;
        }

        // Fingertip / hand steering attraction
        if (action.pointerActive || hasHand) {
          const dx = ptrX - px;
          const dy = ptrY - py;
          const d2 = dx * dx + dy * dy + 0.25;
          if (d2 < 7.5) {
            const steer = (action.pointerActive ? 7.0 : 2.2) * intensity * dt;
            velocities[idx] += (dx / d2) * steer;
            velocities[idx + 1] += (dy / d2) * steer;
          }
        }

        // Four-finger energy wave ripple
        if (waveEnergyRef.current > 0.02) {
          const r = Math.sqrt(px * px + py * py);
          const ripple = Math.sin(r * 3.5 - t * 9.0) * waveEnergyRef.current * 2.5 * dt;
          velocities[idx + 2] += ripple;
        }

        // Damping
        const damp = Math.pow(0.06, dt);
        velocities[idx] *= damp;
        velocities[idx + 1] *= damp;
        velocities[idx + 2] *= damp;

        px += velocities[idx] * dt;
        py += velocities[idx + 1] * dt;
        pz += velocities[idx + 2] * dt;

        arr[idx] = px;
        arr[idx + 1] = py;
        arr[idx + 2] = pz;
      }

      posAttr.needsUpdate = true;
    }

    // Update glowing fingertip trail
    if (trailRef.current) {
      const trail = action.pointerTrail;
      const tAttr = trailRef.current.geometry.attributes
        .position as THREE.BufferAttribute;
      const tArr = tAttr.array as Float32Array;
      for (let i = 0; i < trailMax; i++) {
        const pt = trail[i];
        if (pt) {
          tArr[i * 3] = pt.x * 4.2;
          tArr[i * 3 + 1] = pt.y * 2.8;
          tArr[i * 3 + 2] = 0.6;
        } else {
          tArr[i * 3] = 9999;
          tArr[i * 3 + 1] = 9999;
          tArr[i * 3 + 2] = 9999;
        }
      }
      tAttr.needsUpdate = true;
    }
  });

  return (
    <group>
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={count}
            array={positions}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-color"
            count={count}
            array={colors}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.045 * Math.min(1.4, intensity)}
          vertexColors
          transparent
          opacity={0.92}
          sizeAttenuation
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>

      <points ref={trailRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={trailMax}
            array={trailPositions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.14}
          color="#00D9FF"
          transparent
          opacity={0.85}
          sizeAttenuation
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>
    </group>
  );
};
