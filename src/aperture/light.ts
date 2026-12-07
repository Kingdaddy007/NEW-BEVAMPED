import { createWebGLSurface } from '../utils/webgl-surface';
import {
  getMotionState,
  subscribeMotionState,
  type MotionState,
} from '../utils/motion-contract';

/**
 * Topographic Paper — Home Hero Light Edition.
 * Warm BEVAMPED cotton linen (#ede8de) and sculpted architectural stone etched
 * with blind-debossed espresso-plum and burnished-brass contour isolines that
 * bend magnetically toward the cursor and lift smoothly into depth on scroll.
 * Seamless with the .ident arrival splash and light masthead; ~2 KB GPU shader.
 */
const HERO_TOPOGRAPHIC_FRAGMENT = `
  precision mediump float;
  varying vec2 uv;
  uniform vec2 uRes;
  uniform float uTime;
  uniform float uTravel;
  uniform vec2 uPtr;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = mat2(0.80, -0.60, 0.60, 0.80) * p * 2.02 + vec2(2.4, 5.1);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float aspect = uRes.x / max(uRes.y, 1.0);
    vec2 q = (uv - 0.5) * vec2(aspect, 1.0);
    vec2 ptr = (uPtr - 0.5) * vec2(aspect, 1.0);
    float t = uTime * 0.13;

    vec3 linen     = vec3(0.929, 0.910, 0.871); // #ede8de — exact masthead & .ident match
    vec3 sand      = vec3(0.872, 0.822, 0.752); // warm sculpted stone
    vec3 clay      = vec3(0.798, 0.722, 0.634); // deep travertine shadow
    vec3 brass     = vec3(0.665, 0.495, 0.285); // burnished antique brass inlay
    vec3 plumInk   = vec3(0.240, 0.176, 0.212); // architectural espresso-plum
    vec3 ridgeHi   = vec3(0.985, 0.970, 0.945); // subtle blind-deboss highlight

    // Magnetic cursor pull + scroll depth travel
    vec2 toPtr = q - ptr;
    float ptrDist = length(toPtr);
    float mag = exp(-ptrDist * ptrDist * 4.5);
    vec2 p = q - toPtr * mag * 0.16;

    // Diagonal flow anchoring sculptural elevation across the right two-thirds
    vec2 flow = p * 1.78 + vec2(t * 0.20 - uTravel * 0.34, -t * 0.11 - uTravel * 0.52);
    float h1 = fbm(flow);
    float h2 = fbm(flow * 1.46 + vec2(h1 * 1.34, -t * 0.24));
    float elev = h1 * 0.56 + h2 * 0.44 + mag * 0.22;

    // Directional derivative for soft paper-emboss ridge shading
    float elevHi = fbm(flow + vec2(0.018, 0.018)) * 0.56 + h2 * 0.44 + mag * 0.22;
    float relief = clamp((elevHi - elev) * 7.5, -1.0, 1.0);

    // Fine engraved isolines + major brass-and-plum contour bands
    float freq = 14.5;
    float thin = smoothstep(0.052, 0.008, abs(fract(elev * freq - 0.5) - 0.5));
    float major = smoothstep(0.030, 0.004, abs(fract(elev * (freq * 0.333) - 0.5) - 0.5));
    float deboss = smoothstep(0.055, 0.010, abs(fract((elev + 0.007) * (freq * 0.333) - 0.5) - 0.5));

    float rightWeight = smoothstep(-0.52, 0.46, q.x);
    float rightPool = exp(-length((q - vec2(0.36, -0.02)) * vec2(0.84, 1.04)) * 1.45);
    float ptrPool = exp(-ptrDist * ptrDist * 2.2);
    float slope = clamp((h2 - h1) * 1.9 + 0.5, 0.0, 1.0);

    // Sculpted warm paper & travertine base (never harsh pure white)
    vec3 col = mix(linen, sand, smoothstep(0.18, 0.88, slope * 0.55 + rightWeight * 0.48));
    col = mix(col, clay, (rightPool * 0.26 + (1.0 - slope) * rightWeight * 0.22));
    col += ridgeHi * max(0.0, relief) * 0.16 * (0.35 + rightWeight * 0.65);

    // Warm sunlit bronze glow around pointer & right focal basin
    col = mix(col, vec3(0.892, 0.774, 0.636), ptrPool * 0.22 + rightPool * 0.10);

    // Disciplined legibility left, rich engraved contours right & around cursor
    float vis = 0.22 + rightWeight * 0.52 + ptrPool * 0.44 + rightPool * 0.18;

    // Blind-deboss ivory lip + engraved brass & espresso-plum contours
    col = mix(col, ridgeHi, deboss * 0.34 * vis);
    col = mix(col, brass, clamp(thin * 0.36 * vis, 0.0, 0.55));
    col = mix(col, mix(brass, plumInk, 0.56), clamp(major * (0.48 * vis + ptrPool * 0.24), 0.0, 0.78));

    // Seamless feather into the #ede8de top masthead edge
    float topBlend = smoothstep(0.86, 1.0, uv.y);
    col = mix(col, linen, topBlend * 0.45);

    // Subtle heavy-cotton paper tooth
    float grain = (hash(gl_FragCoord.xy * 0.85 + fract(uTime * 0.02)) - 0.5) * 0.016;
    gl_FragColor = vec4(col + grain, 1.0);
  }
`;

