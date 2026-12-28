{
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const P = window.PROJECTS, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
  const SITE = window.SITE, git = SITE.github && 'https://github.com/' + SITE.github;
  const smooth = (t) => t * t * (3 - 2 * t), rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

  /* ---------- project cards ---------- */
  $('#titles').innerHTML = P.map((p, i) => `<h3 id="t${i}">${p.name.map((l) => `<span>${l.replace('&', '&amp;')}</span>`).join(' ')}</h3>`).join('');
  $('#cards').innerHTML = P.map((p, i) => `<article aria-labelledby="t${i}"><div class="say"><p>${p.text}</p>${p.link ? `<a class="btn" href="${p.link}">Visit the site</a>` : `<button class="btn open" type="button" data-i="${i}">View project</button>`}</div><button class="thumb open${p.shots ? ' shot' : ''}" type="button" data-i="${i}" aria-label="View the ${p.name.join(' ').replace('&', 'and')} design"><img src="assets/images/${p.shots ? 'screens/' + p.shots[0] : p.img}" alt="" width="560" height="${p.shots ? 350 : 560}"></button></article>`).join('');
  $('#tabs').innerHTML = P.map((p, i) => `<button type="button" data-i="${i}" aria-label="${p.name.join(' ').replace('&', 'and')}">${p.tab}</button>`).join('');
  $('.steps').innerHTML = P.map(() => '<i></i>').join('');
  const titles = $$('#titles h3'), cards = $$('#cards article'), tabs = $$('#tabs button'), steps = $$('.steps i');
  let current = -1;
  const show = (i) => {
    if (i === current) return; current = i;
    [titles, cards].forEach((l) => l.forEach((e, k) => { e.classList.toggle('on', k === i); }));
    cards.forEach((e, k) => { e.inert = k !== i; });
    tabs.forEach((e, k) => (k === i ? e.setAttribute('aria-current', 'true') : e.removeAttribute('aria-current')));
  };
  show(0);
  /* each title is sized so that its longest line fits */
  const fit = () => titles.forEach((h) => { h.style.fontSize = '100px'; const w = Math.max(...[...h.children].map((s) => s.getBoundingClientRect().width)); h.style.fontSize = ''; h.style.setProperty('--r', (w / 100).toFixed(3)); });
  const goTo = (i) => scrollTo({ top: steps[i].getBoundingClientRect().top + scrollY, behavior: still ? 'auto' : 'smooth' });
  $('#tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) goTo(+b.dataset.i); });

  /* ---------- sound: each charm is one note of a music box ---------- */
  let audio = null, soundOn = false;
  const notes = [659.25, 783.99, 880, 987.77, 1174.66, 1318.51, 1567.98];
  const chime = (i, vol = 0.16) => {
    if (!soundOn || !audio) return;
    const t = audio.currentTime, f = notes[((i % 7) + 7) % 7];
    for (const [m, v, d] of [[1, 1, 1.9], [2.01, 0.34, 1.1], [5.4, 0.12, 0.35]]) {
      const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = f * m;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + d + 0.05);
    }
  };
  $('#sound').addEventListener('click', (e) => {
    try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch { return; }
    soundOn = !soundOn; e.currentTarget.setAttribute('aria-pressed', soundOn);
    [0, 2, 4, 6].forEach((n, k) => setTimeout(() => chime(n), k * 110));
  });

  /* ---------- menu ---------- */
  const bar = $('.bar'), burger = $('#burger');
  const menu = (on) => { bar.classList.toggle('menu', on); burger.setAttribute('aria-expanded', on); };
  burger.addEventListener('click', () => menu(!bar.classList.contains('menu')));
  $('#menu').addEventListener('click', (e) => e.target.closest('a') && menu(false));
  addEventListener('keydown', (e) => e.key === 'Escape' && menu(false));

  /* ---------- viewer ---------- */
  const viewer = $('#viewer'), track = $('#v-track'), picks = $('#v-picks'); let vi = 0;
  /* the project's own screens: swipe the track or pick one below it */
  const screens = (p) => {
    const all = [...(p.shots || []).map((src) => ({ src })), ...(p.phone || []).map((src) => ({ src, phone: true }))], name = p.name.join(' ');
    $('#v-img').hidden = !!all.length; $('#v-screens').hidden = !all.length; picks.hidden = all.length < 2;
    track.replaceChildren(...all.map((s, i) => {
      const slot = document.createElement('div'), frame = document.createElement('div'), img = new Image();
      slot.className = 'slot'; frame.className = s.phone ? 'screen phone' : 'screen'; frame.tabIndex = 0;
      img.alt = `${name}, screen ${i + 1} of ${all.length}`; img.src = 'assets/images/screens/' + s.src; frame.append(img); slot.append(frame); return slot;
    }));
    picks.replaceChildren(...all.map((s, i) => {
      const b = document.createElement('button'), img = new Image(); b.type = 'button'; b.setAttribute('aria-label', `Screen ${i + 1}`); if (s.phone) b.className = 'phone';
      img.alt = ''; img.src = 'assets/images/screens/' + s.src; b.append(img); return b;
    }));
    track.scrollLeft = 0; mark();
  };
  const mark = () => { const on = Math.round(track.scrollLeft / Math.max(1, track.clientWidth)); [...picks.children].forEach((b, i) => (i === on ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'))); };
  track.addEventListener('scroll', mark, { passive: true });
  picks.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) track.scrollTo({ left: [...picks.children].indexOf(b) * track.clientWidth, behavior: still ? 'auto' : 'smooth' }); });
  const showLinks = (p) => {
    const code = p.code && (/^https?:/.test(p.code) ? p.code : git && `${git}/${p.code}`), all = [[p.link, 'Visit the site'], [code, 'Code on GitHub']].filter(([href]) => href);
    $('#v-links').hidden = !all.length;
    $('#v-links').replaceChildren(...all.map(([href, text], i) => Object.assign(document.createElement('a'), { href, textContent: text, className: i ? 'btn line' : 'btn', target: '_blank', rel: 'noopener' })));
  };
  const fill = (i) => {
    vi = (i + P.length) % P.length; const p = P[vi];
    viewer.style.setProperty('--c', p.color); $('#v-img').src = 'assets/images/' + p.img; $('#v-img').alt = p.name.join(' ') + ' design';
    $('#v-title').textContent = p.name.join(' '); $('#v-desc').textContent = p.text; screens(p); showLinks(p); chime(vi + 1);
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.open'); if (!b) return;
    const r = b.getBoundingClientRect(); viewer.style.setProperty('--x', r.left + r.width / 2 + 'px'); viewer.style.setProperty('--y', r.top + r.height / 2 + 'px');
    fill(+b.dataset.i); viewer.showModal();
  });
  $('#v-close').addEventListener('click', () => viewer.close());
  $('#v-prev').addEventListener('click', () => fill(vi - 1));
  $('#v-next').addEventListener('click', () => fill(vi + 1));
  viewer.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') fill(vi - 1); if (e.key === 'ArrowRight') fill(vi + 1); });
  viewer.addEventListener('close', () => { goTo(vi); });

  /* ---------- contact form ---------- */
  if (git) { $('#github').hidden = false; $('#github a').href = git; }
  const form = $('#form'), status = $('#status'), send = $('#send'), other = $('#other');
  const read = () => {
    const f = Object.fromEntries(new FormData(form)); let bad = null;
    for (const el of form.elements) if (el.name && el.name !== '_honey') { const ok = el.checkValidity() && el.value.trim(); el.classList.toggle('bad', !ok); if (!ok && !bad) bad = el; }
    if (bad) { bad.focus(); status.textContent = bad.type === 'email' && bad.value ? 'Check the email address, for example name@gmail.com.' : 'Fill in your name, email and message first.'; return null; }
    return { name: f.name.trim(), email: f.email.trim(), message: f.message.trim(), _honey: f._honey, subject: `Message from ${f.name.trim()}`, body: `${f.message.trim()}\n\n${f.name.trim()}\n${f.email.trim()}` };
  };
  /* The message goes straight to the inbox through formsubmit.co. If that fails,
     nothing is lost: the text stays in the form and the two older ways appear. */
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); if (send.disabled) return; const m = read(); if (!m) return;
    send.disabled = true; send.textContent = 'Sending'; status.textContent = ''; other.hidden = true;
    let answer = null;
    try {
      const r = await fetch('https://formsubmit.co/ajax/' + SITE.sendTo, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, signal: AbortSignal.timeout?.(20000),
        body: JSON.stringify({ name: m.name, email: m.email, message: m.message, _subject: m.subject, _replyto: m.email, _template: 'table', _honey: m._honey }),
      });
      answer = await r.json();
    } catch (err) { console.warn(err); }
    send.disabled = false; send.textContent = 'Send message';
    if (String(answer?.success) === 'true') { form.reset(); status.textContent = `Sent. Thank you, ${m.name}. I will reply to ${m.email}.`; chime(4); return; }
    other.hidden = false;
    status.textContent = /activat/i.test(answer?.message) ? 'This form is not active yet. Its owner has to press the activation link that FormSubmit just emailed. Until then, send it one of these ways.'
      : location.protocol === 'file:' ? 'Sending works once the site is online, not from a file on your computer. For now, use one of these.'
      : 'The message could not be sent from here. It is still in the form, so you can send it one of these ways.';
  });
  $('#mail').addEventListener('click', () => {
    const m = read(); if (!m) return;
    const a = document.createElement('a'); a.href = `mailto:${SITE.email}?subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(m.body)}`; a.click();
    status.textContent = `Press send in your email app. If it did not open, copy the message and send it to ${SITE.email}.`;
  });
  $('#copy').addEventListener('click', async () => {
    const m = read(); if (!m) return;
    try { await navigator.clipboard.writeText(m.body); status.textContent = `Copied. Paste it in an email to ${SITE.email}.`; }
    catch { status.textContent = 'Copying is blocked here. Select the message text and copy it.'; }
  });

  /* ---------- skills ---------- */
  const fonts = Promise.race([document.fonts ? Promise.all([document.fonts.load('700 40px Kalnia'), document.fonts.load('600 40px Kalnia')]) : 0, new Promise((r) => setTimeout(r, 2500))]).catch(() => 0);
  let beads = null;
  fonts.then(fit);
  fonts.then(() => { beads = window.makeBeads($('#beads'), ['HTML', 'JAVASCRIPT', 'CSS', 'VIDEO EDITOR', 'C++', 'JAVA 2'], still); beads.onGrab = (i) => chime(i + 1); });

  /* ---------- the bracelet follows the scroll ---------- */
  const sky = $('.sky');
  const WINE = '#3d0a1f';
  let B = null;
  const start = () => {
    try { B = window.makeBracelet($('#stage')); } catch (err) { document.documentElement.classList.add('nogl'); document.body.classList.add('nogl'); console.warn(err); return; }
    const S = B.SLOT;
    let W = 0, H = 0, vh = 0, tall = false, dpr = 1, stops = [], cap = B.phone ? 2 : 1.75;

    /* one pose per stop; `tall` is a phone held upright */
    const poses = () => {
      const asp = W / H;
      const hero = tall ? { a: 0.42, cam: [0, 6, 17], tgt: [0, -0.75, 0], ox: 0, oy: -0.1 } : { a: 0.2, cam: [0, 3.1, 13.9], tgt: [0, -0.75, 0], ox: 0, oy: -0.045 };
      /* on a phone the charm fills whatever height the text leaves free */
      const T2 = 2 * Math.tan((15 * Math.PI) / 180), room = (units, text, min) => clamp(Math.max(min / asp, (units * H) / Math.max(150, vh - text) / T2), 7.4, 13.5);
      const dc = room(2.1, 400, 4.15), da = room(2, vh < 700 ? 490 : 460, 4.9), lift = (px, y, d) => px / H - 0.5 + y / (d * T2);
      const close = (i) => tall
        ? { a: -i * S, cam: [0, -0.35, 3.4 + dc], tgt: [0, -0.98, 3.4], ox: 0, oy: lift(W > 600 ? 140 : 102, 0.98, dc), focus: i }
        : { a: -i * S, cam: [-6.1 * Math.sin(0.5), -0.45, 3.4 + 6.1 * Math.cos(0.5)], tgt: [0, -0.98, 3.4], ox: 0.1, oy: 0.005, focus: i, face: -0.5, solo: 1 };
      const about = { ...(tall ? close(0) : { ...close(0), ox: 0.24 }), open: 1 };
      if (tall) { about.cam = [0.3, -0.5, 3.4 + da]; about.tgt = [-0.42, -0.95, 3.4]; about.oy = lift(94, 0.95, da); }
      else { about.cam = [-0.4 - 6.2 * Math.sin(0.35), -0.6, 3.4 + 6.2 * Math.cos(0.35)]; about.tgt = [-0.4, -0.95, 3.4]; about.ox = 0.25; about.face = -0.42; about.solo = 1; }
      const wreathD = tall ? 4.75 / Math.tan((15 * Math.PI) / 180) / asp : 5.95 / Math.tan((15 * Math.PI) / 180);
      const wreath = { a: -7 * S + 0.22, cam: [0, wreathD, 0.02], tgt: [0, 0, 0], ox: 0, oy: 0, flat: 1 };
      return { hero, about, close, wreath };
    };
    const base = { a: 0, cam: [0, 0, 0], tgt: [0, 0, 0], ox: 0, oy: 0, flat: 0, open: 0, focus: -1, face: 0, solo: 0, seg: 0 };

    const measure = () => {
      const c = $('#stage').getBoundingClientRect(); W = c.width; H = c.height; vh = innerHeight; tall = W < 861 || W < H;
      B.setSize(W, H, Math.min(devicePixelRatio || 1, cap));
      const k = poses(), top = (e) => e.getBoundingClientRect().top + scrollY;
      stops = [
        { y: 0, c: rgb(WINE), p: { ...base, ...k.hero } },
        { y: top($('#about')) + (tall ? vh * 0.24 : vh * 0.09), c: rgb('#8e1f45'), p: { ...base, ...k.about } },
        ...steps.map((e, i) => ({ y: top(e), c: rgb(P[i].color), p: { ...base, ...k.close(i + 1) } })),
        { y: top($('#contact')), c: rgb(WINE), p: { ...base, ...k.wreath } },
      ];
      intro.from = { ...base, ...k.wreath, a: -1.6, oy: tall ? -0.13 : -0.06 };
    };
    const lerpPose = (a, b, t, o) => {
      o.a = mix(a.a, b.a, t); o.ox = mix(a.ox, b.ox, t); o.oy = mix(a.oy, b.oy, t); o.flat = mix(a.flat, b.flat, t); o.open = mix(a.open, b.open, t); o.face = mix(a.face, b.face, t); o.solo = mix(a.solo, b.solo, t);
      for (let i = 0; i < 3; i++) { o.cam[i] = mix(a.cam[i], b.cam[i], t); o.tgt[i] = mix(a.tgt[i], b.tgt[i], t); }
      o.focus = t < 0.5 ? a.focus : b.focus; return o;
    };
    const intro = { t: still || scrollY > innerHeight * 0.5 ? 1 : 0, from: null };
    const goal = { ...base, cam: [0, 0, 0], tgt: [0, 0, 0] }, cur = { ...base, cam: [0, 0, 0], tgt: [0, 0, 0] }, col = [0, 0, 0], curCol = rgb(WINE);
    let primed = false, seg = 0;

    const aim = () => {
      const y = scrollY; let i = 0; while (i < stops.length - 2 && y > stops[i + 1].y) i++;
      const a = stops[i], b = stops[i + 1], t = clamp((y - a.y) / Math.max(1, b.y - a.y)); seg = i + t;
      const wide = i === 0 || i === 1; const e = smooth(clamp((t - (wide ? 0.05 : 0.2)) / (wide ? 0.9 : 0.6)));
      lerpPose(a.p, b.p, e, goal); goal.seg = i + e; const ce = smooth(clamp((t - 0.3) / 0.4)); for (let k = 0; k < 3; k++) col[k] = mix(a.c[k], b.c[k], ce);
      show(clamp(Math.round(seg) - 2, 0, P.length - 1));
    };
    const covered = () => ['#skills', '#write'].some((s) => { const r = $(s).getBoundingClientRect(); return r.top <= 0 && r.bottom >= vh; });

    const frame = (dt) => {
      aim();
      if (intro.t < 1 && !still) { intro.t = Math.min(1, intro.t + dt / 2.9); const e = intro.t < 0.5 ? 4 * intro.t ** 3 : 1 - (-2 * intro.t + 2) ** 3 / 2; lerpPose(intro.from, { ...goal, cam: [...goal.cam], tgt: [...goal.tgt] }, e, goal); }
      const k = still || !primed || intro.t < 1 ? 1 : 1 - Math.exp(-dt * 7); primed = true; lerpPose(cur, goal, k, cur); cur.focus = goal.focus; cur.seg = mix(cur.seg, goal.seg, k);
      for (let i = 0; i < 3; i++) curCol[i] = mix(curCol[i], col[i], still ? 1 : 1 - Math.exp(-dt * 9));
      if (seg > 7.6) { if (!drag && !still) B.spinV += (0.07 - B.spinV) * (1 - Math.exp(-dt * 0.8)); }
      else if (seg > 0.5) { const near = Math.round(B.extra / (7 * S)) * 7 * S; B.extra += (near - B.extra) * (still ? 1 : 1 - Math.exp(-dt * 5)); B.spinV *= Math.exp(-dt * 6); }
      else if (!drag && !still) B.spinV += (0.11 - B.spinV) * (1 - Math.exp(-dt * 0.8));
      Object.assign(B.pose, cur);
      const css = `rgb(${curCol.map((v) => Math.round(v * 255)).join(' ')})`;
      if (css !== frame.css) { frame.css = css; sky.style.backgroundColor = css; B.setBackground(...curCol); }
      B.step(still ? 1e-5 : dt); B.render();
    };

    /* drag to spin, tap to pluck */
    let drag = null;
    const hit = (x, y) => { let best = -1, bd = 1e9; const lim = Math.min(W * 0.17, 120); B.slots.forEach((s, i) => { const q = B.project(i); if (q.d > B.camera.position.length() + 0.5) return; const d = Math.hypot(q.x - x, q.y - y) + q.d * 6; if (Math.hypot(q.x - x, q.y - y) < lim && d < bd) { bd = d; best = i; } }); return best; };
    const free = (e) => !e.target.closest('a,button,input,textarea,dialog,#skills,#write,footer,.bar') && !still;
    addEventListener('pointerdown', (e) => { if (e.isPrimary && free(e)) drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp, v: 0 }; });
    addEventListener('pointermove', (e) => {
      if (!drag || !e.isPrimary) return; const dx = e.clientX - drag.x; drag.v = dx / Math.max(8, e.timeStamp - drag.t); drag.t = e.timeStamp; drag.x = e.clientX;
      if (seg <= 0.5 || seg > 7.6) { B.extra += (dx / W) * (tall ? 1.5 : 2.4); B.spinV = 0; } else { const s = B.slots[clamp(Math.round(seg) - 1, 0, 6)]; if (seg < 7.5) { s.vy += dx * 0.09; s.va += dx * 0.012; } }
    });
    const drop = (e) => {
      if (!drag) return; const d = drag; drag = null;
      if (e.type === 'pointerup' && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 9) {
        const i = hit(e.clientX, e.clientY); if (i < 0) return; B.pluck(i); chime(i);
        if (seg <= 0.5 || seg > 7.5) setTimeout(() => (i ? goTo(i - 1) : $('#about').scrollIntoView({ behavior: 'smooth' })), 420);
      } else if (seg <= 0.5 || seg > 7.6) B.spinV = clamp((d.v * 1000 * (tall ? 1.5 : 2.4)) / W, -5, 5);
    };
    addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
    addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !drag) document.body.style.cursor = free(e) && hit(e.clientX, e.clientY) >= 0 ? 'pointer' : ''; });

    /* a note when a new charm arrives */
    let lastTab = current;
    measure(); frame(0.001);
    let last = performance.now(), slow = 0, n = 0;
    const loop = (now) => {
      requestAnimationFrame(loop); const dt = (now - last) / 1000; last = now; if (document.hidden) return;
      if (intro.t < 1) intro.t = Math.min(1, intro.t + clamp(dt - 0.05, 0, 0.3) / 2.9);
      if (covered() || viewer.open) { aim(); return; }
      frame(Math.min(dt, 0.05)); if (current !== lastTab) { lastTab = current; if (seg > 1.6) chime(current + 1, 0.09); }
      if (dt < 0.2) { slow += dt; if (++n === 50) { if (slow / n > 0.027 && cap > 1) { cap = Math.max(1, cap - 0.35); B.setSize(W, H, Math.min(devicePixelRatio || 1, cap)); } slow = n = 0; } }
    };
    if (still) { const once = () => requestAnimationFrame(() => frame(0.001)); addEventListener('scroll', once, { passive: true }); setTimeout(once, 300); }
    else requestAnimationFrame(loop);
    let rw = innerWidth, rh = 0;
    const size = new ResizeObserver(() => { const w = innerWidth, h = document.body.scrollHeight; if (w !== rw || h !== rh) { rw = w; rh = h; measure(); if (still) frame(0.001); } });
    size.observe(document.body); size.observe($('#stage'));
    window.__site = { B, frame, measure, intro, get seg() { return seg; }, get cur() { return cur; } };
  };
  fonts.then(start);

  /* ---------- header colour and current section ---------- */
  const links = $$('#menu a');
  const head = () => {
    const under = (s) => { const r = $(s).getBoundingClientRect(); return r.top < 34 && r.bottom > 34; };
    bar.classList.toggle('dark', under('#skills') || under('#write'));
    const mid = innerHeight * 0.45; let on = '';
    for (const s of ['about', 'skills', 'projects', 'contact', 'write']) if (document.getElementById(s).getBoundingClientRect().top < mid) on = s === 'write' ? 'contact' : s;
    links.forEach((a) => (a.hash === '#' + on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  };
  addEventListener('scroll', head, { passive: true }); addEventListener('resize', head); head();
}
