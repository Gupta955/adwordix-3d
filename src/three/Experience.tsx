'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { Canvas } from '@react-three/fiber';
import { AdaptiveDpr, PerformanceMonitor } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { experience } from '@/animations/experienceStore';
import { BRAND } from '@/config/brand';
import { DigitalGlobe } from './scenes/DigitalGlobe';
import { SearchUniverse } from './scenes/SearchUniverse';
import { ParticleField } from './particles/ParticleField';
import { CameraRig } from './camera/CameraRig';

type Tier = 'high' | 'medium' | 'low';

const TIERS: Record<Tier, { dots: number; particles: number; segments: number; dpr: [number, number]; bloom: boolean }> = {
  high: { dots: 9000, particles: 7000, segments: 160, dpr: [1, 2], bloom: true },
  medium: { dots: 5000, particles: 3500, segments: 128, dpr: [1, 1.5], bloom: true },
  low: { dots: 2600, particles: 1400, segments: 96, dpr: [0.75, 1.25], bloom: false },
};

function detectTier(): Tier {
  const w = window.innerWidth;
  const cores = navigator.hardwareConcurrency ?? 4;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  if (w < 768 || (coarse && cores <= 4)) return 'low';
  if (w < 1200 || coarse || cores <= 4) return 'medium';
  return 'high';
}

export default function Experience() {
  const [tier, setTier] = useState<Tier | null>(null);
  const [bloom, setBloom] = useState(true);
  const [active, setActive] = useState(true);
  const globeRef = useRef<THREE.Group | null>(null);
  const started = useRef(false);

  useEffect(() => {
    const t = detectTier();
    experience.tier = t;
    setTier(t);
    setBloom(TIERS[t].bloom);

    // Suspend rendering when the tab is hidden or the story has scrolled away.
    const story = document.getElementById('story');
    let visible = true;
    let inView = true;
    const update = () => setActive(visible && inView);
    const onVis = () => {
      visible = document.visibilityState === 'visible';
      update();
    };
    document.addEventListener('visibilitychange', onVis);
    const io = story
      ? new IntersectionObserver(([e]) => {
          inView = e.isIntersecting;
          update();
        })
      : null;
    if (story) io!.observe(story);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      io?.disconnect();
    };
  }, []);

  /** Cinematic intro, started once the geography is ready. */
  const onReady = useCallback(() => {
    if (started.current) return;
    started.current = true;
    if (experience.reducedMotion) {
      experience.intro = 1;
    } else {
      gsap.to(experience, { intro: 1, duration: 4.2, ease: 'power2.inOut', delay: 0.15 });
    }
    document.documentElement.dataset.scene = 'ready';
  }, []);

  if (!tier) return null;
  const cfg = TIERS[tier];

  return (
    <Canvas
      className="webgl"
      frameloop={active ? 'always' : 'never'}
      dpr={cfg.dpr}
      camera={{ position: [0, 1, 12], fov: 40, near: 0.1, far: 120 }}
      gl={{ antialias: tier !== 'low', alpha: false, powerPreference: 'high-performance' }}
      onCreated={({ gl, scene, camera }) => {
        gl.setClearColor(BRAND.black);
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        scene.fog = new THREE.FogExp2(BRAND.black, 0.025);
        if (new URLSearchParams(location.search).has('debug')) Object.assign(window, { __scene: scene, __gl: gl, __camera: camera, __experience: experience });
      }}
      aria-hidden
    >
      <PerformanceMonitor
        onDecline={() => setBloom(false)}
        onIncline={() => setBloom(cfg.bloom)}
        flipflops={3}
      />
      <AdaptiveDpr pixelated={false} />
      <ambientLight intensity={0.2} />
      <directionalLight position={[-5, 4, 6]} intensity={1.2} color={BRAND.blue} />
      <pointLight position={[5, -3, 4]} intensity={6} color={BRAND.purple} distance={20} />

      <CameraRig />
      <Suspense fallback={null}>
        <DigitalGlobe dotCount={cfg.dots} segments={cfg.segments} onReady={onReady} groupRef={globeRef} />
        <SearchUniverse globeGroup={globeRef} />
      </Suspense>
      <ParticleField count={cfg.particles} />

      {bloom && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur intensity={0.85} luminanceThreshold={0.18} luminanceSmoothing={0.3} radius={0.7} />
          <Vignette eskil={false} offset={0.25} darkness={0.75} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
