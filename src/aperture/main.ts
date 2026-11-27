import { mountLight } from './light';
import { mountStudioLight } from './studio-light';
import { mountPreviews } from './previews';
import { mountScenes } from './scenes';
import { mountInstrument } from '../showroom/instrument';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;

function mountArrival() {
  if (!root.classList.contains('arrival')) return;

  const interruption = new AbortController();
  function finishArrival() {
    root.classList.remove('arrival');
    interruption.abort();
  }

  for (const event of ['wheel', 'touchstart', 'keydown', 'pointerdown']) {
    window.addEventListener(event, finishArrival, { passive: true, signal: interruption.signal });
  }

  reducedMotion.addEventListener('change', finishArrival, { signal: interruption.signal });
  window.setTimeout(finishArrival, 4200);
}

function mountMasthead() {
  const mast = document.querySelector<HTMLElement>('.mast')!;
  const menu = mast.querySelector<HTMLButtonElement>('.menu-toggle')!;
  const nav = mast.querySelector<HTMLElement>('.main-nav')!;
  const compact = matchMedia('(max-width: 800px)');

  function setMenu(open: boolean) {
    mast.classList.toggle('menu-open', open);
    menu.setAttribute('aria-expanded', String(open));
  }

  function dock() {
    mast.classList.toggle('docked', window.scrollY > 30);
  }

  menu.hidden = false;
  mast.classList.add('menu-ready');
  menu.addEventListener('click', () => setMenu(!mast.classList.contains('menu-open')));
  nav.addEventListener('click', (event) => {
    if ((event.target as Element).closest('a')) setMenu(false);
  });
  mast.querySelector('.enquire')!.addEventListener('click', () => setMenu(false));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && mast.classList.contains('menu-open')) {
      setMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('pointerdown', (event) => {
    if (mast.classList.contains('menu-open') && !mast.contains(event.target as Node)) setMenu(false);
  });
  compact.addEventListener('change', () => setMenu(false));
  window.addEventListener('scroll', dock, { passive: true });
  dock();
}

function mountQuestionLight() {
  const answers = document.querySelector<HTMLElement>('.answers')!;
  let selected: HTMLElement | null = null;

  function follow(row: HTMLElement | null) {
    selected = row;
    answers.classList.toggle('is-tracking', Boolean(row));
    if (!row) return;

    const bounds = row.getBoundingClientRect();
    answers.style.setProperty('--answer-offset', (bounds.top - answers.getBoundingClientRect().top) + 'px');
    answers.style.setProperty('--answer-height', bounds.height + 'px');
  }

  function focusedRow() {
    const focus = document.activeElement?.closest<HTMLElement>('summary:focus-visible');
    return focus && answers.contains(focus) ? focus : null;
  }

  answers.addEventListener('pointerover', (event) => {
    if (event.pointerType !== 'mouse') return;
    const row = (event.target as Element).closest<HTMLElement>('summary');
    if (row !== selected) follow(row);
  });
  answers.addEventListener('pointerleave', () => follow(focusedRow()));
  answers.addEventListener('focusin', () => follow(focusedRow()));
  answers.addEventListener('focusout', (event) => {
    if (!answers.contains(event.relatedTarget as Node | null)) follow(null);
  });
  new ResizeObserver(() => { if (selected) follow(selected); }).observe(answers);
}

mountArrival();
mountMasthead();
mountQuestionLight();
mountInstrument(document.querySelector<HTMLElement>('.instrument')!);
mountPreviews(document.querySelector('.prints')!, reducedMotion);
mountScenes();
mountLight(document.querySelector('.field')!, document.querySelector('.hero')!, reducedMotion);
mountStudioLight(document.querySelector('.point')!, reducedMotion);
