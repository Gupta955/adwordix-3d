# Adwordix — Immersive 3D Prototype (Phase 2)

Next.js 15 · React 19 · TypeScript · Three.js · React Three Fiber · Drei · GSAP ScrollTrigger · Lenis · custom GLSL.

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
```

## What this prototype covers (Phase 2 checklist)

| Requirement | Where |
|---|---|
| Full-screen real 3D globe, Natural Earth geography (land mask built at runtime from `world-atlas`) | `src/three/scenes/DigitalGlobe.tsx`, `src/three/lib/landMask.ts` |
| Mouse X-ray: shader radial reveal on the sphere in object space (hidden grid, data streams, circuits, illuminated nodes); hold to scan deeper | `src/three/shaders/globe.ts`, `dotsVertex` in `shaders/network.ts` |
| Atmosphere + fresnel glow, scroll scan band, region highlight, noise dissolve | `src/three/shaders/globe.ts` |
| Animated network arcs between 13 markets, with data pulses | `DigitalGlobe.tsx`, `arcFragment` |
| Hover a market → info card; click/tap → globe rotates to it and the region is highlighted | `DigitalGlobe.tsx`, `src/components/ui/Cursor.tsx` |
| GPU particle field (one draw call) that turns into orbital shells on scroll, with pointer repulsion | `src/three/particles/ParticleField.tsx` |
| Scroll-driven camera with keyframes, damping, mouse parallax and a separate mobile path | `src/three/camera/CameraRig.tsx` |
| Scene 01 (digital world) → Scene 02 (search ecosystem: orbit bands, keyword labels, 5 hubs beaming to markets) → dissolve into Scene 03 | `SearchUniverse.tsx`, `StoryController.tsx` |
| Cinematic intro: particles → network → Earth dissolves in → headline → CTAs | `Experience.tsx` (`onReady`), `StoryController.tsx` |
| Custom cursor (scan, target and link states) | `Cursor.tsx` |
| Performance: Three.js loaded with dynamic import (no SSR), device tiers, `PerformanceMonitor` drops bloom, `AdaptiveDpr`, rendering paused when the tab is hidden or the story is off-screen | `Experience.tsx`, `ExperienceLoader.tsx` |
| WebGL fallback (also forced with `?nowebgl`), reduced-motion support | `ExperienceLoader.tsx`, `globals.css` |
| SEO: all copy is server-rendered HTML, semantic headings, metadata, Organization JSON-LD, robots and sitemap | `src/app/*` |

`?debug` exposes `__scene`, `__camera` and `__experience` on `window` for inspection.

## Next phases
3. AI neural-network, keyword universe, growth analytics and ecosystem scenes.
4–6. Full route map, forms with a real backend, and per-page schema.
7. Cross-browser, Lighthouse and real-GPU profiling.

## Deploy on Vercel
Import this repo at vercel.com/new — Next.js is auto-detected, no settings needed.
Optional env var: `NEXT_PUBLIC_SITE_URL` (production domain, used for canonical URLs and the sitemap).
