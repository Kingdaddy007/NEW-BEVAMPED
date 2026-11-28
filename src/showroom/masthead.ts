import { mountPageCurtain } from './page-curtain';

const MOTION_STORAGE_KEY = 'bevamped-motion';
const CLOSE_DURATION_MS = 320;

function normalizePath(raw: string): string {
  const withoutIndex = raw.replace(/\/index\.html$/i, '/');
  const normalized = withoutIndex.replace(/\/?$/, '/');
  return normalized || '/';
}

function isMotionSuppressed(): boolean {
  return (
    document.documentElement.dataset.motion === 'paused' ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function getFocusableIn(container: HTMLElement): HTMLElement[] {
  const selector = 'a[href], button:not([disabled]):not([hidden]), [tabindex]:not([tabindex="-1"])';
  return Array.from(container.querySelectorAll<HTMLElement>(selector)).filter((el) => {
    if (el.hidden || el.closest('[hidden]') || el.closest('[inert]')) return false;
    const style = getComputedStyle(el);
    if (style.visibility === 'hidden' || style.display === 'none') return false;
    return el.getClientRects().length > 0;
  });
}

function mountMasthead() {
  const mast = document.querySelector<HTMLElement>('.mast');
  if (!mast) return;

  const menu = mast.querySelector<HTMLButtonElement>('.menu-toggle');
  const nav = mast.querySelector<HTMLElement>('.main-nav');
  const caption = mast.querySelector<HTMLElement>('.menu-caption');
  const enquire = mast.querySelector<HTMLAnchorElement>('.enquire');
  const menuCta = mast.querySelector<HTMLAnchorElement>('.menu-cta');
  const motionToggle = mast.querySelector<HTMLButtonElement>('[data-motion-toggle]');
  const motionLabel = mast.querySelector<HTMLElement>('[data-motion-label]');
  const motionState = mast.querySelector<HTMLElement>('[data-motion-state]');
  const mediaPlay = mast.querySelector<HTMLButtonElement>('[data-media-play]');
  if (!menu || !nav || !caption || !motionToggle || !mediaPlay) return;

  const currentPath = normalizePath(location.pathname);

  // Mark active destination cleanly across exact pages and case routes under /work/.
  const navLinks = Array.from(nav.querySelectorAll<HTMLAnchorElement>('.menu-destinations a[href]'));
  for (const link of navLinks) {
    const linkPath = normalizePath(link.pathname);
    if (linkPath === currentPath) {
      link.setAttribute('aria-current', 'page');
    } else if (linkPath === '/work/' && currentPath.startsWith('/work/')) {
      link.setAttribute('aria-current', 'location');
    } else {
      link.removeAttribute('aria-current');
    }
  }

  // On /contact/, wire the collaboration CTA directly to the enquiry form anchor.
  if (currentPath === '/contact/' && document.getElementById('enquiry-form')) {
    enquire?.setAttribute('href', '#enquiry-form');
    enquire?.setAttribute('aria-current', 'page');
    menuCta?.setAttribute('href', '#enquiry-form');
  }

  let isOpen = false;
  let isScrollLocked = false;
  let savedScrollY = 0;
  let prevHtmlOverflow = '';
  let prevBodyOverflow = '';
  let prevBodyPaddingRight = '';
  let inerted: HTMLElement[] = [];
  let closeTimer = 0;
  let autoplayBlocked = false;

  function lockScroll() {
    if (isScrollLocked) return;
    isScrollLocked = true;
    savedScrollY = window.scrollY;
    const scrollbarGap = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
    prevHtmlOverflow = document.documentElement.style.overflow;
    prevBodyOverflow = document.body.style.overflow;
    prevBodyPaddingRight = document.body.style.paddingRight;
    document.documentElement.style.setProperty('--nav-scrollbar-gap', `${scrollbarGap}px`);
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    if (scrollbarGap > 0) {
      const currentPadding = parseFloat(getComputedStyle(document.body).paddingRight) || 0;
      document.body.style.paddingRight = `${currentPadding + scrollbarGap}px`;
    }
    document.documentElement.dataset.navOpen = 'true';
  }

  function unlockScroll() {
    if (!isScrollLocked) return;
    isScrollLocked = false;
    delete document.documentElement.dataset.navOpen;
    document.documentElement.style.removeProperty('--nav-scrollbar-gap');
    document.documentElement.style.overflow = prevHtmlOverflow;
    document.body.style.overflow = prevBodyOverflow;
    document.body.style.paddingRight = prevBodyPaddingRight;
    if (Math.abs(window.scrollY - savedScrollY) > 1) {
      window.scrollTo({ top: savedScrollY, behavior: 'instant' as ScrollBehavior });
    }
  }

  function setBackgroundInert(active: boolean) {
    if (active) {
      if (inerted.length) return;
      const siblings = Array.from(document.body.children).filter(
        (el): el is HTMLElement => el instanceof HTMLElement && el !== mast && !el.contains(mast) && !el.inert,
      );
      for (const el of siblings) {
        el.inert = true;
        inerted.push(el);
      }
    } else {
      for (const el of inerted) el.inert = false;
      inerted = [];
    }
  }

  function setMenu(open: boolean, restoreFocus = false) {
    window.clearTimeout(closeTimer);
    closeTimer = 0;

    if (open === isOpen) {
      if (!open) {
        nav.hidden = true;
        nav.inert = true;
        unlockScroll();
        setBackgroundInert(false);
      }
      return;
    }

    isOpen = open;
    menu.setAttribute('aria-expanded', String(open));
    caption.textContent = open ? 'Close' : 'Menu';

    if (open) {
      lockScroll();
      setBackgroundInert(true);
      nav.hidden = false;
      nav.inert = false;
      nav.scrollTop = 0;
      // Force style flush so the CSS entrance transition plays cleanly while keeping state synchronous.
      void nav.offsetHeight;
      mast.classList.add('menu-open');
      const focusTarget =
        nav.querySelector<HTMLAnchorElement>('.menu-destinations a[aria-current]') ??
        nav.querySelector<HTMLAnchorElement>('.menu-destinations a');
      focusTarget?.focus({ preventScroll: true });
    } else {
      mast.classList.remove('menu-open');
      nav.inert = true;
      setBackgroundInert(false);
      unlockScroll();
      if (restoreFocus) {
        menu.focus({ preventScroll: true });
      }
      if (isMotionSuppressed()) {
        nav.hidden = true;
      } else {
        closeTimer = window.setTimeout(() => {
          closeTimer = 0;
          if (!isOpen) nav.hidden = true;
        }, CLOSE_DURATION_MS);
      }
    }
  }

  function updateMediaPlayVisibility() {
    const hasCaseMedia = Boolean(document.querySelector('[data-case-preview]'));
    mediaPlay.hidden = !(hasCaseMedia || autoplayBlocked);
    mediaPlay.classList.toggle('is-emphasized', autoplayBlocked);
  }

  function setMotion(paused: boolean, persist = true) {
    const mode = paused ? 'paused' : 'auto';
    document.documentElement.dataset.motion = mode;
    motionToggle.setAttribute('aria-pressed', String(paused));
    if (motionLabel) motionLabel.textContent = paused ? 'Resume motion' : 'Pause motion';
    if (motionState) motionState.textContent = paused ? 'Paused' : 'Auto';
    if (persist) {
      try {
        localStorage.setItem(MOTION_STORAGE_KEY, mode);
      } catch {
        // Storage may be disabled in private contexts; keep preference for this session.
      }
    }
    window.dispatchEvent(new CustomEvent('bevamped-motion-change', { detail: { motion: mode, paused } }));
  }

  // Initialize motion preference contract synchronously before painting enhanced controls.
  let initialPaused = false;
  try {
    initialPaused = localStorage.getItem(MOTION_STORAGE_KEY) === 'paused';
  } catch {
    initialPaused = false;
  }
  setMotion(initialPaused, false);

  motionToggle.addEventListener('click', () => {
    setMotion(document.documentElement.dataset.motion !== 'paused');
  });

  window.addEventListener('storage', (event) => {
    if (event.key !== MOTION_STORAGE_KEY) return;
    const paused = event.newValue === 'paused';
    if ((document.documentElement.dataset.motion === 'paused') !== paused) {
      setMotion(paused, false);
    }
  });

  updateMediaPlayVisibility();
  window.addEventListener('bevamped-autoplay-blocked', (event) => {
    const detail = (event as CustomEvent<{ blocked?: boolean }>).detail;
    autoplayBlocked = detail?.blocked !== false;
    updateMediaPlayVisibility();
  });

  mediaPlay.addEventListener('click', () => {
    // Dispatch bevamped-play-media synchronously inside the click handler AFTER setMotion(false)
    // so HTMLVideoElement.play() preserves user activation and explicit playback isn't reset.
    autoplayBlocked = false;
    updateMediaPlayVisibility();
    setMotion(false);
    window.dispatchEvent(new CustomEvent('bevamped-play-media'));
    setMenu(false, true);
  });

  // Enhance progressive-fallback markup into compact header + spatial overlay.
  nav.hidden = true;
  nav.inert = true;
  menu.hidden = false;
  mast.classList.add('menu-ready');

  menu.addEventListener('click', () => {
    setMenu(!isOpen, true);
  });

  // Close menu cleanly when selecting any link inside the header/nav.
  mast.addEventListener('click', (event) => {
    const target = event.target as Element | null;
    const link = target?.closest<HTMLAnchorElement>('a[href]');
    if (link) {
      const href = link.getAttribute('href') ?? '';
      const isSamePageHash = href.startsWith('#');
      if (isOpen) setMenu(false, false);
      if (isSamePageHash && href === '#enquiry-form') {
        const input = document.getElementById('contact-name');
        if (input) {
          window.setTimeout(() => input.focus({ preventScroll: false }), 60);
        }
      }
      return;
    }
    // Allow clicking the empty backdrop outside the stage to dismiss cleanly.
    if (isOpen && target === nav) {
      setMenu(false, true);
    }
  });

  // Strict keyboard handling: Escape to close with focus return, Tab/Shift+Tab trap inside masthead.
  document.addEventListener('keydown', (event) => {
    if (!isOpen) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      setMenu(false, true);
      return;
    }

    if (event.key !== 'Tab') return;
    const targets = getFocusableIn(mast);
    if (!targets.length) return;

    const first = targets[0];
    const last = targets[targets.length - 1];
    const active = document.activeElement as HTMLElement | null;

    if (!active || !mast.contains(active)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus({ preventScroll: true });
      return;
    }

    if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus({ preventScroll: true });
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus({ preventScroll: true });
    }
  });

  // Prevent background scrolling (including Lenis smooth wheel) while the overlay is open.
  function blockOutsideScroll(event: Event) {
    if (!isOpen) return;
    const target = event.target as Node | null;
    if (!target || !nav.contains(target)) {
      event.preventDefault();
      return;
    }
    if (nav.scrollHeight <= nav.clientHeight + 1) {
      event.preventDefault();
    }
  }
  window.addEventListener('wheel', blockOutsideScroll, { passive: false });
  window.addEventListener('touchmove', blockOutsideScroll, { passive: false });

  // Subtle pointer-reactive light field inside the expanded spatial overlay (fine pointer, motion auto).
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  let lightRaf = 0;
  let pointerX = 64;
  let pointerY = 36;
  nav.addEventListener(
    'pointermove',
    (event) => {
      if (!isOpen || !finePointer.matches || isMotionSuppressed()) return;
      const rect = nav.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerX = Math.max(8, Math.min(92, ((event.clientX - rect.left) / rect.width) * 100));
      pointerY = Math.max(8, Math.min(92, ((event.clientY - rect.top) / rect.height) * 100));
      if (!lightRaf) {
        lightRaf = requestAnimationFrame(() => {
          lightRaf = 0;
          nav.style.setProperty('--nav-px', `${pointerX.toFixed(1)}%`);
          nav.style.setProperty('--nav-py', `${pointerY.toFixed(1)}%`);
        });
      }
    },
    { passive: true },
  );

  function dock() {
    if (isOpen) return;
    mast.classList.toggle('docked', window.scrollY > 28);
  }
  window.addEventListener('scroll', dock, { passive: true });
  window.addEventListener('hashchange', () => {
    if (isOpen) setMenu(false, false);
  });
  window.addEventListener('pageshow', () => {
    setMenu(false, false);
    dock();
    updateMediaPlayVisibility();
  });
  dock();
}

function followLegacyAnchor() {
  if (location.pathname === '/' && /^#section-(scope|cycle|foundation|process|faq|build)$/.test(location.hash)) {
    location.replace('/commission/' + location.search + location.hash);
  }
}

followLegacyAnchor();
window.addEventListener('hashchange', followLegacyAnchor);
mountMasthead();
mountPageCurtain();
