import './editorial-pages.css';
import { initApproachExperience } from './approach-stage';
import { initAboutExperience } from './about-stage';
import { initCommissionExperience } from './commission-stage';
import { initContactExperience } from './contact-stage';
import {
  getMotionState,
  plateauPhase,
  subscribeMotionState,
  type MotionState,
} from '../utils/motion-contract';

function isMotionReduced(state?: MotionState): boolean {
  return (state ?? getMotionState()).reduced;
}

/**
 * Reusable Tactile FAQ controller (T16) — exported so Home can mount the exact
 * same accessible disclosure behavior in Phase 3.
 *
 * - Mouse, touch, and keyboard accessible (button + aria-expanded + aria-controls)
 * - Subtle light deformation tracking pointer/focus without moving answer text
 * - Rapid-toggle safe: state updates synchronously with zero stuck animations
 * - Respects prefers-reduced-motion and dataset.motion === 'paused'
 */
export function initTactileFaq(root: ParentNode = document): () => void {
  const containers = Array.from(root.querySelectorAll<HTMLElement>('[data-tactile-faq]'));
  if (!containers.length) return () => {};

  const cleanups: Array<() => void> = [];
  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;

  for (const container of containers) {
    if (container.dataset.faqMounted === 'true') continue;
    container.dataset.faqMounted = 'true';
    container.dataset.faqReady = 'true';

    const items = Array.from(container.querySelectorAll<HTMLElement>('.faq-item'));

    for (const item of items) {
      const trigger = item.querySelector<HTMLButtonElement>('.faq-trigger');
      const panelId = trigger?.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : item.querySelector<HTMLElement>('.faq-panel');
      if (!trigger || !panel) continue;

      let hideTimer = 0;

      const setOpen = (open: boolean, immediate = false) => {
        window.clearTimeout(hideTimer);
        hideTimer = 0;

        trigger.setAttribute('aria-expanded', String(open));
        item.dataset.open = String(open);

        if (open) {
          panel.hidden = false;
          // Force frame flush so grid-template-rows animates cleanly from 0fr -> 1fr
          if (!immediate && !isMotionReduced()) {
            void panel.offsetHeight;
          }
          return;
        }

        if (immediate || isMotionReduced()) {
          panel.hidden = true;
        } else {
          hideTimer = window.setTimeout(() => {
            hideTimer = 0;
            if (item.dataset.open !== 'true') {
              panel.hidden = true;
            }
          }, 380);
        }
      };

      // Start closed cleanly on JS hydration (remains readable without JS)
      const initialOpen = item.dataset.open === 'true';
      setOpen(initialOpen, true);

      const onClick = () => {
        const nextOpen = trigger.getAttribute('aria-expanded') !== 'true';
        setOpen(nextOpen);
      };

      const onFocus = () => {
        item.style.setProperty('--question-x', '28%');
      };

      const onPointerMove = (event: PointerEvent) => {
        if (!canHover || isMotionReduced() || event.pointerType !== 'mouse') return;
        const rect = item.getBoundingClientRect();
        if (rect.width <= 0) return;
        const pct = Math.max(10, Math.min(90, ((event.clientX - rect.left) / rect.width) * 100));
        item.style.setProperty('--question-x', `${pct.toFixed(1)}%`);
      };

      trigger.addEventListener('click', onClick);
      trigger.addEventListener('focus', onFocus);
      item.addEventListener('pointermove', onPointerMove, { passive: true });

      cleanups.push(() => {
        window.clearTimeout(hideTimer);
        trigger.removeEventListener('click', onClick);
        trigger.removeEventListener('focus', onFocus);
        item.removeEventListener('pointermove', onPointerMove);
      });
    }
  }

  return () => {
    for (const fn of cleanups) fn();
  };
}

/**
 * Scroll-driven scenes with plateau reading holds (T11, T14, T15).
 * Pauses cleanly in reduced motion and dataset.motion === 'paused'.
 */
