import { createWebGLSurface } from '../utils/webgl-surface';
import {
  getMotionState,
  mountPointerLight,
  subscribeMotionState,
  type MotionState,
} from '../utils/motion-contract';

const FOOTER_TOPO_FRAGMENT = `
  precision mediump float;
  varying vec2 uv;
  uniform vec2 uRes;
  uniform float uTime;
  uniform vec2 uPtr;
  uniform float uGlow;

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

    vec3 obsidian = vec3(0.086, 0.060, 0.082); // #160f15
    vec3 plum     = vec3(0.145, 0.100, 0.135);
    vec3 wine     = vec3(0.240, 0.156, 0.180);
    vec3 brass    = vec3(0.761, 0.604, 0.384);
    vec3 bronze   = vec3(0.894, 0.722, 0.588);

    vec2 toPtr = q - ptr;
    float ptrDist = length(toPtr);
    float mag = exp(-ptrDist * ptrDist * 4.2);
    vec2 p = q - toPtr * mag * 0.14;

    vec2 flow = p * 1.48 + vec2(t * 0.16, -t * 0.09);
    float h1 = fbm(flow);
    float h2 = fbm(flow * 1.42 + vec2(h1 * 1.30, -t * 0.20));
    float elev = h1 * 0.56 + h2 * 0.44 + mag * 0.18;

    float freq = 12.0;
    float thin = smoothstep(0.050, 0.008, abs(fract(elev * freq - 0.5) - 0.5));
    float major = smoothstep(0.028, 0.004, abs(fract(elev * (freq * 0.333) - 0.5) - 0.5));

    float pool = exp(-length((q - vec2(0.24, 0.08)) * vec2(0.82, 1.0)) * 1.55);
    float bloom = exp(-length((q - vec2(0.06, 0.04)) * vec2(0.66, 0.90)) * 1.42) * uGlow;
    float ptrPool = exp(-ptrDist * ptrDist * 2.2);
    float slope = clamp((h2 - h1) * 1.8 + 0.5, 0.0, 1.0);

    vec3 col = mix(obsidian, plum, smoothstep(-0.65, 0.85, slope + pool * 0.32 + bloom * 0.24));
    col = mix(col, wine, pool * 0.28 + ptrPool * 0.26);
    col += mix(wine, brass, 0.44) * bloom * 0.30;

    float vis = 0.16 + pool * 0.36 + ptrPool * 0.42 + bloom * 0.28;
    col += brass * thin * (0.16 + 0.22 * uGlow) * vis;
    col += mix(bronze, vec3(0.98, 0.93, 0.84), 0.36 * uGlow) * major * (0.24 * vis + 0.34 * bloom + ptrPool * 0.18);

    float grain = (hash(gl_FragCoord.xy * 0.85 + fract(uTime * 0.02)) - 0.5) * 0.014;
    gl_FragColor = vec4(col + grain, 1.0);
  }
`;

const FOOTER_PAPER_TOPO_FRAGMENT = `
  precision mediump float;
  varying vec2 uv;
  uniform vec2 uRes;
  uniform float uTime;
  uniform vec2 uPtr;
  uniform float uGlow;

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
    float t = uTime * 0.09;

    vec3 linen = vec3(0.929, 0.910, 0.871); // #ede8de
    vec3 sand  = vec3(0.878, 0.828, 0.762);
    vec3 brass = vec3(0.665, 0.495, 0.285);

    vec2 toPtr = q - ptr;
    float ptrDist = length(toPtr);
    float mag = exp(-ptrDist * ptrDist * 4.2);
    vec2 p = q - toPtr * mag * 0.11;

    vec2 flow = p * 1.42 + vec2(t * 0.14, -t * 0.08);
    float h1 = fbm(flow);
    float h2 = fbm(flow * 1.42 + vec2(h1 * 1.25, -t * 0.18));
    float elev = h1 * 0.56 + h2 * 0.44 + mag * 0.16;

    float thin = smoothstep(0.050, 0.008, abs(fract(elev * 11.5 - 0.5) - 0.5));
    float major = smoothstep(0.030, 0.004, abs(fract(elev * 3.83 - 0.5) - 0.5));
    float ptrPool = exp(-ptrDist * ptrDist * 2.2);

    vec3 col = mix(linen, sand, smoothstep(0.18, 0.88, h1 * 0.65 + ptrPool * 0.25));
    float vis = 0.26 + ptrPool * 0.42;
    col = mix(col, brass, clamp((thin * 0.20 + major * 0.34) * vis, 0.0, 0.44));

    float grain = (hash(gl_FragCoord.xy * 0.85 + fract(uTime * 0.02)) - 0.5) * 0.013;
    gl_FragColor = vec4(col + grain, 1.0);
  }
`;

const clamp = (value: number) => Math.max(0, Math.min(1, value));

