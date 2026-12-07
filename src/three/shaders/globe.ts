import { simplexNoise } from './noise.glsl';

/**
 * Earth surface shader.
 *  - Dark atmospheric oceans, illuminated continents, glowing coastlines
 *  - Radial X-ray reveal driven by the pointer's hit point on the sphere
 *    (object space, so it rides with the rotating globe — not a flat overlay)
 *  - Latitude scan band driven by scroll
 *  - Region highlight for the clicked market
 *  - Noise dissolve for the intro "emerge from darkness"
 */
export const globeVertex = /* glsl */ `
varying vec2 vUv;
varying vec3 vPos;
varying vec3 vNormalW;
varying vec3 vViewDir;
void main(){
  vUv = uv;
  vPos = position;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vViewDir = normalize(cameraPosition - world.xyz);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const globeFragment = /* glsl */ `
uniform sampler2D uLand;
uniform float uTime;
uniform vec3 uMouse;        // object-space hit point
uniform float uXray;        // 0..1 strength
uniform float uXrayRadius;
uniform float uIntro;       // 0..1 dissolve-in
uniform float uScan;        // 0..1 scroll-driven scan band
uniform vec3 uHighlight;    // object-space market position
uniform float uHighlightAmt;
uniform vec3 uLightDir;
uniform vec3 uBlue;
uniform vec3 uPurple;
uniform vec3 uCyan;
uniform vec2 uTexel;

varying vec2 vUv;
varying vec3 vPos;
varying vec3 vNormalW;
varying vec3 vViewDir;

${simplexNoise}

float gridLine(float v, float density, float width){
  float f = abs(fract(v * density) - 0.5);
  float w = fwidth(v * density) * width;
  return 1.0 - smoothstep(0.0, w, f - (0.5 - w));
}

void main(){
  vec3 n = normalize(vNormalW);
  vec3 p = normalize(vPos);

  // ---- intro dissolve --------------------------------------------------
  float dn = (snoise(p * 3.2) * 0.6 + snoise(p * 16.0) * 0.4) * 0.5 + 0.5;
  float threshold = uIntro * 1.3 - 0.15;
  if (dn > threshold) discard;
  float dissolveEdge = 1.0 - smoothstep(0.0, 0.035, threshold - dn);

  // ---- geography -------------------------------------------------------
  float land = texture2D(uLand, vUv).r;
  float lx = texture2D(uLand, vUv + vec2(uTexel.x * 1.5, 0.0)).r;
  float ly = texture2D(uLand, vUv + vec2(0.0, uTexel.y * 1.5)).r;
  float coast = clamp(abs(land - lx) + abs(land - ly), 0.0, 1.0);

  float lat = asin(clamp(p.y, -1.0, 1.0));
  float lng = atan(p.z, -p.x);

  // ---- lighting ----------------------------------------------------------
  float diff = max(dot(n, normalize(uLightDir)), 0.0);
  float fres = pow(1.0 - max(dot(n, vViewDir), 0.0), 3.8);

  // Oceans: deep navy with slow-moving depth noise.
  float depth = snoise(p * 4.0 + vec3(0.0, uTime * 0.02, 0.0)) * 0.5 + 0.5;
  vec3 ocean = mix(vec3(0.002, 0.004, 0.012), vec3(0.006, 0.016, 0.04), depth * 0.45 + diff * 0.55);

  // Continents: illuminated, with a micro hex texture and day/night falloff.
  float micro = snoise(p * 60.0) * 0.5 + 0.5;
  vec3 landCol = mix(vec3(0.01, 0.025, 0.055), mix(uBlue, uPurple, 0.3) * 0.16, 0.25 + diff * 0.75);
  landCol += micro * 0.008;
  vec3 col = mix(ocean, landCol, land);
  col += uCyan * coast * (0.22 + diff * 0.35);

  // Faint permanent graticule.
  float grat = max(gridLine(lat / 3.14159, 9.0, 1.0), gridLine(lng / 6.28318, 18.0, 1.0));
  col += uBlue * grat * 0.035;

  // ---- X-ray reveal (radial, on the sphere) ------------------------------
  float d = distance(p * 2.0, uMouse);
  float r = uXrayRadius;
  float reveal = (1.0 - smoothstep(r * 0.45, r, d)) * uXray;
  float ring = (1.0 - smoothstep(0.0, 0.035, abs(d - r * (0.92 + 0.05 * sin(uTime * 4.0))))) * uXray;

  // Hidden layers: dense grid, data streams along meridians, circuit noise.
  float fineGrid = max(gridLine(lat / 3.14159, 72.0, 1.2), gridLine(lng / 6.28318, 144.0, 1.2));
  float stream = smoothstep(0.92, 1.0, fract(lat * 6.0 - uTime * 0.9 + floor(lng * 22.0) * 0.37))
               * gridLine(lng / 6.28318, 44.0, 2.5);
  float circuit = step(0.62, snoise(p * 26.0)) * land;
  float pulse = 0.5 + 0.5 * sin(uTime * 3.0 - d * 18.0);

  vec3 xray = vec3(0.0);
  xray += uCyan * fineGrid * 0.55;
  xray += uBlue * stream * 1.6;
  xray += mix(uPurple, uCyan, pulse) * circuit * 0.55;
  xray += uCyan * coast * 1.4;
  vec3 hidden = mix(col * 0.3, vec3(0.0, 0.015, 0.03), 0.5) + xray * 0.8;
  col = mix(col, hidden, reveal);
  col += uCyan * ring * 0.9;

  // ---- scroll scan band ------------------------------------------------
  float scanY = mix(1.1, -1.1, fract(uScan));
  float band = (1.0 - smoothstep(0.0, 0.05, abs(p.y - scanY))) * step(0.001, uScan) * step(uScan, 0.999);
  col += uCyan * band * (0.25 + land * 0.5);

  // ---- region highlight --------------------------------------------------
  float hd = distance(p * 2.0, uHighlight);
  float region = (1.0 - smoothstep(0.15, 0.75, hd)) * uHighlightAmt;
  float regionRing = (1.0 - smoothstep(0.0, 0.025, abs(hd - fract(uTime * 0.5) * 0.75))) * uHighlightAmt;
  col += uPurple * region * (0.25 + land * 0.5);
  col += uPurple * regionRing * 0.8;

  // ---- rim + intro edge -------------------------------------------------
  col += mix(uBlue, uPurple, 0.3 + 0.3 * p.y) * fres * 0.5;
  col += uCyan * dissolveEdge * 1.5;

  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`;

/** Outer atmosphere: back-face fresnel shell with a blue → purple gradient. */
export const atmosphereVertex = /* glsl */ `
varying vec3 vNormalV;
varying vec3 vPosV;
varying float vY;
void main(){
  vNormalV = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vPosV = mv.xyz;
  vY = normalize(position).y;
  gl_Position = projectionMatrix * mv;
}
`;

export const atmosphereFragment = /* glsl */ `
uniform vec3 uBlue;
uniform vec3 uPurple;
uniform float uIntensity;
varying vec3 vNormalV;
varying vec3 vPosV;
varying float vY;
void main(){
  // Rendered on the back faces: strongest just outside the planet's limb.
  vec3 viewDir = normalize(-vPosV);
  // x = 0 at the shell silhouette, ~0.5 at the planet limb (globe occludes the rest).
  float x = -dot(normalize(vNormalV), viewDir);
  float glow = pow(smoothstep(0.0, 0.55, x), 2.2);
  vec3 col = mix(uBlue, uPurple, smoothstep(-0.6, 0.9, vY));
  gl_FragColor = vec4(col * glow * uIntensity, glow * uIntensity);
}
`;
