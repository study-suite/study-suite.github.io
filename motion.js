// Apple-style motion.
// - Things rise in once as they come into view; the hero's phones spread as you leave it.
// - Get the highlights: the card in view plays its clip, the dot fills as it plays, and when
//   it ends the next card slides in. Play/pause stops the whole thing.
// - One phone, three apps: tapping a pill opens it and the same phone changes screen and
//   zooms in on what the pill is about.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  // Clips follow the page's light or dark look: videos have no <picture>, so swap the
  // source here (and again if the look changes while the page is open).
  const darkMQ = matchMedia('(prefers-color-scheme: dark)');
  function matchScheme() {
    document.querySelectorAll('video[data-dark-src]').forEach((v) => {
      v.dataset.lightSrc ??= v.getAttribute('src');
      v.dataset.lightPoster ??= v.getAttribute('poster');
      const src = darkMQ.matches ? v.dataset.darkSrc : v.dataset.lightSrc;
      if (v.getAttribute('src') === src) return;
      const wasPlaying = !v.paused;
      v.poster = darkMQ.matches ? v.dataset.darkPoster : v.dataset.lightPoster;
      v.src = src;
      if (wasPlaying) v.play().catch(() => {});
    });
  }
  matchScheme();
  darkMQ.addEventListener?.('change', matchScheme);
  const small = matchMedia('(max-width: 860px)');

  // Rise in once on view.
  const targets = document.querySelectorAll('.reveal, .phones, .chalk');
  const io = 'IntersectionObserver' in window;
  if (io) {
    const seen = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    targets.forEach((el) => seen.observe(el));
  } else {
    targets.forEach((el) => el.classList.add('in'));
  }

  const clamp = (v) => Math.min(1, Math.max(0, v));
  const ease = (t) => 1 - Math.pow(1 - t, 3);

  // Hero phones spread a little as you scroll away.
  const hero = document.querySelector('.hero');
  const phones = document.querySelector('.phones');
  let queued = false;
  function frame() {
    queued = false;
    if (hero && phones) {
      const h = reduce.matches || small.matches ? 0 : clamp(-hero.getBoundingClientRect().top / (hero.offsetHeight * 0.6));
      phones.style.setProperty('--h', ease(h).toFixed(3));
    }
  }
  const request = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', request);
  frame();

  // Get the highlights.
  const gallery = document.querySelector('.gallery');
  if (gallery) {
    const cards = [...gallery.querySelectorAll('.card')];
    const videos = cards.map((c) => c.querySelector('video'));
    const dots = [...document.querySelectorAll('.dots button')];
    const toggle = document.querySelector('.playpause');
    let active = -1;
    let playing = !reduce.matches;
    let inView = false;

    const setDots = () => dots.forEach((d, i) => {
      d.classList.toggle('on', i === active);
      d.setAttribute('aria-selected', i === active);
    });
    function playActive() {
      videos.forEach((v, i) => { if (i !== active) v.pause(); });
      const v = videos[active];
      if (!v) return;
      if (playing && inView) v.play().catch(() => {}); else v.pause();
    }
    function activate(i, restart) {
      if (i === active && !restart) return;
      active = i;
      cards.forEach((c, j) => c.classList.toggle('on', j === i));
      setDots();
      const v = videos[i];
      if (v) v.currentTime = 0;
      playActive();
    }
    const goTo = (i) => {
      const left = cards[i].offsetLeft - gallery.offsetLeft - parseFloat(getComputedStyle(gallery).paddingLeft);
      gallery.scrollTo({ left });
    };

    // Which card is in front: the one most in view.
    const front = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) activate(cards.indexOf(e.target));
    }, { root: gallery, threshold: 0.6 });
    cards.forEach((c) => front.observe(c));
    new IntersectionObserver(([e]) => { inView = e.isIntersecting; playActive(); }, { threshold: 0.35 }).observe(gallery);

    // The dot fills smoothly as the clip plays (every frame, not on the browser's slow
    // timeupdate ticks); at the end the next card comes in.
    let ticking = false;
    function tick() {
      const v = videos[active];
      if (v && v.duration) dots[active]?.style.setProperty('--p', (v.currentTime / v.duration).toFixed(4));
      if (v && !v.paused && !v.ended) requestAnimationFrame(tick); else ticking = false;
    }
    videos.forEach((v, i) => {
      v.addEventListener('playing', () => { if (!ticking) { ticking = true; requestAnimationFrame(tick); } });
      v.addEventListener('ended', () => {
        dots[i]?.style.setProperty('--p', 1);
        if (!playing || i !== active) return;
        if (i < cards.length - 1) goTo(i + 1);
        else { playing = false; toggle.classList.add('paused'); toggle.setAttribute('aria-label', 'Play'); }
      });
    });
    dots.forEach((d, i) => d.addEventListener('click', () => {
      dots.forEach((x) => x.style.setProperty('--p', 0));
      goTo(i);
    }));
    toggle?.addEventListener('click', () => {
      if (!playing && active === cards.length - 1 && videos[active].ended) {
        playing = true;
        dots.forEach((x) => x.style.setProperty('--p', 0));
        if (active === 0) activate(0, true); else goTo(0);
      } else {
        playing = !playing;
      }
      toggle.classList.toggle('paused', !playing);
      toggle.setAttribute('aria-label', playing ? 'Pause' : 'Play');
      playActive();
    });
    if (!playing) { toggle?.classList.add('paused'); toggle?.setAttribute('aria-label', 'Play'); }
    activate(0);
  }

  // One phone, three apps.
  const viewer = document.querySelector('.viewer');
  if (viewer) {
    const pills = [...viewer.querySelectorAll('.pills li')];
    const device = viewer.querySelector('.viewer-stage .device');
    const screens = [...device.querySelectorAll('.screen')];
    const up = viewer.querySelector('.step.up');
    const down = viewer.querySelector('.step.down');
    let current = 0;

    function select(i) {
      current = i;
      const li = pills[i];
      pills.forEach((p, j) => {
        p.classList.toggle('on', j === i);
        p.querySelector('button').setAttribute('aria-expanded', j === i);
      });
      screens.forEach((s) => s.classList.toggle('on', s.dataset.name === li.dataset.screen));
      // Zoom so the point (fx, fy) of the phone sits where the phone's middle was.
      const [s, fx, fy] = li.dataset.zoom.split(',').map(Number);
      device.style.transform = s === 1 ? '' :
        `translate(${(-(fx - 0.5) * s * 100).toFixed(2)}%, ${(-(fy - 0.5) * s * 100).toFixed(2)}%) scale(${s})`;
      up.disabled = i === 0;
      down.disabled = i === pills.length - 1;
    }
    pills.forEach((p, i) => p.querySelector('button').addEventListener('click', () => select(i)));
    up.addEventListener('click', () => current > 0 && select(current - 1));
    down.addEventListener('click', () => current < pills.length - 1 && select(current + 1));
    select(0);
  }
})();