/**
 * Topographic Silk — Obsidian-Plum Dark Band Edition (Before We Meet / FAQ).
 * Deep obsidian-plum velvet etched with molten-brass and champagne-ivory contour
 * lines, calmer over the right-hand accordion column so every FAQ row reads clearly.
 */
const BAND_TOPOGRAPHIC_OBSIDIAN_FRAGMENT = `
  precision mediump float;
  varying vec2 uv;
  uniform vec2 uRes;
  uniform float uTime;
  uniform float uTravel;
  uniform vec2 uPtr;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = mat2(0.80, -0.60, 0.60, 0.80) * p * 2.02 + vec2(2.4, 5.1);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float aspect = uRes.x / max(uRes.y, 1.0);
    vec2 q = (uv - 0.5) * vec2(aspect, 1.0);
    vec2 ptr = (uPtr - 0.5) * vec2(aspect, 1.0);
    float t = uTime * 0.12;

    vec3 obsidian = vec3(0.086, 0.060, 0.082); // matches --edge-bg #160f15
    vec3 plum     = vec3(0.148, 0.104, 0.138);
    vec3 wine     = vec3(0.245, 0.160, 0.184);
    vec3 brass    = vec3(0.761, 0.604, 0.384);
    vec3 bronze   = vec3(0.894, 0.722, 0.588);
    vec3 ivory    = vec3(0.958, 0.924, 0.878);

    vec2 toPtr = q - ptr;
    float ptrDist = length(toPtr);
    float mag = exp(-ptrDist * ptrDist * 4.4);
    vec2 p = q - toPtr * mag * 0.14;

    vec2 flow = p * 1.65 + vec2(t * 0.18 - uTravel * 0.28, -t * 0.10 - uTravel * 0.45);
    float h1 = fbm(flow);
    float h2 = fbm(flow * 1.44 + vec2(h1 * 1.32, -t * 0.22));
    float elev = h1 * 0.56 + h2 * 0.44 + mag * 0.20;

    float freq = 14.0;
    float thin = smoothstep(0.052, 0.008, abs(fract(elev * freq - 0.5) - 0.5));
    float major = smoothstep(0.030, 0.004, abs(fract(elev * (freq * 0.333) - 0.5) - 0.5));

    // Anchor luminous contour expression gently under left title + cursor, calmer over FAQ rows
    float leftGlow = exp(-length((q - vec2(-0.34, -0.06)) * vec2(0.88, 1.0)) * 1.55);
    float ptrPool = exp(-ptrDist * ptrDist * 2.4);
    float slope = clamp((h2 - h1) * 1.9 + 0.5, 0.0, 1.0);

    vec3 col = mix(obsidian, plum, smoothstep(-0.65, 0.85, slope - q.y * 0.18 + leftGlow * 0.32));
    col = mix(col, wine, leftGlow * 0.30 + ptrPool * 0.26);

    float vis = 0.16 + leftGlow * 0.34 + ptrPool * 0.42;
    col += brass * thin * 0.16 * vis;
    col += mix(bronze, ivory, 0.42) * major * (0.24 * vis + ptrPool * 0.18 + leftGlow * 0.10);

    // Seamless blend into the curved top edge
    float topBlend = smoothstep(0.88, 1.0, uv.y);
    col = mix(col, obsidian, topBlend * 0.65);

    float grain = (hash(gl_FragCoord.xy * 0.85 + fract(uTime * 0.02)) - 0.5) * 0.014;
    gl_FragColor = vec4(col + grain, 1.0);
  }
`;

