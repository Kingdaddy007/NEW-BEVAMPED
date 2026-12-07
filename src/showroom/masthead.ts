import { mountActionMotion } from '../utils/action-motion';
import { mountOpticalTypesetting } from '../utils/optical-type';
import { createWebGLSurface } from '../utils/webgl-surface';
import { mountPageCurtain } from './page-curtain';

const CLOSE_DURATION_MS = 780;

/**
 * Interactive Menu Canvas UI — Obsidian-Plum Topographic Silk & Molten Brass.
 * Replaces the 1.6 MB menu video with a ~2 KB live GPU shader whose warm focal
 * glow and magnetic contours glide smoothly to track both your pointer and
 * whichever destination (Home -> Contact) you hover. Pauses to 0% GPU when closed.
 */
const MENU_OPTICS_FRAGMENT = `
  precision mediump float;
  varying vec2 uv;
  uniform vec2 uRes;
  uniform float uTime;
  uniform vec2 uPtr;
  uniform float uDest;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = mat2(0.80, -0.60, 0.60, 0.80) * p * 2.02 + vec2(2.4, 5.1);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float aspect = uRes.x / max(uRes.y, 1.0);
    vec2 q = (uv - 0.5) * vec2(aspect, 1.0);
    vec2 ptr = (uPtr - 0.5) * vec2(aspect, 1.0);
    float t = uTime * 0.14;

    vec3 obsidian = vec3(0.072, 0.049, 0.068);
    vec3 plum     = vec3(0.148, 0.098, 0.136);
    vec3 wine     = vec3(0.270, 0.172, 0.188);
    vec3 brass    = vec3(0.761, 0.604, 0.384);
    vec3 bronze   = vec3(0.894, 0.722, 0.588);
    vec3 ivory    = vec3(0.958, 0.924, 0.878);

    // Focal lens point shifts smoothly vertically with hovered destination index (0..5)
    float destY = mix(0.28, -0.28, clamp(uDest / 5.0, 0.0, 1.0));
    vec2 focusPos = vec2(0.42 * aspect * 0.52, destY);

    vec2 toPtr = q - ptr;
    float ptrDist = length(toPtr);
    float mag = exp(-ptrDist * ptrDist * 4.5);
    vec2 p = q - toPtr * mag * 0.15;

    vec2 flow = p * 1.65 + vec2(t * 0.20 + uDest * 0.14, -t * 0.11 - uDest * 0.10);
    float h1 = fbm(flow);
    float h2 = fbm(flow * 1.48 + vec2(h1 * 1.35, -t * 0.24));
    float elev = h1 * 0.55 + h2 * 0.45 + mag * 0.22;

    float freq = 14.5;
    float thin = smoothstep(0.054, 0.008, abs(fract(elev * freq - 0.5) - 0.5));
    float major = smoothstep(0.032, 0.004, abs(fract(elev * (freq * 0.333) - 0.5) - 0.5));

    float rightBias = smoothstep(-0.35, 0.52, q.x);
    float focusGlow = exp(-length((q - focusPos) * vec2(0.78, 1.05)) * 1.55);
    float ptrPool = exp(-ptrDist * ptrDist * 2.2);
    float slope = clamp((h2 - h1) * 2.0 + 0.5, 0.0, 1.0);

    vec3 col = mix(obsidian, plum, smoothstep(-0.65, 0.85, slope + focusGlow * 0.38));
    col = mix(col, wine, focusGlow * 0.38 + ptrPool * 0.28);

    float vis = 0.14 + rightBias * 0.46 + focusGlow * 0.38 + ptrPool * 0.42;
    col += brass * thin * 0.18 * vis;
    col += mix(bronze, ivory, 0.46) * major * (0.28 * vis + focusGlow * 0.18 + ptrPool * 0.18);

    float grain = (hash(gl_FragCoord.xy * 0.88 + fract(uTime * 0.02)) - 0.5) * 0.014;
    gl_FragColor = vec4(col + grain, 1.0);
  }
`;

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
  const sheet = mast.querySelector<HTMLElement>('[data-nav-sheet]');
  const listWrap = mast.querySelector<HTMLElement>('.menu-list-wrap');
  const needle = mast.querySelector<HTMLElement>('.menu-needle');
  const navCanvas = mast.querySelector<HTMLCanvasElement>('.nav-canvas');
  const destKicker = mast.querySelector<HTMLElement>('[data-dest-kicker]');
  const destText = mast.querySelector<HTMLElement>('[data-dest-text]');
  const destReadout = mast.querySelector<HTMLElement>('[data-dest-readout]');
  const caption = mast.querySelector<HTMLElement>('.menu-caption');
  const enquire = mast.querySelector<HTMLAnchorElement>('.enquire');
  const mediaPlay = mast.querySelector<HTMLButtonElement>('[data-media-play]');
  if (!menu || !nav || !sheet || !caption) return;

  const currentPath = normalizePath(location.pathname);

  const navLinks = Array.from(nav.querySelectorAll<HTMLAnchorElement>('.menu-destinations a[href]'));
  let activeLink: HTMLAnchorElement | null = null;
  for (const link of navLinks) {
    const linkPath = normalizePath(link.pathname);
    if (linkPath === currentPath) {
      link.setAttribute('aria-current', 'page');
      activeLink = link;
    } else if (linkPath === '/work/' && currentPath.startsWith('/work/')) {
      link.setAttribute('aria-current', 'location');
      activeLink = link;
    } else {
      link.removeAttribute('aria-current');
    }
  }

  if (currentPath === '/contact/' && document.getElementById('enquiry-form')) {
    enquire?.setAttribute('href', '#enquiry-form');
    enquire?.setAttribute('aria-current', 'page');
  }

  let isOpen = false;
  let isScrollLocked = false;
  let savedScrollY = 0;
  let prevHtmlOverflow = '';
  let prevBodyOverflow = '';
  let prevBodyPaddingRight = '';
  let inerted: HTMLElement[] = [];
  let openRaf1 = 0;
  let openRaf2 = 0;
  let closeTimer = 0;
  let autoplayBlocked = false;

  // Fluid spring-tracked brass marker + interactive WebGL Topographic Menu Canvas
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  let animRaf = 0;
  let needleY = 0;
  let targetNeedleY = 0;
  let needleOp = 0;
  let targetNeedleOp = 0;

  let ptrX = 0.72;
  let ptrY = 0.56;
  let targetPtrX = 0.72;
  let targetPtrY = 0.56;
  let destIdx = 0;
  let targetDestIdx = 0;
  let prevFrame = 0;
  let shaderPhase = 0;
  let glSurface: ReturnType<typeof createWebGLSurface>;
  let glUnavailable = false;
  let uRes: WebGLUniformLocation | null = null;
  let uTime: WebGLUniformLocation | null = null;
  let uPtr: WebGLUniformLocation | null = null;
  let uDest: WebGLUniformLocation | null = null;

  let readoutTimer = 0;

  function ensureMenuGL() {
    if (!navCanvas || glUnavailable) return false;
    if (glSurface) return true;
    glSurface = createWebGLSurface(navCanvas, MENU_OPTICS_FRAGMENT);
    if (!glSurface) {
      glUnavailable = true;
      return false;
    }
    const { gl, program } = glSurface;
    uRes = gl.getUniformLocation(program, 'uRes');
    uTime = gl.getUniformLocation(program, 'uTime');
    uPtr = gl.getUniformLocation(program, 'uPtr');
    uDest = gl.getUniformLocation(program, 'uDest');
    return true;
  }

  function showDestinationNote(link: HTMLAnchorElement | null) {
    const src = link ?? activeLink ?? navLinks[0] ?? null;
    if (!src || !destKicker || !destText) return;
    const previewNum = Number(src.dataset.preview ?? 0);
    if (Number.isFinite(previewNum)) targetDestIdx = previewNum;
    const nextKicker = src.dataset.noteKicker ?? '';
    const nextText = src.dataset.noteText ?? '';
    if (destKicker.textContent === nextKicker && destText.textContent === nextText) return;
    window.clearTimeout(readoutTimer);
    destReadout?.classList.add('is-swapping');
    readoutTimer = window.setTimeout(() => {
      destKicker.textContent = nextKicker;
      destText.textContent = nextText;
      destReadout?.classList.remove('is-swapping');
    }, 110);
  }

  function resizeNavCanvas() {
    if (!navCanvas || !sheet) return;
    const r = sheet.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.35);
    const w = Math.max(1, Math.min(1920, Math.round(r.width * dpr)));
    const h = Math.max(1, Math.min(1080, Math.round(r.height * dpr)));
    if (navCanvas.width !== w || navCanvas.height !== h) {
      navCanvas.width = w;
      navCanvas.height = h;
      glSurface?.gl.viewport(0, 0, w, h);
    }
  }

  function aimNeedleAt(link: HTMLAnchorElement | null, immediate = false) {
    if (!link || !listWrap) {
      targetNeedleOp = 0;
      return;
    }
    const wrapRect = listWrap.getBoundingClientRect();
    const linkRect = link.getBoundingClientRect();
    if (!linkRect.height) return;
    targetNeedleY = linkRect.top - wrapRect.top + linkRect.height * 0.5;
    targetNeedleOp = 1;
    showDestinationNote(link);
    if (immediate) {
      needleY = targetNeedleY;
      needleOp = targetNeedleOp;
      destIdx = targetDestIdx;
      if (needle) {
        needle.style.transform = `translate3d(0, ${needleY.toFixed(1)}px, 0) translateY(-50%)`;
        needle.style.opacity = needleOp.toFixed(3);
      }
    }
  }

  function drawNavCanvas() {
    if (!navCanvas || !ensureMenuGL() || !glSurface) return;
    if (!navCanvas.width || !navCanvas.height) resizeNavCanvas();
    const { gl, program } = glSurface;
    gl.viewport(0, 0, navCanvas.width, navCanvas.height);
    gl.useProgram(program);
    gl.uniform2f(uRes, navCanvas.width, navCanvas.height);
    gl.uniform1f(uTime, isMotionSuppressed() ? 0 : shaderPhase);
    gl.uniform2f(uPtr, ptrX, 1 - ptrY);
    gl.uniform1f(uDest, destIdx);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function tickMenu(now: number) {
    animRaf = 0;
    if (!isOpen) return;

    const ease = isMotionSuppressed() ? 1 : 0.16;
    needleY += (targetNeedleY - needleY) * ease;
    needleOp += (targetNeedleOp - needleOp) * ease;
    ptrX += (targetPtrX - ptrX) * (isMotionSuppressed() ? 1 : 0.09);
    ptrY += (targetPtrY - ptrY) * (isMotionSuppressed() ? 1 : 0.09);
    destIdx += (targetDestIdx - destIdx) * (isMotionSuppressed() ? 1 : 0.08);
    if (prevFrame) shaderPhase += Math.min(50, now - prevFrame) * 0.001;
    prevFrame = now;

    if (needle) {
      needle.style.transform = `translate3d(0, ${needleY.toFixed(1)}px, 0) translateY(-50%)`;
      needle.style.opacity = needleOp.toFixed(3);
    }

    drawNavCanvas();

    if (!isMotionSuppressed()) {
      animRaf = requestAnimationFrame(tickMenu);
    }
  }

  function startMenuLoop() {
    if (animRaf) cancelAnimationFrame(animRaf);
    prevFrame = 0;
    animRaf = requestAnimationFrame(tickMenu);
  }

  function stopMenuLoop() {
    if (animRaf) {
      cancelAnimationFrame(animRaf);
      animRaf = 0;
    }
    prevFrame = 0;
  }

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
    if (openRaf1) {
      cancelAnimationFrame(openRaf1);
      openRaf1 = 0;
    }
    if (openRaf2) {
      cancelAnimationFrame(openRaf2);
      openRaf2 = 0;
    }

    if (open === isOpen) {
      if (!open) {
        nav.hidden = true;
        nav.inert = true;
        stopMenuLoop();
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
      resizeNavCanvas();
      aimNeedleAt(activeLink ?? navLinks[0] ?? null, true);
      startMenuLoop();
      if (isMotionSuppressed()) {
        mast.classList.add('menu-open');
        const focusTarget = activeLink ?? navLinks[0] ?? null;
        focusTarget?.focus({ preventScroll: true });
      } else {
        // Double-rAF ensures the closed state paints after [hidden] removal so
        // the full slow panel drop + staggered floor-rise transitions always play.
        openRaf1 = requestAnimationFrame(() => {
          openRaf1 = 0;
          openRaf2 = requestAnimationFrame(() => {
            openRaf2 = 0;
            if (!isOpen) return;
            mast.classList.add('menu-open');
            const focusTarget = activeLink ?? navLinks[0] ?? null;
            focusTarget?.focus({ preventScroll: true });
          });
        });
      }
    } else {
      mast.classList.remove('menu-open');
      nav.inert = true;
      setBackgroundInert(false);
      unlockScroll();
      if (restoreFocus) {
        menu.focus({ preventScroll: true });
      }
      if (isMotionSuppressed()) {
        stopMenuLoop();
        nav.hidden = true;
      } else {
        closeTimer = window.setTimeout(() => {
          closeTimer = 0;
          if (!isOpen) {
            stopMenuLoop();
            nav.hidden = true;
          }
        }, CLOSE_DURATION_MS);
      }
    }
  }

  function updateMediaPlayVisibility() {
    if (!mediaPlay) return;
    mediaPlay.hidden = !autoplayBlocked;
  }

  updateMediaPlayVisibility();
  window.addEventListener('bevamped-autoplay-blocked', (event) => {
    const detail = (event as CustomEvent<{ blocked?: boolean }>).detail;
    autoplayBlocked = detail?.blocked !== false;
    updateMediaPlayVisibility();
  });

  mediaPlay?.addEventListener('click', () => {
    autoplayBlocked = false;
    updateMediaPlayVisibility();
    window.dispatchEvent(new CustomEvent('bevamped-play-media'));
    setMenu(false, true);
  });

  for (const link of navLinks) {
    link.addEventListener('pointerenter', () => {
      if (!isOpen) return;
      aimNeedleAt(link);
    });
    link.addEventListener('focus', () => {
      if (!isOpen) return;
      aimNeedleAt(link);
    });
  }

  listWrap?.addEventListener('pointerleave', () => {
    if (!isOpen) return;
    aimNeedleAt(activeLink);
  });

  sheet.addEventListener(
    'pointermove',
    (event) => {
      if (!isOpen || !finePointer.matches || isMotionSuppressed()) return;
      const rect = sheet.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetPtrX = Math.max(0.05, Math.min(0.95, (event.clientX - rect.left) / rect.width));
      targetPtrY = Math.max(0.05, Math.min(0.95, (event.clientY - rect.top) / rect.height));
    },
    { passive: true },
  );

  window.addEventListener('resize', () => {
    if (!isOpen) return;
    resizeNavCanvas();
    const hovered = navLinks.find((l) => l.matches(':hover')) ?? activeLink;
    aimNeedleAt(hovered ?? null, true);
  });

  nav.hidden = true;
  nav.inert = true;
  menu.hidden = false;
  mast.classList.add('menu-ready');

  menu.addEventListener('click', () => {
    setMenu(!isOpen, true);
  });

  mast.addEventListener('click', (event) => {
    const target = event.target as Element | null;
    const link = target?.closest<HTMLAnchorElement>('a[href]');
    if (link) {
      const href = link.getAttribute('href') ?? '';
      const isSamePageHash = href.startsWith('#');
      if (isOpen) setMenu(false, false);
      if (isSamePageHash && href === '#enquiry-form') {
        const input = document.getElementById('contact-name');
        const visibleTarget =
          input && !input.closest('[hidden]')
            ? input
            : document.querySelector<HTMLElement>('.contact-mode-tab.is-active, #enquiry-form');
        if (visibleTarget) {
          window.setTimeout(() => visibleTarget.focus({ preventScroll: false }), 60);
        }
      }
      return;
    }
    if (isOpen && target && !sheet.contains(target) && !target.closest('.mast-bar')) {
      setMenu(false, true);
    }
  });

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

  function blockOutsideScroll(event: Event) {
    if (!isOpen) return;
    const target = event.target as Node | null;
    if (!target || !sheet.contains(target)) {
      event.preventDefault();
      return;
    }
    if (sheet.scrollHeight <= sheet.clientHeight + 1) {
      event.preventDefault();
    }
  }
  window.addEventListener('wheel', blockOutsideScroll, { passive: false });
  window.addEventListener('touchmove', blockOutsideScroll, { passive: false });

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
mountActionMotion();
mountOpticalTypesetting();
