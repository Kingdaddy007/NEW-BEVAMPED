/**
 * Contained kinetic typography turns:
 * - Menu destinations (`.nav-title`): smooth per-letter staggered vertical wave turn
 *   with safe descender buffers (zero stray 'p' or clipped glyphs on Approach, etc.).
 * - Buttons & CTAs (`.enquire-label`, `.optic-btn > span`, etc.): clean whole-label turn.
 * All duplicate echo glyphs are aria-hidden so assistive tech reads every label once.
 */
export function mountActionMotion() {
  document.querySelectorAll<HTMLElement>('.ed-cta').forEach((link) => {
    const text = [...link.childNodes].find(
      (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
    );
    if (!text) return;
    const label = document.createElement('span');
    label.className = 'action-label';
    label.textContent = text.textContent;
    text.replaceWith(label);
  });

  // Per-character wave turn for Menu destination titles
  document.querySelectorAll<HTMLElement>('.nav-title').forEach((title) => {
    if (title.dataset.waveMounted) return;
    const raw = (title.textContent || '').trim();
    if (!raw) return;
    title.dataset.waveMounted = 'true';
    title.setAttribute('aria-label', raw);
    const parentLink = title.closest('a[href]');
    if (parentLink && !parentLink.getAttribute('aria-label')) {
      parentLink.setAttribute('aria-label', raw);
    }
    title.classList.add('wave-turn');

    const frag = document.createDocumentFragment();
    Array.from(raw).forEach((ch, idx) => {
      const slot = document.createElement('span');
      slot.className = 'wave-slot';
      slot.setAttribute('aria-hidden', 'true');
      slot.style.setProperty('--ci', String(idx));

      const cur = document.createElement('span');
      cur.className = 'wave-cur';
      cur.textContent = ch === ' ' ? '\u00A0' : ch;

      const echo = document.createElement('span');
      echo.className = 'wave-echo';
      echo.textContent = ch === ' ' ? '\u00A0' : ch;

      slot.append(cur, echo);
      frag.append(slot);
    });
    title.replaceChildren(frag);
  });

  // Whole-label vertical roll for CTAs and buttons
  document
    .querySelectorAll<HTMLElement>(
      '.enquire-label, .optic-btn > span, .studio-footer__cta > span, .action-label',
    )
    .forEach((label) => {
      if (label.querySelector('.action-current')) return;
      const current = document.createElement('span');
      current.className = 'action-current';
      current.textContent = label.textContent;
      const echo = current.cloneNode(true) as HTMLElement;
      echo.className = 'action-echo';
      echo.setAttribute('aria-hidden', 'true');
      label.classList.add('action-turn');
      label.replaceChildren(current, echo);
    });
}
