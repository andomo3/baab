(function () {
  const root = document.querySelector('[data-hero]');
  if (!root || !window.i18n) return;

  const tabs = [...root.querySelectorAll('[data-lang]')];

  // ---- The strip ----
  const mark = (lang) => tabs.forEach((tab) => tab.setAttribute('aria-pressed', String(tab.dataset.lang === lang)));
  mark(i18n.lang());
  i18n.onChange(mark);
  tabs.forEach((tab) => tab.addEventListener('click', () => {
    i18n.set(tab.dataset.lang, { explicit: true });
  }));

  // Move only the visual layers. The link and its focus outline stay put.
  const magnetic = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  root.querySelectorAll('.hero__actions a').forEach(link => {
    function reset() {
      link.style.removeProperty('--pull-x');
      link.style.removeProperty('--pull-y');
    }
    link.addEventListener('pointermove', event => {
      if (!magnetic.matches || event.pointerType === 'touch' || link.matches(':focus-visible')) return;
      const box = link.getBoundingClientRect();
      link.style.setProperty('--pull-x', ((event.clientX - box.left) / box.width - 0.5) * 10 + 'px');
      link.style.setProperty('--pull-y', ((event.clientY - box.top) / box.height - 0.5) * 6 + 'px');
    });
    for (const event of ['pointerleave', 'pointercancel', 'focus', 'click']) link.addEventListener(event, reset);
    magnetic.addEventListener('change', reset);
  });

  const portrait = root.querySelector('.hero__portrait');
  const frame = portrait.querySelector('.hero__frame');
  const resetTilt = () => frame.style.removeProperty('transform');
  portrait.addEventListener('pointermove', event => {
    if (!magnetic.matches || event.pointerType === 'touch') return;
    const box = portrait.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    frame.style.transform = `perspective(850px) rotateX(${-4*y}deg) rotateY(${4*x}deg)`;
  });
  portrait.addEventListener('pointerleave', resetTilt);
  portrait.addEventListener('pointercancel', resetTilt);
  magnetic.addEventListener('change', resetTilt);
})();
