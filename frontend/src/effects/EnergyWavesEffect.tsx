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

const WAVE_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform vec2 uEpicenter;
  uniform float uAmplitude;
  uniform float uShockwave;
  varying float vElevation;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    vec2 ep = uEpicenter * 4.0;
    float d = distance(pos.xy, ep);

    float wave1 = sin(d * 3.4 - uTime * 3.6) * exp(-d * 0.22);
    float wave2 = cos(pos.x * 1.8 + uTime * 2.1) * sin(pos.y * 1.8 - uTime * 1.7) * 0.45;
    float shock = sin(d * 7.0 - uTime * 11.0) * exp(-d * 0.35) * uShockwave * 1.6;

    float elev = (wave1 + wave2 + shock) * uAmplitude;
    pos.z += elev;
    vElevation = elev;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const WAVE_FRAGMENT = /* glsl */ `
  varying float vElevation;
  varying vec2 vUv;
  uniform float uIntensity;

  void main() {
    vec3 cLow = vec3(0.086, 0.545, 1.0);   // #168BFF
    vec3 cMid = vec3(0.525, 0.357, 1.0);   // #865BFF
    vec3 cHigh = vec3(0.0, 0.851, 1.0);    // #00D9FF

    float n = clamp(vElevation * 0.5 + 0.5, 0.0, 1.0);
    vec3 col = mix(cLow, cMid, smoothstep(0.15, 0.55, n));
    col = mix(col, cHigh, smoothstep(0.55, 0.95, n));

    float edgeFade = smoothstep(0.0, 0.15, vUv.x) * smoothstep(1.0, 0.85, vUv.x) *
                     smoothstep(0.0, 0.15, vUv.y) * smoothstep(1.0, 0.85, vUv.y);
    gl_FragColor = vec4(col * (0.7 + uIntensity * 0.55), 0.78 * edgeFade);
  }
`;

export const EnergyWavesEffect: React.FC<EffectProps> = ({
  trackingRef,
  actionStateRef,
  speed,
  intensity,
  quality,
}) => {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const lastWaveRef = useRef(0);
  const lastExplosionRef = useRef(0);
  const shockRef = useRef(0);
  const ampBoostRef = useRef(0);

  const segments = quality === 'high' ? 120 : quality === 'medium' ? 80 : 48;

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uEpicenter: { value: new THREE.Vector2(0, 0) },
      uAmplitude: { value: 0.75 },
      uShockwave: { value: 0 },
      uIntensity: { value: 1.0 },
    }),
    []
  );

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta) * speed;
    const action = actionStateRef.current;
    const snap = trackingRef.current;
    if (action.isAnimationPaused) return;

    if (action.energyWavePulse !== lastWaveRef.current) {
      lastWaveRef.current = action.energyWavePulse;
      shockRef.current = 1.4;
    }
    if (action.explosionPulse !== lastExplosionRef.current) {
      lastExplosionRef.current = action.explosionPulse;
      ampBoostRef.current = 0.9;
    }

    shockRef.current *= Math.pow(0.12, dt);
    ampBoostRef.current *= Math.pow(0.2, dt);

    if (matRef.current) {
      matRef.current.uniforms.uTime.value += dt;
      const targetEx = snap.hands.length > 0 ? action.pointerNdc.x : 0;
      const targetEy = snap.hands.length > 0 ? action.pointerNdc.y : 0;
      matRef.current.uniforms.uEpicenter.value.lerp(
        new THREE.Vector2(targetEx, targetEy),
        6 * dt
      );
      const damp = 1 - action.attractionStrength * 0.65;
      matRef.current.uniforms.uAmplitude.value =
        (0.65 + ampBoostRef.current) * damp * intensity;
      matRef.current.uniforms.uShockwave.value = shockRef.current;
      matRef.current.uniforms.uIntensity.value = intensity;
    }
  });

  return (
    <mesh rotation={[-Math.PI / 2.6, 0, 0]} position={[0, -0.35, 0]}>
      <planeGeometry args={[10, 10, segments, segments]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={WAVE_VERTEX}
        fragmentShader={WAVE_FRAGMENT}
        uniforms={uniforms}
        wireframe
        transparent
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </mesh>
  );
};
