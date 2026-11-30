import { createWebGLSurface } from '../utils/webgl-surface';
import { getMotionState, subscribeMotionState, type MotionState } from '../utils/motion-contract';

/**
 * Work Exhibition Room — Matte Obsidian-Plum Gallery Wall with Opening Topographic Whisper.
 * At the top opening ("The work."), delicate wide-spaced brushed-brass topographic
 * contours sweep behind the display headline; as you scroll down into the four
 * projects, the contours gracefully dissolve into calm, warm-lit gallery plaster
 * so the real project films command 100% of the room.
 */
const WORK_GALLERY_FRAGMENT = `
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
      p = mat2(0.80, -0.60, 0.60, 0.80) * p * 2.0 + vec2(2.2, 4.4);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float aspect = uRes.x / max(uRes.y, 1.0);
    vec2 q = (uv - 0.5) * vec2(aspect, 1.0);
    vec2 ptr = (uPtr - 0.5) * vec2(aspect, 1.0);
    float t = uTime * 0.11;

    vec3 obsidian  = vec3(0.074, 0.052, 0.071); // #130d12
    vec3 plum      = vec3(0.140, 0.098, 0.130);
    vec3 warmUmber = vec3(0.245, 0.165, 0.178);
    vec3 brass     = vec3(0.761, 0.604, 0.384);
    vec3 bronze    = vec3(0.894, 0.722, 0.588);

    // Wide architectural plaster clouds + warm gallery spotlight drift
    vec2 flow = q * 1.35 + vec2(t * 0.14, -uScroll * 0.55 - t * 0.08);
    float h1 = fbm(flow);
    float h2 = fbm(flow * 1.45 + vec2(h1 * 1.25, -t * 0.18));

    float topPresence = exp(-uScroll * 2.2);
    vec2 toPtr = q - ptr;
    float ptrDist = length(toPtr);
    float ptrGlow = exp(-ptrDist * ptrDist * 2.1);

    vec2 beamA = vec2(sin(t * 0.5) * 0.32, 0.24 - uScroll * 0.18);
    float lightA = exp(-length((q - beamA) * vec2(0.76, 1.0)) * 1.55);

    vec3 col = mix(obsidian, plum, smoothstep(0.15, 0.88, h1 * 0.68 + lightA * 0.38));
    col = mix(col, warmUmber, (lightA * 0.26 + ptrGlow * 0.24) * (0.55 + 0.45 * h2));

    // Delicate brushed-brass contour whisper anchored to the opening cover, fading calmly as work enters
    float mag = exp(-ptrDist * ptrDist * 4.5);
    float elev = h1 * 0.56 + h2 * 0.44 + mag * 0.18;
    float thin = smoothstep(0.048, 0.008, abs(fract(elev * 13.0 - 0.5) - 0.5));
    float major = smoothstep(0.028, 0.004, abs(fract(elev * 4.33 - 0.5) - 0.5));

    float contourVis = topPresence * (0.20 + ptrGlow * 0.38 + lightA * 0.22) + ptrGlow * 0.12;
    col += brass * thin * 0.16 * contourVis;
    col += bronze * major * 0.24 * contourVis;

    // Gentle gallery vignette
    float vig = smoothstep(1.42, 0.34, length(q * vec2(0.74, 0.94)));
    col = mix(obsidian, col, 0.56 + 0.44 * vig);

    float grain = (hash(gl_FragCoord.xy * 0.88 + fract(uTime * 0.015)) - 0.5) * 0.015;
    gl_FragColor = vec4(col + grain, 1.0);
  }
`;

/**
 * Liquid Glass Print — Real-Time WebGL Optics on Real Project Photography & Films.
 * Renders the exact real project image/video crisp at rest (zero permanent blur),
 * and on pointer sweep or scroll motion bends light through a subtle physical
 * liquid-glass lens with velocity inertia, optical RGB edge dispersion, and warm
 * brushed-brass specular catchlight.
 */
