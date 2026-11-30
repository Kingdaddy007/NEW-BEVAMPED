/**
 * BEVAMPED Canonical Shared Motion & Optics Contract (src/utils/motion-contract.ts)
 *
 * Reconciles motion & media preferences site-wide across:
 *   - OS preference: prefers-reduced-motion: reduce
 *   - Explicit studio toggle: document.documentElement.dataset.motion ('auto' | 'paused')
 *   - Persistence: localStorage key 'bevamped-motion'
 *   - Cross-module events: 'bevamped-motion-change', 'bevamped-play-media', 'bevamped-autoplay-blocked'
 *   - Network conservation: navigator.connection?.saveData
 *
 * Adopted by T02, T03, T05, T11-T19.
 */

export type MotionPreference = 'auto' | 'paused';

export interface MotionState {
  preference: MotionPreference;
  systemReduced: boolean;
  saveData: boolean;
  /** True when decorative/scroll/ambient motion should resolve to its static reading state. */
  reduced: boolean;
  /** True when user explicitly requested media playback despite reduced/paused state. */
  explicitMediaAllowed: boolean;
}

export const MOTION_STORAGE_KEY = 'bevamped-motion';
export const MOTION_CHANGE_EVENT = 'bevamped-motion-change';
export const MEDIA_PLAY_EVENT = 'bevamped-play-media';
export const AUTOPLAY_BLOCKED_EVENT = 'bevamped-autoplay-blocked';

const reduceQuery =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

function readSaveData(): boolean {
  const nav =
    typeof navigator !== 'undefined'
      ? (navigator as Navigator & { connection?: { saveData?: boolean } })
      : undefined;
  return Boolean(nav?.connection?.saveData);
}

export function readStoredMotionPreference(): MotionPreference {
  try {
    return localStorage.getItem(MOTION_STORAGE_KEY) === 'paused' ? 'paused' : 'auto';
  } catch {
    return document.documentElement.dataset.motion === 'paused' ? 'paused' : 'auto';
  }
}

export function getMotionState(explicitMediaAllowed = false): MotionState {
  const preference: MotionPreference =
    document.documentElement.dataset.motion === 'paused' ? 'paused' : 'auto';
  const systemReduced = Boolean(reduceQuery?.matches);
  const saveData = readSaveData();
  return {
    preference,
    systemReduced,
    saveData,
    reduced: preference === 'paused' || systemReduced,
    explicitMediaAllowed,
  };
}

export function isMotionReduced(): boolean {
  return getMotionState().reduced;
}

export function setMotionPreference(
  preference: MotionPreference,
  options: { persist?: boolean; dispatch?: boolean } = {},
): MotionState {
  const { persist = true, dispatch = true } = options;
  document.documentElement.dataset.motion = preference;
  document.documentElement.style.setProperty('--motion-scale', preference === 'paused' ? '0' : '1');
  if (persist) {
    try {
      localStorage.setItem(MOTION_STORAGE_KEY, preference);
    } catch {
      /* Storage may be unavailable in private browsing modes. */
    }
  }
  if (dispatch) {
    window.dispatchEvent(
      new CustomEvent(MOTION_CHANGE_EVENT, {
        detail: { motion: preference, paused: preference === 'paused' },
      }),
    );
  }
  return getMotionState();
}

export function syncInitialMotionPreference(): MotionState {
  const stored = readStoredMotionPreference();
  const systemReduced = Boolean(reduceQuery?.matches);
  document.documentElement.dataset.motion = stored;
  document.documentElement.style.setProperty(
    '--motion-scale',
    stored === 'paused' || systemReduced ? '0' : '1',
  );
  return getMotionState();
}

export function subscribeMotionState(listener: (state: MotionState) => void): () => void {
  let explicitMediaAllowed = false;

  const notify = () => {
    const state = getMotionState(explicitMediaAllowed);
    document.documentElement.style.setProperty('--motion-scale', state.reduced ? '0' : '1');
    listener(state);
  };

  const onMotionEvent = () => {
    explicitMediaAllowed = false;
    notify();
  };

  const onSystemChange = () => {
    explicitMediaAllowed = false;
    notify();
  };

  const onExplicitPlay = () => {
    explicitMediaAllowed = true;
    notify();
  };

  window.addEventListener(MOTION_CHANGE_EVENT, onMotionEvent);
  window.addEventListener(MEDIA_PLAY_EVENT, onExplicitPlay);
  reduceQuery?.addEventListener('change', onSystemChange);

  notify();

  return () => {
    window.removeEventListener(MOTION_CHANGE_EVENT, onMotionEvent);
    window.removeEventListener(MEDIA_PLAY_EVENT, onExplicitPlay);
    reduceQuery?.removeEventListener('change', onSystemChange);
  };
}

