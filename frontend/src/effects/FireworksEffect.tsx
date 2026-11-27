import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GraphicsQuality, TrackingSnapshot, VisualActionState } from '../types';

interface EffectProps {
  trackingRef: React.MutableRefObject<TrackingSnapshot>;
  actionStateRef: React.MutableRefObject<VisualActionState>;
  density: number;
  speed: number;
  intensity: number;
  quality: GraphicsQuality;
}

const BURST_PALETTES = [
  ['#00D9FF', '#168BFF', '#F5F7FF'],
  ['#865BFF', '#00D9FF', '#E879F9'],
  ['#38BDF8', '#22D3EE', '#A855F7'],
  ['#FBBF24', '#00D9FF', '#FB7185'],
];

export const FireworksEffect: React.FC<EffectProps> = ({
  trackingRef,
  actionStateRef,
  density,
  speed,
  intensity,
  quality,
}) => {
  const pointsRef = useRef<THREE.Points>(null);
  const lastFireworkRef = useRef(actionStateRef.current.fireworkTrigger);
  const lastExplosionRef = useRef(actionStateRef.current.explosionPulse);
  const cursorRef = useRef(0);

  const baseMax = quality === 'high' ? 4200 : quality === 'medium' ? 2400 : 1200;
  const maxParticles = Math.max(800, Math.round(baseMax * Math.min(1.5, density)));

  const { positions, velocities, life, maxLife, colors } = useMemo(() => {
    return {
      positions: new Float32Array(maxParticles * 3),
      velocities: new Float32Array(maxParticles * 3),
      life: new Float32Array(maxParticles),
      maxLife: new Float32Array(maxParticles),
      colors: new Float32Array(maxParticles * 3),
    };
  }, [maxParticles]);

  const spawnBurst = (
    cx: number,
    cy: number,
    cz: number,
    sparkCount: number,
    paletteIdx: number,
    power = 1.0
  ) => {
    const pal = BURST_PALETTES[paletteIdx % BURST_PALETTES.length].map(
      (hex) => new THREE.Color(hex)
    );

    for (let i = 0; i < sparkCount; i++) {
      const idx = cursorRef.current;
      cursorRef.current = (cursorRef.current + 1) % maxParticles;

      const u = Math.random();
      const v = Math.random();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const spd = (1.6 + Math.random() * 2.8) * power;

      positions[idx * 3] = cx;
      positions[idx * 3 + 1] = cy;
      positions[idx * 3 + 2] = cz;

      velocities[idx * 3] = spd * Math.sin(phi) * Math.cos(theta);
      velocities[idx * 3 + 1] = spd * Math.sin(phi) * Math.sin(theta) + 0.45;
      velocities[idx * 3 + 2] = spd * Math.cos(phi);

      const ttl = 1.1 + Math.random() * 0.9;
      life[idx] = ttl;
      maxLife[idx] = ttl;

      const c = pal[i % pal.length];
      colors[idx * 3] = c.r;
      colors[idx * 3 + 1] = c.g;
      colors[idx * 3 + 2] = c.b;
    }
  };

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta) * speed;
    const action = actionStateRef.current;
    const snap = trackingRef.current;
    if (action.isAnimationPaused) return;

    const handAimX = snap.hands.length > 0 ? action.pointerNdc.x * 3.4 : (Math.random() - 0.5) * 4;
    const handAimY = snap.hands.length > 0 ? action.pointerNdc.y * 2.1 : (Math.random() - 0.2) * 2;

    if (action.fireworkTrigger !== lastFireworkRef.current) {
      lastFireworkRef.current = action.fireworkTrigger;
      spawnBurst(handAimX, handAimY, 0, 260, action.colorShiftIndex, 1.15 * intensity);
    }

    if (action.explosionPulse !== lastExplosionRef.current) {
      lastExplosionRef.current = action.explosionPulse;
      // Multi-burst grand explosion on Open Palm
      spawnBurst(handAimX, handAimY, 0, 320, action.colorShiftIndex, 1.45 * intensity);
      spawnBurst(handAimX - 1.4, handAimY + 0.6, -0.5, 220, action.colorShiftIndex + 1, 1.1);
      spawnBurst(handAimX + 1.4, handAimY + 0.6, 0.5, 220, action.colorShiftIndex + 2, 1.1);
    }

    if (pointsRef.current) {
      const posAttr = pointsRef.current.geometry.attributes
        .position as THREE.BufferAttribute;
      const colAttr = pointsRef.current.geometry.attributes
        .color as THREE.BufferAttribute;

      for (let i = 0; i < maxParticles; i++) {
        if (life[i] > 0) {
          life[i] -= dt;
          const idx = i * 3;
          // Gravity & air drag
          velocities[idx + 1] -= 1.85 * dt;
          const drag = Math.pow(0.28, dt);
          velocities[idx] *= drag;
          velocities[idx + 1] *= drag;
          velocities[idx + 2] *= drag;

          positions[idx] += velocities[idx] * dt;
          positions[idx + 1] += velocities[idx + 1] * dt;
          positions[idx + 2] += velocities[idx + 2] * dt;

          const fade = Math.max(0, life[i] / (maxLife[i] || 1));
          if (fade < 0.05) {
            positions[idx] = 9999;
            positions[idx + 1] = 9999;
            positions[idx + 2] = 9999;
          } else {
            colors[idx] *= 0.992;
            colors[idx + 1] *= 0.992;
            colors[idx + 2] *= 0.992;
          }
        } else {
          positions[i * 3] = 9999;
          positions[i * 3 + 1] = 9999;
          positions[i * 3 + 2] = 9999;
        }
      }
      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;
    }
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={maxParticles}
          array={positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-color"
          count={maxParticles}
          array={colors}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.075 * Math.min(1.4, intensity)}
        vertexColors
        transparent
        opacity={0.95}
        sizeAttenuation
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
};
