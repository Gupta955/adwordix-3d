/** Data-flow arc shader: tube uv.x runs along the arc. Pulses travel A → B. */
export const arcVertex = /* glsl */ `
varying vec2 vUv;
void main(){
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;
export const arcFragment = /* glsl */ `
uniform float uTime;
uniform float uDraw;     // 0..1 draw-on progress
uniform float uOffset;
uniform float uSpeed;
uniform float uBoost;    // hover / scene emphasis
uniform vec3 uColorA;
uniform vec3 uColorB;
varying vec2 vUv;
void main(){
  float t = vUv.x;
  if (t > uDraw) discard;
  float head = fract(uTime * uSpeed + uOffset);
  float trail = smoothstep(head - 0.22, head, t) * (1.0 - smoothstep(head, head + 0.015, t));
  float base = 0.16 + 0.1 * uBoost;
  float tip = 1.0 - smoothstep(0.0, 0.03, uDraw - t);   // bright growing tip while drawing
  vec3 col = mix(uColorA, uColorB, t);
  float a = base + trail * (1.4 + uBoost) + tip * step(uDraw, 0.999) * 1.5;
  // fade the ends into the surface
  a *= smoothstep(0.0, 0.04, t) * (1.0 - smoothstep(0.96, 1.0, t));
  gl_FragColor = vec4(col * a, a);
}
`;

/** Land node points: twinkle, intro reveal and pointer illumination. */
export const dotsVertex = /* glsl */ `
attribute float aSeed;
uniform float uTime;
uniform float uSize;
uniform float uIntro;
uniform vec3 uMouse;
uniform float uXray;
uniform float uPixelRatio;
varying float vGlow;
varying float vAlpha;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float d = distance(position, uMouse);
  float near = (1.0 - smoothstep(0.0, 0.55, d)) * uXray;
  float tw = 0.55 + 0.45 * sin(uTime * (0.6 + aSeed * 1.6) + aSeed * 40.0);
  vGlow = near;
  vAlpha = smoothstep(aSeed * 0.6, aSeed * 0.6 + 0.4, uIntro) * (0.35 + tw * 0.4 + near);
  // hide nodes on the far hemisphere
  vec3 nView = normalize(normalMatrix * normalize(position));
  vAlpha *= smoothstep(-0.05, 0.25, dot(nView, normalize(-mv.xyz)));
  gl_PointSize = uSize * uPixelRatio * (1.0 + near * 1.8) * (6.0 / -mv.z);
  gl_Position = projectionMatrix * mv;
}
`;
export const dotsFragment = /* glsl */ `
uniform vec3 uBlue;
uniform vec3 uCyan;
varying float vGlow;
varying float vAlpha;
void main(){
  vec2 c = gl_PointCoord - 0.5;
  float r = length(c);
  float disc = 1.0 - smoothstep(0.32, 0.5, r);
  vec3 col = mix(uBlue, uCyan, vGlow) * (1.0 + vGlow * 1.5);
  gl_FragColor = vec4(col * disc * vAlpha, disc * vAlpha);
}
`;

/**
 * Ambient particle field. Positions are animated entirely on the GPU:
 * a slow orbital drift, a scroll-driven "vortex" that pulls particles into
 * shells around the globe, and pointer repulsion.
 */
export const particlesVertex = /* glsl */ `
attribute float aSeed;
attribute vec3 aShell;    // target position on a search-ecosystem shell
uniform float uTime;
uniform float uIntro;
uniform float uMorph;     // 0 = free field, 1 = organised shells
uniform vec2 uPointer;
uniform float uPixelRatio;
uniform float uSize;
varying float vAlpha;
varying float vMix;
mat2 rot(float a){ float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
void main(){
  vec3 p = position;
  p.xz *= rot(uTime * 0.015 * (0.4 + aSeed));
  p.y += sin(uTime * 0.3 + aSeed * 20.0) * 0.15;

  vec3 s = aShell;
  s.xz *= rot(uTime * (0.05 + aSeed * 0.08));
  // ~55% of the field is recruited into the shells, staggered by seed
  float m = smoothstep(aSeed * 0.4, aSeed * 0.4 + 0.6, uMorph) * step(aSeed, 0.55);
  vec3 pos = mix(p, s, m);

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  // pointer repulsion in view space
  vec4 clip = projectionMatrix * mv;
  vec2 ndc = clip.xy / clip.w;
  vec2 dir = ndc - uPointer;
  float push = (1.0 - smoothstep(0.0, 0.25, length(dir))) * 0.35;
  mv.xy += normalize(dir + 1e-4) * push;

  vAlpha = smoothstep(aSeed * 0.5, aSeed * 0.5 + 0.5, uIntro) * (0.35 + aSeed * 0.65);
  vMix = aSeed;
  gl_PointSize = uSize * uPixelRatio * (0.4 + aSeed) * (8.0 / -mv.z);
  gl_Position = projectionMatrix * mv;
}
`;
export const particlesFragment = /* glsl */ `
uniform vec3 uBlue;
uniform vec3 uPurple;
uniform vec3 uCyan;
varying float vAlpha;
varying float vMix;
void main(){
  float r = length(gl_PointCoord - 0.5);
  float a = pow(1.0 - smoothstep(0.0, 0.5, r), 2.0) * vAlpha;
  vec3 col = vMix < 0.5 ? mix(uBlue, uPurple, vMix * 2.0) : mix(uPurple, uCyan, (vMix - 0.5) * 2.0);
  gl_FragColor = vec4(col * a, a);
}
`;
