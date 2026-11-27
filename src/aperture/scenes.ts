import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

export function mountScenes() {
  const media = gsap.matchMedia();
  media.add({
    always: "all",
    motion: '(prefers-reduced-motion: no-preference)',
    wide: '(min-width: 801px) and (min-height: 580px)',
    tall: '(min-height: 510px)',
    wheel: '(hover: hover) and (pointer: fine)',
    processStage: '(min-width: 861px) and (min-height: 680px)',
  }, (context) => {
    const { motion, wide, wheel, processStage } = context.conditions!;
    const restoreArt = processStage && motion ? undefined : placeProcessArt();
    if (!motion) return restoreArt;

    const cleanCuts = mountHandoffs(wide);
    mountSurfaces(wide);
    mountType(wide);
    const restoreVisit = mountVisit(wide);
    const cleanProcess = processStage ? mountProcessStage() : undefined;
    mountExhibition(wide);
    const cleanWheel = wide && wheel ? mountWheel() : undefined;

    function refresh() { ScrollTrigger.refresh(); }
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
  });
}

function mountWheel() {
  const lenis = new Lenis({ lerp: .17, autoRaf: false, smoothWheel: true, syncTouch: false });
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
      scrub: wide ? .27 : true,
      invalidateOnRefresh: true,
    },
  });
}

function mountHandoffs(wide: boolean) {
  const chapters = Array.from(document.querySelectorAll<HTMLElement>('.method, .collection, .standard, .instrument'));
  chapters.forEach((panel, index) => {
    const reverse = index % 2 === 1;
    bendEdge(panel, handoff(panel, wide), reverse ? .18 : .85, reverse ? .79 : .24, .55, .95);
  });

  const about = document.querySelector<HTMLElement>('.point')!;
  const questions = document.querySelector<HTMLElement>('.questions')!;
  const fromHero = handoff(about, wide);
  bendEdge(about, fromHero, .88, .19, .49, 1);
  // The light stays in screen space while the copy leaves on a nearer plane.
  fromHero.to('.hero-content', { y: () => -Math.min(innerHeight * .14, wide ? 130 : 55) }, 0);
  fromHero.to('.hero-actions', { y: wide ? -42 : -14 }, 0);
  fromHero.to('.field', { '--poster-lift': '-7%' }, 0);

  const fromStudy = handoff(questions, wide);
  bendEdge(questions, fromStudy, .68, .34, .69, .88);
  fromStudy.fromTo('.question-grid', { y: wide ? 65 : 24 }, { y: 0 }, 0);

  return () => [...chapters, about, questions].forEach((panel) => panel.style.removeProperty('--cut-outline'));
}

function bendEdge(panel: HTMLElement, timeline: ReturnType<typeof gsap.timeline>, start: number, end: number, breadth: number, depth: number) {
  const cut = { progress: 0 };
  timeline.to(cut, {
    progress: 1,
    onUpdate() {
      const { progress } = cut;
      const crest = start + (end - start) * progress;
      const opening = 1 - Math.pow(1 - Math.min(1, progress * 2.35), 3);
      const points: string[] = [];
      for (let index = 0; index <= 24; index++) {
        const x = index / 24;
        const distance = (x - crest) / breadth;
        const wave = Math.exp(-distance * distance);
        const edge = 1 - Math.min(.96, depth * opening * (wave * .83 + progress * .1));
        points.push((x * 100).toFixed(2) + '% calc(var(--edge-depth) * ' + edge.toFixed(4) + ')');
      }
      panel.style.setProperty('--cut-outline', 'polygon(' + points.join(',') + ',100% 100%,0 100%)');
    },
  }, 0);
}

function mountSurfaces(wide: boolean) {
  const grounds = [
    { selector: '.method-light', distance: 9 },
    { selector: '.exhibition-light', distance: 12 },
    { selector: '.commission-light', distance: 11 },
    { selector: '.studio-light', distance: 14 },
    { selector: '.question-light', distance: 10 },
  ];

  for (const { selector, distance } of grounds) {
    const surface = document.querySelector<HTMLElement>(selector)!;
    const amplitude = wide ? distance : distance * .55;
    gsap.fromTo(surface, { '--light-drift': amplitude + '%' }, {
      '--light-drift': -amplitude + '%',
      ease: 'none',
      scrollTrigger: { trigger: surface.parentElement, start: 'top bottom', end: 'bottom top', scrub: .34 },
    });
  }
}

function mountType(wide: boolean) {
  for (const heading of document.querySelectorAll<HTMLElement>('[data-chapter-title]')) {
    if (heading.id === 'pov-title') continue;

    const reveal = gsap.timeline({
      scrollTrigger: { trigger: heading, start: 'top 86%', toggleActions: 'play none none reverse' },
    });
    reveal.from(heading.querySelectorAll('.type-ink'), {
      yPercent: 109,
      skewY: wide ? 3.5 : 1.8,
      duration: 1.26,
      stagger: .23,
      ease: 'power3.out',
    });
    const copy = heading.parentElement?.querySelector(':scope > [data-chapter-copy]');
    if (copy) reveal.from(copy, { y: 17, opacity: .45, duration: .91, ease: 'power2.out' }, .54);
  }

  for (const description of document.querySelectorAll('.process-step > p:not(.label)')) {
    gsap.from(description, {
      y: 14,
      opacity: .46,
      duration: .92,
      ease: 'power2.out',
      scrollTrigger: { trigger: description, start: 'top 87%', toggleActions: 'play none none reverse' },
    });
  }

  mountAboutType(wide);
}