/**
 * Topographic Paper — Left-Anchored Edition (How We Work).
 * Places sculptural warm stone & burnished-brass contours around the left studio
 * monitor while keeping the right reading column calm, quiet warm linen so every
 * paragraph reads effortlessly.
 */
const BAND_TOPOGRAPHIC_PAPER_LEFT_FRAGMENT = `
  precision mediump float;
  varying vec2 uv;
  uniform vec2 uRes;
  uniform float uTime;
  uniform float uTravel;
  uniform vec2 uPtr;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = mat2(0.80, -0.60, 0.60, 0.80) * p * 2.02 + vec2(2.4, 5.1);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float aspect = uRes.x / max(uRes.y, 1.0);
    vec2 q = (uv - 0.5) * vec2(aspect, 1.0);
    vec2 ptr = (uPtr - 0.5) * vec2(aspect, 1.0);
    float t = uTime * 0.12;

    vec3 linen   = vec3(0.929, 0.910, 0.871); // #ede8de
    vec3 sand    = vec3(0.882, 0.836, 0.772);
    vec3 clay    = vec3(0.816, 0.748, 0.668);
    vec3 brass   = vec3(0.665, 0.495, 0.285);
    vec3 plumInk = vec3(0.280, 0.212, 0.246);
    vec3 ridgeHi = vec3(0.985, 0.970, 0.945);

    vec2 toPtr = q - ptr;
    float ptrDist = length(toPtr);
    float mag = exp(-ptrDist * ptrDist * 4.2);
    vec2 p = q - toPtr * mag * 0.13;

    vec2 flow = p * 1.62 + vec2(t * 0.16 - uTravel * 0.28, -t * 0.09 - uTravel * 0.44);
    float h1 = fbm(flow);
    float h2 = fbm(flow * 1.42 + vec2(h1 * 1.28, -t * 0.20));
    float elev = h1 * 0.56 + h2 * 0.44 + mag * 0.18;

    float freq = 13.5;
    float thin = smoothstep(0.050, 0.008, abs(fract(elev * freq - 0.5) - 0.5));
    float major = smoothstep(0.028, 0.004, abs(fract(elev * (freq * 0.333) - 0.5) - 0.5));
    float deboss = smoothstep(0.052, 0.010, abs(fract((elev + 0.007) * (freq * 0.333) - 0.5) - 0.5));

    // Anchor bold contour energy on the LEFT (around monitor) and keep RIGHT text column calm
    float leftWeight = smoothstep(0.42, -0.48, q.x);
    float leftPool = exp(-length((q - vec2(-0.36, -0.02)) * vec2(0.84, 1.02)) * 1.42);
    float ptrPool = exp(-ptrDist * ptrDist * 2.4) * (0.35 + 0.65 * leftWeight);
    float slope = clamp((h2 - h1) * 1.8 + 0.5, 0.0, 1.0);

    vec3 col = mix(linen, sand, smoothstep(0.18, 0.90, slope * 0.48 + leftWeight * 0.48));
    col = mix(col, clay, (leftPool * 0.24 + (1.0 - slope) * leftWeight * 0.18));

    float vis = 0.08 + leftWeight * 0.58 + ptrPool * 0.34 + leftPool * 0.16;
    col = mix(col, ridgeHi, deboss * 0.26 * vis);
    col = mix(col, brass, clamp(thin * 0.34 * vis, 0.0, 0.46));
    col = mix(col, mix(brass, plumInk, 0.52), clamp(major * (0.44 * vis + ptrPool * 0.18), 0.0, 0.64));

    float topBlend = smoothstep(0.88, 1.0, uv.y);
    col = mix(col, linen, topBlend * 0.58);

    float grain = (hash(gl_FragCoord.xy * 0.85 + fract(uTime * 0.02)) - 0.5) * 0.014;
    gl_FragColor = vec4(col + grain, 1.0);
  }
`;

