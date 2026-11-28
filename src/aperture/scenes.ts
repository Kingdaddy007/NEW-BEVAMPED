import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { paintChapterEdge } from '../utils/chapter-edge';
import { subscribeMotionState } from '../utils/motion-contract';

gsap.registerPlugin(ScrollTrigger);

export function mountScenes() {
  let media: gsap.MatchMedia | undefined;
  let currentPaused: boolean | undefined;

  function rebuild(paused: boolean) {
    media?.revert();
    media = gsap.matchMedia();

    media.add(
      {
        always: 'all',
        motion: '(prefers-reduced-motion: no-preference)',
        wide: '(min-width: 801px) and (min-height: 580px)',
        tall: '(min-height: 510px)',
        wheel: '(hover: hover) and (pointer: fine)',
        processStage: '(min-width: 861px) and (min-height: 680px)',
      },
      context => {
        const { motion, wide, wheel, processStage } = context.conditions!;
        const allowMotion = Boolean(motion) && !paused;
        const restoreArt = processStage && allowMotion ? undefined : placeProcessArt();

        if (!allowMotion) {
          // Ensure static readable state for reduced/paused motion across all beats
          setStaticVisitState();
          return restoreArt;
        }

        const cleanCuts = mountHandoffs(wide);
        mountSurfaces(wide);
        mountType(wide);
        const restoreVisit = mountVisit(wide);
        const cleanProcess = processStage ? mountProcessStage() : undefined;
        mountExhibition(wide);
        const cleanWheel = wide && wheel ? mountWheel() : undefined;

        function refresh() {
          ScrollTrigger.refresh();
        }
        document.addEventListener('toggle', refresh, true);
        void document.fonts.ready.then(refresh);

        return () => {
          document.removeEventListener('toggle', refresh, true);
          restoreArt?.();
          cleanCuts();
          restoreVisit?.();
          cleanProcess?.();
          cleanWheel?.();
        };
      },
    );
  }

  subscribeMotionState(state => {
    const paused = state.reduced;
    if (paused === currentPaused) return;
    currentPaused = paused;
    rebuild(paused);
  });
}

function setStaticVisitState() {
  const passage = document.querySelector<HTMLElement>('.visit-passage');
  if (!passage) return;
  passage.classList.remove('is-directed');
  passage.dataset.visitStep = '0';
  passage.querySelectorAll<HTMLElement>('.visit-sequence li').forEach(li => {
    li.style.opacity = '';
    li.style.transform = '';
    li.style.clipPath = '';
    li.classList.add('is-active');
  });
  passage.querySelectorAll<HTMLElement>('.visit-window__view').forEach((view, idx) => {
    view.classList.toggle('is-active', idx === 1); // Show real project work frame cleanly in static state
  });
}

function mountWheel() {
  const lenis = new Lenis({ lerp: 0.17, autoRaf: false, smoothWheel: true, syncTouch: false });
  const off = lenis.on('scroll', () => ScrollTrigger.update());
  const tick = (time: number) => lenis.raf(time * 1000);
  gsap.ticker.add(tick);

  return () => {
    gsap.ticker.remove(tick);
    off();
    lenis.destroy();
  };
}

function handoff(panel: HTMLElement, wide: boolean) {
  return gsap.timeline({
    defaults: { duration: 1, ease: 'none' },
    scrollTrigger: {
      trigger: panel,
      start: 'top bottom',
      end: 'top 19%',
      scrub: wide ? 0.25 : true,
      invalidateOnRefresh: true,
    },
  });
}

function mountHandoffs(wide: boolean) {
  const chapters = Array.from(
    document.querySelectorAll<HTMLElement>('.method, .collection, .standard, .instrument'),
  );
  chapters.forEach((panel, index) => {
    const reverse = index % 2 === 1;
    bendEdge(panel, handoff(panel, wide), reverse ? 0.26 : 0.74, reverse ? 0.68 : 0.32, 0.58, 0.94);
  });

  const about = document.querySelector<HTMLElement>('.point');
  const questions = document.querySelector<HTMLElement>('.questions');
  if (about) {
    const fromHero = handoff(about, wide);
    bendEdge(about, fromHero, 0.78, 0.28, 0.55, 0.96);
    fromHero.to('.hero-content', { y: () => -Math.min(innerHeight * 0.14, wide ? 120 : 50) }, 0);
    fromHero.to('.hero-actions', { y: wide ? -38 : -14 }, 0);
    fromHero.to('.field', { '--poster-lift': '-6%' }, 0);
  }

  if (questions) {
    const fromStudy = handoff(questions, wide);
    bendEdge(questions, fromStudy, 0.68, 0.34, 0.64, 0.9);
    fromStudy.fromTo('.question-grid', { y: wide ? 48 : 20 }, { y: 0 }, 0);
  }

  return () =>
    [...chapters, about, questions].forEach(panel => {
      panel?.style.removeProperty('--cut-outline');
      panel?.style.removeProperty('--cut-halo');
    });
}

