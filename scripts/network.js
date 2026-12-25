// A sparse proximity graph in viewport CSS pixels.
(() => {
  const canvas = document.querySelector('.site-network');
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;

  const lifetime = new AbortController();
  const { signal } = lifetime;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(any-pointer: fine)');
  const cursor = { x: 0, y: 0, active: false, strength: 0 };
  let width, height, spacing, mobile;
  let nodes = [];

  let frame = 0;
  let last = 0;
  let time = 0;

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    mobile = width < 768;
    const scale = Math.min(devicePixelRatio, mobile ? 1.5 : 2, 2400 / Math.max(width, height));
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.fillStyle = ctx.strokeStyle = getComputedStyle(canvas).getPropertyValue('--hero-accent').trim();
    ctx.lineWidth = 0.85;

    // Jitter a grid to leave irregular gaps without large empty patches.
    // A fixed seed keeps the same pattern when returning from another page.
    let seed = 91;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    spacing = Math.max(mobile ? 105 : 122, Math.sqrt(width * height / (mobile ? 32 : 82)));
    const cols = Math.ceil(width / spacing);
    const rows = Math.ceil(height / spacing);
    nodes = Array.from({ length: cols * rows }, (_, i) => ({
      baseX: (i % cols + random()) * width / cols,
      baseY: (Math.floor(i / cols) + random()) * height / rows,
      phase: random() * Math.PI * 2,
      size: 1 + random() * 0.65
    }));
    cursor.active = false;
    sync();
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    const { x, y, strength } = cursor;
    if (strength > 0.01) {
      const glow = ctx.createRadialGradient(x, y, 0, x, y, 300);
      glow.addColorStop(0, '#BBA68B');
      glow.addColorStop(1, 'transparent');
      ctx.save();
      ctx.globalAlpha = strength * 0.14;
      ctx.fillStyle = glow;
      ctx.fillRect(x - 300, y - 300, 600, 600);
      ctx.restore();
    }

    for (const n of nodes) {
      n.x = n.baseX + 17 * Math.sin(time * 0.28 + n.phase);
      n.y = n.baseY + 14 * Math.cos(time * 0.22 + n.phase);
      n.pull = strength * Math.max(0, 1 - Math.hypot(x - n.x, y - n.y) / 240);
      n.x += (x - n.x) * n.pull * 0.35;
      n.y += (y - n.y) * n.pull * 0.35;
    }

    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = 0; j < i; j++) {
        const b = nodes[j];
        const pull = (a.pull + b.pull) / 2;
        const radius = spacing * (1.65 + pull * 0.6);
        const d2 = (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
        if (d2 >= radius * radius) continue;
        ctx.globalAlpha = (1 - d2 / (radius * radius)) * (0.08 + 0.10 * a.x / width + pull * 0.4);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 0.18 + 0.16 * a.x / width + a.pull * 0.55;
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.size + a.pull, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (now - last < (mobile ? 48 : 31)) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    time += dt;
    cursor.strength += (Number(cursor.active) - cursor.strength) * (1 - Math.exp(-8 * dt));
    draw();
  }

  function sync() {
    cancelAnimationFrame(frame);
    cursor.strength = 0;
    cursor.active = false;
    if (document.hidden || !width || !height) return;
    draw();
    if (!reduced.matches) frame = requestAnimationFrame(tick);
  }

  window.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || !fine.matches || reduced.matches) return;
    cursor.x = event.clientX;
    cursor.y = event.clientY;
    cursor.active = true;
  }, { signal, passive: true });
  document.documentElement.addEventListener('pointerleave', () => {
    cursor.active = false;
  }, { signal });

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  document.addEventListener('visibilitychange', sync, { signal });
  reduced.addEventListener('change', sync, { signal });
  window.addEventListener('pagehide', event => {
    if (event.persisted) return; // Keep listeners for back/forward cache restores.
    cancelAnimationFrame(frame);
    observer.disconnect();
    lifetime.abort();
  }, { signal });
})();
