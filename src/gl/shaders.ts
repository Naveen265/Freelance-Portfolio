const noise = /* glsl */ `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p){ return vnoise(p) * 0.55 + vnoise(p * 2.1) * 0.3 + vnoise(p * 4.3) * 0.15; }
float dissolveAt(vec2 uv){ return clamp(fbm(uv * vec2(9.0, 6.0)) * 0.7 + (1.0 - uv.y) * 0.3, 0.02, 0.98); }
`

/**
 * The portrait is a mosaic of the logo's chevron: it assembles on load and loosens on scroll.
 * The photo itself never moves with the pointer: that warps the face.
 */
export const portraitVertex = /* glsl */ `
attribute vec3 aCenter;
attribute vec2 aSeed;
attribute float aSide;
uniform float uBuild;
uniform float uLoose;
varying vec2 vUv;
varying float vSide;
varying float vSeed;
varying float vShade;

float ease(float t){ t = clamp(t, 0.0, 1.0); return 1.0 - pow(1.0 - t, 4.0); }
mat3 turn(float x, float y){
  float cx = cos(x), sx = sin(x), cy = cos(y), sy = sin(y);
  return mat3(cy, 0.0, -sy, sx * sy, cx, sx * cy, cx * sy, -sx, cx * cy);
}

void main(){
  vUv = uv;
  vSide = aSide;
  vSeed = aSeed.x;

  float loose = uLoose * (0.2 + 0.6 * aSeed.x);
  float delay = length(aCenter.xy - vec2(0.03, 0.12)) * 0.75 + aSeed.x * 0.22;
  float away = 1.0 - ease((uBuild - delay) / 0.6);
  float busy = max(loose, away);

  mat3 spin = turn(
    loose * (aSeed.x - 0.5) * 0.9 + away * (aSeed.x - 0.5) * 7.0,
    loose * (aSeed.y - 0.5) * 1.2 + away * (aSeed.y - 0.5) * 10.0);

  vec3 local = position - aCenter;
  local.z -= aSide * 0.022 * smoothstep(0.0, 0.10, busy);
  local *= mix(1.0, 0.97, loose) * smoothstep(1.0, 0.7, away);

  vec3 p = aCenter + spin * local;
  p.z += loose * (0.05 + 0.17 * aSeed.y) + away * (0.3 + 0.9 * aSeed.x);
  p.xy += (vec2(aSeed.y, fract(aSeed.x * 7.3)) - 0.5) * vec2(2.4, 1.5) * away;

  const vec3 LIGHT = vec3(-0.45, 0.65, 1.0);
  vShade = mix(1.0, clamp(abs(dot(spin * vec3(0.0, 0.0, 1.0), LIGHT)), 0.55, 1.4), smoothstep(0.0, 0.3, busy));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`

export const portraitFragment = /* glsl */ `
uniform sampler2D uPhoto;
uniform vec3 uEdge;
uniform float uGone;
varying vec2 vUv;
varying float vSide;
varying float vShade;
${noise}

void main(){
  vec4 photo = texture2D(uPhoto, vUv);
  if (photo.a < 0.01 || dissolveAt(vUv) < uGone) discard;
  bool plain = vSide > 0.5 || !gl_FrontFacing;
  if (plain) {
    if (photo.a < 0.5) discard;
    gl_FragColor = vec4(uEdge * min(vShade, 1.0), 1.0);
  } else {
    gl_FragColor = vec4(photo.rgb * vShade, photo.a);
  }
}`

