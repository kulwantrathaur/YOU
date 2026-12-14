/* =========================================================
   Y.O.U. Cosmos — a spiral galaxy that blooms into the
   lotus-in-hands, then scatters into the site's starfield.
   Plain Canvas 2D, no dependencies.
   ========================================================= */
(() => {
  const cv = document.getElementById('cosmos');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = Math.min(innerWidth, innerHeight) < 700 || matchMedia('(pointer:coarse)').matches;

  const N_LOTUS = small ? 2800 : 6200;
  const N_STARS = small ? 220 : 480;
  const TAU = Math.PI * 2;
  const F = 2.4; // perspective focal length (scene units)

  let W = 0, H = 0, DPR = 1, cx = 0, cy = 0, S = 1;
  let scrollY = window.scrollY;
  let startT = null, last = 0, running = true;
  const mouse = { x: -1e4, y: -1e4, nx: 0, ny: 0, tx: 0, ty: 0 };
  const parts = [], stars = [], meteors = [];

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeIO = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = t => 1 - Math.pow(1 - t, 3);

  function resize() {
    DPR = Math.min(devicePixelRatio || 1, 1.75);
    W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (W < 760) { cx = W * .5; cy = H * .33; S = Math.min(W * .68, H * .36); }
    else { cx = W * .5; cy = H * .395; S = Math.min(H * .5, W * .4); }
  }

  /* ---------- Build particles from the lotus mark ---------- */
  function build(img) {
    const h = 260, w = Math.round(img.width / img.height * h);
    const oc = document.createElement('canvas'); oc.width = w; oc.height = h;
    const o = oc.getContext('2d'); o.drawImage(img, 0, 0, w, h);
    const d = o.getImageData(0, 0, w, h).data;
    const cand = [];
    const A = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : d[(y * w + x) * 4 + 3];
    const C = (x, y) => { const i = (y * w + x) * 4; return d[i] + d[i + 1] * 2 + d[i + 2]; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (d[i + 3] <= 150) continue;
      // edges (silhouette + petal/hand boundaries) get extra weight → crisp outline
      const c = C(x, y);
      const edge = A(x - 2, y) < 150 || A(x + 2, y) < 150 || A(x, y - 2) < 150 || A(x, y + 2) < 150 ||
        (x > 1 && Math.abs(C(x - 2, y) - c) > 90) || (y > 1 && Math.abs(C(x, y - 2) - c) > 90);
      const reps = edge ? 4 : 1;
      for (let k = 0; k < reps; k++) cand.push(x, y, d[i], d[i + 1], d[i + 2]);
    }
    const nc = cand.length / 5;
    for (let n = 0; n < N_LOTUS; n++) {
      const k = (Math.random() * nc | 0) * 5;
      const lx = (cand[k] + Math.random() - w / 2) / h;
      const ly = (cand[k + 1] + Math.random() - h / 2) / h;
      let r = cand[k + 2], g = cand[k + 3], b = cand[k + 4];
      const isHand = r > 225 && g > 215 && b > 220;
      if (!isHand) { r = Math.min(255, r * 1.18 | 0); g = Math.min(255, g * 1.05 | 0); b = Math.min(255, b * 1.12 | 0); }
      // galaxy origin: three spiral arms
      const gr = .06 + Math.pow(Math.random(), .75) * .95;
      const arm = n % 3;
      const ga = arm * TAU / 3 + gr * 4.4 + (Math.random() - .5) * .55;
      parts.push({
        lx, ly, lz: (Math.random() - .5) * .025 + lx * lx * .35 - (isHand ? .04 : 0),
        gr, ga, gy: (Math.random() - .5) * .05 * (1.1 - gr),
        fx: Math.random() - .5, fy: Math.random() - .5, fz: Math.random(),
        delay: .1 + gr * .7 + Math.random() * .45,
        size: (isHand ? .75 : .9) + Math.random() * .9,
        a: isHand ? .5 + Math.random() * .35 : .65 + Math.random() * .35,
        col: `rgb(${r},${g},${b})`,
        gcol: gr < .25 ? 'rgb(255,236,244)' : `rgb(${Math.min(255, r + 30)},${Math.min(255, g + 20)},${Math.min(255, b + 30)})`,
        glow: Math.random() < .07,
        tw: Math.random() * TAU,
        ox: 0, oy: 0, vx: 0, vy: 0, px: 0, py: 0
      });
    }
  }

  function buildStars() {
    for (let i = 0; i < N_STARS; i++) {
      const warm = Math.random();
      stars.push({
        x: Math.random(), y: Math.random(), z: Math.random(),
        s: .4 + Math.random() * 1.2, tw: Math.random() * TAU, sp: .5 + Math.random() * 2,
        col: warm < .7 ? '255,240,246' : warm < .9 ? '251,180,204' : '200,170,255'
      });
    }
  }

  function spawnMeteor() {
    const fromLeft = Math.random() < .5;
    meteors.push({
      x: fromLeft ? Math.random() * W * .5 : W * .5 + Math.random() * W * .5,
      y: Math.random() * H * .4,
      vx: (fromLeft ? 1 : -1) * (500 + Math.random() * 400), vy: 220 + Math.random() * 180,
      life: 0, max: .9 + Math.random() * .5
    });
  }

  /* ---------- Frame ---------- */
  let nextMeteor = 4;
  function frame(now) {
    if (!running) return;
    if (startT === null) startT = now;
    const t = reduce ? 99 : (now - startT) / 1000;
    const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;

    mouse.nx += (mouse.tx - mouse.nx) * .05;
    mouse.ny += (mouse.ty - mouse.ny) * .05;

    // hero scroll progress: 0 at top, 1 once the hero has scrolled away
    const sp = clamp(scrollY / (H * .85));
    const es = easeIO(sp);
    const intro = clamp(t / .9);                       // galaxy fade-in
    const bloomAll = easeIO(clamp((t - 1.4) / 2.6));   // global bloom progress

    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';

    /* background stars */
    const drift = scrollY * .04;
    for (const s of stars) {
      let y = (s.y * H - drift * (.3 + s.z)) % H; if (y < 0) y += H;
      const x = s.x * W + mouse.nx * -8 * s.z;
      const a = (.25 + .45 * (.5 + .5 * Math.sin(t * s.sp + s.tw))) * intro;
      ctx.fillStyle = `rgba(${s.col},${a})`;
      ctx.fillRect(x, y, s.s, s.s);
    }

    /* halo behind lotus */
    const haloA = bloomAll * (1 - es) * (.22 + .05 * Math.sin(t * 1.3));
    if (haloA > .005) {
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, S * .85);
      g.addColorStop(0, `rgba(251,95,154,${haloA})`);
      g.addColorStop(.45, `rgba(196,12,98,${haloA * .45})`);
      g.addColorStop(1, 'rgba(196,12,98,0)');
      ctx.fillStyle = g; ctx.fillRect(cx - S, cy - S, S * 2, S * 2);
    }

    /* orbit rings (fade in after bloom) */
    const ringA = bloomAll * (1 - es);
    if (ringA > .01) drawRings(t, ringA);

    /* lotus / galaxy particles */
    const rotY = Math.sin(t * .22) * .22 + mouse.nx * .45;
    const rotX = mouse.ny * .18;
    const cyY = Math.cos(rotY), syY = Math.sin(rotY), cxX = Math.cos(rotX), sxX = Math.sin(rotX);
    const tilt = 1.12, ct = Math.cos(tilt), st = Math.sin(tilt);
    const galSpin = t * .16;
    const vw = W / S, vh = H / S;
    const repel = es < .6 && !reduce;

    for (const p of parts) {
      // galaxy position
      const a = p.ga + galSpin * (1.4 - p.gr);
      const gx = Math.cos(a) * p.gr, gz0 = Math.sin(a) * p.gr, gy0 = p.gy;
      const gy = gy0 * ct - gz0 * st, gz = gy0 * st + gz0 * ct;

      // lotus position (breathing + 3D turn)
      const br = Math.sin(t * .9 + p.lx * 4) * .006;
      let lx = p.lx * (1 + br), ly = p.ly + br, lz = p.lz;
      let x1 = lx * cyY + lz * syY, z1 = -lx * syY + lz * cyY;
      let y1 = ly * cxX - z1 * sxX; z1 = ly * sxX + z1 * cxX;

      const k = easeIO(clamp((t - 1.0 - p.delay) / 2.2));
      let x = lerp(gx * .95, x1, k), y = lerp(gy * .95 - .02, y1, k), z = lerp(gz, z1, k);

      // scatter into starfield on scroll
      if (es > 0) {
        x = lerp(x, p.fx * vw * 1.15, es);
        y = lerp(y, p.fy * vh * 1.15, es);
        z = lerp(z, p.fz * .8 - .2, es);
      }

      const pr = F / (F + z);
      let px = cx + x * S * pr, py = cy + y * S * pr;
      if (es >= 1) { // continue drifting as ambient stars
        py -= (scrollY - H * .85) * .035 * (.4 + p.fz);
        py = ((py % H) + H) % H;
      }

      // cursor repel (spring back)
      if (repel) {
        const dx = px + p.ox - mouse.x, dy = py + p.oy - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < 12100 && d2 > .01) { const d = Math.sqrt(d2), f = (1 - d / 110) * 2.2; p.vx += dx / d * f; p.vy += dy / d * f; }
      }
      p.vx += -p.ox * .05; p.vy += -p.oy * .05; p.vx *= .86; p.vy *= .86;
      p.ox += p.vx; p.oy += p.vy;
      px += p.ox; py += p.oy;

      const tw = .75 + .25 * Math.sin(t * 2 + p.tw);
      const alpha = p.a * tw * intro * lerp(1, .42, es) * (k < 1 ? lerp(.7, 1, k) : 1);
      const sz = p.size * pr * lerp(1, .8, es);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = k < .5 ? p.gcol : p.col;
      ctx.fillRect(px - sz / 2, py - sz / 2, sz, sz);
      if (p.glow) {
        ctx.globalAlpha = alpha * .16;
        ctx.beginPath(); ctx.arc(px, py, sz * 2.4, 0, TAU); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    /* meteors */
    if (!reduce) {
      nextMeteor -= dt;
      if (nextMeteor <= 0) { spawnMeteor(); nextMeteor = 6 + Math.random() * 7; }
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i]; m.life += dt;
        if (m.life > m.max) { meteors.splice(i, 1); continue; }
        m.x += m.vx * dt; m.y += m.vy * dt;
        const fa = Math.sin(m.life / m.max * Math.PI) * .7;
        const tx = m.x - m.vx * .12, ty = m.y - m.vy * .12;
        const g = ctx.createLinearGradient(m.x, m.y, tx, ty);
        g.addColorStop(0, `rgba(255,240,246,${fa})`); g.addColorStop(1, 'rgba(251,95,154,0)');
        ctx.strokeStyle = g; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(tx, ty); ctx.stroke();
      }
    }

    ctx.globalCompositeOperation = 'source-over';
    if (!reduce) requestAnimationFrame(frame);
  }

  function drawRings(t, A) {
    const rings = [
      { rx: .78, ry: .15, rot: -.16, sp: .35, c: '251,180,204' },
      { rx: 1.0, ry: .22, rot: .1, sp: -.22, c: '251,95,154' }
    ];
    const oy = cy + S * .06;
    for (const r of rings) {
      ctx.save(); ctx.translate(cx, oy); ctx.rotate(r.rot);
      ctx.strokeStyle = `rgba(${r.c},${.13 * A})`; ctx.lineWidth = 1;
      ctx.setLineDash([2, 6]);
      ctx.beginPath(); ctx.ellipse(0, 0, r.rx * S, r.ry * S, 0, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      const a = t * r.sp;
      const x = Math.cos(a) * r.rx * S, y = Math.sin(a) * r.ry * S;
      const front = Math.sin(a) > 0 ? 1 : .35;
      const g = ctx.createRadialGradient(x, y, 0, x, y, 14);
      g.addColorStop(0, `rgba(255,240,246,${.95 * A * front})`);
      g.addColorStop(.3, `rgba(${r.c},${.5 * A * front})`);
      g.addColorStop(1, `rgba(${r.c},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 14, 0, TAU); ctx.fill();
      ctx.restore();
    }
    // the eight focus areas travel the outer orbit like small moons
    if (W >= 900) {
      const r = rings[1], cr = Math.cos(r.rot), sr = Math.sin(r.rot);
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.font = '600 10px Manrope, system-ui, sans-serif';
      if ('letterSpacing' in ctx) ctx.letterSpacing = '2.5px';
      ctx.textAlign = 'center';
      for (let i = 0; i < ORBIT_LABELS.length; i++) {
        const a = t * .05 + i * TAU / ORBIT_LABELS.length;
        const ex = Math.cos(a) * r.rx * S, ey = Math.sin(a) * r.ry * S;
        const x = cx + ex * cr - ey * sr, y = oy + ex * sr + ey * cr;
        const depth = (Math.sin(a) + 1) / 2, al = A * (.1 + .8 * depth * depth);
        ctx.fillStyle = `rgba(251,180,204,${al})`;
        ctx.beginPath(); ctx.arc(x, y, 1.4 + depth * 1.6, 0, TAU); ctx.fill();
        ctx.fillStyle = `rgba(246,234,240,${al * .85})`;
        ctx.fillText(ORBIT_LABELS[i], x, y + (Math.sin(a) > 0 ? 20 : -11));
      }
      ctx.restore();
    }
  }
  const ORBIT_LABELS = ['HEALTH', 'ENVIRONMENT', 'EDUCATION', 'WOMEN', 'ELDERS', 'SPORTS', 'YOGA', 'WELFARE'];

  /* ---------- Events ---------- */
  addEventListener('resize', () => { resize(); if (reduce) requestAnimationFrame(frame); }, { passive: true });
  addEventListener('scroll', () => { scrollY = window.scrollY; if (reduce) requestAnimationFrame(frame); }, { passive: true });
  addEventListener('pointermove', e => {
    mouse.x = e.clientX; mouse.y = e.clientY;
    mouse.tx = (e.clientX / W - .5) * 2; mouse.ty = (e.clientY / H - .5) * 2;
  }, { passive: true });
  addEventListener('pointerleave', () => { mouse.x = mouse.y = -1e4; });
  document.addEventListener('visibilitychange', () => {
    running = !document.hidden;
    if (running && !reduce) { last = 0; requestAnimationFrame(frame); }
  });

  resize(); buildStars();
  const img = new Image();
  // (pixel sampling needs the page served over http(s); from file:// only the stars render)
  img.onload = () => { try { build(img); } catch (e) { /* tainted canvas */ } requestAnimationFrame(frame); };
  img.onerror = () => requestAnimationFrame(frame); // stars only
  img.src = 'assets/lotus-mark-light.png';
})();
