import { getMotionState, subscribeMotionState } from '../utils/motion-contract';
import { mountLight } from './light';

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / Math.max(0.0001, b - a));
  return t * t * (3 - 2 * t);
};
const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp(t), 3);

export function mountOneLink() {
  const section = document.querySelector<HTMLElement>('#standard.onelink-section');
  if (!section) return;
  const field = section.querySelector<HTMLElement>('.onelink-room')!;
  let lightMounted = false;
  const words = Array.from(section.querySelectorAll<HTMLElement>('.onelink-w'));
  const dot = section.querySelector<HTMLElement>('.onelink-dot');
  const lead = section.querySelector<HTMLElement>('.onelink-lead')!;
  const beats = Array.from(section.querySelectorAll<HTMLElement>('.onelink-beat'));
  const desktop = matchMedia('(min-width: 861px) and (min-height: 620px)');
  let visible = false;
  let frame = 0;

  function render() {
    frame = 0;
    const motion = getMotionState();
    const directed = desktop.matches && !motion.reduced && !motion.saveData;
    section!.dataset.oneLinkMode = directed ? 'directed' : 'flow';
    if (!directed) {
      for (const beat of beats) beat.inert = false;
      return;
    }
    const vh = innerHeight;
    const rect = section!.getBoundingClientRect();
    const progress = clamp(-rect.top / Math.max(1, rect.height - vh));
    const entryMix = clamp((vh - rect.top) / vh);
    const exitT = smoothstep(.12, .23, progress);
    words.forEach((word, i) => {
      const start = 0.04 + i * 0.056;
      const end = start + 0.30;
      const wIn = easeOutCubic(clamp((entryMix - start) / (end - start)));

      const depthTier = 1 + (i % 3) * 0.28;
      const xIn = lerp((165 + i * 36) * depthTier, 0, wIn);
      const yIn = lerp(16 + (i % 2) * 10, 0, wIn);
      const zIn = lerp(-240 - (i % 3) * 85, 0, wIn);
      const rotIn = lerp(-20 - (i % 2) * 8, 0, wIn);
      const blurIn = lerp(6.5, 0, smoothstep(0.32, 1, wIn));

      const wOut = smoothstep(i * 0.032, 0.72 + i * 0.032, exitT);
      const dir = i < 4 ? -1 : 1;
      const xOut = lerp(0, dir * (28 + (i % 4) * 9), wOut);
      const yOut = lerp(0, -34, wOut);
      const zOut = lerp(0, -110 - (i % 3) * 30, wOut);
      const opOut = 1 - wOut;

      const op = clamp(smoothstep(0.02, 0.56, wIn) * opOut);
      word.style.transform = `translate3d(${(xIn + xOut).toFixed(1)}px, ${(yIn + yOut).toFixed(1)}px, ${(zIn + zOut).toFixed(1)}px) rotateY(${rotIn.toFixed(2)}deg)`;
      word.style.opacity = op.toFixed(3);
      word.style.filter = blurIn > 0.15 ? `blur(${blurIn.toFixed(2)}px)` : 'none';
    });

    if (dot) {
      const dotIn = smoothstep(0.56, 0.82, entryMix);
      dot.style.transform = `scale(${lerp(0.35, 1, easeOutCubic(dotIn)).toFixed(3)})`;
      dot.style.opacity = dotIn.toFixed(3);
    }
    lead.style.opacity = String(smoothstep(.45, .77, entryMix) * (1 - exitT));

    beats.forEach((beat, i) => {
      const start = .185 + i * .29;
      const arrive = smoothstep(start, start + .093, progress);
      const leave = i === beats.length - 1 ? 0 : smoothstep(start + .245, start + .323, progress);
      beat.style.setProperty('--lift', ((1 - arrive) * 105 - leave * 105) + '%');
      beat.style.setProperty('--read', String(smoothstep(.35, 1, arrive) * (1 - leave)));
      beat.style.visibility = arrive > 0 && leave < 1 ? 'visible' : 'hidden';
      beat.inert = arrive < .5 || leave > .5;
    });
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) {
      if (!lightMounted) {
        lightMounted = true;
        mountLight(field, section);
      }
      schedule();
    }
  }, { rootMargin: '100% 0px' }).observe(section);
  window.addEventListener('scroll', () => { if (visible) schedule(); }, { passive: true });
  window.addEventListener('resize', schedule);
  subscribeMotionState(schedule);
  render();
}
