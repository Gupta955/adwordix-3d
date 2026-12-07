'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { experience } from '@/animations/experienceStore';

/**
 * Centralised camera controller.
 * Camera position and look-at target are interpolated along a keyframe path
 * driven by scroll ("stage"), then smoothed with critically-damped easing and
 * offset by pointer parallax.
 */
type Key = { pos: [number, number, number]; look: [number, number, number]; fov: number };

const DESKTOP: Key[] = [
  { pos: [0, 0.6, 10.2], look: [-2.9, 0.1, 0], fov: 40 }, // hero: globe right of headline
  { pos: [0.4, 1.8, 8.6], look: [2.3, 0.0, 0], fov: 40 }, // 01: globe left, copy right
  { pos: [2.4, 0.5, 8.0], look: [-2.2, 0.1, 0], fov: 42 }, // 02: closer, ecosystem around globe
  { pos: [0.2, 0.15, 3.6], look: [0, 0.05, 0], fov: 50 }, // exit: dive in while the Earth dissolves (→ AI scene)
];
const MOBILE: Key[] = [
  { pos: [0, -1.0, 12.5], look: [0, -2.2, 0], fov: 50 },
  { pos: [0.3, 1.2, 12.5], look: [0, -2.4, 0], fov: 50 },
  { pos: [1.2, 0.4, 12], look: [0, -2.2, 0], fov: 52 },
  { pos: [0.2, 0.1, 3.8], look: [0, 0.05, 0], fov: 58 },
];

const v = (a: [number, number, number]) => new THREE.Vector3(...a);

export function CameraRig() {
  const { camera, size } = useThree();
  const mobile = size.width < 768;
  const keys = useMemo(() => (mobile ? MOBILE : DESKTOP).map((k) => ({ pos: v(k.pos), look: v(k.look), fov: k.fov })), [mobile]);
  const goalPos = useMemo(() => new THREE.Vector3(), []);
  const goalLook = useMemo(() => new THREE.Vector3(), []);
  const look = useMemo(() => keys[0].look.clone(), [keys]);
  const intro = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, dt) => {
    const stage = THREE.MathUtils.clamp(experience.scroll * (keys.length - 1), 0, keys.length - 1);
    const i = Math.min(Math.floor(stage), keys.length - 2);
    const f = THREE.MathUtils.smootherstep(stage - i, 0, 1);
    const a = keys[i];
    const b = keys[i + 1];
    goalPos.lerpVectors(a.pos, b.pos, f);
    goalLook.lerpVectors(a.look, b.look, f);
    const fov = THREE.MathUtils.lerp(a.fov, b.fov, f);

    // intro: start further back and drift in as the Earth emerges
    const k = 1 - THREE.MathUtils.smoothstep(experience.intro, 0.1, 1);
    intro.set(0, 0.4 * k, 4 * k);
    goalPos.add(intro);

    // mouse parallax (disabled for reduced motion)
    if (!experience.reducedMotion) {
      const p = mobile ? 0.15 : 0.45;
      goalPos.x += experience.pointer.x * p;
      goalPos.y += experience.pointer.y * p * 0.6;
    }

    const lambda = experience.reducedMotion ? 20 : 3.2;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, goalPos.x, lambda, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, goalPos.y, lambda, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, goalPos.z, lambda, dt);
    look.x = THREE.MathUtils.damp(look.x, goalLook.x, lambda, dt);
    look.y = THREE.MathUtils.damp(look.y, goalLook.y, lambda, dt);
    look.z = THREE.MathUtils.damp(look.z, goalLook.z, lambda, dt);
    camera.lookAt(look);
    const cam = camera as THREE.PerspectiveCamera;
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = THREE.MathUtils.damp(cam.fov, fov, lambda, dt);
      cam.updateProjectionMatrix();
    }
    void state;
  });

  return null;
}
