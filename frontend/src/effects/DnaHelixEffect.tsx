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

export const DnaHelixEffect: React.FC<EffectProps> = ({
  actionStateRef,
  density,
  speed,
  intensity,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const lastExplosionRef = useRef(0);
  const unzipRef = useRef(0);

  const pairCount = Math.max(18, Math.round(32 * Math.min(1.4, density)));

  const rungs = useMemo(() => {
    return Array.from({ length: pairCount }, (_, i) => {
      const t = (i / (pairCount - 1)) * 2 - 1; // -1..1
      const y = t * 3.4;
      const angle = t * Math.PI * 3.4;
      return { y, angle, index: i };
    });
  }, [pairCount]);

  const ambientCount = 900;
  const ambientPositions = useMemo(() => {
    const arr = new Float32Array(ambientCount * 3);
    for (let i = 0; i < ambientCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 1.6 + Math.random() * 2.2;
      arr[i * 3] = Math.cos(a) * r;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 7.2;
      arr[i * 3 + 2] = Math.sin(a) * r;
    }
    return arr;
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta) * speed;
    const action = actionStateRef.current;
    if (action.isAnimationPaused) return;

    if (action.explosionPulse !== lastExplosionRef.current) {
      lastExplosionRef.current = action.explosionPulse;
      unzipRef.current = 0.75;
    }
    unzipRef.current *= Math.pow(0.15, dt);

    if (groupRef.current) {
      const twistRate = 0.55 + Math.abs(action.orbitDelta.x) * 1.4;
      groupRef.current.rotation.y += twistRate * dt;
      groupRef.current.rotation.z = THREE.MathUtils.lerp(
        groupRef.current.rotation.z,
        0.22 + action.pointerNdc.x * 0.35,
        3 * dt
      );
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        action.pointerNdc.y * 0.25,
        3 * dt
      );
      const scale =
        action.pinchZoom *
        action.twoHandScale *
        (1 + unzipRef.current * 0.25);
      groupRef.current.scale.setScalar(Math.max(0.45, scale));
    }
  });

  return (
    <group ref={groupRef}>
      <ambientLight intensity={0.5} />
      <pointLight position={[4, 4, 4]} intensity={1.8 * intensity} color="#00D9FF" />
      <pointLight position={[-4, -3, 3]} intensity={1.4 * intensity} color="#865BFF" />

      {rungs.map((rung) => {
        const radius = 1.08;
        const x1 = Math.cos(rung.angle) * radius;
        const z1 = Math.sin(rung.angle) * radius;
        const x2 = -x1;
        const z2 = -z1;
        return (
          <group key={rung.index} position={[0, rung.y, 0]}>
            {/* Strand A nucleotide */}
            <mesh position={[x1, 0, z1]}>
              <sphereGeometry args={[0.095, 16, 16]} />
              <meshStandardMaterial
                color="#00D9FF"
                emissive="#00D9FF"
                emissiveIntensity={0.6 * intensity}
              />
            </mesh>
            {/* Strand B nucleotide */}
            <mesh position={[x2, 0, z2]}>
              <sphereGeometry args={[0.095, 16, 16]} />
              <meshStandardMaterial
                color="#865BFF"
                emissive="#865BFF"
                emissiveIntensity={0.6 * intensity}
              />
            </mesh>
            {/* Base pair bridge */}
            <mesh rotation={[0, -rung.angle, Math.PI / 2]}>
              <cylinderGeometry args={[0.022, 0.022, radius * 2, 8]} />
              <meshBasicMaterial
                color={rung.index % 2 === 0 ? '#168BFF' : '#00D9FF'}
                transparent
                opacity={0.55}
              />
            </mesh>
          </group>
        );
      })}

      <points>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={ambientCount}
            array={ambientPositions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.035}
          color="#168BFF"
          transparent
          opacity={0.55}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>
    </group>
  );
};
