(() => {
  const gallery = document.querySelector('.hero__portrait');
  const frame = gallery.querySelector('.hero__frame');
  const strip = gallery.querySelector('.filmstrip');
  const caption = gallery.querySelector('.photo-caption');
  const play = gallery.querySelector('.photo-play');
  const next = gallery.querySelector('.photo-next');
  const names = ['portrait', 'hackmit', 'service', 'brotherhood', 'desk', 'gathering', 'relations', 'waffles'];
  const titles = { portrait: 'Abba Ndomo', hackmit: 'HackMIT', waffles: 'Waffle House' };
  let current = 0;
  let requested = 0;
  let timer;

  const buttons = names.map((name, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.style.setProperty('--order', index);
    const thumb = new Image();
    thumb.alt = '';
    thumb.src = 'photos/thumbs/' + name + '.webp';
    button.append(thumb);
    button.addEventListener('click', () => select(index));
    strip.append(button);
    return button;
  });

  function label() {
    const labels = names.map(name => titles[name] || i18n.t('photos.' + name));
    buttons.forEach((button, i) => button.setAttribute('aria-label', labels[i]));
    const text = 'Fig. ' + String(current + 1).padStart(2, '0') + ' / ' + labels[current];
    if (caption.textContent !== text) {
      const line = document.createElement('span');
      line.textContent = text;
      caption.replaceChildren(line);
    }
    frame.querySelector('.selected').alt = current ? labels[current] : i18n.t('portrait.alt');
    play.textContent = i18n.t(timer ? 'photos.pause' : 'photos.play');
    caption.setAttribute('aria-live', timer ? 'off' : 'polite');
  }

  function stop() {
    clearInterval(timer);
    timer = null;
    label();
  }

  // Keep the current photo visible until the selected full-size file is ready.
  async function select(index, automatic = false) {
    if (!automatic) stop();
    requested = (index + names.length) % names.length;
    const target = requested;
    const name = names[target];
    let image = frame.querySelector('[data-photo="' + name + '"]');
    if (!image) {
      image = new Image();
      image.draggable = false;
      image.dataset.photo = name;
      image.src = 'photos/' + name + '.webp';
      try {
        await image.decode();
      } catch {
        image.src = buttons[target].firstChild.src;
      }
      if (requested !== target) return;
      frame.append(image);
      // Establish the initial opacity before starting the crossfade.
      image.getBoundingClientRect();
    }
    current = target;
    for (const photo of frame.children) {
      photo.classList.toggle('selected', photo === image);
      photo.setAttribute('aria-hidden', String(photo !== image));
    }
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === current)));
    const button = buttons[current];
    strip.scrollLeft = button.offsetLeft - buttons[0].offsetLeft;
    strip.scrollTop = button.offsetTop - buttons[0].offsetTop;
    label();
  }

  frame.firstElementChild.dataset.photo = names[0];
  play.hidden = next.hidden = false;
  select(0);
  i18n.onChange(label);
  next.addEventListener('click', () => select(requested + 1));
  play.addEventListener('click', () => {
    if (timer) return stop();
    timer = setInterval(() => select(current + 1, true), 6000);
    label();
  });
  gallery.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    select(requested + (event.key === 'ArrowLeft' ? -1 : 1));
    if (strip.contains(event.target)) buttons[requested].focus({ preventScroll: true });
  });
  let start;
  frame.addEventListener('pointerdown', event => {
    if (!event.isPrimary) return;
    start = event.clientX;
    frame.setPointerCapture(event.pointerId);
  });
  frame.addEventListener('pointerup', event => {
    if (!event.isPrimary || !frame.hasPointerCapture(event.pointerId)) return;
    const dx = event.clientX - start;
    if (Math.abs(dx) > 40) select(requested + (dx < 0 ? 1 : -1));
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && timer) stop();
  }).observe(gallery);
})();
