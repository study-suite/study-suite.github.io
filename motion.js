// Apple-style scrolling. One iPhone stays pinned beside the three apps; as each app comes
// up, the phone's screen crossfades to that app's recording and plays it. The features
// light up one at a time as they reach the middle of the screen. The hero's phones spread
// a little as you leave it. Everything else rises in once as it comes into view.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const small = matchMedia('(max-width: 860px)');

  // Rise in once on view.
  const targets = document.querySelectorAll('.reveal, .phones, .chalk');
  if ('IntersectionObserver' in window) {
    const seen = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    targets.forEach((el) => seen.observe(el));
  } else {
    targets.forEach((el) => el.classList.add('in'));
  }

  const clamp = (v) => Math.min(1, Math.max(0, v));
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const hero = document.querySelector('.hero');
  const phones = document.querySelector('.phones');
  const tour = document.querySelector('.tour');
  const device = document.querySelector('.device');
  const apps = [...document.querySelectorAll('.tour .app')];
  const screens = [...document.querySelectorAll('.device .screen')];
  const items = [...document.querySelectorAll('.tour .features li')];

  let current = -1;
  let visible = false;
  function show(i) {
    if (i === current) return;
    current = i;
    screens.forEach((v, j) => {
      v.classList.toggle('on', j === i);
      if (j !== i) v.pause();
    });
    play();
  }
  function play() {
    const v = screens[current];
    if (!v || reduce.matches || small.matches || !visible) return;
    v.currentTime = 0;
    v.play().catch(() => {});   // autoplay refused: the poster stays, which is fine
  }

  // Only play while the phone is on screen.
  if (device && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => {
      const was = visible;
      visible = e.isIntersecting;
      if (visible && !was) play();
      if (!visible) screens.forEach((v) => v.pause());
    }, { threshold: 0.2 }).observe(device);
  }

  let queued = false;
  function frame() {
    queued = false;
    const vh = innerHeight;
    const still = reduce.matches || small.matches;

    if (hero && phones) {
      const h = still ? 0 : clamp(-hero.getBoundingClientRect().top / (hero.offsetHeight * 0.6));
      phones.style.setProperty('--h', ease(h).toFixed(3));
    }

    if (tour && device) {
      // The phone settles in as the tour scrolls into view.
      const enter = still ? 1 : clamp(1 - tour.getBoundingClientRect().top / vh);
      device.style.setProperty('--e', ease(enter).toFixed(3));

      // The app whose block holds the middle of the screen owns the phone.
      let pick = 0;
      apps.forEach((a, i) => { if (a.getBoundingClientRect().top < vh * 0.5) pick = i; });
      show(pick);
    }

    for (const li of items) {
      li.classList.toggle('on', still || li.getBoundingClientRect().top < vh * 0.72);
    }
  }
  const request = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', request);
  reduce.addEventListener?.('change', request);
  small.addEventListener?.('change', request);
  frame();
})();
