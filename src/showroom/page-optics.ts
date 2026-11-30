export function mountPageOptics(canvas: HTMLCanvasElement) {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (connection?.saveData) return;

  const context = canvas.getContext('2d');
  if (!context) return;
  const host = canvas.parentElement!;
  const commission = canvas.dataset.optics === 'commission';
  const approach = canvas.dataset.optics === 'approach';
  let onScreen = false;
  let frame = 0;
  let lastFrame = 0;
  let phase = 0;

  function size() {
    if (canvas.hidden) return;
    const box = canvas.getBoundingClientRect();
    const scale = Math.min(1, 920 / box.width);
    const width = Math.round(box.width * scale);
    const height = Math.round(box.height * scale);
    if (width > 0 && height > 0) {
      canvas.width = width;
      canvas.height = height;
    }
  }

  function draw(now: number) {
    frame = requestAnimationFrame(draw);
    const interval = now - lastFrame;
    if (interval < 38) return;
    lastFrame = now;
    phase += Math.min(80, interval) * .00033;

    const w = canvas.width;
    const h = canvas.height;
    const shift = Math.min(.24, scrollY / (innerHeight * 7));
    const center = (commission ? .86 : approach ? .70 : .95) - shift * .55;
    const light = context!.createRadialGradient(w * center, h * .46, 0, w * center, h * .46, w * .54);
    light.addColorStop(0, commission ? 'rgba(213,143,91,.24)' : 'rgba(175,123,80,.19)');
    light.addColorStop(1, 'rgba(170,120,85,0)');
    context!.clearRect(0, 0, w, h);
    context!.fillStyle = light;
    context!.fillRect(0, 0, w, h);

    for (let index = 0; index < 28; index++) {
      const layer = index / 27;
      const bend = Math.sin(phase + layer * 2.8) * .065;
      const edge = center + (layer - .55) * (approach ? .75 : .51);
      const gradient = context!.createLinearGradient(0, h * .08, w, h * .87);
      gradient.addColorStop(0, 'rgba(172,129,98,0)');
      gradient.addColorStop(.64, commission ? 'rgba(240,188,137,.26)' : 'rgba(108,70,58,.18)');
      gradient.addColorStop(1, 'rgba(172,129,98,0)');
      context!.strokeStyle = gradient;
      context!.lineWidth = index % 7 === 0 ? 1.15 : .6;
      context!.beginPath();
      if (commission) {
        const fold = w * (.56 + layer * .47 + bend * .29 - shift);
        context!.moveTo(fold - w * .14, -h * .02);
        context!.lineTo(fold + w * .12, h * .45);
        context!.lineTo(fold - w * .03, h * 1.05);
      } else if (approach) {
        context!.moveTo(w * (edge - .25), -h * .06);
        context!.bezierCurveTo(w * (edge + bend + .47), h * .19, w * (edge - bend - .37), h * .57, w * (edge + .22), h * 1.08);
      } else {
        context!.moveTo(w * (edge - .30), -h * .06);
        context!.bezierCurveTo(w * (edge + bend + .33), h * .28, w * (edge - bend - .25), h * .64, w * (edge + .26), h * 1.08);
      }
      context!.stroke();
    }
  }

  function sync() {
    const active = onScreen && motion.matches && !document.hidden;
    if (!active) {
      cancelAnimationFrame(frame);
      frame = 0;
      return;
    }
    if (!frame) {
      canvas.hidden = false;
      size();
      frame = requestAnimationFrame(draw);
    }
  }

  const observer = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    sync();
  });
  observer.observe(host);
  new ResizeObserver(size).observe(canvas);
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', () => {
    if (!motion.matches) canvas.hidden = true;
    sync();
  });
}