/** The wall behind the portrait: logo chevrons that wake near the pointer and turn to face it. */
export const flockFragment = /* glsl */ `
uniform sampler2D uTrail;
uniform vec2 uPointer;
uniform vec4 uQuiet;
uniform vec4 uQuiet2;
uniform vec3 uInk;
uniform vec3 uSpark;
uniform float uAspect;
uniform float uRows;
uniform float uPixel;
uniform float uAmount;
uniform float uFrom;
uniform float uRest;   // how awake the marks stay on their own
uniform float uRipple; // seconds since the last keystroke
uniform float uSent;
varying vec2 vUv;
${noise}
void main(){
  vec2 grid = vec2(vUv.x * uAspect, vUv.y) * uRows;
  vec2 cell = floor(grid);
  vec2 centre = (cell + 0.5) / uRows;
  vec2 at = vec2(centre.x / uAspect, centre.y);
  float seed = hash(cell);

  float awake = smoothstep(0.10 + seed * 0.12, 0.62, texture2D(uTrail, at).r) * uAmount;
  awake *= smoothstep(uFrom, uFrom + 0.06, at.x);
  vec2 clear = max(uQuiet.xy - at, at - uQuiet.zw);
  awake *= smoothstep(0.0, 0.03, max(clear.x, clear.y));
  clear = max(uQuiet2.xy - at, at - uQuiet2.zw);
  awake *= smoothstep(0.0, 0.03, max(clear.x, clear.y));

  vec2 to = vec2(uPointer.x * uAspect, uPointer.y) - centre;
  float ring = exp(-pow((length(to) - uRipple * 1.9) / 0.13, 2.0)) * exp(-uRipple * 1.3) * uRest;
  float sweep = smoothstep(0.0, 0.25, uSent * 1.5 - (at.x - uFrom) - seed * 0.15);
  float arrive = smoothstep(0.0, 0.35, uAmount * 1.6 - (1.0 - at.y) * 0.5 - seed * 0.5);
  awake = max(awake, uRest * arrive * step(uFrom, at.x)) + ring * 0.3 * step(uFrom, at.x);
  awake = min(awake, 1.0);
  if (awake < 0.14) discard;

  vec2 d = normalize(mix(vec2(-1.0, 0.0), to / max(length(to), 0.02), max(smoothstep(0.0, 0.45, awake), step(0.01, uRest))) + 1e-4);
  float swing = sweep * 3.14159;
  d = mat2(cos(swing), sin(swing), -sin(swing), cos(swing)) * d;
  float size = awake * (0.8 + seed * 0.2);
  vec2 q = (grid - cell - 0.5) / size;
  vec2 p = vec2(-dot(q, d), abs(dot(q, vec2(-d.y, d.x))));

  float blur = uPixel * uRows / size;
  float arm = abs(p.x + 0.11 - p.y * 0.62) - 0.125;
  float shape = (1.0 - smoothstep(-blur, blur, arm)) * (1.0 - smoothstep(-blur, blur, p.y - 0.42));
  vec3 ink = seed > 0.86 ? uSpark : uInk;
  // Hard switch: fading orange into white would pass through pink.
  if (ring > 0.32 || sweep * uRest > 0.4) ink = uSpark;
  gl_FragColor = vec4(ink * shape, shape);
}`

/**
 * The hero's orange wall. It is tiled with the logo's arrow, and comes apart into them as it draws back to a panel
 * with an arrow's point behind the portrait, and later to the square of the key.
 */
