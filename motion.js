// Apple-style scrolling. Each app section pins while you scroll through it: the phone
// settles in and the features light up one at a time. The hero's phones spread a little
// as you leave it. Everything else rises in once as it comes into view. Nothing loops.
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
  const sections = [...document.querySelectorAll('.scrolly')].map((el) => ({
    el,
    items: [...el.querySelectorAll('.features li')],
  }));

  let queued = false;
  function frame() {
    queued = false;
    const vh = innerHeight;
    const still = reduce.matches || small.matches;

    if (hero && phones) {
      const h = still ? 0 : clamp(-hero.getBoundingClientRect().top / (hero.offsetHeight * 0.6));
      phones.style.setProperty('--h', ease(h).toFixed(3));
    }

    for (const { el, items } of sections) {
      if (still) {
        el.style.removeProperty('--e');
        items.forEach((li) => li.classList.add('on'));
        continue;
      }
      const r = el.getBoundingClientRect();
      // 0 when the section's top reaches the top, 1 when its end leaves.
      const p = clamp(-r.top / (r.height - vh));
      // The phone settles in while the section scrolls into view.
      const enter = clamp(1 - r.top / vh);
      el.style.setProperty('--e', ease(enter).toFixed(3));
      items.forEach((li, i) => li.classList.toggle('on', p >= i / (items.length + 0.5)));
    }
  }
  const request = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', request);
  reduce.addEventListener?.('change', request);
  small.addEventListener?.('change', request);
  frame();
})();
