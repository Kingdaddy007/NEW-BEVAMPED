import { paintChapterEdge } from '../utils/chapter-edge';
import {
  getMotionState,
  mountPointerLight,
  setMotionPreference,
  subscribeMotionState,
  type MotionState,
} from '../utils/motion-contract';

const clamp = (value: number) => Math.max(0, Math.min(1, value));

const footer = document.querySelector<HTMLElement>('.studio-footer');
const scene = footer?.querySelector<HTMLElement>('.studio-footer__scene');
const indexEl = footer?.querySelector<HTMLElement>('.studio-footer__index');

if (footer && scene && indexEl) {
  mountStudioFooter(footer, scene, indexEl);
}

function mountStudioFooter(footer: HTMLElement, scene: HTMLElement, indexEl: HTMLElement) {
  const film = scene.querySelector<HTMLVideoElement>('video');
  const control = scene.querySelector<HTMLButtonElement>('.studio-footer__motion');
  const cta = scene.querySelector<HTMLElement>('.studio-footer__cta');

  let motionState: MotionState = getMotionState();
  let footerVisible = false;
  let sceneVisible = false;
  let requestedVideo = false;
  let scrollFrame = 0;
  let lastUpper = -1;
  let lastLower = -1;
  let lastOffset = '';

  const STATIC_UPPER_OUTLINE =
    'polygon(0% calc(var(--edge-depth) * 0.58),25% calc(var(--edge-depth) * 0.24),50% calc(var(--edge-depth) * 0.14),75% calc(var(--edge-depth) * 0.24),100% calc(var(--edge-depth) * 0.58),100% 100%,0% 100%)';
  const STATIC_UPPER_HALO =
    'polygon(0% calc(var(--edge-depth) * 0.48),25% calc(var(--edge-depth) * 0.14),50% calc(var(--edge-depth) * 0.04),75% calc(var(--edge-depth) * 0.14),100% calc(var(--edge-depth) * 0.48),100% 100%,0% 100%)';
  const STATIC_LOWER_OUTLINE =
    'polygon(0% calc(var(--edge-depth) * 0.62),25% calc(var(--edge-depth) * 0.28),50% calc(var(--edge-depth) * 0.14),75% calc(var(--edge-depth) * 0.28),100% calc(var(--edge-depth) * 0.62),100% 100%,0% 100%)';
  const STATIC_LOWER_HALO =
    'polygon(0% calc(var(--edge-depth) * 0.52),25% calc(var(--edge-depth) * 0.18),50% calc(var(--edge-depth) * 0.04),75% calc(var(--edge-depth) * 0.18),100% calc(var(--edge-depth) * 0.52),100% 100%,0% 100%)';

  function applyStaticEdges() {
    footer.style.setProperty('--upper-cut-outline', STATIC_UPPER_OUTLINE);
    footer.style.setProperty('--upper-cut-halo', STATIC_UPPER_HALO);
    indexEl.style.setProperty('--lower-cut-outline', STATIC_LOWER_OUTLINE);
    indexEl.style.setProperty('--lower-cut-halo', STATIC_LOWER_HALO);
    scene.style.setProperty('--footer-offset', '0%');
    lastUpper = -1;
    lastLower = -1;
    lastOffset = '0%';
  }

  function renderScroll() {
    scrollFrame = 0;
    if (motionState.reduced) return;

    const vh = Math.max(1, window.innerHeight);

    // 1. Upper curved boundary introducing the closing invitation
    const footerTop = footer.getBoundingClientRect().top;
    const upperRaw = clamp((vh - footerTop) / (vh * 0.86));
    const upperSnapped = Math.round(upperRaw * 200) / 200;
    if (upperSnapped !== lastUpper) {
      lastUpper = upperSnapped;
      paintChapterEdge(footer, upperSnapped, 0.72, 0.34, 0.6, 0.94, { propPrefix: '--upper-cut' });
    }

    // 2. Lower curved boundary revealing the navigation & legal surface
    const indexTop = indexEl.getBoundingClientRect().top;
    const lowerRaw = clamp((vh - indexTop) / (vh * 0.72));
    const lowerSnapped = Math.round(lowerRaw * 200) / 200;
    if (lowerSnapped !== lastLower) {
      lastLower = lowerSnapped;
      paintChapterEdge(indexEl, lowerSnapped, 0.28, 0.66, 0.62, 0.94, { propPrefix: '--lower-cut' });
    }

    // 3. Subtle film drift while invitation is in viewport
    const sceneBounds = scene.getBoundingClientRect();
    const passage = clamp((vh - sceneBounds.top) / (vh + sceneBounds.height));
    const offsetStr = `${(9 - passage * 18).toFixed(2)}%`;
    if (offsetStr !== lastOffset) {
      lastOffset = offsetStr;
      scene.style.setProperty('--footer-offset', offsetStr);
    }
  }

  function scheduleScroll() {
    if (!scrollFrame && footerVisible && !motionState.reduced) {
      scrollFrame = requestAnimationFrame(renderScroll);
    }
  }

  function syncAtmosphere() {
    const moving = sceneVisible && !motionState.reduced && !document.hidden;
    scene.classList.toggle('is-moving', moving);

    if (control) {
      control.hidden = motionState.systemReduced;
      control.textContent = motionState.preference === 'paused' ? 'Resume light' : 'Pause light';
      control.setAttribute('aria-pressed', String(motionState.preference === 'paused'));
    }

    if (!film) return;
    if (!moving || motionState.saveData) {
      requestedVideo = false;
      film.pause();
      return;
    }

    if (!film.hasAttribute('src') && film.dataset.src) {
      film.src = film.dataset.src;
    }
    if (requestedVideo) return;
    requestedVideo = true;
    void film.play().catch(() => {
      requestedVideo = false;
      scene.classList.remove('is-playing');
    });
  }

  // Pointer-driven warm reflection on scene & CTA (completely inert on touch / reduced motion)
  mountPointerLight(cta ? [scene, cta] : [scene], () => motionState.reduced);

  control?.addEventListener('click', () => {
    const next = getMotionState().preference === 'paused' ? 'auto' : 'paused';
    setMotionPreference(next);
  });

  film?.addEventListener('playing', () => scene.classList.add('is-playing'));
  film?.addEventListener('error', () => scene.classList.remove('is-playing'));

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

  new IntersectionObserver(([entry]) => {
    sceneVisible = Boolean(entry?.isIntersecting);
    syncAtmosphere();
  }).observe(scene);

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
}
