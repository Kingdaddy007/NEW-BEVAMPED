import { createWebGLSurface } from '../utils/webgl-surface';

const fragmentSource = `
  precision mediump float;
  varying vec2 uv;
  uniform sampler2D plate;
  uniform vec2 fit, hand;
  uniform float phase, travel;

  void main() {
    vec2 screen = vec2(uv.x, 1. - uv.y);
    vec2 sampleUV = (screen - .5) * fit + .5;
    float progress = smoothstep(0., 1., travel);
    float glass = smoothstep(.13, .94, screen.x + .10 * screen.y);
    float seam = screen.x + .32 * screen.y - .83 + .042 * sin(phase * .62) - progress * .15;
    float nearLeaf = smoothstep(-.018, .016, seam);
    float ripple = sin(8. * sampleUV.x + 4. * sampleUV.y + phase * .64);
    vec2 offset = vec2(
      .025 * ripple + .018 * sin(phase * .51 - sampleUV.y * 5.) + hand.x * .013,
      .037 * sin(5. * sampleUV.x - phase * .55) + .013 * cos(sampleUV.y * 9. + phase) + hand.y * .015
    );

    // Scroll displaces the near pane farther than the one behind it.
    offset += progress * mix(vec2(.044, -.065), vec2(.100, -.088), nearLeaf);
    vec2 overscan = smoothstep(vec2(0.), vec2(.11), .5 - abs(sampleUV - .5));
    sampleUV += offset * glass * overscan;
    vec3 colour = texture2D(plate, clamp(sampleUV, .001, .999)).rgb;
    colour += glass * .038 * pow(max(0., cos(10. * sampleUV.x + 6. * sampleUV.y - phase * .76)), 8.);
    colour += (.022 + progress * .018) * exp(-abs(seam) * 135.);
    gl_FragColor = vec4(colour, 1.);
  }
`;

export function mountLight(field: HTMLElement, hero: HTMLElement, motion: MediaQueryList) {
  if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
  if (motion.matches) {
    motion.addEventListener('change', () => mountLight(field, hero, motion), { once: true });
    return;
  }

  const canvas = field.querySelector('canvas')!;
  const control = hero.querySelector<HTMLButtonElement>('.motion-switch')!;
  const surface = createWebGLSurface(canvas, fragmentSource);
  if (!surface) return;
  const { gl, program } = surface;

  const fit = gl.getUniformLocation(program, 'fit');
  const hand = gl.getUniformLocation(program, 'hand');
  const clock = gl.getUniformLocation(program, 'phase');
  const travel = gl.getUniformLocation(program, 'travel');
  const plate = new Image();
  let targetX = 0;
  let targetY = 0;
  let x = 0;
  let y = 0;
  let visible = false;
  let ready = false;
  let paused = false;
  let frame = 0;
  let previous = 0;
  let phase = 0;
  let texture: WebGLTexture | null = null;

  function draw() {
    if (!ready) return;

    x += (targetX - x) * .085;
    y += (targetY - y) * .085;
    const bounds = hero.getBoundingClientRect();
    const progress = Math.min(1, Math.max(0, -bounds.top / (bounds.height * .72)));
    gl.uniform2f(hand, x, y);
    gl.uniform1f(clock, phase);
    gl.uniform1f(travel, progress);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function size() {
    if (!ready || !field.clientWidth || !field.clientHeight) return;

    canvas.width = Math.min(1180, field.clientWidth);
    canvas.height = Math.max(1, Math.round(canvas.width * field.clientHeight / field.clientWidth));
    gl.viewport(0, 0, canvas.width, canvas.height);
    const ratio = (field.clientWidth / field.clientHeight) / (plate.naturalWidth / plate.naturalHeight);
    gl.uniform2f(fit, Math.min(1, ratio), Math.min(1, 1 / ratio));
    draw();
  }

  function tick(now: number) {
    if (previous) phase += Math.min(60, now - previous) * .00108;
    previous = now;
    draw();
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frame);
    previous = 0;
    const canPlay = ready && !motion.matches;
    canvas.classList.toggle('ready', canPlay);
    control.hidden = !canPlay;
    if (canPlay && visible && !paused && !document.hidden) frame = requestAnimationFrame(tick);
  }

  plate.onload = () => {
    texture = gl.createTexture();
    if (!texture) return;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, plate);
    ready = true;
    size();
    sync();
  };
  plate.src = '/aperture/optical-bronze.webp';

  const sizes = new ResizeObserver(size);
  sizes.observe(field);
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  intersection.observe(hero);

  hero.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    targetX = event.clientX / innerWidth * 2 - 1;
    targetY = event.clientY / innerHeight * 2 - 1;
  });
  hero.addEventListener('pointerleave', () => { targetX = 0; targetY = 0; });
  control.addEventListener('click', () => {
    paused = !paused;
    control.textContent = paused ? '▷' : 'Ⅱ';
    control.setAttribute('aria-label', paused ? 'Resume ambient light' : 'Pause ambient light');
    sync();
  });
  motion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  canvas.addEventListener('webglcontextlost', () => {
    ready = false;
    sync();
  });
  window.addEventListener('pagehide', (event) => {
    if (event.persisted) return;
    ready = false;
    sync();
    plate.onload = null;
    sizes.disconnect();
    intersection.disconnect();
    gl.deleteTexture(texture);
    surface.dispose();
  });
}
