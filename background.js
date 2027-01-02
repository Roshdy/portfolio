/* Live systems-diagram background, plus the pointer light on cards.
   Traces are routed on a grid like a circuit board and drawn once to an
   offscreen canvas. Each frame only adds the moving packets and the lit
   area around the pointer. */
(function () {
  const canvas = document.getElementById('canvas-bg');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const base = document.createElement('canvas');
  const baseCtx = base.getContext('2d');
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const CELL = 44;
  const LIGHT_RADIUS = 190;
  const DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];

  let W = 0, H = 0, dpr = 1, traces = [], packets = [], colors, frame = 0, last = 0;
  const pointer = { x: 0, y: 0, active: false };

  function readColors() {
    const light = root.getAttribute('data-theme') === 'light';
    colors = light
      ? { line: '81,71,224', live: '0,122,98', dot: .2, trace: .2, lit: .5 }
      : { line: '143,135,255', live: '0,212,170', dot: .17, trace: .2, lit: .6 };
  }

  /* Walk the grid, turning by 45 degrees at most, never reusing a cell. */
  function route(used, cols, rows) {
    let x = Math.floor(Math.random() * cols), y = Math.floor(Math.random() * rows);
    let dir = Math.floor(Math.random() * 4) * 2;
    const points = [];
    const length = 7 + Math.floor(Math.random() * 12);
    for (let i = 0; i < length; i++) {
      const key = x + ',' + y;
      if (x < 0 || y < 0 || x > cols || y > rows || used.has(key)) break;
      used.add(key);
      points.push({ x: x * CELL, y: y * CELL });
      if (dir % 2) dir = (dir + (Math.random() < .5 ? 1 : 7)) % 8;
      else if (Math.random() < .3) dir = (dir + (Math.random() < .5 ? 1 : 7)) % 8;
      x += DIRS[dir][0];
      y += DIRS[dir][1];
    }
    if (points.length < 4) return null;
    let total = 0;
    const at = [0];
    for (let i = 1; i < points.length; i++) {
      total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
      at.push(total);
    }
    return { points, at, total };
  }

  function pointAt(trace, distance) {
    const d = Math.max(0, Math.min(trace.total, distance));
    let i = 1;
    while (i < trace.at.length - 1 && trace.at[i] < d) i++;
    const a = trace.points[i - 1], b = trace.points[i];
    const t = (d - trace.at[i - 1]) / (trace.at[i] - trace.at[i - 1]);
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  }

  function strokeTrace(c, trace) {
    c.beginPath();
    trace.points.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
    c.stroke();
  }

  function drawBase() {
    baseCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    baseCtx.clearRect(0, 0, W, H);
    baseCtx.fillStyle = `rgba(${colors.line},${colors.dot})`;
    for (let x = 0; x <= W; x += CELL) {
      for (let y = 0; y <= H; y += CELL) baseCtx.fillRect(x - .75, y - .75, 1.5, 1.5);
    }
    baseCtx.lineWidth = 1;
    baseCtx.strokeStyle = `rgba(${colors.line},${colors.trace})`;
    traces.forEach(trace => {
      strokeTrace(baseCtx, trace);
      [trace.points[0], trace.points[trace.points.length - 1]].forEach(p => {
        baseCtx.clearRect(p.x - 3, p.y - 3, 6, 6);
        baseCtx.strokeRect(p.x - 3, p.y - 3, 6, 6);
      });
    });
  }

  function build() {
    const cols = Math.floor(W / CELL), rows = Math.floor(H / CELL);
    const used = new Set();
    const wanted = Math.round(cols * rows / 17);
    traces = [];
    for (let tries = 0; traces.length < wanted && tries < wanted * 6; tries++) {
      const trace = route(used, cols, rows);
      if (trace) traces.push(trace);
    }
    packets = traces.filter((_, i) => i % 2 === 0).map(trace => ({
      trace,
      pos: Math.random() * trace.total,
      speed: 45 + Math.random() * 65,
      color: Math.random() < .65 ? 'live' : 'line'
    }));
  }

  function resize() {
    const width = window.innerWidth, height = window.innerHeight;
    /* Mobile address bars change the height while scrolling: ignore that. */
    if (width === W && Math.abs(height - H) < 130) return;
    W = width;
    H = height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    [canvas, base].forEach(c => { c.width = W * dpr; c.height = H * dpr; });
    /* Fix the drawn size too, so an ignored height change cannot stretch it. */
    canvas.style.height = H + 'px';
    build();
    drawBase();
    render(0);
  }

  function render(seconds) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(base, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (pointer.active) {
      const glow = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, LIGHT_RADIUS);
      glow.addColorStop(0, `rgba(${colors.live},${colors.lit})`);
      glow.addColorStop(1, `rgba(${colors.live},0)`);
      ctx.strokeStyle = glow;
      ctx.lineWidth = 1.25;
      traces.forEach(trace => strokeTrace(ctx, trace));
    }

    packets.forEach(p => {
      p.pos += p.speed * seconds;
      if (p.pos > p.trace.total + 60) p.pos = 0;
      const rgb = colors[p.color];
      for (let i = 9; i >= 0; i--) {
        const d = p.pos - i * 5;
        if (d < 0 || d > p.trace.total) continue;
        const at = pointAt(p.trace, d);
        const size = i ? 2 : 4;
        ctx.fillStyle = `rgba(${rgb},${(1 - i / 10) * .8})`;
        ctx.fillRect(at.x - size / 2, at.y - size / 2, size, size);
      }
    });
  }

  function loop(now) {
    const seconds = Math.min((now - last) / 1000, .05);
    last = now;
    render(seconds);
    frame = requestAnimationFrame(loop);
  }

  function start() {
    cancelAnimationFrame(frame);
    if (reduced.matches || document.hidden) { render(0); return; }
    last = performance.now();
    frame = requestAnimationFrame(loop);
  }

  readColors();
  resize();
  start();

  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', start);
  reduced.addEventListener('change', start);
  new MutationObserver(() => { readColors(); drawBase(); render(0); })
    .observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  /* ── Pointer light ─────────────────────────────────────────────── */
  const CARDS = '.hero-card, .achievement-card, .exp-card, .project-card, .cert-card, .edu-card, .lang-card, .contact-item';
  if (window.matchMedia('(hover: hover)').matches) {
    window.addEventListener('pointermove', event => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.active = !reduced.matches;
      const card = event.target.closest && event.target.closest(CARDS);
      if (!card) return;
      const box = card.getBoundingClientRect();
      card.style.setProperty('--mx', event.clientX - box.left + 'px');
      card.style.setProperty('--my', event.clientY - box.top + 'px');
    }, { passive: true });
    root.addEventListener('pointerleave', () => { pointer.active = false; });
  }
})();
