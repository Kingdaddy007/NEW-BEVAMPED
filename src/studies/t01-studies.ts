import {
  buildOpticalArchClip,
  getMotionState,
  mountPointerLight,
  plateauPhase,
  setMotionPreference,
  subscribeMotionState,
  syncInitialMotionPreference,
  type MotionState,
} from './motion-contract';

type StudyKey = 'a' | 'b';

const STUDY_DESCRIPTIONS: Record<StudyKey, string> = {
  a: 'Study A — Light through layered surfaces: translucent overlapping planes alter warm light, part to reveal true-color XBD film, and extend via curved optical openings.',
  b: 'Study B — Editorial surface in tension: continuous surfaces gently incline with scroll while type and media converge from distinct depths into exact alignment on hold.',
};

/* --------------------------------------------------------------------------
   1. Study A Autonomous Warm Layered Light Canvas (zero blue/green cast)
   -------------------------------------------------------------------------- */
class LayeredOpticsField {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private raf = 0;
  private lastTime = 0;
  private phase = 0;
  private visible = false;
  private pointerX = 0.62;
  private pointerY = 0.34;
  private targetX = 0.62;
  private targetY = 0.34;
  private scrollRatio = 0;
  private reduced = false;
  private observer: IntersectionObserver;
  private resizeObserver: ResizeObserver;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.observer = new IntersectionObserver(
      ([entry]) => {
        this.visible = Boolean(entry?.isIntersecting);
        this.sync();
      },
      { threshold: 0.01 },
    );
    this.observer.observe(canvas.parentElement ?? canvas);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);
    this.resize();
  }

  setReduced(reduced: boolean) {
    this.reduced = reduced;
    if (reduced) {
      this.stop();
      this.paintFrame(0.35);
    } else {
      this.sync();
    }
  }

  setPointer(normX: number, normY: number) {
    this.targetX = Math.max(0.08, Math.min(0.92, normX));
    this.targetY = Math.max(0.08, Math.min(0.92, normY));
  }

  setScrollRatio(ratio: number) {
    this.scrollRatio = Math.max(0, Math.min(1, ratio));
  }

  sync() {
    const active = this.visible && !this.reduced && !document.hidden && !this.canvas.closest('[hidden]');
    if (!active) {
      this.stop();
      return;
    }
    if (!this.raf) {
      this.lastTime = performance.now();
      this.raf = requestAnimationFrame(this.tick);
    }
  }

  private stop() {
    if (this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
  }

  private resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;
    // Cap internal resolution cleanly for soft atmospheric gradients with minimal fill cost
    const scale = Math.min(1, 560 / rect.width);
    const w = Math.max(1, Math.round(rect.width * scale));
    const h = Math.max(1, Math.round(rect.height * scale));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.paintFrame(this.phase);
    }
  }

  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick);
    const dt = now - this.lastTime;
    if (dt < 42) return; // ~24fps ambient optics keeps GPU headroom free for 60fps scroll & video
    this.lastTime = now;
    this.phase += Math.min(80, dt) * 0.00042;
    this.pointerX += (this.targetX - this.pointerX) * 0.07;
    this.pointerY += (this.targetY - this.pointerY) * 0.07;
    this.paintFrame(this.phase);
  };

  private paintFrame(t: number) {
    const ctx = this.ctx;
    if (!ctx) return;
    const w = this.canvas.width;
    const h = this.canvas.height;
    if (w === 0 || h === 0) return;

    ctx.clearRect(0, 0, w, h);

    // Three broad translucent warm optical sheets overlapping in BEVAMPED's plum/brass/ivory space
    const driftA = Math.sin(t * 0.9) * 0.045 - this.scrollRatio * 0.08;
    const driftB = Math.cos(t * 0.65 + 1.1) * 0.055 + this.scrollRatio * 0.06;
    const px = (this.pointerX - 0.5) * 0.07;
    const py = (this.pointerY - 0.5) * 0.05;

    // Layer 1: Warm brass atmospheric wash
    const g1 = ctx.createRadialGradient(
      w * (0.68 + driftA + px),
      h * (0.32 + py),
      w * 0.02,
      w * (0.68 + driftA + px),
      h * (0.32 + py),
      w * 0.62,
    );
    g1.addColorStop(0, 'rgba(226, 181, 148, 0.22)');
    g1.addColorStop(0.42, 'rgba(194, 154, 98, 0.10)');
    g1.addColorStop(1, 'rgba(40, 29, 37, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, w, h);

    // Layer 2: Translucent ivory-stone refracting sheet
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const xEdge1 = w * (0.56 + driftA + px * 0.8);
    ctx.beginPath();
    ctx.moveTo(xEdge1 - w * 0.14, -h * 0.05);
    ctx.bezierCurveTo(
      xEdge1 + w * 0.09,
      h * 0.32,
      xEdge1 - w * 0.06,
      h * 0.7,
      xEdge1 + w * 0.12,
      h * 1.05,
    );
    ctx.lineTo(w * 1.1, h * 1.05);
    ctx.lineTo(w * 1.1, -h * 0.05);
    ctx.closePath();

    const s1 = ctx.createLinearGradient(xEdge1 - w * 0.15, 0, w, h * 0.9);
    s1.addColorStop(0, 'rgba(242, 233, 221, 0.14)');
    s1.addColorStop(0.24, 'rgba(226, 181, 148, 0.07)');
    s1.addColorStop(1, 'rgba(40, 29, 37, 0)');
    ctx.fillStyle = s1;
    ctx.fill();

    // Layer 3: Second translucent curved veil — where it overlaps Layer 2, warm light intensifies
    const xEdge2 = w * (0.74 + driftB - px * 0.6);
    ctx.beginPath();
    ctx.moveTo(xEdge2 + w * 0.08, -h * 0.05);
    ctx.bezierCurveTo(
      xEdge2 - w * 0.12,
      h * 0.36,
      xEdge2 + w * 0.08,
      h * 0.72,
      xEdge2 - w * 0.08,
      h * 1.05,
    );
    ctx.lineTo(w * 1.1, h * 1.05);
    ctx.lineTo(w * 1.1, -h * 0.05);
    ctx.closePath();

    const s2 = ctx.createLinearGradient(xEdge2 - w * 0.12, 0, w, h);
    s2.addColorStop(0, 'rgba(242, 233, 221, 0.12)');
    s2.addColorStop(0.3, 'rgba(194, 154, 98, 0.09)');
    s2.addColorStop(1, 'rgba(40, 29, 37, 0)');
    ctx.fillStyle = s2;
    ctx.fill();

    // Subtle specular seam along the near optical curve
    ctx.strokeStyle = 'rgba(242, 233, 221, 0.22)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(xEdge1 - w * 0.14, -h * 0.05);
    ctx.bezierCurveTo(
      xEdge1 + w * 0.09,
      h * 0.32,
      xEdge1 - w * 0.06,
      h * 0.7,
      xEdge1 + w * 0.12,
      h * 1.05,
    );
    ctx.stroke();
    ctx.restore();
  }
}

