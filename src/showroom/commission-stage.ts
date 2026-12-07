import { createWebGLSurface } from '../utils/webgl-surface';
import { type MotionState } from '../utils/motion-contract';

/**
 * Liquid Brass Silk (Dark Sculpted Mode) — Commission Opening Stage.
 * Deep obsidian-plum velvet with real-time sculpted molten-brass fluid normals
 * and directional specular catchlights tracking cursor and scroll depth.
 */
const COMMISSION_LIQUID_BRASS_FRAGMENT = `
  precision mediump float;
  varying vec2 uv;
  uniform vec2 uRes;
  uniform float uTime;
  uniform float uScroll;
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
      p = mat2(0.80, -0.60, 0.60, 0.80) * p * 2.02 + vec2(2.3, 4.9);
      a *= 0.5;
    }
    return v;
  }

  float heightField(vec2 p, float t, float scroll) {
    vec2 w = vec2(
      fbm(p * 1.45 + vec2(t * 0.22 - scroll * 0.35, -t * 0.14)),
      fbm(p * 1.45 + vec2(-t * 0.16, t * 0.20 - scroll * 0.42) + 3.4)
    );
    return fbm(p * 1.75 + w * 1.45 + vec2(0.0, -scroll * 0.30));
  }

  void main() {
    float aspect = uRes.x / max(uRes.y, 1.0);
    vec2 q = (uv - 0.5) * vec2(aspect, 1.0);
    vec2 ptr = (uPtr - 0.5) * vec2(aspect, 1.0);
    float t = uTime * 0.18;

    float e = 0.014;
    float h  = heightField(q, t, uScroll);
    float hx = heightField(q + vec2(e, 0.0), t, uScroll);
    float hy = heightField(q + vec2(0.0, e), t, uScroll);
    vec3 normal = normalize(vec3((h - hx) * 7.2, (h - hy) * 7.2, 0.72));

    vec3 viewDir = vec3(0.0, 0.0, 1.0);
    vec3 lightA = normalize(vec3(ptr.x * 1.1 + 0.45, ptr.y * 0.9 + 0.28, 0.92));
    vec3 lightB = normalize(vec3(-0.68, -0.34, 0.72));

    float diffA = max(dot(normal, lightA), 0.0);
    float diffB = max(dot(normal, lightB), 0.0);
    float specA = pow(max(dot(reflect(-lightA, normal), viewDir), 0.0), 22.0);
    float specB = pow(max(dot(reflect(-lightB, normal), viewDir), 0.0), 14.0);
    float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 2.4);

    vec3 obsidian = vec3(0.072, 0.050, 0.068); // #120d11
    vec3 plum     = vec3(0.165, 0.114, 0.150);
    vec3 umber    = vec3(0.320, 0.214, 0.186);
    vec3 brass    = vec3(0.761, 0.604, 0.384); // #c29a62
    vec3 ivory    = vec3(0.955, 0.916, 0.865);

    // Keep text zone disciplined while right & lower-right molten brass folds gleam
    float focal = exp(-length((q - vec2(0.34, -0.06)) * vec2(0.75, 0.95)) * 1.25);
    float ptrPool = exp(-length(q - ptr) * 1.7);

    vec3 col = mix(obsidian, plum, smoothstep(0.18, 0.85, diffA * 0.78 + h * 0.35));
    col = mix(col, umber, smoothstep(0.42, 0.92, diffB * 0.55 + focal * 0.42) * 0.58);
    col += brass * (specA * (0.48 + ptrPool * 0.36) + fresnel * (0.28 + focal * 0.26));
    col += ivory * (specA * specA * 0.28 + specB * 0.12);

    // Subtle dark readability vignette toward left & top edge
    float leftCalm = smoothstep(-0.72, 0.36, q.x);
    col = mix(mix(obsidian, col, 0.68), col, leftCalm);

    float vig = smoothstep(1.45, 0.36, length(q * vec2(0.74, 0.94)));
    col = mix(obsidian, col, 0.54 + 0.46 * vig);

    float grain = (hash(gl_FragCoord.xy * 0.88 + fract(uTime * 0.02)) - 0.5) * 0.015;
    gl_FragColor = vec4(col + grain, 1.0);
  }
`;

/**
 * Calm Topographic Paper — Commission Scope Comparison Room.
 * Whisper-quiet warm architectural cotton linen (#ede8de) etched with subtle
 * sculpted sand & antique-brass contours so the 3-column Portfolio / Showroom /
 * Retainer comparison reads with effortless clarity.
 */
