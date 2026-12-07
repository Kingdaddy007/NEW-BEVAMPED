import { getMotionState, subscribeMotionState } from './motion-contract';

type Point = [number, number, number];
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Folded material, drawn locally. Text, navigation and meaning stay in the DOM. */
export function mountMaterialFields() {
  document.querySelectorAll<HTMLElement>('[data-material-field]').forEach(host => {
    if (host.dataset.materialMounted) return;
    host.dataset.materialMounted = 'true';
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    host.append(canvas);
    const dark = host.hasAttribute('data-material-dark');
    const fixed = Number(host.dataset.materialPhase || 0);
    const follow = host.dataset.materialFollow;
    const passage = document.querySelector<HTMLElement>('.visit-passage');
    const chapters = [...document.querySelectorAll<HTMLElement>('.approach-chapter')];
    let w = 0, h = 0, raf = 0, visible = false, last = 0;
    let targetPhase = fixed, phase = fixed, targetX = 0, targetY = 0, x = 0, y = 0;
    let state = getMotionState();
    const stopped = () => state.reduced || state.saveData;

    function measureProgress() {
      if (follow === 'visit' && passage) {
        const r = passage.getBoundingClientRect();
        targetPhase = clamp(-r.top / Math.max(1, r.height - innerHeight)) * 2.7;
      }
      if (follow === 'approach' && chapters.length) {
        const tops = chapters.map(el => el.getBoundingClientRect().top + el.offsetHeight * .5);
        const centre = innerHeight * .5;
        let value = 0;
        for (let i = 0; i < tops.length - 1; i++) {
          if (centre >= tops[i]) value = i + clamp((centre - tops[i]) / (tops[i + 1] - tops[i]));
        }
        targetPhase = value;
      }
    }
    function resize() {
      const rect = host.getBoundingClientRect();
      w = rect.width; h = rect.height;
      const ratio = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(650000 / Math.max(1, w * h)));
      canvas.width = Math.max(1, Math.round(w * ratio));
      canvas.height = Math.max(1, Math.round(h * ratio));
      ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
      measureProgress();
      if (stopped()) phase = targetPhase;
      draw(0); schedule();
    }
    function project(p: Point): [number, number] {
      const yaw = -.36 + x * .22, pitch = -.12 + y * .14;
      const xx = p[0] * Math.cos(yaw) + p[2] * Math.sin(yaw);
      const zz = -p[0] * Math.sin(yaw) + p[2] * Math.cos(yaw);
      const yy = p[1] * Math.cos(pitch) - zz * Math.sin(pitch);
      const depth = p[1] * Math.sin(pitch) + zz * Math.cos(pitch);
      const scale = Math.min(w, h) * .25 * 5 / (5 + depth);
      return [w * .5 + xx * scale, h * .5 + yy * scale];
    }
    function draw(time: number) {
      if (!w || !h) return;
      ctx!.clearRect(0, 0, w, h);
      const t = stopped() ? 0 : time / 1000;
      // The contours describe the same surface tension as the foreground folds.
      ctx!.lineWidth = .6;
      ctx!.strokeStyle = dark ? 'rgba(217,209,196,.07)' : 'rgba(63,58,66,.07)';
      for (let i = 0; i < 13; i++) {
        ctx!.beginPath();
        ctx!.moveTo(w * -.12, h * (.22 + i * .05));
        ctx!.bezierCurveTo(w * .38, h * (.12 + i * .04), w * .53, h * (.83 - i * .035), w * 1.12, h * (.33 + i * .035));
        ctx!.stroke();
      }
      if (follow === 'visit') {
        // A separate continuous-ribbon composition for the homepage's three ideas.
        // Scroll opens the weave; pointer movement changes the viewing angle.
        for (let band = 0; band < 5; band++) {
          const ribbonPoint = (q: number, side: number): Point => {
            const wave = q * Math.PI * (1.15 + phase * .2) + band * .16;
            const separation = .17 + phase * .025;
            return [
              (q - .5) * 3.35,
              Math.sin(wave) * (.58 + phase * .12) + (band - 2) * separation - .25 + side * .13,
              Math.cos(wave + phase * .3) * .65 + band * .07 + Math.sin(t * .3) * .025,
            ];
          };
          for (let segment = 0; segment < 70; segment++) {
            const q = segment / 70, end = (segment + 1) / 70;
            const points = [ribbonPoint(q, -1), ribbonPoint(end, -1), ribbonPoint(end, 1), ribbonPoint(q, 1)].map(project);
            const light = .5 + .5 * Math.sin(q * Math.PI * 2.1 + phase * .55);
            const l = Math.round(40 + light * 43);
            ctx!.fillStyle = band === 3 ? `hsl(34 20% ${l}%)` : `hsl(270 4% ${l}%)`;
            ctx!.beginPath(); points.forEach(([px, py], i) => i ? ctx!.lineTo(px, py) : ctx!.moveTo(px, py));
            ctx!.closePath(); ctx!.fill();
            // Slight overlap closes subpixel joins without a stroked wireframe.
            ctx!.strokeStyle = ctx!.fillStyle; ctx!.lineWidth = .65; ctx!.stroke();
          }
          ctx!.beginPath();
          for (let n = 0; n <= 70; n++) {
            const [px, py] = project(ribbonPoint(n / 70, -1));
            n ? ctx!.lineTo(px, py) : ctx!.moveTo(px, py);
          }
          ctx!.strokeStyle = 'rgba(255,253,245,.5)'; ctx!.lineWidth = .8; ctx!.stroke();
        }
        return;
      }
      const step = Math.min(2, Math.floor(phase)), f = phase - step;
      const eased = f * f * (3 - 2 * f);
      const shape = (j: number, stage: number) => {
        const k = j - 4;
        if (stage === 0) return [k * .24, Math.sin(j * .9) * .21, k * .06, k * .14, .12 + Math.cos(j) * .07];
        if (stage === 1) return [k * .24, k * -.06, .12 * Math.cos(j * .8), -.12, .1];
        if (stage === 2) return [k * .29, Math.abs(k) * -.11, Math.abs(k) * .12, k * .19, .46];
        return [k * .12, k * -.14, k * .13, -.42, .18];
      };
      const sheets = Array.from({ length: 9 }, (_, j) => {
        const a = shape(j, step), b = shape(j, step + 1);
        return { j, v: a.map((v, i) => mix(v, b[i], eased)) };
      }).sort((a, b) => b.v[2] - a.v[2]);
      for (const { j, v } of sheets) {
        const [cx, cy, cz, angle, bend] = v;
        const sway = Math.sin(t * .35 + j * .4) * .025;
        const width = .39, height = 2.1;
        const vertices: [number, number][] = [];
        for (const side of [-1, 1]) {
          for (let n = 0; n <= 24; n++) {
            const q = (side === -1 ? n : 24 - n) / 24;
            const yy = (q - .5) * height;
            const xx = side * width / 2;
            const zz = Math.sin(q * Math.PI) * bend + sway;
            vertices.push(project([cx + xx * Math.cos(angle) - yy * Math.sin(angle), cy + xx * Math.sin(angle) + yy * Math.cos(angle), cz + zz]));
          }
        }
        const xs = vertices.map(v => v[0]);
        const grad = ctx!.createLinearGradient(Math.min(...xs), 0, Math.max(...xs) + 1, 0);
        const accent = j === 7;
        grad.addColorStop(0, accent ? '#74665b' : '#6d6a71');
        grad.addColorStop(.27, accent ? '#b7a28b' : '#b8b5b6');
        grad.addColorStop(.48, accent ? '#dfc9aa' : '#f0ede5');
        grad.addColorStop(.62, accent ? '#b3a08a' : '#c8c5c3');
        grad.addColorStop(1, accent ? '#625650' : '#77727b');
        ctx!.beginPath();
        vertices.forEach(([px, py], i) => i ? ctx!.lineTo(px, py) : ctx!.moveTo(px, py));
        ctx!.closePath(); ctx!.fillStyle = grad; ctx!.fill();
        ctx!.strokeStyle = dark ? 'rgba(255,250,240,.3)' : 'rgba(255,255,255,.55)';
        ctx!.lineWidth = .7; ctx!.stroke();
      }
    }
    function tick(time: number) {
      raf = 0;
      if (!visible || document.hidden || stopped()) return;
      if (time - last >= 40) {
        last = time;
        phase += (targetPhase - phase) * .12;
        x += (targetX - x) * .1; y += (targetY - y) * .1;
        draw(time);
      }
      schedule();
    }
    function schedule() {
      if (!raf && visible && !document.hidden && !stopped()) raf = requestAnimationFrame(tick);
    }
    const observer = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      if (!visible) { cancelAnimationFrame(raf); raf = 0; }
      else { measureProgress(); schedule(); }
    });
    observer.observe(host);
    new ResizeObserver(resize).observe(host);
    host.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || stopped()) return;
      const r = host.getBoundingClientRect();
      targetX = clamp((event.clientX - r.left) / r.width) * 2 - 1;
      targetY = clamp((event.clientY - r.top) / r.height) * 2 - 1;
    });
    host.addEventListener('pointerleave', () => { targetX = 0; targetY = 0; });
    window.addEventListener('scroll', () => { if (visible && !stopped()) measureProgress(); }, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else schedule();
    });
    subscribeMotionState(next => {
      state = next;
      if (stopped()) { cancelAnimationFrame(raf); raf = 0; x = y = 0; phase = fixed; draw(0); }
      else { measureProgress(); schedule(); }
    });
  });
}
