/* The bracelet: a ring of gold links with seven charms that swing like real
   pendulums. The page moves it by setting `pose`; `step` runs the physics. */
window.makeBracelet = function (canvas, opts = {}) {
  const T = window.THREE, TAU = Math.PI * 2, N = 7, R = 3.4, SLOT = TAU / N;
  const phone = Math.min(innerWidth, innerHeight) < 700;

  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!opts.film });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;

  const scene = new T.Scene();
  scene.fog = new T.Fog(0x3d0a1f, 5, 30);
  const camera = new T.PerspectiveCamera(30, 1, 0.1, 80);

  /* studio: soft boxes reflected in the gold */
  {
    const s = new T.Scene();
    const box = (w, h, x, y, z, c, k) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
    };
    s.add(new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.MeshBasicMaterial({ color: 0x5a3038, side: T.BackSide })));
    box(9, 5, 0, 7.4, 6.2, 0xffffff, 7);
    box(2.2, 12, -9, 1, 4, 0xfff0e4, 9);
    box(1.4, 10, 9, 2, 3, 0xffe2d0, 8);
    box(9, 3.4, 0, -5.5, 8, 0xffd9c4, 3.4);
    box(5, 7, 0, 2, -10, 0xffd0dc, 2.2);
    box(1, 5, 4, 3, 10, 0xffffff, 5);
    const pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(s, 0.02).texture;
    pm.dispose();
  }
  const key = new T.DirectionalLight(0xfff2e6, 2.1);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 1, far: 16 });
  key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02; key.shadow.radius = 5;
  scene.add(key, key.target);

  const { gold, pearl, mesh, builders } = window.makeCharms(T);
  const ring = new T.Group(); scene.add(ring);

  /* ---------- chain ---------- */
  const pitch = 0.205, wire = 0.027, end = 0.074, half = (pitch + 2 * wire) / 2 - end;
  class Stadium extends T.Curve {
    getPoint(t, o = new T.Vector3()) {
      const a = Math.PI * end, s = 2 * half, L = 2 * (a + s); let d = t * L;
      if (d < s) return o.set(-half + d, end, 0);
      if ((d -= s) < a) return o.set(half + Math.sin(d / end) * end, Math.cos(d / end) * end, 0);
      if ((d -= a) < s) return o.set(half - d, -end, 0);
      d -= s; return o.set(-half - Math.sin(d / end) * end, -Math.cos(d / end) * end, 0);
    }
  }
  const COUNT = 2 * Math.round((TAU * R) / pitch / 2);
  const chain = new T.InstancedMesh(new T.TubeGeometry(new Stadium(), 30, wire, 9, true), gold, COUNT);
  chain.castShadow = chain.receiveShadow = true; chain.frustumCulled = false; ring.add(chain);
  const beads = Array.from({ length: N }, () => { const b = mesh(new T.SphereGeometry(0.135, 32, 22), pearl); ring.add(b); return b; });
  const caps = Array.from({ length: N * 2 }, () => { const b = mesh(new T.TorusGeometry(0.06, 0.028, 10, 28), gold); ring.add(b); return b; });

  const near01 = (th) => { const x = (((th % SLOT) + SLOT * 1.5) % SLOT) - SLOT / 2; return 1 - Math.abs(x) / (SLOT / 2); };
  const at = (th, flat, o) => {
    const sag = 0.26 * Math.pow(near01(th), 1.7), r = R + sag * flat;
    return o.set(Math.sin(th) * r, -sag * (1 - flat), Math.cos(th) * r);
  };
  let lastFlat = -1;
  const p0 = new T.Vector3(), p1 = new T.Vector3(), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), M = new T.Matrix4(), Q = new T.Quaternion();
  function layChain(flat) {
    if (Math.abs(flat - lastFlat) < 1e-4) return;
    lastFlat = flat;
    for (let i = 0; i < COUNT; i++) {
      const th = (i / COUNT) * TAU;
      at(th - 0.02, flat, p0); at(th + 0.02, flat, p1);
      X.subVectors(p1, p0).normalize(); Z.set(Math.sin(th), 0, Math.cos(th)); Y.crossVectors(Z, X).normalize(); Z.crossVectors(X, Y);
      const roll = (i % 2 ? 1 : -1) * Math.PI / 4;
      M.makeBasis(X, Y, Z).multiply(new T.Matrix4().makeRotationX(roll)); at(th, flat, p0); M.setPosition(p0);
      chain.setMatrixAt(i, M);
    }
    chain.instanceMatrix.needsUpdate = true;
    beads.forEach((b, i) => {
      const th = (i + 0.5) * SLOT; at(th, flat, b.position);
      [-1, 1].forEach((s, k) => { const c = caps[i * 2 + k]; at(th + s * 0.037, flat, c.position); c.rotation.set(0, th + Math.PI / 2, 0); });
    });
  }

  /* ---------- charms ---------- */
  const slots = builders.map((build, i) => {
    const seat = new T.Group(), swing = new T.Group(), spin = new T.Group(), body = build();
    swing.rotation.order = 'ZXY';
    body.scale.setScalar(0.98);
    spin.add(body); swing.add(spin); seat.add(swing); ring.add(seat);
    return { i, th: i * SLOT, seat, swing, spin, body, a: 0, va: 0, b: 0, vb: 0, yaw: 0, vy: 0, ph: i * 1.7 };
  });

  /* ---------- glints ---------- */
  const star = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const q = x.createRadialGradient(64, 64, 0, 64, 64, 26); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.25, 'rgba(255,236,200,.55)'); q.addColorStop(1, 'rgba(255,210,150,0)');
    x.fillStyle = q; x.fillRect(0, 0, 128, 128);
    for (const r of [0, Math.PI / 2]) {
      x.save(); x.translate(64, 64); x.rotate(r); const l = x.createLinearGradient(-62, 0, 62, 0);
      l.addColorStop(0, 'rgba(255,240,215,0)'); l.addColorStop(0.5, 'rgba(255,252,244,1)'); l.addColorStop(1, 'rgba(255,240,215,0)');
      x.fillStyle = l; x.beginPath(); x.moveTo(-62, 0); x.quadraticCurveTo(0, -3.4, 62, 0); x.quadraticCurveTo(0, 3.4, -62, 0); x.fill(); x.restore();
    }
    return new T.CanvasTexture(c);
  })();
  const glints = Array.from({ length: 16 }, (_, i) => {
    const s = new T.Sprite(new T.SpriteMaterial({ map: star, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false, toneMapped: false }));
    s.userData = { th: ((i * 0.618) % 1) * TAU, ph: i * 2.4, sp: 0.7 + ((i * 0.37) % 1) * 0.9, seat: i < 9 ? null : slots[(i - 9) % N], y: -0.35 - ((i * 0.53) % 1) * 0.9, x: ((i * 0.71) % 1) * 0.6 - 0.3 };
    (s.userData.seat ? s.userData.seat.spin : ring).add(s);
    return s;
  });

  /* ---------- pose, physics, drawing ---------- */
  const pose = { a: 0, cam: [0, 2, 12], tgt: [0, -0.8, 0], ox: 0, oy: 0, flat: 0, open: 0, focus: -1, tilt: 0, face: 0, solo: 0, seg: 0 };
  let W = 1, H = 1, t = 0, extra = 0, extraV = 0, prevA = null, prevV = 0;
  const bg = new T.Color();

  const api = {
    pose, slots, renderer, camera, SLOT, R, ring, phone,
    get spinV() { return extraV; }, set spinV(v) { extraV = v; },
    get extra() { return extra; }, set extra(v) { extra = v; },
    setSize(w, h, dpr) { W = w; H = h; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; },
    setBackground(r, g, b) { bg.setRGB(r, g, b, T.LinearSRGBColorSpace); scene.fog.color.copy(bg); },
    pluck(i, f = 1) { const s = slots[i]; s.va += 3.4 * f; s.vb -= 1.6 * f; s.vy += 5 * f; s.flash = 1; },
    /* screen position of the middle of a charm */
    project(i, o = new T.Vector3()) {
      o.set(0, -0.95, 0); slots[i].swing.localToWorld(o); const d = o.distanceTo(camera.position); o.project(camera);
      return { x: (o.x * 0.5 + 0.5) * W, y: (-o.y * 0.5 + 0.5) * H, d };
    },
    step(dt) {
      dt = Math.min(dt, 0.05); t += dt;
      extra += extraV * dt; extraV *= Math.exp(-dt * 0.9);
      const A = pose.a + extra + pose.tilt;
      if (prevA === null) prevA = A;
      let v = (A - prevA) / Math.max(dt, 1e-3); prevA = A;
      v = Math.max(-6, Math.min(6, v)); const acc = Math.max(-26, Math.min(26, (v - prevV) / Math.max(dt, 1e-3))); prevV = v;
      ring.rotation.y = A;
      const sub = 3, h = dt / sub;
      for (const s of slots) {
        const restB = pose.flat * (Math.PI / 2) * 0.92 + (1 - pose.flat) * Math.min(0.5, v * v * 0.09);
        const g = 26 * (1 - pose.flat * 0.35);
        for (let k = 0; k < sub; k++) {
          const breeze = 0.35 * Math.sin(t * 1.15 + s.ph) * (1 - pose.flat);
          s.va += (-g * Math.sin(s.a) - 1.5 * s.va - acc * 0.55 + breeze) * h; s.a += s.va * h;
          s.vb += (-g * (s.b - restB) - (2.2 + pose.flat * 5) * s.vb + breeze * 0.5) * h; s.b += s.vb * h;
          s.vy += (-7 * s.yaw - 1.7 * s.vy) * h; s.yaw += s.vy * h;
        }
        s.a = Math.max(-1.1, Math.min(1.1, s.a));
        at(s.th, pose.flat, s.seat.position); s.seat.rotation.y = s.th;
        s.swing.rotation.z = s.a; s.swing.rotation.x = -s.b;
        s.spin.rotation.y = s.yaw + pose.face + (pose.focus === s.i ? 0.3 * Math.sin(t * 0.7) : 0.12 * Math.sin(t * 0.6 + s.ph)) * (1 - pose.flat);
        /* on wide screens only the charm being shown stays on the chain */
        const near = Math.min(1, Math.max(0, 1.4 - Math.abs(pose.seg - 1 - s.i) * 1.7)), size = 1 - pose.solo * (1 - near * near * (3 - 2 * near));
        s.swing.scale.setScalar(Math.max(size, 0.001)); s.swing.visible = size > 0.01;
        s.flash = (s.flash || 0) * Math.exp(-dt * 3);
      }
      slots[0].body.userData.open(pose.open);
      layChain(pose.flat);
      for (const g of glints) {
        const u = g.userData; let k = Math.pow(Math.max(0, Math.sin(t * u.sp + u.ph + A * 5)), 22);
        if (u.seat) { g.position.set(u.x, u.y, 0.36); k = Math.max(k * 0.8, u.seat.flash); } else { at(u.th, pose.flat, g.position); g.position.multiplyScalar(1.012); }
        g.material.opacity = k; g.scale.setScalar(0.12 + 0.5 * k); g.visible = k > 0.02;
      }
    },
    render() {
      const c = pose.cam, g = pose.tgt;
      camera.position.set(c[0], c[1], c[2]); camera.up.set(0, 1, 0); camera.lookAt(g[0], g[1], g[2]);
      camera.setViewOffset(W, H, -pose.ox * W, -pose.oy * H, W, H); camera.updateProjectionMatrix();
      const d = Math.hypot(c[0] - g[0], c[1] - g[1], c[2] - g[2]);
      const flat = pose.flat;
      scene.fog.near = d - 1 + flat * 30; scene.fog.far = d + 9 + flat * 60;
      key.target.position.set(0, -1 * (1 - flat), g[2] * (1 - flat)); key.position.set(-3 + g[0], 6.5, g[2] + 5.5);
      const ext = 2.6 + flat * 3.4; if (key.shadow.camera.right !== ext) { Object.assign(key.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext }); key.shadow.camera.updateProjectionMatrix(); }
      renderer.render(scene, camera);
    },
  };
  layChain(0);
  return api;
};
