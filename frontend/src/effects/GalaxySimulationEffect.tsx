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

const GALAXY_THEMES = [
  { core: '#00D9FF', outer: '#865BFF' },
  { core: '#F5F7FF', outer: '#168BFF' },
  { core: '#22D3EE', outer: '#F472B6' },
  { core: '#A78BFA', outer: '#00F5D4' },
];

export const GalaxySimulationEffect: React.FC<EffectProps> = ({
  actionStateRef,
  density,
  speed,
  intensity,
  quality,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const pointsRef = useRef<THREE.Points>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  const lastExplosionRef = useRef(0);
  const expansionBoostRef = useRef(0);
  const spinBoostRef = useRef(0);

  const baseCount = quality === 'high' ? 8500 : quality === 'medium' ? 5000 : 2400;
  const count = Math.max(1000, Math.round(baseCount * Math.min(1.5, density)));

  const { positions, baseRadii, angles, offsets, colors } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const rad = new Float32Array(count);
    const ang = new Float32Array(count);
    const off = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);

    const arms = 4;
    const maxRadius = 5.4;
    const cInside = new THREE.Color('#00D9FF');
    const cMid = new THREE.Color('#168BFF');
    const cOutside = new THREE.Color('#865BFF');

    for (let i = 0; i < count; i++) {
      const r = Math.pow(Math.random(), 1.35) * maxRadius;
      const armIndex = i % arms;
      const armAngle = (armIndex / arms) * Math.PI * 2;
      const spinAngle = r * 1.45;
      const scatter = (Math.random() - 0.5) * (0.28 + r * 0.12);

      const ox = (Math.random() - 0.5) * 0.25 * (1 + r * 0.3);
      const oy = (Math.random() - 0.5) * 0.35 * Math.exp(-r * 0.28);
      const oz = (Math.random() - 0.5) * 0.25 * (1 + r * 0.3);

      const a = armAngle + spinAngle + scatter;
      rad[i] = r;
      ang[i] = a;
      off[i * 3] = ox;
      off[i * 3 + 1] = oy;
      off[i * 3 + 2] = oz;

      pos[i * 3] = Math.cos(a) * r + ox;
      pos[i * 3 + 1] = oy;
      pos[i * 3 + 2] = Math.sin(a) * r + oz;

      const t = r / maxRadius;
      const mixed = new THREE.Color();
      if (t < 0.35) mixed.lerpColors(cInside, cMid, t / 0.35);
      else mixed.lerpColors(cMid, cOutside, (t - 0.35) / 0.65);

      col[i * 3] = mixed.r;
      col[i * 3 + 1] = mixed.g;
      col[i * 3 + 2] = mixed.b;
    }

    return {
      positions: pos,
      baseRadii: rad,
      angles: ang,
      offsets: off,
      colors: col,
    };
  }, [count]);

  const themeIdxRef = useRef(0);

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta) * speed;
    const t = state.clock.getElapsedTime();
    const action = actionStateRef.current;
    if (action.isAnimationPaused) return;

    if (action.explosionPulse !== lastExplosionRef.current) {
      lastExplosionRef.current = action.explosionPulse;
      expansionBoostRef.current = 0.65;
    }
    expansionBoostRef.current *= Math.pow(0.15, dt);

    const orbitMag = Math.hypot(action.orbitDelta.x, action.orbitDelta.y);
    spinBoostRef.current += (orbitMag * 1.8 - spinBoostRef.current) * 4 * dt;

    if (groupRef.current) {
      groupRef.current.rotation.y += (0.18 + spinBoostRef.current) * dt;
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        0.52 + action.pointerNdc.y * 0.35,
        3 * dt
      );
      groupRef.current.rotation.z = THREE.MathUtils.lerp(
        groupRef.current.rotation.z,
        action.pointerNdc.x * 0.25,
        3 * dt
      );
    }

    const zoomTarget = action.pinchZoom * action.twoHandScale;
    const radiusScale = Math.max(0.4, zoomTarget + expansionBoostRef.current);

    if (pointsRef.current) {
      const posAttr = pointsRef.current.geometry.attributes
        .position as THREE.BufferAttribute;
      const colAttr = pointsRef.current.geometry.attributes
        .color as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const colArr = colAttr.array as Float32Array;

      const nextThemeIdx = action.colorShiftIndex % GALAXY_THEMES.length;
      const themeChanged = nextThemeIdx !== themeIdxRef.current;
      let cCore: THREE.Color | null = null;
      let cOut: THREE.Color | null = null;
      if (themeChanged) {
        themeIdxRef.current = nextThemeIdx;
        cCore = new THREE.Color(GALAXY_THEMES[nextThemeIdx].core);
        cOut = new THREE.Color(GALAXY_THEMES[nextThemeIdx].outer);
      }

      for (let i = 0; i < count; i++) {
        const r = baseRadii[i] * radiusScale;
        const kepler = 0.22 / (0.35 + baseRadii[i]);
        const a = angles[i] + t * kepler * 0.35;

        arr[i * 3] = Math.cos(a) * r + offsets[i * 3];
        arr[i * 3 + 1] =
          offsets[i * 3 + 1] * (1 + expansionBoostRef.current) +
          Math.sin(t + baseRadii[i]) * 0.04;
        arr[i * 3 + 2] = Math.sin(a) * r + offsets[i * 3 + 2];

        if (cCore && cOut) {
          const ratio = Math.min(1, baseRadii[i] / 5.4);
          colArr[i * 3] = THREE.MathUtils.lerp(cCore.r, cOut.r, ratio);
          colArr[i * 3 + 1] = THREE.MathUtils.lerp(cCore.g, cOut.g, ratio);
          colArr[i * 3 + 2] = THREE.MathUtils.lerp(cCore.b, cOut.b, ratio);
        }
      }

      posAttr.needsUpdate = true;
      if (themeChanged) colAttr.needsUpdate = true;
    }

    if (coreRef.current) {
      const pulse = 1 + Math.sin(t * 2.5) * 0.08 + expansionBoostRef.current * 0.5;
      coreRef.current.scale.setScalar(pulse * Math.max(0.5, zoomTarget * 0.85));
    }
  });

  return (
    <group ref={groupRef}>
      <mesh ref={coreRef}>
        <sphereGeometry args={[0.38, 32, 32]} />
        <meshBasicMaterial
          color="#00D9FF"
          transparent
          opacity={0.55 * Math.min(1.4, intensity)}
        />
      </mesh>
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
          size={0.042 * Math.min(1.4, intensity)}
          vertexColors
          transparent
          opacity={0.95}
          sizeAttenuation
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>
    </group>
  );
};
