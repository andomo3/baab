(() => {
  const hero = document.querySelector('[data-hero]');
  requestAnimationFrame(() => hero?.classList.add('hero-loaded'));

  // Keyboard and touch users can interact before the entrance completes.
  function finishEntrance(event) {
    const group = event.target.closest('.hero__portrait, .hero__langs, .hero__actions, .top-nav, .mob-nav, .ide, .info-row');
    if (!group) return;
    for (const effect of group.getAnimations({ subtree: true })) {
      if (['enter', 'fade-in', 'extend-rule'].includes(effect.animationName)) effect.finish();
    }
  }
  document.addEventListener('focusin', finishEntrance);
  document.addEventListener('pointerdown', finishEntrance);

  // Stagger only rows that actually enter the viewport together.
  // Content stays readable when the observer or animations are unavailable.
  if (!('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(entries => {
    let delay = 0;
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      target.style.setProperty('--delay', delay + 'ms');
      target.classList.add('reveal');
      delay = Math.min(delay + 55, 165);
    }
  }, { root: document.querySelector('.main') });

  document.querySelectorAll('.role-row, .rule-head').forEach(row => observer.observe(row));
})();
