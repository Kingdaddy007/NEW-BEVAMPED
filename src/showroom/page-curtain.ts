/**
 * BEVAMPED T03 — Study A Optical Opening Route Transitions
 *
 * Replaces the rejected plum-and-bronze curtain with three brand-aligned transitions:
 *   1. `aperture` (text / menu / CTA links): curved warm light opens from the clicked
 *      item into the destination route's exact surface tone (~780 ms combined).
 *   2. `project` (project card / preview clicks): the selected project image frame
 *      expands cleanly into the destination case opening tone (~800 ms combined).
 *   3. `handoff` (exported `commitCaseHandoff` for T10): continuous scroll progression
 *      from a case's `.next-study` section into the next case opening with aligned image/title.
 */

export type RouteTransitionKind = 'aperture' | 'project' | 'handoff';

export interface CaseHandoffOptions {
  /** Destination route URL (same-origin case path such as '/work/xbd-collective/'). */
  url: string;
  /** Optional bounding rect of the outgoing aligned cover image for zero-jump framing. */
  coverRect?: DOMRect | null;
  /** Optional poster/image URL matching the outgoing cover frame. */
  imageSrc?: string;
  /** Optional destination title for visual continuity metadata. */
  title?: string;
  /** Optional hex ground tone override; defaults to the verified route tone map. */
  tone?: string;
}

interface RouteSurface {
  tone: string;
  veil: string;
  isCase?: boolean;
}

interface TransitionTicket {
  url: string;
  time: number;
  kind: RouteTransitionKind;
  tone: string;
  veil: string;
  ox: string;
  oy: string;
  imageSrc?: string;
  title?: string;
}

const STORAGE_KEY = 'bevamped-transition';
const DEPARTURE_MS: Record<RouteTransitionKind, number> = {
  aperture: 380,
  project: 410,
  handoff: 260,
};
const ARRIVAL_FALLBACK_MS = 620;
const CANCEL_FAILSAFE_MS = 1650;

const ROUTE_SURFACES: Record<string, RouteSurface> = {
  '/': { tone: '#ede8de', veil: 'rgba(194, 154, 98, 0.38)' },
  '/work/': { tone: '#efe8dd', veil: 'rgba(194, 154, 98, 0.36)' },
  '/approach/': { tone: '#e9e3d8', veil: 'rgba(194, 154, 98, 0.38)' },
  '/about/': { tone: '#ebe5d9', veil: 'rgba(194, 154, 98, 0.38)' },
  '/contact/': { tone: '#e5dfd3', veil: 'rgba(194, 154, 98, 0.38)' },
  '/commission/': { tone: '#251e24', veil: 'rgba(226, 181, 148, 0.32)' },
  '/work/quantum-africa/': { tone: '#0f1a22', veil: 'rgba(226, 181, 148, 0.28)', isCase: true },
  '/work/studio-bespoke/': { tone: '#392e2d', veil: 'rgba(226, 181, 148, 0.30)', isCase: true },
  '/work/laterite/': { tone: '#39271e', veil: 'rgba(226, 181, 148, 0.32)', isCase: true },
  '/work/xbd-collective/': { tone: '#251f28', veil: 'rgba(226, 181, 148, 0.30)', isCase: true },
};

let navigating = false;
let departureTimer = 0;
let arrivalTimer = 0;
let mounted = false;

function normalizePath(pathname: string): string {
  const clean = pathname.replace(/\/index\.html$/i, '/').replace(/\/?$/, '/');
  return clean || '/';
}

