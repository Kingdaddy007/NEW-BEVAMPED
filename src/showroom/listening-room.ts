const clamp = (value: number) => Math.min(1, Math.max(0, value));

function eased(value: number) {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
}

export function mountListeningRoom(visit: HTMLElement, reduced: MediaQueryList) {
  const spread = visit.querySelector<HTMLElement>('.record-spread')!;
  const figure = spread.querySelector<HTMLElement>('.record-figure')!;
  const photo = figure.querySelector<HTMLImageElement>('.record-plate > img')!;
  const lens = figure.querySelector<HTMLElement>('.record-loupe')!;
  const tools = figure.querySelector<HTMLElement>('.material-index')!;
  const note = figure.querySelector<HTMLElement>('.material-note')!;
  const buttons = Array.from(tools.querySelectorAll<HTMLButtonElement>('button'));
  const materials = {
    lacquer: { x: '46%', y: '49%', description: 'Magnified lacquer edge in reflected sunlight.' },
    paper: { x: '39%', y: '68%', description: 'Magnified paper sleeves beneath the player.' },
  } as const;

  // The plate and loupe share the same photographic coordinates, including
  // when the mobile viewport crops the edges of the original composition.
  function inspect(name: keyof typeof materials) {
    const active = spread.dataset.inspection !== name;
    buttons.forEach(button => button.setAttribute('aria-pressed', String(active && button.dataset.material === name)));
    if (!active) {
      delete spread.dataset.inspection;
      note.textContent = 'Full detail view.';
      return;
    }
    if (!lens.firstChild) {
      const enlarged = new Image();
      enlarged.alt = '';
      enlarged.src = photo.src;
      lens.append(enlarged);
    }
    const detail = materials[name];
    lens.style.setProperty('--spot-x', detail.x);
    lens.style.setProperty('--spot-y', detail.y);
    spread.dataset.inspection = name;
    note.textContent = detail.description;
  }
  buttons.forEach(button => button.addEventListener('click', () => inspect(button.dataset.material as keyof typeof materials)));
  function showTools() { tools.hidden = !photo.naturalWidth; }
  photo.addEventListener('load', showTools);
  photo.addEventListener('error', showTools);
  showTools();

  let visible = false;
  let frame = 0;
  function draw() {
    frame = 0;
    const height = window.innerHeight;
    const entry = clamp(1 - visit.getBoundingClientRect().top / height);
    const opening = clamp(1 - spread.getBoundingClientRect().top / height);
    visit.style.setProperty('--arrival', String(entry));
    visit.style.setProperty('--title-first', String(eased((entry - .17) / .46)));
    visit.style.setProperty('--title-last', String(eased((entry - .31) / .46)));
    spread.style.setProperty('--spread-open', String(eased(opening / .78)));
  }
  function schedule() {
    if (visible && !frame && !reduced.matches) frame = requestAnimationFrame(draw);
  }
  function configure() {
    visit.classList.toggle('visit-live', !reduced.matches);
    if (!reduced.matches) draw();
  }
  configure();
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(visit);
  new ResizeObserver(schedule).observe(visit);
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  reduced.addEventListener('change', configure);

  // When tabbing back up, uncover the focused control on the sticky page.
  visit.querySelector('.visit-room')!.addEventListener('focusin', event => {
    const target = event.target;
    if (target instanceof HTMLElement && target.matches(':focus-visible') &&
        spread.getBoundingClientRect().top < target.getBoundingClientRect().bottom) {
      window.scrollTo({ top: window.scrollY + visit.getBoundingClientRect().top, behavior: 'instant' });
    }
  });
}
