import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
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

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

// Ping-pong advected velocity + dye simulation shader (curl-advection + fingertip splats)
const SIM_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform sampler2D uPrevState;
  uniform vec2 uTexelSize;
  uniform float uDt;
  uniform float uTime;
  uniform vec2 uPointer;
  uniform vec2 uPointerDelta;
  uniform float uPointerActive;
  uniform float uBurst;
  uniform float uAttract;
  uniform float uWave;
  uniform float uIntensity;
  uniform vec3 uDyeColor;

  // Curl-like divergence-free swirl field
  vec2 curlField(vec2 p, float t) {
    float n1 = sin(p.x * 4.5 + t * 0.9) * cos(p.y * 4.5 - t * 0.7);
    float n2 = cos(p.x * 6.2 - t * 1.1) * sin(p.y * 5.8 + t * 0.8);
    return vec2(n1 - n2, n1 + n2) * 0.16;
  }

  void main() {
    vec4 prev = texture2D(uPrevState, vUv);
    vec2 vel = prev.xy;
    float dye = prev.z;
    float hueMix = prev.w;

    // Self-advect along velocity field + ambient curl vorticity
    vec2 advectUv = clamp(vUv - (vel + curlField(vUv, uTime) * 0.15) * uDt * 0.45, 0.002, 0.998);
    vec4 advected = texture2D(uPrevState, advectUv);

    // 4-neighbor diffusion for smooth viscous fluid behavior
    vec4 n = texture2D(uPrevState, vUv + vec2(0.0, uTexelSize.y));
    vec4 s = texture2D(uPrevState, vUv - vec2(0.0, uTexelSize.y));
    vec4 e = texture2D(uPrevState, vUv + vec2(uTexelSize.x, 0.0));
    vec4 w = texture2D(uPrevState, vUv - vec2(uTexelSize.x, 0.0));
    vec4 diffused = mix(advected, 0.25 * (n + s + e + w), 0.16);

    vel = diffused.xy * 0.985;
    dye = diffused.z * 0.991;
    hueMix = diffused.w;

    // Hand / fingertip splat injection
    vec2 pUv = uPointer * 0.5 + 0.5;
    vec2 diff = vUv - pUv;
    float distSq = dot(diff, diff);
    float splatRadius = mix(0.0032, 0.0075, uPointerActive);
    float splat = exp(-distSq / splatRadius);

    vel += uPointerDelta * splat * 18.0;
    dye = clamp(dye + splat * (0.28 + uPointerActive * 0.35) * uIntensity, 0.0, 2.0);
    hueMix = mix(hueMix, fract(uTime * 0.12 + uDyeColor.r), splat * 0.6);

    // Open-palm radial turbulence burst
    if (uBurst > 0.01) {
      vec2 radial = normalize(diff + 0.0001);
      float ring = exp(-abs(sqrt(distSq) - (1.0 - uBurst) * 0.45) * 28.0);
      vel += radial * ring * uBurst * 1.4;
      dye = clamp(dye + ring * uBurst * 0.75, 0.0, 2.0);
    }

    // Fist vortex sink attraction
    if (uAttract > 0.05) {
      vec2 toCenter = vec2(0.5) - vUv;
      vec2 tangent = vec2(-toCenter.y, toCenter.x);
      vel += (toCenter * 0.8 + tangent * 1.35) * uAttract * uDt * 1.8;
    }

    // Four-finger harmonic wave ripple
    if (uWave > 0.01) {
      float r = length(diff);
      float wPulse = sin(r * 45.0 - uTime * 14.0) * exp(-r * 6.0) * uWave;
      dye = clamp(dye + max(0.0, wPulse) * 0.5, 0.0, 2.0);
    }

    gl_FragColor = vec4(clamp(vel, -2.5, 2.5), dye, hueMix);
  }
`;

const DISPLAY_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uState;
  uniform float uIntensity;
  uniform float uTime;
  uniform float uZoom;

  void main() {
    vec2 zoomedUv = clamp((vUv - 0.5) / max(0.4, uZoom) + 0.5, 0.002, 0.998);
    vec4 state = texture2D(uState, zoomedUv);
    vec2 vel = state.xy;
    float dye = state.z;
    float hueMix = state.w;

    vec3 cCyan = vec3(0.0, 0.85, 1.0);
    vec3 cBlue = vec3(0.086, 0.545, 1.0);
    vec3 cViolet = vec3(0.525, 0.357, 1.0);

    float speed = length(vel);
    vec3 fluidCol = mix(cBlue, cCyan, smoothstep(0.0, 0.7, dye));
    fluidCol = mix(fluidCol, cViolet, clamp(hueMix * 0.8 + speed * 0.6, 0.0, 1.0));

    float glow = pow(clamp(dye, 0.0, 1.5), 1.25) * uIntensity;
    vec3 bg = vec3(0.027, 0.039, 0.071); // #070A12
    vec3 finalCol = bg + fluidCol * glow + cCyan * pow(speed, 1.5) * 0.35;

    gl_FragColor = vec4(finalCol, 1.0);
  }
`;