const footer = document.querySelector<HTMLElement>('.studio-footer');
const scene = footer?.querySelector<HTMLElement>('.studio-footer__scene');
const indexEl = footer?.querySelector<HTMLElement>('.studio-footer__index');

if (footer && scene && indexEl) {
  mountStudioFooter(footer, scene, indexEl);
}

function mountStudioFooter(footer: HTMLElement, scene: HTMLElement, indexEl: HTMLElement) {
  const cta = scene.querySelector<HTMLElement>('.studio-footer__cta');
  const topoCanvas = scene.querySelector<HTMLCanvasElement>('.studio-footer__topo');
  const paperCanvas = indexEl.querySelector<HTMLCanvasElement>('.studio-footer__paper-topo');

  let motionState: MotionState = getMotionState();
  let footerVisible = false;
  let sceneVisible = false;
  let indexVisible = false;
  let indexReveal = 0;
  let scrollFrame = 0;
  let lastUpper = -1;
  let lastReveal = -1;
  const darkIndexMode = document.body.classList.contains('contact-page');

  // Lazy Obsidian-Plum Topographic Silk canvas inside Footer closing invitation
  let topoSurface: ReturnType<typeof createWebGLSurface>;
  let topoUnavailable = false;
  let topoFrame = 0;
  let topoPrev = 0;
  let topoPhase = 2.4;
  let uRes: WebGLUniformLocation | null = null;
  let uTime: WebGLUniformLocation | null = null;
  let uPtr: WebGLUniformLocation | null = null;
  let uGlow: WebGLUniformLocation | null = null;
  let targetX = 0.64;
  let targetY = 0.56;
  let ptrX = 0.64;
  let ptrY = 0.56;
  let targetGlow = 0;
  let glow = 0;

  // Lazy Warm Paper Topographic Silk canvas inside Footer navigation index
  let paperSurface: ReturnType<typeof createWebGLSurface>;
  let paperUnavailable = false;
  let paperFrame = 0;
  let paperPrev = 0;
  let paperPhase = 5.1;
  let pRes: WebGLUniformLocation | null = null;
  let pTime: WebGLUniformLocation | null = null;
  let pPtr: WebGLUniformLocation | null = null;
  let pGlow: WebGLUniformLocation | null = null;
  let pTargetX = 0.72;
  let pTargetY = 0.52;
  let pPtrX = 0.72;
  let pPtrY = 0.52;

  function ensurePaper() {
    if (!paperCanvas || motionState.saveData) return false;
    if (paperSurface) return true;
    if (paperUnavailable) return false;
    paperSurface = createWebGLSurface(
      paperCanvas,
      darkIndexMode ? FOOTER_TOPO_FRAGMENT : FOOTER_PAPER_TOPO_FRAGMENT,
    );
    if (!paperSurface) {
      paperUnavailable = true;
      return false;
    }
    const { gl, program } = paperSurface;
    pRes = gl.getUniformLocation(program, 'uRes');
    pTime = gl.getUniformLocation(program, 'uTime');
    pPtr = gl.getUniformLocation(program, 'uPtr');
    pGlow = gl.getUniformLocation(program, 'uGlow');
    resizePaper();
    return true;
  }

  function resizePaper() {
    if (!paperSurface || !paperCanvas || !paperCanvas.clientWidth || !paperCanvas.clientHeight) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.35);
    const w = Math.max(1, Math.min(1920, Math.round(paperCanvas.clientWidth * dpr)));
    const h = Math.max(1, Math.min(800, Math.round(paperCanvas.clientHeight * dpr)));
    if (paperCanvas.width !== w || paperCanvas.height !== h) {
      paperCanvas.width = w;
      paperCanvas.height = h;
      paperSurface.gl.viewport(0, 0, w, h);
    }
    drawPaper();
  }

  function drawPaper() {
    if (!paperSurface || !paperCanvas) return;
    pPtrX += (pTargetX - pPtrX) * (motionState.reduced ? 1 : 0.08);
    pPtrY += (pTargetY - pPtrY) * (motionState.reduced ? 1 : 0.08);
    const { gl, program } = paperSurface;
    gl.useProgram(program);
    gl.uniform2f(pRes, paperCanvas.width, paperCanvas.height);
    gl.uniform1f(pTime, motionState.reduced ? 0 : paperPhase);
    gl.uniform2f(pPtr, pPtrX, pPtrY);
    if (pGlow) gl.uniform1f(pGlow, 1.0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!paperCanvas.classList.contains('ready')) paperCanvas.classList.add('ready');
  }

  function tickPaper(now: number) {
    paperFrame = requestAnimationFrame(tickPaper);
    if (paperPrev) paperPhase += Math.min(50, now - paperPrev) * 0.001;
    paperPrev = now;
    drawPaper();
  }

  function ensureTopo() {
    if (!topoCanvas || motionState.saveData) return false;
    if (topoSurface) return true;
    if (topoUnavailable) return false;
    topoSurface = createWebGLSurface(topoCanvas, FOOTER_TOPO_FRAGMENT);
    if (!topoSurface) {
      topoUnavailable = true;
      return false;
    }
    const { gl, program } = topoSurface;
    uRes = gl.getUniformLocation(program, 'uRes');
    uTime = gl.getUniformLocation(program, 'uTime');
    uPtr = gl.getUniformLocation(program, 'uPtr');
    uGlow = gl.getUniformLocation(program, 'uGlow');
    resizeTopo();
    return true;
  }

  function resizeTopo() {
    if (!topoSurface || !topoCanvas || !topoCanvas.clientWidth || !topoCanvas.clientHeight) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.35);
    const w = Math.max(1, Math.min(1920, Math.round(topoCanvas.clientWidth * dpr)));
    const h = Math.max(1, Math.min(1080, Math.round(topoCanvas.clientHeight * dpr)));
    if (topoCanvas.width !== w || topoCanvas.height !== h) {
      topoCanvas.width = w;
      topoCanvas.height = h;
      topoSurface.gl.viewport(0, 0, w, h);
    }
    drawTopo();
  }

  function drawTopo() {
    if (!topoSurface || !topoCanvas) return;
    ptrX += (targetX - ptrX) * (motionState.reduced ? 1 : 0.08);
    ptrY += (targetY - ptrY) * (motionState.reduced ? 1 : 0.08);
    const desiredGlow = motionState.reduced || darkIndexMode ? 1.0 : targetGlow;
    glow += (desiredGlow - glow) * (motionState.reduced ? 1 : 0.07);
    const { gl, program } = topoSurface;
    gl.useProgram(program);
    gl.uniform2f(uRes, topoCanvas.width, topoCanvas.height);
    gl.uniform1f(uTime, motionState.reduced ? 0 : topoPhase);
    gl.uniform2f(uPtr, ptrX, ptrY);
    if (uGlow) gl.uniform1f(uGlow, glow);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!topoCanvas.classList.contains('ready')) topoCanvas.classList.add('ready');
  }

  function tickTopo(now: number) {
    topoFrame = requestAnimationFrame(tickTopo);
    if (topoPrev) topoPhase += Math.min(50, now - topoPrev) * 0.001;
    topoPrev = now;
    drawTopo();
  }

  function buildSceneDualArch(upperProgress: number, lowerProgress: number): string {
    const topPts: string[] = [];
    const botPts: string[] = [];
    const steps = 12;
    // Upper arch softens subtly as the closing stage enters view
    const topDip = 0.56 - upperProgress * 0.14;
    const topPeak = 0.12;
    // Lower concave arch breathes subtly as the grounded footer enters view
    const botPeak = 0.66 - lowerProgress * 0.18;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = (t * 100).toFixed(2);
      const arch = Math.sin(t * Math.PI);
      const topY = (topDip - (topDip - topPeak) * arch).toFixed(3);
      topPts.push(`${x}% calc(var(--edge-depth) * ${topY})`);
    }
    for (let i = steps; i >= 0; i--) {
      const t = i / steps;
      const x = (t * 100).toFixed(2);
      const arch = Math.sin(t * Math.PI);
      const botLift = (botPeak * arch).toFixed(3);
      botPts.push(`${x}% calc(100% - var(--lower-edge-depth) * ${botLift})`);
    }
    return `polygon(${topPts.join(',')},${botPts.join(',')})`;
  }

  function applyStaticEdges() {
    footer.style.setProperty('--scene-cut-outline', buildSceneDualArch(0.6, 0.4));
    lastUpper = -1;
    lastReveal = -1;
  }

  function renderScroll() {
    scrollFrame = 0;
    if (motionState.reduced) {
      applyStaticEdges();
      return;
    }

    if (darkIndexMode) return;

    const vh = Math.max(1, window.innerHeight);
    const footerTop = footer.getBoundingClientRect().top;
    const sceneTop = scene.getBoundingClientRect().top;
    const indexTop = indexEl.getBoundingClientRect().top;
    const upperSnapped = Math.round(clamp((vh - footerTop) / (vh * 0.86)) * 200) / 200;
    const lowerSnapped = Math.round(clamp((vh - indexTop) / (vh * 0.72)) * 200) / 200;
    targetGlow = clamp((vh - sceneTop) / (vh * 0.72));

    if (upperSnapped !== lastUpper || lowerSnapped !== lastReveal) {
      lastUpper = upperSnapped;
      lastReveal = lowerSnapped;
      footer.style.setProperty('--scene-cut-outline', buildSceneDualArch(upperSnapped, lowerSnapped));
    }
  }

  function scheduleScroll() {
    if (!scrollFrame && footerVisible && !darkIndexMode && !motionState.reduced) {
      scrollFrame = requestAnimationFrame(renderScroll);
    }
  }

  function syncAtmosphere() {
    const moving = !darkIndexMode && sceneVisible && !motionState.reduced && !document.hidden;
    scene.classList.toggle('is-moving', moving);

    cancelAnimationFrame(topoFrame);
    topoFrame = 0;
    topoPrev = 0;
    if (!darkIndexMode && sceneVisible && ensureTopo()) {
      drawTopo();
      if (moving) topoFrame = requestAnimationFrame(tickTopo);
    }

    cancelAnimationFrame(paperFrame);
    paperFrame = 0;
    paperPrev = 0;
    if (indexVisible && ensurePaper()) {
      drawPaper();
      if (!motionState.reduced && !document.hidden) paperFrame = requestAnimationFrame(tickPaper);
    }
  }

  // Pointer-driven warm reflection on scene & CTA (completely inert on touch / reduced motion)
  mountPointerLight(cta ? [scene, cta] : [scene], () => motionState.reduced);

  scene.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType !== 'mouse' || motionState.reduced) return;
      const rect = scene.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        targetX = clamp((event.clientX - rect.left) / rect.width);
        targetY = clamp(1 - (event.clientY - rect.top) / rect.height);
      }
    },
    { passive: true },
  );

  indexEl.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType !== 'mouse' || motionState.reduced) return;
      const rect = indexEl.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        pTargetX = clamp((event.clientX - rect.left) / rect.width);
        pTargetY = clamp(1 - (event.clientY - rect.top) / rect.height);
      }
    },
    { passive: true },
  );

  if (topoCanvas) new ResizeObserver(resizeTopo).observe(topoCanvas);
  if (paperCanvas) new ResizeObserver(resizePaper).observe(paperCanvas);

  subscribeMotionState(state => {
    motionState = state;
    if (state.reduced) {
      if (scrollFrame) {
        cancelAnimationFrame(scrollFrame);
        scrollFrame = 0;
      }
      applyStaticEdges();
    } else {
      scheduleScroll();
    }
    syncAtmosphere();
  });

  document.addEventListener('visibilitychange', syncAtmosphere);
  window.addEventListener('scroll', scheduleScroll, { passive: true });
  window.addEventListener('resize', scheduleScroll, { passive: true });

  new IntersectionObserver(
    ([entry]) => {
      footerVisible = Boolean(entry?.isIntersecting);
      if (footerVisible) scheduleScroll();
    },
    { rootMargin: '15% 0px 15% 0px' },
  ).observe(footer);

  new IntersectionObserver(
    ([entry]) => {
      sceneVisible = Boolean(entry?.isIntersecting);
      if (sceneVisible) {
        const vh = Math.max(1, window.innerHeight);
        targetGlow = clamp((vh - scene.getBoundingClientRect().top) / (vh * 0.72));
      }
      syncAtmosphere();
    },
    { rootMargin: '220px 0px' },
  ).observe(scene);

  new IntersectionObserver(
    ([entry]) => {
      indexVisible = Boolean(entry?.isIntersecting);
      syncAtmosphere();
    },
    { rootMargin: '220px 0px' },
  ).observe(indexEl);

  // Coordinated heading & contact arrival (honors reduced & paused motion)
  const entrance = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return;
      entrance.disconnect();
      if (motionState.reduced) return;

      const easing = 'cubic-bezier(.19,.78,.22,1)';
      scene.querySelectorAll('.studio-footer__line > *').forEach((line, index) => {
        line.animate([{ transform: 'translateY(104%) skewY(2.2deg)' }, { transform: 'none' }], {
          duration: 1020,
          delay: index * 150,
          easing,
          fill: 'backwards',
        });
      });
      scene.querySelector('.studio-footer__contact')?.animate(
        [
          { transform: 'translateY(16px)', opacity: 0.45 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 920, delay: 170, easing },
      );
    },
    { threshold: 0.22 },
  );
  entrance.observe(scene);

  // Subtle staggered column arrival as the grounded footer index enters view
  const indexEntrance = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return;
      indexEntrance.disconnect();
      if (motionState.reduced) return;

      const easing = 'cubic-bezier(.19,.78,.22,1)';
      indexEl.querySelectorAll('.studio-footer__index-inner > *').forEach((col, i) => {
        col.animate(
          [
            { transform: 'translateY(10px)', opacity: 0.72 },
            { transform: 'none', opacity: 1 },
          ],
          {
            duration: 480,
            delay: i * 35,
            easing,
          },
        );
      });
    },
    { threshold: 0.02 },
  );
  indexEntrance.observe(indexEl);

  renderScroll();
}
