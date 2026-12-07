import { createWebGLSurface } from '../utils/webgl-surface';
import type { MotionState } from '../utils/motion-contract';

/**
 * Architectural Fluted-Glass Daylight Caustics (Opening & Closing).
 * Warm BEVAMPED linen/ivory with sculpted bronze-champagne refracted light arcs —
 * calm enough for a subpage, rich enough to feel unmistakably bespoke.
 */
const DAYLIGHT_CAUSTICS_FRAGMENT = `
  precision mediump float;
  varying vec2 uv;
  uniform vec2 uRes;
  uniform float uTime;
  uniform float uScroll;
  uniform vec2 uPtr;
  uniform float uVariant; // 0.0 = opening, 1.0 = closing invitation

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
      p = p * 2.05 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float aspect = uRes.x / max(uRes.y, 1.0);
    vec2 q = (uv - 0.5) * vec2(aspect, 1.0);
    float t = uTime * 0.16;

    vec3 paper  = vec3(0.929, 0.910, 0.871); // #ede8de
    vec3 ivory  = vec3(0.968, 0.941, 0.898); // luminous sunlit ivory
    vec3 stone  = vec3(0.835, 0.755, 0.678); // warm stone #d6c3b0
    vec3 brass  = vec3(0.761, 0.604, 0.384); // #c29a62
    vec3 umber  = vec3(0.320, 0.225, 0.215); // warm architectural shadow

    // Rotate space subtly based on variant (opening sweeps right-down; closing sweeps right-up)
    float ang = mix(-0.42, 0.34, uVariant);
    float cs = cos(ang), sn = sin(ang);
    vec2 r = vec2(q.x * cs - q.y * sn, q.x * sn + q.y * cs);

    float ptrX = (uPtr.x - 0.5) * 0.22;
    float ptrY = (uPtr.y - 0.5) * 0.16;

    // Sculpted refracted architectural glass folds (5 subtle luminous filaments)
    float warp = fbm(r * 1.85 + vec2(t * 0.22, -uScroll * 0.45 + uVariant * 2.1));
    float field = 0.0;
    float filament = 0.0;
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      float offset = -0.18 + fi * 0.21 + ptrX * (0.4 + fi * 0.18);
      float curve = sin(r.y * (1.8 + fi * 0.32) + t * (0.65 + fi * 0.12) + fi * 1.1) * 0.14;
      float d = abs(r.x - offset - curve - (warp - 0.5) * 0.28 + uScroll * 0.18);
      field += exp(-d * d * (7.5 + fi * 2.2)) * (0.28 - fi * 0.035);
      filament += exp(-d * (22.0 + fi * 6.0)) * (0.26 - fi * 0.04);
    }

    // Broad warm architectural light pool anchored in the right-hand open space
    vec2 sunCenter = vec2(0.46 + ptrX * 0.6, mix(0.14, -0.06, uVariant) + ptrY * 0.5);
    float sun = exp(-length((q - sunCenter) * vec2(0.95, 1.15)) * 1.55);

    // Keep left headline zone crisp and high-contrast while letting caustics breathe across the canvas
    float rightPresence = smoothstep(-0.52, 0.62, q.x);
    float shadowFold = smoothstep(0.08, 0.88, q.x - q.y * 0.32) * (0.24 + 0.18 * warp);

    vec3 col = mix(paper, ivory, sun * 0.62 + (1.0 - rightPresence) * 0.28);
    col = mix(col, stone, field * (0.42 + 0.55 * rightPresence));
    col = mix(col, umber, shadowFold * 0.22);
    col += mix(brass, ivory, 0.45) * filament * (0.25 + 0.75 * rightPresence);
    col = mix(col, ivory, clamp(filament * 0.52 * rightPresence, 0.0, 0.36));

    float grain = (hash(gl_FragCoord.xy * 0.8 + fract(uTime * 0.02)) - 0.5) * 0.011;
    gl_FragColor = vec4(col + grain, 1.0);
  }
`;

/**
 * Smoked-Plum Optical Glass Chamber (Four Stages).
 * Multi-layered curved brass & ivory caustic filaments rotating and converging
 * cleanly across Stages 01 -> 04 so the background visibly evolves with the story.
 */
