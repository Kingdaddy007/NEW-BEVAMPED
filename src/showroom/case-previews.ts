export function mountCasePreviews(previews: NodeListOf<HTMLVideoElement>) {
  if (!previews.length) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (connection?.saveData) return;

  const inView = new Set<HTMLVideoElement>();
  let active: HTMLVideoElement | undefined;

  function syncPreview() {
    const next = motion.matches || document.hidden
      ? undefined
      : [...inView].find(video => !video.ended);
    if (next !== active) active?.pause();
    if (next === active) return;
    active = next;
    if (!next) return;
    if (!next.getAttribute('src')) next.src = next.dataset.src!;
    void next.play().catch(() => {
      // The poster is also the no-autoplay and unavailable-media state.
      if (active === next) active = undefined;
    });
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const video = entry.target as HTMLVideoElement;
      const threshold = video.closest('.case-header') ? .43 : .57;
      if (entry.intersectionRatio >= threshold) inView.add(video);
      else inView.delete(video);
    }
    syncPreview();
  }, { threshold: [.43, .57] });

  for (const video of previews) {
    video.addEventListener('playing', () => video.classList.add('has-played'), { once: true });
    video.addEventListener('ended', syncPreview);
    observer.observe(video);
  }
  document.addEventListener('visibilitychange', syncPreview);
  motion.addEventListener('change', syncPreview);
}
