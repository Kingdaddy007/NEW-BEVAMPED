import { mountPageCurtain } from './page-curtain';

function mountMasthead() {
  const mast = document.querySelector<HTMLElement>('.mast')!;
  const menu = mast.querySelector<HTMLButtonElement>('.menu-toggle')!;
  const nav = mast.querySelector<HTMLElement>('.main-nav')!;
  const path = location.pathname.replace(/\/?$/, '/');
  for (const link of nav.querySelectorAll<HTMLAnchorElement>('a')) {
    if (link.pathname === path || (link.pathname === '/work/' && path.startsWith('/work/'))) {
      link.setAttribute('aria-current', link.pathname === path ? 'page' : 'location');
    }
  }
  if (path === '/contact/') mast.querySelector('.enquire')!.setAttribute('aria-current', 'page');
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
  window.addEventListener('pageshow', () => { setMenu(false); dock(); });
  dock();
}

// Preserve public links to the original homepage's Commission sections.
function followLegacyAnchor() {
  if (location.pathname === '/' && /^#section-(scope|cycle|foundation|process|faq|build)$/.test(location.hash)) {
    location.replace('/commission/' + location.search + location.hash);
  }
}

followLegacyAnchor();
window.addEventListener('hashchange', followLegacyAnchor);
mountMasthead();
mountPageCurtain();
