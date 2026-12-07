'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { experience } from '@/animations/experienceStore';
import { BRAND } from '@/config/brand';
import { particlesVertex, particlesFragment } from '../shaders/network';

/**
 * GPU particle field (single draw call). Free-floating "search signals" that
 * reorganise into orbital shells around the globe as scene 02 begins.
 */
export function ParticleField({ count }: { count: number }) {
  const { positions, shells, seeds } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const shells = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    const tilts = [new THREE.Euler(0.35, 0, 0.2), new THREE.Euler(-0.5, 0, -0.35), new THREE.Euler(1.2, 0.3, 0.1)];
    const v = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      // free field: a wide shell of space dust, denser near the globe
      const r = 3.2 + Math.pow(Math.random(), 0.6) * 22;
      v.randomDirection().multiplyScalar(r);
      positions.set([v.x, v.y * 0.7, v.z], i * 3);
      // organised: three tilted orbital bands (search-ecosystem shells)
      const band = i % 3;
      const a = Math.random() * Math.PI * 2;
      const br = 2.7 + band * 0.45 + (Math.random() - 0.5) * 0.18;
      v.set(Math.cos(a) * br, (Math.random() - 0.5) * 0.06, Math.sin(a) * br).applyEuler(tilts[band]);
      shells.set([v.x, v.y, v.z], i * 3);
      seeds[i] = Math.random();
    }
    return { positions, shells, seeds };
  }, [count]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uIntro: { value: 0 },
      uMorph: { value: 0 },
      uPointer: { value: new THREE.Vector2() },
      uPixelRatio: { value: 1 },
      uSize: { value: 3.2 },
      uBlue: { value: new THREE.Color(BRAND.blue) },
      uPurple: { value: new THREE.Color(BRAND.purple) },
      uCyan: { value: new THREE.Color(BRAND.cyan) },
    }),
    [],
  );

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: particlesVertex,
        fragmentShader: particlesFragment,
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [uniforms],
  );
  useEffect(() => () => material.dispose(), [material]);

  useFrame((state, dt) => {
    uniforms.uTime.value = state.clock.elapsedTime;
    uniforms.uIntro.value = THREE.MathUtils.smoothstep(experience.intro, 0.0, 0.45);
    // morph a portion of the field into shells during scene 02
    uniforms.uMorph.value = THREE.MathUtils.damp(uniforms.uMorph.value, experience.scene.search * 0.85, 4, dt);
    uniforms.uPointer.value.set(experience.pointer.x, experience.pointer.y);
    uniforms.uPixelRatio.value = state.gl.getPixelRatio();
  });

  return (
    <points raycast={() => null} frustumCulled={false} material={material}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aShell" args={[shells, 3]} />
        <bufferAttribute attach="attributes-aSeed" args={[seeds, 1]} />
      </bufferGeometry>
    </points>
  );
}
