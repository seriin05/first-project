/* Skills as strands of letter beads: a small rope simulation on a 2D canvas. */
window.makeBeads = function (canvas, words, still) {
  const ctx = canvas.getContext('2d');
  const looks = [
    { hi: '#ffffff', lo: '#f3cfd6', edge: '#c98d9c', ink: '#3d0a1f' },
    { hi: '#7d2346', lo: '#3d0a1f', edge: '#22030f', ink: '#ffc6d2' },
    { hi: '#f58aa3', lo: '#cf3f66', edge: '#9a2146', ink: '#fff5ee' },
  ];
  let W = 0, H = 0, dpr = 1, S = 44, strands = [], sprites = new Map(), grab = null, ptr = null;

  const sprite = (ch, k) => {
    const id = ch + k; if (sprites.has(id)) return sprites.get(id);
    const c = document.createElement('canvas'), n = Math.ceil(S * 1.3 * dpr); c.width = c.height = n;
    const x = c.getContext('2d'); x.scale(dpr, dpr); x.translate((S * 1.3) / 2, (S * 1.3) / 2);
    const h = S * 0.47;
    if (ch === '*' || ch === ' ') {
      const r = ch === '*' ? S * 0.27 : S * 0.2, g = x.createRadialGradient(-r * 0.4, -r * 0.5, r * 0.05, 0, 0, r * 1.05);
      g.addColorStop(0, '#fffbe6'); g.addColorStop(0.3, '#ffd873'); g.addColorStop(0.72, '#c98524'); g.addColorStop(1, '#6d3c0c');
      x.fillStyle = 'rgba(61,10,31,.22)'; x.beginPath(); x.arc(r * 0.25, r * 0.4, r, 0, 7); x.fill();
      x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill();
    } else {
      const l = looks[k], box = (e, dx = 0, dy = 0) => { x.beginPath(); x.roundRect(-h + e + dx, -h + e + dy, 2 * (h - e), 2 * (h - e), (h - e) * 0.52); };
      x.fillStyle = 'rgba(61,10,31,.24)'; box(0, S * 0.05, S * 0.09); x.fill();
      x.fillStyle = l.edge; box(0); x.fill();
      const g = x.createLinearGradient(-h, -h, h * 0.8, h); g.addColorStop(0, l.hi); g.addColorStop(1, l.lo);
      x.fillStyle = g; box(S * 0.035, -S * 0.012, -S * 0.018); x.fill();
      x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.ellipse(-h * 0.5, -h * 0.62, h * 0.32, h * 0.13, -0.5, 0, 7); x.fill();
      x.fillStyle = l.ink; x.font = `700 ${S * 0.58}px Kalnia, Georgia, serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
      const m = x.measureText(ch); x.fillText(ch, 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    }
    sprites.set(id, c); return c;
  };

  function build() {
    const r = canvas.getBoundingClientRect(); if (!r.width) return;
    W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = W * dpr; canvas.height = H * dpr; sprites.clear();
    const col = W / words.length; S = Math.min(col * 0.8, (H - 60) / 13.4, 66);
    strands = words.map((w, i) => {
      const chars = ['*', ...w, '*'], x = col * (i + 0.5);
      const len = chars.reduce((s, c) => s + (c === '*' || c === ' ' ? 0.56 : 0.96) * S, 0);
      const lead = Math.max(26, (H - 60 - len) * [0.35, 0.55, 0.62, 0.8, 0.3, 0.5][i % 6]);
      const n = [{ x, y: 14, fix: true }], gaps = [];
      const threads = Math.max(2, Math.round(lead / 30));
      for (let k = 1; k <= threads; k++) { n.push({ x, y: 14 + (lead * k) / threads }); gaps.push(lead / threads); }
      let prev = null;
      chars.forEach((c) => {
        const hs = (c === '*' || c === ' ' ? 0.28 : 0.48) * S, d = prev === null ? hs : prev + hs; prev = hs;
        const y = n[n.length - 1].y + d; n.push({ x, y, ch: c }); gaps.push(d);
      });
      n.forEach((p) => { p.px = p.x; p.py = p.y; });
      return { n, gaps, k: i % 3, ph: i * 1.3 };
    });
  }

  let t = 0;
  function step(dt) {
    t += dt;
    for (const s of strands) {
      const wind = Math.sin(t * 0.9 + s.ph) * 26 + Math.sin(t * 2.1 + s.ph * 2) * 9;
      s.n.forEach((p, i) => {
        if (p.fix) return;
        const vx = (p.x - p.px) * 0.988, vy = (p.y - p.py) * 0.988; p.px = p.x; p.py = p.y;
        p.x += vx + wind * dt * dt * (i / s.n.length); p.y += vy + 1500 * dt * dt;
        if (ptr && ptr.moved && !grab) {
          const dx = p.x - ptr.x, dy = p.y - ptr.y, d = Math.hypot(dx, dy);
          if (d < S * 0.9) { p.x += ptr.vx * 0.35 * (1 - d / (S * 0.9)); p.y += ptr.vy * 0.15 * (1 - d / (S * 0.9)); }
        }
      });
      for (let it = 0; it < 14; it++) {
        if (grab && grab.s === s && ptr) { grab.p.x += (ptr.x - grab.p.x) * 0.6; grab.p.y += (ptr.y - grab.p.y) * 0.6; }
        for (let i = 1; i < s.n.length; i++) {
          const a = s.n[i - 1], b = s.n[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - s.gaps[i - 1]) / d;
          const wa = a.fix ? 0 : 0.5, wb = a.fix ? 1 : 0.5; a.x += dx * f * wa; a.y += dy * f * wa; b.x -= dx * f * wb; b.y -= dy * f * wb;
        }
      }
    }
    /* neighbouring strands bump into each other */
    for (let a = 0; a < strands.length - 1; a++) for (const p of strands[a].n) if (p.ch) for (const q of strands[a + 1].n) if (q.ch) {
      const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy), m = S * 0.95;
      if (d < m && d > 0.01) { const f = ((m - d) / d) * 0.4; p.x -= dx * f; p.y -= dy * f; q.x += dx * f; q.y += dy * f; }
    }
    if (ptr) { ptr.moved = false; }
  }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const g = ctx.createLinearGradient(0, 8, 0, 20); g.addColorStop(0, '#fff1c0'); g.addColorStop(0.35, '#f0b64c'); g.addColorStop(1, '#8f5414');
    ctx.fillStyle = 'rgba(61,10,31,.16)'; ctx.beginPath(); ctx.roundRect(10, 13, W - 16, 11, 6); ctx.fill();
    ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(8, 9, W - 16, 10, 5); ctx.fill();
    for (const s of strands) { ctx.strokeStyle = '#c98524'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(s.n[0].x, 14, 5, 9, 0, 0, 7); ctx.stroke(); }
    for (const s of strands) {
      ctx.strokeStyle = '#8f3a56'; ctx.lineWidth = Math.max(1.6, S * 0.045); ctx.lineJoin = 'round'; ctx.beginPath();
      s.n.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke();
      s.n.forEach((p, i) => {
        if (!p.ch) return;
        const a = s.n[i - 1], b = s.n[i + 1] || p, r = Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2, z = S * 1.3;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(r); ctx.drawImage(sprite(p.ch, s.k), -z / 2, -z / 2, z, z); ctx.restore();
      });
    }
  }

  const pos = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const move = (e) => { const [x, y] = pos(e); ptr = ptr ? { x, y, vx: x - ptr.x, vy: y - ptr.y, moved: true } : { x, y, vx: 0, vy: 0, moved: false }; };
  canvas.addEventListener('pointerdown', (e) => {
    ptr = null; move(e); let best = S * 0.9;
    for (const s of strands) for (const p of s.n) if (p.ch) { const d = Math.hypot(p.x - ptr.x, p.y - ptr.y); if (d < best) { best = d; grab = { s, p }; } }
    if (grab) { try { canvas.setPointerCapture(e.pointerId); } catch {} api.onGrab && api.onGrab(strands.indexOf(grab.s)); }
  });
  canvas.addEventListener('pointermove', move);
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) canvas.addEventListener(n, () => { grab = null; ptr = null; });

  const api = { build, step, draw, nudge(v) { for (const s of strands) for (const p of s.n) if (!p.fix) p.px -= v * (0.5 + 0.5 * Math.random()); } };
  build(); draw();
  let last = 0, on = false, raf = 0;
  const loop = (now) => { if (!on) return; const dt = Math.min(0.033, (now - last) / 1000 || 0.016); last = now; step(dt / 2); step(dt / 2); draw(); raf = requestAnimationFrame(loop); };
  const seen = new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting && !still; if (on && !was) { last = performance.now(); api.nudge(5); raf = requestAnimationFrame(loop); } });
  seen.observe(canvas);
  let w0 = canvas.clientWidth;
  const size = new ResizeObserver(() => { if (canvas.clientWidth !== w0) { w0 = canvas.clientWidth; build(); draw(); } });
  size.observe(canvas);
  return api;
};
