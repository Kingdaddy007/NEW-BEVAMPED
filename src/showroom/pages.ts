const motion = matchMedia('(prefers-reduced-motion: reduce)');
const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;

const entrance = new IntersectionObserver((entries, observer) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    observer.unobserve(entry.target);
    if (motion.matches) continue;

    entry.target.querySelectorAll('.type-ink').forEach((line, index) => {
      line.animate(
        [{ transform: 'translateY(102%) skewY(2deg)' }, { transform: 'none' }],
        { duration: 780, delay: 105 * index, easing: 'cubic-bezier(.17,.79,.25,1)', fill: 'backwards' },
      );
    });
  }
}, { rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('[data-reveal]').forEach(heading => entrance.observe(heading));

for (const recording of document.querySelectorAll<HTMLDetailsElement>('.recording')) {
  const player = recording.querySelector('video')!;
  recording.addEventListener('toggle', () => {
    if (recording.open && !player.hasAttribute('src')) {
      player.src = matchMedia('(max-width: 760px)').matches
        ? player.dataset.mobileSrc ?? player.dataset.src!
        : player.dataset.src!;
    }
    if (!recording.open) player.pause();
  });
}

const montage = document.querySelector<HTMLVideoElement>('.work-feature video');
if (montage && !saveData) {
  let visible = false;
  montage.addEventListener('playing', () => montage.classList.add('playing'));
  montage.addEventListener('pause', () => montage.classList.remove('playing'));
  function playVisible() {
    if (!visible || document.hidden || motion.matches || montage!.ended) {
      montage!.pause();
    } else {
      if (!montage!.hasAttribute('src')) montage!.src = montage!.dataset.src!;
      void montage!.play().catch(() => {});
    }
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .62;
    playVisible();
  }, { threshold: .62 }).observe(montage);
  document.addEventListener('visibilitychange', playVisible);
  motion.addEventListener('change', playVisible);
}

const preview = document.querySelector<HTMLElement>('.method-demo');
if (preview) {
  const stage = preview.querySelector<HTMLElement>('.method-demo__frame')!;
  for (const button of preview.querySelectorAll<HTMLButtonElement>('button')) {
    button.addEventListener('click', () => {
      stage.dataset.view = button.value;
      preview.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-pressed', 'true');
    });
  }
  preview.querySelector('.method-demo__controls')!.removeAttribute('hidden');
}

const form = document.querySelector<HTMLFormElement>('.contact-form');
if (form) {
  form.hidden = false;
  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    const subject = 'BEVAMPED project inquiry from ' + data.get('name');
    const message = [
      'Hello BEVAMPED,', '', String(data.get('project')), '',
      'Name: ' + data.get('name'), 'Email: ' + data.get('email'),
      data.get('site') ? 'Current site: ' + data.get('site') : '',
    ].join('\n');

    form.querySelector('[role="status"]')!.textContent = 'Your email draft is ready to open. Send it from your email app.';
    location.href = 'mailto:hello@bevamped.studio?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(message);
  });
}