const COMMISSION_SCOPE_PAPER_FRAGMENT = `
  precision mediump float;
  varying vec2 uv;
  uniform vec2 uRes;
  uniform float uTime;
  uniform float uScroll;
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
      p = mat2(0.80, -0.60, 0.60, 0.80) * p * 2.0 + vec2(2.1, 4.7);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float aspect = uRes.x / max(uRes.y, 1.0);
    vec2 q = (uv - 0.5) * vec2(aspect, 1.0);
    vec2 ptr = (uPtr - 0.5) * vec2(aspect, 1.0);
    float t = uTime * 0.10;

    vec3 linen = vec3(0.929, 0.910, 0.871); // #ede8de
    vec3 sand  = vec3(0.884, 0.838, 0.776);
    vec3 brass = vec3(0.675, 0.505, 0.295);

    vec2 toPtr = q - ptr;
    float ptrDist = length(toPtr);
    float mag = exp(-ptrDist * ptrDist * 4.0);
    vec2 p = q - toPtr * mag * 0.11;

    vec2 flow = p * 1.45 + vec2(t * 0.14, -uScroll * 0.36);
    float h1 = fbm(flow);
    float h2 = fbm(flow * 1.42 + vec2(h1 * 1.25, -t * 0.18));
    float elev = h1 * 0.56 + h2 * 0.44 + mag * 0.14;

    float thin = smoothstep(0.048, 0.008, abs(fract(elev * 12.0 - 0.5) - 0.5));
    float major = smoothstep(0.028, 0.004, abs(fract(elev * 4.0 - 0.5) - 0.5));
    float ptrPool = exp(-ptrDist * ptrDist * 2.2);

    vec3 col = mix(linen, sand, smoothstep(0.18, 0.88, h1 * 0.65 + ptrPool * 0.25));
    float vis = 0.24 + ptrPool * 0.36;
    col = mix(col, brass, clamp((thin * 0.18 + major * 0.28) * vis, 0.0, 0.36));

    float grain = (hash(gl_FragCoord.xy * 0.88 + fract(uTime * 0.02)) - 0.5) * 0.013;
    gl_FragColor = vec4(col + grain, 1.0);
  }
`;

/**
 * Obsidian-Plum Topographic Silk — "What's in a build." dark section.
 * Extends seamlessly up into the curved arch with zero solid flat lip.
 */
const COMMISSION_FOUNDATION_OBSIDIAN_FRAGMENT = `
  precision mediump float;
  varying vec2 uv;
  uniform vec2 uRes;
  uniform float uTime;
  uniform float uScroll;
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
    float t = uTime * 0.11;

    vec3 obsidian = vec3(0.086, 0.060, 0.082);
    vec3 plum     = vec3(0.148, 0.102, 0.138);
    vec3 wine     = vec3(0.245, 0.160, 0.184);
    vec3 brass    = vec3(0.761, 0.604, 0.384);
    vec3 bronze   = vec3(0.894, 0.722, 0.588);

    vec2 toPtr = q - ptr;
    float ptrDist = length(toPtr);
    float mag = exp(-ptrDist * ptrDist * 4.2);
    vec2 p = q - toPtr * mag * 0.14;

    vec2 flow = p * 1.52 + vec2(t * 0.16 - uScroll * 0.24, -t * 0.09 - uScroll * 0.38);
    float h1 = fbm(flow);
    float h2 = fbm(flow * 1.44 + vec2(h1 * 1.30, -t * 0.20));
    float elev = h1 * 0.56 + h2 * 0.44 + mag * 0.18;

    float freq = 13.0;
    float thin = smoothstep(0.050, 0.008, abs(fract(elev * freq - 0.5) - 0.5));
    float major = smoothstep(0.028, 0.004, abs(fract(elev * (freq * 0.333) - 0.5) - 0.5));

    float leftGlow = exp(-length((q - vec2(-0.32, 0.02)) * vec2(0.84, 1.0)) * 1.5);
    float ptrPool = exp(-ptrDist * ptrDist * 2.2);
    float slope = clamp((h2 - h1) * 1.8 + 0.5, 0.0, 1.0);

    vec3 col = mix(obsidian, plum, smoothstep(-0.65, 0.85, slope + leftGlow * 0.34));
    col = mix(col, wine, leftGlow * 0.28 + ptrPool * 0.26);

    float vis = 0.18 + leftGlow * 0.34 + ptrPool * 0.42;
    col += brass * thin * 0.16 * vis;
    col += bronze * major * (0.24 * vis + ptrPool * 0.16);

    float grain = (hash(gl_FragCoord.xy * 0.85 + fract(uTime * 0.02)) - 0.5) * 0.014;
    gl_FragColor = vec4(col + grain, 1.0);
  }
`;