export const wallFragment = /* glsl */ `
uniform float uAspect;
uniform float uRows;   // arrows to one unit of height
uniform float uPixel;
uniform float uTime;
uniform vec4 uBox;     // the panel: left, bottom, right, top
uniform vec2 uTip;     // height of the point, and how steeply the side runs back from it
uniform float uLevel;  // how far past its edge the wall still reaches
uniform float uBand;   // how wide the stretch of loose arrows is
uniform float uWords;  // left of this are words
uniform float uKeep;   // how strictly to keep off them
uniform float uOutline;
uniform float uLoose;
varying vec2 vUv;
${noise}
float both(float a, float b){ float k = clamp(0.5 + 0.5 * (a - b) / 0.05, 0.0, 1.0); return mix(b, a, k) + 0.05 * k * (1.0 - k); }
float panel(vec2 p){
  float side = (uBox.x + uTip.y * abs(p.y - uTip.x) - p.x) / sqrt(1.0 + uTip.y * uTip.y);
  return both(both(side, p.y - uBox.w), max(p.x - uBox.z, uBox.y - p.y));
}
void main(){
  vec2 p = (vUv * 2.0 - 1.0) * vec2(uAspect, 1.0);
  vec2 g = p * uRows;
  float fy = fract(g.y) - 0.5;
  float along = g.x - 0.66 * abs(fy);
  vec2 cell = vec2(floor(along), floor(g.y));
  float lx = along - cell.x - 0.5;
  vec2 centre = (cell + vec2(0.66, 0.5)) / uRows;
  float seed = hash(cell);
  vec2 at = centre / vec2(uAspect, 1.0) * 0.5 + 0.5;

  float d = panel(p);
  float inside = 1.0 - smoothstep(-uPixel, uPixel, d - uLevel + uBand);
  // Past the edge the arrows shrink away with distance, and breathe a little.
  float size = (uLevel - panel(centre)) / max(uBand, 0.001) - seed * 0.25;
  size += 0.07 * sin(uTime * 1.3 + seed * 6.3 + centre.x * 4.0) * uKeep * step(0.02, size);
  size = clamp(size, 0.0, 1.0) * smoothstep(0.0, 0.12, uBand);
  size *= mix(1.0, smoothstep(uWords, uWords + 0.04, at.x), uKeep);
  size = mix(size, 1.0 - uLoose * (0.12 + 0.16 * seed), inside);

  float aa = uPixel * uRows;
  float tile = 1.0;
  if (size < 0.985) {
    float m = max((abs(lx) - 0.5 * size * size) / 1.2, abs(fy) - 0.5 * size);
    tile = 1.0 - smoothstep(-aa, aa, m);
  }
  // Drawn, not built yet: every arrow gets a thin dark outline.
  float rim = max((abs(lx) - 0.41) / 1.2, abs(fy) - 0.42);
  tile *= 1.0 - (1.0 - smoothstep(0.014, 0.014 + aa * 1.5, abs(rim))) * uOutline * inside;
  tile *= step(0.02, size);
  // Nothing above the panel's top edge, where the menu is. The edge slides down into place, so nothing is half faded.
  tile *= 1.0 - smoothstep(-uPixel, uPixel, p.y - uBox.w - (1.0 - uKeep) * 0.5);
  // A few off-white ones, as in the hero. A hard switch, since a fade would pass through pink.
  vec3 ink = seed > 0.93 && size < 0.8 && inside < 0.5 ? vec3(0.961, 0.961, 0.941) : vec3(1.0, 0.302, 0.18);
  gl_FragColor = vec4(ink * tile, tile);
}`

export const trailVertex = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`

export const trailFragment = /* glsl */ `
uniform sampler2D uPrev;
uniform vec2 uFrom;
uniform vec2 uTo;
uniform float uAspect;
uniform float uRadius;
uniform float uDecay;
uniform float uTime;
varying vec2 vUv;
${noise}
void main(){
  vec2 drift = vec2(vnoise(vUv * 6.0 + uTime * 0.3), vnoise(vUv * 6.0 + 40.0 - uTime * 0.3)) - 0.5;
  float prev = texture2D(uPrev, vUv + drift * 0.0022).r * uDecay;
  vec2 a = vec2(uAspect, 1.0);
  vec2 p = vUv * a, s = uFrom * a, e = uTo * a;
  vec2 d = e - s;
  float t = clamp(dot(p - s, d) / max(dot(d, d), 1e-6), 0.0, 1.0);
  float brush = smoothstep(uRadius, uRadius * 0.15, distance(p, s + d * t));
  gl_FragColor = vec4(max(prev - 0.0006, brush), 0.0, 0.0, 1.0);
}`

/**
 * uShape walks one cloud of points through three forms:
 * 0 portrait, 1 racing car, 2 innestolabs mark.
 */
export const pointsVertex = /* glsl */ `
attribute vec3 aKey;
attribute vec3 aGraft;
attribute vec3 aColor;
attribute vec2 aUv;
attribute vec4 aTraits; // random, unused, is dot, side wall of the mark
uniform mat4 uPortraitIn;
uniform mat4 uKey; // from the key's label straight to the screen
uniform mat4 uGraft;
uniform float uShape;
uniform float uBurst;
uniform float uDock;
uniform float uTime;
uniform float uPixel;
uniform vec2 uPointer;
uniform float uReach;
uniform float uAspect;
varying vec3 vColor;
${noise}
float ease(float t){ t = clamp(t, 0.0, 1.0); return t * t * t * (t * (t * 6.0 - 15.0) + 10.0); }