/**
 * Matte Architectural Gallery Wall (Selected Work).
 * Zero noisy wave lines competing with project films — instead, a warm matte
 * obsidian-plum mineral plaster illuminated by slow-breathing gallery bronze light.
 */
const BAND_GALLERY_LIGHT_FRAGMENT = `
  precision mediump float;
  varying vec2 uv;
  uniform vec2 uRes;
  uniform float uTime;
  uniform float uTravel;
  uniform vec2 uPtr;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 3; i++) {
      v += a * noise(p);
      p = mat2(0.80, -0.60, 0.60, 0.80) * p * 1.95 + vec2(1.7, 3.3);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float aspect = uRes.x / max(uRes.y, 1.0);
    vec2 q = (uv - 0.5) * vec2(aspect, 1.0);
    vec2 ptr = (uPtr - 0.5) * vec2(aspect, 1.0);
    float t = uTime * 0.10;

    vec3 deepPlum  = vec3(0.106, 0.075, 0.100);
    vec3 plumWall  = vec3(0.157, 0.114, 0.145); // matches var(--plum) #281d25
    vec3 warmUmber = vec3(0.255, 0.175, 0.178);
    vec3 brassMist = vec3(0.680, 0.510, 0.345);

    // Ultra-wide slow mineral plaster clouds (no busy ridges or wavy lines)
    float plaster = fbm(q * 1.15 + vec2(t * 0.14, -uTravel * 0.38));
    float sheenField = fbm(q * 2.1 - vec2(t * 0.08, uTravel * 0.22));

    // Dual slow architectural gallery light beams sweeping gently across the wall
    vec2 beamA = vec2(sin(t * 0.55) * 0.35 - 0.18, 0.18 - uTravel * 0.25);
    vec2 beamB = vec2(cos(t * 0.42) * 0.32 + 0.28, -0.22 + uTravel * 0.20);
    float lightA = exp(-length((q - beamA) * vec2(0.72, 0.95)) * 1.45);
    float lightB = exp(-length((q - beamB) * vec2(0.78, 0.92)) * 1.60);
    float ptrGlow = exp(-length(q - ptr) * 1.85);

    vec3 col = mix(deepPlum, plumWall, smoothstep(0.15, 0.85, plaster * 0.72 + lightA * 0.35));
    col = mix(col, warmUmber, (lightA * 0.24 + lightB * 0.18 + ptrGlow * 0.18) * (0.55 + 0.45 * sheenField));
    col += brassMist * (lightA * 0.085 + lightB * 0.06 + ptrGlow * 0.095) * (0.45 + 0.55 * plaster);

    // Subtle dark gallery vignette framing the works cleanly
    float vig = smoothstep(1.38, 0.35, length(q * vec2(0.74, 0.94)));
    col = mix(deepPlum, col, 0.58 + 0.42 * vig);

    // Seamless blend into the curved plum top lip
    float topBlend = smoothstep(0.88, 1.0, uv.y);
    col = mix(col, plumWall, topBlend * 0.72);

    float grain = (hash(gl_FragCoord.xy * 0.9 + fract(uTime * 0.015)) - 0.5) * 0.016;
    gl_FragColor = vec4(col + grain, 1.0);
  }
`;

