import './instrument.css';

interface StudyPreset {
  id: 'restraint' | 'scale' | 'sequence';
  url: string;
  mark: string;
  kicker: string;
  titleHtml: string;
  cta: string;
  src: string;
  alt: string;
  focus: string;
  notes: {
    wide: string;
    detail: string;
    dusk: string;
    daylight: string;
  };
}

const STUDIES: Record<StudyPreset['id'], StudyPreset> = {
  restraint: {
    id: 'restraint',
    url: 'atelier-kora.studio',
    mark: 'ATELIER KORA',
    kicker: 'Architecture & space · Lagos',
    titleHtml: 'Quiet forms shaped <em>by daylight.</em>',
    cta: 'Explore the work →',
    src: '/more-than-a-gallery/principles/restraint-1600.webp',
    alt: 'Low sofa beside a wall cut by diagonal architectural sunlight',
    focus: '70% 52%',
    notes: {
      wide: 'A wide frame holds both the editorial headline and full shadow geometry in one calm first-second hierarchy.',
      detail: 'Tightening the framing draws the eye straight to where sunlight meets plaster, turning craft into proof.',
      dusk: 'Smoked dusk deepens the shadow plane so the band of warm light and ivory typography feel sculptural.',
      daylight: 'Opening daylight exposure reveals subtle plaster texture and spatial balance effortlessly.',
    },
  },
  scale: {
    id: 'scale',
    url: 'veranda-house.co',
    mark: 'VERANDA HOUSE',
    kicker: 'Spatial studio · Selected monograph',
    titleHtml: 'Threshold between <em>room and garden.</em>',
    cta: 'View the study →',
    src: '/more-than-a-gallery/principles/scale-1600.webp',
    alt: 'A low seating island facing a tall architectural opening onto a sunlit garden',
    focus: '52% 38%',
    notes: {
      wide: 'Wide framing measures the tall garden opening against low interior proportions across the whole screen.',
      detail: 'Intimate framing gives the framed greenery primary visual weight while keeping typography grounded.',
      dusk: 'Deepening the interior turns the sunlit garden opening into a natural focal beacon.',
      daylight: 'Daylight clarity opens every warm surface so the site reads like a printed architectural monograph.',
    },
  },
  sequence: {
    id: 'sequence',
    url: 'maison-enfilade.com',
    mark: 'MAISON ENFILADE',
    kicker: 'Independent practice · Spatial sequence',
    titleHtml: 'Depth measured in <em>aligned openings.</em>',
    cta: 'Enter the archive →',
    src: '/more-than-a-gallery/principles/sequence-1600.webp',
    alt: 'A sequence of dark architectural doorframes receding into sunlit depth',
    focus: '50% 48%',
    notes: {
      wide: 'Wide framing lets prospective clients read the full progression of aligned doorframes at once.',
      detail: 'Closer framing pulls the eye straight down the axis of light toward the distant room.',
      dusk: 'Evening atmosphere darkens the foreground frames so the sunlit threshold glows at the center.',
      daylight: 'Higher daylight reveals the layered timber and stone finishes across every threshold.',
    },
  },
};

