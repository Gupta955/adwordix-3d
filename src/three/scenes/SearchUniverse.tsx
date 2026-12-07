'use client';

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { experience } from '@/animations/experienceStore';
import { BRAND } from '@/config/brand';
import { GLOBE_RADIUS, latLngToVec3 } from '../lib/geo';
import { arcVertex, arcFragment } from '../shaders/network';

/**
 * SCENE 02 — The search ecosystem.
 * Three tilted orbital bands carry keyword / query / ranking labels around the
 * Earth, and five search "hubs" beam data down to markets on the surface.
 */

const BANDS = [
  { tilt: new THREE.Euler(0.35, 0, 0.2), radius: 2.75, speed: 0.07, color: BRAND.blue,
    labels: ['search intent', 'long-tail keywords', 'entities', 'topical authority', 'semantic match', 'query: best crm'] },
  { tilt: new THREE.Euler(-0.5, 0, -0.35), radius: 3.2, speed: -0.05, color: BRAND.purple,
    labels: ['#1 organic', 'featured snippet', 'local pack', 'people also ask', 'top 3', 'CTR ↑'] },
  { tilt: new THREE.Euler(1.2, 0.3, 0.1), radius: 3.65, speed: 0.04, color: BRAND.cyan,
    labels: ['crawl', 'index', 'rank', 'discover', 'click', 'convert'] },
];

const HUBS = [
  { label: 'SEARCH ENGINES', pos: new THREE.Vector3(-3.0, 1.5, 0.9), targets: [[40.7, -74], [51.5, -0.1], [35.7, 139.7]] },
  { label: 'QUERIES', pos: new THREE.Vector3(3.0, 1.9, -0.4), targets: [[19.1, 72.9], [1.35, 103.8], [25.2, 55.3]] },
  { label: 'INTENT', pos: new THREE.Vector3(3.3, -1.3, 1.2), targets: [[-23.5, -46.6], [6.5, 3.4], [-33.9, 151.2]] },
  { label: 'RANKINGS', pos: new THREE.Vector3(-2.9, -1.8, -1.6), targets: [[37.8, -122.4], [52.5, 13.4], [43.7, -79.4]] },
  { label: 'DISCOVERY', pos: new THREE.Vector3(0.2, 3.1, -1.6), targets: [[12.97, 77.6], [48.9, 2.35], [55.75, 37.6]] },
] as const;

function labelTexture(text: string, color: string, hub = false) {
  const font = hub ? '600 44px "Space Grotesk", system-ui, sans-serif' : '500 34px "JetBrains Mono", ui-monospace, monospace';
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d')!;
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(text).width) + 64;
  c.width = w;
  c.height = hub ? 88 : 72;
  ctx.font = font;
  ctx.fillStyle = 'rgba(5,7,13,0.72)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  const r = 14;
  ctx.beginPath();
  ctx.roundRect(2, 2, w - 4, c.height - 4, r);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(24, c.height / 2, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 40, c.height / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { tex, aspect: w / c.height };
}

