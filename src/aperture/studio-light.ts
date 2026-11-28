import { createWebGLSurface } from '../utils/webgl-surface';
import { getMotionState, subscribeMotionState, type MotionState } from '../utils/motion-contract';

const fragmentSource = `
  precision mediump float;
  varying vec2 uv;
  uniform vec2 pointer;
  uniform float passage, settle;

  float sheen(float distance, float spread) {
    float slope = distance / spread;
    return exp(-slope * slope);
  }

  void main() {
    vec2 position = vec2(uv.x, 1. - uv.y);
    float y = position.y;
    float breath = sin(settle * 2.5 - .5);
    float gaze = pointer.x * .032 + pointer.y * .019 * y;

    // Two curved planes with separate scroll displacement and grazing light.
    float outerCurve = .80 + .19 * cos(3.45 * y + .28) - passage * .21 + breath * .037 + gaze;
    float innerCurve = .94 - .225 * sin(3.8 * y + .39) + passage * .056 - breath * .021 - gaze * .54;
    float backFold = position.x - innerCurve;
    float frontFold = position.x - outerCurve;
    float backSide = smoothstep(-.008, .016, backFold);
    float frontSide = smoothstep(-.009, .02, frontFold);

    vec3 base = mix(vec3(.089, .105, .143), vec3(.125, .145, .199), y);
    vec3 behind = vec3(.144, .183, .239);
    behind += vec3(.091, .124, .163) * sheen(backFold - .078, .19);
    behind += vec3(.194, .249, .287) * sheen(backFold - .021, .023) * (.57 + .36 * sin(2.8 * y + .4));
    vec3 colour = mix(base, behind, backSide * .89);
    colour += vec3(.119, .157, .209) * sheen(backFold + .014, .008);

    vec3 inFront = mix(vec3(.083, .100, .135), vec3(.195, .229, .275), smoothstep(0., .36, frontFold));
    inFront += vec3(.159, .204, .247) * sheen(frontFold - .084, .132) * (.77 + .23 * breath);
    colour = mix(colour, inFront, frontSide * .94);
    colour += vec3(.145, .175, .212) * sheen(frontFold + .033, .027);
    colour += vec3(.365, .290, .225) * sheen(frontFold, .0037) * (.42 + .54 * sheen(y - .36, .34));
    colour += vec3(.043, .050, .072) * sheen(frontFold - .103, .012);

    vec3 pixel = fract(vec3(gl_FragCoord.xyx) * .1031);
    pixel += dot(pixel, pixel.yzx + 33.33);
    float grain = fract((pixel.x + pixel.y) * pixel.z) - .5;
    colour += grain * .025;
    // Grade the two glass planes strictly into BEVAMPED plum, ink and warm bronze.
    float exposure = dot(colour, vec3(.21, .72, .07));
    vec3 glass = mix(vec3(.112, .083, .105), vec3(.46, .372, .344), smoothstep(.075, .46, exposure));
    glass += vec3(.32, .23, .15) * smoothstep(.40, .73, exposure);
    gl_FragColor = vec4(glass, 1.);
  }
`;

