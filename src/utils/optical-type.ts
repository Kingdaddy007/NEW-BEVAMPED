import './optical-type.css';
import { getMotionState, subscribeMotionState } from './motion-contract';

const EDITORIAL_GLYPHS = '·—╱╲◊┼∶';

const TITLE_SELECTOR = [
  '.hero h1',
  'main h1',
  '[data-chapter-title]',
  '.studio-footer__title',
  '.ed-hero h1',
  '.ed-section-head h2',
  '.work-cover h1',
  '.case-header h1',
  '.page-head h1',
].join(', ');

const HEAD_SELECTOR = [
  '.process-step h3',
  '.project-title',
  '.visit-sequence h3',
  '.point-lead',
  '.work-entry h2',
  '.ed-card h3',
  '.process-scene h2',
  '.about-lead',
  '.commission-card h3',
  '.case-section h2',
].join(', ');

const MINI_SELECTOR = [
  '.label',
  '.hero-disciplines span',
  '.print-meta',
  '.studio-footer__nav-label',
  '.approach-quick-index a',
  '.ed-eyebrow',
  '.work-meta',
  '.case-meta dt',
  '.contact-eyebrow',
  '.faq-kicker',
].join(', ');

const SUB_SELECTOR = [
  '.hero-note p',
  '[data-chapter-copy]',
  '.point-copy p',
  '.process-step > p:not(.label)',
  '.visit-sequence p',
  '.question-note',
  '.studio-footer__contact p',
  '.ed-lead',
  '.ed-copy',
].join(', ');

const ROW_SELECTOR = ['.answers details', '.faq-item'].join(', ');

const RULE_SELECTOR = ['.process-step', '.visit-sequence li'].join(', ');

const HERO_EXTRA_SELECTOR = ['.hero-ctas', '.hero-foot', '.hero-scroll-cue'].join(', ');

const INTERACTIVE_MINI_SELECTOR = '.hero-disciplines span, .approach-quick-index a';

function splitTitleWords(heading: HTMLElement) {
  if (heading.dataset.otSplit === 'true') return;
  heading.dataset.otSplit = 'true';
  let wordIndex = 0;

  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent || '';
      if (!text.trim()) return;
      const parts = text.split(/(\s+)/);
      const frag = document.createDocumentFragment();
      for (const part of parts) {
        if (!part) continue;
        if (/^\s+$/.test(part)) {
          frag.append(document.createTextNode(part));
        } else {
          const span = document.createElement('span');
          span.className = 'ot-word';
          span.style.setProperty('--wi', String(wordIndex++));
          span.textContent = part;
          frag.append(span);
        }
      }
      node.parentNode?.replaceChild(frag, node);
      return;
    }

    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as HTMLElement;
      if (
        el.classList.contains('type-dot') ||
        el.classList.contains('studio-footer__stop') ||
        el.classList.contains('type-stop') ||
        el.classList.contains('ot-word')
      ) {
        return;
      }
      const children = Array.from(el.childNodes);
      for (const child of children) walk(child);
    }
  };

  walk(heading);
}

function isDirectedDesktopVisit(el: Element): boolean {
  if (!el.closest('.visit-passage')) return false;
  return window.innerWidth > 800 && window.innerHeight >= 620;
}

