'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { experience, setActiveMarket, setHoveredMarket, subscribe, type Market } from '@/animations/experienceStore';
import { MARKETS, ROUTES } from '@/config/markets';
import { BRAND } from '@/config/brand';
import { GLOBE_RADIUS, arcCurve, latLngToVec3 } from '../lib/geo';
import { loadLand, type LandData } from '../lib/landMask';
import { globeVertex, globeFragment, atmosphereVertex, atmosphereFragment } from '../shaders/globe';
import { arcVertex, arcFragment, dotsVertex, dotsFragment } from '../shaders/network';

const damp = THREE.MathUtils.damp;

type Props = { dotCount: number; segments: number; onReady?: () => void; groupRef?: React.RefObject<THREE.Group | null> };

export function DigitalGlobe({ dotCount, segments, onReady, groupRef }: Props) {
  const group = useRef<THREE.Group>(null!);
  const spin = useRef({ value: 2.2, tiltX: 0, tiltY: 0 });
  const [land, setLand] = useState<LandData | null>(null);
  const { gl } = useThree();

  useEffect(() => {
    let alive = true;
    loadLand(dotCount).then((d) => {
      if (!alive) return;
      d.texture.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
      setLand(d);
      onReady?.();
    });
    return () => {
      alive = false;
    };
  }, [dotCount, gl, onReady]);

  // ---------- shared uniforms ----------
  const mouseLocal = useMemo(() => new THREE.Vector3(0, 0, 10), []);
  const highlight = useMemo(() => new THREE.Vector3(0, 0, 10), []);
  const globeUniforms = useMemo(
    () => ({
      uLand: { value: null as THREE.Texture | null },
      uTime: { value: 0 },
      uMouse: { value: mouseLocal },
      uXray: { value: 0 },
      uXrayRadius: { value: 0.75 },
      uIntro: { value: 0 },
      uScan: { value: 0 },
      uHighlight: { value: highlight },
      uHighlightAmt: { value: 0 },
      uLightDir: { value: new THREE.Vector3(-0.6, 0.5, 1.0) },
      uBlue: { value: new THREE.Color(BRAND.blue) },
      uPurple: { value: new THREE.Color(BRAND.purple) },
      uCyan: { value: new THREE.Color(BRAND.cyan) },
      uTexel: { value: new THREE.Vector2(1 / 2048, 1 / 1024) },
    }),
    [mouseLocal, highlight],
  );
  const atmosphereUniforms = useMemo(
    () => ({
      uBlue: { value: new THREE.Color(BRAND.blue) },
      uPurple: { value: new THREE.Color(BRAND.purple) },
      uIntensity: { value: 0 },
    }),
    [],
  );
  const dotsUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSize: { value: 2.6 },
      uIntro: { value: 0 },
      uMouse: { value: mouseLocal },
      uXray: { value: 0 },
      uPixelRatio: { value: 1 },
      uBlue: { value: new THREE.Color(BRAND.blue) },
      uCyan: { value: new THREE.Color(BRAND.cyan) },
    }),
    [mouseLocal],
  );

  // Materials are created imperatively so the render loop mutates the exact
  // uniform objects the GPU program reads.
  const globeMat = useMemo(
    () => new THREE.ShaderMaterial({ vertexShader: globeVertex, fragmentShader: globeFragment, uniforms: globeUniforms }),
    [globeUniforms],
  );
  const atmosphereMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: atmosphereVertex,
        fragmentShader: atmosphereFragment,
        uniforms: atmosphereUniforms,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [atmosphereUniforms],
  );
  const dotsMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: dotsVertex,
        fragmentShader: dotsFragment,
        uniforms: dotsUniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [dotsUniforms],
  );
  useEffect(() => () => (globeMat.dispose(), atmosphereMat.dispose(), dotsMat.dispose()), [globeMat, atmosphereMat, dotsMat]);

  useEffect(() => {
    if (land) globeUniforms.uLand.value = land.texture;
  }, [land, globeUniforms]);

  // ---------- arcs ----------
  const arcs = useMemo(() => {
    const byId = Object.fromEntries(MARKETS.map((m) => [m.id, m]));
    return ROUTES.map(([a, b], i) => {
      const A = latLngToVec3(byId[a].lat, byId[a].lng, GLOBE_RADIUS * 1.005);
      const B = latLngToVec3(byId[b].lat, byId[b].lng, GLOBE_RADIUS * 1.005);
      const geometry = new THREE.TubeGeometry(arcCurve(A, B), 96, 0.0075, 6, false);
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
          uSpeed: { value: 0.18 + Math.random() * 0.2 },
          uBoost: { value: 0 },
          uColorA: { value: new THREE.Color(i % 2 ? BRAND.blue : BRAND.cyan) },
          uColorB: { value: new THREE.Color(BRAND.purple) },
        },
      });
      return { geometry, material, from: a, to: b, index: i };
    });
  }, []);
  useEffect(() => () => arcs.forEach((a) => (a.geometry.dispose(), a.material.dispose())), [arcs]);

  // ---------- markers ----------
  const markers = useMemo(
    () =>
      MARKETS.map((m) => {
        const pos = latLngToVec3(m.lat, m.lng, GLOBE_RADIUS * 1.01);
        const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), pos.clone().normalize());
        return { market: m, pos, quat };
      }),
    [],
  );
  const markerRefs = useRef<(THREE.Group | null)[]>([]);
  const pressed = useRef<{ x: number; y: number } | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  useEffect(
    () =>
      subscribe(() => {
        setHoveredId(experience.hoveredMarket?.id ?? null);
        setActiveId(experience.activeMarket?.id ?? null);
      }),
    [],
  );

  // ---------- pointer → X-ray ----------
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const target = useMemo(() => new THREE.Vector3(0, 0, 10), []);
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation(); // markers on the far side must not receive hover
    tmp.copy(e.point);
    group.current.worldToLocal(tmp);
    tmp.setLength(GLOBE_RADIUS);
    // Snap immediately on first contact, otherwise ease (done in useFrame).
    if (experience.xrayTarget === 0) mouseLocal.copy(tmp);
    target.copy(tmp);
    experience.xrayTarget = Math.max(experience.xrayTarget, e.pointerType === 'touch' ? 1 : 0.75);
  };
  const onDown = (e: ThreeEvent<PointerEvent>) => {
    onMove(e);
    experience.xrayTarget = 1;
    pressed.current = { x: e.nativeEvent.clientX, y: e.nativeEvent.clientY };
  };
  const onUp = (e: ThreeEvent<PointerEvent>) => {
    experience.xrayTarget = e.pointerType === 'touch' ? 0 : 0.75;
    const p = pressed.current;
    pressed.current = null;
    if (!p || Math.hypot(e.nativeEvent.clientX - p.x, e.nativeEvent.clientY - p.y) > 8) return;
    // A click/tap selects the nearest market to the hit point on the sphere
    // (works identically for mouse and touch, no tiny hit targets needed).
    tmp.copy(e.point);
    group.current.worldToLocal(tmp);
    let best: Market | null = null;
    let bestD = 0.16;
    for (const m of markers) {
      const d = m.pos.distanceTo(tmp);
      if (d < bestD) (bestD = d), (best = m.market);
    }
    if (best) selectMarket(best);
  };
  const onLeave = () => {
    experience.xrayTarget = 0;
  };

  const selectMarket = (m: Market) => {
    setActiveMarket(experience.activeMarket?.id === m.id ? null : m);
  };

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const g = group.current;
    if (!g) return;
    const intro = experience.intro;
    const { world, search, exit } = experience.scene;
    // scene transition: the Earth dissolves into the network as we dive in
    const dissolve = 1 - THREE.MathUtils.smoothstep(exit, 0.3, 0.95);
    const rm = experience.reducedMotion;

    // --- rotation: auto spin + pointer parallax + scroll, or focus on a market
    const s = spin.current;
    const active = experience.activeMarket;
    if (active) {
      const p = latLngToVec3(active.lat, active.lng);
      let goal = -Math.atan2(p.x, p.z);
      // unwrap to the closest equivalent angle
      goal += Math.round((s.value - goal) / (Math.PI * 2)) * Math.PI * 2;
      s.value = damp(s.value, goal, 2.5, dt);
    } else if (!rm) {
      s.value += dt * (0.06 + world * 0.04) * (experience.xrayTarget > 0 ? 0.25 : 1);
    }
    s.tiltX = damp(s.tiltX, experience.pointer.y * 0.18 + 0.12 - search * 0.15, 3, dt);
    s.tiltY = damp(s.tiltY, experience.pointer.x * 0.35, 3, dt);
    g.rotation.set(s.tiltX, s.value + s.tiltY + experience.scroll * 1.6, 0);

    // --- emerge from darkness
    const scale = 0.82 + 0.18 * THREE.MathUtils.smoothstep(intro, 0.25, 0.85);
    g.scale.setScalar(scale);

    // --- x-ray easing
    experience.xray = damp(experience.xray, experience.xrayTarget, 6, dt);
    mouseLocal.lerp(target, 1 - Math.exp(-14 * dt));

    const gu = globeUniforms;
    gu.uTime.value = t;
    gu.uXray.value = experience.xray;
    gu.uXrayRadius.value = 0.55 + experience.xray * 0.3;
    gu.uIntro.value = THREE.MathUtils.smoothstep(intro, 0.2, 0.75) * dissolve;
    gu.uScan.value = search > 0.02 && search < 0.98 && exit < 0.05 ? (t * 0.18) % 1 : 0;
    gu.uHighlightAmt.value = damp(gu.uHighlightAmt.value, active ? 1 : 0, 4, dt);
    if (active) latLngToVec3(active.lat, active.lng, GLOBE_RADIUS, highlight);

    atmosphereUniforms.uIntensity.value = THREE.MathUtils.smoothstep(intro, 0.3, 0.9) * (0.7 + search * 0.25) * dissolve;

    dotsUniforms.uTime.value = t;
    dotsUniforms.uIntro.value = THREE.MathUtils.smoothstep(intro, 0.35, 1) * (1 - THREE.MathUtils.smoothstep(exit, 0.5, 1));
    dotsUniforms.uXray.value = Math.max(experience.xray, 0.15);
    dotsUniforms.uPixelRatio.value = state.gl.getPixelRatio();

    // --- arcs: half the network forms during the intro, the rest is drawn by scene 01
    const hovered = experience.hoveredMarket?.id;
    for (const a of arcs) {
      const u = a.material.uniforms;
      u.uTime.value = t;
      const stagger = (a.index / arcs.length) * 0.6;
      const introDraw = a.index < 7 ? THREE.MathUtils.smoothstep(intro, 0.15 + a.index * 0.03, 0.55 + a.index * 0.03) : 0;
      const sceneDraw = THREE.MathUtils.clamp((world - stagger) / 0.35, 0, 1);
      u.uDraw.value = Math.max(introDraw, sceneDraw, search > 0 ? 1 : 0) * dissolve;
      const emphasis = hovered && (a.from === hovered || a.to === hovered) ? 1.5 : 0;
      u.uBoost.value = damp(u.uBoost.value, emphasis + world * 0.4, 5, dt);
    }

    // --- markers pulse
    markerRefs.current.forEach((m, i) => {
      if (!m) return;
      const id = markers[i].market.id;
      const on = id === hovered || id === active?.id;
      const ring = m.children[1] as THREE.Mesh;
      const k = (t * 0.8 + i * 0.13) % 1;
      ring.scale.setScalar(1 + k * (on ? 3.2 : 2));
      (ring.material as THREE.MeshBasicMaterial).opacity = (1 - k) * (on ? 0.9 : 0.45) * THREE.MathUtils.smoothstep(intro, 0.5, 1) * dissolve;
      m.visible = dissolve > 0.05;
      const core = m.children[0] as THREE.Mesh;
      core.scale.setScalar(damp(core.scale.x, on ? 1.8 : 1, 8, dt));
    });
  });

  return (
    <group
      ref={(el) => {
        group.current = el!;
        if (groupRef) groupRef.current = el;
      }}
    >
      {/* Surface */}
      <mesh
        material={globeMat}
        visible={!!land}
        onPointerMove={onMove}
        onPointerDown={onDown}
        onPointerUp={onUp}
        onPointerLeave={onLeave}
        onPointerOut={onLeave}
      >
        <sphereGeometry args={[GLOBE_RADIUS, segments, segments / 2]} />
      </mesh>

      {/* Atmosphere (back-face fresnel shell) */}
      <mesh scale={1.16} raycast={() => null} material={atmosphereMat}>
        <sphereGeometry args={[GLOBE_RADIUS, 64, 32]} />
      </mesh>

      {/* Land nodes */}
      {land && (
        <points raycast={() => null} material={dotsMat}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[land.dots, 3]} />
            <bufferAttribute attach="attributes-aSeed" args={[land.seeds, 1]} />
          </bufferGeometry>
        </points>
      )}

      {/* Data arcs */}
      {arcs.map((a) => (
        <mesh key={a.index} geometry={a.geometry} material={a.material} raycast={() => null} />
      ))}

      {/* Market markers */}
      {markers.map(({ market, pos, quat }, i) => {
        const on = market.id === hoveredId || market.id === activeId;
        return (
          <group
            key={market.id}
            position={pos}
            quaternion={quat}
            ref={(el) => {
              markerRefs.current[i] = el;
            }}
          >
            <mesh>
              <sphereGeometry args={[0.022, 12, 12]} />
              <meshBasicMaterial color={on ? BRAND.white : BRAND.cyan} toneMapped={false} />
            </mesh>
            <mesh raycast={() => null}>
              <ringGeometry args={[0.03, 0.038, 32]} />
              <meshBasicMaterial color={BRAND.cyan} transparent depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
            </mesh>
            {/* generous invisible hit area */}
            <mesh
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredMarket(market);
              }}
              onPointerOut={() => setHoveredMarket(null)}
            >
              <sphereGeometry args={[0.09, 8, 8]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
