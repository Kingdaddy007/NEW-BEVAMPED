import Lenis from 'lenis';
import { mountMaterialFields } from '../utils/material-field';
import { mountChapterEdges } from '../utils/chapter-edge';
import {
  getMotionState,
  mountPointerLight,
  plateauPhase,
  subscribeMotionState,
} from '../utils/motion-contract';
import { mountSurfaceShades } from '../utils/surface-shade';
import { mountCasePreviews } from './case-previews';
import { commitCaseHandoff } from './page-curtain';
import { mountWorkStage } from './work-stage';

const folds = document.querySelectorAll<HTMLElement>('.page-fold');
if (folds.length) mountChapterEdges(folds);
mountSurfaceShades(document.querySelectorAll<HTMLElement>(
  '.case-opening, .case-film, .ed-approach, .process-scene, .ed-about, .ed-contact',
));

mountCasePreviews(document.querySelectorAll<HTMLVideoElement>('[data-case-preview]'));

let motionReduced = false;
subscribeMotionState(state => {
  motionReduced = state.reduced;
});

mountPointerLight(
  document.querySelectorAll<HTMLElement>('[data-pointer-light]'),
  () => motionReduced,
);

// Staggered heading entrance honoring both OS reduced-motion and menu pause.
const entrance = new IntersectionObserver(
  (entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      if (motionReduced || (document.documentElement.dataset.routeArrival && entry.target.closest(".case-header"))) continue;

      entry.target.querySelectorAll('.type-ink').forEach((line, index) => {
        line.animate(
          [{ transform: 'translateY(102%) skewY(2deg)' }, { transform: 'none' }],
          {
            duration: entry.target.closest('.work-cover') ? 960 : 760,
            delay: 95 * index,
            easing: 'cubic-bezier(.19,.78,.22,1)',
            fill: 'backwards',
          },
        );
      });
    }
  },
  { rootMargin: '0px 0px -8% 0px' },
);
document.querySelectorAll('[data-reveal]').forEach(heading => entrance.observe(heading));

// T04 — Sequential turn/depth reveal, reading hold, and controlled exit on Work entries.
function mountWorkEntries() {
  const cards = [...document.querySelectorAll<HTMLElement>('[data-work-entry]')];
  if (!cards.length) return;

  const visible = new Set<HTMLElement>();
  let raf = 0;

  function resetCards() {
    for (const card of cards) {
      card.style.removeProperty('--work-shift');
      card.style.removeProperty('--work-tilt-x');
      card.style.removeProperty('--work-tilt-y');
      card.style.removeProperty('--work-scale');
      card.style.removeProperty('--work-opacity');
      card.dataset.workPhase = 'settled';
    }
  }

  function render() {
    raf = 0;
    if (motionReduced) {
      resetCards();
      return;
    }

    const vh = window.innerHeight || 900;
    const isNarrow = window.innerWidth <= 800;
    const tiltFactor = isNarrow ? 0.45 : 1;

    for (let index = 0; index < cards.length; index++) {
      const card = cards[index];
      if (!visible.has(card)) continue;

      const rect = card.getBoundingClientRect();
      const raw = (vh - rect.top) / (vh + rect.height);
      const { signed, settled } = plateauPhase(raw, 0.24, 0.76);
      const direction = index % 2 === 0 ? 1 : -1;

      const shiftY = signed < 0 ? -signed * 28 : -signed * 14;
      const tiltX = signed < 0 ? -signed * 2.4 * tiltFactor : -signed * 1.3 * tiltFactor;
      const tiltY = signed < 0 ? -signed * 1.9 * direction * tiltFactor : 0;
      const scale = 1 - Math.abs(signed) * 0.024;
      const opacity = 0.76 + settled * 0.24;

      card.style.setProperty('--work-shift', `${shiftY.toFixed(2)}px`);
      card.style.setProperty('--work-tilt-x', `${tiltX.toFixed(2)}deg`);
      card.style.setProperty('--work-tilt-y', `${tiltY.toFixed(2)}deg`);
      card.style.setProperty('--work-scale', scale.toFixed(4));
      card.style.setProperty('--work-opacity', opacity.toFixed(3));
      card.dataset.workPhase = signed === 0 ? 'settled' : signed < 0 ? 'entering' : 'exiting';
    }
  }

  function schedule() {
    if (!raf && visible.size && !motionReduced) {
      raf = requestAnimationFrame(render);
    }
  }

  const observer = new IntersectionObserver(
    entries => {
      for (const entry of entries) {
        const el = entry.target as HTMLElement;
        if (entry.isIntersecting) visible.add(el);
        else visible.delete(el);
      }
      schedule();
    },
    { rootMargin: '12% 0px 12% 0px' },
  );

  for (const card of cards) observer.observe(card);

  subscribeMotionState(state => {
    if (state.reduced) {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      resetCards();
    } else {
      schedule();
    }
  });

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
}
mountWorkEntries();
mountWorkStage();

