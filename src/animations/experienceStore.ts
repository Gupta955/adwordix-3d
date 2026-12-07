/**
 * A tiny mutable store shared between the DOM (GSAP / ScrollTrigger / pointer)
 * and the WebGL render loop. It is deliberately NOT React state: values change
 * every frame and are read inside useFrame, so re-rendering React would be waste.
 */
export type Market = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  searches: string;
  insight: string;
};

type Listener = () => void;

export const experience = {
  /** 0 → 1 cinematic intro (particles → network → earth → type). */
  intro: 0,
  /** Scroll progress through the whole story, 0 → 1. */
  scroll: 0,
  /** Per-scene progress, each 0 → 1. */
  scene: { hero: 0, world: 0, search: 0, exit: 0 },
  /** Normalised pointer, -1 → 1. */
  pointer: { x: 0, y: 0 },
  /** X-ray strength (hover = partial, press/hold = full). */
  xray: 0,
  xrayTarget: 0,
  /** UI state mirrored into React via subscribe(). */
  hoveredMarket: null as Market | null,
  activeMarket: null as Market | null,
  hoveringInteractive: false,
  reducedMotion: false,
  tier: 'high' as 'high' | 'medium' | 'low',
};

const listeners = new Set<Listener>();
export function subscribe(fn: Listener) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
export function emit() {
  listeners.forEach((l) => l());
}

export function setHoveredMarket(m: Market | null) {
  if (experience.hoveredMarket?.id === m?.id) return;
  experience.hoveredMarket = m;
  experience.hoveringInteractive = !!m;
  emit();
}
export function setActiveMarket(m: Market | null) {
  experience.activeMarket = m;
  emit();
}
