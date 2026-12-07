import './cases.css';

interface NavigatorWithConnection extends Navigator {
  connection?: { saveData?: boolean };
}

export function mountCasePreviews(previews: NodeListOf<HTMLVideoElement>) {
  if (!previews.length) return;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const mobileMedia = matchMedia('(max-width: 1024px), (pointer: coarse)');
  const connection = (navigator as NavigatorWithConnection).connection;

  const visible = new Map<HTMLVideoElement, number>();
  const blocked = new WeakSet<HTMLVideoElement>();
  const pendingPlay = new WeakSet<HTMLVideoElement>();
  const fallbacks = new Map<HTMLVideoElement, HTMLButtonElement>();
  let active: HTMLVideoElement | undefined;
  let explicitPlayback = false;

  function resolveSource(video: HTMLVideoElement): string | undefined {
    return mobileMedia.matches
      ? video.dataset.mobileSrc ?? video.dataset.src
      : video.dataset.src;
  }

  function emitAutoplayBlocked(isBlocked: boolean) {
    window.dispatchEvent(
      new CustomEvent('bevamped-autoplay-blocked', { detail: { blocked: isBlocked } }),
    );
  }

  function clearFallback(video: HTMLVideoElement) {
    const button = fallbacks.get(video);
    if (button) {
      button.remove();
      fallbacks.delete(video);
    }
    video.parentElement?.removeAttribute('data-autoplay-blocked');
    if (fallbacks.size === 0) emitAutoplayBlocked(false);
  }

  function clearAllFallbacks() {
    for (const [video] of [...fallbacks]) {
      clearFallback(video);
    }
  }

  function showFallback(video: HTMLVideoElement) {
    if (fallbacks.has(video)) return;
    // Never nest an interactive button inside an anchor (e.g. /work/ cards).
    if (video.closest('a')) {
      emitAutoplayBlocked(true);
      return;
    }
    const host = video.parentElement;
    if (!host) return;

    const title = video.dataset.mediaTitle?.trim();
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'case-media-fallback';
    button.textContent = 'Play film';
    button.setAttribute(
      'aria-label',
      title ? `Play ${title} website recording` : 'Play website recording',
    );
    button.addEventListener('click', () => {
      explicitPlayback = true;
      blocked.delete(video);
      clearAllFallbacks();
      if (document.documentElement.dataset.motion === 'paused') {
        document.documentElement.dataset.motion = 'auto';
        try { localStorage.setItem('bevamped-motion', 'auto'); } catch { /* Storage optional. */ }
        window.dispatchEvent(
          new CustomEvent('bevamped-motion-change', { detail: { motion: 'auto', paused: false } }),
        );
        // Restore explicitPlayback after our own motion-change event.
        explicitPlayback = true;
      }
      playVideo(video);
    });

    host.dataset.autoplayBlocked = 'true';
    host.append(button);
    fallbacks.set(video, button);
    emitAutoplayBlocked(true);
  }

  function hydrateSource(video: HTMLVideoElement, preserveTime = false) {
    const desired = resolveSource(video);
    if (!desired) return false;
    if (video.dataset.loadedSrc === desired && video.hasAttribute('src')) return true;

    const previousTime = preserveTime ? video.currentTime : 0;
    video.preload = 'metadata';
    video.dataset.loadedSrc = desired;
    video.src = desired;

    if (preserveTime && previousTime > 0) {
      video.addEventListener(
        'loadedmetadata',
        () => {
          if (video.duration && previousTime < video.duration) {
            video.currentTime = previousTime;
          }
        },
        { once: true },
      );
    }
    return true;
  }

  function pickMostVisible(): HTMLVideoElement | undefined {
    const fromObserver = [...visible].sort((a, b) => b[1] - a[1])[0]?.[0];
    if (fromObserver) return fromObserver;

    // Fallback geometric scan for explicit playback (e.g. menu play right after load).
    let best: HTMLVideoElement | undefined;
    let bestCoverage = 0;
    for (const video of previews) {
      const rect = video.getBoundingClientRect();
      const visibleHeight = Math.min(rect.height, innerHeight);
      if (visibleHeight <= 0) continue;
      const overlap = Math.max(0, Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0));
      const coverage = overlap / visibleHeight;
      if (coverage > bestCoverage) {
        bestCoverage = coverage;
        best = video;
      }
    }
    return bestCoverage > 0.15 ? best : undefined;
  }

  function pauseActive() {
    if (!active) return;
    pendingPlay.delete(active);
    active.pause();
    active = undefined;
  }

  function playVideo(video: HTMLVideoElement) {
    if (active && active !== video) {
      pauseActive();
    }
    active = video;

    if (!hydrateSource(video)) {
      if (active === video) active = undefined;
      return;
    }

    if (pendingPlay.has(video)) return;

    const playPromise = video.play();
    if (!playPromise) return;

    pendingPlay.add(video);
    void playPromise.then(
      () => {
        pendingPlay.delete(video);
        blocked.delete(video);
        clearFallback(video);
      },
      (err: DOMException | Error | undefined) => {
        pendingPlay.delete(video);
        if (err?.name === 'AbortError') return;
        video.classList.remove('has-played');
        if (active === video) active = undefined;

        // Media load/decode error: keep clean poster visible without a dead button.
        if (video.error || err?.name === 'NotSupportedError') return;

        // Browser rejected autoplay (e.g. NotAllowedError): keep poster + explicit fallback.
        blocked.add(video);
        showFallback(video);
      },
    );
  }

  function synchronize(allowGeometricFallback = false) {
    const paused = document.documentElement.dataset.motion === 'paused';
    const automaticPlayback = !motion.matches && !connection?.saveData;
    const candidate =
      document.hidden || paused || (!automaticPlayback && !explicitPlayback)
        ? undefined
        : allowGeometricFallback
          ? pickMostVisible()
          : [...visible].sort((a, b) => b[1] - a[1])[0]?.[0];

    const next = candidate && blocked.has(candidate) && !explicitPlayback ? undefined : candidate;

    if (next === active) {
      // Resume if active was paused externally while still supposed to play.
      if (next && next.paused && !blocked.has(next) && !pendingPlay.has(next)) {
        playVideo(next);
      }
      return;
    }

    pauseActive();
    if (!next) return;

    playVideo(next);
  }

  const observer = new IntersectionObserver(
    entries => {
      for (const entry of entries) {
        const video = entry.target as HTMLVideoElement;
        const visibleHeight = Math.min(entry.boundingClientRect.height, innerHeight);
        const coverage = visibleHeight > 0 ? entry.intersectionRect.height / visibleHeight : 0;
        const minCoverage = video.closest('.case-header') ? 0.16 : 0.3;
        if (entry.isIntersecting && coverage > minCoverage) visible.set(video, coverage);
        else visible.delete(video);
      }
      synchronize();
    },
    { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] },
  );

  for (const video of previews) {
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.loop = true;

    video.addEventListener('playing', () => {
      video.classList.add('has-played');
      blocked.delete(video);
      clearFallback(video);
    });

    video.addEventListener('error', () => {
      video.classList.remove('has-played');
      clearFallback(video);
      if (active === video) active = undefined;
    });

    video.addEventListener('ended', () => {
      if (video === active && video.loop && !document.hidden) {
        video.currentTime = 0;
        playVideo(video);
      }
    });

    observer.observe(video);
  }

  document.addEventListener('visibilitychange', () => synchronize());

  window.addEventListener('pagehide', () => {
    pauseActive();
  });

  window.addEventListener('pageshow', () => synchronize());

  motion.addEventListener('change', () => {
    explicitPlayback = false;
    clearAllFallbacks();
    synchronize();
  });

  mobileMedia.addEventListener('change', () => {
    for (const video of previews) {
      const desired = resolveSource(video);
      if (!desired || !video.dataset.loadedSrc || video.dataset.loadedSrc === desired) continue;
      if (video === active) {
        const wasPlaying = !video.paused;
        hydrateSource(video, true);
        if (wasPlaying) playVideo(video);
      } else {
        video.removeAttribute('src');
        delete video.dataset.loadedSrc;
        video.load();
      }
    }
  });

  window.addEventListener('bevamped-motion-change', () => {
    explicitPlayback = false;
    if (document.documentElement.dataset.motion === 'paused') {
      clearAllFallbacks();
    }
    synchronize();
  });

  window.addEventListener('bevamped-play-media', () => {
    explicitPlayback = true;
    for (const video of previews) blocked.delete(video);
    clearAllFallbacks();
    pauseActive();
    synchronize(true);
  });
}
