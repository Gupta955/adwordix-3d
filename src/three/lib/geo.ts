import * as THREE from 'three';

export const GLOBE_RADIUS = 2;

/** Lat/lng in degrees → point on a sphere (Three.js SphereGeometry UV convention). */
export function latLngToVec3(lat: number, lng: number, r = GLOBE_RADIUS, target = new THREE.Vector3()) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  return target.set(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
}

/** Great-circle arc between two points, lifted off the surface proportionally to distance. */
export function arcCurve(a: THREE.Vector3, b: THREE.Vector3, r = GLOBE_RADIUS) {
  const angle = a.angleTo(b);
  const lift = r * (1 + 0.15 + angle * 0.28);
  const mid = a.clone().add(b).normalize().multiplyScalar(lift);
  const c1 = a.clone().lerp(mid, 0.5).normalize().multiplyScalar(lift * 0.96);
  const c2 = b.clone().lerp(mid, 0.5).normalize().multiplyScalar(lift * 0.96);
  return new THREE.CubicBezierCurve3(a.clone(), c1, c2, b.clone());
}
