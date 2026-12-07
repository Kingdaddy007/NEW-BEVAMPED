import { getMotionState, subscribeMotionState } from './motion-contract';

/** Layered light, drawn only on visible surfaces. Text never enters the canvas. */
export function mountSurfaceShades(hosts: Iterable<HTMLElement>): () => void {
  const surfaces = [...hosts].filter(host => !host.querySelector(':scope > .surface-shade'));
  const cleanups: Array<() => void> = [];
  let reduced = getMotionState().reduced || getMotionState().saveData;
  let frame = 0;
  let last = 0;
  let phase = 0;
  const visible = new Set<HTMLElement>();
  const scenes = surfaces.map((host, index) => {
    const canvas = document.createElement('canvas');
    canvas.className = 'surface-shade';
    canvas.setAttribute('aria-hidden', 'true');
    host.classList.add('has-surface-shade');
    host.prepend(canvas);
    const context = canvas.getContext('2d');
    const scene = { host, canvas, context, index, dark: host.matches('.ink, .ed-contact, .scope-panel--featured, .case-opening, .case-film'), x: 0, targetX: 0, y: 0, targetY: 0 };
    const resize = () => {
      // A backing surface never exceeds 720k pixels, including a tall phone page.
      const w = host.clientWidth, h = host.clientHeight;
      const scale = Math.min(1, 1100 / Math.max(1, w), Math.sqrt(720000 / Math.max(1, w * h)));
      canvas.width = Math.max(1, Math.round(w * scale));
      canvas.height = Math.max(1, Math.round(h * scale));
      draw(scene);
    };
    const move = (event: PointerEvent) => {
      if (reduced || event.pointerType !== 'mouse') return;
      const box = host.getBoundingClientRect();
      scene.targetX = (event.clientX - box.left) / Math.max(1, box.width) - .5;
      scene.targetY = (event.clientY - box.top) / Math.max(1, box.height) - .5;
    };
    const leave = () => { scene.targetX = 0; scene.targetY = 0; };
    host.addEventListener('pointermove', move, { passive: true });
    host.addEventListener('pointerleave', leave);
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    cleanups.push(() => { resizeObserver.disconnect(); host.removeEventListener('pointermove', move); host.removeEventListener('pointerleave', leave); canvas.remove(); host.classList.remove('has-surface-shade'); });
    return scene;
  });

  function draw(scene: typeof scenes[number]) {
    const { canvas, context: ctx, host, dark, index } = scene;
    if (!ctx) return;
    const w = canvas.width, h = canvas.height;
    const scroll = reduced ? .4 : Math.max(-1, Math.min(1, host.getBoundingClientRect().top / innerHeight));
    const contact = host.classList.contains('ed-contact');
    const fan = host.classList.contains('scope-panel');
    const t = reduced ? .8 : phase + index * .43;
    const sway = Math.sin(t * .45) * .06 + scene.x * .09;
    ctx.clearRect(0, 0, w, h);
    const light = ctx.createRadialGradient(w * (.76 + sway), h * (.38 + scene.y * .1), 0, w * .68, h * .4, Math.max(w, h) * .65);
    light.addColorStop(0, dark ? '#c29a6230' : '#fff9ee90');
    light.addColorStop(1, '#c29a6200');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, w, h);
    if (host.classList.contains('process-scene')) {
      // Working drawings: offset sheets of light open around the illustration.
      // Low-contrast ink stays outside the main reading column.
      ctx.save();
      ctx.translate(w * (innerWidth < 800 ? .8 : .78), h * .54);
      ctx.rotate(-.24 + sway * .5 + scroll * .08);
      for (let i = 0; i < 7; i++) {
        const size = w * (.28 + i * .027);
        ctx.beginPath();
        ctx.moveTo(-size, -h * .45);
        ctx.bezierCurveTo(size * .7, -h * .45, -size * .5, h * .4, size, h * .48);
        ctx.strokeStyle = i % 2 ? '#fff9ecb0' : '#a787660f';
        ctx.lineWidth = Math.max(2, w * .025);
        ctx.stroke();
      }
      ctx.restore();
      canvas.dataset.rendered = 'true';
      return;
    }
    if (host.classList.contains('ed-about')) {
      // About: concentric lens sections. A different composition from the
      // directional ribbons used to frame the work.
      ctx.save();
      ctx.translate(w * .86, h * .46);
      ctx.rotate(-.24 + sway);
      const rim = ctx.createLinearGradient(-w * .3, -h * .4, w * .22, h * .4);
      rim.addColorStop(0, '#c29a6200');
      rim.addColorStop(.3, '#e2b59420');
      rim.addColorStop(.52, '#f2e9dd42');
      rim.addColorStop(.8, '#c29a6210');
      rim.addColorStop(1, '#c29a6200');
      for (let i = 0; i < 6; i++) {
        const radius = w * (.14 + i * .03);
        ctx.beginPath();
        ctx.ellipse(i * w * .009, 0, radius, radius * 1.28, i * .04, -1.4, Math.PI * 1.55);
        ctx.strokeStyle = rim;
        ctx.lineWidth = Math.max(1, w * ([.002, .012, .003, .025, .002, .009][i]));
        ctx.stroke();
      }
      ctx.restore();
      canvas.dataset.rendered = 'true';
      return;
    }
    // Broad refracting ribbons converge toward a moving focal point.
    const layers = innerWidth < 600 ? 8 : 12;
    for (let i = 0; i < layers; i++) {
      const u = i / layers;
      const edge = (contact ? .12 : .54) + u * .53;
      const bend = Math.sin(t + u * 2.4) * .055 + scroll * .12;
      const width = .021 + u * .014;
      const path = new Path2D();
      path.moveTo(w * (edge - .23 + sway), -h * .05);
      path.bezierCurveTo(w * (edge + .28 + bend), h * .2, w * (edge - .43 - bend), h * .72, w * (edge + (fan ? -.2 : .11)), h * 1.05);
      path.lineTo(w * (edge + width + (fan ? -.2 : .11)), h * 1.05);
      path.bezierCurveTo(w * (edge - .40 - bend + width), h * .72, w * (edge + .28 + bend + width), h * .2, w * (edge - .23 + sway + width), -h * .05);
      path.closePath();
      const shade = ctx.createLinearGradient(w * (edge - .15), 0, w * (edge + .1), h);
      shade.addColorStop(0, dark ? '#f2e9dd00' : '#ffffff00');
      shade.addColorStop(.4, dark ? '#e2b59412' : '#b18d6910');
      shade.addColorStop(.58, dark ? '#f2e9dd25' : '#fff9ec85');
      shade.addColorStop(1, dark ? '#c29a6204' : '#83664b05');
      ctx.fillStyle = shade;
      ctx.fill(path);
    }
    canvas.dataset.rendered = 'true';
  }

  function tick(now: number) {
    frame = 0;
    if (document.hidden || reduced || !visible.size) return;
    if (now - last >= 42) {
      phase += Math.min(80, now - last) * .0003;
      last = now;
      for (const scene of scenes) if (visible.has(scene.host)) {
        scene.x += (scene.targetX - scene.x) * .12;
        scene.y += (scene.targetY - scene.y) * .12;
        draw(scene);
      }
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (document.hidden) return;
    if (reduced) { scenes.forEach(draw); return; }
    if (visible.size) { last = performance.now(); frame = requestAnimationFrame(tick); }
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target as HTMLElement);
      else visible.delete(entry.target as HTMLElement);
    }
    sync();
  });
  surfaces.forEach(host => observer.observe(host));
  const unsubscribe = subscribeMotionState(state => { reduced = state.reduced || state.saveData; sync(); });
  document.addEventListener('visibilitychange', sync);
  return () => { cancelAnimationFrame(frame); unsubscribe(); observer.disconnect(); document.removeEventListener('visibilitychange', sync); cleanups.forEach(fn => fn()); };
}