/* --------------------------------------------------------------------------
   2. Single-Active-Decoder Video Manager (Honors Motion Contract & Fallbacks)
   -------------------------------------------------------------------------- */
class StudyVideoController {
  private videos: HTMLVideoElement[];
  private visible = new Map<HTMLVideoElement, number>();
  private active: HTMLVideoElement | null = null;
  private motionState: MotionState;
  private observer: IntersectionObserver;

  constructor(videos: HTMLVideoElement[], initialState: MotionState) {
    this.videos = videos;
    this.motionState = initialState;

    this.observer = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          const v = entry.target as HTMLVideoElement;
          const visibleH = Math.min(entry.boundingClientRect.height, window.innerHeight);
          const ratio = visibleH > 0 ? entry.intersectionRect.height / visibleH : 0;
          if (entry.isIntersecting && ratio > 0.28) {
            this.visible.set(v, ratio);
          } else {
            this.visible.delete(v);
          }
        }
        this.sync();
      },
      { threshold: [0, 0.15, 0.3, 0.5, 0.75, 1] },
    );

    for (const v of this.videos) {
      v.muted = true;
      v.loop = true;
      v.addEventListener('playing', () => {
        v.classList.add('is-playing');
        this.toggleFallback(v, false);
      });
      v.addEventListener('error', () => {
        v.classList.remove('is-playing');
        this.toggleFallback(v, false);
      });
      this.observer.observe(v);

      const fallbackBtn = v.parentElement?.querySelector<HTMLButtonElement>('.media-fallback-play');
      fallbackBtn?.addEventListener('click', () => {
        this.hydrate(v);
        void v.play().then(() => {
          v.classList.add('is-playing');
          this.toggleFallback(v, false);
        }).catch(() => {});
      });
    }

    document.addEventListener('visibilitychange', () => this.sync());
  }

  updateMotionState(state: MotionState) {
    this.motionState = state;
    this.sync();
  }

  refreshActiveStudy() {
    this.visible.clear();
    for (const v of this.videos) {
      if (v.closest('[hidden]')) {
        v.pause();
        continue;
      }
      const rect = v.getBoundingClientRect();
      const visibleH = Math.min(rect.height, window.innerHeight);
      const overlap = Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0));
      const ratio = visibleH > 0 ? overlap / visibleH : 0;
      if (ratio > 0.28) this.visible.set(v, ratio);
    }
    this.sync();
  }

  private hydrate(video: HTMLVideoElement) {
    if (video.hasAttribute('src')) return;
    const isNarrow = window.matchMedia('(max-width: 760px)').matches;
    const src = (isNarrow ? video.dataset.mobileSrc : undefined) ?? video.dataset.src;
    if (src) {
      video.src = src;
    }
  }

  private toggleFallback(video: HTMLVideoElement, show: boolean) {
    const btn = video.parentElement?.querySelector<HTMLButtonElement>('.media-fallback-play');
    if (btn) btn.hidden = !show;
  }

  private sync() {
    const canAutoplay =
      !document.hidden &&
      ((!this.motionState.reduced && !this.motionState.saveData) ||
        this.motionState.explicitMediaAllowed);

    let candidate: HTMLVideoElement | null = null;
    if (canAutoplay) {
      let bestRatio = 0;
      for (const [video, ratio] of this.visible.entries()) {
        if (video.closest('[hidden]')) continue;
        if (ratio > bestRatio) {
          bestRatio = ratio;
          candidate = video;
        }
      }
    }

    if (candidate === this.active) {
      if (!candidate) {
        for (const v of this.videos) v.pause();
      }
      return;
    }

    if (this.active && !this.active.paused) {
      this.active.pause();
    }
    this.active = candidate;

    if (!candidate) {
      for (const v of this.videos) {
        if (!v.paused) v.pause();
      }
      return;
    }

    this.hydrate(candidate);
    const playPromise = candidate.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        if (this.active === candidate) {
          this.active = null;
          candidate.classList.remove('is-playing');
          this.toggleFallback(candidate, true);
        }
      });
    }
  }
}