export function mountOpticalTypesetting() {
  const root = document.documentElement;
  if (root.dataset.otMounted === 'true') return;
  root.dataset.otMounted = 'true';

  const activeScrambleRafs = new Map<HTMLElement, number>();
  const miniElements: HTMLElement[] = [];
  const allTargets: HTMLElement[] = [];
  const heroTargets: HTMLElement[] = [];
  const footerTargets: HTMLElement[] = [];
  const bodyTargets: HTMLElement[] = [];
  let reduced = getMotionState().reduced;
  let heroRevealed = false;

  function cancelScramble(el: HTMLElement) {
    const raf = activeScrambleRafs.get(el);
    if (raf) {
      cancelAnimationFrame(raf);
      activeScrambleRafs.delete(el);
    }
    const orig = el.dataset.otText;
    if (orig !== undefined) {
      el.textContent = orig;
    }
    el.style.minWidth = '';
  }

  function runTypesetterResolve(el: HTMLElement) {
    const original = el.dataset.otText;
    if (!original || reduced) {
      cancelScramble(el);
      return;
    }

    cancelScramble(el);
    const rect = el.getBoundingClientRect();
    if (rect.width > 0) {
      el.style.minWidth = `${Math.ceil(rect.width)}px`;
    }

    const letters = original.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    const alphabet = EDITORIAL_GLYPHS + (letters || 'BEVAMPED');
    const len = original.length;
    const duration = Math.min(720, Math.max(460, len * 26));
    const startTime = performance.now();

    const step = (now: number) => {
      if (reduced) {
        cancelScramble(el);
        return;
      }
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 2.2);
      const resolvedCount = Math.floor(eased * len);

      if (progress >= 1 || resolvedCount >= len) {
        el.textContent = original;
        el.style.minWidth = '';
        activeScrambleRafs.delete(el);
        return;
      }

      const frag = document.createDocumentFragment();
      const prefix = original.slice(0, resolvedCount);
      if (prefix) frag.append(document.createTextNode(prefix));

      const leadChar = original[resolvedCount];
      if (leadChar && !/\s/.test(leadChar)) {
        const lead = document.createElement('span');
        lead.className = 'ot-glyph-lead';
        const glyphIdx = Math.floor(now / 32 + resolvedCount) % alphabet.length;
        lead.textContent = alphabet[glyphIdx];
        frag.append(lead);
      } else if (leadChar) {
        frag.append(document.createTextNode(leadChar));
      }

      let trailStr = '';
      const trailEnd = Math.min(len, resolvedCount + 4);
      for (let i = resolvedCount + 1; i < trailEnd; i++) {
        const ch = original[i];
        if (/\s/.test(ch)) {
          trailStr += ch;
        } else {
          const g = EDITORIAL_GLYPHS[(Math.floor(now / 40) + i * 3) % EDITORIAL_GLYPHS.length];
          trailStr += g;
        }
      }
      if (trailStr) {
        const trail = document.createElement('span');
        trail.className = 'ot-glyph-trail';
        trail.textContent = trailStr;
        frag.append(trail);
      }

      el.replaceChildren(frag);
      activeScrambleRafs.set(el, requestAnimationFrame(step));
    };

    activeScrambleRafs.set(el, requestAnimationFrame(step));
  }

  function revealElement(el: HTMLElement, skipScramble = false) {
    if (el.dataset.otState === 'revealed') return;
    el.dataset.otState = 'revealed';
    if (!skipScramble && el.classList.contains('ot-mini')) {
      runTypesetterResolve(el);
    }
  }

  function revealAllImmediate() {
    for (const el of miniElements) cancelScramble(el);
    for (const el of allTargets) el.dataset.otState = 'revealed';
    heroRevealed = true;
  }

  function register(el: HTMLElement, tierClass: string) {
    if (el.dataset.otRegistered === 'true') return;
    if (el.closest('.menu-sheet, .ident, .skip, .instrument')) return;
    if (isDirectedDesktopVisit(el)) return;

    el.dataset.otRegistered = 'true';
    el.classList.add(tierClass);
    allTargets.push(el);

    if (tierClass === 'ot-title') {
      splitTitleWords(el);
    } else if (tierClass === 'ot-mini') {
      // Only mutate simple text-only mini labels to avoid destroying nested markup
      if (el.children.length === 0) {
        const raw = (el.textContent || '').trim();
        if (raw) {
          el.dataset.otText = raw;
          el.setAttribute('aria-label', raw);
          miniElements.push(el);
        }
      }
    }

    if (reduced) {
      el.dataset.otState = 'revealed';
      return;
    }

    if (el.closest('.hero')) {
      el.dataset.otState = 'armed';
      heroTargets.push(el);
    } else if (el.closest('.studio-footer')) {
      el.dataset.otState = 'armed';
      footerTargets.push(el);
    } else {
      const rect = el.getBoundingClientRect();
      if (rect.bottom < 0) {
        el.dataset.otState = 'revealed';
      } else {
        el.dataset.otState = 'armed';
        bodyTargets.push(el);
      }
    }
  }

  // Register all 4 tiers + architectural hairline rules
  document.querySelectorAll<HTMLElement>(TITLE_SELECTOR).forEach(el => register(el, 'ot-title'));
  document.querySelectorAll<HTMLElement>(HEAD_SELECTOR).forEach(el => register(el, 'ot-head'));
  document.querySelectorAll<HTMLElement>(MINI_SELECTOR).forEach(el => register(el, 'ot-mini'));
  document.querySelectorAll<HTMLElement>(RULE_SELECTOR).forEach(el => {
    if (isDirectedDesktopVisit(el)) return;
    register(el, 'ot-rule');
  });

  // Assign rhythmic sibling indices (--ri) for subtext and FAQ rows
  document.querySelectorAll<HTMLElement>(SUB_SELECTOR).forEach(el => {
    const parent = el.parentElement;
    if (parent) {
      const siblings = Array.from(parent.children).filter(child => child.matches(SUB_SELECTOR));
      const idx = siblings.indexOf(el);
      if (idx > 0) el.style.setProperty('--ri', String(idx));
    }
    register(el, 'ot-sub');
  });

  document.querySelectorAll<HTMLElement>(ROW_SELECTOR).forEach(el => {
    const parent = el.parentElement;
    if (parent) {
      const siblings = Array.from(parent.children).filter(child => child.matches(ROW_SELECTOR));
      const idx = siblings.indexOf(el);
      el.style.setProperty('--ri', String(Math.max(0, idx)));
    }
    register(el, 'ot-row');
  });

  document.querySelectorAll<HTMLElement>(HERO_EXTRA_SELECTOR).forEach((el, idx) => {
    el.style.setProperty('--ri', String(idx + 1));
    register(el, 'ot-sub');
  });

  if (!reduced) {
    root.classList.add('ot-ready');
  }

  // Reveal hero targets synchronized with opening aperture or route veil
  function revealHero() {
    if (heroRevealed) return;
    heroRevealed = true;
    for (const el of heroTargets) {
      revealElement(el);
    }
  }

  window.addEventListener('bevamped:hero-reveal', revealHero);

  if (heroTargets.length) {
    if (reduced) {
      revealHero();
    } else if (root.classList.contains('arrival')) {
      const isNarrow = window.innerWidth <= 800;
      window.setTimeout(revealHero, isNarrow ? 860 : 1120);
    } else {
      requestAnimationFrame(() => requestAnimationFrame(revealHero));
    }
  }

  // Main viewport observer — fires cleanly inside the viewer's visual focal window
  const isMobile = window.innerWidth <= 800;
  const bodyObserver = new IntersectionObserver(
    entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        bodyObserver.unobserve(el);
        revealElement(el);
      }
    },
    {
      rootMargin: isMobile ? '0px 0px -14% 0px' : '0px 0px -20% 0px',
      threshold: 0.01,
    },
  );

  for (const el of bodyTargets) bodyObserver.observe(el);

  // Footer observer — shallow margin + bottom-of-page fallback so bottom links never stall
  const footerObserver = new IntersectionObserver(
    entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        footerObserver.unobserve(el);
        revealElement(el);
      }
    },
    {
      rootMargin: '0px 0px -4% 0px',
      threshold: 0.01,
    },
  );

  for (const el of footerTargets) footerObserver.observe(el);

  const checkBottomFallback = () => {
    if (reduced) return;
    const nearBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 48;
    if (!nearBottom) return;
    for (const el of footerTargets) {
      if (el.dataset.otState === 'armed') {
        footerObserver.unobserve(el);
        revealElement(el);
      }
    }
  };
  window.addEventListener('scroll', checkBottomFallback, { passive: true });

  // Subtle fine-pointer hover re-resolve on interactive mini-labels
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const lastHover = new WeakMap<HTMLElement, number>();
    document.querySelectorAll<HTMLElement>(INTERACTIVE_MINI_SELECTOR).forEach(el => {
      if (!el.dataset.otText) return;
      el.addEventListener('pointerenter', () => {
        if (reduced || el.dataset.otState !== 'revealed') return;
        const now = performance.now();
        const prev = lastHover.get(el) ?? 0;
        if (now - prev < 1200) return;
        lastHover.set(el, now);
        runTypesetterResolve(el);
      });
    });
  }

  subscribeMotionState(state => {
    reduced = state.reduced;
    if (reduced) {
      root.classList.remove('ot-ready');
      revealAllImmediate();
    }
  });
}
