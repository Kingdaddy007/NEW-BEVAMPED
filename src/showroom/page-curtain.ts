/**
 * BEVAMPED Wordless Diagonal Aperture Shutter — Route Transition.
 * Echoes the exact 0% 62% -> 100% 36% diagonal angle of the Home opening sequence:
 * - On click: two deep obsidian-plum diagonal blades glide cleanly shut onto the
 *   diagonal seam with a whisper of brushed brass (~360ms, zero repeated logo/text).
 * - Across navigation: curtain-boot.html holds both blades shut before first paint
 *   (zero flash), then parts them smoothly apart from the exact diagonal seam (~480ms).
 */
export interface CaseHandoffOptions {
  url: string;
  coverRect?: DOMRect | null;
  imageSrc?: string;
  title?: string;
  tone?: string;
}

const VEIL_KEY = 'bevamped-route-veil';
const HANDOFF_KEY = 'bevamped-case-handoff';
const DEPART_MS = 145;
const FAILSAFE_MS = 1350;

let navigating = false;

function isReducedMotion(): boolean {
  return (
    document.documentElement.dataset.motion === 'paused' ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function normalizePath(raw: string): string {
  const withoutIndex = raw.replace(/\/index\.html$/i, '/');
  return withoutIndex.replace(/\/?$/, '/') || '/';
}

function ensureVeil(): HTMLElement {
  let veil = document.querySelector<HTMLElement>('.studio-veil');
  if (!veil) {
    veil = document.createElement('div');
    veil.className = 'studio-veil';
    veil.setAttribute('aria-hidden', 'true');
    veil.innerHTML =
      '<span class="studio-veil__blade studio-veil__blade--top"></span>' +
      '<span class="studio-veil__blade studio-veil__blade--bottom"></span>' +
      '<span class="studio-veil__seam"></span>';
    document.body.append(veil);
  }
  return veil;
}

function clearVeilImmediate() {
  navigating = false;
  delete document.documentElement.dataset.veil;
  document.querySelectorAll('.studio-veil').forEach((el) => el.remove());
}

function navigateWithVeil(url: URL, kind: 'route' | 'case') {
  if (navigating) return false;
  navigating = true;

  if (isReducedMotion()) {
    location.assign(url.href);
    return true;
  }

  try {
    sessionStorage.setItem(
      VEIL_KEY,
      JSON.stringify({ url: url.href, kind, time: Date.now() }),
    );
  } catch {
    // Continue gracefully without persistence if storage is blocked.
  }

  const veil = ensureVeil();
  veil.dataset.kind = kind;
  document.documentElement.dataset.veil = 'depart-init';
  void veil.offsetHeight;
  document.documentElement.dataset.veil = 'depart';

  window.setTimeout(() => {
    location.assign(url.href);
  }, DEPART_MS);

  window.setTimeout(() => {
    if (navigating) clearVeilImmediate();
  }, FAILSAFE_MS);

  return true;
}

export function commitCaseHandoff(options: CaseHandoffOptions): boolean {
  let url: URL;
  try {
    url = new URL(options.url, location.href);
  } catch {
    return false;
  }
  if (navigating || url.origin !== location.origin || normalizePath(url.pathname) === normalizePath(location.pathname)) {
    return false;
  }
  try {
    sessionStorage.setItem(
      HANDOFF_KEY,
      JSON.stringify({ url: url.href, time: Date.now(), top: options.coverRect?.top }),
    );
  } catch {
    // Native navigation remains available.
  }
  return navigateWithVeil(url, 'case');
}

export function mountPageCurtain() {
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      clearVeilImmediate();
    } else {
      navigating = false;
    }
  });

  document.addEventListener('click', (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href]');
    if (!link) return;
    if (link.download || (link.target && link.target !== '_self')) return;

    const rawHref = link.getAttribute('href') || '';
    if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) {
      return;
    }

    let url: URL;
    try {
      url = new URL(link.href, location.href);
    } catch {
      return;
    }

    if (url.origin !== location.origin) return;

    const samePath = normalizePath(url.pathname) === normalizePath(location.pathname);
    if (samePath && url.search === location.search) return;

    if (link.dataset.transition === 'case-handoff') {
      const nextEl = link.closest<HTMLElement>('.next-study');
      const cover = nextEl?.querySelector('.case-cover');
      if (commitCaseHandoff({ url: url.href, coverRect: cover?.getBoundingClientRect() })) {
        event.preventDefault();
      }
      return;
    }

    const isProjectCard = Boolean(link.closest('.print, .index-project, .next-study'));
    if (navigateWithVeil(url, isProjectCard ? 'case' : 'route')) {
      event.preventDefault();
    }
  });
}