/* --------------------------------------------------------------------------
   3. Live Frame-Interval & Long-Task Telemetry
   -------------------------------------------------------------------------- */
class StudyTelemetry {
  private samples: number[] = [];
  private lastFrame = 0;
  private longTaskCount = 0;
  private longTaskMs = 0;
  private activeStudy: StudyKey = 'a';
  private p95El: HTMLElement | null;
  private longEl: HTMLElement | null;
  private stateEl: HTMLElement | null;
  private raf = 0;
  private lastUiPaint = 0;

  constructor() {
    this.p95El = document.querySelector('[data-telemetry="p95"]');
    this.longEl = document.querySelector('[data-telemetry="long-tasks"]');
    this.stateEl = document.querySelector('[data-telemetry="motion-state"]');

    if (typeof PerformanceObserver !== 'undefined') {
      try {
        const po = new PerformanceObserver(list => {
          for (const entry of list.getEntries()) {
            if (entry.duration > 50) {
              this.longTaskCount += 1;
              this.longTaskMs += entry.duration;
            }
          }
          this.render();
        });
        po.observe({ entryTypes: ['longtask'] });
      } catch {
        /* longtask observer optional */
      }
    }

    this.lastFrame = performance.now();
    this.raf = requestAnimationFrame(this.sampleFrame);
  }

