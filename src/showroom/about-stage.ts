import { createWebGLSurface } from '../utils/webgl-surface';
import type { MotionState } from '../utils/motion-contract';

/**
 * Unified Architectural Topographic Silk & Magnetic Brass Contour Shader
 * for the entire .about-body sheet sliding smoothly up over the sticky hero portrait.
 *
 * Distinct from Approach's broad glass caustics: renders a crisp, tactile,
 * 3D-projected obsidian-plum surface etched with luminous flowing topographic
 * contour threads that physically ripple and brighten toward your cursor and
 * pull into a tight focal convergence when BE & VAMPED unite.
 */
const ABOUT_TOPOGRAPHIC_FRAGMENT = `
  precision mediump float;
  varying vec2 uv;
  uniform vec2 uRes;
  uniform float uTime;
  uniform float uScroll;
  uniform float uJoin;
  uniform float uBelief;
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
    float t = uTime * 0.14;

    // Deep obsidian-plum velvet base + molten brass/ivory contour highlights
    vec3 obsidian = vec3(0.074, 0.052, 0.070);
    vec3 plum     = vec3(0.132, 0.092, 0.122);
    vec3 wine     = vec3(0.228, 0.148, 0.172);
    vec3 brass    = vec3(0.761, 0.604, 0.384); // #c29a62
    vec3 bronze   = vec3(0.886, 0.710, 0.580); // #e2b594
    vec3 ivory    = vec3(0.953, 0.918, 0.871); // #f2e9dd

    // Magnetic pointer warp pulls the sculpted field softly toward the cursor
    vec2 toPtr = q - ptr;
    float ptrDist = length(toPtr);
    float mag = exp(-ptrDist * ptrDist * 5.2);
    vec2 p = q - toPtr * mag * 0.16;

    // Sculpted 3D elevation field with scroll parallax depth
    vec2 flow = p * 1.85 + vec2(t * 0.22, -uScroll * 1.45);
    float h1 = fbm(flow);
    float h2 = fbm(flow * 1.45 + vec2(h1 * 1.35, -t * 0.28));
    float elev = h1 * 0.55 + h2 * 0.45 + mag * 0.22;

    // Crisp topographic contour lines etched across the elevation surface
    float freq = 15.0;
    float contourWave = abs(fract(elev * freq - 0.5) - 0.5);
    float thinLine = smoothstep(0.055, 0.008, contourWave);
    // Secondary major contour ridge every 3rd band
    float majorWave = abs(fract(elev * (freq * 0.333) - 0.5) - 0.5);
    float majorLine = smoothstep(0.032, 0.004, majorWave);

    // Subtle specular sheen along elevation slope (reacts to pointer light)
    float slope = clamp((h2 - h1) * 2.2 + 0.5, 0.0, 1.0);
    float pointerPool = exp(-ptrDist * ptrDist * 2.4);

    // Subtle convergence meridian energy when BE + VAMPED meet
    float sep = mix(0.48, 0.03, uJoin);
    float dL = abs(q.x + sep - (h1 - 0.5) * 0.12);
    float dR = abs(q.x - sep + (h1 - 0.5) * 0.12);
    float twinArc = (exp(-dL * 18.0) + exp(-dR * 18.0)) * uBelief * 0.28;
    float unionGlow = exp(-length(q * vec2(0.85, 1.15)) * 2.6) * smoothstep(0.4, 1.0, uJoin) * uBelief * 0.24;

    vec3 col = mix(obsidian, plum, smoothstep(-0.75, 0.85, slope - q.y * 0.28));
    col = mix(col, wine, pointerPool * 0.36 + unionGlow * 0.8);

    // Etch fine brushed-brass & warm-ivory topographic threads (brightest near cursor)
    float lineVisibility = 0.22 + pointerPool * 0.58 + slope * 0.20;
    col += brass * thinLine * 0.16 * lineVisibility;
    col += mix(bronze, ivory, 0.45) * majorLine * (0.24 * lineVisibility + pointerPool * 0.18);
    col += brass * (twinArc + unionGlow * 0.45);

    // Keep deep calm contrast along edges and text zones
    float vig = smoothstep(1.25, 0.35, length(q * vec2(0.75, 0.95)));
    col = mix(obsidian, col, 0.52 + 0.48 * vig);

    float grain = (hash(gl_FragCoord.xy * 0.85 + fract(uTime * 0.02)) - 0.5) * 0.014;
    gl_FragColor = vec4(col + grain, 1.0);
  }
`;

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function initAboutExperience(getState: () => MotionState): () => void {
  if (!document.body.classList.contains('about-page')) return () => {};

  const heroSection = document.querySelector<HTMLElement>('.about-hero');
  const bodySheet = document.querySelector<HTMLElement>('.about-body');
  const bodyCanvas = document.querySelector<HTMLCanvasElement>('[data-about-topo-canvas]');
  const beliefSection = document.querySelector<HTMLElement>('#idea-behind-the-name');
  const principleRows = Array.from(document.querySelectorAll<HTMLElement>('.about-principle-row'));

  const glSurface = bodyCanvas ? createWebGLSurface(bodyCanvas, ABOUT_TOPOGRAPHIC_FRAGMENT) : undefined;
  const uniforms = glSurface
    ? {
        res: glSurface.gl.getUniformLocation(glSurface.program, 'uRes'),
        time: glSurface.gl.getUniformLocation(glSurface.program, 'uTime'),
        scroll: glSurface.gl.getUniformLocation(glSurface.program, 'uScroll'),
        join: glSurface.gl.getUniformLocation(glSurface.program, 'uJoin'),
        belief: glSurface.gl.getUniformLocation(glSurface.program, 'uBelief'),
        ptr: glSurface.gl.getUniformLocation(glSurface.program, 'uPtr'),
      }
    : null;

  let bodyVisible = false;
  let targetPtrX = 0.62;
  let targetPtrY = 0.44;
  let ptrX = 0.62;
  let ptrY = 0.44;
  let targetScroll = 0;
  let smoothScroll = 0;
  let targetBelief = 0;
  let smoothBelief = 0;
  let targetJoin = 0;
  let smoothJoin = 0;
  let rafId = 0;
  const startTime = performance.now();

  function resizeCanvas() {
    if (!bodyCanvas || !glSurface) return;
    const r = bodyCanvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(1, Math.round(r.width * dpr));
    const h = Math.max(1, Math.round(r.height * dpr));
    if (bodyCanvas.width !== w || bodyCanvas.height !== h) {
      bodyCanvas.width = w;
      bodyCanvas.height = h;
      glSurface.gl.viewport(0, 0, w, h);
    }
  }

  function updateScroll() {
    const vh = window.innerHeight || 900;
    const reduced = getState().reduced;

    // Flipped parallax: Hero sits ON TOP and glides cleanly UPWARD at natural scroll
    // speed (never chopped across the portrait), while the portrait drifts subtly
    // inside its frame and cleanly uncovers the Topographic Silk sheet below.
    if (heroSection) {
      const hr = heroSection.getBoundingClientRect();
      const lift = clamp01(-hr.top / Math.max(hr.height, 1));
      heroSection.style.setProperty('--hero-lift', reduced ? '0' : lift.toFixed(3));
    }

    if (bodySheet) {
      const br = bodySheet.getBoundingClientRect();
      targetScroll = clamp01(-br.top / Math.max(br.height - vh, 1));
    }

    if (beliefSection) {
      if (reduced) {
        targetBelief = 0.5;
        targetJoin = 1;
        beliefSection.style.setProperty('--join', '1');
        beliefSection.dataset.joined = 'true';
      } else {
        const r = beliefSection.getBoundingClientRect();
        const enterIn = smoothstep(vh * 1.05, vh * 0.28, r.top);
        const exitOut = smoothstep(-r.height * 0.25, vh * 0.58, r.bottom);
        targetBelief = clamp01(enterIn * exitOut);

        const rawJoin = clamp01((vh * 0.92 - r.top) / (vh * 0.72));
        targetJoin = smoothstep(0.04, 0.92, rawJoin);
      }
    }

    principleRows.forEach((row) => {
      if (reduced) {
        row.classList.add('is-in');
        return;
      }
      const r = row.getBoundingClientRect();
      if (r.top < vh * 0.9) {
        row.classList.add('is-in');
      }
    });
  }

  function render(now: number) {
    rafId = 0;
    const reduced = getState().reduced;
    const elapsed = reduced ? 0 : (now - startTime) * 0.001;
    updateScroll();

    const k = reduced ? 1 : 0.1;
    ptrX += (targetPtrX - ptrX) * (reduced ? 1 : 0.08);
    ptrY += (targetPtrY - ptrY) * (reduced ? 1 : 0.08);
    smoothScroll += (targetScroll - smoothScroll) * k;
    smoothBelief += (targetBelief - smoothBelief) * k;
    smoothJoin += (targetJoin - smoothJoin) * k;

    if (beliefSection && !reduced) {
      const snapped = smoothJoin > 0.992 ? 1 : smoothJoin < 0.005 ? 0 : smoothJoin;
      beliefSection.style.setProperty('--join', snapped.toFixed(4));
      beliefSection.dataset.joined = snapped >= 0.88 ? 'true' : 'false';
    }

    if (glSurface && uniforms && bodyCanvas && bodyVisible) {
      resizeCanvas();
      glSurface.gl.useProgram(glSurface.program);
      glSurface.gl.uniform2f(uniforms.res, bodyCanvas.width, bodyCanvas.height);
      glSurface.gl.uniform1f(uniforms.time, elapsed);
      glSurface.gl.uniform1f(uniforms.scroll, reduced ? 0.2 : smoothScroll);
      glSurface.gl.uniform1f(uniforms.join, reduced ? 1 : smoothJoin);
      glSurface.gl.uniform1f(uniforms.belief, reduced ? 0.3 : smoothBelief);
      glSurface.gl.uniform2f(uniforms.ptr, ptrX, ptrY);
      glSurface.gl.drawArrays(glSurface.gl.TRIANGLES, 0, 3);
      bodyCanvas.classList.add('ready');
    }

    if (!reduced && bodyVisible) {
      rafId = requestAnimationFrame(render);
    }
  }

  function kick() {
    if (!rafId) rafId = requestAnimationFrame(render);
  }

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.target === bodySheet) bodyVisible = entry.isIntersecting;
      }
      if (bodyVisible) kick();
    },
    { rootMargin: '25% 0px 25% 0px' },
  );

  if (bodySheet) io.observe(bodySheet);

  const onPointerMove = (e: PointerEvent) => {
    if (getState().reduced || e.pointerType !== 'mouse') return;
    targetPtrX = Math.max(0.04, Math.min(0.96, e.clientX / Math.max(window.innerWidth, 1)));
    targetPtrY = Math.max(0.04, Math.min(0.96, 1 - e.clientY / Math.max(window.innerHeight, 1)));
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', kick);

  updateScroll();
  kick();

  return () => {
    if (rafId) cancelAnimationFrame(rafId);
    io.disconnect();
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('scroll', kick);
    window.removeEventListener('resize', kick);
    glSurface?.dispose();
  };
}
