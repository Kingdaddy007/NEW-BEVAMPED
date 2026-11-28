import { buildOpticalArchClip, subscribeMotionState } from './motion-contract';

const clamp = (value: number) => Math.max(0, Math.min(1, value));

const STATIC_ARCH_TOP =
  'polygon(0% calc(var(--edge-depth) * 0.56),25% calc(var(--edge-depth) * 0.24),50% calc(var(--edge-depth) * 0.14),75% calc(var(--edge-depth) * 0.24),100% calc(var(--edge-depth) * 0.56),100% 100%,0% 100%)';

const STATIC_HALO_TOP =
  'polygon(0% calc(var(--edge-depth) * 0.48),25% calc(var(--edge-depth) * 0.14),50% calc(var(--edge-depth) * 0.04),75% calc(var(--edge-depth) * 0.14),100% calc(var(--edge-depth) * 0.48),100% 100%,0% 100%)';

/**
 * Paints Study A's dual-layer optical arch onto `target`:
 *   - `--cut-outline`: solid ground optical arch
 *   - `--cut-halo`: translucent leading light halo arch slightly ahead of the solid ground
 * Preserves the exact signature used by homepage GSAP timelines and inner pages.
 */
export function paintChapterEdge(
  target: HTMLElement,
  progress: number,
  start: number,
  end: number,
  spread: number,
  depth: number,
  options: { propPrefix?: string; edge?: 'top' | 'bottom' } = {},
) {
  const { propPrefix = '--cut', edge = 'top' } = options;
  const p = clamp(progress);
  const arch = buildOpticalArchClip(p, {
    crestStart: start,
    crestEnd: end,
    spread: Math.max(0.45, spread * 1.15),
    amplitude: Math.min(1, depth),
    edge,
    samples: 24,
  });
  const halo = buildOpticalArchClip(clamp(p * 1.12), {
    crestStart: start + (0.5 - start) * 0.16,
    crestEnd: end + (0.5 - end) * 0.16,
    spread: Math.max(0.52, spread * 1.28),
    amplitude: 1,
    edge,
    samples: 24,
  });

  target.style.setProperty(`${propPrefix}-outline`, arch);
  target.style.setProperty(`${propPrefix}-halo`, halo);
}

/**
 * Mounts scroll-driven Study A optical arches on section boundaries.
 * Honors BOTH `prefers-reduced-motion: reduce` AND `document.documentElement.dataset.motion === 'paused'`.
 */
export function mountChapterEdges(targets: Iterable<HTMLElement>): () => void {
  const elements = [...targets];
  if (!elements.length) return () => {};

  const visible = new Set<HTMLElement>();
  const previous = new WeakMap<HTMLElement, number>();
  let reduced = false;
  let frame = 0;

  function applyStatic(target: HTMLElement) {
    target.style.setProperty('--cut-outline', STATIC_ARCH_TOP);
    target.style.setProperty('--cut-halo', STATIC_HALO_TOP);
  }

  function render() {
    frame = 0;
    if (reduced) return;
    for (const target of visible) {
      const raw = clamp((window.innerHeight - target.getBoundingClientRect().top) / (window.innerHeight * 0.84));
      const snapped = Math.round(raw * 200) / 200;
      if (snapped === previous.get(target)) continue;
      previous.set(target, snapped);
      const reverse = target.classList.contains('fold-reverse');
      paintChapterEdge(target, snapped, reverse ? 0.28 : 0.72, reverse ? 0.68 : 0.32, 0.58, 0.94);
    }
  }

  function schedule() {
    if (!frame && visible.size && !reduced) {
      frame = requestAnimationFrame(render);
    }
  }

  const observer = new IntersectionObserver(
    entries => {
      for (const entry of entries) {
        const target = entry.target as HTMLElement;
        if (entry.isIntersecting) visible.add(target);
        else visible.delete(target);
      }
      schedule();
    },
    { rootMargin: '0px 0px 14% 0px' },
  );

  for (const target of elements) observer.observe(target);

  const unsubscribeMotion = subscribeMotionState(state => {
    reduced = state.reduced;
    if (reduced) {
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      for (const target of elements) {
        previous.delete(target);
        applyStatic(target);
      }
    } else {
      for (const target of elements) previous.delete(target);
      schedule();
    }
  });

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });

  return () => {
    if (frame) cancelAnimationFrame(frame);
    observer.disconnect();
    unsubscribeMotion();
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);
  };
}