export const FluidSimulationEffect: React.FC<EffectProps> = ({
  trackingRef,
  actionStateRef,
  speed,
  intensity,
  quality,
}) => {
  const { gl } = useThree();
  const prevPointerRef = useRef({ x: 0, y: 0 });
  const lastExplosionRef = useRef(0);
  const lastWaveRef = useRef(0);
  const burstRef = useRef(0);
  const waveRef = useRef(0);
  const pingIndexRef = useRef(0);

  const simRes = quality === 'high' ? 384 : quality === 'medium' ? 256 : 160;

  const { rtA, rtB, simScene, simCamera, simMat, displayMat } = useMemo(() => {
    const opts: THREE.RenderTargetOptions = {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      wrapS: THREE.ClampToEdgeWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
      depthBuffer: false,
      stencilBuffer: false,
    };
    const a = new THREE.WebGLRenderTarget(simRes, simRes, opts);
    const b = new THREE.WebGLRenderTarget(simRes, simRes, opts);

    const sMat = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: SIM_FRAGMENT_SHADER,
      uniforms: {
        uPrevState: { value: a.texture },
        uTexelSize: { value: new THREE.Vector2(1 / simRes, 1 / simRes) },
        uDt: { value: 0.016 },
        uTime: { value: 0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uPointerDelta: { value: new THREE.Vector2(0, 0) },
        uPointerActive: { value: 0 },
        uBurst: { value: 0 },
        uAttract: { value: 0 },
        uWave: { value: 0 },
        uIntensity: { value: 1 },
        uDyeColor: { value: new THREE.Vector3(0.2, 0.7, 1.0) },
      },
    });

    const dMat = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: DISPLAY_FRAGMENT_SHADER,
      uniforms: {
        uState: { value: b.texture },
        uIntensity: { value: 1 },
        uTime: { value: 0 },
        uZoom: { value: 1 },
      },
      depthWrite: false,
      depthTest: false,
    });

    const scene = new THREE.Scene();
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), sMat);
    scene.add(quad);

    return {
      rtA: a,
      rtB: b,
      simScene: scene,
      simCamera: cam,
      simMat: sMat,
      displayMat: dMat,
    };
  }, [simRes]);

  useEffect(() => {
    return () => {
      rtA.dispose();
      rtB.dispose();
      simMat.dispose();
      displayMat.dispose();
    };
  }, [rtA, rtB, simMat, displayMat]);

  useFrame((state, delta) => {
    const dt = Math.min(0.033, delta) * speed;
    const t = state.clock.getElapsedTime();
    const action = actionStateRef.current;
    const snap = trackingRef.current;

    if (action.isAnimationPaused) return;

    if (action.explosionPulse !== lastExplosionRef.current) {
      lastExplosionRef.current = action.explosionPulse;
      burstRef.current = 1.0;
    }
    if (action.energyWavePulse !== lastWaveRef.current) {
      lastWaveRef.current = action.energyWavePulse;
      waveRef.current = 1.0;
    }

    burstRef.current *= Math.pow(0.08, dt);
    waveRef.current *= Math.pow(0.15, dt);

    const hasHand = snap.hands.length > 0;
    const px = hasHand ? action.pointerNdc.x : Math.cos(t * 0.9) * 0.45;
    const py = hasHand ? action.pointerNdc.y : Math.sin(t * 1.2) * 0.35;
    const dx = px - prevPointerRef.current.x;
    const dy = py - prevPointerRef.current.y;
    prevPointerRef.current = { x: px, y: py };

    const readRt = pingIndexRef.current === 0 ? rtA : rtB;
    const writeRt = pingIndexRef.current === 0 ? rtB : rtA;
    pingIndexRef.current = 1 - pingIndexRef.current;

    simMat.uniforms.uPrevState.value = readRt.texture;
    simMat.uniforms.uDt.value = dt;
    simMat.uniforms.uTime.value = t;
    simMat.uniforms.uPointer.value.set(px, py);
    simMat.uniforms.uPointerDelta.value.set(dx, dy);
    simMat.uniforms.uPointerActive.value = action.pointerActive || hasHand ? 1 : 0.25;
    simMat.uniforms.uBurst.value = burstRef.current;
    simMat.uniforms.uAttract.value = action.attractionStrength;
    simMat.uniforms.uWave.value = waveRef.current;
    simMat.uniforms.uIntensity.value = intensity;
    simMat.uniforms.uDyeColor.value.set(
      (action.colorShiftIndex * 0.31) % 1,
      0.7,
      1.0
    );

    const prevTarget = gl.getRenderTarget();
    gl.setRenderTarget(writeRt);
    gl.render(simScene, simCamera);
    gl.setRenderTarget(prevTarget);

    displayMat.uniforms.uState.value = writeRt.texture;
    displayMat.uniforms.uIntensity.value = intensity;
    displayMat.uniforms.uTime.value = t;
    displayMat.uniforms.uZoom.value = action.cameraZoom;
  });

  return (
    <mesh frustumCulled={false} renderOrder={-1}>
      <planeGeometry args={[2, 2]} />
      <primitive object={displayMat} attach="material" />
    </mesh>
  );
};