export function mountInstrument(section: HTMLElement) {
  const stage = section.querySelector<HTMLElement>('[data-bench-stage]');
  const camera = section.querySelector<HTMLElement>('.camera');
  const framing = section.querySelector<HTMLInputElement>('#framing');
  const light = section.querySelector<HTMLInputElement>('#atmosphere');
  const caption = section.querySelector<HTMLElement>('.observation');
  const urlEl = section.querySelector<HTMLElement>('[data-bench-url]');
  const readoutEl = section.querySelector<HTMLElement>('[data-bench-readout]');
  const markEl = section.querySelector<HTMLElement>('[data-directed-mark]');
  const kickerEl = section.querySelector<HTMLElement>('[data-directed-kicker]');
  const titleEl = section.querySelector<HTMLElement>('[data-directed-title]');
  const ctaEl = section.querySelector<HTMLElement>('[data-directed-cta]');
  const resetBtn = section.querySelector<HTMLButtonElement>('[data-instrument-reset]');

  if (!stage || !camera || !framing || !light || !caption) return;

  const pictures = new Map<StudyPreset['id'], HTMLImageElement>([
    ['restraint', camera.querySelector<HTMLImageElement>('img')!],
  ]);

  let activeStudy: StudyPreset['id'] = 'restraint';
  let activeLayout: 'cover' | 'spread' | 'monograph' = 'cover';
  let revision = 0;

  function updateReadout() {
    if (!readoutEl) return;
    const zoom = (1 + Number(framing!.value) * 0.0085).toFixed(2);
    const mood = Number(light!.value) >= 45 ? 'SMOKED DUSK' : 'DAYLIGHT';
    const layoutLabel =
      activeLayout === 'spread' ? 'GALLERY SPLIT' : activeLayout === 'monograph' ? 'MONOGRAPH' : 'COVER';
    readoutEl.textContent = `${layoutLabel} · ${zoom}× · ${mood}`;
  }

  function setNote(text: string) {
    if (caption && caption.textContent !== text) caption.textContent = text;
  }

  function applyFraming() {
    const val = Number(framing!.value);
    stage!.style.setProperty('--zoom', String(1 + val * 0.0085));
    section.style.setProperty('--study-zoom-ratio', String(val / 100));
    updateReadout();
  }

  function applyLight() {
    const dusk = Number(light!.value) / 100;
    section.style.setProperty('--study-dusk', String(dusk));
    stage!.style.setProperty('--exposure', String(1.04 - 0.34 * dusk));
    stage!.style.setProperty('--tint', String(0.12 + 0.72 * dusk));
    stage!.style.setProperty('--saturation', String(1.02 - 0.18 * dusk));
    updateReadout();
  }

  function explain(reason: 'framing' | 'light' | 'layout' | 'study') {
    const study = STUDIES[activeStudy];
    if (reason === 'layout') {
      if (activeLayout === 'spread') {
        setNote('Gallery Split moves typography into a warm cotton-linen margin so the eye inspects the image unobstructed.');
      } else if (activeLayout === 'monograph') {
        setNote('Monograph frames the project like a museum plate — calm architectural margins elevate perceived value.');
      } else {
        setNote('Editorial Cover merges headline and full-bleed photography into one unmistakable flagship statement.');
      }
      return;
    }
    if (reason === 'light') {
      setNote(Number(light!.value) >= 45 ? study.notes.dusk : study.notes.daylight);
      return;
    }
    setNote(Number(framing!.value) >= 46 ? study.notes.detail : study.notes.wide);
  }

  // Live optical brass sheen tracking pointer over stage
  stage.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType !== 'mouse') return;
      const rect = stage.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const x = Math.max(8, Math.min(92, ((event.clientX - rect.left) / rect.width) * 100));
        const y = Math.max(8, Math.min(92, ((event.clientY - rect.top) / rect.height) * 100));
        section.style.setProperty('--bench-x', `${x.toFixed(1)}%`);
        section.style.setProperty('--bench-y', `${y.toFixed(1)}%`);
      }
    },
    { passive: true },
  );

  framing.addEventListener('input', () => {
    applyFraming();
    explain('framing');
  });

  light.addEventListener('input', () => {
    applyLight();
    explain('light');
  });

  const layoutBtns = Array.from(section.querySelectorAll<HTMLButtonElement>('button[data-layout]'));
  for (const button of layoutBtns) {
    button.addEventListener('click', () => {
      const next = (button.dataset.layout as 'cover' | 'spread' | 'monograph') || 'cover';
      activeLayout = next;
      stage.dataset.layout = next;
      layoutBtns.forEach((el) => el.setAttribute('aria-pressed', String(el === button)));
      updateReadout();
      explain('layout');
    });
  }

  const studyBtns = Array.from(section.querySelectorAll<HTMLButtonElement>('button[data-study]'));
  async function selectStudy(id: StudyPreset['id'], activeBtn?: HTMLButtonElement) {
    const study = STUDIES[id];
    if (!study) return;
    const version = ++revision;

    let img = pictures.get(id);
    if (!img) {
      img = new Image();
      img.alt = study.alt;
      img.style.opacity = '0';
      img.src = study.src;
      camera!.append(img);
      pictures.set(id, img);
    }
    try {
      await img.decode();
    } catch {
      if (version === revision) {
        setNote('This study could not be loaded. Try another study.');
      }
      pictures.delete(id);
      img.remove();
      return;
    }
    if (version !== revision) return;

    activeStudy = id;
    pictures.forEach((pic, key) => {
      pic.style.opacity = key === id ? '1' : '0';
      pic.setAttribute('aria-hidden', String(key !== id));
    });
    studyBtns.forEach((btn) =>
      btn.setAttribute('aria-pressed', String(activeBtn ? btn === activeBtn : btn.dataset.study === id)),
    );

    stage!.style.setProperty('--focus', study.focus);
    if (urlEl) urlEl.textContent = study.url;
    if (markEl) markEl.textContent = study.mark;
    if (kickerEl) kickerEl.textContent = study.kicker;
    if (titleEl) titleEl.innerHTML = study.titleHtml;
    if (ctaEl) ctaEl.textContent = study.cta;
    explain('study');
  }

  for (const button of studyBtns) {
    button.addEventListener('click', () => {
      const id = button.dataset.study as StudyPreset['id'];
      void selectStudy(id, button);
    });
  }

  resetBtn?.addEventListener('click', () => {
    framing.value = '18';
    light.value = '32';
    activeLayout = 'cover';
    stage.dataset.layout = 'cover';
    layoutBtns.forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.layout === 'cover')));
    applyFraming();
    applyLight();
    void selectStudy('restraint');
    setNote(STUDIES.restraint.notes.wide);
  });

  applyFraming();
  applyLight();
}
