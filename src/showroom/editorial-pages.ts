import './editorial-pages.css';
import {
  getMotionState,
  plateauPhase,
  subscribeMotionState,
  type MotionState,
} from '../utils/motion-contract';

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

function isMotionReduced(state?: MotionState): boolean {
  return (state ?? getMotionState()).reduced;
}

/**
 * Reusable Tactile FAQ controller (T16) — exported so Home can mount the exact
 * same accessible disclosure behavior in Phase 3.
 *
 * - Mouse, touch, and keyboard accessible (button + aria-expanded + aria-controls)
 * - Subtle light deformation tracking pointer/focus without moving answer text
 * - Rapid-toggle safe: state updates synchronously with zero stuck animations
 * - Respects prefers-reduced-motion and dataset.motion === 'paused'
 */
export function initTactileFaq(root: ParentNode = document): () => void {
  const containers = Array.from(root.querySelectorAll<HTMLElement>('[data-tactile-faq]'));
  if (!containers.length) return () => {};

  const cleanups: Array<() => void> = [];
  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;

  for (const container of containers) {
    if (container.dataset.faqMounted === 'true') continue;
    container.dataset.faqMounted = 'true';
    container.dataset.faqReady = 'true';

    const items = Array.from(container.querySelectorAll<HTMLElement>('.faq-item'));

    for (const item of items) {
      const trigger = item.querySelector<HTMLButtonElement>('.faq-trigger');
      const panelId = trigger?.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : item.querySelector<HTMLElement>('.faq-panel');
      if (!trigger || !panel) continue;

      let hideTimer = 0;

      const setOpen = (open: boolean, immediate = false) => {
        window.clearTimeout(hideTimer);
        hideTimer = 0;

        trigger.setAttribute('aria-expanded', String(open));
        item.dataset.open = String(open);

        if (open) {
          panel.hidden = false;
          // Force frame flush so grid-template-rows animates cleanly from 0fr -> 1fr
          if (!immediate && !isMotionReduced()) {
            void panel.offsetHeight;
          }
          return;
        }

        if (immediate || isMotionReduced()) {
          panel.hidden = true;
        } else {
          hideTimer = window.setTimeout(() => {
            hideTimer = 0;
            if (item.dataset.open !== 'true') {
              panel.hidden = true;
            }
          }, 380);
        }
      };

      // Start closed cleanly on JS hydration (remains readable without JS)
      const initialOpen = item.dataset.open === 'true';
      setOpen(initialOpen, true);

      const onClick = () => {
        const nextOpen = trigger.getAttribute('aria-expanded') !== 'true';
        setOpen(nextOpen);
      };

      const onFocus = () => {
        item.style.setProperty('--question-x', '28%');
      };

      const onPointerMove = (event: PointerEvent) => {
        if (!canHover || isMotionReduced() || event.pointerType !== 'mouse') return;
        const rect = item.getBoundingClientRect();
        if (rect.width <= 0) return;
        const pct = Math.max(10, Math.min(90, ((event.clientX - rect.left) / rect.width) * 100));
        item.style.setProperty('--question-x', `${pct.toFixed(1)}%`);
      };

      trigger.addEventListener('click', onClick);
      trigger.addEventListener('focus', onFocus);
      item.addEventListener('pointermove', onPointerMove, { passive: true });

      cleanups.push(() => {
        window.clearTimeout(hideTimer);
        trigger.removeEventListener('click', onClick);
        trigger.removeEventListener('focus', onFocus);
        item.removeEventListener('pointermove', onPointerMove);
      });
    }
  }

  return () => {
    for (const fn of cleanups) fn();
  };
}

/**
 * Scroll-driven scenes with plateau reading holds (T11, T14, T15).
 * Pauses cleanly in reduced motion and dataset.motion === 'paused'.
 */
function initScrollScenes(getState: () => MotionState) {
  const scenes = Array.from(document.querySelectorAll<HTMLElement>('[data-scene]'));
  if (!scenes.length) return () => {};

  const visible = new Set<HTMLElement>();
  let rafId = 0;

  const setStatic = () => {
    for (const scene of scenes) {
      scene.style.setProperty('--scene', '0.5');
      scene.style.setProperty('--scene-signed', '0');
      scene.style.setProperty('--scene-settled', '1');
    }
  };

  const render = () => {
    rafId = 0;
    if (getState().reduced) {
      setStatic();
      return;
    }

    const vh = window.innerHeight || 900;
    for (const scene of visible) {
      const bounds = scene.getBoundingClientRect();
      const raw = Math.max(0, Math.min(1, (vh - bounds.top) / (vh + bounds.height)));
      const phase = plateauPhase(raw, 0.3, 0.7);
      scene.style.setProperty('--scene', raw.toFixed(3));
      scene.style.setProperty('--scene-signed', phase.signed.toFixed(3));
      scene.style.setProperty('--scene-settled', phase.settled.toFixed(3));
    }
  };

  const schedule = () => {
    if (!rafId) rafId = requestAnimationFrame(render);
  };

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const el = entry.target as HTMLElement;
        if (entry.isIntersecting) visible.add(el);
        else visible.delete(el);
      }
      schedule();
    },
    { rootMargin: '10% 0px 10% 0px' },
  );

  scenes.forEach((scene) => observer.observe(scene));
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);

  return (state?: MotionState) => {
    if (state?.reduced) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      setStatic();
    } else {
      schedule();
    }
  };
}

