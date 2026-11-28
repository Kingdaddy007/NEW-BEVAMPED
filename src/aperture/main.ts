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
mountQuestionLight();
mountInstrument(document.querySelector<HTMLElement>('.instrument')!);
mountPreviews(document.querySelector('.prints')!, reducedMotion);
mountScenes();
mountLight(document.querySelector('.field')!, document.querySelector('.hero')!, reducedMotion);
mountStudioLight(document.querySelector('.point')!, reducedMotion);