// T10 — Deliberate continued downward scroll into the next project.
function mountNextCaseHandoff() {
  const nextSection = document.querySelector<HTMLElement>('[data-next-study]');
  if (!nextSection) return;

  const actionLink = nextSection.querySelector<HTMLAnchorElement>('.next-study__action');
  const href = nextSection.dataset.href || actionLink?.getAttribute('href');
  if (!href) return;

  const cover = nextSection.querySelector<HTMLElement>('.case-cover');
  const coverImg = nextSection.querySelector<HTMLImageElement>('.case-cover img');
  const title = nextSection.dataset.nextTitle || nextSection.querySelector('h2')?.textContent?.trim();
  const tone = [...nextSection.classList].find(cls => cls.startsWith('case-tone--'));

  let progress = 0;
  let committed = false;
  // Never auto-trigger on restored scroll positions (e.g. Back or reload at bottom).
  let armedAt = performance.now() + (window.scrollY > 40 ? 850 : 300);
  let decayTimer = 0;
  let releaseTimer = 0;
  let touchDragging = false;
  let lastTouchY = 0;

  function setProgress(value: number) {
    progress = Math.max(0, Math.min(1, value));
    nextSection!.style.setProperty('--handoff-progress', progress.toFixed(3));
    nextSection!.classList.toggle('is-charging', progress > 0.02);
  }

  function clearDecay() {
    if (decayTimer) {
      window.clearTimeout(decayTimer);
      decayTimer = 0;
    }
  }

  function scheduleDecay() {
    clearDecay();
    decayTimer = window.setTimeout(() => {
      if (!committed && progress > 0 && progress < 1) {
        setProgress(0);
      }
    }, 900);
  }

  function resetHandoff(cooldownMs = 0) {
    clearDecay();
    if (releaseTimer) {
      window.clearTimeout(releaseTimer);
      releaseTimer = 0;
    }
    committed = false;
    touchDragging = false;
    nextSection!.classList.remove('is-committing', 'is-charging');
    setProgress(0);
    if (cooldownMs > 0) {
      armedAt = performance.now() + cooldownMs;
    }
  }

  function atBottom(): boolean {
    const doc = document.documentElement;
    const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
    if (maxScroll < 80) return false;
    const nearBottom = window.scrollY >= maxScroll - 28;
    if (!nearBottom) return false;
    const rect = nextSection!.getBoundingClientRect();
    return rect.top <= window.innerHeight * 0.45 && rect.bottom >= window.innerHeight * 0.55;
  }

  function commit() {
    if (committed) return;
    committed = true;
    clearDecay();
    setProgress(1);
    nextSection!.classList.add('is-committing');

    const didCommit = commitCaseHandoff({
      url: href!,
      coverRect: cover?.getBoundingClientRect() ?? null,
      imageSrc: coverImg?.currentSrc || coverImg?.getAttribute('src') || undefined,
      title,
      tone,
    });

    if (!didCommit) {
      resetHandoff(400);
      return;
    }

    releaseTimer = window.setTimeout(() => {
      resetHandoff(500);
    }, 2200);
  }

  window.addEventListener(
    'wheel',
    event => {
      if (motionReduced || committed || performance.now() < armedAt) return;
      if (event.ctrlKey) return;

      if (event.deltaY < 0) {
        if (progress > 0) {
          clearDecay();
          setProgress(progress - Math.abs(event.deltaY) / 110);
        }
        return;
      }

      if (event.deltaY > 0 && atBottom()) {
        const step = Math.min(Math.abs(event.deltaY), 160) / 380;
        setProgress(progress + step);
        if (progress >= 1) {
          commit();
        } else {
          scheduleDecay();
        }
      }
    },
    { passive: true },
  );

  window.addEventListener(
    'scroll',
    () => {
      if (!committed && progress > 0 && !atBottom()) {
        clearDecay();
        setProgress(0);
      }
    },
    { passive: true },
  );

  window.addEventListener(
    'touchstart',
    event => {
      if (!event.touches.length) return;
      touchDragging = true;
      lastTouchY = event.touches[0].clientY;
    },
    { passive: true },
  );

  window.addEventListener(
    'touchmove',
    event => {
      if (motionReduced || committed || !touchDragging || !event.touches.length) return;
      if (performance.now() < armedAt) return;
      const currentY = event.touches[0].clientY;
      const dy = lastTouchY - currentY;
      lastTouchY = currentY;

      if (dy < -2) {
        if (progress > 0) {
          clearDecay();
          setProgress(progress - Math.abs(dy) / 70);
        }
        return;
      }

      if (dy > 2 && atBottom()) {
        setProgress(progress + dy / 150);
        if (progress >= 1) {
          commit();
        } else {
          scheduleDecay();
        }
      }
    },
    { passive: true },
  );

  const endTouch = () => {
    touchDragging = false;
    if (!committed && progress > 0 && progress < 1) {
      scheduleDecay();
    }
  };
  window.addEventListener('touchend', endTouch, { passive: true });
  window.addEventListener('touchcancel', endTouch, { passive: true });

  window.addEventListener('pageshow', () => {
    resetHandoff(850);
  });

  subscribeMotionState(state => {
    if (state.reduced) resetHandoff(0);
  });
}
mountNextCaseHandoff();