function initScrollScenes(getState: () => MotionState) {
  const scenes = Array.from(document.querySelectorAll<HTMLElement>('[data-scene]'));
  if (!scenes.length) return () => {};

  const visible = new Set<HTMLElement>();
  let rafId = 0;

  const setStatic = () => {
    for (const scene of scenes) {
      scene.style.setProperty('--scene', '0.5');
      scene.style.setProperty('--scene-signed', '0');
      scene.style.setProperty('--scene-settled', '1');
    }
  };

  const render = () => {
    rafId = 0;
    if (getState().reduced) {
      setStatic();
      return;
    }

    const vh = window.innerHeight || 900;
    for (const scene of visible) {
      const bounds = scene.getBoundingClientRect();
      const raw = Math.max(0, Math.min(1, (vh - bounds.top) / (vh + bounds.height)));
      const phase = plateauPhase(raw, 0.3, 0.7);
      scene.style.setProperty('--scene', raw.toFixed(3));
      scene.style.setProperty('--scene-signed', phase.signed.toFixed(3));
      scene.style.setProperty('--scene-settled', phase.settled.toFixed(3));
    }
  };

  const schedule = () => {
    if (!rafId) rafId = requestAnimationFrame(render);
  };

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const el = entry.target as HTMLElement;
        if (entry.isIntersecting) visible.add(el);
        else visible.delete(el);
      }
      schedule();
    },
    { rootMargin: '10% 0px 10% 0px' },
  );

  scenes.forEach((scene) => observer.observe(scene));
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);

  return (state?: MotionState) => {
    if (state?.reduced) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      setStatic();
    } else {
      schedule();
    }
  };
}

/**
 * Autonomous warm ambient light drift + gentle fine-pointer surface reflection.
 * Stops RAF completely when dataset.motion === 'paused' or OS reduced motion.
 */
function initAtmosphericLight(getState: () => MotionState) {
  const surfaces = Array.from(document.querySelectorAll<HTMLElement>('.light-surface'));
  const driftLayers = Array.from(document.querySelectorAll<HTMLElement>('.focus-glass, .about-glass'));
  const ctas = Array.from(document.querySelectorAll<HTMLElement>('.ed-cta'));
  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;

  const pointerOwned = new WeakSet<HTMLElement>();

  if (canHover) {
    for (const surface of surfaces) {
      surface.addEventListener(
        'pointermove',
        (event) => {
          if (getState().reduced || event.pointerType !== 'mouse') return;
          const rect = surface.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) return;
          pointerOwned.add(surface);
          const x = Math.max(8, Math.min(92, ((event.clientX - rect.left) / rect.width) * 100));
          const y = Math.max(8, Math.min(92, ((event.clientY - rect.top) / rect.height) * 100));
          surface.style.setProperty('--light-x', `${x.toFixed(1)}%`);
          surface.style.setProperty('--light-y', `${y.toFixed(1)}%`);
        },
        { passive: true },
      );
      surface.addEventListener('pointerleave', () => {
        pointerOwned.delete(surface);
      });
    }

    for (const cta of ctas) {
      cta.addEventListener(
        'pointermove',
        (event) => {
          if (getState().reduced || event.pointerType !== 'mouse') return;
          const rect = cta.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) return;
          const x = ((event.clientX - rect.left) / rect.width) * 100;
          const y = ((event.clientY - rect.top) / rect.height) * 100;
          cta.style.setProperty('--cta-x', `${x.toFixed(1)}%`);
          cta.style.setProperty('--cta-y', `${y.toFixed(1)}%`);
        },
        { passive: true },
      );
    }
  }

  // Autonomous light belongs to the visibility-gated Canvas renderer. Keep
  // this layer event-driven; repainting every CSS gradient on every page at
  // 24 Hz caused unnecessary work even when those sections were offscreen.
  return () => {
    if (!getState().reduced) return;
    for (const surface of surfaces) {
      surface.style.removeProperty('--light-x');
      surface.style.removeProperty('--light-y');
    }
    for (const layer of driftLayers) {
      layer.style.removeProperty('--drift-x');
      layer.style.removeProperty('--drift-y');
    }
  };
}

// Boot all editorial page behaviors under the shared motion contract
function mountEditorialPages() {
  let currentMotion: MotionState = getMotionState();
  const getState = () => currentMotion;

  const syncScenes = initScrollScenes(getState);
  const syncLight = initAtmosphericLight(getState);
  initApproachExperience(getState);
  initAboutExperience(getState);
  const syncCommission = initCommissionExperience(getState);
  initTactileFaq(document);
  initContactExperience(getState);

  subscribeMotionState((state) => {
    currentMotion = state;
    syncScenes(state);
    syncLight();
    syncCommission();
  });
}

mountEditorialPages();
