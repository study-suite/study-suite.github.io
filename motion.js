// Things rise in once as they come into view: the hero on load, each section as you scroll.
// The chalk underline draws itself after the headline. Nothing loops.
(() => {
  const targets = document.querySelectorAll('.reveal, .phones, .chalk');
  if (!('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('in'));
    return;
  }
  const seen = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in');
      seen.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  targets.forEach((el) => seen.observe(el));
})();
