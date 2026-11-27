import { mountLight } from './light';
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

const studioStudy = document.querySelector<HTMLDetailsElement>('.lab')!;
const instrument = studioStudy.querySelector<HTMLElement>('.instrument')!;
function openLinkedStudy() {
  if (location.hash !== '#direct-the-space') return;
  studioStudy.open = true;
  instrument.scrollIntoView();
}

mountArrival();
mountMasthead();
mountInstrument(instrument);
window.addEventListener('hashchange', openLinkedStudy);
openLinkedStudy();
mountPreviews(document.querySelector('.prints')!, reducedMotion);
mountScenes();
mountLight(document.querySelector('.field')!, document.querySelector('.hero')!, reducedMotion);
