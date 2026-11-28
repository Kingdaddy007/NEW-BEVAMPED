const clamp = (value: number) => Math.max(0, Math.min(1, value));

export function paintChapterEdge(target: HTMLElement, progress: number, start: number, end: number, spread: number, depth: number) {
  const crest = start + (end - start) * progress;
  const opening = 1 - (1 - clamp(progress * 2.35)) ** 3;
  const points = Array.from({ length: 25 }, (_, index) => {
    const x = index / 24;
    const wave = Math.exp(-(((x - crest) / spread) ** 2));
    const edge = 1 - Math.min(.96, depth * opening * (wave * .83 + progress * .1));
    return (x * 100).toFixed(2) + '% calc(var(--edge-depth) * ' + edge.toFixed(4) + ')';
  });
  target.style.setProperty('--cut-outline', 'polygon(' + points.join(',') + ',100% 100%,0 100%)');
}

export function mountChapterEdges(targets: Iterable<HTMLElement>) {
  const visible = new Set<HTMLElement>();
  const previous = new WeakMap<HTMLElement, number>();
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const target = entry.target as HTMLElement;
      if (entry.isIntersecting) visible.add(target);
      else visible.delete(target);
    }
    schedule();
  }, { rootMargin: '0px 0px 12% 0px' });

  let frame = 0;
  function schedule() {
    if (!frame && visible.size && motion.matches) frame = requestAnimationFrame(render);
  }
  function render() {
    frame = 0;
    if (!motion.matches) return;
    for (const target of visible) {
      const progress = clamp((innerHeight - target.getBoundingClientRect().top) / (innerHeight * .78));
      if (progress === previous.get(target)) continue;
      previous.set(target, progress);
      const reverse = target.classList.contains('fold-reverse');
      paintChapterEdge(target, progress, reverse ? .18 : .85, reverse ? .79 : .24, .53, .95);
    }
  }
  for (const target of targets) observer.observe(target);
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule);
  motion.addEventListener('change', schedule);
}