/**
 * Autonomous warm ambient light drift + gentle fine-pointer surface reflection.
 * Stops RAF completely when dataset.motion === 'paused' or OS reduced motion.
 */
function initAtmosphericLight(getState: () => MotionState) {
  const surfaces = Array.from(document.querySelectorAll<HTMLElement>('.light-surface'));
  const driftLayers = Array.from(document.querySelectorAll<HTMLElement>('.focus-glass, .about-glass'));
  const ctas = Array.from(document.querySelectorAll<HTMLElement>('.ed-cta'));
  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;

  const pointerOwned = new WeakSet<HTMLElement>();

  if (canHover) {
    for (const surface of surfaces) {
      surface.addEventListener(
        'pointermove',
        (event) => {
          if (getState().reduced || event.pointerType !== 'mouse') return;
          const rect = surface.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) return;
          pointerOwned.add(surface);
          const x = Math.max(8, Math.min(92, ((event.clientX - rect.left) / rect.width) * 100));
          const y = Math.max(8, Math.min(92, ((event.clientY - rect.top) / rect.height) * 100));
          surface.style.setProperty('--light-x', `${x.toFixed(1)}%`);
          surface.style.setProperty('--light-y', `${y.toFixed(1)}%`);
        },
        { passive: true },
      );
      surface.addEventListener('pointerleave', () => {
        pointerOwned.delete(surface);
      });
    }

    for (const cta of ctas) {
      cta.addEventListener(
        'pointermove',
        (event) => {
          if (getState().reduced || event.pointerType !== 'mouse') return;
          const rect = cta.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) return;
          const x = ((event.clientX - rect.left) / rect.width) * 100;
          const y = ((event.clientY - rect.top) / rect.height) * 100;
          cta.style.setProperty('--cta-x', `${x.toFixed(1)}%`);
          cta.style.setProperty('--cta-y', `${y.toFixed(1)}%`);
        },
        { passive: true },
      );
    }
  }

  let rafId = 0;
  let lastNow = 0;
  let phase = 0;

  const resetStatic = () => {
    for (const surface of surfaces) {
      surface.style.setProperty('--light-x', '66%');
      surface.style.setProperty('--light-y', '30%');
    }
    for (const layer of driftLayers) {
      layer.style.setProperty('--drift-x', '0px');
      layer.style.setProperty('--drift-y', '0px');
    }
  };

  const tick = (now: number) => {
    if (getState().reduced || document.hidden) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(tick);
    if (now - lastNow < 42) return;
    const dt = lastNow ? Math.min(80, now - lastNow) : 16;
    lastNow = now;
    phase += dt * 0.00042;

    const driftX = Math.sin(phase) * 10;
    const driftY = Math.cos(phase * 0.78) * 8;
    for (const layer of driftLayers) {
      layer.style.setProperty('--drift-x', `${driftX.toFixed(1)}px`);
      layer.style.setProperty('--drift-y', `${driftY.toFixed(1)}px`);
    }

    const lx = 64 + Math.sin(phase * 0.85) * 11;
    const ly = 30 + Math.cos(phase * 0.65) * 9;
    for (const surface of surfaces) {
      if (pointerOwned.has(surface)) continue;
      surface.style.setProperty('--light-x', `${lx.toFixed(1)}%`);
      surface.style.setProperty('--light-y', `${ly.toFixed(1)}%`);
    }
  };

  const sync = () => {
    if (getState().reduced || document.hidden) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (getState().reduced) resetStatic();
      return;
    }
    if (!rafId) {
      lastNow = 0;
      rafId = requestAnimationFrame(tick);
    }
  };

  document.addEventListener('visibilitychange', sync);
  return sync;
}

/**
 * Contact Page illuminated writing surface + real validation + honest mailto draft (T17).
 */
