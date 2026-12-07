import * as THREE from 'three';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import { latLngToVec3, GLOBE_RADIUS } from './geo';

export type LandData = {
  texture: THREE.CanvasTexture;
  /** Positions of land dots (digital nodes) on the sphere surface. */
  dots: Float32Array;
  /** Per-dot random seed used for twinkle / reveal offsets. */
  seeds: Float32Array;
};

let cache: Promise<LandData> | null = null;

/**
 * Builds an equirectangular land mask from Natural Earth (world-atlas) data on a
 * 2D canvas, so the globe has real geography without shipping a large image.
 * The same mask is sampled to place thousands of land "market" nodes.
 */
export function loadLand(dotCount: number): Promise<LandData> {
  if (cache) return cache;
  cache = (async () => {
    const res = await fetch('/data/land-50m.json');
    const topo = (await res.json()) as Topology<{ land: GeometryCollection }>;
    const land = feature(topo, topo.objects.land) as unknown as GeoJSON.FeatureCollection;

    const W = 2048;
    const H = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff';

    const px = (lng: number) => ((lng + 180) / 360) * W;
    const py = (lat: number) => ((90 - lat) / 180) * H;

    // Rings that cross the antimeridian are unwrapped into continuous longitude
    // and drawn three times (shifted by ±360°) so no stripe spans the map.
    const drawPolygon = (rings: number[][][]) => {
      for (const shift of [-360, 0, 360]) {
        ctx.beginPath();
        for (const ring of rings) {
          let prev = ring[0][0];
          let offset = 0;
          ring.forEach(([lng, lat], i) => {
            if (i) {
              const d = lng - prev;
              if (d > 180) offset -= 360;
              else if (d < -180) offset += 360;
            }
            prev = lng;
            const x = px(lng + offset + shift);
            const y = py(lat);
            if (i) ctx.lineTo(x, y);
            else ctx.moveTo(x, y);
          });
          ctx.closePath();
        }
        ctx.fill('evenodd');
      }
    };
    for (const f of land.features) {
      const g = f.geometry;
      if (g.type === 'Polygon') drawPolygon(g.coordinates as number[][][]);
      else if (g.type === 'MultiPolygon') (g.coordinates as number[][][][]).forEach(drawPolygon);
    }

    // Sample the mask on an equal-area-ish grid (Fibonacci sphere) to place dots.
    const img = ctx.getImageData(0, 0, W, H).data;
    const isLand = (lat: number, lng: number) => {
      const x = Math.min(W - 1, Math.max(0, Math.floor(px(lng))));
      const y = Math.min(H - 1, Math.max(0, Math.floor(py(lat))));
      return img[(y * W + x) * 4] > 128;
    };
    const samples = dotCount * 3.4; // ~29% of Earth is land
    const pts: number[] = [];
    const seeds: number[] = [];
    const golden = Math.PI * (3 - Math.sqrt(5));
    const v = new THREE.Vector3();
    for (let i = 0; i < samples; i++) {
      const y = 1 - (i / (samples - 1)) * 2;
      const lat = (Math.asin(y) * 180) / Math.PI;
      const lng = ((((i * golden * 180) / Math.PI) % 360) + 360) % 360 - 180;
      if (lat < -60) continue; // skip Antarctica for a cleaner read
      if (!isLand(lat, lng)) continue;
      latLngToVec3(lat, lng, GLOBE_RADIUS * 1.003, v);
      pts.push(v.x, v.y, v.z);
      seeds.push(Math.random());
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.NoColorSpace;
    texture.anisotropy = 4;
    texture.needsUpdate = true;

    return { texture, dots: new Float32Array(pts), seeds: new Float32Array(seeds) };
  })();
  return cache;
}