  reset(study: StudyKey) {
    this.activeStudy = study;
    this.samples = [];
    this.longTaskCount = 0;
    this.longTaskMs = 0;
    this.lastFrame = performance.now();
    this.render();
  }

  setMotionLabel(label: string) {
    if (this.stateEl) this.stateEl.textContent = label;
  }

  getSnapshot() {
    const sorted = [...this.samples].sort((a, b) => a - b);
    const p95 = sorted.length
      ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))]
      : 0;
    const median = sorted.length ? sorted[Math.floor(sorted.length * 0.5)] : 0;
    return {
      study: this.activeStudy,
      sampleCount: sorted.length,
      medianMs: Number(median.toFixed(2)),
      p95Ms: Number(p95.toFixed(2)),
      longTaskCount: this.longTaskCount,
      longTaskTotalMs: Number(this.longTaskMs.toFixed(1)),
    };
  }

  private sampleFrame = (now: number) => {
    this.raf = requestAnimationFrame(this.sampleFrame);
    if (document.hidden) {
      this.lastFrame = now;
      return;
    }
    const delta = now - this.lastFrame;
    this.lastFrame = now;
    if (delta > 0 && delta < 500) {
      this.samples.push(delta);
      if (this.samples.length > 240) this.samples.shift();
    }
    if (now - this.lastUiPaint > 450) {
      this.lastUiPaint = now;
      this.render();
    }
  };

  private render() {
    const snap = this.getSnapshot();
    if (this.p95El) {
      this.p95El.textContent = snap.sampleCount > 4 ? `${snap.p95Ms.toFixed(1)} ms` : 'Measuring…';
    }
    if (this.longEl) {
      this.longEl.textContent = `${snap.longTaskCount} (${Math.round(snap.longTaskTotalMs)} ms)`;
    }
  }
}

/* --------------------------------------------------------------------------
   4. Main Study Coordinator (Scroll Choreography for Study A & Study B)
   -------------------------------------------------------------------------- */