function initContactForm(getState: () => MotionState) {
  const form = document.querySelector<HTMLFormElement>('.ed-contact-form');
  if (!form) return;

  const nameInput = form.querySelector<HTMLInputElement>('#contact-name');
  const emailInput = form.querySelector<HTMLInputElement>('#contact-email');
  const engagementSelect = form.querySelector<HTMLSelectElement>('#contact-engagement');
  const siteInput = form.querySelector<HTMLInputElement>('#contact-site');
  const projectInput = form.querySelector<HTMLTextAreaElement>('#contact-project');
  const statusEl = form.querySelector<HTMLElement>('[role="status"]');

  const setFormLight = (target: HTMLElement) => {
    if (getState().reduced) return;
    const formRect = form.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    if (formRect.height <= 0) return;
    const relY = ((targetRect.top - formRect.top + targetRect.height / 2) / formRect.height) * 100;
    const clamped = Math.max(12, Math.min(88, relY));
    form.style.setProperty('--form-light-y', `${clamped.toFixed(1)}%`);
    form.style.setProperty('--form-light-opacity', '1');
  };

  form.addEventListener('focusin', (event) => {
    const field = event.target as HTMLElement | null;
    if (field && field.matches('input, select, textarea, button')) {
      setFormLight(field);
    }
  });

  form.addEventListener('focusout', () => {
    if (!form.matches(':focus-within')) {
      form.style.setProperty('--form-light-opacity', '0.65');
    }
  });

  // Clean ?engagement= query prefill
  const queryEngagement = new URLSearchParams(window.location.search).get('engagement')?.toLowerCase() ?? '';
  const matched = ENGAGEMENT_MAP[queryEngagement];
  if (matched) {
    if (engagementSelect) engagementSelect.value = matched.value;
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

  const clearFieldOnInput = (input: HTMLElement | null, errorId: string) => {
    input?.addEventListener('input', () => {
      if (input.getAttribute('aria-invalid') === 'true') {
        setFieldError(input, errorId, '');
      }
    });
  };

  clearFieldOnInput(nameInput, 'error-contact-name');
  clearFieldOnInput(emailInput, 'error-contact-email');
  clearFieldOnInput(siteInput, 'error-contact-site');
  clearFieldOnInput(projectInput, 'error-contact-project');

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const name = (nameInput?.value ?? '').trim();
    const email = (emailInput?.value ?? '').trim();
    const rawSite = (siteInput?.value ?? '').trim();
    const project = (projectInput?.value ?? '').trim();
    const engagementKey = engagementSelect?.value ?? '';
    const engagementLabel = ENGAGEMENT_MAP[engagementKey]?.label ?? '';

    let firstInvalid: HTMLElement | null = null;
    const errors: string[] = [];

    if (!name) {
      const msg = 'Please enter your name so we know who we are replying to.';
      setFieldError(nameInput, 'error-contact-name', msg);
      errors.push('name');
      firstInvalid ??= nameInput;
    } else {
      setFieldError(nameInput, 'error-contact-name', '');
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!email) {
      const msg = 'Please enter your email address.';
      setFieldError(emailInput, 'error-contact-email', msg);
      errors.push('email');
      firstInvalid ??= emailInput;
    } else if (!emailPattern.test(email)) {
      const msg = 'Please enter a valid email address (for example, name@studio.com).';
      setFieldError(emailInput, 'error-contact-email', msg);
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
        const msg = 'Please enter a valid website URL (or leave this field blank).';
        setFieldError(siteInput, 'error-contact-site', msg);
        errors.push('website');
        firstInvalid ??= siteInput;
      }
    } else {
      setFieldError(siteInput, 'error-contact-site', '');
    }

    if (project.length < 10) {
      const msg = 'Please share a short note about what you are building (at least a few words).';
      setFieldError(projectInput, 'error-contact-project', msg);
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
      if (firstInvalid) setFormLight(firstInvalid);
      return;
    }

    const subject = engagementLabel
      ? `BEVAMPED enquiry (${engagementLabel.split(' (')[0]}) — ${name}`
      : `BEVAMPED project enquiry — ${name}`;

    const lines = [
      'Hello BEVAMPED,',
      '',
      project,
      '',
      `Name: ${name}`,
      `Email: ${email}`,
    ];
    if (engagementLabel) lines.push(`Engagement: ${engagementLabel}`);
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

    // Trigger the email client cleanly via synthetic anchor click
    const launcher = document.createElement('a');
    launcher.href = mailtoUrl;
    launcher.style.display = 'none';
    document.body.appendChild(launcher);
    launcher.click();
    launcher.remove();
  });
}

// Boot all editorial page behaviors under the shared motion contract
function mountEditorialPages() {
  let currentMotion: MotionState = getMotionState();
  const getState = () => currentMotion;

  const syncScenes = initScrollScenes(getState);
  const syncLight = initAtmosphericLight(getState);
  initTactileFaq(document);
  initContactForm(getState);

  subscribeMotionState((state) => {
    currentMotion = state;
    syncScenes(state);
    syncLight();
  });
}

mountEditorialPages();
