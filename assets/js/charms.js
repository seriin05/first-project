/* The seven charms. Each builder returns a THREE.Group whose origin is the
   point where the charm meets the chain; the charm hangs down along -y and
   faces +z. Everything is modelled here in code, there are no model files. */
window.makeCharms = function (T) {
  const TAU = Math.PI * 2;
  const V = (x, y, z = 0) => new T.Vector3(x, y, z);

  /* a small seeded random, so the shawarma looks the same on every visit */
  const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

  /* ---------- materials ---------- */
  const gold = new T.MeshStandardMaterial({ color: 0xffcb66, metalness: 1, roughness: 0.17, envMapIntensity: 1.25 });
  const goldSoft = new T.MeshStandardMaterial({ color: 0xf6bd58, metalness: 1, roughness: 0.34, envMapIntensity: 1.2 });
  const enamel = (color, o = {}) =>
    new T.MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 0.85, ...o });
  const pearl = new T.MeshPhysicalMaterial({ color: 0xfff1ea, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 1, sheenColor: new T.Color(0xff9fb8), sheenRoughness: 0.4, envMapIntensity: 0.9 });

  const mesh = (geo, mat, x = 0, y = 0, z = 0) => {
    const m = new T.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    return m;
  };
  const tube = (pts, r, mat, closed = false, seg = 48) =>
    mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, closed, 'centripetal'), seg, r, 10, closed), mat);
  const lathe = (pts, mat, seg = 48) => mesh(new T.LatheGeometry(pts.map((p) => new T.Vector2(p[0], p[1])), seg), mat);
  const canvasTexture = (w, h, draw) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };

  /* two jump rings that every charm hangs from */
  const bail = () => {
    const g = new T.Group();
    const a = mesh(new T.TorusGeometry(0.11, 0.024, 12, 36), gold, 0, -0.09, 0);
    const b = mesh(new T.TorusGeometry(0.075, 0.02, 12, 32), gold, 0, -0.245, 0);
    b.rotation.y = Math.PI / 2;
    g.add(a, b);
    return g;
  };

  /* ---------- 0. locket with the portrait ---------- */
  const locket = () => {
    const g = new T.Group(); g.add(bail());
    const rx = 0.52, ry = 0.66, cy = -0.99;
    const oval = (kx, ky) => { const s = new T.Shape(); s.absellipse(0, 0, kx, ky, 0, TAU); return s; };
    const plate = (d) => new T.ExtrudeGeometry(oval(rx - 0.05, ry - 0.05), { depth: d, bevelThickness: 0.045, bevelSize: 0.05, bevelSegments: 6, curveSegments: 72 });
    const ring = (kx, ky, r, m) => tube(Array.from({ length: 48 }, (_, i) => V(Math.cos((i / 48) * TAU) * kx, Math.sin((i / 48) * TAU) * ky)), r, m, true, 96);
    g.add(mesh(new T.TorusGeometry(0.06, 0.02, 10, 28), gold, 0, -0.33, 0));

    const back = mesh(plate(0.05), gold, 0, cy, -0.1);
    g.add(back);
    const pg = new T.ShapeGeometry(oval(rx - 0.075, ry - 0.075), 64);
    const pos = pg.attributes.position, uv = pg.attributes.uv;
    /* crop of the 456 x 340 photo that fills the oval */
    const cropH = 1, cropW = ((rx / ry) * 340) / 456, cx = 0.545;
    for (let i = 0; i < pos.count; i++)
      uv.setXY(i, cx + (pos.getX(i) / (2 * (rx - 0.075))) * cropW, 0.5 + (pos.getY(i) / (2 * (ry - 0.075))) * cropH);
    const tex = new T.TextureLoader().load(window.PORTRAIT);
    tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
    g.add(Object.assign(mesh(pg, new T.MeshBasicMaterial({ map: tex, toneMapped: false }), 0, cy, 0.003), { castShadow: false }));
    const rim = ring(rx - 0.07, ry - 0.07, 0.02, gold); rim.position.set(0, cy, 0.01); g.add(rim);

    /* the cover turns on a hinge at its left edge */
    const hinge = new T.Group(); hinge.position.set(-rx, cy, 0.02);
    const cover = new T.Group(); cover.position.set(rx, 0, 0);
    cover.add(mesh(plate(0.03), gold, 0, 0, 0.045));
    const inside = canvasTexture(512, 640, (c, w, h) => {
      const gr = c.createLinearGradient(0, 0, w, h);
      gr.addColorStop(0, '#ffc6d2'); gr.addColorStop(1, '#f08aa4');
      c.fillStyle = gr; c.fillRect(0, 0, w, h);
      c.fillStyle = '#5a1230'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '600 124px Kalnia, Georgia, serif'; c.fillText('Sirin', w / 2, h / 2);
    });
    const ig = new T.ShapeGeometry(oval(rx - 0.085, ry - 0.085), 48);
    const ip = ig.attributes.position, iu = ig.attributes.uv;
    for (let i = 0; i < ip.count; i++) iu.setXY(i, 0.5 + ip.getX(i) / (2 * rx), 0.5 + ip.getY(i) / (2 * ry));
    const im = mesh(ig, enamel(0xffffff, { map: inside }), 0, 0, -0.004); im.rotation.y = Math.PI; cover.add(im);
    /* enamel daisy, like the ones on her own bracelet */
    const front = 0.045 + 0.03 + 0.045;
    const panel = mesh(new T.ShapeGeometry(oval(rx - 0.1, ry - 0.1), 64), enamel(0x8f1f42), 0, 0, front + 0.002); cover.add(panel);
    const pr = ring(rx - 0.1, ry - 0.1, 0.016, gold); pr.position.z = front + 0.004; cover.add(pr);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU, p = mesh(new T.SphereGeometry(1, 24, 14), enamel(0xffd3dc), Math.cos(a) * 0.17, Math.sin(a) * 0.17, front);
      p.scale.set(0.115, 0.062, 0.045); p.rotation.z = a; cover.add(p);
    }
    cover.add(mesh(new T.SphereGeometry(0.075, 24, 16), gold, 0, 0, front + 0.02));
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU;
      cover.add(mesh(new T.SphereGeometry(0.019, 10, 8), pearl, Math.cos(a) * (rx - 0.155), Math.sin(a) * (ry - 0.155), front + 0.012));
    }
    hinge.add(cover); g.add(hinge);
    for (const y of [-0.12, 0.12]) g.add(mesh(new T.CylinderGeometry(0.035, 0.035, 0.12, 16), gold, -rx - 0.015, cy + y, 0.02));
    g.userData.open = (k) => { hinge.rotation.y = -k * 2.45; };
    return g;
  };

  /* ---------- 1. shawarma ---------- */
  const shawarma = () => {
    const g = new T.Group(); g.add(bail());
    const w = new T.Group(); w.position.set(0.02, -1.08, 0); w.rotation.z = -0.3; w.rotation.x = 0.34;
    const rnd = seeded(77);
    const bread = canvasTexture(512, 512, (c, W, H) => {
      const gr = c.createLinearGradient(0, 0, W, 0);
      gr.addColorStop(0, '#f6deb0'); gr.addColorStop(0.5, '#fbeccb'); gr.addColorStop(1, '#f6deb0');
      c.fillStyle = gr; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 70; i++) {
        const x = rnd() * W, y = rnd() * H, r = 6 + rnd() * 20;
        const q = c.createRadialGradient(x, y, 0, x, y, r);
        q.addColorStop(0, 'rgba(110,52,16,.92)'); q.addColorStop(0.55, 'rgba(150,80,30,.55)'); q.addColorStop(1, 'rgba(200,140,70,0)');
        c.fillStyle = q; c.save(); c.translate(x, y); c.scale(1.5, 0.8); c.translate(-x, -y); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.restore();
      }
    });
    const bm = enamel(0xffffff, { map: bread, roughness: 0.5, clearcoat: 0.55 });
    w.add(lathe([[0.0, -0.62], [0.2, -0.6], [0.25, -0.5], [0.29, -0.2], [0.33, 0.2], [0.355, 0.46], [0.35, 0.52], [0.315, 0.53], [0.3, 0.46], [0.29, 0.3], [0, 0.28]], bm, 56));
    /* the outer fold of the bread */
    const fold = tube([V(0.355, 0.5, 0.05), V(0.3, 0.38, 0.2), V(0.16, 0.24, 0.3), V(-0.04, 0.13, 0.325)], 0.022, enamel(0xe8c38a, { roughness: 0.55, clearcoat: 0.4 }));
    w.add(fold);
    /* crumpled gold foil around the lower half */
    const fg = new T.CylinderGeometry(0.36, 0.262, 0.72, 44, 12, true), fp = fg.attributes.position;
    for (let i = 0; i < fp.count; i++) {
      const x = fp.getX(i), y = fp.getY(i), z = fp.getZ(i), a = Math.atan2(z, x);
      const n = 1.03 + 0.035 * Math.sin(a * 9 + y * 13) * Math.cos(a * 4 - y * 21) + 0.02 * Math.sin(a * 23 + y * 7);
      fp.setXYZ(i, x * n, y + (y > 0.36 ? 0.045 * Math.sin(a * 6) : 0), z * n);
    }
    fg.computeVertexNormals();
    const foil = gold.clone(); foil.side = T.DoubleSide; foil.flatShading = true; foil.roughness = 0.3; foil.color.set(0xffd98a);
    w.add(mesh(fg, foil, 0, -0.27, 0));
    w.add(Object.assign(mesh(new T.SphereGeometry(0.262, 20, 12), foil, 0, -0.615, 0), {}).translateY(0));
    /* filling */
    const kinds = [
      [0x8a3f18, 15, () => new T.DodecahedronGeometry(0.095, 0)],
      [0xb8622f, 9, () => new T.DodecahedronGeometry(0.085, 0)],
      [0xf0321a, 9, () => new T.SphereGeometry(0.075, 18, 12)],
      [0x86c936, 12, () => new T.TorusGeometry(0.085, 0.03, 8, 18, 4)],
      [0xfff4e2, 9, () => new T.SphereGeometry(0.066, 14, 10)],
    ];
    for (const [c, n, geo] of kinds) {
      const m = enamel(c, { roughness: 0.4, clearcoat: 0.8 });
      for (let i = 0; i < n; i++) {
        const a = rnd() * TAU, r = Math.sqrt(rnd()) * 0.26;
        const b = mesh(geo(), m, Math.cos(a) * r, 0.46 + (0.26 - r) * 0.55 + rnd() * 0.05, Math.sin(a) * r);
        b.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); b.scale.setScalar(0.8 + rnd() * 0.5); w.add(b);
      }
    }
    g.add(w);
    g.add(tube([V(0, -0.31), V(-0.13, -0.42, 0), V(-0.2, -0.6, 0.02), V(-0.22, -0.78, 0.05)], 0.02, gold));
    g.add(tube([V(0, -0.31), V(0.2, -0.4, 0), V(0.4, -0.58, 0.02), V(0.42, -0.78, 0.06)], 0.02, gold));
    return g;
  };

  /* ---------- 2. coffee ---------- */
  const bean = (s) => {
    const geo = new T.SphereGeometry(1, 36, 28), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), gx = x - 0.12 * Math.sin(y * 2.6);
      const groove = z > 0 ? 0.34 * Math.exp(-(gx * gx) / 0.012) : 0;
      p.setZ(i, (z > 0 ? z * 0.72 : z) - groove);
    }
    geo.computeVertexNormals();
    const m = mesh(geo, enamel(0x5a2812, { roughness: 0.3 })); m.scale.set(0.72 * s, s, 0.62 * s); return m;
  };
  const coffee = () => {
    const g = new T.Group(); g.add(bail());
    const w = new T.Group(); w.position.set(0, -0.98, 0); w.rotation.x = 0.42;
    const white = enamel(0xfff3ec, { roughness: 0.22 });
    w.add(lathe([[0, -0.26], [0.17, -0.26], [0.2, -0.235], [0.29, -0.13], [0.36, 0.02], [0.4, 0.2], [0.405, 0.26], [0.385, 0.27], [0.37, 0.22], [0.33, 0.04], [0.26, -0.1], [0, -0.17]], white, 64));
    const lip = mesh(new T.TorusGeometry(0.396, 0.017, 12, 72), gold, 0, 0.265, 0); lip.rotation.x = Math.PI / 2; w.add(lip);
    const band = mesh(new T.TorusGeometry(0.317, 0.011, 10, 64), gold, 0, -0.08, 0); band.rotation.x = Math.PI / 2; w.add(band);
    const crema = canvasTexture(512, 512, (c, W) => {
      const q = c.createRadialGradient(W / 2, W / 2, 20, W / 2, W / 2, W / 2);
      q.addColorStop(0, '#8a4a20'); q.addColorStop(0.75, '#6a3212'); q.addColorStop(1, '#3a1808');
      c.fillStyle = q; c.fillRect(0, 0, W, W);
      const heart = (s, col) => { c.save(); c.translate(256, 270); c.scale(s, s); c.fillStyle = col; c.beginPath(); c.moveTo(0, 110); c.bezierCurveTo(-170, -10, -110, -140, 0, -60); c.bezierCurveTo(110, -140, 170, -10, 0, 110); c.fill(); c.restore(); };
      heart(1.35, '#f6dcb4'); heart(1.02, '#a5602c'); heart(0.76, '#fff0d6');
    });
    const cm = mesh(new T.CircleGeometry(0.375, 64), enamel(0xffffff, { map: crema, roughness: 0.18 }), 0, 0.2, 0); cm.rotation.x = -Math.PI / 2; w.add(cm);
    const h = mesh(new T.TorusGeometry(0.15, 0.035, 14, 40, Math.PI * 1.25), white, 0.39, 0.04, 0); h.rotation.z = -Math.PI * 0.62; w.add(h);
    w.add(lathe([[0, -0.3], [0.24, -0.3], [0.3, -0.285], [0.56, -0.225], [0.6, -0.195], [0.585, -0.185], [0.3, -0.245], [0, -0.262]], white, 72));
    const sr = mesh(new T.TorusGeometry(0.592, 0.017, 12, 80), gold, 0, -0.194, 0); sr.rotation.x = Math.PI / 2; w.add(sr);
    const si = mesh(new T.TorusGeometry(0.47, 0.008, 10, 72), gold, 0, -0.212, 0); si.rotation.x = Math.PI / 2; w.add(si);
    g.add(w);
    /* wire handle up to the ring */
    g.add(tube([V(-0.39, -0.75, 0.1), V(-0.34, -0.5, 0.04), V(0, -0.32, 0), V(0.34, -0.5, 0.04), V(0.39, -0.75, 0.1)], 0.018, gold));
    /* three beans under the saucer */
    [[-0.24, -1.5, 0.105], [0, -1.62, 0.125], [0.24, -1.5, 0.105]].forEach(([x, y, s], i) => {
      const b = bean(s); b.position.set(x, y, -0.02); b.rotation.z = [0.35, -0.2, -0.45][i]; g.add(b);
      g.add(tube([V(x * 0.95, -1.24, -0.06), V(x, y + s + 0.01, -0.02)], 0.009, gold, false, 6));
      g.add(mesh(new T.SphereGeometry(0.024, 12, 10), gold, x, y + s + 0.004, -0.02));
    });
    return g;
  };

  /* ---------- 3. dress on a hanger ---------- */
  const dress = () => {
    const g = new T.Group(); g.add(bail());
    g.add(tube([V(-0.02, -0.33), V(0.09, -0.34), V(0.1, -0.44), V(0.0, -0.49), V(0, -0.56)], 0.022, gold));
    g.add(tube([V(0, -0.56), V(-0.2, -0.63), V(-0.42, -0.72), V(-0.44, -0.76), V(-0.38, -0.775), V(0, -0.775), V(0.38, -0.775), V(0.44, -0.76), V(0.42, -0.72), V(0.2, -0.63)], 0.022, gold, true, 96));
    const NU = 160, NV = 46, geo = new T.PlaneGeometry(1, 1, NU, NV), p = geo.attributes.position;
    const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
      const v = j / NV, a = (i / NU) * TAU, k = j * (NU + 1) + i;
      const half = v < 0.32 ? T.MathUtils.lerp(0.265, 0.175, ss(0, 0.32, v)) : 0.175 + 0.43 * Math.pow((v - 0.32) / 0.68, 0.8);
      const pl = ss(0.34, 0.95, v), r = half * (1 + 0.13 * pl * Math.cos(a * 15) + 0.04 * pl * Math.sin(a * 4 + 1));
      const top = v < 0.12 ? (1 - v / 0.12) * 0.055 * Math.abs(Math.sin(a * 2 + Math.PI / 2)) * (Math.sin(a) > 0 ? 1 : 0) : 0;
      const y = -0.86 - v * 0.98 + top + 0.02 * pl * Math.cos(a * 15);
      p.setXYZ(k, Math.cos(a) * r, y, Math.sin(a) * r * T.MathUtils.lerp(0.62, 0.52, pl));
    }
    geo.computeVertexNormals();
    const silk = enamel(0xf77f9f, { side: T.DoubleSide, roughness: 0.42, clearcoat: 0.55, sheen: 1, sheenColor: new T.Color(0xffd9e0), sheenRoughness: 0.35 });
    g.add(mesh(geo, silk));
    for (const s of [-1, 1]) g.add(tube([V(0.16 * s, -0.83, 0.13), V(0.18 * s, -0.78, 0.05), V(0.18 * s, -0.75, 0), V(0.17 * s, -0.8, -0.08), V(0.15 * s, -0.87, -0.13)], 0.014, silk));
    const belt = mesh(new T.TorusGeometry(0.182, 0.021, 12, 64), gold, 0, -1.175, 0); belt.rotation.x = Math.PI / 2; belt.scale.set(1, 0.66, 1.5); g.add(belt);
    g.add(mesh(new T.SphereGeometry(0.036, 18, 14), pearl, 0, -1.175, 0.128));
    return g;
  };

  /* ---------- 4. dumbbell ---------- */
  const dumbbell = () => {
    const g = new T.Group(); g.add(bail());
    g.add(tube([V(0, -0.31), V(-0.1, -0.5), V(-0.115, -0.82), V(0, -0.98), V(0.115, -0.82), V(0.1, -0.5)], 0.022, gold, true, 64));
    const w = new T.Group(); w.position.set(0, -0.87, 0); w.rotation.set(0.1, 0.42, -0.42);
    const bar = mesh(new T.CylinderGeometry(0.075, 0.075, 0.8, 32), gold); bar.rotation.z = Math.PI / 2; w.add(bar);
    for (let i = -4; i <= 4; i++) { const r = mesh(new T.TorusGeometry(0.076, 0.009, 8, 32), goldSoft, i * 0.048, 0, 0); r.rotation.y = Math.PI / 2; w.add(r); }
    const pink = enamel(0xff6fa3, { roughness: 0.28 });
    const hex = (r, d, b) => {
      const s = new T.Shape(), q = 0.16;
      const pts = Array.from({ length: 6 }, (_, i) => [Math.cos((i / 6) * TAU + Math.PI / 6) * r, Math.sin((i / 6) * TAU + Math.PI / 6) * r]);
      pts.forEach((c, i) => {
        const pr = pts[(i + 5) % 6], nx = pts[(i + 1) % 6];
        const a = [c[0] + (pr[0] - c[0]) * q, c[1] + (pr[1] - c[1]) * q], e = [c[0] + (nx[0] - c[0]) * q, c[1] + (nx[1] - c[1]) * q];
        i ? s.lineTo(...a) : s.moveTo(...a); s.quadraticCurveTo(c[0], c[1], e[0], e[1]);
      });
      return new T.ExtrudeGeometry(s, { depth: d, bevelThickness: b, bevelSize: b, bevelSegments: 6, curveSegments: 8 }).translate(0, 0, -d / 2);
    };
    for (const s of [-1, 1]) {
      const h = mesh(hex(0.3, 0.24, 0.06), pink, s * 0.45, 0, 0); h.rotation.y = Math.PI / 2; w.add(h);
      const c = mesh(new T.CylinderGeometry(0.1, 0.12, 0.05, 32), gold, s * 0.262, 0, 0); c.rotation.z = Math.PI / 2; w.add(c);
      const e = mesh(new T.TorusGeometry(0.17, 0.014, 10, 48), gold, s * 0.632, 0, 0); e.rotation.y = Math.PI / 2; w.add(e);
      const d = mesh(new T.SphereGeometry(0.05, 20, 14), pearl, s * 0.63, 0, 0); d.scale.x = 0.6; w.add(d);
    }
    g.add(w);
    return g;
  };

  /* ---------- 5. bouquet ---------- */
  const petalGeo = (len, wid, cup, inner, outer) => {
    const n = 14, geo = new T.PlaneGeometry(1, 1, n, n), p = geo.attributes.position, col = [];
    const a = new T.Color(inner), b = new T.Color(outer), c = new T.Color();
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const v = 1 - j / n, u = (i / n) * 2 - 1, k = j * (n + 1) + i;
      const w = wid * Math.pow(Math.sin(Math.PI * Math.pow(v * 0.94 + 0.03, 0.72)), 0.75);
      p.setXYZ(k, u * w, v * len * (1 - 0.07 * u * u * v), cup * (v * v * 0.8 + u * u * 0.34 * v) + 0.012 * Math.sin(u * 7) * v);
      c.copy(a).lerp(b, Math.min(1, v * 1.35)); col.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); geo.computeVertexNormals(); return geo;
  };
  const blossom = (size, inner, outer) => {
    const f = new T.Group(), m = enamel(0xffffff, { vertexColors: true, side: T.DoubleSide, roughness: 0.36, clearcoat: 0.85 });
    [[6, 1, 0.4, 0.14], [5, 0.72, 0.33, 0.3]].forEach(([n, l, wd, cup], layer) => {
      const geo = petalGeo(size * l, size * wd, size * cup, inner, outer);
      for (let i = 0; i < n; i++) { const p = mesh(geo, m, 0, 0, layer * 0.03); p.rotation.z = (i / n) * TAU + layer * 0.55; f.add(p); }
    });
    f.add(mesh(new T.SphereGeometry(size * 0.15, 20, 14), gold, 0, 0, 0.06));
    for (let i = 0; i < 9; i++) f.add(mesh(new T.SphereGeometry(size * 0.045, 10, 8), gold, Math.cos((i / 9) * TAU) * size * 0.24, Math.sin((i / 9) * TAU) * size * 0.24, 0.085));
    return f;
  };
  const flowers = () => {
    const g = new T.Group(); g.add(bail());
    const green = enamel(0x4f8f3e, { side: T.DoubleSide });
    const put = (f, x, y, z, ry, rz) => { f.position.set(x, y, z); f.rotation.set(-0.08, ry, rz); g.add(f); };
    put(blossom(0.4, 0xffe1ec, 0xff5f9b), 0, -0.66, 0.02, 0, 0.1);
    put(blossom(0.33, 0xffe08a, 0xff7a3d), -0.38, -1.0, 0.1, -0.3, 0.4);
    put(blossom(0.33, 0xe9ddff, 0x7d6bff), 0.38, -1.02, 0.08, 0.3, 0);
    g.add(tube([V(0, -0.66, -0.03), V(0.01, -1.0, -0.03), V(0, -1.4, 0), V(-0.04, -1.82, 0.02)], 0.024, green));
    g.add(tube([V(-0.38, -1.0, 0.05), V(-0.24, -1.22, 0.02), V(-0.03, -1.42, 0.03), V(0.07, -1.8, 0.03)], 0.022, green));
    g.add(tube([V(0.38, -1.02, 0.03), V(0.25, -1.24, 0), V(0.04, -1.42, 0.03), V(-0.12, -1.74, 0)], 0.022, green));
    const leaf = petalGeo(0.4, 0.13, 0.12, 0x9fd36b, 0x3f8433), lm = enamel(0xffffff, { vertexColors: true, side: T.DoubleSide });
    [[-0.05, -1.36, 1.15], [0.05, -1.36, -1.15]].forEach(([x, y, r]) => { const l = mesh(leaf, lm, x, y, 0.0); l.rotation.z = r; g.add(l); });
    for (let i = 0; i < 4; i++) { const r = mesh(new T.TorusGeometry(0.066, 0.017, 10, 32), gold, 0, -1.4 - i * 0.03, 0.02); r.rotation.x = Math.PI / 2; g.add(r); }
    for (const s of [-1, 1]) g.add(tube([V(0, -1.44, 0.08), V(0.1 * s, -1.37, 0.1), V(0.19 * s, -1.42, 0.09), V(0.12 * s, -1.49, 0.09)], 0.013, gold, true, 32));
    return g;
  };

  /* ---------- 6. lipstick ---------- */
  const lipstick = () => {
    const g = new T.Group(); g.add(bail());
    const w = new T.Group(); w.position.set(0, -1.08, 0); w.rotation.set(0.12, 0, -0.16);
    const label = canvasTexture(1024, 512, (c, W, H) => {
      c.fillStyle = '#14080d'; c.fillRect(0, 0, W, H);
      c.fillStyle = '#f0bd62'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '600 104px Kalnia, Georgia, serif'; c.fillText('Sirin', W * 0.5, H * 0.52);
    });
    const body = mesh(new T.CylinderGeometry(0.255, 0.255, 0.54, 64), enamel(0xffffff, { map: label, roughness: 0.15 }), 0, -0.46, 0); body.rotation.y = Math.PI; w.add(body);
    w.add(lathe([[0, -0.78], [0.24, -0.78], [0.262, -0.76], [0.262, -0.735], [0.255, -0.73]], gold, 64));
    w.add(lathe([[0.258, -0.2], [0.27, -0.19], [0.27, -0.13], [0.255, -0.115], [0.215, -0.115], [0.205, -0.1], [0.205, 0.17], [0.195, 0.185], [0.178, 0.185], [0.17, 0.1]], gold, 64));
    for (const y of [-0.05, 0.02, 0.09]) { const r = mesh(new T.TorusGeometry(0.206, 0.008, 8, 64), goldSoft, 0, y, 0); r.rotation.x = Math.PI / 2; w.add(r); }
    const bg = new T.CylinderGeometry(0.162, 0.168, 0.5, 64, 24), bp = bg.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      let x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i);
      if (y > -0.05) { const t = (y + 0.05) / 0.3, cut = 0.25 - 0.26 * ((x + 0.165) / 0.33); y = -0.05 + t * (cut + 0.05); const rd = 1 - 0.1 * t ** 8; x *= rd; z *= rd; }
      bp.setXYZ(i, x, y, z);
    }
    bg.computeVertexNormals();
    w.add(mesh(bg, enamel(0xd3122f, { roughness: 0.3, clearcoat: 0.9 }), 0, 0.3, 0));
    g.add(w);
    /* wire arch, fixed to the gold collar */
    g.add(tube([V(-0.29, -1.2, 0), V(-0.31, -0.85, 0), V(-0.2, -0.46, 0), V(0, -0.32, 0), V(0.24, -0.46, 0), V(0.3, -0.85, 0), V(0.235, -1.28, 0)], 0.018, gold));
    return g;
  };

  return { gold, pearl, mesh, builders: [locket, shawarma, coffee, dress, dumbbell, flowers, lipstick] };
};