function mountCanvasStage(
  canvas: HTMLCanvasElement,
  section: HTMLElement,
  fragment: string,
  getMotionState: () => MotionState,
  immediate = false,
) {
  canvas.hidden = false;
  let surface: ReturnType<typeof createWebGLSurface>;
  let unavailable = false;
  let uRes: WebGLUniformLocation | null = null;
  let uTime: WebGLUniformLocation | null = null;
  let uScroll: WebGLUniformLocation | null = null;
  let uPtr: WebGLUniformLocation | null = null;

  let visible = false;
  let frame = 0;
  let prev = 0;
  let phase = 0;
  let targetX = 0.66;
  let targetY = 0.52;
  let ptrX = targetX;
  let ptrY = targetY;

  function ensureSurface() {
    if (surface) return true;
    if (unavailable || getMotionState().saveData) return false;
    surface = createWebGLSurface(canvas, fragment);
    if (!surface) {
      unavailable = true;
      return false;
    }
    const { gl, program } = surface;
    uRes = gl.getUniformLocation(program, 'uRes');
    uTime = gl.getUniformLocation(program, 'uTime');
    uScroll = gl.getUniformLocation(program, 'uScroll');
    uPtr = gl.getUniformLocation(program, 'uPtr');
    resize();
    return true;
  }

  function resize() {
    if (!surface || !canvas.clientWidth || !canvas.clientHeight) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.35);
    const w = Math.max(1, Math.min(1920, Math.round(canvas.clientWidth * dpr)));
    const h = Math.max(1, Math.min(1280, Math.round(canvas.clientHeight * dpr)));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      surface.gl.viewport(0, 0, w, h);
    }
    draw();
  }

  function draw() {
    if (!surface) return;
    const reduced = getMotionState().reduced;
    ptrX += (targetX - ptrX) * (reduced ? 1 : 0.08);
    ptrY += (targetY - ptrY) * (reduced ? 1 : 0.08);
    const bounds = section.getBoundingClientRect();
    const total = Math.max(bounds.height + window.innerHeight, 1);
    const scrollNorm = Math.min(1, Math.max(0, (window.innerHeight - bounds.top) / total));

    const { gl, program } = surface;
    gl.useProgram(program);
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, reduced ? 0 : phase);
    gl.uniform1f(uScroll, reduced ? 0 : scrollNorm);
    gl.uniform2f(uPtr, ptrX, ptrY);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!canvas.classList.contains('ready')) canvas.classList.add('ready');
  }

  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    if (prev) phase += Math.min(50, now - prev) * 0.001;
    prev = now;
    draw();
  }

  function sync() {
    cancelAnimationFrame(frame);
    frame = 0;
    prev = 0;
    if (!visible) return;
    if (!ensureSurface()) return;
    draw();
    if (!getMotionState().reduced && !document.hidden) {
      frame = requestAnimationFrame(tick);
    }
  }

  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(
    ([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      sync();
    },
    { rootMargin: '200px 0px' },
  ).observe(section);

  section.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType !== 'mouse' || getMotionState().reduced) return;
      const rect = section.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        targetX = Math.max(0.04, Math.min(0.96, (event.clientX - rect.left) / rect.width));
        targetY = Math.max(0.04, Math.min(0.96, 1 - (event.clientY - rect.top) / rect.height));
      }
    },
    { passive: true },
  );

  document.addEventListener('visibilitychange', sync);
  if (immediate) {
    visible = true;
    sync();
  }
  return sync;
}

export function initCommissionExperience(getMotionState: () => MotionState) {
  if (!document.body.classList.contains('commission-page')) return () => {};

  const syncs: Array<() => void> = [];

  const opening = document.querySelector<HTMLElement>('.commission-opening');
  const openingCanvas = opening?.querySelector<HTMLCanvasElement>('.page-optics[data-optics="commission"]');
  if (opening && openingCanvas) {
    syncs.push(mountCanvasStage(openingCanvas, opening, COMMISSION_LIQUID_BRASS_FRAGMENT, getMotionState, true));
  }

  const scopeSection = document.querySelector<HTMLElement>('.ed-scope');
  const scopeCanvas = scopeSection?.querySelector<HTMLCanvasElement>('.commission-scope-canvas');
  if (scopeSection && scopeCanvas) {
    syncs.push(mountCanvasStage(scopeCanvas, scopeSection, COMMISSION_SCOPE_PAPER_FRAGMENT, getMotionState));
  }

  const buildSection = document.querySelector<HTMLElement>('.commission-build');
  const buildCanvas = buildSection?.querySelector<HTMLCanvasElement>('.commission-dark-canvas');
  if (buildSection && buildCanvas) {
    syncs.push(mountCanvasStage(buildCanvas, buildSection, COMMISSION_FOUNDATION_OBSIDIAN_FRAGMENT, getMotionState));
  }

  return () => {
    for (const fn of syncs) fn();
  };
}