export function mountStudioLight(section: HTMLElement) {
  let motionState: MotionState = getMotionState();
  if (motionState.saveData) return;

  const canvas = section.querySelector('canvas');
  if (!canvas) return;

  let surface: ReturnType<typeof createWebGLSurface>;
  let unavailable = false;
  let visible = false;
  let frame = 0;
  let enteredAt = -Infinity;
  let lastSample = 0;
  let targetX = 0;
  let targetY = 0;
  let x = 0;
  let y = 0;
  let passage = 0;
  let uniforms: {
    pointer: WebGLUniformLocation | null;
    passage: WebGLUniformLocation | null;
    settle: WebGLUniformLocation | null;
  };

  function enable() {
    if (surface) return true;
    if (unavailable) return false;
    surface = createWebGLSurface(canvas!, fragmentSource);
    if (!surface) {
      unavailable = true;
      return false;
    }

    const { gl, program } = surface;
    uniforms = {
      pointer: gl.getUniformLocation(program, 'pointer'),
      passage: gl.getUniformLocation(program, 'passage'),
      settle: gl.getUniformLocation(program, 'settle'),
    };
    resize();
    return true;
  }

  const clamp = (value: number) => Math.max(0, Math.min(1, value));

  function draw(now: number) {
    frame = 0;
    if (!surface || !visible || document.hidden || motionState.reduced) return;
    if (now - lastSample < 44) {
      schedule();
      return;
    }

    const { gl } = surface;
    const bounds = section.getBoundingClientRect();
    const track = clamp((innerHeight - bounds.top) / (innerHeight + bounds.height));
    passage += (track - passage) * 0.24;
    x += (targetX - x) * 0.11;
    y += (targetY - y) * 0.11;
    const elapsed = clamp((now - enteredAt) / 3790);

    gl.uniform2f(uniforms.pointer, x, y);
    gl.uniform1f(uniforms.passage, passage);
    gl.uniform1f(uniforms.settle, 1 - Math.pow(1 - elapsed, 2));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!canvas!.classList.contains('ready')) canvas!.classList.add('ready');
    lastSample = now;

    const settling =
      Math.abs(track - passage) > 0.001 || Math.abs(targetX - x) + Math.abs(targetY - y) > 0.007;
    if (elapsed < 1 || settling) schedule();
  }

  function schedule() {
    if (!frame && visible && !document.hidden && !motionState.reduced && enable()) {
      frame = requestAnimationFrame(draw);
    }
  }

  function resize() {
    if (!surface || !canvas!.clientWidth || !canvas!.clientHeight) return;
    const narrow = innerWidth < 800;
    const scale = Math.min(
      1,
      (narrow ? 320 : 520) / canvas!.clientWidth,
      (narrow ? 440 : 420) / canvas!.clientHeight,
    );
    canvas!.width = Math.max(1, Math.round(canvas!.clientWidth * scale));
    canvas!.height = Math.max(1, Math.round(canvas!.clientHeight * scale));
    surface.gl.viewport(0, 0, canvas!.width, canvas!.height);
  }

  const unsubscribeMotion = subscribeMotionState(state => {
    motionState = state;
    if (!state.reduced) {
      schedule();
      return;
    }
    cancelAnimationFrame(frame);
    frame = 0;
    canvas.classList.remove('ready');
  });

  const intersection = new IntersectionObserver(
    ([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (visible) {
        enteredAt = performance.now();
        schedule();
      }
    },
    { rootMargin: '0px' },
  );
  const sizes = new ResizeObserver(() => {
    resize();
    schedule();
  });
  const listeners = new AbortController();
  const options = { passive: true, signal: listeners.signal };
  intersection.observe(canvas);
  sizes.observe(canvas);
  window.addEventListener('scroll', schedule, options);
  document.addEventListener('visibilitychange', schedule, options);

  section.addEventListener(
    'pointermove',
    event => {
      if (event.pointerType !== 'mouse' || motionState.reduced) return;
      const bounds = section.getBoundingClientRect();
      targetX = (2 * (event.clientX - bounds.left)) / bounds.width - 1;
      targetY = (2 * (event.clientY - bounds.top)) / bounds.height - 1;
      schedule();
    },
    options,
  );

  section.addEventListener(
    'pointerleave',
    () => {
      targetX = targetY = 0;
      schedule();
    },
    options,
  );

  function dispose() {
    cancelAnimationFrame(frame);
    frame = 0;
    unsubscribeMotion();
    listeners.abort();
    intersection.disconnect();
    sizes.disconnect();
    surface?.dispose();
    canvas!.classList.remove('ready');
  }

  canvas.addEventListener('webglcontextlost', dispose, options);
  window.addEventListener(
    'pagehide',
    event => {
      if (!event.persisted) dispose();
    },
    options,
  );
}