const STAGES_CAUSTICS_FRAGMENT = `
  precision mediump float;
  varying vec2 uv;
  uniform vec2 uRes;
  uniform float uTime;
  uniform float uStage; // 0.0 -> 3.0 continuous across stages 01..04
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
      p = p * 2.02 + vec2(3.1, 7.4);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float aspect = uRes.x / max(uRes.y, 1.0);
    vec2 q = (uv - 0.5) * vec2(aspect, 1.0);
    float t = uTime * 0.16;

    vec3 obsidian = vec3(0.098, 0.068, 0.090); // deep smoked plum
    vec3 plum     = vec3(0.162, 0.114, 0.148); // #291d26
    vec3 wine     = vec3(0.255, 0.174, 0.196); // warm plum lift
    vec3 brass    = vec3(0.761, 0.604, 0.384); // #c29a62
    vec3 bronze   = vec3(0.886, 0.710, 0.580); // #e2b594
    vec3 ivory    = vec3(0.953, 0.918, 0.871); // #f2e9dd

    float ptrX = (uPtr.x - 0.5) * 0.24;
    float ptrY = (uPtr.y - 0.5) * 0.18;

    // Angle & convergence tighten subtly from Discovery (0) -> Build (3)
    float angle = 0.36 + uStage * 0.22;
    float cs = cos(angle), sn = sin(angle);
    vec2 r = vec2(q.x * cs - q.y * sn, q.x * sn + q.y * cs);

    float warp = fbm(r * 1.7 + vec2(t * 0.24, uStage * 0.55));
    float spread = mix(0.24, 0.11, uStage / 3.0);

    // 5 layered curved optical glass refraction ribbons
    float ribbonGlow = 0.0;
    float crispEdge  = 0.0;
    for (int i = 0; i < 5; i++) {
      float fi = float(i) - 2.0;
      float lane = fi * spread + sin(uStage * 0.9 + fi * 0.7) * 0.08 + ptrX * (0.35 + abs(fi) * 0.12);
      float arc = sin(r.y * (1.7 + float(i) * 0.28) + t * (0.55 + float(i) * 0.09) + uStage * 0.85) * 0.16;
      float d = abs(r.x - lane - arc - (warp - 0.5) * 0.26);
      ribbonGlow += exp(-d * d * (9.0 + float(i) * 2.0)) * 0.22;
      crispEdge  += exp(-d * (34.0 + float(i) * 7.0)) * 0.20;
    }

    // Moving smoked-glass aperture ring glow behind left-center focal plane
    vec2 ringCenter = vec2(-0.28 + sin(uStage * 0.75) * 0.18 + ptrX * 0.5, 0.06 - uStage * 0.05 + ptrY * 0.5);
    float rad = length((q - ringCenter) * vec2(0.92, 1.08));
    float apertureRing = exp(-pow((rad - 0.42 - warp * 0.06) * 9.5, 2.0));
    float apertureGlow = exp(-rad * rad * 2.4);

    vec3 col = mix(obsidian, plum, smoothstep(-0.75, 0.75, -q.y + 0.15));
    col = mix(col, wine, apertureGlow * 0.55 + ribbonGlow * 0.34);
    col += brass * (ribbonGlow * 0.24 + apertureRing * 0.16 + apertureGlow * 0.07);
    col += mix(bronze, ivory, 0.42) * (crispEdge * 0.32 + apertureRing * 0.09);

    // Gentle contrast discipline over right reading column so copy pops crisply
    float readingVeil = smoothstep(-0.08, 0.62, q.x);
    col = mix(col, mix(col, obsidian, 0.42), readingVeil * 0.62);

    float grain = (hash(gl_FragCoord.xy * 0.85 + fract(uTime * 0.025)) - 0.5) * 0.013;
    gl_FragColor = vec4(col + grain, 1.0);
  }
`;

const STAGE_META = [
  { num: '01', caption: 'Finding what makes your work unmistakable' },
  { num: '02', caption: 'Shaping the story and the path between pages' },
  { num: '03', caption: 'Making the direction tangible in the browser' },
  { num: '04', caption: 'Engineering the craft down to the final detail' },
];

