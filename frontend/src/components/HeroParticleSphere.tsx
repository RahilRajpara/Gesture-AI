import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface SpherePointsProps {
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
}

const ParticleSphereMesh: React.FC<SpherePointsProps> = ({ mouseRef }) => {
  const pointsRef = useRef<THREE.Points>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);

  const count = 3200;

  const { positions, colors, basePositions } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const base = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);

    const cCyan = new THREE.Color('#00D9FF');
    const cBlue = new THREE.Color('#168BFF');
    const cViolet = new THREE.Color('#865BFF');

    for (let i = 0; i < count; i++) {
      // Fibonacci sphere distribution with organic radial shell layers
      const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const shell = i % 5 === 0 ? 2.55 : 2.15 + Math.sin(i * 0.37) * 0.18;

      const x = shell * Math.sin(phi) * Math.cos(theta);
      const y = shell * Math.sin(phi) * Math.sin(theta);
      const z = shell * Math.cos(phi);

      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;

      base[i * 3] = x;
      base[i * 3 + 1] = y;
      base[i * 3 + 2] = z;

      const t = (y + shell) / (2 * shell);
      const mixed = new THREE.Color();
      if (t < 0.5) {
        mixed.lerpColors(cViolet, cBlue, t * 2);
      } else {
        mixed.lerpColors(cBlue, cCyan, (t - 0.5) * 2);
      }
      col[i * 3] = mixed.r;
      col[i * 3 + 1] = mixed.g;
      col[i * 3 + 2] = mixed.b;
    }

    return { positions: pos, colors: col, basePositions: base };
  }, []);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const mx = mouseRef.current.x;
    const my = mouseRef.current.y;

    if (pointsRef.current) {
      pointsRef.current.rotation.y = t * 0.14 + mx * 0.45;
      pointsRef.current.rotation.x = Math.sin(t * 0.2) * 0.12 - my * 0.35;

      const posAttr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < count; i++) {
        const idx = i * 3;
        const bx = basePositions[idx];
        const by = basePositions[idx + 1];
        const bz = basePositions[idx + 2];

        const wave = Math.sin(t * 1.4 + bx * 1.2 + by * 0.9) * 0.08;
        const pointerInfluence =
          Math.max(0, 1 - Math.hypot(bx * 0.35 - mx, by * 0.35 - my)) * 0.28;
        const scale = 1 + wave + pointerInfluence;

        arr[idx] = bx * scale;
        arr[idx + 1] = by * scale;
        arr[idx + 2] = bz * scale;
      }
      posAttr.needsUpdate = true;
    }

    if (ring1Ref.current) {
      ring1Ref.current.rotation.z = t * 0.18;
      ring1Ref.current.rotation.x = Math.PI / 2.6 + my * 0.25;
      ring1Ref.current.rotation.y = mx * 0.25;
    }

    if (ring2Ref.current) {
      ring2Ref.current.rotation.z = -t * 0.12;
      ring2Ref.current.rotation.y = Math.PI / 3 + mx * 0.3;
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
          size={0.042}
          vertexColors
          transparent
          opacity={0.92}
          sizeAttenuation
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>

      <mesh ref={ring1Ref}>
        <torusGeometry args={[2.95, 0.008, 16, 128]} />
        <meshBasicMaterial color="#00D9FF" transparent opacity={0.32} />
      </mesh>

      <mesh ref={ring2Ref}>
        <torusGeometry args={[3.35, 0.006, 16, 128]} />
        <meshBasicMaterial color="#865BFF" transparent opacity={0.24} />
      </mesh>
    </group>
  );
};

export const HeroParticleSphere: React.FC = () => {
  const mouseRef = useRef({ x: 0, y: 0 });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    mouseRef.current.x = nx;
    mouseRef.current.y = ny;
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={() => {
        mouseRef.current = { x: 0, y: 0 };
      }}
      className="relative w-full h-full min-h-[380px] cursor-crosshair"
    >
      <Canvas
        camera={{ position: [0, 0, 7.2], fov: 45 }}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <ambientLight intensity={0.4} />
        <ParticleSphereMesh mouseRef={mouseRef} />
      </Canvas>
    </div>
  );
};