export function SearchUniverse({ globeGroup }: { globeGroup?: React.RefObject<THREE.Group | null> }) {
  const root = useRef<THREE.Group>(null!);
  const attached = useRef<THREE.Group>(null!);
  const bandRefs = useRef<(THREE.Group | null)[]>([]);
  const hubRefs = useRef<(THREE.Group | null)[]>([]);
  const spriteMats = useRef<THREE.SpriteMaterial[]>([]);
  const lineMats = useRef<THREE.Material[]>([]);

  const bandData = useMemo(
    () =>
      BANDS.map((b) => ({
        ...b,
        ring: new THREE.TorusGeometry(b.radius, 0.004, 4, 200),
        sprites: b.labels.map((l) => labelTexture(l, b.color)),
      })),
    [],
  );

  const hubData = useMemo(
    () =>
      HUBS.map((h) => {
        const beams = h.targets.map(([lat, lng]) => {
          const end = latLngToVec3(lat, lng, GLOBE_RADIUS * 1.01);
          const mid = h.pos.clone().lerp(end, 0.5).multiplyScalar(1.12);
          const curve = new THREE.QuadraticBezierCurve3(h.pos.clone(), mid, end);
          const geometry = new THREE.TubeGeometry(curve, 48, 0.006, 5, false);
          const material = new THREE.ShaderMaterial({
            vertexShader: arcVertex,
            fragmentShader: arcFragment,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            uniforms: {
              uTime: { value: 0 },
              uDraw: { value: 0 },
              uOffset: { value: Math.random() },
              uSpeed: { value: 0.35 + Math.random() * 0.2 },
              uBoost: { value: 0.6 },
              uColorA: { value: new THREE.Color(BRAND.purple) },
              uColorB: { value: new THREE.Color(BRAND.cyan) },
            },
          });
          return { geometry, material };
        });
        return { ...h, beams, sprite: labelTexture(h.label, BRAND.cyan, true) };
      }),
    [],
  );

  useEffect(
    () => () => {
      bandData.forEach((b) => (b.ring.dispose(), b.sprites.forEach((s) => s.tex.dispose())));
      hubData.forEach((h) => (h.sprite.tex.dispose(), h.beams.forEach((b) => (b.geometry.dispose(), b.material.dispose()))));
    },
    [bandData, hubData],
  );

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const s = experience.scene.search;
    const vis = THREE.MathUtils.smoothstep(s, 0.0, 0.35) * (1 - THREE.MathUtils.smoothstep(experience.scene.exit, 0.1, 0.6));
    root.current.visible = vis > 0.001;
    attached.current.visible = root.current.visible;
    if (!root.current.visible) return;
    // hubs + beams ride with the globe so beams stay locked to their markets
    if (globeGroup?.current) {
      attached.current.quaternion.copy(globeGroup.current.quaternion);
      attached.current.scale.copy(globeGroup.current.scale);
    }

    // the whole ecosystem leans with the pointer
    root.current.rotation.x = THREE.MathUtils.damp(root.current.rotation.x, experience.pointer.y * 0.2, 2.5, dt);
    root.current.rotation.z = THREE.MathUtils.damp(root.current.rotation.z, -experience.pointer.x * 0.12, 2.5, dt);

    bandRefs.current.forEach((g, i) => {
      if (!g) return;
      const band = BANDS[i];
      // scroll accelerates the orbit
      g.rotation.y += dt * band.speed * (1 + s * 2.5);
      const grow = THREE.MathUtils.smoothstep(s, i * 0.12, 0.3 + i * 0.12);
      g.scale.setScalar(0.6 + grow * 0.4);
    });
    spriteMats.current.forEach((m, i) => {
      m.opacity = vis * THREE.MathUtils.smoothstep(s, 0.05 + (i % 6) * 0.04, 0.4 + (i % 6) * 0.04);
    });
    lineMats.current.forEach((m) => (m.opacity = vis * 0.35));

    hubRefs.current.forEach((g, i) => {
      if (!g) return;
      const appear = THREE.MathUtils.smoothstep(s, 0.15 + i * 0.07, 0.45 + i * 0.07);
      g.scale.setScalar(appear * vis);
      const core = g.children[0];
      core.rotation.x = t * 0.4 + i;
      core.rotation.y = t * 0.6;
    });
    hubData.forEach((h, i) => {
      const draw = THREE.MathUtils.smoothstep(s, 0.3 + i * 0.07, 0.7 + i * 0.07);
      h.beams.forEach((b) => {
        b.material.uniforms.uTime.value = t;
        b.material.uniforms.uDraw.value = draw;
      });
    });
  });

  let spriteIndex = 0;
  return (
    <>
    <group ref={root} visible={false}>
      {bandData.map((b, i) => (
        <group key={i} rotation={b.tilt}>
          <group ref={(el) => void (bandRefs.current[i] = el)}>
            <mesh geometry={b.ring} rotation={[Math.PI / 2, 0, 0]} raycast={() => null}>
              <meshBasicMaterial
                ref={(m) => void (m && (lineMats.current[i] = m))}
                color={b.color}
                transparent
                opacity={0}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
                toneMapped={false}
              />
            </mesh>
            {b.sprites.map((sp, j) => {
              const a = (j / b.sprites.length) * Math.PI * 2;
              const idx = spriteIndex++;
              const h = 0.12;
              return (
                <sprite
                  key={j}
                  position={[Math.cos(a) * b.radius, 0, Math.sin(a) * b.radius]}
                  scale={[h * sp.aspect, h, 1]}
                  raycast={() => null}
                >
                  <spriteMaterial
                    ref={(m) => void (m && (spriteMats.current[idx] = m))}
                    map={sp.tex}
                    transparent
                    opacity={0}
                    depthWrite={false}
                    toneMapped={false}
                  />
                </sprite>
              );
            })}
          </group>
        </group>
      ))}
    </group>

    <group ref={attached} visible={false}>
      {hubData.map((h, i) => (
        <group key={h.label}>
          <group position={h.pos} ref={(el) => void (hubRefs.current[i] = el)} scale={0}>
            <mesh raycast={() => null}>
              <icosahedronGeometry args={[0.14, 1]} />
              <meshBasicMaterial color={BRAND.cyan} wireframe transparent opacity={0.7} toneMapped={false} />
            </mesh>
            <mesh raycast={() => null}>
              <sphereGeometry args={[0.045, 16, 16]} />
              <meshBasicMaterial color={BRAND.white} toneMapped={false} />
            </mesh>
            <pointLight color={BRAND.blue} intensity={2} distance={2} />
            <sprite position={[0, 0.32, 0]} scale={[0.15 * h.sprite.aspect, 0.15, 1]} raycast={() => null}>
              <spriteMaterial map={h.sprite.tex} transparent depthWrite={false} toneMapped={false} />
            </sprite>
          </group>
          {h.beams.map((b, j) => (
            <mesh key={j} geometry={b.geometry} material={b.material} raycast={() => null} />
          ))}
        </group>
      ))}
    </group>
    </>
  );
}