export function initApproachExperience(getState: () => MotionState): () => void {
  if (!document.body.classList.contains('approach-page')) return () => {};

  const introSection = document.querySelector<HTMLElement>('.approach-intro');
  const introCanvas = document.querySelector<HTMLCanvasElement>('[data-approach-light="intro"]');
  const stagesSection = document.querySelector<HTMLElement>('.approach-sequence');
  const stagesCanvas = document.querySelector<HTMLCanvasElement>('[data-approach-light="stages"]');
  const outroSection = document.querySelector<HTMLElement>('.approach-invitation');
  const outroCanvas = document.querySelector<HTMLCanvasElement>('[data-approach-light="outro"]');

  const chapters = Array.from(document.querySelectorAll<HTMLElement>('.approach-chapter'));
  const spineLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('.approach-spine-list a'));
  const spineDot = document.querySelector<HTMLElement>('[data-stage-dot]');
  const numEl = document.querySelector<HTMLElement>('[data-stage-num]');
  const captionEl = document.querySelector<HTMLElement>('[data-stage-caption]');

  const introGL = introCanvas ? createWebGLSurface(introCanvas, DAYLIGHT_CAUSTICS_FRAGMENT) : undefined;
  const stagesGL = stagesCanvas ? createWebGLSurface(stagesCanvas, STAGES_CAUSTICS_FRAGMENT) : undefined;
  const outroGL = outroCanvas ? createWebGLSurface(outroCanvas, DAYLIGHT_CAUSTICS_FRAGMENT) : undefined;

  const getDaylightUniforms = (surface: ReturnType<typeof createWebGLSurface>) =>
    surface
      ? {
          res: surface.gl.getUniformLocation(surface.program, 'uRes'),
          time: surface.gl.getUniformLocation(surface.program, 'uTime'),
          scroll: surface.gl.getUniformLocation(surface.program, 'uScroll'),
          ptr: surface.gl.getUniformLocation(surface.program, 'uPtr'),
          variant: surface.gl.getUniformLocation(surface.program, 'uVariant'),
        }
      : null;

  const introUniforms = getDaylightUniforms(introGL);
  const outroUniforms = getDaylightUniforms(outroGL);
  const stagesUniforms = stagesGL
    ? {
        res: stagesGL.gl.getUniformLocation(stagesGL.program, 'uRes'),
        time: stagesGL.gl.getUniformLocation(stagesGL.program, 'uTime'),
        stage: stagesGL.gl.getUniformLocation(stagesGL.program, 'uStage'),
        ptr: stagesGL.gl.getUniformLocation(stagesGL.program, 'uPtr'),
      }
    : null;

  let introVisible = true;
  let stagesVisible = false;
  let outroVisible = false;
  let targetPtrX = 0.62;
  let targetPtrY = 0.44;
  let ptrX = 0.62;
  let ptrY = 0.44;
  let stageProgress = 0;
  let smoothStage = 0;
  let activeIndex = 0;
  let rafId = 0;
  const startTime = performance.now();

  function resizeCanvas(canvas: HTMLCanvasElement | null, surface: ReturnType<typeof createWebGLSurface>) {
    if (!canvas || !surface) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      surface.gl.viewport(0, 0, w, h);
    }
  }

  function applyStageUI(index: number) {
    const clamped = Math.max(0, Math.min(STAGE_META.length - 1, index));
    activeIndex = clamped;
    chapters.forEach((chapter, idx) => {
      chapter.classList.toggle('is-active', idx === clamped);
    });
    spineLinks.forEach((link, idx) => {
      const current = idx === clamped;
      link.classList.toggle('is-active', current);
      if (current) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    });
    if (spineDot && spineLinks[clamped]) {
      const list = spineLinks[clamped].closest('ol');
      if (list) {
        const listRect = list.getBoundingClientRect();
        const itemRect = spineLinks[clamped].getBoundingClientRect();
        const y = itemRect.top - listRect.top + itemRect.height * 0.5;
        spineDot.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) translateY(-50%)`;
      }
    }
    const meta = STAGE_META[clamped];
    if (numEl && numEl.textContent !== meta.num) {
      numEl.textContent = meta.num;
    }
    if (captionEl && captionEl.textContent !== meta.caption) {
      captionEl.textContent = meta.caption;
    }
  }

  function computeScrollMetrics() {
    const vh = window.innerHeight || 900;
    let introScroll = 0;
    let outroScroll = 0;

    if (introSection) {
      const r = introSection.getBoundingClientRect();
      introScroll = Math.max(0, Math.min(1, -r.top / Math.max(r.height, 1)));
      introSection.style.setProperty('--intro-exit', getState().reduced ? '0' : introScroll.toFixed(3));
    }

    if (outroSection) {
      const r = outroSection.getBoundingClientRect();
      outroScroll = Math.max(0, Math.min(1, (vh - r.top) / Math.max(vh + r.height, 1)));
    }

    if (chapters.length) {
      const anchor = vh * 0.44;
      let closest = 0;
      let minDist = Infinity;
      chapters.forEach((ch, idx) => {
        const r = ch.getBoundingClientRect();
        const mid = r.top + Math.min(r.height * 0.36, 220);
        const dist = Math.abs(mid - anchor);
        if (dist < minDist) {
          minDist = dist;
          closest = idx;
        }
      });

      const firstTop = chapters[0].getBoundingClientRect().top;
      const lastTop = chapters[chapters.length - 1].getBoundingClientRect().top;
      const span = Math.max(1, lastTop - firstTop);
      stageProgress = Math.max(0, Math.min(chapters.length - 1, ((anchor - firstTop) / span) * (chapters.length - 1)));

      if (closest !== activeIndex) {
        applyStageUI(closest);
      }
    }

    return { introScroll, outroScroll };
  }

  function render(now: number) {
    rafId = 0;
    const reduced = getState().reduced;
    const elapsed = reduced ? 0 : (now - startTime) * 0.001;
    const { introScroll, outroScroll } = computeScrollMetrics();

    ptrX += (targetPtrX - ptrX) * (reduced ? 1 : 0.07);
    ptrY += (targetPtrY - ptrY) * (reduced ? 1 : 0.07);
    smoothStage += (stageProgress - smoothStage) * (reduced ? 1 : 0.09);

    if (introGL && introUniforms && introVisible) {
      resizeCanvas(introCanvas, introGL);
      introGL.gl.useProgram(introGL.program);
      introGL.gl.uniform2f(introUniforms.res, introCanvas!.width, introCanvas!.height);
      introGL.gl.uniform1f(introUniforms.time, elapsed);
      introGL.gl.uniform1f(introUniforms.scroll, reduced ? 0 : introScroll);
      introGL.gl.uniform2f(introUniforms.ptr, ptrX, ptrY);
      introGL.gl.uniform1f(introUniforms.variant, 0.0);
      introGL.gl.drawArrays(introGL.gl.TRIANGLES, 0, 3);
      introCanvas!.classList.add('ready');
    }

    if (stagesGL && stagesUniforms && stagesVisible) {
      resizeCanvas(stagesCanvas, stagesGL);
      stagesGL.gl.useProgram(stagesGL.program);
      stagesGL.gl.uniform2f(stagesUniforms.res, stagesCanvas!.width, stagesCanvas!.height);
      stagesGL.gl.uniform1f(stagesUniforms.time, elapsed);
      stagesGL.gl.uniform1f(stagesUniforms.stage, smoothStage);
      stagesGL.gl.uniform2f(stagesUniforms.ptr, ptrX, ptrY);
      stagesGL.gl.drawArrays(stagesGL.gl.TRIANGLES, 0, 3);
      stagesCanvas!.classList.add('ready');
    }

    if (outroGL && outroUniforms && outroVisible) {
      resizeCanvas(outroCanvas, outroGL);
      outroGL.gl.useProgram(outroGL.program);
      outroGL.gl.uniform2f(outroUniforms.res, outroCanvas!.width, outroCanvas!.height);
      outroGL.gl.uniform1f(outroUniforms.time, elapsed);
      outroGL.gl.uniform1f(outroUniforms.scroll, reduced ? 0 : outroScroll);
      outroGL.gl.uniform2f(outroUniforms.ptr, ptrX, ptrY);
      outroGL.gl.uniform1f(outroUniforms.variant, 1.0);
      outroGL.gl.drawArrays(outroGL.gl.TRIANGLES, 0, 3);
      outroCanvas!.classList.add('ready');
    }

    if (!reduced && (introVisible || stagesVisible || outroVisible)) {
      rafId = requestAnimationFrame(render);
    }
  }

  function kick() {
    if (!rafId) rafId = requestAnimationFrame(render);
  }

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.target === introSection) introVisible = entry.isIntersecting;
        if (entry.target === stagesSection) stagesVisible = entry.isIntersecting;
        if (entry.target === outroSection) outroVisible = entry.isIntersecting;
      }
      if (introVisible || stagesVisible || outroVisible) kick();
    },
    { rootMargin: '18% 0px 18% 0px' },
  );

  if (introSection) io.observe(introSection);
  if (stagesSection) io.observe(stagesSection);
  if (outroSection) io.observe(outroSection);

  const onPointerMove = (e: PointerEvent) => {
    if (getState().reduced || e.pointerType !== 'mouse') return;
    targetPtrX = Math.max(0.08, Math.min(0.92, e.clientX / Math.max(window.innerWidth, 1)));
    targetPtrY = Math.max(0.08, Math.min(0.92, 1 - e.clientY / Math.max(window.innerHeight, 1)));
  };

  const onScroll = () => {
    computeScrollMetrics();
    kick();
  };

  const onResize = () => {
    applyStageUI(activeIndex);
    kick();
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);

  applyStageUI(0);
  kick();

  return () => {
    if (rafId) cancelAnimationFrame(rafId);
    io.disconnect();
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onResize);
    introGL?.dispose();
    stagesGL?.dispose();
    outroGL?.dispose();
  };
}