function bendEdge(
  panel: HTMLElement,
  timeline: ReturnType<typeof gsap.timeline>,
  start: number,
  end: number,
  breadth: number,
  depth: number,
) {
  const cut = { progress: 0 };
  let lastSnapped = -1;
  timeline.to(
    cut,
    {
      progress: 1,
      onUpdate: () => {
        const snapped = Math.round(cut.progress * 160) / 160;
        if (snapped === lastSnapped) return;
        lastSnapped = snapped;
        paintChapterEdge(panel, snapped, start, end, breadth, depth);
      },
    },
    0,
  );
}

function mountSurfaces(wide: boolean) {
  const grounds = [
    { selector: '.method-light', distance: 9 },
    { selector: '.commission-light', distance: 11 },
    { selector: '.studio-light', distance: 14 },
    { selector: '.question-light', distance: 10 },
  ];

  for (const { selector, distance } of grounds) {
    const surface = document.querySelector<HTMLElement>(selector);
    if (!surface) continue;
    const amplitude = wide ? distance : distance * 0.55;
    gsap.fromTo(
      surface,
      { '--light-drift': amplitude + '%' },
      {
        '--light-drift': -amplitude + '%',
        ease: 'none',
        scrollTrigger: {
          trigger: surface.parentElement,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.34,
        },
      },
    );
  }
}

function mountType(wide: boolean) {
  for (const heading of document.querySelectorAll<HTMLElement>('[data-chapter-title]')) {
    if (heading.id === 'pov-title') continue;

    const reveal = gsap.timeline({
      scrollTrigger: { trigger: heading, start: 'top 88%', toggleActions: 'play none none reverse' },
    });
    reveal.from(heading.querySelectorAll('.type-ink'), {
      yPercent: 104,
      skewY: wide ? 2.6 : 1.4,
      duration: 0.96,
      stagger: 0.16,
      ease: 'power3.out',
    });
    const dot = heading.querySelector('.type-dot');
    if (dot) {
      reveal.from(dot, { opacity: 0, scale: 0.65, duration: 0.42, ease: 'back.out(1.6)' }, 0.46);
    }
    const copy = heading.parentElement?.querySelector(':scope > [data-chapter-copy], .instrument-intro-copy [data-chapter-copy]');
    if (copy) reveal.from(copy, { y: 16, opacity: 0.35, duration: 0.78, ease: 'power2.out' }, 0.36);
  }

  for (const step of document.querySelectorAll<HTMLElement>('.process-step')) {
    const title = step.querySelector('h3');
    const description = step.querySelector('p:not(.label)');
    if (title) {
      gsap.from(title, {
        y: 16,
        opacity: 0.45,
        duration: 0.72,
        ease: 'power3.out',
        scrollTrigger: { trigger: step, start: 'top 90%', toggleActions: 'play none none reverse' },
      });
    }
    if (description) {
      gsap.from(description, {
        y: 12,
        opacity: 0.42,
        duration: 0.78,
        delay: 0.08,
        ease: 'power2.out',
        scrollTrigger: { trigger: step, start: 'top 90%', toggleActions: 'play none none reverse' },
      });
    }
  }

  mountAboutType(wide);
}

