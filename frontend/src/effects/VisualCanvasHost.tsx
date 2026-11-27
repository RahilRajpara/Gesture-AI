import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import * as THREE from 'three';
import {
  BackgroundPreset,
  GraphicsQuality,
  TrackingSnapshot,
  UserSettings,
  VisualActionState,
  VisualModeId,
} from '../types';
import { ParticleUniverseEffect } from './ParticleUniverseEffect';
import { GalaxySimulationEffect } from './GalaxySimulationEffect';
import { FluidSimulationEffect } from './FluidSimulationEffect';
import { FireworksEffect } from './FireworksEffect';
import { GeometricUniverseEffect } from './GeometricUniverseEffect';
import { DnaHelixEffect } from './DnaHelixEffect';
import { EnergyWavesEffect } from './EnergyWavesEffect';
import { VirtualDrawingStudio } from './VirtualDrawingStudio';

interface VisualCanvasHostProps {
  mode: VisualModeId;
  trackingRef: React.MutableRefObject<TrackingSnapshot>;
  actionStateRef: React.MutableRefObject<VisualActionState>;
  settings: UserSettings;
}

const CameraZoomController: React.FC<{
  actionStateRef: React.MutableRefObject<VisualActionState>;
}> = ({ actionStateRef }) => {
  useFrame(({ camera }, delta) => {
    const zoom = Math.min(2.4, Math.max(0.45, actionStateRef.current.cameraZoom));
    const targetZ = 6.8 / zoom;
    camera.position.z = THREE.MathUtils.lerp(
      camera.position.z,
      targetZ,
      Math.min(1, delta * 6)
    );
  });
  return null;
};

const FingertipBeacon: React.FC<{
  trackingRef: React.MutableRefObject<TrackingSnapshot>;
  actionStateRef: React.MutableRefObject<VisualActionState>;
}> = ({ trackingRef, actionStateRef }) => {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    if (!meshRef.current) return;
    const hasHand = trackingRef.current.hands.length > 0;
    meshRef.current.visible = hasHand;
    if (!hasHand) return;

    const action = actionStateRef.current;
    meshRef.current.position.set(
      action.pointerNdc.x * 4.2,
      action.pointerNdc.y * 2.8,
      0.8
    );
    const s = action.pointerActive ? 1.25 : 0.7;
    meshRef.current.scale.setScalar(s);
  });

  return (
    <mesh ref={meshRef} visible={false}>
      <ringGeometry args={[0.08, 0.125, 24]} />
      <meshBasicMaterial color="#00D9FF" transparent opacity={0.85} side={THREE.DoubleSide} />
    </mesh>
  );
};

function getBgColor(preset: BackgroundPreset): string {
  switch (preset) {
    case 'deep-nebula':
      return '#0B1021';
    case 'grid-horizon':
      return '#080C17';
    default:
      return '#070A12';
  }
}

function getDpr(quality: GraphicsQuality): [number, number] {
  if (quality === 'low') return [1, 1];
  if (quality === 'medium') return [1, 1.5];
  return [1, 2];
}

export const VisualCanvasHost: React.FC<VisualCanvasHostProps> = ({
  mode,
  trackingRef,
  actionStateRef,
  settings,
}) => {
  if (mode === 'drawing-studio') {
    return (
      <VirtualDrawingStudio
        trackingRef={trackingRef}
        actionStateRef={actionStateRef}
        intensity={settings.visualIntensity}
      />
    );
  }

  const bg = getBgColor(settings.backgroundPreset);
  const dpr = getDpr(settings.graphicsQuality);

  return (
    <div className="relative h-full w-full" style={{ backgroundColor: bg }}>
      <Canvas
        camera={{ position: [0, 0, 6.8], fov: 50 }}
        dpr={dpr}
        gl={{
          antialias: settings.graphicsQuality !== 'low',
          powerPreference: 'high-performance',
          alpha: false,
        }}
      >
        <color attach="background" args={[bg]} />

        {settings.backgroundPreset === 'deep-nebula' && mode !== 'fluid-simulation' && (
          <Stars radius={45} depth={25} count={1400} factor={2.5} saturation={0} fade />
        )}
        {settings.backgroundPreset === 'grid-horizon' && mode !== 'fluid-simulation' && (
          <gridHelper
            args={[24, 24, '#168BFF', '#111B2B']}
            position={[0, -3.2, 0]}
          />
        )}

        {mode === 'particle-universe' && (
          <ParticleUniverseEffect
            trackingRef={trackingRef}
            actionStateRef={actionStateRef}
            density={settings.particleDensity}
            speed={settings.animationSpeed}
            intensity={settings.visualIntensity}
            quality={settings.particleQuality}
          />
        )}

        {mode === 'galaxy-simulation' && (
          <GalaxySimulationEffect
            trackingRef={trackingRef}
            actionStateRef={actionStateRef}
            density={settings.particleDensity}
            speed={settings.animationSpeed}
            intensity={settings.visualIntensity}
            quality={settings.particleQuality}
          />
        )}

        {mode === 'fluid-simulation' && (
          <FluidSimulationEffect
            trackingRef={trackingRef}
            actionStateRef={actionStateRef}
            density={settings.particleDensity}
            speed={settings.animationSpeed}
            intensity={settings.visualIntensity}
            quality={settings.graphicsQuality}
          />
        )}

        {mode === 'fireworks' && (
          <FireworksEffect
            trackingRef={trackingRef}
            actionStateRef={actionStateRef}
            density={settings.particleDensity}
            speed={settings.animationSpeed}
            intensity={settings.visualIntensity}
            quality={settings.particleQuality}
          />
        )}

        {mode === 'geometric-universe' && (
          <GeometricUniverseEffect
            trackingRef={trackingRef}
            actionStateRef={actionStateRef}
            density={settings.particleDensity}
            speed={settings.animationSpeed}
            intensity={settings.visualIntensity}
            quality={settings.graphicsQuality}
          />
        )}

        {mode === 'dna-helix' && (
          <DnaHelixEffect
            trackingRef={trackingRef}
            actionStateRef={actionStateRef}
            density={settings.particleDensity}
            speed={settings.animationSpeed}
            intensity={settings.visualIntensity}
            quality={settings.graphicsQuality}
          />
        )}

        {mode === 'energy-waves' && (
          <EnergyWavesEffect
            trackingRef={trackingRef}
            actionStateRef={actionStateRef}
            density={settings.particleDensity}
            speed={settings.animationSpeed}
            intensity={settings.visualIntensity}
            quality={settings.graphicsQuality}
          />
        )}

        {mode !== 'fluid-simulation' && (
          <>
            <CameraZoomController actionStateRef={actionStateRef} />
            <FingertipBeacon trackingRef={trackingRef} actionStateRef={actionStateRef} />
          </>
        )}
      </Canvas>
    </div>
  );
};