function mountAboutType(wide: boolean) {
  const title = document.querySelector<HTMLElement>('#pov-title')!;
  const [firstLine, secondLine] = Array.from(title.querySelectorAll('.type-ink'));
  const words = title.querySelectorAll('.arrival-word');
  const copy = document.querySelector('.point-copy')!;
  const punctuation = title.querySelector('.type-stop')!;
  const dot = punctuation.querySelector('.type-stop__dot');
  const echoes = punctuation.querySelectorAll('.type-stop__echo');

  const reveal = gsap.timeline({
    scrollTrigger: { trigger: title, start: 'top 79%', toggleActions: 'play none none reverse' },
  });

  reveal.from(firstLine, { yPercent: 109, skewY: wide ? 4 : 2, duration: 1.1, ease: 'power3.out' }, 0)
    .from(secondLine, { yPercent: 111, duration: 1.21, ease: 'power3.out' }, .27)
    .from(words, { x: wide ? -24 : -10, y: 11, opacity: .46, stagger: .18, duration: .86, ease: 'power3.out' }, .48)
    .from(copy.children, { y: 20, opacity: .24, stagger: .18, duration: .9, ease: 'power2.out' }, .81);

  const punctuationReveal = gsap.timeline({
    scrollTrigger: { trigger: secondLine.parentElement, start: 'bottom 94%', toggleActions: 'play none none reverse' },
  });
  punctuationReveal.from(dot, { y: '.22em', scale: .7, opacity: 0, duration: .55, ease: 'back.out(1.6)' }, .81)
    .fromTo(echoes, { x: 0, y: 0, opacity: 0, scale: .72 }, {
      x: (index: number) => index ? '.47em' : '.24em',
      y: (index: number) => index ? '-.16em' : '-.075em',
      opacity: .81,
      scale: .84,
      duration: .43,
      stagger: .13,
      ease: 'power2.out',
    }, 1.04)
    .to(echoes, { x: 0, y: 0, opacity: 0, scale: .54, duration: .52, stagger: .06, ease: 'power2.inOut' }, 1.77);
}

// Compact layouts put each original demonstration beside its own explanation.
function placeProcessArt() {
  const source = document.querySelector<HTMLElement>('.process-stage .stage-glass')!;
  const plates = Array.from(source.querySelectorAll<HTMLElement>('[data-process-art]'));
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      entry.target.toggleAttribute('data-visible', entry.isIntersecting);
    }
  }, { threshold: .28 });
  const frames = plates.map(plate => {
    const frame = document.createElement('div');
    frame.className = 'process-illustration stage-glass';
    frame.setAttribute('aria-hidden', 'true');
    document.getElementById(plate.dataset.processArt!)!.append(frame);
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
  const process = document.querySelector<HTMLElement>('.process')!;
  const stage = process.querySelector<HTMLElement>('.process-stage')!;
  const steps = Array.from(process.querySelectorAll<HTMLElement>('.process-step'));

  function update() {
    const readLine = innerHeight * .54;
    let current = steps[0];
    for (const step of steps) {
      if (step.getBoundingClientRect().top > readLine) break;
      current = step;
    }
    if (stage.dataset.stage === current.id) return;

    stage.dataset.stage = current.id;
    steps.forEach((step) => step.classList.toggle('is-current', step === current));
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
  gsap.fromTo(stage, { '--process-light': '9%' }, {
    '--process-light': '-10%',
    ease: 'none',
    scrollTrigger: { trigger: process, start: 'top bottom', end: 'bottom top', scrub: true },
  });

  return () => steps.forEach((step) => step.classList.remove('is-current'));
}

function mountExhibition(wide: boolean) {
  const prints = document.querySelectorAll<HTMLElement>('.print');
  prints.forEach((print, index) => {
    const mount = print.querySelector('.print-mount');
    const side = index % 2 ? 1 : -1;
    const turn = gsap.timeline({
      scrollTrigger: { trigger: print, start: 'top bottom', end: 'bottom top', scrub: wide ? .34 : .17 },
      defaults: { ease: 'sine.inOut' },
    });
    turn.fromTo(mount, {
      rotationY: side * (wide ? 31 : 19), rotationX: 10, rotationZ: side * 3,
      xPercent: side * (wide ? 12 : 4), z: wide ? -105 : -48,
    }, { rotationY: 0, rotationX: 0, rotationZ: 0, xPercent: 0, z: 0, duration: .34 })
      .to(mount, { rotationY: -side * (wide ? 18 : 11), rotationX: -5, xPercent: -side * 3, z: -35, duration: .30 }, .70);
  });
}

function mountVisit(wide: boolean) {
  const passage = document.querySelector<HTMLElement>('.visit-passage')!;
  const spreads = Array.from(passage.querySelectorAll<HTMLElement>('li'));
  const stage = passage.querySelector<HTMLElement>('.visit-stage')!;
  if (innerHeight < 510) return;

  passage.classList.add('is-directed');
  const turns = gsap.timeline({
    scrollTrigger: { trigger: passage, start: 'top top', end: 'bottom bottom', scrub: .24, invalidateOnRefresh: true },
  });
  for (let index = 1; index < spreads.length; index++) {
    const at = index - .58;
    turns.to(spreads[index - 1], { yPercent: -22, opacity: 0, duration: .40 }, at)
      .fromTo(spreads[index], { clipPath: 'inset(100% 0 0 0)', yPercent: 16 }, {
        clipPath: 'inset(0% 0 0 0)', yPercent: 0, duration: .46, ease: 'power2.out',
      }, at + .15);
  }
  turns.fromTo(stage, { '--iris-turn': '-34deg', '--blade-spread': wide ? '12%' : '8%' },
    { '--iris-turn': '115deg', '--blade-spread': '38%', ease: 'none', duration: 2.4 }, 0);
  return () => passage.classList.remove('is-directed');
}