function isMotionSuppressed(): boolean {
  if (document.documentElement.dataset.motion === 'paused') return true;
  try {
    if (localStorage.getItem('bevamped-motion') === 'paused') return true;
  } catch {
    // Storage may be unavailable.
  }
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getCurtain(): HTMLElement | null {
  return document.querySelector<HTMLElement>('.studio-curtain');
}

function clearTransitionState() {
  window.clearTimeout(departureTimer);
  window.clearTimeout(arrivalTimer);
  departureTimer = 0;
  arrivalTimer = 0;
  navigating = false;
  const root = document.documentElement;
  delete root.dataset.studioCurtain;
  delete root.dataset.transitionKind;
  const curtain = getCurtain();
  curtain?.querySelector('.studio-curtain__frame')?.remove();
}

function resolveProjectSource(link: HTMLAnchorElement): { rect: DOMRect; imageSrc: string } | null {
  const container =
    link.closest<HTMLElement>('.index-project, .print, .next-study, .sheet') ?? link;
  const img = container.querySelector<HTMLImageElement>('img');
  const video = container.querySelector<HTMLVideoElement>('video');
  const mediaEl = (img && img.getBoundingClientRect().width > 40 ? img : null) ??
    (video && video.getBoundingClientRect().width > 40 ? video : null);
  if (!mediaEl) return null;

  const rect = mediaEl.getBoundingClientRect();
  if (rect.width < 60 || rect.height < 40) return null;

  const rawSrc =
    (img?.currentSrc || img?.getAttribute('src') || video?.getAttribute('poster') || '').trim();
  if (!rawSrc) return null;

  try {
    const resolved = new URL(rawSrc, location.href);
    if (resolved.origin !== location.origin) return null;
    return { rect, imageSrc: resolved.pathname + resolved.search };
  } catch {
    return null;
  }
}

function mountExpandingFrame(
  curtain: HTMLElement,
  rect: DOMRect,
  imageSrc: string,
  kind: 'project' | 'handoff',
) {
  curtain.querySelector('.studio-curtain__frame')?.remove();
  const frame = document.createElement('div');
  frame.className = 'studio-curtain__frame';
  frame.setAttribute('aria-hidden', 'true');

  const img = document.createElement('img');
  img.src = imageSrc;
  img.alt = '';
  img.decoding = 'sync';
  frame.append(img);

  // Target cover geometry matches `.case-opening .case-cover` cleanly across desktop & mobile.
  const vw = Math.max(320, window.innerWidth);
  const vh = Math.max(480, window.innerHeight);
  const gutter = Math.min(110, Math.max(22, vw * 0.052));
  const targetWidth = Math.max(240, vw - gutter * 2);
  const targetHeight = Math.min(vh * 0.62, targetWidth / 2.02);
  const targetLeft = gutter;
  const targetTop = kind === 'handoff'
    ? Math.max(88, Math.min(rect.top, vh * 0.34))
    : Math.max(104, Math.min(vh * 0.32, 275));

  const dx = targetLeft + targetWidth / 2 - (rect.left + rect.width / 2);
  const dy = targetTop + targetHeight / 2 - (rect.top + rect.height / 2);
  const sx = Math.max(0.4, Math.min(2.8, targetWidth / Math.max(1, rect.width)));
  const sy = Math.max(0.4, Math.min(2.8, targetHeight / Math.max(1, rect.height)));
  const scale = kind === 'handoff' ? (sx + sy) / 2 : Math.max(sx, sy);

  frame.style.left = `${rect.left.toFixed(1)}px`;
  frame.style.top = `${rect.top.toFixed(1)}px`;
  frame.style.width = `${rect.width.toFixed(1)}px`;
  frame.style.height = `${rect.height.toFixed(1)}px`;
  frame.style.setProperty('--frame-dx', `${dx.toFixed(1)}px`);
  frame.style.setProperty('--frame-dy', `${dy.toFixed(1)}px`);
  frame.style.setProperty('--frame-scale', scale.toFixed(4));

  curtain.append(frame);
}

function beginNavigation(params: {
  url: URL;
  kind: RouteTransitionKind;
  surface: RouteSurface;
  ox: string;
  oy: string;
  coverRect?: DOMRect | null;
  imageSrc?: string;
  title?: string;
}): boolean {
  if (navigating) return false;
  const curtain = getCurtain();
  const root = document.documentElement;

  // Honor reduced motion & site-wide paused motion immediately with zero overlay.
  if (!curtain || isMotionSuppressed()) {
    location.assign(params.url.href);
    return true;
  }

  const ticket: TransitionTicket = {
    url: params.url.href,
    time: Date.now(),
    kind: params.kind,
    tone: params.surface.tone,
    veil: params.surface.veil,
    ox: params.ox,
    oy: params.oy,
    imageSrc: params.imageSrc,
    title: params.title,
  };

  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(ticket));
  } catch {
    location.assign(params.url.href);
    return true;
  }

  navigating = true;
  root.style.setProperty('--route-ground', params.surface.tone);
  root.style.setProperty('--route-veil', params.surface.veil);
  root.style.setProperty('--route-ox', params.ox);
  root.style.setProperty('--route-oy', params.oy);
  root.dataset.transitionKind = params.kind;

  if ((params.kind === 'project' || params.kind === 'handoff') && params.coverRect && params.imageSrc) {
    mountExpandingFrame(curtain, params.coverRect, params.imageSrc, params.kind);
  }

  // Force layout flush so departure keyframes start smoothly from frame 0.
  void curtain.offsetHeight;
  root.dataset.studioCurtain = 'departure';

  const commit = () => {
    window.clearTimeout(departureTimer);
    departureTimer = 0;
    location.assign(params.url.href);
    // Safety net: if navigation is cancelled, offline, or stalls, release the overlay cleanly.
    departureTimer = window.setTimeout(() => {
      clearTransitionState();
    }, CANCEL_FAILSAFE_MS);
  };

  departureTimer = window.setTimeout(commit, DEPARTURE_MS[params.kind]);
  return true;
}

