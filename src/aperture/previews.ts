interface Preview {
  figure: HTMLElement;
  frame: HTMLElement;
  video: HTMLVideoElement;
  button: HTMLButtonElement;
  project: string;
  visible: number;
  seen: boolean;
}

export function mountPreviews(gallery: HTMLElement, reducedMotion: MediaQueryList) {
  const previews = Array.from(gallery.querySelectorAll<HTMLElement>('.print'), (figure): Preview => ({
    figure,
    frame: figure.querySelector('.print-frame')!,
    video: figure.querySelector('video')!,
    button: figure.querySelector('.motion-preview')!,
    project: figure.querySelector('.project-title a')!.textContent!.replace('↗', '').trim(),
    visible: 0,
    seen: false,
  }));
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  const byFrame = new Map(previews.map((preview) => [preview.frame, preview]));
  let active: { preview: Preview; manual: boolean } | undefined;
  let scheduled = 0;

  function updateButton(preview: Preview, label: string) {
    preview.button.textContent = label;
    preview.button.setAttribute('aria-label', label + ' for ' + preview.project);
  }

  function stop() {
    if (!active) return;
    const { preview } = active;
    active = undefined;
    preview.video.pause();
    preview.figure.classList.remove('playing');
    updateButton(preview, 'Preview motion');
  }

  async function play(preview: Preview, manual: boolean) {
    stop();
    const playback = { preview, manual };
    active = playback;
    preview.seen = true;

    const { video } = preview;
    if (!video.hasAttribute('src') || video.error) video.src = video.dataset.src!;
    video.currentTime = 0;
    updateButton(preview, 'Stop preview');

    try {
      await video.play();
      if (active === playback) preview.figure.classList.add('playing');
    } catch {
      if (active !== playback) return;
      stop();
      if (manual) updateButton(preview, 'Preview unavailable');
    }
  }

  function update() {
    scheduled = 0;

    if (document.hidden || (active && active.preview.visible < .12)) stop();
    if (active || document.hidden || reducedMotion.matches || saveData) return;

    const centre = innerHeight * .54;
    let nearest: Preview | undefined;
    let shortestDistance = Infinity;
    for (const preview of previews) {
      if (preview.seen || preview.visible < .54) continue;
      const rect = preview.frame.getBoundingClientRect();
      const distance = Math.abs(rect.top + rect.height / 2 - centre);
      if (distance < shortestDistance) {
        nearest = preview;
        shortestDistance = distance;
      }
    }

    if (nearest) void play(nearest, false);
  }

  function schedule() {
    if (!scheduled) scheduled = requestAnimationFrame(update);
  }

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const preview = byFrame.get(entry.target as HTMLElement)!;
      preview.visible = entry.intersectionRatio;
      if (!entry.isIntersecting) preview.seen = false;
    }
    schedule();
  }, { rootMargin: '-62px 0px -4% 0px', threshold: [0, .12, .54, .78, 1] });

  for (const preview of previews) {
    updateButton(preview, 'Preview motion');
    preview.button.hidden = false;
    preview.button.addEventListener('click', () => {
      if (active?.preview === preview) stop();
      else void play(preview, true);
    });
    preview.video.addEventListener('ended', () => {
      if (active?.preview !== preview) return;
      const autoplay = !active.manual;
      stop();
      if (autoplay) schedule();
    });
    preview.video.addEventListener('error', () => {
      if (active?.preview !== preview) return;
      const manual = active.manual;
      stop();
      if (manual) updateButton(preview, 'Preview unavailable');
    });
    observer.observe(preview.frame);
  }

  window.addEventListener('scroll', () => {
    if (previews.some((preview) => preview.visible > 0)) schedule();
  }, { passive: true });
  document.addEventListener('visibilitychange', schedule);
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) stop();
    schedule();
  });
}