function mountAboutType(wide: boolean) {
  const title = document.querySelector<HTMLElement>('#pov-title');
  if (!title) return;
  const [firstLine, secondLine] = Array.from(title.querySelectorAll('.type-ink'));
  const words = title.querySelectorAll('.arrival-word');
  const copy = document.querySelector('.point-copy');
  const punctuation = title.querySelector('.type-stop');
  if (!firstLine || !secondLine || !copy || !punctuation) return;

  const dot = punctuation.querySelector('.type-stop__dot');
  const echoes = punctuation.querySelectorAll('.type-stop__echo');

  const reveal = gsap.timeline({
    scrollTrigger: { trigger: title, start: 'top 82%', toggleActions: 'play none none reverse' },
  });

  reveal
    .from(firstLine, { yPercent: 106, skewY: wide ? 3.2 : 1.6, duration: 0.98, ease: 'power3.out' }, 0)
    .from(secondLine, { yPercent: 108, duration: 1.08, ease: 'power3.out' }, 0.22)
    .from(words, { x: wide ? -20 : -8, y: 10, opacity: 0.48, stagger: 0.15, duration: 0.78, ease: 'power3.out' }, 0.42)
    .from(copy.children, { y: 18, opacity: 0.3, stagger: 0.16, duration: 0.82, ease: 'power2.out' }, 0.7);

  const punctuationReveal = gsap.timeline({
    scrollTrigger: { trigger: secondLine.parentElement, start: 'bottom 94%', toggleActions: 'play none none reverse' },
  });
  punctuationReveal
    .from(dot, { y: '.22em', scale: 0.7, opacity: 0, duration: 0.5, ease: 'back.out(1.6)' }, 0.7)
    .fromTo(
      echoes,
      { x: 0, y: 0, opacity: 0, scale: 0.72 },
      {
        x: (index: number) => (index ? '.47em' : '.24em'),
        y: (index: number) => (index ? '-.16em' : '-.075em'),
        opacity: 0.81,
        scale: 0.84,
        duration: 0.4,
        stagger: 0.12,
        ease: 'power2.out',
      },
      0.92,
    )
    .to(echoes, { x: 0, y: 0, opacity: 0, scale: 0.54, duration: 0.48, stagger: 0.06, ease: 'power2.inOut' }, 1.62);
}

// Compact & reduced-motion layouts put every stage's real visual directly beside its explanation.
function placeProcessArt() {
  const source = document.querySelector<HTMLElement>('.process-stage .stage-glass');
  if (!source) return () => {};
  const plates = Array.from(source.querySelectorAll<HTMLElement>('[data-process-art]'));
  const observer = new IntersectionObserver(
    entries => {
      for (const entry of entries) {
        entry.target.toggleAttribute('data-visible', entry.isIntersecting);
      }
    },
    { threshold: 0.22 },
  );
  const frames = plates.map(plate => {
    const frame = document.createElement('div');
    frame.className = 'process-illustration stage-glass';
    frame.setAttribute('aria-hidden', 'true');
    const stepTarget = document.getElementById(plate.dataset.processArt!);
    stepTarget?.append(frame);
    frame.append(plate);
    observer.observe(frame);
    return frame;
  });
  return () => {
    observer.disconnect();
    source.append(...plates);
    frames.forEach(frame => frame.remove());
  };
}

function mountProcessStage() {
  const process = document.querySelector<HTMLElement>('.process');
  const stage = process?.querySelector<HTMLElement>('.process-stage');
  if (!process || !stage) return () => {};
  const steps = Array.from(process.querySelectorAll<HTMLElement>('.process-step'));

  function update() {
    const readLine = innerHeight * 0.54;
    let current = steps[0];
    for (const step of steps) {
      if (step.getBoundingClientRect().top > readLine) break;
      current = step;
    }
    if (stage!.dataset.stage === current.id) return;

    stage!.dataset.stage = current.id;
    steps.forEach(step => step.classList.toggle('is-current', step === current));
  }

  delete stage.dataset.stage;
  update();
  ScrollTrigger.create({
    trigger: process,
    start: 'top bottom',
    end: 'bottom top',
    onUpdate: update,
    onRefresh: update,
  });
  gsap.fromTo(
    stage,
    { '--process-light': '9%' },
    {
      '--process-light': '-10%',
      ease: 'none',
      scrollTrigger: { trigger: process, start: 'top bottom', end: 'bottom top', scrub: true },
    },
  );

  return () => steps.forEach(step => step.classList.remove('is-current'));
}

