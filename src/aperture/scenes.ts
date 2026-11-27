import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

export function mountScenes() {
  const media = gsap.matchMedia();
  media.add({
    motion: '(prefers-reduced-motion: no-preference)',
    wide: '(min-width: 801px) and (min-height: 580px)',
    wheel: '(hover: hover) and (pointer: fine)',
    processStage: '(min-width: 861px) and (min-height: 680px)',
  }, (context) => {
    const { motion, wide, wheel, processStage } = context.conditions!;
    if (!motion) return;

    const cleanCuts = mountHandoffs(wide);
    mountSurfaces(wide);
    mountType(wide);
    mountVisit(wide);
    const cleanProcess = processStage ? mountProcessStage() : undefined;
    if (wide) mountExhibition();
    const cleanWheel = wide && wheel ? mountWheel() : undefined;

    function refresh() { ScrollTrigger.refresh(); }
    document.addEventListener('toggle', refresh, true);
    void document.fonts.ready.then(refresh);

    return () => {
      document.removeEventListener('toggle', refresh, true);
      cleanCuts();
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
  const straightCuts = [
    { selector: '.method', left: .29, right: .79 },
    { selector: '.collection', left: .78, right: .24 },
    { selector: '.standard', left: .23, right: .78 },
    { selector: '.instrument', left: .68, right: .22 },
  ];

  for (const { selector, left, right } of straightCuts) {
    const panel = document.querySelector<HTMLElement>(selector)!;
    handoff(panel, wide).to(panel, {
      '--cut-left': wide ? left : .65 + left * .35,
      '--cut-right': wide ? right : .65 + right * .35,
      ease: 'power1.inOut',
    });
  }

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

  return () => [about, questions].forEach((panel) => panel.style.removeProperty('--cut-outline'));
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

  for (const description of document.querySelectorAll('.process-step > p:last-child')) {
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

function mountExhibition() {
  const prints = Array.from(document.querySelectorAll<HTMLElement>('.print'));
  prints.forEach((print, index) => {
    const mount = print.querySelector('.print-mount');
    // The still and film share the same plane while the mounted print moves.
    gsap.fromTo(mount, { y: 54, z: -74, rotateX: 12, rotateY: index % 2 ? -9 : 9, opacity: .68 }, {
      y: 0,
      z: 0,
      rotateX: 0,
      rotateY: 0,
      opacity: 1,
      ease: 'power2.out',
      scrollTrigger: { trigger: print, start: 'top 96%', end: 'top 51%', scrub: .42 },
    });
  });
}

function mountVisit(wide: boolean) {
  const sequence = document.querySelector<HTMLOListElement>('.visit-sequence')!;
  if (wide) {
    gsap.fromTo('.standard-header', { clipPath: 'inset(-4% -5% -12% -5%)' }, {
      clipPath: 'inset(0% -5% 97% -5%)',
      y: -65,
      opacity: .32,
      ease: 'power1.inOut',
      scrollTrigger: { trigger: sequence, start: 'top 51%', end: 'top 22%', scrub: .36 },
    });
  }
  gsap.fromTo(sequence, { '--visit-progress': 0 }, {
    '--visit-progress': 1,
    ease: 'none',
    scrollTrigger: { trigger: sequence, start: 'top 75%', end: 'bottom 55%', scrub: .37 },
  });

  for (const row of sequence.children) {
    ScrollTrigger.create({ trigger: row, start: 'top 72%', end: 'bottom 34%', toggleClass: 'in-view' });
    gsap.from(row.children, {
      y: wide ? 27 : 13,
      opacity: .54,
      stagger: .11,
      duration: .98,
      ease: 'power2.out',
      scrollTrigger: { trigger: row, start: 'top 82%', toggleActions: 'play none none reverse' },
    });
  }
}