void main(){
  float n = dissolveAt(aUv);
  float r = aTraits.x;
  float t1 = ease((uShape - n * 0.5) / 0.5);
  float t2 = ease((uShape - 1.0 - r * 0.5) / 0.5);

  vec3 graft = aGraft + aTraits.z * uDock * vec3(-0.55, 0.62, 1.6);
  vec3 p = (uPortraitIn * vec4(position, 1.0)).xyz;
  vec4 key = uKey * vec4(aKey, 1.0);
  p = mix(p, vec3(key.xy / key.w * vec2(uAspect, 1.0), 0.0), t1);
  p = mix(p, (uGraft * vec4(graft, 1.0)).xyz, t2);

  float flight = sin(3.14159 * t1) + sin(3.14159 * t2);
  vec3 q = p * 1.7 + uTime * 0.12;
  vec3 curl = vec3(sin(q.y * 1.9 + r * 6.0) + cos(q.z * 2.3), sin(q.z * 2.1 + r * 5.0) + cos(q.x * 1.7), sin(q.x * 2.4) + cos(q.y * 2.0 + r * 4.0));
  p += curl * flight * (0.10 + 0.26 * r);
  p.z += flight * (r - 0.35) * 1.3;
  p += curl * 0.0035;
  p += normalize(p + vec3(0.001, 0.0, 0.4)) * uBurst * uBurst * (1.2 + r * 5.0);

  vec4 clip = projectionMatrix * viewMatrix * vec4(p, 1.0);
  vec2 away = (clip.xy / clip.w - uPointer) * vec2(uAspect, 1.0);
  float push = smoothstep(0.42, 0.0, length(away)) * t2 * uReach * (1.0 - flight * 0.5);
  p += vec3(normalize(away + 0.0001) * 0.16, 0.45 * r) * push * (0.4 + r);

  float graftWall = aTraits.w;
  vec3 gr = mix(mix(vec3(0.039, 0.039, 0.043), vec3(0.33, 0.33, 0.35), graftWall), mix(vec3(1.0, 0.302, 0.18), vec3(0.72, 0.28, 0.11), graftWall), aTraits.z);
  vColor = mix(mix(aColor * 1.25, vec3(0.039, 0.039, 0.043), t1 * t1 * t1), gr, t2);

  float visible = step(n, uShape * 2.0);
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = visible * uPixel * (0.7 + r * 0.6) * (1.0 + t2 * 0.45 - t1 * (1.0 - t2) * 0.4) * (1.0 - uBurst) * 3.732 / max(-mv.z, 0.1);
}`

export const pointsFragment = /* glsl */ `
varying vec3 vColor;
void main(){
  if (length(gl_PointCoord - 0.5) > 0.5) discard;
  gl_FragColor = vec4(vColor, 1.0);
}`

export const shadeFragment = /* glsl */ `
uniform float uAmount;
uniform float uWide;
uniform float uLine; // where the words begin on a narrow screen
varying vec2 vUv;
void main(){
  float dark = mix(1.0 - smoothstep(uLine - 0.09, uLine + 0.09, vUv.y), 1.0 - smoothstep(0.38, 0.54, vUv.x), uWide);
  gl_FragColor = vec4(0.039, 0.039, 0.043, dark * 0.92 * uAmount);
}`

/** The chequered flag: a cloth that sweeps the screen between two sections. */
export const flagVertex = /* glsl */ `
uniform float uTime;
varying vec2 vUv;
varying float vShade;
float wave(vec2 p){ return sin(p.x * 3.1 - uTime * 3.4 + p.y * 1.2) * 0.10 + sin(p.x * 6.3 - uTime * 5.1 - p.y * 2.0) * 0.035; }
void main(){
  vUv = uv;
  vec3 p = position;
  float z = wave(p.xy);
  vShade = (wave(p.xy + vec2(0.02, 0.0)) - z) / 0.02;
  p.z += z;
  p.y += sin(p.x * 2.2 - uTime * 2.6) * 0.03;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`
export const flagFragment = /* glsl */ `
uniform vec2 uCells;
varying vec2 vUv;
varying float vShade;
void main(){
  vec2 c = floor(vUv * uCells);
  float on = mod(c.x + c.y, 2.0);
  vec3 ink = mix(vec3(0.039, 0.039, 0.043), vec3(0.961, 0.961, 0.941), on);
  gl_FragColor = vec4(ink * clamp(1.0 - vShade * 0.42, 0.55, 1.0), 1.0);
}`