// Legacy expandable recordings (kept as safe no-op if any older page retains one).
for (const recording of document.querySelectorAll<HTMLDetailsElement>('.recording')) {
  const player = recording.querySelector('video')!;
  recording.addEventListener('toggle', () => {
    if (recording.open && !player.hasAttribute('src')) {
      player.src = matchMedia('(max-width: 760px)').matches
        ? player.dataset.mobileSrc ?? player.dataset.src!
        : player.dataset.src!;
    }
    if (!recording.open) player.pause();
  });
}

// Legacy Approach demo & Contact fallback handlers (no-op when absent).
const preview = document.querySelector<HTMLElement>('.method-demo');
if (preview) {
  const stage = preview.querySelector<HTMLElement>('.method-demo__frame')!;
  for (const button of preview.querySelectorAll<HTMLButtonElement>('button')) {
    button.addEventListener('click', () => {
      stage.dataset.view = button.value;
      preview.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-pressed', 'true');
    });
  }
  preview.querySelector('.method-demo__controls')!.removeAttribute('hidden');
}

const form = document.querySelector<HTMLFormElement>('.contact-form');
if (form) {
  form.hidden = false;
  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    const subject = 'BEVAMPED project inquiry from ' + data.get('name');
    const message = [
      'Hello BEVAMPED,',
      '',
      String(data.get('project')),
      '',
      'Name: ' + data.get('name'),
      'Email: ' + data.get('email'),
      data.get('site') ? 'Current site: ' + data.get('site') : '',
    ].join('\n');

    form.querySelector('[role="status"]')!.textContent =
      'Your email draft is ready to open. Send it from your email app.';
    location.href =
      'mailto:hello@bevamped.studio?subject=' +
      encodeURIComponent(subject) +
      '&body=' +
      encodeURIComponent(message);
  });
}

mountMaterialFields();

/**
 * Unify smooth desktop wheel momentum across inner pages to match Home's
 * gallery scroll feel while keeping native phone touch scrolling untouched
 * and yielding cleanly whenever the Cal.com modal or Menu locks scroll.
 */
function mountInnerPageScroll() {
  if (!matchMedia('(pointer: fine)').matches) return;

  let lenis: Lenis | null = null;
  let reduced = getMotionState().reduced;

  const isScrollLocked = () =>
    document.documentElement.classList.contains('cal-modal-open') ||
    document.documentElement.classList.contains('menu-open') ||
    document.body.classList.contains('menu-open');

  const syncLenis = () => {
    if (reduced) {
      if (lenis) {
        lenis.destroy();
        lenis = null;
      }
      return;
    }

    if (!lenis) {
      lenis = new Lenis({
        lerp: 0.16,
        autoRaf: true,
        smoothWheel: true,
        syncTouch: false,
      });
    }

    if (isScrollLocked()) lenis.stop();
    else lenis.start();
  };

  subscribeMotionState(state => {
    reduced = state.reduced;
    syncLenis();
  });

  const lockObserver = new MutationObserver(syncLenis);
  lockObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  lockObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });

  syncLenis();
}

mountInnerPageScroll();
