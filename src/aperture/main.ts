import './one-link.css';
import { mountMaterialFields } from '../utils/material-field';
import { mountLight, mountTopographicBand } from './light';
import { mountStudioLight } from './studio-light';
import { mountPreviews } from './previews';
import { mountScenes } from './scenes';
import { mountOneLink } from './one-link';
import { mountInstrument } from '../showroom/instrument';
import {
  isMotionReduced,
  mountPointerLight,
  subscribeMotionState,
  syncInitialMotionPreference,
} from '../utils/motion-contract';

syncInitialMotionPreference();

const root = document.documentElement;

function mountArrival() {
  if (!root.classList.contains('arrival')) return;

  const interruption = new AbortController();
  let unsubscribe: (() => void) | undefined;

  function finishArrival() {
    root.classList.remove('arrival');
    interruption.abort();
    unsubscribe?.();
  }

  for (const event of ['wheel', 'touchstart', 'keydown', 'pointerdown']) {
    window.addEventListener(event, finishArrival, { passive: true, signal: interruption.signal });
  }

  unsubscribe = subscribeMotionState(state => {
    if (state.reduced) finishArrival();
  });
  window.setTimeout(finishArrival, 2000);
}

/**
 * T16 — Tactile FAQ interaction on Home:
 * Tracks pointer X for localized light deformation along the active question,
 * highlights hovered, keyboard-focused, or expanded rows identically,
 * and leaves open answers completely still for reading.
 */
function mountQuestionLight() {
  const answers = document.querySelector<HTMLElement>('.answers');
  if (!answers) return;
  let selected: HTMLElement | null = null;
  let reduced = isMotionReduced();

  subscribeMotionState(state => {
    reduced = state.reduced;
    if (reduced) answers.classList.remove('is-tracking');
  });

  function follow(row: HTMLElement | null) {
    selected = row;
    answers!.classList.toggle('is-tracking', Boolean(row) && !reduced);
    if (!row) return;

    const bounds = row.getBoundingClientRect();
    answers!.style.setProperty(
      '--answer-offset',
      `${(bounds.top - answers!.getBoundingClientRect().top).toFixed(1)}px`,
    );
    answers!.style.setProperty('--answer-height', `${bounds.height.toFixed(1)}px`);
  }

  function focusedRow() {
    const focus = document.activeElement?.closest<HTMLElement>('summary:focus-visible');
    return focus && answers!.contains(focus) ? focus : null;
  }

  answers.addEventListener('pointerover', event => {
    if (event.pointerType !== 'mouse' || reduced) return;
    const row = (event.target as Element).closest<HTMLElement>('summary');
    if (row !== selected) follow(row);
  });

  answers.addEventListener(
    'pointermove',
    event => {
      if (event.pointerType !== 'mouse' || reduced) return;
      const details = (event.target as Element).closest<HTMLElement>('details');
      if (!details) return;
      const rect = details.getBoundingClientRect();
      if (rect.width > 0) {
        details.style.setProperty('--question-x', `${(event.clientX - rect.left).toFixed(1)}px`);
      }
    },
    { passive: true },
  );

  answers.addEventListener('pointerleave', () => follow(focusedRow()));
  answers.addEventListener('focusin', () => follow(focusedRow()));
  answers.addEventListener('focusout', event => {
    if (!answers.contains(event.relatedTarget as Node | null)) follow(null);
  });

  new ResizeObserver(() => {
    if (selected) follow(selected);
  }).observe(answers);
}

mountArrival();
mountQuestionLight();
mountPointerLight(document.querySelectorAll<HTMLElement>('.optic-btn'), isMotionReduced);

const instrumentEl = document.querySelector<HTMLElement>('.instrument');
if (instrumentEl) mountInstrument(instrumentEl);

const printsEl = document.querySelector<HTMLElement>('.prints');
if (printsEl) mountPreviews(printsEl);

mountScenes();
mountOneLink();

const fieldEl = document.querySelector<HTMLElement>('.field');
const heroEl = document.querySelector<HTMLElement>('.hero');
if (fieldEl && heroEl) mountLight(fieldEl, heroEl);

const pointEl = document.querySelector<HTMLElement>('.point');
if (pointEl) mountStudioLight(pointEl);

const methodEl = document.querySelector<HTMLElement>('.method');
const methodLightEl = methodEl?.querySelector<HTMLElement>('.method-light');
if (methodEl && methodLightEl) mountTopographicBand(methodLightEl, methodEl, 'paper-left');

const collectionEl = document.querySelector<HTMLElement>('.collection');
const collectionLightEl = collectionEl?.querySelector<HTMLElement>('.collection-light');
if (collectionEl && collectionLightEl) mountTopographicBand(collectionLightEl, collectionEl, 'gallery');

const questionsEl = document.querySelector<HTMLElement>('.questions');
const questionLightEl = questionsEl?.querySelector<HTMLElement>('.question-light');
if (questionsEl && questionLightEl) mountTopographicBand(questionLightEl, questionsEl, 'paper-left');

mountMaterialFields();
