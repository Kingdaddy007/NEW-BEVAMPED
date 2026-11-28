const pages = new Set([
  '/', '/approach/', '/about/', '/commission/', '/contact/', '/work/',
  '/work/quantum-africa/', '/work/studio-bespoke/', '/work/laterite/', '/work/xbd-collective/',
]);

export function mountPageCurtain() {
  const curtain = document.querySelector<HTMLElement>('.studio-curtain');
  if (!curtain) return;
  const root = document.documentElement;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let navigating = false;
  let timeout = 0;

  window.addEventListener('pageswap', event => {
    const transition = (event as Event & { viewTransition?: ViewTransition }).viewTransition;
    if (!navigating || !transition) return;
    void transition.ready.catch(() => {});
    transition.skipTransition();
  });
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    clearTimeout(timeout);
    navigating = false;
    delete root.dataset.studioCurtain;
  });
  curtain.addEventListener('animationend', event => {
    if (event.animationName === 'curtain-arrive') delete root.dataset.studioCurtain;
  });

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || motion.matches) return;
    const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href]');
    if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;

    const url = new URL(link.href);
    const normalize = (path: string) => path.endsWith('/') ? path : path + '/';
    if (url.origin !== location.origin || !pages.has(normalize(url.pathname)) ||
        normalize(url.pathname) === normalize(location.pathname)) return;
    if (navigating) {
      event.preventDefault();
      return;
    }

    try {
      sessionStorage.setItem('bevamped-curtain', JSON.stringify({ url: url.href, time: Date.now() }));
    } catch {
      return;
    }
    event.preventDefault();
    navigating = true;
    root.dataset.studioCurtain = 'departure';
    function leave() {
      clearTimeout(timeout);
      curtain!.removeEventListener('animationend', onDeparture);
      location.assign(url.href);
      timeout = window.setTimeout(() => {
        // Release the page if the browser cancels the navigation.
        navigating = false;
        delete root.dataset.studioCurtain;
      }, 1800);
    }
    function onDeparture(event: AnimationEvent) {
      if (event.animationName === 'curtain-depart') leave();
    }
    curtain.addEventListener('animationend', onDeparture);
    timeout = window.setTimeout(leave, 470);
  });
}
