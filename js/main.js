/* =========================================================
   Y.O.U. — interactions
   ========================================================= */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  let W = innerWidth, H = innerHeight;

  $('#yr').textContent = new Date().getFullYear();

  /* ---------- Headings: words rise out of a mask ---------- */
  $$('h2.display.reveal').forEach(h => {
    let i = 0;
    const wrapWords = (text, em) => text.split(/(\s+)/).map(part => {
      if (!part) return null;
      if (/^\s+$/.test(part)) return document.createTextNode(' ');
      const outer = document.createElement('span'); outer.className = 'wd';
      const inner = document.createElement('span'); inner.style.setProperty('--i', i++);
      if (em) { const e = document.createElement('em'); e.textContent = part; inner.append(e); } else inner.textContent = part;
      outer.append(inner); return outer;
    }).filter(Boolean);
    const nodes = [];
    h.childNodes.forEach(n => {
      if (n.nodeType === 3) nodes.push(...wrapWords(n.textContent, false));
      else if (n.nodeName === 'EM') nodes.push(...wrapWords(n.textContent, true));
      else nodes.push(n.cloneNode(true));
    });
    h.replaceChildren(...nodes);
    h.classList.remove('reveal'); h.classList.add('split');
  });

  /* ---------- Reveal on view ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -10% 0px', threshold: .08 });
  $$('.reveal, .split, .mosaic figure, .layer').forEach(el => io.observe(el));

  /* ---------- Manifesto: words light up with scroll ---------- */
  const mt = $('[data-words]');
  let words = [];
  if (mt) {
    mt.innerHTML = mt.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
    words = $$('.w', mt);
  }

  /* ---------- Counters ---------- */
  const cio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    cio.unobserve(e.target);
    const el = e.target, end = +el.dataset.count, dur = reduce ? 1 : 1800, t0 = performance.now();
    const tick = now => {
      const p = clamp((now - t0) / dur), v = Math.round(end * (1 - Math.pow(1 - p, 4)));
      el.textContent = v.toLocaleString('en-IN');
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }), { threshold: .6 });
  $$('[data-count]').forEach(el => cio.observe(el));

  /* ---------- Nav ---------- */
  const nav = $('#nav'), bar = $('.nav-progress i');
  let lastY = scrollY;
  const links = $$('.nav-links a');
  const sections = links.map(a => $(a.getAttribute('href'))).filter(Boolean);

  const menuBtn = $('.menu-btn'), menu = $('#mobile-menu');
  const setMenu = open => {
    menuBtn.setAttribute('aria-expanded', open);
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (open) { menu.hidden = false; requestAnimationFrame(() => menu.classList.add('open')); document.body.style.overflow = 'hidden'; }
    else { menu.classList.remove('open'); document.body.style.overflow = ''; setTimeout(() => { if (!menu.classList.contains('open')) menu.hidden = true; }, 400); }
  };
  menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  $$('a', menu).forEach((a, i) => { a.style.transitionDelay = `${.05 + i * .05}s`; a.addEventListener('click', () => setMenu(false)); });
  addEventListener('keydown', e => { if (e.key === 'Escape') { setMenu(false); closeLB(); } });

  /* ---------- Cursor + magnetic + glass light ---------- */
  const cur = $('.cursor'), dot = $('.cursor-dot'), ring = $('.cursor-ring');
  const m = { x: -100, y: -100, rx: -100, ry: -100 };
  if (fine && !reduce) {
    addEventListener('pointermove', e => { m.x = e.clientX; m.y = e.clientY; }, { passive: true });
    $$('a, button, .mosaic figure, select, input, textarea').forEach(el => {
      el.addEventListener('pointerenter', () => cur.classList.add('is-hover'));
      el.addEventListener('pointerleave', () => cur.classList.remove('is-hover'));
    });
    $$('.magnetic').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px, ${(e.clientY - r.top - r.height / 2) * .35}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }
  // contextual cursor labels
  const label = $('.cursor-label');
  $$('.mosaic figure, .tl-pic').forEach(f => { f.dataset.cursor = 'View'; });
  $$('.report').forEach(r => { r.dataset.cursor = 'Open'; });
  if (fine && !reduce) $$('[data-cursor]').forEach(el => {
    el.addEventListener('pointerenter', () => { label.textContent = el.dataset.cursor; cur.classList.add('has-label'); });
    el.addEventListener('pointerleave', () => cur.classList.remove('has-label'));
  });

  $$('.glass').forEach(el => el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - r.left}px`);
    el.style.setProperty('--my', `${e.clientY - r.top}px`);
  }));

  /* ---------- Hero back-word parallax ---------- */
  const back = $('.hero-backword span');
  let hx = 0, hy = 0, htx = 0, hty = 0;
  addEventListener('pointermove', e => { htx = (e.clientX / W - .5) * -30; hty = (e.clientY / H - .5) * -20; }, { passive: true });

  /* ---------- Section rail ---------- */
  const rail = $('.rail'), railLinks = rail ? $$('a', rail) : [];
  const railTargets = railLinks.map(a => $(a.getAttribute('href')));
  const trustEl = $('#trust');

  /* ---------- Focus layers ---------- */
  const layers = $$('.layer');

  /* ---------- Journey: constellation path ---------- */
  const tl = $('.tl'), tlSvg = $('.tl-svg'), tlBase = $('.tl-base'), tlGlow = $('.tl-glow'), tlComet = $('.tl-comet');
  const tlNodes = tl ? $$('.tl-node', tl) : [], tlItems = tl ? $$('.tl-year, .tl-end', tl) : [];
  let tlLen = 0, tlNodeLen = [];
  const lenAtY = y => { let lo = 0, hi = tlLen; for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; if (tlGlow.getPointAtLength(m).y < y) lo = m; else hi = m; } return lo; };
  function layoutJourney() {
    if (!tl) return;
    const r = tl.getBoundingClientRect();
    tlSvg.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`);
    const pts = tlNodes.map(n => { const b = n.getBoundingClientRect(); return [b.left - r.left + b.width / 2, b.top - r.top + b.height / 2]; });
    const amp = W > 900 ? Math.min(150, r.width * .12) : 12;
    let d = `M${pts[0][0]},0`, px = pts[0][0], py = 0;
    pts.forEach(([x, y], i) => { const dy = y - py, sx = (i % 2 ? -1 : 1) * amp; d += ` C${px + sx},${py + dy * .45} ${x + sx},${y - dy * .45} ${x},${y}`; px = x; py = y; });
    tlBase.setAttribute('d', d); tlGlow.setAttribute('d', d);
    tlLen = tlGlow.getTotalLength(); tlGlow.style.strokeDasharray = tlLen;
    tlNodeLen = pts.map(([, y]) => lenAtY(y));
  }
  /* ---------- Mosaic parallax ---------- */
  const cols = $$('.mosaic .col');

  /* ---------- Main loop ---------- */
  function update() {
    const y = scrollY;

    // nav
    const max = document.documentElement.scrollHeight - H;
    bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    if (!menuBtn || menuBtn.getAttribute('aria-expanded') !== 'true') {
      nav.classList.toggle('hide', y > lastY + 4 && y > H * .9);
      if (y < lastY - 4 || y < H * .9) nav.classList.remove('hide');
    }
    lastY = y;
    let cur = null;
    sections.forEach((s, i) => { const r = s.getBoundingClientRect(); if (r.top < H * .4 && r.bottom > H * .4) cur = i; });
    links.forEach((a, i) => a.classList.toggle('active', i === cur));

    // section rail
    if (rail) {
      rail.classList.toggle('show', y > H * .7);
      let ri = -1;
      railTargets.forEach((t, i) => { if (t && t.getBoundingClientRect().top < H * .5) ri = i; });
      railLinks.forEach((a, i) => a.classList.toggle('active', i === ri));
      const tr = trustEl.getBoundingClientRect();
      rail.classList.toggle('light', tr.top < H / 2 && tr.bottom > H / 2);
    }

    // manifesto words
    if (words.length) {
      const r = mt.getBoundingClientRect();
      const p = reduce ? 1 : clamp((H * .8 - r.top) / (r.height + H * .25));
      const n = Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle('lit', i < n));
    }

    // layers scale back as the next one stacks on top
    if (!reduce) layers.forEach((L, i) => {
      const next = layers[i + 1];
      if (!next) return;
      const nr = next.getBoundingClientRect();
      const p = clamp(1 - (nr.top - 110) / (H * .8));
      L.style.transform = `scale(${1 - p * .06})`;
      L.style.setProperty('--dim', (p * .55).toFixed(3));
    });

    // journey
    if (tlLen) {
      const r = tl.getBoundingClientRect();
      const L = reduce ? tlLen : lenAtY(clamp(H * .62 - r.top, 0, r.height));
      tlGlow.style.strokeDashoffset = tlLen - L;
      const pt = tlGlow.getPointAtLength(L);
      tlComet.setAttribute('cx', pt.x); tlComet.setAttribute('cy', pt.y);
      tlComet.style.opacity = L > 2 && L < tlLen - 2 ? 1 : 0;
      tlNodeLen.forEach((nl, i) => { const on = L >= nl - 2; tlItems[i].classList.toggle('lit', on); if (on) tlItems[i].classList.add('seen'); });
    }

    // mosaic
    if (!reduce && W > 900) cols.forEach(c => {
      const r = c.parentElement.getBoundingClientRect();
      const off = (r.top + r.height / 2 - H / 2) * +c.dataset.speed;
      c.style.transform = `translate3d(0,${off}px,0)`;
    });
  }

  /* ---------- Inertia scrolling (mouse wheel only; keyboard, touch and scrollbar stay native) ---------- */
  const smooth = fine && !reduce;
  const sc = { cur: scrollY, target: scrollY, on: false, set: scrollY };
  const maxScroll = () => document.documentElement.scrollHeight - innerHeight;
  const blocked = () => document.body.style.overflow === 'hidden' || !$('#lightbox').hidden;
  if (smooth) {
    document.documentElement.style.scrollBehavior = 'auto';
    addEventListener('wheel', e => {
      if (e.ctrlKey || blocked() || e.target.closest('textarea, select')) return;
      e.preventDefault();
      let d = e.deltaY; if (e.deltaMode === 1) d *= 40; else if (e.deltaMode === 2) d *= innerHeight;
      if (!sc.on) { sc.cur = sc.target = sc.set = scrollY; }
      sc.target = clamp(sc.target + d, 0, maxScroll()); sc.on = true;
    }, { passive: false });
  }
  function smoothStep() {
    if (!sc.on) return;
    if (Math.abs(scrollY - sc.set) > 3) { sc.on = false; return; } // user grabbed the scrollbar / pressed a key
    sc.cur += (sc.target - sc.cur) * .085;
    if (Math.abs(sc.target - sc.cur) < .4) { sc.cur = sc.target; sc.on = false; }
    scrollTo(0, sc.cur); sc.set = scrollY;
  }
  function goTo(y) {
    y = clamp(y, 0, maxScroll());
    if (smooth) { sc.cur = sc.set = scrollY; sc.target = y; sc.on = true; }
    else scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute('href').length < 2) return;
    const el = $(a.getAttribute('href')); if (!el) return;
    e.preventDefault();
    goTo(a.getAttribute('href') === '#top' ? 0 : el.getBoundingClientRect().top + scrollY - 20);
    history.pushState(null, '', a.getAttribute('href'));
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  });

  function loop() {
    smoothStep();
    // cursor easing
    if (fine && !reduce) {
      m.rx += (m.x - m.rx) * .18; m.ry += (m.y - m.ry) * .18;
      dot.style.transform = `translate3d(${m.x}px,${m.y}px,0)`;
      ring.style.transform = `translate3d(${m.rx}px,${m.ry}px,0)`;
      hx += (htx - hx) * .05; hy += (hty - hy) * .05;
      if (back) { back.style.setProperty('--bx', `${hx}px`); back.style.setProperty('--by', `${hy + scrollY * .25}px`); }
    }
    update();
    requestAnimationFrame(loop);
  }

  addEventListener('resize', () => { W = innerWidth; H = innerHeight; layoutJourney(); }, { passive: true });
  addEventListener('load', layoutJourney);
  document.fonts && document.fonts.ready.then(layoutJourney);
  layoutJourney();
  requestAnimationFrame(loop);

  /* ---------- Lightbox ---------- */
  const lb = $('#lightbox'), lbImg = $('img', lb), lbCap = $('.lb-cap', lb);
  let lastFocus = null;
  function openLB(fig) {
    const img = $('img', fig);
    lbImg.src = (img.currentSrc || img.src).replace('-800.jpg', '-1600.jpg'); lbImg.alt = img.alt;
    lbCap.textContent = $('figcaption', fig)?.textContent || '';
    lastFocus = document.activeElement;
    lb.hidden = false; requestAnimationFrame(() => lb.classList.add('open'));
    $('.lb-close', lb).focus();
  }
  function closeLB() {
    if (lb.hidden) return;
    lb.classList.remove('open'); setTimeout(() => { lb.hidden = true; }, 400);
    lastFocus?.focus();
  }
  $$('.mosaic figure, .tl-pic').forEach(f => {
    f.tabIndex = 0; f.setAttribute('role', 'button');
    f.setAttribute('aria-label', `View photo: ${$('figcaption', f)?.textContent || ''}`);
    f.addEventListener('click', () => openLB(f));
    f.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLB(f); } });
  });
  lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lb-close')) closeLB(); });

  /* ---------- Volunteer form → email ---------- */
  const form = $('#volunteer-form'), note = $('.form-note', form);
  form.addEventListener('submit', e => {
    e.preventDefault();
    let ok = true;
    ['name', 'phone', 'area'].forEach(n => {
      const el = form.elements[n], bad = !el.value.trim();
      el.closest('.field').classList.toggle('err', bad); if (bad) ok = false;
    });
    if (!ok) { note.textContent = 'Please fill in your name, phone and area of interest.'; return; }
    const f = form.elements;
    const body = [
      `Name: ${f.name.value.trim()}`,
      `Phone: ${f.phone.value.trim()}`,
      `Email: ${f.email.value.trim() || '-'}`,
      `Would like to help with: ${f.area.value}`,
      '', f.message.value.trim()
    ].join('\n');
    location.href = `mailto:youthofuniverse1@gmail.com?subject=${encodeURIComponent('Volunteer sign-up: ' + f.name.value.trim())}&body=${encodeURIComponent(body)}`;
    note.textContent = 'Opening your email app. Just press send. Thank you for joining the universe!';
  });
})();