/**
 * Three-zone reading-hold curve (borrowed from Study B, locked with Study A):
 *   entry  [0 .. holdStart]    -> signed -1 .. 0
 *   hold   [holdStart .. holdEnd] -> signed 0, settled 1 (zero drift for reading)
 *   exit   [holdEnd .. 1]      -> signed 0 .. +1
 */
export function plateauPhase(
  progress: number,
  holdStart = 0.28,
  holdEnd = 0.72,
): { signed: number; settled: number; entry: number; exit: number } {
  const p = Math.max(0, Math.min(1, progress));
  const smooth = (t: number) => t * t * (3 - 2 * t);

  if (p < holdStart) {
    const t = smooth(p / holdStart);
    return { signed: -(1 - t), settled: t, entry: t, exit: 0 };
  }
  if (p > holdEnd) {
    const t = smooth((p - holdEnd) / (1 - holdEnd));
    return { signed: t, settled: 1 - t, entry: 1, exit: t };
  }
  return { signed: 0, settled: 1, entry: 1, exit: 0 };
}

/**
 * Study A optical arch clip-path generator for curved section & footer boundaries.
 * Localized to a shallow `--edge-depth` strip so media & canvases never re-clip.
 */
export function buildOpticalArchClip(
  progress: number,
  options: {
    crestStart?: number;
    crestEnd?: number;
    spread?: number;
    amplitude?: number;
    edge?: 'top' | 'bottom';
    samples?: number;
  } = {},
): string {
  const {
    crestStart = 0.66,
    crestEnd = 0.36,
    spread = 0.64,
    amplitude = 0.94,
    edge = 'top',
    samples = 24,
  } = options;

  const p = Math.max(0, Math.min(1, progress));
  const ease = p * p * (3 - 2 * p);
  const crest = crestStart + (crestEnd - crestStart) * ease;
  const archStrength = Math.sin(ease * Math.PI * 0.85) * amplitude;
  const baseLift = (1 - ease) * 0.78;

  const pts: string[] = [];
  for (let i = 0; i <= samples; i++) {
    const x = i / samples;
    const dist = (x - crest) / spread;
    const bell = Math.exp(-dist * dist * 1.45);
    const yNorm = Math.max(0, Math.min(1, baseLift + (1 - baseLift) * (1 - bell) * archStrength));
    const yExpr =
      edge === 'top'
        ? `calc(var(--edge-depth) * ${yNorm.toFixed(4)})`
        : `calc(100% - var(--edge-depth) * ${yNorm.toFixed(4)})`;
    pts.push(`${(x * 100).toFixed(2)}% ${yExpr}`);
  }

  if (edge === 'top') {
    return `polygon(${pts.join(',')},100% 100%,0% 100%)`;
  }
  return `polygon(0% 0%,100% 0%,${pts.reverse().join(',')})`;
}

/**
 * Gentle fine-pointer reflection coordinates (`--surface-light-x/y`).
 * Completely inert on touch or when reduced/paused motion is active.
 */
export function mountPointerLight(
  elements: Iterable<HTMLElement>,
  getReduced: () => boolean = isMotionReduced,
): () => void {
  const canHover =
    typeof window !== 'undefined' &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!canHover) return () => {};

  const cleanups: Array<() => void> = [];

  for (const el of elements) {
    const onMove = (event: PointerEvent) => {
      if (getReduced() || event.pointerType !== 'mouse') return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const x = Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100));
      const y = Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100));
      el.style.setProperty('--surface-light-x', `${x.toFixed(1)}%`);
      el.style.setProperty('--surface-light-y', `${y.toFixed(1)}%`);
      el.dataset.pointerActive = 'true';
    };

    const onLeave = () => {
      el.dataset.pointerActive = 'false';
      el.style.setProperty('--surface-light-x', '62%');
      el.style.setProperty('--surface-light-y', '34%');
    };

    el.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerleave', onLeave);
    cleanups.push(() => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    });
  }

  return () => {
    for (const fn of cleanups) fn();
  };
}