/**
 * Shared T03/T10 case-to-case progression helper.
 * Call from T10 once deliberate continued downward scroll commits into the next project.
 * Returns `true` if navigation was initiated, `false` if invalid or already in progress.
 */
export function commitCaseHandoff(options: CaseHandoffOptions): boolean {
  if (navigating) return false;
  let url: URL;
  try {
    url = new URL(options.url, location.href);
  } catch {
    return false;
  }
  if (url.origin !== location.origin) return false;

  const targetPath = normalizePath(url.pathname);
  const currentPath = normalizePath(location.pathname);
  if (targetPath === currentPath) return false;

  const baseSurface = ROUTE_SURFACES[targetPath] ?? {
    tone: '#251e24',
    veil: 'rgba(194, 154, 98, 0.24)',
    isCase: true,
  };
  const surface: RouteSurface = {
    ...baseSurface,
    tone: options.tone && /^#[0-9a-f]{3,8}$/i.test(options.tone) ? options.tone : baseSurface.tone,
  };

  let safeImage: string | undefined;
  if (options.imageSrc) {
    try {
      const parsed = new URL(options.imageSrc, location.href);
      if (parsed.origin === location.origin) safeImage = parsed.pathname + parsed.search;
    } catch {
      safeImage = undefined;
    }
  }

  return beginNavigation({
    url,
    kind: 'handoff',
    surface,
    ox: '50%',
    oy: '64%',
    coverRect: options.coverRect ?? null,
    imageSrc: safeImage,
    title: options.title,
  });
}

export function mountPageCurtain() {
  if (mounted) return;
  const curtain = getCurtain();
  if (!curtain) return;
  mounted = true;

  const root = document.documentElement;

  // Ensure arrival transition always settles cleanly even if CSS animation ends early or late.
  if (root.dataset.studioCurtain === 'arrival') {
    arrivalTimer = window.setTimeout(clearTransitionState, ARRIVAL_FALLBACK_MS);
  }

  curtain.addEventListener('animationend', (event) => {
    if (
      event.target === curtain.firstElementChild &&
      (event.animationName === 'optical-arrive' ||
        event.animationName === 'project-arrive' ||
        event.animationName === 'handoff-arrive')
    ) {
      clearTransitionState();
    }
  });

  window.addEventListener('pageswap', (event) => {
    const transition = (event as Event & { viewTransition?: ViewTransition }).viewTransition;
    if (!navigating || !transition) return;
    void transition.ready.catch(() => {});
    transition.skipTransition();
  });

  window.addEventListener('pageshow', (event) => {
    if (event.persisted || root.dataset.studioCurtain === 'departure') {
      clearTransitionState();
    }
  });

  window.addEventListener('bevamped-motion-change', () => {
    if (isMotionSuppressed() && root.dataset.studioCurtain) {
      clearTransitionState();
    }
  });

  document.addEventListener('click', (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      isMotionSuppressed()
    ) {
      return;
    }

    const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href]');
    if (!link) return;
    if ((link.target && link.target !== '_self') || link.hasAttribute('download')) return;

    const rawHref = link.getAttribute('href') ?? '';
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
    const targetPath = normalizePath(url.pathname);
    const currentPath = normalizePath(location.pathname);
    const surface = ROUTE_SURFACES[targetPath];
    if (!surface || targetPath === currentPath) return;

    if (navigating) {
      event.preventDefault();
      return;
    }

    const rect = link.getBoundingClientRect();
    const cx = rect.width > 0 ? rect.left + rect.width / 2 : event.clientX || window.innerWidth / 2;
    const cy = rect.height > 0 ? rect.top + rect.height / 2 : event.clientY || window.innerHeight * 0.2;
    const ox = `${Math.max(10, Math.min(90, (cx / Math.max(1, window.innerWidth)) * 100)).toFixed(1)}%`;
    const oy = `${Math.max(8, Math.min(92, (cy / Math.max(1, window.innerHeight)) * 100)).toFixed(1)}%`;

    const projectSource = surface.isCase ? resolveProjectSource(link) : null;
    const kind: RouteTransitionKind = projectSource ? 'project' : 'aperture';

    event.preventDefault();
    beginNavigation({
      url,
      kind,
      surface,
      ox,
      oy,
      coverRect: projectSource?.rect ?? null,
      imageSrc: projectSource?.imageSrc,
    });
  });
}