export function mountTopographicBand(
  host: HTMLElement,
  section: HTMLElement,
  polarity: 'paper' | 'paper-left' | 'obsidian' | 'gallery',
) {
  let motionState: MotionState = getMotionState();
  if (motionState.saveData) return;

  let canvas = host.querySelector('canvas');
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.className = 'topo-band-canvas';
    host.appendChild(canvas);
  }

  const fragment =
    polarity === 'obsidian'
      ? BAND_TOPOGRAPHIC_OBSIDIAN_FRAGMENT
      : polarity === 'paper-left'
        ? BAND_TOPOGRAPHIC_PAPER_LEFT_FRAGMENT
        : polarity === 'gallery'
          ? BAND_GALLERY_LIGHT_FRAGMENT
          : HERO_TOPOGRAPHIC_FRAGMENT;

  let surface: ReturnType<typeof createWebGLSurface>;
  let unavailable = false;
  let uRes: WebGLUniformLocation | null = null;
  let uTime: WebGLUniformLocation | null = null;
  let uTravel: WebGLUniformLocation | null = null;
  let uPtr: WebGLUniformLocation | null = null;

  let targetX = polarity === 'obsidian' ? 0.28 : 0.72;
  let targetY = 0.52;
  let x = targetX;
  let y = targetY;
  let visible = false;
  let frame = 0;
  let previous = 0;
  let phase = polarity === 'obsidian' ? 4.2 : 1.8;

  function ensureSurface() {
    if (surface) return true;
    if (unavailable) return false;
    surface = createWebGLSurface(canvas!, fragment);
    if (!surface) {
      unavailable = true;
      return false;
    }
    const { gl, program } = surface;
    uRes = gl.getUniformLocation(program, 'uRes');
    uTime = gl.getUniformLocation(program, 'uTime');
    uTravel = gl.getUniformLocation(program, 'uTravel');
    uPtr = gl.getUniformLocation(program, 'uPtr');
    size();
    return true;
  }

  function draw() {
    if (!surface) return;
    x += (targetX - x) * (motionState.reduced ? 1 : 0.075);
    y += (targetY - y) * (motionState.reduced ? 1 : 0.075);
    const bounds = section.getBoundingClientRect();
    const total = Math.max(bounds.height + window.innerHeight, 1);
    const progress = Math.min(1, Math.max(0, (window.innerHeight - bounds.top) / total));
    const { gl, program } = surface;
    gl.useProgram(program);
    gl.uniform2f(uRes, canvas!.width, canvas!.height);
    gl.uniform1f(uTime, motionState.reduced ? 0 : phase);
    gl.uniform1f(uTravel, motionState.reduced ? 0 : progress);
    gl.uniform2f(uPtr, x, y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!canvas!.classList.contains('ready')) canvas!.classList.add('ready');
  }

  function size() {
    if (!surface || !canvas!.clientWidth || !canvas!.clientHeight) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.35);
    const w = Math.max(1, Math.min(1920, Math.round(canvas!.clientWidth * dpr)));
    const h = Math.max(1, Math.min(1280, Math.round(canvas!.clientHeight * dpr)));
    if (canvas!.width !== w || canvas!.height !== h) {
      canvas!.width = w;
      canvas!.height = h;
      surface.gl.viewport(0, 0, w, h);
    }
    draw();
  }

  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    if (previous) phase += Math.min(50, now - previous) * 0.001;
    previous = now;
    draw();
  }

  function sync() {
    cancelAnimationFrame(frame);
    frame = 0;
    previous = 0;
    if (!visible) return;
    if (!ensureSurface()) return;
    draw();
    if (!motionState.reduced && !document.hidden) {
      frame = requestAnimationFrame(tick);
    }
  }

  const sizes = new ResizeObserver(size);
  sizes.observe(canvas);
  const intersection = new IntersectionObserver(
    ([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      sync();
    },
    { rootMargin: '220px 0px' },
  );
  intersection.observe(section);

  section.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType !== 'mouse' || motionState.reduced) return;
      targetX = Math.max(0.04, Math.min(0.96, event.clientX / Math.max(window.innerWidth, 1)));
      targetY = Math.max(0.04, Math.min(0.96, 1 - event.clientY / Math.max(window.innerHeight, 1)));
    },
    { passive: true },
  );

  document.addEventListener('visibilitychange', sync);
  subscribeMotionState((next) => {
    motionState = next;
    sync();
  });
}

