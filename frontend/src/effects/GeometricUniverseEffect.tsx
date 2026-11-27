import React, { useMemo, useRef, useState } from 'react';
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

export const GeometricUniverseEffect: React.FC<EffectProps> = ({
  trackingRef,
  actionStateRef,
  density,
  speed,
  intensity,
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const innerRef = useRef<THREE.Mesh>(null);
  const torusRef = useRef<THREE.Mesh>(null);
  const cubeRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const lastGeoPulseRef = useRef(0);
  const lastExplosionRef = useRef(0);
  const explodeOffsetRef = useRef(0);
  const [shapeVariant, setShapeVariant] = useState(0);

  const haloCount = Math.max(400, Math.round(1200 * density));
  const haloPositions = useMemo(() => {
    const arr = new Float32Array(haloCount * 3);
    for (let i = 0; i < haloCount; i++) {
      const a = (i / haloCount) * Math.PI * 2 * 7;
      const r = 2.6 + (i % 7) * 0.22;
      arr[i * 3] = Math.cos(a) * r;
      arr[i * 3 + 1] = Math.sin(i * 0.45) * 1.4;
      arr[i * 3 + 2] = Math.sin(a) * r;
    }
    return arr;
  }, [haloCount]);

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta) * speed;
    const t = state.clock.getElapsedTime();
    const action = actionStateRef.current;
    const snap = trackingRef.current;
    if (action.isAnimationPaused) return;

    if (action.geometricModePulse !== lastGeoPulseRef.current) {
      lastGeoPulseRef.current = action.geometricModePulse;
      setShapeVariant((prev) => (prev + 1) % 3);
    }
    if (action.explosionPulse !== lastExplosionRef.current) {
      lastExplosionRef.current = action.explosionPulse;
      explodeOffsetRef.current = 0.75;
    }
    explodeOffsetRef.current *= Math.pow(0.12, dt);

    const scale =
      action.twoHandScale *
      action.pinchZoom *
      (1 + explodeOffsetRef.current * 0.45);

    if (rootRef.current) {
      rootRef.current.scale.setScalar(Math.max(0.4, scale));
      rootRef.current.rotation.y += (0.28 + action.orbitDelta.x * 0.6) * dt;
      rootRef.current.rotation.x += (0.12 + action.orbitDelta.y * 0.4) * dt;
      if (snap.hands.length > 0) {
        rootRef.current.position.x = THREE.MathUtils.lerp(
          rootRef.current.position.x,
          action.pointerNdc.x * 1.4,
          4 * dt
        );
        rootRef.current.position.y = THREE.MathUtils.lerp(
          rootRef.current.position.y,
          action.pointerNdc.y * 0.9,
          4 * dt
        );
      } else {
        rootRef.current.position.lerp(new THREE.Vector3(0, 0, 0), 3 * dt);
      }
    }

    if (innerRef.current) {
      innerRef.current.rotation.y -= 0.45 * dt;
      innerRef.current.rotation.z += 0.3 * dt;
      innerRef.current.scale.setScalar(1 + explodeOffsetRef.current * 0.6);
    }
    if (torusRef.current) {
      torusRef.current.rotation.x = t * 0.4;
      torusRef.current.rotation.y = t * 0.25;
      torusRef.current.scale.setScalar(1 + explodeOffsetRef.current * 0.9);
    }
    if (cubeRef.current) {
      cubeRef.current.rotation.x = -t * 0.3;
      cubeRef.current.rotation.z = t * 0.35;
      cubeRef.current.scale.setScalar(1 + explodeOffsetRef.current * 1.15);
    }
    if (ringRef.current) {
      ringRef.current.rotation.z = t * 0.5;
      ringRef.current.rotation.x = Math.PI / 2.4 + Math.sin(t * 0.6) * 0.35;
    }
  });

  return (
    <group ref={rootRef}>
      <ambientLight intensity={0.45} />
      <pointLight position={[5, 5, 5]} intensity={1.8 * intensity} color="#00D9FF" />
      <pointLight position={[-5, -4, 3]} intensity={1.4 * intensity} color="#865BFF" />

      {/* Central morphing polyhedron */}
      <mesh ref={innerRef}>
        {shapeVariant === 0 && <icosahedronGeometry args={[1.05, 1]} />}
        {shapeVariant === 1 && <octahedronGeometry args={[1.15, 0]} />}
        {shapeVariant === 2 && <dodecahedronGeometry args={[1.05, 0]} />}
        <meshStandardMaterial
          color="#00D9FF"
          emissive="#168BFF"
          emissiveIntensity={0.45 * intensity}
          wireframe
        />
      </mesh>

      {/* Torus Knot */}
      <mesh ref={torusRef}>
        <torusKnotGeometry args={[1.55, 0.08, 128, 24]} />
        <meshStandardMaterial
          color="#865BFF"
          emissive="#865BFF"
          emissiveIntensity={0.35 * intensity}
          metalness={0.75}
          roughness={0.2}
          wireframe={shapeVariant === 1}
        />
      </mesh>

      {/* Nested Wireframe Cube */}
      <mesh ref={cubeRef}>
        <boxGeometry args={[2.55, 2.55, 2.55]} />
        <meshBasicMaterial color="#168BFF" wireframe transparent opacity={0.35} />
      </mesh>

      {/* Orbital Ring */}
      <mesh ref={ringRef}>
        <torusGeometry args={[2.8, 0.025, 16, 120]} />
        <meshBasicMaterial color="#00D9FF" transparent opacity={0.65} />
      </mesh>

      {/* Geometric particle halo */}
      <points>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={haloCount}
            array={haloPositions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.04}
          color="#00D9FF"
          transparent
          opacity={0.75}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>
    </group>
  );
};
