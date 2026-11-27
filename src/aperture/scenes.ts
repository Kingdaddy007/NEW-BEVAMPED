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

    mountHandoffs(wide);
    mountType(wide);
    mountCommissionProof();
    const cleanProcess = processStage ? mountProcessStage() : undefined;
    if (wide) mountExhibition();
    const cleanWheel = wide && wheel ? mountWheel() : undefined;

    function refresh() { ScrollTrigger.refresh(); }
    document.addEventListener('toggle', refresh, true);
    void document.fonts.ready.then(refresh);

    return () => {
      document.removeEventListener('toggle', refresh, true);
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

function mountHandoffs(wide: boolean) {
  const panels = [
    { selector: '.point', left: .91, right: .13 },
    { selector: '.method', left: .22, right: .83 },
    { selector: '.collection', left: .76, right: .23 },
    { selector: '.standard', left: .19, right: .86 },
    { selector: '.instrument', left: .7, right: .27 },
    { selector: '.questions', left: .65, right: .78 },
  ];

  for (const { selector, left, right } of panels) {
    const panel = document.querySelector<HTMLElement>(selector)!;
    const transition = gsap.timeline({
      defaults: { duration: 1, ease: 'power1.inOut' },
      scrollTrigger: {
        trigger: panel,
        start: 'top bottom',
        end: 'top 23%',
        scrub: wide ? .35 : true,
        invalidateOnRefresh: true,
      },
    });

    transition.to(panel, {
      '--cut-left': wide ? left : .65 + left * .35,
      '--cut-right': wide ? right : .65 + right * .35,
    }, 0);

    if (selector === '.point') {
      // The light stays in screen space while the text leaves on a closer plane.
      transition.to('.hero-content', { y: () => -Math.min(innerHeight * .12, wide ? 115 : 52) }, 0);
      transition.to('.hero-actions', { y: wide ? -38 : -14 }, 0);
      transition.to('.field', { '--poster-lift': '-6%' }, 0);
    }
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
    if (copy) reveal.from(copy, { y: 17, opacity: .28, duration: .91, ease: 'power2.out' }, .44);
    animatePeriod(heading, reveal, 1.06);
  }

  for (const description of document.querySelectorAll('.process-step > p:last-child')) {
    gsap.from(description, {
      y: 14,
      opacity: .38,
      duration: .9,
      ease: 'power2.out',
      scrollTrigger: { trigger: description, start: 'top 87%', toggleActions: 'play none none reverse' },
    });
  }

  const pointTitle = document.querySelector<HTMLElement>('#pov-title')!;
  const pointCopy = document.querySelector('.point-copy')!;
  const statement = gsap.timeline({
    scrollTrigger: {
      trigger: pointTitle,
      start: 'top 87%',
      end: 'top 43%',
      scrub: wide ? .36 : true,
    },
  });

  statement.from(pointTitle.querySelectorAll('.type-ink'), {
    yPercent: 111,
    skewY: wide ? 4.5 : 2.3,
    stagger: .18,
    duration: .66,
    ease: 'power2.out',
  });
  statement.from(pointCopy.children, {
    y: wide ? 24 : 14,
    opacity: 0,
    stagger: .2,
    duration: .57,
    ease: 'power1.out',
  }, .57);

  const period = gsap.timeline({
    scrollTrigger: { trigger: pointTitle, start: 'top 62%', toggleActions: 'play none none reverse' },
  });
  animatePeriod(pointTitle, period, .15);
}

function animatePeriod(heading: HTMLElement, reveal: ReturnType<typeof gsap.timeline>, start: number) {
  const stop = heading.querySelector('.type-stop');
  if (!stop) return;

  const echoes = stop.querySelectorAll('.type-stop__echo');
  reveal.fromTo(echoes, { x: 0, y: 0, opacity: 0, scale: .7 }, {
    x: (index: number) => index ? '.27em' : '-.18em',
    y: (index: number) => index ? '-.24em' : '-.39em',
    opacity: .63,
    scale: .87,
    duration: .34,
    stagger: .06,
    ease: 'power2.out',
  }, start);
  reveal.to(echoes, {
    x: 0, y: 0, scale: 1, opacity: 0, stagger: .055, duration: .44, ease: 'power2.inOut',
  }, start + .41);
  reveal.fromTo(stop.querySelector('.type-stop__dot'), { opacity: 0, y: '-.22em', scale: .66 }, {
    opacity: 1, y: 0, scale: 1, duration: .63, ease: 'back.out(1.85)',
  }, start + .36);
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
  gsap.fromTo(stage, { '--process-light': '5%' }, {
    '--process-light': '-7%',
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
    gsap.fromTo(mount, { y: 51, z: -68, rotateX: 11, rotateY: index % 2 ? -8 : 8, opacity: .64 }, {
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

function mountCommissionProof() {
  gsap.timeline({
    scrollTrigger: { trigger: '.commission-spread', start: 'top 95%', end: 'top 50%', scrub: .43 },
  })
    .from('.commission-proof', { y: 42, opacity: .62, duration: 1, ease: 'power2.out' })
    .from('.proof-layer--mid', { x: -11, rotation: -3, duration: .7, ease: 'power2.out' }, .15)
    .from('.proof-layer--back', { x: -16, rotation: -5, duration: .78, ease: 'power2.out' }, .23);
}