function mountStudies() {
  const initialState = syncInitialMotionPreference();
  let motionState = initialState;
  let activeStudy: StudyKey =
    new URLSearchParams(location.search).get('study') === 'b' ? 'b' : 'a';

  const panelA = document.querySelector<HTMLElement>('[data-study-panel="a"]')!;
  const panelB = document.querySelector<HTMLElement>('[data-study-panel="b"]')!;
  const tabButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-study-tab]')];
  const switchLinks = [...document.querySelectorAll<HTMLButtonElement>('[data-switch-study]')];
  const descEl = document.querySelector<HTMLElement>('[data-study-description]');
  const reduceBtn = document.querySelector<HTMLButtonElement>('[data-reduce-toggle]')!;
  const beatLinks = [...document.querySelectorAll<HTMLAnchorElement>('[data-beat-link]')];

  // Study A elements
  const aOpening = panelA.querySelector<HTMLElement>('.a-opening')!;
  const aBrief = panelA.querySelector<HTMLElement>('.a-brief')!;
  const aTeam = panelA.querySelector<HTMLElement>('.a-team')!;
  const aOpticsCanvas = panelA.querySelector<HTMLCanvasElement>('.a-optics-canvas')!;
  const aStateBadge = panelA.querySelector<HTMLElement>('[data-a-hold-label]');
  const opticsField = new LayeredOpticsField(aOpticsCanvas);

  // Study B elements
  const bSheets = [...panelB.querySelectorAll<HTMLElement>('[data-b-sheet]')];

  const videoController = new StudyVideoController(
    [...document.querySelectorAll<HTMLVideoElement>('[data-study-video]')],
    motionState,
  );
  const telemetry = new StudyTelemetry();

  // Expose telemetry snapshot for automated Playwright verification
  (window as Window & { __T01_TELEMETRY__?: () => ReturnType<StudyTelemetry['getSnapshot']> }).__T01_TELEMETRY__ =
    () => telemetry.getSnapshot();

  // Pointer reflection across study surfaces & interactive actions
  mountPointerLight(
    document.querySelectorAll<HTMLElement>('.a-opening, .a-brief, .a-aperture-stage, .optic-action'),
    () => motionState.reduced,
  );

  // Feed damped pointer into Study A's layered canvas
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    aOpening.addEventListener(
      'pointermove',
      event => {
        if (motionState.reduced || event.pointerType !== 'mouse') return;
        const r = aOpening.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          opticsField.setPointer((event.clientX - r.left) / r.width, (event.clientY - r.top) / r.height);
        }
      },
      { passive: true },
    );
  }

  let scrollFrame = 0;
  let lastBriefEdge = -1;
  let lastTeamEdge = -1;

  function scheduleScrollUpdate() {
    if (!scrollFrame) {
      scrollFrame = requestAnimationFrame(updateScrollChoreography);
    }
  }

  function updateBeatNav(activeBeat: 'opening' | 'brief' | 'team') {
    for (const link of beatLinks) {
      link.setAttribute('aria-current', link.dataset.beatLink === activeBeat ? 'true' : 'false');
    }
  }

  function updateStudyA() {
    const vh = Math.max(1, window.innerHeight);

    // Beat 1: Opening film & parting translucent veils
    const openRect = aOpening.getBoundingClientRect();
    const openExit = Math.max(0, Math.min(1, -openRect.top / Math.max(1, openRect.height * 0.72)));
    opticsField.setScrollRatio(openExit);

    if (motionState.reduced) {
      panelA.style.setProperty('--a-hero-shift', '0');
      panelA.style.setProperty('--a-veil-spread', '1');
      panelA.style.setProperty('--a-brief-drift', '0');
      panelA.style.setProperty('--a-brief-settled', '1');
      panelA.style.setProperty('--a-team-settled', '1');
      if (aStateBadge) aStateBadge.textContent = 'Static reading hold (reduced motion)';
      return;
    }

    // Veils part cleanly in the reading zone, gently re-edge on deep exit
    const veilSpread = 1 - Math.max(0, (openExit - 0.68) / 0.32) * 0.38;
    panelA.style.setProperty('--a-hero-shift', openExit.toFixed(3));
    panelA.style.setProperty('--a-veil-spread', veilSpread.toFixed(3));

    // Beat 2: Curved optical opening into the warm paper Brief
    const briefRect = aBrief.getBoundingClientRect();
    const briefEntry = Math.max(0, Math.min(1, (vh - briefRect.top) / (vh * 0.88)));
    const briefPassage = Math.max(0, Math.min(1, (vh - briefRect.top) / (vh + briefRect.height)));
    const briefPhase = plateauPhase(briefPassage, 0.24, 0.74);

    const briefEdgeRounded = Math.round(briefEntry * 200) / 200;
    if (briefEdgeRounded !== lastBriefEdge) {
      lastBriefEdge = briefEdgeRounded;
      aBrief.style.setProperty(
        '--a-edge-clip',
        buildOpticalArchClip(briefEntry, { crestStart: 0.68, crestEnd: 0.36, spread: 0.64, amplitude: 0.94, samples: 24 }),
      );
      aBrief.style.setProperty(
        '--a-halo-clip',
        buildOpticalArchClip(Math.min(1, briefEntry * 1.12), { crestStart: 0.62, crestEnd: 0.4, spread: 0.72, amplitude: 1.0, samples: 24 }),
      );
    }
    panelA.style.setProperty('--a-brief-drift', briefPhase.signed.toFixed(3));
    panelA.style.setProperty('--a-brief-settled', briefPhase.settled.toFixed(3));

    if (aStateBadge) {
      aStateBadge.textContent =
        briefPhase.settled > 0.94
          ? 'Settled reading hold · 0px drift'
          : briefPhase.signed < 0
            ? 'Curved optical opening entering'
            : 'Exiting into team aperture';
    }

    // Beat 3: Curved dark aperture into the Team Sequence
    const teamRect = aTeam.getBoundingClientRect();
    const teamEntry = Math.max(0, Math.min(1, (vh - teamRect.top) / (vh * 0.86)));
    const teamPassage = Math.max(0, Math.min(1, (vh - teamRect.top) / (vh + teamRect.height)));
    const teamPhase = plateauPhase(teamPassage, 0.24, 0.76);

    const teamEdgeRounded = Math.round(teamEntry * 200) / 200;
    if (teamEdgeRounded !== lastTeamEdge) {
      lastTeamEdge = teamEdgeRounded;
      aTeam.style.setProperty(
        '--a-edge-clip',
        buildOpticalArchClip(teamEntry, { crestStart: 0.32, crestEnd: 0.66, spread: 0.62, amplitude: 0.96, samples: 24 }),
      );
      aTeam.style.setProperty(
        '--a-halo-clip',
        buildOpticalArchClip(Math.min(1, teamEntry * 1.14), { crestStart: 0.38, crestEnd: 0.62, spread: 0.72, amplitude: 1.0, samples: 24 }),
      );
    }
    panelA.style.setProperty('--a-team-settled', teamPhase.settled.toFixed(3));

    // Active beat nav highlight
    if (teamRect.top < vh * 0.45) updateBeatNav('team');
    else if (briefRect.top < vh * 0.5) updateBeatNav('brief');
    else updateBeatNav('opening');
  }

  function updateStudyB() {
    const vh = Math.max(1, window.innerHeight);
    const isNarrow = window.innerWidth <= 760;
    const maxTiltDeg = isNarrow ? 1.85 : 3.7;
    const maxTypeShift = isNarrow ? 14 : 34;
    const maxMediaShift = isNarrow ? 22 : 52;

    let activeBeat: 'opening' | 'brief' | 'team' = 'opening';

    for (const sheet of bSheets) {
      const key = sheet.dataset.bSheet as 'opening' | 'brief' | 'team';
      const rect = sheet.getBoundingClientRect();
      if (rect.top < vh * 0.48) activeBeat = key;

      const labelEl = sheet.querySelector<HTMLElement>('[data-b-register-label]');

      if (motionState.reduced) {
        sheet.style.setProperty('--b-tilt', '0deg');
        sheet.style.setProperty('--b-scale', '1');
        sheet.style.setProperty('--b-type-y', '0px');
        sheet.style.setProperty('--b-media-y', '0px');
        sheet.style.setProperty('--b-media-scale', '1');
        sheet.style.setProperty('--b-tension', '0');
        sheet.style.setProperty('--b-tension-signed', '0');
        sheet.style.setProperty('--b-rake-y', '0%');
        if (labelEl) labelEl.textContent = 'Aligned reading hold (reduced motion)';
        continue;
      }

      // Opening starts already in settled hold at y=0, then inclines away on exit
      let phase: ReturnType<typeof plateauPhase>;
      if (key === 'opening') {
        const exitP = Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height * 0.85)));
        const exitMapped = exitP < 0.14 ? 0 : (exitP - 0.14) / 0.86;
        const smoothExit = exitMapped * exitMapped * (3 - 2 * exitMapped);
        phase = { signed: smoothExit, settled: 1 - smoothExit, entry: 1, exit: smoothExit };
      } else {
        const passage = Math.max(0, Math.min(1, (vh - rect.top) / (vh + rect.height)));
        phase = plateauPhase(passage, 0.27, 0.72);
      }

      const absTension = Math.abs(phase.signed);
      const tilt = (-phase.signed * maxTiltDeg).toFixed(3);
      const scale = (1 - absTension * (isNarrow ? 0.012 : 0.026)).toFixed(4);
      // Type and media travel at distinct depths and lock to 0px offset at settled hold
      const typeY = (-phase.signed * maxTypeShift).toFixed(2);
      const mediaY = (phase.signed * maxMediaShift).toFixed(2);
      const mediaScale = (1 + absTension * 0.025).toFixed(4);
      const rakeY = (phase.signed * 22).toFixed(1);

      sheet.style.setProperty('--b-tilt', `${tilt}deg`);
      sheet.style.setProperty('--b-scale', scale);
      sheet.style.setProperty('--b-type-y', `${typeY}px`);
      sheet.style.setProperty('--b-media-y', `${mediaY}px`);
      sheet.style.setProperty('--b-media-scale', mediaScale);
      sheet.style.setProperty('--b-tension', absTension.toFixed(3));
      sheet.style.setProperty('--b-tension-signed', phase.signed.toFixed(3));
      sheet.style.setProperty('--b-rake-y', `${rakeY}%`);

      if (labelEl) {
        labelEl.textContent =
          absTension < 0.04
            ? 'Aligned · settled reading hold'
            : phase.signed < 0
              ? 'Surface inclining in · depths converging'
              : 'Surface turning away · handoff tension';
      }
    }

    updateBeatNav(activeBeat);
  }

  function updateScrollChoreography() {
    scrollFrame = 0;
    if (activeStudy === 'a') updateStudyA();
    else updateStudyB();
  }

  function setStudy(study: StudyKey, options: { scrollTop?: boolean; updateUrl?: boolean } = {}) {
    const { scrollTop = false, updateUrl = true } = options;
    activeStudy = study;

    panelA.hidden = study !== 'a';
    panelB.hidden = study !== 'b';

    const activePanel = study === 'a' ? panelA : panelB;
    activePanel.classList.remove('is-entering');
    if (!motionState.reduced) {
      // Trigger clean arrival choreography on study switch
      void activePanel.offsetWidth;
      activePanel.classList.add('is-entering');
    }

    for (const tab of tabButtons) {
      const selected = tab.dataset.studyTab === study;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    }

    if (descEl) descEl.textContent = STUDY_DESCRIPTIONS[study];

    // Rebind beat nav anchors to active study's beat IDs
    for (const link of beatLinks) {
      const beat = link.dataset.beatLink;
      if (beat) link.href = `#study-${study}-${beat}`;
    }

    if (updateUrl) {
      const url = new URL(location.href);
      url.searchParams.set('study', study);
      history.replaceState(null, '', url.pathname + url.search + url.hash);
    }

    if (scrollTop) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }

    telemetry.reset(study);
    opticsField.sync();
    videoController.refreshActiveStudy();
    updateScrollChoreography();
  }

  // Tab interaction + keyboard ArrowLeft/ArrowRight
  for (const tab of tabButtons) {
    tab.addEventListener('click', () => {
      const key = tab.dataset.studyTab as StudyKey;
      if (key && key !== activeStudy) setStudy(key, { scrollTop: true });
    });
    tab.addEventListener('keydown', event => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        const next: StudyKey = activeStudy === 'a' ? 'b' : 'a';
        setStudy(next, { scrollTop: true });
        tabButtons.find(b => b.dataset.studyTab === next)?.focus();
      }
    });
  }

  for (const btn of switchLinks) {
    btn.addEventListener('click', () => {
      const key = btn.dataset.switchStudy as StudyKey;
      if (key) setStudy(key, { scrollTop: true });
    });
  }

  // Explicit Reduced Motion toggle wired to Shared Motion Contract
  reduceBtn.addEventListener('click', () => {
    const nextPref = getMotionState().preference === 'paused' ? 'auto' : 'paused';
    setMotionPreference(nextPref);
  });

  subscribeMotionState(state => {
    motionState = state;
    const isPaused = state.preference === 'paused';
    reduceBtn.setAttribute('aria-pressed', String(state.reduced));
    const label = reduceBtn.querySelector('.study-util-btn__label');
    if (label) {
      if (state.systemReduced && !isPaused) {
        label.textContent = 'Reduced motion (OS)';
      } else {
        label.textContent = isPaused ? 'Motion paused' : 'Reduced motion: Off';
      }
    }
    telemetry.setMotionLabel(
      state.reduced ? (state.systemReduced ? 'OS Reduced' : 'Paused') : 'Active',
    );
    opticsField.setReduced(state.reduced);
    videoController.updateMotionState(state);
    scheduleScrollUpdate();
  });

  window.addEventListener('scroll', scheduleScrollUpdate, { passive: true });
  window.addEventListener('resize', scheduleScrollUpdate, { passive: true });

  setStudy(activeStudy, { scrollTop: false, updateUrl: false });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountStudies, { once: true });
} else {
  mountStudies();
}
