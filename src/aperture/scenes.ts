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
    const cleanProcess = processStage ? mountProcessStage() : undefined;
    if (wide) mountExhibition();
    const cleanFooter = mountClosing();
    const cleanWheel = wide && wheel ? mountWheel() : undefined;

    function refresh() { ScrollTrigger.refresh(); }
    document.addEventListener('toggle', refresh, true);
    void document.fonts.ready.then(refresh);

    return () => {
      document.removeEventListener('toggle', refresh, true);
      cleanProcess?.();
      cleanFooter();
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
    { selector: '.questions', left: .65, right: .78 },
    { selector: '.closing', left: .83, right: .17 },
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

    gsap.from(heading.querySelectorAll('.type-ink'), {
      yPercent: 109,
      skewY: wide ? 3.5 : 1.8,
      duration: .96,
      stagger: .14,
      ease: 'power3.out',
      scrollTrigger: { trigger: heading, start: 'top 85%', toggleActions: 'play none none reverse' },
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
    stagger: .16,
    duration: .42,
    ease: 'power1.out',
  }, .57);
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
  for (const print of document.querySelectorAll<HTMLElement>('.print')) {
    const mount = print.querySelector('.print-mount');
    gsap.fromTo(mount, { y: 38, clipPath: 'inset(5% 4% 5% 4%)' }, {
      y: 0,
      clipPath: 'inset(0% 0% 0% 0%)',
      ease: 'power1.out',
      scrollTrigger: { trigger: print, start: 'top 97%', end: 'top 59%', scrub: .3 },
    });
  }
}

function mountClosing() {
  const closing = document.querySelector<HTMLElement>('.closing')!;
  gsap.fromTo(closing, { '--beam': '16%', '--foot-rise': '13%' }, {
    '--beam': '83%',
    '--foot-rise': '0%',
    ease: 'none',
    scrollTrigger: { trigger: closing, start: 'top bottom', end: 'bottom bottom', scrub: .26 },
  });

  function catchLight(event: PointerEvent) {
    if (event.pointerType !== 'mouse') return;
    closing.style.setProperty('--beam-pointer', (event.clientX / innerWidth * 100) + '%');
  }
  function releaseLight() { closing.style.removeProperty('--beam-pointer'); }

  closing.addEventListener('pointermove', catchLight);
  closing.addEventListener('pointerleave', releaseLight);
  return () => {
    closing.removeEventListener('pointermove', catchLight);
    closing.removeEventListener('pointerleave', releaseLight);
    releaseLight();
  };
}