function mountExhibition(wide: boolean) {
  const prints = document.querySelectorAll<HTMLElement>('.print');
  prints.forEach((print, index) => {
    const mount = print.querySelector('.print-mount');
    if (!mount) return;
    const side = index % 2 ? 1 : -1;
    const turn = gsap.timeline({
      scrollTrigger: { trigger: print, start: 'top bottom', end: 'bottom top', scrub: true },
      defaults: { ease: 'sine.inOut' },
    });
    turn
      .fromTo(
        mount,
        {
          rotationY: side * (wide ? 26 : 14),
          rotationX: 8,
          rotationZ: side * 2,
          xPercent: side * (wide ? 9 : 3),
          z: wide ? -85 : -36,
        },
        { rotationY: 0, rotationX: 0, rotationZ: 0, xPercent: 0, z: 0, duration: 0.32 },
      )
      .to(
        mount,
        { rotationY: -side * (wide ? 14 : 8), rotationX: -4, xPercent: -side * 2, z: -28, duration: 0.28 },
        0.72,
      );
  });
}

/**
 * T13 — Rotating aperture synchronized with the 3 visitor takeaways:
 *   0: Positioning ("Know what you do.")
 *   1: Real project evidence ("See how you think.")
 *   2: Clear contact invitation ("Know how to begin.")
 * On mobile/short viewports, retains full readable list without clipping or hidden text.
 */
function mountVisit(wide: boolean) {
  const passage = document.querySelector<HTMLElement>('.visit-passage');
  if (!passage) return () => {};
  const spreads = Array.from(passage.querySelectorAll<HTMLElement>('.visit-sequence li'));
  const views = Array.from(passage.querySelectorAll<HTMLElement>('.visit-window__view'));
  const stage = passage.querySelector<HTMLElement>('.visit-stage');
  if (!stage || spreads.length < 3) return () => {};

  function setStep(activeIndex: number) {
    passage!.dataset.visitStep = String(activeIndex);
    views.forEach((view, idx) => view.classList.toggle('is-active', idx === activeIndex));
    spreads.forEach((li, idx) => li.classList.toggle('is-active', idx === activeIndex));
  }

  // Only pin/direct on tall desktop viewports where sticky hold is comfortable;
  // mobile shows all 3 thoughts sequentially with synced iris reveal and zero clipping.
  if (!wide || innerHeight < 620) {
    setStaticVisitState();
    const st = ScrollTrigger.create({
      trigger: passage,
      start: 'top 70%',
      end: 'bottom 30%',
      onUpdate: self => {
        const idx = self.progress < 0.34 ? 0 : self.progress < 0.68 ? 1 : 2;
        passage.dataset.visitStep = String(idx);
        views.forEach((view, i) => view.classList.toggle('is-active', i === idx));
        stage.style.setProperty('--iris-turn', `${(-20 + self.progress * 110).toFixed(1)}deg`);
        stage.style.setProperty('--blade-spread', `${(14 + self.progress * 24).toFixed(1)}%`);
      },
    });
    return () => {
      st.kill();
      setStaticVisitState();
    };
  }

  passage.classList.add('is-directed');
  setStep(0);

  const turns = gsap.timeline({
    scrollTrigger: {
      trigger: passage,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.24,
      invalidateOnRefresh: true,
      onUpdate: self => {
        const idx = self.progress < 0.33 ? 0 : self.progress < 0.67 ? 1 : 2;
        if (passage.dataset.visitStep !== String(idx)) setStep(idx);
      },
    },
  });

  // Explicit entry, settled hold, and controlled exit for each beat
  for (let index = 1; index < spreads.length; index++) {
    const at = index - 0.52;
    turns
      .to(spreads[index - 1], { yPercent: -18, opacity: 0, duration: 0.32, ease: 'power2.in' }, at)
      .fromTo(
        spreads[index],
        { clipPath: 'inset(100% 0 0 0)', yPercent: 14, opacity: 0 },
        { clipPath: 'inset(0% 0 0 0)', yPercent: 0, opacity: 1, duration: 0.38, ease: 'power2.out' },
        at + 0.14,
      );
  }

  turns.fromTo(
    stage,
    { '--iris-turn': '-28deg', '--blade-spread': '18%' },
    { '--iris-turn': '108deg', '--blade-spread': '44%', ease: 'none', duration: 2.4 },
    0,
  );

  return () => {
    passage.classList.remove('is-directed');
    setStaticVisitState();
  };
}