const LIQUID_PRINT_FRAGMENT = `
  precision mediump float;
  varying vec2 uv;
  uniform sampler2D uTex;
  uniform vec2 uRes;
  uniform vec2 uTexRes;
  uniform float uTime;
  uniform vec2 uPtr;
  uniform vec2 uVel;
  uniform float uHover;

  vec2 coverUv(vec2 p, vec2 viewRes, vec2 texRes) {
    float viewAsp = viewRes.x / max(viewRes.y, 1.0);
    float texAsp = texRes.x / max(texRes.y, 1.0);
    vec2 s = p - 0.5;
    if (viewAsp > texAsp) {
      s.y *= texAsp / viewAsp;
    } else {
      s.x *= viewAsp / texAsp;
    }
    return clamp(s + 0.5, 0.001, 0.999);
  }

  void main() {
    float aspect = uRes.x / max(uRes.y, 1.0);
    vec2 p = vec2(uv.x, 1.0 - uv.y);
    vec2 baseUv = coverUv(p, uRes, uTexRes);

    vec2 delta = (p - uPtr) * vec2(aspect, 1.0);
    float dist = length(delta);

    // Physical liquid lens ripple driven by pointer proximity & velocity
    float speed = clamp(length(uVel) * 14.0, 0.0, 1.6);
    float energy = uHover * (0.38 + speed * 0.85);
    float ripple = sin(dist * 24.0 - uTime * 3.8) * exp(-dist * 4.4) * 0.014 * energy;
    float lens = exp(-dist * dist * 7.2) * 0.022 * energy;
    vec2 dir = dist > 0.0005 ? delta / dist : vec2(0.0);

    vec2 disp = (dir * (ripple - lens) + uVel * exp(-dist * 3.4) * 0.14) * uHover;
    float dispAmt = length(disp);

    // Micro chromatic glass dispersion only along displaced refraction edges
    vec2 rUv = clamp(baseUv + disp * 1.18, 0.001, 0.999);
    vec2 gUv = clamp(baseUv + disp * 1.00, 0.001, 0.999);
    vec2 bUv = clamp(baseUv + disp * 0.82, 0.001, 0.999);

    vec3 col = vec3(
      texture2D(uTex, rUv).r,
      texture2D(uTex, gUv).g,
      texture2D(uTex, bUv).b
    );

    // Warm brushed-brass optical catchlight grazing the refracted crest
    float crest = smoothstep(0.002, 0.018, dispAmt);
    float gloss = exp(-dist * dist * 6.8) * uHover;
    vec3 brassLight = vec3(0.92, 0.77, 0.59);
    col += brassLight * (crest * 0.18 + gloss * 0.085);

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function mountWorkStage() {
  if (!document.body.classList.contains('work-page')) return;

  let motionState: MotionState = getMotionState();
  if (motionState.saveData) return;

  mountWorkBackdrop(motionState);
  mountLiquidProjectPrints(motionState);
}

function mountWorkBackdrop(initialState: MotionState) {
  const canvas = document.querySelector<HTMLCanvasElement>('.page-optics[data-optics="work"]');
  if (!canvas) return;
  canvas.hidden = false;

  const surface = createWebGLSurface(canvas, WORK_GALLERY_FRAGMENT);
  if (!surface) return;
  const { gl, program } = surface;

  const uRes = gl.getUniformLocation(program, 'uRes');
  const uTime = gl.getUniformLocation(program, 'uTime');
  const uScroll = gl.getUniformLocation(program, 'uScroll');
  const uPtr = gl.getUniformLocation(program, 'uPtr');

  let motionState = initialState;
  let targetX = 0.62;
  let targetY = 0.64;
  let ptrX = targetX;
  let ptrY = targetY;
  let phase = 0;
  let prev = 0;
  let frame = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.35);
    const w = Math.max(1, Math.min(1920, Math.round(window.innerWidth * dpr)));
    const h = Math.max(1, Math.min(1280, Math.round(window.innerHeight * dpr)));
    if (canvas!.width !== w || canvas!.height !== h) {
      canvas!.width = w;
      canvas!.height = h;
      gl.viewport(0, 0, w, h);
    }
    draw();
  }

  function draw() {
    ptrX += (targetX - ptrX) * (motionState.reduced ? 1 : 0.075);
    ptrY += (targetY - ptrY) * (motionState.reduced ? 1 : 0.075);
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const scrollNorm = Math.min(1, Math.max(0, window.scrollY / maxScroll));

    gl.useProgram(program);
    gl.uniform2f(uRes, canvas!.width, canvas!.height);
    gl.uniform1f(uTime, motionState.reduced ? 0 : phase);
    gl.uniform1f(uScroll, scrollNorm);
    gl.uniform2f(uPtr, ptrX, ptrY);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!canvas!.classList.contains('ready')) canvas!.classList.add('ready');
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
    draw();
    if (!motionState.reduced && !document.hidden) {
      frame = requestAnimationFrame(tick);
    }
  }

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener(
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

  resize();
  sync();
}

function mountLiquidProjectPrints(initialState: MotionState) {
  // Interactive liquid glass optics enhance pointer-capable desktop viewports cleanly
  // while keeping touch devices ultra-light with native crisp media.
  if (!matchMedia('(pointer: fine)').matches) return;

  const hosts = [...document.querySelectorAll<HTMLElement>('.index-project__image')];
  if (!hosts.length) return;

  let motionState = initialState;

  for (const host of hosts) {
    const img = host.querySelector<HTMLImageElement>('img');
    const video = host.querySelector<HTMLVideoElement>('video');
    if (!img) continue;

    const canvas = document.createElement('canvas');
    canvas.className = 'index-project__liquid';
    canvas.setAttribute('aria-hidden', 'true');
    host.appendChild(canvas);

    let surface: ReturnType<typeof createWebGLSurface>;
    let tex: WebGLTexture | null = null;
    let unavailable = false;
    let visible = false;
    let hovering = false;
    let hoverAmt = 0;
    let ptrX = 0.5;
    let ptrY = 0.5;
    let targetX = 0.5;
    let targetY = 0.5;
    let velX = 0;
    let velY = 0;
    let frame = 0;
    let prev = 0;
    let phase = 0;
    let texW = img.naturalWidth || 1280;
    let texH = img.naturalHeight || 720;
    let uploadedImg = false;

    let uTex: WebGLUniformLocation | null = null;
    let uRes: WebGLUniformLocation | null = null;
    let uTexRes: WebGLUniformLocation | null = null;
    let uTime: WebGLUniformLocation | null = null;
    let uPtr: WebGLUniformLocation | null = null;
    let uVel: WebGLUniformLocation | null = null;
    let uHover: WebGLUniformLocation | null = null;

    function ensureSurface() {
      if (surface) return true;
      if (unavailable) return false;
      surface = createWebGLSurface(canvas, LIQUID_PRINT_FRAGMENT);
      if (!surface) {
        unavailable = true;
        return false;
      }
      const { gl, program } = surface;
      tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

      uTex = gl.getUniformLocation(program, 'uTex');
      uRes = gl.getUniformLocation(program, 'uRes');
      uTexRes = gl.getUniformLocation(program, 'uTexRes');
      uTime = gl.getUniformLocation(program, 'uTime');
      uPtr = gl.getUniformLocation(program, 'uPtr');
      uVel = gl.getUniformLocation(program, 'uVel');
      uHover = gl.getUniformLocation(program, 'uHover');
      resize();
      return true;
    }

    function resize() {
      if (!surface || !host.clientWidth || !host.clientHeight) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.min(1920, Math.round(host.clientWidth * dpr)));
      const h = Math.max(1, Math.min(1080, Math.round(host.clientHeight * dpr)));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        surface.gl.viewport(0, 0, w, h);
      }
    }

    function uploadSource(): boolean {
      if (!surface || !tex) return false;
      const { gl } = surface;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);

      if (video && video.classList.contains('has-played') && video.readyState >= 2 && video.videoWidth > 0) {
        texW = video.videoWidth;
        texH = video.videoHeight;
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
        return true;
      }

      if (img.complete && img.naturalWidth > 0) {
        if (!uploadedImg) {
          texW = img.naturalWidth;
          texH = img.naturalHeight;
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
          uploadedImg = true;
        }
        return true;
      }
      return false;
    }

    function draw() {
      if (!surface || !uploadSource()) return;

      const prevX = ptrX;
      const prevY = ptrY;
      ptrX += (targetX - ptrX) * 0.14;
      ptrY += (targetY - ptrY) * 0.14;
      velX = velX * 0.82 + (ptrX - prevX) * 1.45;
      velY = velY * 0.82 + (ptrY - prevY) * 1.45;
      hoverAmt += ((hovering ? 1 : 0) - hoverAmt) * 0.11;

      const { gl, program } = surface;
      gl.useProgram(program);
      gl.uniform1i(uTex, 0);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uTexRes, texW, texH);
      gl.uniform1f(uTime, phase);
      gl.uniform2f(uPtr, ptrX, ptrY);
      gl.uniform2f(uVel, velX, velY);
      gl.uniform1f(uHover, hoverAmt);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      canvas.classList.toggle('is-active', hoverAmt > 0.015);
    }

    function tick(now: number) {
      if (!visible || motionState.reduced || document.hidden) {
        frame = 0;
        prev = 0;
        return;
      }
      if (prev) phase += Math.min(50, now - prev) * 0.001;
      prev = now;
      draw();

      const settled = !hovering && hoverAmt < 0.01 && Math.abs(velX) + Math.abs(velY) < 0.0005;
      if (settled) {
        canvas.classList.remove('is-active');
        frame = 0;
        prev = 0;
        return;
      }
      frame = requestAnimationFrame(tick);
    }

    function kick() {
      if (motionState.reduced || !visible || document.hidden) return;
      if (!ensureSurface()) return;
      if (!frame) {
        prev = 0;
        frame = requestAnimationFrame(tick);
      }
    }

    const link = host.closest<HTMLElement>('.index-project__link') ?? host;
    link.addEventListener('pointerenter', (event) => {
      if (event.pointerType !== 'mouse' || motionState.reduced) return;
      const rect = host.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        targetX = (event.clientX - rect.left) / rect.width;
        targetY = (event.clientY - rect.top) / rect.height;
        ptrX = targetX;
        ptrY = targetY;
      }
      hovering = true;
      kick();
    });

    link.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerType !== 'mouse' || motionState.reduced) return;
        const rect = host.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          targetX = Math.max(0.02, Math.min(0.98, (event.clientX - rect.left) / rect.width));
          targetY = Math.max(0.02, Math.min(0.98, (event.clientY - rect.top) / rect.height));
        }
        if (!hovering) hovering = true;
        kick();
      },
      { passive: true },
    );

    link.addEventListener('pointerleave', () => {
      hovering = false;
      kick();
    });

    new ResizeObserver(resize).observe(host);
    new IntersectionObserver(
      ([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        if (!visible && frame) {
          cancelAnimationFrame(frame);
          frame = 0;
          prev = 0;
          canvas.classList.remove('is-active');
        }
      },
      { rootMargin: '120px 0px' },
    ).observe(host);

    subscribeMotionState((next) => {
      motionState = next;
      if (next.reduced && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
        hovering = false;
        hoverAmt = 0;
        canvas.classList.remove('is-active');
      }
    });
  }
}