export function mountLight(field: HTMLElement, hero: HTMLElement) {
  const initialState = getMotionState();
  if (initialState.saveData) return;

  const canvas = field.querySelector('canvas');
  if (!canvas) return;

  const surface = createWebGLSurface(canvas, HERO_TOPOGRAPHIC_FRAGMENT);
  if (!surface) return;
  const { gl, program } = surface;

  const uRes = gl.getUniformLocation(program, 'uRes');
  const uTime = gl.getUniformLocation(program, 'uTime');
  const uTravel = gl.getUniformLocation(program, 'uTravel');
  const uPtr = gl.getUniformLocation(program, 'uPtr');

  let motionState: MotionState = initialState;
  let targetX = 0.68;
  let targetY = 0.52;
  let x = 0.68;
  let y = 0.52;
  let visible = true;
  let frame = 0;
  let previous = 0;
  let phase = 0;

  function draw() {
    x += (targetX - x) * (motionState.reduced ? 1 : 0.08);
    y += (targetY - y) * (motionState.reduced ? 1 : 0.08);
    const bounds = hero.getBoundingClientRect();
    const progress = Math.min(1, Math.max(0, -bounds.top / Math.max(bounds.height * 0.85, 1)));
    gl.useProgram(program);
    gl.uniform2f(uRes, canvas!.width, canvas!.height);
    gl.uniform1f(uTime, motionState.reduced ? 0 : phase);
    gl.uniform1f(uTravel, motionState.reduced ? 0 : progress);
    gl.uniform2f(uPtr, x, y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function size() {
    if (!field.clientWidth || !field.clientHeight) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(1, Math.min(2048, Math.round(field.clientWidth * dpr)));
    const h = Math.max(1, Math.min(1440, Math.round(field.clientHeight * dpr)));
    if (canvas!.width !== w || canvas!.height !== h) {
      canvas!.width = w;
      canvas!.height = h;
      gl.viewport(0, 0, w, h);
    }
    draw();
  }

  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    if (previous) phase += Math.min(50, now - previous) * 0.001;
    previous = now;
    draw();
  }

  function sync() {
    cancelAnimationFrame(frame);
    frame = 0;
    previous = 0;
    canvas!.classList.add('ready');
    draw();
    if (visible && !motionState.reduced && !document.hidden) {
      frame = requestAnimationFrame(tick);
    }
  }

  const sizes = new ResizeObserver(size);
  sizes.observe(field);
  const intersection = new IntersectionObserver(([entry]) => {
    visible = Boolean(entry?.isIntersecting);
    sync();
  });
  intersection.observe(hero);

  hero.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType !== 'mouse' || motionState.reduced) return;
      targetX = Math.max(0.04, Math.min(0.96, event.clientX / Math.max(window.innerWidth, 1)));
      targetY = Math.max(0.04, Math.min(0.96, 1 - event.clientY / Math.max(window.innerHeight, 1)));
    },
    { passive: true },
  );
  hero.addEventListener('pointerleave', () => {
    targetX = 0.68;
    targetY = 0.52;
  });

  document.addEventListener('visibilitychange', sync);
  subscribeMotionState((next) => {
    motionState = next;
    sync();
  });

  size();
  sync();
}
