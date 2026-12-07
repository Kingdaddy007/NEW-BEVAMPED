import { createWebGLSurface } from '../utils/webgl-surface';
import type { MotionState } from '../utils/motion-contract';

const CAL_BASE_URL = 'https://cal.com/godswill-beloved-gjve7v/30min';
const WHATSAPP_BASE_URL = 'https://wa.me/2347038243754';

const ENGAGEMENT_MAP: Record<string, { value: string; label: string; starter: string }> = {
  portfolio: {
    value: 'portfolio',
    label: 'The Portfolio (Single page, 2-3 weeks)',
    starter: 'I would like to discuss The Portfolio for a focused body of work.',
  },
  showroom: {
    value: 'showroom',
    label: 'The Showroom (Multi-page flagship, 4-6 weeks)',
    starter: 'I would like to discuss The Showroom for a multi-page flagship website.',
  },
  retainer: {
    value: 'retainer',
    label: 'The Retainer (Ongoing partnership)',
    starter: 'I would like to discuss The Retainer for ongoing design and development support.',
  },
};

/**
 * Whisper-quiet Warm Paper Topographic Silk backdrop for /contact/.
 * Keeps reading & form controls crystal-clear while echoing the studio's
 * sculpted cotton-linen and antique-brass visual grammar.
 */
const CONTACT_PAPER_TOPO_FRAGMENT = `
  precision mediump float;
  varying vec2 uv;
  uniform vec2 uRes;
  uniform float uTime;
  uniform vec2 uPtr;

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
    float t = uTime * 0.08;

    vec3 linen   = vec3(0.929, 0.910, 0.871); // #ede8de
    vec3 ivory   = vec3(0.961, 0.941, 0.908);
    vec3 stone   = vec3(0.848, 0.798, 0.742);
    vec3 brass   = vec3(0.665, 0.502, 0.318);
    vec3 umber   = vec3(0.320, 0.244, 0.258);

    vec2 toPtr = q - ptr;
    float ptrDist = length(toPtr);
    float mag = exp(-ptrDist * ptrDist * 3.8);
    vec2 p = q - toPtr * mag * 0.08;

    vec2 flow = p * 1.45 + vec2(t * 0.16, -t * 0.12);
    float h1 = fbm(flow);
    float h2 = fbm(flow * 1.4 + vec2(h1 * 1.15, -t * 0.18));
    float elev = h1 * 0.55 + h2 * 0.45 + mag * 0.14;

    float majorWave = abs(fract(elev * 4.5 - 0.5) - 0.5);
    float majorLine = smoothstep(0.028, 0.004, majorWave);
    float minorWave = abs(fract(elev * 13.5 - 0.5) - 0.5);
    float minorLine = smoothstep(0.045, 0.007, minorWave);

    float pool = exp(-ptrDist * ptrDist * 2.2);
    vec3 col = mix(linen, ivory, smoothstep(-0.6, 0.7, -q.x * 0.35 + h1 * 0.55));
    col = mix(col, stone, smoothstep(0.35, 0.88, h2) * 0.24);

    // Subtle contours strongest around edges & left studio intro, calm under form panel
    float calmMask = 0.55 + 0.45 * smoothstep(0.45, -0.45, q.x);
    col = mix(col, umber, minorLine * 0.065 * calmMask);
    col = mix(col, brass, majorLine * (0.14 + pool * 0.12) * calmMask);

    float grain = (hash(gl_FragCoord.xy * 0.85 + fract(uTime * 0.02)) - 0.5) * 0.011;
    gl_FragColor = vec4(col + grain, 1.0);
  }
`;

