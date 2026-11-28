import { mountChapterEdges } from '../utils/chapter-edge';

const scene = document.querySelector<HTMLElement>('.studio-footer__scene');
if (scene) {
  mountFooter(scene);
  mountChapterEdges([scene.closest<HTMLElement>('.studio-footer')!]);
}

function mountFooter(scene: HTMLElement) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  const film = scene.querySelector('video')!;
  const control = scene.querySelector<HTMLButtonElement>('.studio-footer__motion')!;
  let visible = false;
  let requested = false;
  let paused = false;
  let frame = 0;

  function updateDepth() {
    frame = 0;
    const bounds = scene.getBoundingClientRect();
    const passage = Math.max(0, Math.min(1, (innerHeight - bounds.top) / (innerHeight + bounds.height)));
    scene.style.setProperty('--footer-offset', (11 - passage * 22) + '%');
  }

  function scheduleDepth() {
    if (!frame && visible && !paused && !motion.matches) frame = requestAnimationFrame(updateDepth);
  }

  function updateMotion() {
    const moving = visible && !paused && !motion.matches && !document.hidden;
    scene.classList.toggle('is-moving', moving);

    if (!moving || saveData) {
      requested = false;
      film.pause();
      return;
    }

    if (!film.hasAttribute('src')) film.src = film.dataset.src!;
    if (requested) return;
    requested = true;
    void film.play().catch(() => scene.classList.remove('is-playing'));
  }

  function releaseReflection() {
    scene.style.removeProperty('--reflect-x');
    scene.style.removeProperty('--reflect-y');
  }

  control.hidden = motion.matches;
  control.addEventListener('click', () => {
    paused = !paused;
    control.textContent = paused ? 'Resume light' : 'Pause light';
    if (paused) releaseReflection();
    updateMotion();
    scheduleDepth();
  });

  film.addEventListener('playing', () => scene.classList.add('is-playing'));
  film.addEventListener('error', () => scene.classList.remove('is-playing'));
  document.addEventListener('visibilitychange', updateMotion);
  motion.addEventListener('change', () => {
    control.hidden = motion.matches;
    if (motion.matches) releaseReflection();
    updateMotion();
    scheduleDepth();
  });
  window.addEventListener('scroll', scheduleDepth, { passive: true });
  window.addEventListener('resize', scheduleDepth);
  scene.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || motion.matches || paused) return;
    const bounds = scene.getBoundingClientRect();
    scene.style.setProperty('--reflect-x', ((event.clientX - bounds.left) / bounds.width * 100) + '%');
    scene.style.setProperty('--reflect-y', ((event.clientY - bounds.top) / bounds.height * 100) + '%');
  });
  scene.addEventListener('pointerleave', releaseReflection);

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updateMotion();
    scheduleDepth();
  }).observe(scene);

  const entrance = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    entrance.disconnect();
    if (motion.matches) return;

    const easing = 'cubic-bezier(.18,.76,.24,1)';
    scene.querySelectorAll('.studio-footer__line > *').forEach((line, index) => {
      line.animate([{ transform: 'translateY(107%) skewY(3deg)' }, { transform: 'none' }],
        { duration: 1220, delay: index * 190, easing, fill: 'backwards' });
    });
    scene.querySelector('.studio-footer__contact')?.animate(
      [{ transform: 'translateY(16px)', opacity: .5 }, { transform: 'none', opacity: 1 }],
      { duration: 1050, delay: 180, easing },
    );
  }, { threshold: .24 });
  entrance.observe(scene);
}