export function initContactExperience(getState: () => MotionState): () => void {
  if (!document.body.classList.contains('contact-page')) return () => {};

  const cleanups: Array<() => void> = [];

  // ---------------------------------------------------------------------------
  // 1. Subtle Warm Paper Topographic Silk WebGL backdrop
  // ---------------------------------------------------------------------------
  const canvas = document.querySelector<HTMLCanvasElement>('[data-contact-topo-canvas]');
  const glSurface = canvas ? createWebGLSurface(canvas, CONTACT_PAPER_TOPO_FRAGMENT) : undefined;
  if (canvas && glSurface) {
    const uRes = glSurface.gl.getUniformLocation(glSurface.program, 'uRes');
    const uTime = glSurface.gl.getUniformLocation(glSurface.program, 'uTime');
    const uPtr = glSurface.gl.getUniformLocation(glSurface.program, 'uPtr');
    const startTime = performance.now();
    let visible = true;
    let rafId = 0;
    let tx = 0.32;
    let ty = 0.62;
    let px = 0.32;
    let py = 0.62;

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.round(r.width * dpr));
      const h = Math.max(1, Math.round(r.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        glSurface.gl.viewport(0, 0, w, h);
      }
    };

    const draw = (now: number) => {
      rafId = 0;
      const reduced = getState().reduced;
      const elapsed = reduced ? 0 : (now - startTime) * 0.001;
      px += (tx - px) * (reduced ? 1 : 0.07);
      py += (ty - py) * (reduced ? 1 : 0.07);
      resize();
      glSurface.gl.useProgram(glSurface.program);
      glSurface.gl.uniform2f(uRes, canvas.width, canvas.height);
      glSurface.gl.uniform1f(uTime, elapsed);
      glSurface.gl.uniform2f(uPtr, px, py);
      glSurface.gl.drawArrays(glSurface.gl.TRIANGLES, 0, 3);
      canvas.classList.add('ready');
      if (!reduced && visible) rafId = requestAnimationFrame(draw);
    };

    const kick = () => {
      if (!rafId) rafId = requestAnimationFrame(draw);
    };

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries.some((e) => e.isIntersecting);
        if (visible) kick();
      },
      { rootMargin: '15% 0px' },
    );
    io.observe(canvas);

    const onMove = (e: PointerEvent) => {
      if (getState().reduced || e.pointerType !== 'mouse') return;
      tx = Math.max(0.05, Math.min(0.95, e.clientX / Math.max(window.innerWidth, 1)));
      ty = Math.max(0.05, Math.min(0.95, 1 - e.clientY / Math.max(window.innerHeight, 1)));
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('resize', kick);
    kick();

    cleanups.push(() => {
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', kick);
      glSurface.dispose();
    });
  }

  // ---------------------------------------------------------------------------
  // 2. Two-Mode Switcher (Send a brief ↔ Book a 30-min call)
  // ---------------------------------------------------------------------------
  const panel = document.querySelector<HTMLElement>('[data-contact-panel]');
  const tabs = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-contact-tab]'));
  const briefPanel = document.getElementById('panel-brief');
  const callPanel = document.getElementById('panel-call');

  const setActiveTab = (mode: 'brief' | 'call', focusTab = false) => {
    tabs.forEach((tab) => {
      const active = tab.dataset.contactTab === mode;
      tab.setAttribute('aria-selected', String(active));
      tab.setAttribute('tabindex', active ? '0' : '-1');
      tab.classList.toggle('is-active', active);
      if (active && focusTab) tab.focus();
    });
    if (briefPanel) briefPanel.hidden = mode !== 'brief';
    if (callPanel) callPanel.hidden = mode !== 'call';
  };

  for (const tab of tabs) {
    const onTabClick = () => {
      const mode = tab.dataset.contactTab === 'call' ? 'call' : 'brief';
      setActiveTab(mode);
    };
    const onTabKeydown = (e: KeyboardEvent) => {
      const idx = tabs.indexOf(tab);
      if (idx < 0) return;
      let nextIdx = -1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        nextIdx = (idx + 1) % tabs.length;
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        nextIdx = (idx - 1 + tabs.length) % tabs.length;
      } else if (e.key === 'Home') {
        nextIdx = 0;
      } else if (e.key === 'End') {
        nextIdx = tabs.length - 1;
      }
      if (nextIdx >= 0) {
        e.preventDefault();
        const nextMode = tabs[nextIdx].dataset.contactTab === 'call' ? 'call' : 'brief';
        setActiveTab(nextMode, true);
      }
    };
    tab.addEventListener('click', onTabClick);
    tab.addEventListener('keydown', onTabKeydown);
    cleanups.push(() => {
      tab.removeEventListener('click', onTabClick);
      tab.removeEventListener('keydown', onTabKeydown);
    });
  }

  // Default to Book a call unless visitor clicked a specific ?engagement= brief link or ?mode=brief
  const params = new URLSearchParams(window.location.search);
  const hasEngagement = Boolean(params.get('engagement'));
  if (params.get('mode') === 'brief' || (hasEngagement && params.get('mode') !== 'call')) {
    setActiveTab('brief');
  } else {
    setActiveTab('call');
  }

  // ---------------------------------------------------------------------------
  // 3. Custom Architectural Dropdowns (Engagement + Budget range)
  // ---------------------------------------------------------------------------
  const selectRoots = Array.from(document.querySelectorAll<HTMLElement>('[data-bev-select]'));
  const selectControllers = new Map<string, (val: string) => void>();

  const closeAllSelects = (except?: HTMLElement) => {
    for (const root of selectRoots) {
      if (root === except) continue;
      const trigger = root.querySelector<HTMLButtonElement>('.bev-select__trigger');
      const menu = root.querySelector<HTMLElement>('.bev-select__menu');
      root.classList.remove('is-open');
      trigger?.setAttribute('aria-expanded', 'false');
      if (menu) menu.hidden = true;
    }
  };

  for (const root of selectRoots) {
    const key = root.dataset.bevSelect || '';
    const hiddenInput = root.querySelector<HTMLInputElement>('input[type="hidden"]');
    const trigger = root.querySelector<HTMLButtonElement>('.bev-select__trigger');
    const valueSpan = root.querySelector<HTMLElement>('[data-bev-value]');
    const menu = root.querySelector<HTMLElement>('.bev-select__menu');
    const options = Array.from(root.querySelectorAll<HTMLLIElement>('[role="option"]'));

    if (!hiddenInput || !trigger || !valueSpan || !menu || !options.length) continue;

    const chooseOption = (opt: HTMLLIElement, close = true) => {
      const val = opt.dataset.value ?? '';
      const label = opt.querySelector('strong')?.textContent?.trim() || opt.textContent?.trim() || '';
      hiddenInput.value = val;
      valueSpan.textContent = label;
      trigger.classList.toggle('has-selection', val.length > 0);
      options.forEach((item) => item.setAttribute('aria-selected', String(item === opt)));
      if (opt.id) {
        trigger.setAttribute('aria-activedescendant', opt.id);
      }
      if (!menu.hidden) {
        opt.scrollIntoView({ block: 'nearest' });
      }
      if (close) {
        root.classList.remove('is-open');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.removeAttribute('aria-activedescendant');
        menu.hidden = true;
      }
    };

    selectControllers.set(key, (val: string) => {
      const found = options.find((opt) => (opt.dataset.value ?? '') === val);
      if (found) chooseOption(found, false);
    });

    const toggleMenu = (force?: boolean) => {
      const isOpen = root.classList.contains('is-open');
      const next = typeof force === 'boolean' ? force : !isOpen;
      closeAllSelects(next ? root : undefined);
      root.classList.toggle('is-open', next);
      trigger.setAttribute('aria-expanded', String(next));
      menu.hidden = !next;
      if (next) {
        const selected = options.find((o) => o.getAttribute('aria-selected') === 'true') || options[0];
        if (selected.id) trigger.setAttribute('aria-activedescendant', selected.id);
        selected.scrollIntoView({ block: 'nearest' });
      } else {
        trigger.removeAttribute('aria-activedescendant');
      }
    };

    const onTriggerClick = () => toggleMenu();
    const onTriggerKeydown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        if (!root.classList.contains('is-open')) {
          toggleMenu(true);
          return;
        }
        const cur = options.findIndex((o) => o.getAttribute('aria-selected') === 'true');
        const nextIdx = e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? options.length - 1
            : e.key === 'ArrowDown'
              ? (cur + 1) % options.length
              : (cur - 1 + options.length) % options.length;
        chooseOption(options[nextIdx], false);
      } else if (e.key === 'Escape' || e.key === 'Tab') {
        toggleMenu(false);
      }
    };

    const onRootFocusOut = (e: FocusEvent) => {
      const nextTarget = e.relatedTarget as Node | null;
      if (!nextTarget || !root.contains(nextTarget)) {
        toggleMenu(false);
      }
    };

    trigger.addEventListener('click', onTriggerClick);
    trigger.addEventListener('keydown', onTriggerKeydown);
    root.addEventListener('focusout', onRootFocusOut);

    for (const opt of options) {
      const onOptClick = () => {
        chooseOption(opt, true);
        trigger.focus();
      };
      opt.addEventListener('click', onOptClick);
      cleanups.push(() => opt.removeEventListener('click', onOptClick));
    }

    cleanups.push(() => {
      trigger.removeEventListener('click', onTriggerClick);
      trigger.removeEventListener('keydown', onTriggerKeydown);
      root.removeEventListener('focusout', onRootFocusOut);
    });
  }

  const onDocClick = (e: MouseEvent) => {
    const target = e.target as Node | null;
    if (target && selectRoots.some((r) => r.contains(target))) return;
    closeAllSelects();
  };
  document.addEventListener('click', onDocClick);
  cleanups.push(() => document.removeEventListener('click', onDocClick));

  // ---------------------------------------------------------------------------
  // 4. Quick 2-Step Fit Diagnostic (for Book a 30-min call tab)
  // ---------------------------------------------------------------------------
  const diagState: { timeline: string; practice: string } = { timeline: '', practice: '' };
  const diagReadout = document.querySelector<HTMLElement>('[data-diag-readout]');
  const diagWhatsApp = document.querySelector<HTMLAnchorElement>('[data-diag-whatsapp]');
  const diagGroups = Array.from(document.querySelectorAll<HTMLElement>('[data-diag-group]'));

  const refreshDiagnostic = () => {
    const parts: string[] = [];
    if (diagState.timeline) parts.push(`Timeline: ${diagState.timeline}`);
    if (diagState.practice) parts.push(`Practice: ${diagState.practice}`);

    if (diagReadout) {
      if (diagState.timeline === 'Immediately') {
        diagReadout.innerHTML =
          '<p><strong>Fast-track ready:</strong> pick the earliest open slot in the in-page calendar below, or message WhatsApp directly for same-day coordination.</p>';
      } else if (diagState.timeline && diagState.practice) {
        diagReadout.innerHTML =
          `<p><strong>Context noted (${diagState.timeline} · ${diagState.practice}):</strong> your notes will carry straight into the 15-minute fit call booking below.</p>`;
      } else if (diagState.timeline || diagState.practice) {
        diagReadout.innerHTML =
          '<p>One more tap if you like — or jump straight into the live in-page calendar below whenever you’re ready.</p>';
      } else {
        diagReadout.innerHTML =
          '<p>We’ll review your current presence live on the call, identify the biggest perception gaps, and tell you plainly which scope fits.</p>';
      }
    }

    if (diagWhatsApp) {
      const msg = parts.length
        ? `Hello BEVAMPED, I'd like to discuss a website project (${parts.join(' · ')}).`
        : 'Hello BEVAMPED, I would like to discuss a website project.';
      diagWhatsApp.href = `${WHATSAPP_BASE_URL}?text=${encodeURIComponent(msg)}`;
    }
  };

  for (const group of diagGroups) {
    const kind = group.dataset.diagGroup as 'timeline' | 'practice';
    const pills = Array.from(group.querySelectorAll<HTMLButtonElement>('[data-diag-value]'));
    for (const pill of pills) {
      const onPillClick = () => {
        const val = pill.dataset.diagValue || '';
        const already = diagState[kind] === val;
        diagState[kind] = already ? '' : val;
        pills.forEach((p) => p.setAttribute('aria-pressed', String(p === pill && !already)));
        refreshDiagnostic();
      };
      pill.addEventListener('click', onPillClick);
      cleanups.push(() => pill.removeEventListener('click', onPillClick));
    }
  }

  // ---------------------------------------------------------------------------
  // 5. In-Page Cal.com Booking Overlay Modal (NEVER opens a new tab)
  // ---------------------------------------------------------------------------
  const modal = document.getElementById('cal-booking-modal');
  const calFrame = modal?.querySelector<HTMLIFrameElement>('[data-cal-frame]');
  const calStage = modal?.querySelector<HTMLElement>('[data-cal-stage]');
  const calLoading = modal?.querySelector<HTMLElement>('[data-cal-loading]');
  const calStatusText = modal?.querySelector<HTMLElement>('[data-cal-status]');
  const calDirectLinks = Array.from(modal?.querySelectorAll<HTMLAnchorElement>('[data-cal-direct], [data-cal-fallback]') ?? []);
  const calContext = modal?.querySelector<HTMLElement>('[data-cal-context]');
  const closeTriggers = Array.from(document.querySelectorAll<HTMLElement>('[data-close-cal]'));
  const openTriggers = Array.from(document.querySelectorAll<HTMLElement>('[data-open-cal]'));
  let lastFocused: HTMLElement | null = null;
  let loadedCalUrl = '';
  let calLoadTimer = 0;
  let calHideTimer = 0;
  let calStartedAt = 0;
  let calPostMessageSeen = false;

  const setLoadingState = (state: 'loading' | 'loaded' | 'failed') => {
    window.clearTimeout(calHideTimer);
    if (!calStage || !calLoading) return;
    if (state === 'loading') {
      calStage.classList.remove('is-loaded', 'is-failed');
      calLoading.hidden = false;
      calLoading.inert = false;
      if (calStatusText) calStatusText.textContent = 'Opening live studio calendar…';
    } else if (state === 'loaded') {
      calStage.classList.remove('is-failed');
      calStage.classList.add('is-loaded');
      calLoading.inert = true;
      calHideTimer = window.setTimeout(() => {
        if (calStage.classList.contains('is-loaded')) calLoading.hidden = true;
      }, getState().reduced ? 0 : 320);
    } else {
      calStage.classList.remove('is-loaded');
      calStage.classList.add('is-failed');
      calLoading.hidden = false;
      calLoading.inert = false;
      if (calStatusText) {
        calStatusText.textContent =
          'The embedded calendar did not load (it may be blocked by a browser extension or network filter). Use the direct link below to book your 15-minute call.';
      }
    }
  };

  const buildCalUrl = () => {
    const url = new URL(CAL_BASE_URL);
    url.searchParams.set('embed', 'true');
    url.searchParams.set('layout', 'month_view');
    url.searchParams.set('theme', 'dark');

    const eng = (document.getElementById('contact-engagement') as HTMLInputElement | null)?.value ?? '';
    const budget = (document.getElementById('contact-budget') as HTMLInputElement | null)?.value ?? '';
    const noteParts: string[] = [];
    if (diagState.timeline) noteParts.push(`Timeline: ${diagState.timeline}`);
    if (diagState.practice) noteParts.push(`Practice: ${diagState.practice}`);
    if (eng && ENGAGEMENT_MAP[eng]) noteParts.push(`Engagement: ${ENGAGEMENT_MAP[eng].label}`);
    if (budget) noteParts.push(`Budget: ${budget}`);

    if (noteParts.length) {
      url.searchParams.set('notes', noteParts.join(' | '));
    }
    return { href: url.toString(), summary: noteParts.join(' · ') };
  };

  const setBackgroundInert = (active: boolean) => {
    for (const child of Array.from(document.body.children)) {
      if (child === modal || !(child instanceof HTMLElement)) continue;
      if (active) {
        child.setAttribute('inert', '');
        child.setAttribute('aria-hidden', 'true');
      } else {
        child.removeAttribute('inert');
        child.removeAttribute('aria-hidden');
      }
    }
  };

  const getModalFocusable = () => {
    if (!modal) return [];
    return Array.from(
      modal.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], iframe, [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((el) => !el.hidden && !el.closest('[hidden]') && !el.closest('[inert]') && el.offsetParent !== null);
  };

  const closeCalModal = () => {
    if (!modal || modal.hidden) return;
    window.clearTimeout(calLoadTimer);
    modal.classList.remove('is-open');
    document.documentElement.classList.remove('cal-modal-open');
    setBackgroundInert(false);
    const finish = () => {
      if (!modal.classList.contains('is-open')) modal.hidden = true;
    };
    window.setTimeout(finish, getState().reduced ? 0 : 280);
    lastFocused?.focus();
    lastFocused = null;
  };

  const openCalModal = (sourceEl?: HTMLElement | null) => {
    if (!modal || !calFrame) return;
    closeAllSelects();
    lastFocused = sourceEl || (document.activeElement as HTMLElement | null);

    const { href, summary } = buildCalUrl();
    if (calContext) {
      calContext.textContent = summary;
      calContext.hidden = !summary;
    }

    const directUrl = new URL(CAL_BASE_URL);
    if (summary) directUrl.searchParams.set('notes', summary);
    for (const a of calDirectLinks) a.href = directUrl.toString();

    if (loadedCalUrl !== href || calStage?.classList.contains('is-failed')) {
      window.clearTimeout(calLoadTimer);
      setLoadingState('loading');
      calStartedAt = performance.now();
      calPostMessageSeen = false;
      calFrame.src = href;
      loadedCalUrl = href;
      calLoadTimer = window.setTimeout(() => {
        if (modal && !modal.hidden && !calStage?.classList.contains('is-loaded')) {
          setLoadingState('failed');
        }
      }, 9000);
    }

    modal.hidden = false;
    setBackgroundInert(true);
    document.documentElement.classList.add('cal-modal-open');
    requestAnimationFrame(() => {
      modal.classList.add('is-open');
      modal.querySelector<HTMLButtonElement>('.cal-overlay__close')?.focus();
    });
  };

  if (calFrame) {
    let postLoadGrace = 0;
    const onCalMessage = (e: MessageEvent) => {
      if (typeof e.origin === 'string' && /^https:\/\/([a-z0-9-]+\.)?cal\.com$/i.test(e.origin)) {
        calPostMessageSeen = true;
        window.clearTimeout(calLoadTimer);
        window.clearTimeout(postLoadGrace);
        setLoadingState('loaded');
      }
    };
    const onLoad = () => {
      if (!calFrame.getAttribute('src')) return;
      if (calPostMessageSeen) {
        window.clearTimeout(calLoadTimer);
        setLoadingState('loaded');
        return;
      }
      // Cal.com embed always posts __iframeReady from https://cal.com once mounted.
      // If iframe 'load' fires without a Cal.com handshake (e.g. blocked / chrome-error://),
      // give a short grace period for hydration before surfacing the failure fallback.
      window.clearTimeout(postLoadGrace);
      const elapsed = performance.now() - calStartedAt;
      postLoadGrace = window.setTimeout(() => {
        if (!calPostMessageSeen && modal && !modal.hidden && !calStage?.classList.contains('is-loaded')) {
          window.clearTimeout(calLoadTimer);
          setLoadingState('failed');
        }
      }, elapsed < 400 ? 1200 : 3500);
    };
    const onError = () => {
      window.clearTimeout(calLoadTimer);
      window.clearTimeout(postLoadGrace);
      setLoadingState('failed');
    };
    window.addEventListener('message', onCalMessage);
    calFrame.addEventListener('load', onLoad);
    calFrame.addEventListener('error', onError);
    cleanups.push(() => {
      window.clearTimeout(calLoadTimer);
      window.clearTimeout(calHideTimer);
      window.clearTimeout(postLoadGrace);
      window.removeEventListener('message', onCalMessage);
      calFrame.removeEventListener('load', onLoad);
      calFrame.removeEventListener('error', onError);
    });
  }

  for (const trigger of openTriggers) {
    const onOpen = (e: Event) => {
      e.preventDefault();
      openCalModal(trigger);
    };
    trigger.addEventListener('click', onOpen);
    cleanups.push(() => trigger.removeEventListener('click', onOpen));
  }

  for (const closer of closeTriggers) {
    closer.addEventListener('click', closeCalModal);
    cleanups.push(() => closer.removeEventListener('click', closeCalModal));
  }

  const onKeydown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      if (modal && !modal.hidden) {
        e.preventDefault();
        closeCalModal();
      } else {
        closeAllSelects();
      }
      return;
    }

    if (e.key === 'Tab' && modal && !modal.hidden) {
      const focusable = getModalFocusable();
      if (!focusable.length) {
        e.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement as HTMLElement | null;

      if (e.shiftKey) {
        if (!active || active === first || !modal.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (!active || active === last || !modal.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    }
  };
  window.addEventListener('keydown', onKeydown);
  cleanups.push(() => {
    setBackgroundInert(false);
    window.removeEventListener('keydown', onKeydown);
  });

  // ---------------------------------------------------------------------------
  // 6. Illuminated Focus Light + Brief Form Validation & Mailto Draft
  // ---------------------------------------------------------------------------
  const form = document.querySelector<HTMLFormElement>('.ed-contact-form');
  if (form && panel) {
    const nameInput = form.querySelector<HTMLInputElement>('#contact-name');
    const emailInput = form.querySelector<HTMLInputElement>('#contact-email');
    const engagementInput = form.querySelector<HTMLInputElement>('#contact-engagement');
    const budgetInput = form.querySelector<HTMLInputElement>('#contact-budget');
    const siteInput = form.querySelector<HTMLInputElement>('#contact-site');
    const projectInput = form.querySelector<HTMLTextAreaElement>('#contact-project');
    const statusEl = form.querySelector<HTMLElement>('[role="status"]');

    const setPanelLight = (target: HTMLElement) => {
      if (getState().reduced) return;
      const panelRect = panel.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      if (panelRect.height <= 0) return;
      const relY = ((targetRect.top - panelRect.top + targetRect.height / 2) / panelRect.height) * 100;
      panel.style.setProperty('--form-light-y', `${Math.max(10, Math.min(90, relY)).toFixed(1)}%`);
      panel.style.setProperty('--form-light-opacity', '1');
    };

    const onFocusIn = (event: FocusEvent) => {
      const field = event.target as HTMLElement | null;
      if (field && field.matches('input, textarea, button')) setPanelLight(field);
    };
    const onFocusOut = () => {
      if (!panel.matches(':focus-within')) panel.style.setProperty('--form-light-opacity', '0.62');
    };
    panel.addEventListener('focusin', onFocusIn);
    panel.addEventListener('focusout', onFocusOut);
    cleanups.push(() => {
      panel.removeEventListener('focusin', onFocusIn);
      panel.removeEventListener('focusout', onFocusOut);
    });

    // Clean ?engagement= query prefill
    const queryEngagement = params.get('engagement')?.toLowerCase() ?? '';
    const matched = ENGAGEMENT_MAP[queryEngagement];
    if (matched) {
      selectControllers.get('engagement')?.(matched.value);
      if (projectInput && !projectInput.value.trim()) {
        projectInput.value = `${matched.starter} `;
      }
    }

    const setFieldError = (input: HTMLElement | null, errorId: string, message: string) => {
      const errEl = document.getElementById(errorId);
      if (errEl) errEl.textContent = message;
      if (input) {
        if (message) input.setAttribute('aria-invalid', 'true');
        else input.removeAttribute('aria-invalid');
      }
    };

    const clearOnInput = (input: HTMLElement | null, errorId: string) => {
      if (!input) return;
      const fn = () => {
        if (input.getAttribute('aria-invalid') === 'true') setFieldError(input, errorId, '');
      };
      input.addEventListener('input', fn);
      cleanups.push(() => input.removeEventListener('input', fn));
    };

    clearOnInput(nameInput, 'error-contact-name');
    clearOnInput(emailInput, 'error-contact-email');
    clearOnInput(siteInput, 'error-contact-site');
    clearOnInput(projectInput, 'error-contact-project');

    const onSubmit = (event: SubmitEvent) => {
      event.preventDefault();

      const name = (nameInput?.value ?? '').trim();
      const email = (emailInput?.value ?? '').trim();
      const rawSite = (siteInput?.value ?? '').trim();
      const project = (projectInput?.value ?? '').trim();
      const engagementKey = engagementInput?.value ?? '';
      const engagementLabel = ENGAGEMENT_MAP[engagementKey]?.label ?? '';
      const budgetLabel = (budgetInput?.value ?? '').trim();

      let firstInvalid: HTMLElement | null = null;
      const errors: string[] = [];

      if (!name) {
        setFieldError(nameInput, 'error-contact-name', 'Please enter your name so we know who we are replying to.');
        errors.push('name');
        firstInvalid ??= nameInput;
      } else {
        setFieldError(nameInput, 'error-contact-name', '');
      }

      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
      if (!email) {
        setFieldError(emailInput, 'error-contact-email', 'Please enter your email address.');
        errors.push('email');
        firstInvalid ??= emailInput;
      } else if (!emailPattern.test(email)) {
        setFieldError(emailInput, 'error-contact-email', 'Please enter a valid email address (for example, name@studio.com).');
        errors.push('email');
        firstInvalid ??= emailInput;
      } else {
        setFieldError(emailInput, 'error-contact-email', '');
      }

      let normalizedSite = '';
      if (rawSite) {
        const candidate = /^https?:\/\//i.test(rawSite) ? rawSite : `https://${rawSite}`;
        try {
          const parsed = new URL(candidate);
          if (!parsed.hostname.includes('.')) throw new Error('Invalid host');
          normalizedSite = parsed.toString();
          setFieldError(siteInput, 'error-contact-site', '');
        } catch {
          setFieldError(siteInput, 'error-contact-site', 'Please enter a valid website URL (or leave this field blank).');
          errors.push('website');
          firstInvalid ??= siteInput;
        }
      } else {
        setFieldError(siteInput, 'error-contact-site', '');
      }

      if (project.length < 10) {
        setFieldError(projectInput, 'error-contact-project', 'Please share a short note about what you are building (at least a few words).');
        errors.push('project note');
        firstInvalid ??= projectInput;
      } else {
        setFieldError(projectInput, 'error-contact-project', '');
      }

      if (errors.length > 0) {
        if (statusEl) {
          statusEl.dataset.tone = 'error';
          statusEl.textContent = `Please check the highlighted ${errors.join(', ')} before opening your email draft. Your entries have been kept.`;
        }
        firstInvalid?.focus();
        if (firstInvalid) setPanelLight(firstInvalid);
        return;
      }

      const subject = engagementLabel
        ? `BEVAMPED enquiry (${engagementLabel.split(' (')[0]}) — ${name}`
        : `BEVAMPED project enquiry — ${name}`;

      const lines = ['Hello BEVAMPED,', '', project, '', `Name: ${name}`, `Email: ${email}`];
      if (engagementLabel) lines.push(`Engagement: ${engagementLabel}`);
      if (budgetLabel) lines.push(`Estimated budget: ${budgetLabel}`);
      if (normalizedSite) lines.push(`Current website: ${normalizedSite}`);

      const mailtoUrl =
        'mailto:hello@bevamped.studio?subject=' +
        encodeURIComponent(subject) +
        '&body=' +
        encodeURIComponent(lines.join('\n'));

      form.dataset.lastMailto = mailtoUrl;

      if (statusEl) {
        statusEl.dataset.tone = 'ready';
        statusEl.textContent = '';

        const summary = document.createElement('p');
        summary.textContent =
          'Your pre-filled email draft is ready to open in your email app. Nothing was sent automatically — review and send it from your mail app, or use the direct draft link below.';
        statusEl.appendChild(summary);

        const directLink = document.createElement('a');
        directLink.className = 'draft-direct-link';
        directLink.href = mailtoUrl;
        directLink.textContent = 'Open email draft to hello@bevamped.studio';
        statusEl.appendChild(directLink);
      }

      const launcher = document.createElement('a');
      launcher.href = mailtoUrl;
      launcher.style.display = 'none';
      document.body.appendChild(launcher);
      launcher.click();
      launcher.remove();
    };

    form.addEventListener('submit', onSubmit);
    cleanups.push(() => form.removeEventListener('submit', onSubmit));
  }

  return () => {
    for (const fn of cleanups) fn();
  };
}
