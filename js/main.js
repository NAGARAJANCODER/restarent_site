/* =========================================================================
   Jade Wok — interactions. Plain JS, no framework.
   Every section reads from window.DATA (js/data.js).
   ========================================================================= */
(function () {
  'use strict';
  const D = window.DATA, A = window.ART;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phoneMQ = matchMedia('(max-width: 760px)');
  const isPhone = () => phoneMQ.matches;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = (n) => D.brand.currency + Number(n).toLocaleString('en-IN');
  const pad = (n) => String(n).padStart(2, '0');
  const dishImg = (d) => d.photo || A.dish(d.art, d.id);
  const sceneImg = (o) => (o && o.photo) || A.scene(o);
  const byId = Object.fromEntries(D.dishes.map((d) => [d.id, d]));
  /* ----------------------------------------------------------------------
     PHOTO SHARPENING (up to 4K). Every photo first loads its light 1280px
     file. When it comes near the screen we pick the smallest version that is
     pin-sharp at its displayed size × screen density (2560px or 3840px "4K"),
     decode it in the background, then swap it in — no flash, no jank.
     ---------------------------------------------------------------------- */
  const SIZES = window.ASSET_SIZES || {};
  const baseOf = (src) => (src || '').replace(/-(2k|4k)\.webp$/, '.webp');
  function bestFor(img) {
    const m = SIZES[baseOf(img.getAttribute('src'))]; if (!m) return null;
    const r = img.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    const cover = getComputedStyle(img).objectFit === 'cover';
    const need = (cover ? Math.max(r.width, r.height * m.r) : Math.max(r.width, r.height * m.r)) * Math.min(window.devicePixelRatio || 1, 3);
    let pick = m.v[m.v.length - 1];
    for (const v of m.v) if (v[0] >= need) { pick = v; break; } // at least 1 image pixel per screen pixel
    return pick[1];
  }
  function sharpenNow(img) {
    const want = bestFor(img);
    if (!want || want === img.getAttribute('src')) return;
    const cur = SIZES[baseOf(want)].v.findIndex((v) => v[1] === img.getAttribute('src'));
    const nxt = SIZES[baseOf(want)].v.findIndex((v) => v[1] === want);
    if (cur >= nxt) return; // never downgrade what is already loaded
    const pre = new Image(); pre.decoding = 'async'; pre.src = want;
    pre.decode().then(() => { if (baseOf(img.getAttribute('src')) === baseOf(want)) img.src = want; }).catch(() => { });
  }
  const sharpIO = new IntersectionObserver((ents) => ents.forEach((e) => {
    if (!e.isIntersecting || !e.boundingClientRect.width) return;
    sharpIO.unobserve(e.target); sharpenNow(e.target);
  }), { rootMargin: '500px 0px' });
  function sharpen(root) {
    (root || document).querySelectorAll('img[src^="assets/"]').forEach((img) => {
      if (SIZES[baseOf(img.getAttribute('src'))] && !img.dataset.sharp) { img.dataset.sharp = '1'; sharpIO.observe(img); }
    });
  }
  new MutationObserver((muts) => {
    for (const mu of muts) for (const n of mu.addedNodes) if (n.nodeType === 1) sharpen(n.tagName === 'IMG' ? n.parentNode : n);
  }).observe(document.body, { childList: true, subtree: true });

  // loose ingredients: real transparent PNG cut-outs (assets/props), drawn fallback otherwise
  const PROP_PHOTOS = new Set(D.propPhotos || []);
  const propImg = (n) => (PROP_PHOTOS.has(n) ? `assets/props/${n}.png` : A.prop(n));
  const catLabel = (id) => (D.categories.find((c) => c.id === id) || {}).label || '';
  let vh = innerHeight, vw = innerWidth;

  /* ---------- toast ---------- */
  const toastEl = $('.toast'); let toastT;
  function toast(msg) { toastEl.textContent = msg; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 3200); }

  /* ======================================================================
     SMOOTH SCROLL — wheel / trackpad input is eased into a glide (desktop).
     Touch devices keep their native momentum scrolling.
     ====================================================================== */
  const root = document.documentElement;
  // while the page glides, one invisible fixed layer sits over the content: no hover restyles,
  // no hit-testing of moving elements. Showing/hiding one element is far cheaper than restyling the page.
  const shield = document.createElement('div');
  shield.className = 'scroll-shield'; shield.setAttribute('aria-hidden', 'true');
  document.body.appendChild(shield);
  let scrollEndT, shielded = false;
  addEventListener('scroll', () => {
    if (!shielded && matchMedia('(pointer: fine)').matches) { shield.style.display = 'block'; shielded = true; }
    clearTimeout(scrollEndT);
    scrollEndT = setTimeout(() => { shield.style.display = 'none'; shielded = false; }, 140);
  }, { passive: true });

  const smooth = (() => {
    const fine = matchMedia('(pointer: fine)').matches && !reduce;
    let target = scrollY, cur = scrollY, raf = 0, active = false, last = 0;
    const maxY = () => root.scrollHeight - innerHeight;
    function step(now) {
      const dt = Math.min(0.05, (now - (last || now)) / 1000) || 1 / 60; last = now;
      const k = 1 - Math.pow(1 - 0.115, dt * 60); // same feel at 60 Hz and 120 Hz
      cur += (target - cur) * k;
      if (Math.abs(target - cur) < 0.35) cur = target;
      window.scrollTo(0, cur);
      if (cur !== target) raf = requestAnimationFrame(step); else { raf = 0; active = false; last = 0; }
    }
    function go(y) {
      if (!active) { cur = scrollY; active = true; }
      target = clamp(y, 0, maxY());
      if (!raf) raf = requestAnimationFrame(step);
    }
    function innerScroller(el, dy) { // does an element under the pointer want this wheel?
      for (; el && el !== document.body && el !== root; el = el.parentElement) {
        if (el.scrollHeight <= el.clientHeight + 1) continue;
        const oy = getComputedStyle(el).overflowY;
        if ((oy === 'auto' || oy === 'scroll') && ((dy > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) || (dy < 0 && el.scrollTop > 0))) return true;
      }
      return false;
    }
    if (fine) {
      addEventListener('wheel', (e) => {
        if (e.ctrlKey || e.defaultPrevented || document.body.style.overflow === 'hidden') return;
        if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; // sideways swipes stay native
        const dy = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1);
        if (innerScroller(e.target, dy)) return;
        e.preventDefault();
        go((active ? target : scrollY) + dy);
      }, { passive: false });
      // keyboard / scrollbar drags are native: keep the glide in sync with them
      addEventListener('scroll', () => { if (!active) target = cur = scrollY; }, { passive: true });
      addEventListener('resize', () => { target = clamp(target, 0, maxY()); });
    }
    return { go, fine };
  })();
  function smoothTo(dest) {
    const y = typeof dest === 'number' ? dest : dest.getBoundingClientRect().top + scrollY;
    if (smooth.fine) smooth.go(y);
    else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  }
  // in-page links glide too
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented) return;
    const id = a.getAttribute('href').slice(1), el = id && document.getElementById(id);
    if (!el) return;
    e.preventDefault(); smoothTo(el);
    history.replaceState(null, '', '#' + id);
  });

  /* ======================================================================
     BRAND, LOGO, TICKER, HOURS
     ====================================================================== */
  const FLAME = `<svg viewBox="0 0 40 44" aria-hidden="true"><path d="M20 2c4 8 13 13 13 25a13 13 0 0 1-26 0c0-7 4-11 6-17 2 5 4 7 6 7-2-6-1-10 1-15z" fill="#ff7a1a"/><path d="M20 16c3 6 8 9 8 15a8 8 0 0 1-16 0c0-4 2-6 4-10 1 3 2 4 3 4-1-3 0-6 1-9z" fill="#ffc21a"/><path d="M20 28c2 3 4 4 4 7a4 4 0 0 1-8 0c0-2 2-4 4-7z" fill="#fff4c0"/></svg>`;
  function logoHTML() {
    const w = esc(D.brand.word), i = w.toUpperCase().indexOf('O');
    const word = i >= 0 ? w.slice(0, i) + FLAME + w.slice(i + 1) : w;
    return `<span class="lt">${esc(D.brand.top)}</span><span class="lw">${word}</span>`;
  }
  $$('[data-logo]').forEach((el) => (el.innerHTML = logoHTML()));
  $$('[data-brand]').forEach((el) => { el.textContent = D.brand[el.dataset.brand] || ''; const h = el.dataset.brandHref; if (h) el.href = h + ':' + (D.brand[el.dataset.brand] || '').replace(/\s/g, ''); });
  $('.yr').textContent = new Date().getFullYear();

  $('.ticker-track').innerHTML = [...D.ticker, ...D.ticker, ...D.ticker, ...D.ticker].map((t) => `<span>${esc(t)}</span><span class="star">✦</span>`).join('');

  const toMin = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function openState(now = new Date()) {
    const h = D.hours[now.getDay()], m = now.getHours() * 60 + now.getMinutes();
    if (h && m >= toMin(h[0]) && m < toMin(h[1])) return { open: true, text: `Open now · until ${h[1]}` };
    for (let i = 0; i < 8; i++) {
      const d = new Date(now); d.setDate(d.getDate() + i);
      const hh = D.hours[d.getDay()];
      if (!hh || (i === 0 && m >= toMin(hh[0]))) continue;
      return { open: false, text: `Closed · opens ${i === 0 ? 'today' : i === 1 ? 'tomorrow' : DAYS[d.getDay()]} ${hh[0]}` };
    }
    return { open: false, text: 'Closed' };
  }
  function paintOpen() {
    const s = openState(), pill = $('.open-pill');
    pill.classList.toggle('closed', !s.open); $('span', pill).textContent = s.text;
    $('.bk-open').textContent = s.text;
  }
  paintOpen(); setInterval(paintOpen, 60000);
  const today = new Date().getDay();
  $('.f-hours').innerHTML = [1, 2, 3, 4, 5, 6, 0].map((d) => `<li class="${d === today ? 'today' : ''}"><span>${DAYS[d].slice(0, 3)}</span><span>${D.hours[d] ? D.hours[d].join(' – ') : 'Closed'}</span></li>`).join('');

  /* ======================================================================
     NAV — active section, progress, hide on scroll down, burger
     ====================================================================== */
  const nav = $('#nav');
  $('.burger').addEventListener('click', () => { const o = nav.classList.toggle('open'); $('.burger').setAttribute('aria-expanded', o); });
  $$('.nav-links a').forEach((a) => a.addEventListener('click', () => nav.classList.remove('open')));
  const navMap = { home: 'home', 'set-table': 'home', kitchen: 'kitchen', dining: 'kitchen', cocktails: 'cocktails', offers: 'cocktails', menu: 'menu', 'fire-steam': 'kitchen', nights: 'cocktails', book: 'home' };
  const secIO = new IntersectionObserver((ents) => {
    ents.forEach((e) => {
      if (!e.isIntersecting) return;
      const k = navMap[e.target.id];
      $$('.nav-links a').forEach((a) => a.classList.toggle('on', a.dataset.sec === k));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main > section').forEach((s) => secIO.observe(s));
  let lastY = scrollY, lastP = '';
  const navProg = $('.nav-progress');
  function navScroll() {
    const y = scrollY, max = document.documentElement.scrollHeight - vh;
    const p = (y / max).toFixed(3);
    if (p !== lastP) { navProg.style.transform = `scaleX(${p})`; lastP = p; }
    if (!nav.classList.contains('open')) nav.classList.toggle('hide', y > lastY + 4 && y > 600 && !inPinned());
    if (y < lastY - 4 || y < 600) nav.classList.remove('hide');
    lastY = y;
  }
  function inPinned() { return false; }

  /* pause every looping CSS animation while it is off screen (no per-frame work for things nobody sees) */
  const animIO = new IntersectionObserver((ents) => ents.forEach((e) => e.target.classList.toggle('anim-off', !e.isIntersecting)), { rootMargin: '100px 0px' });
  $$('.marquee, .n-strip, .hint, .book-stage, .fx-glow, .reel-head, .o-dots, .hero-row, .k-media').forEach((el) => animIO.observe(el));

  /* reveal */
  const rvIO = new IntersectionObserver((ents) => ents.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); rvIO.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
  $$('.rv').forEach((el) => rvIO.observe(el));

  /* ======================================================================
     1. HERO — rotating table
     ====================================================================== */
  const hero = (() => {
    const dishes = D.dishes.filter((d) => d.signature).slice(0, 8);
    const n = dishes.length, step = 360 / n;
    const table = $('#heroTable'), heroEl = $('.hero');
    let cur = 0, ang = 0, target = 0, raf = 0, dragging = false, interacted = false, visible = true;
    const front = () => (isPhone() ? 270 : 224);
    const els = dishes.map((d, i) => {
      const el = document.createElement('div');
      el.className = 'hdish';
      el.innerHTML = `<div class="hdish-in"><span class="splash"></span><img src="${dishImg(d)}" alt="${esc(d.name)}" draggable="false"></div><button type="button" aria-label="${esc(d.name)}"></button>`;
      table.appendChild(el);
      $('button', el).addEventListener('click', (e) => { if (moved) return; e.stopPropagation(); interacted = true; if (i === cur) viewer.open(d); else goTo(i); });
      return el;
    });
    $('.dashes').innerHTML = dishes.map((d, i) => `<button type="button" aria-label="${esc(d.name)}"></button>`).join('');
    $$('.dashes button').forEach((b, i) => b.addEventListener('click', () => { interacted = true; goTo(i); }));
    $('.h-tot').textContent = '/ ' + pad(n);

    function place() {
      const T = table.offsetWidth, R = T * 0.355;
      els.forEach((el, i) => {
        const a = (i * step) * Math.PI / 180;
        el.style.transform = `translate(${(Math.cos(a) * R).toFixed(1)}px, ${(Math.sin(a) * R).toFixed(1)}px)`;
      });
    }
    // The turn is a CSS transition on the `rotate` property of the table and of each
    // (counter-rotating) dish. Every dish is its own GPU layer, so the browser animates
    // the whole turn on the compositor: no per-frame JavaScript, no repaint of the table.
    const ins = els.map((el) => el.firstElementChild);
    function render(animate) {
      table.classList.toggle('turning', !!animate && !reduce);
      const a = ang.toFixed(2);
      table.style.rotate = `${a}deg`;
      ins.forEach((d) => (d.style.rotate = `${-a}deg`));
    }
    // the angle the table is visually at right now (mid-turn included)
    function liveAngle() {
      const r = getComputedStyle(table).rotate;
      const v = parseFloat(r);
      return isNaN(v) ? ang : v;
    }
    function text(i) {
      const d = dishes[i], words = d.name.split(' ');
      const last = words.length > 1 ? words.pop() : '';
      const nm = $('.hero-name');
      $('.l1', nm).textContent = words.join(' ');
      $('.l2', nm).textContent = last;
      nm.classList.remove('swap'); void nm.offsetWidth; nm.classList.add('swap');
      $('.h-idx').textContent = pad(i + 1);
      $('.h-cat').textContent = catLabel(d.cat);
      $('.hero-desc').textContent = d.desc;
      $('.hero-price').textContent = money(d.price);
      $('.hero-row .vegmark').classList.toggle('veg', d.veg);
      $$('.dashes button').forEach((b, k) => b.classList.toggle('on', k === i));
      els.forEach((el, k) => el.classList.toggle('on', k === i));
    }
    function goTo(i, instant) {
      cur = ((i % n) + n) % n;
      let t = front() - cur * step;
      t = ang + ((((t - ang) % 360) + 540) % 360 - 180); // shortest way round
      target = ang = t;
      render(!instant);
      text(cur);
    }
    $('.hero .prev').addEventListener('click', () => { interacted = true; goTo(cur - 1); });
    $('.hero .next').addEventListener('click', () => { interacted = true; goTo(cur + 1); });
    $('.view-dish').addEventListener('click', () => viewer.open(dishes[cur]));

    // drag to rotate
    let moved = false, startA = 0, startAng = 0, cx = 0, cy = 0, sx = 0, sy = 0, pid = null;
    const pAng = (x, y) => Math.atan2(y - cy, x - cx) * 180 / Math.PI;
    table.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      const r = table.getBoundingClientRect();
      cx = r.left + r.width / 2; cy = r.top + r.height / 2;
      sx = e.clientX; sy = e.clientY; moved = false; pid = e.pointerId;
      startA = pAng(e.clientX, e.clientY); dragging = true; interacted = true;
    });
    let dragRaf = 0, dragX = 0, dragY = 0;
    addEventListener('pointermove', (e) => {
      if (!dragging || e.pointerId !== pid) return;
      if (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) < 8) return;
      if (!moved) {
        moved = true; table.classList.add('drag');
        try { table.setPointerCapture(pid); } catch (_) { }
        // grab the table where it visually is, even mid-turn
        ang = liveAngle(); startAng = ang; startA = pAng(e.clientX, e.clientY);
        render(false);
      }
      dragX = e.clientX; dragY = e.clientY;
      if (!dragRaf) dragRaf = requestAnimationFrame(() => { // at most one update per frame
        dragRaf = 0;
        let da = pAng(dragX, dragY) - startA;
        da = ((da + 540) % 360) - 180;
        ang = target = startAng + da;
        render(false);
      });
    });
    const end = () => {
      if (!dragging) return;
      dragging = false; table.classList.remove('drag');
      if (moved) { cancelAnimationFrame(dragRaf); dragRaf = 0; const idx = Math.round((front() - ang) / step); goTo(idx); setTimeout(() => (moved = false), 0); }
    };
    addEventListener('pointerup', end); addEventListener('pointercancel', end);

    // auto-advance until the guest touches it
    new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(heroEl);
    setInterval(() => { if (!interacted && visible && !document.hidden && !viewer.isOpen()) goTo(cur + 1); }, 5200);

    function layout() { place(); goTo(cur, true); }
    // start on the third dish like a lit table mid-service
    requestAnimationFrame(() => { place(); goTo(Math.min(2, n - 1), true); });
    return { layout };
  })();

  /* dish viewer: zoom plate, ingredients fly out */
  const viewer = (() => {
    const box = $('.dish-view');
    let open = false, last = null, curDish = null;
    function show(d) {
      curDish = d; last = document.activeElement;
      $('.dv-plate > img', box).src = dishImg(d);
      $('.dv-plate > img', box).alt = d.name;
      $('.dv-cat', box).textContent = catLabel(d.cat);
      $('#dvName').textContent = d.name;
      $('.dv-cn', box).textContent = d.cn || '';
      $('.dv-desc', box).textContent = d.desc;
      $('.dv-price', box).textContent = money(d.price);
      const props = d.props && d.props.length ? d.props : ['chilli', 'clove', 'ginger', 'anise'];
      const list = []; for (let i = 0; i < 8; i++) list.push(props[i % props.length]);
      const wrap = $('.dv-props', box); wrap.classList.remove('out');
      wrap.innerHTML = list.map((p) => `<img src="${propImg(p)}" alt="" decoding="async">`).join('');
      box.hidden = false; open = true;
      document.body.style.overflow = 'hidden';
      setTimeout(() => sharpenNow($('.dv-plate > img', box)), 850); // big plate: upgrade to the 1440px crop once it has zoomed in
      requestAnimationFrame(() => requestAnimationFrame(() => {
        wrap.classList.add('out');
        $$('img', wrap).forEach((im, i) => {
          // ring of real ingredients just outside the plate; small tilts keep the photo lighting believable
          const a = (i / list.length) * Math.PI * 2 + 0.4, r = 228 + (i % 2) * 22;
          im.style.transitionDelay = (0.15 + i * 0.06) + 's';
          im.style.transform = `translate(${(Math.cos(a) * r).toFixed(1)}%, ${(Math.sin(a) * r).toFixed(1)}%) rotate(${((i * 37) % 80) - 40}deg) scale(1)`;
        });
      }));
      $('.dv-close', box).focus();
    }
    function hide() { if (!open) return; box.hidden = true; open = false; document.body.style.overflow = ''; if (last) last.focus(); }
    $$('[data-close]', box).forEach((b) => b.addEventListener('click', hide));
    $('.dv-add', box).addEventListener('click', () => { setTable.add(curDish.id); hide(); toast(`${curDish.name} added to your table`); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
    return { open: show, isOpen: () => open };
  })();

  /* ======================================================================
     2. SET YOUR OWN TABLE
     ====================================================================== */
  const setTable = (() => {
    const order = new Map(); // id -> qty
    const spotOf = new Map(); // id -> spot index
    const SPOTS = [[50, 50], ...Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2 - Math.PI / 2; return [50 + Math.cos(a) * 31, 50 + Math.sin(a) * 31]; })];
    const spotsEl = $('.st-spots'), tableEl = $('#stTable'), list = $('.st-list'), tick = $('.ticket');
    let tab = D.categories[0].id;

    $('.tabs').innerHTML = D.categories.map((c) => `<button type="button" role="tab" data-cat="${c.id}">${esc(c.label)}</button>`).join('');
    $$('.tabs button').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.cat; renderList(); }));

    function renderList() {
      $$('.tabs button').forEach((b) => { b.classList.toggle('on', b.dataset.cat === tab); b.setAttribute('aria-selected', b.dataset.cat === tab); });
      list.innerHTML = D.dishes.filter((d) => d.cat === tab).map((d, i) => `
        <li style="animation-delay:${i * 0.05}s">
          <div class="st-thumb"><img src="${dishImg(d)}" alt="" loading="lazy">${order.get(d.id) ? `<b>${order.get(d.id)}</b>` : ''}</div>
          <div class="st-info"><h3>${esc(d.name)} <span class="dot ${d.veg ? 'veg' : ''}" title="${d.veg ? 'Veg' : 'Non-veg'}"></span></h3><p>${esc(d.desc)}</p></div>
          <span class="st-price">${money(d.price)}</span>
          <button class="add" type="button" data-id="${d.id}" aria-label="Add ${esc(d.name)}">+</button>
        </li>`).join('');
      $$('.add', list).forEach((b) => b.addEventListener('click', () => add(b.dataset.id)));
    }
    function freeSpot() { const used = new Set(spotOf.values()); for (let i = 0; i < SPOTS.length; i++) if (!used.has(i)) return i; return -1; }
    function add(id) {
      const q = (order.get(id) || 0) + 1; order.set(id, q);
      if (!spotOf.has(id)) {
        const s = freeSpot();
        if (s >= 0) {
          spotOf.set(id, s);
          const el = document.createElement('div');
          el.className = 'st-dish drop'; el.dataset.id = id;
          el.style.left = SPOTS[s][0] + '%'; el.style.top = SPOTS[s][1] + '%';
          el.innerHTML = `<img src="${dishImg(byId[id])}" alt="${esc(byId[id].name)}"><span class="st-badge" hidden></span>`;
          spotsEl.appendChild(el);
        }
      }
      const el = $(`.st-dish[data-id="${id}"]`, spotsEl);
      if (el) { const b = $('.st-badge', el); b.hidden = q < 2; b.textContent = '×' + q; b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
      update();
    }
    function remove(id) {
      const q = (order.get(id) || 0) - 1;
      if (q <= 0) {
        order.delete(id); spotOf.delete(id);
        const el = $(`.st-dish[data-id="${id}"]`, spotsEl);
        if (el) { el.classList.add('leave'); setTimeout(() => el.remove(), 350); }
      } else {
        order.set(id, q);
        const el = $(`.st-dish[data-id="${id}"]`, spotsEl);
        if (el) { const b = $('.st-badge', el); b.hidden = q < 2; b.textContent = '×' + q; }
      }
      update();
    }
    function clear() { [...order.keys()].forEach((id) => { order.set(id, 1); remove(id); }); }
    function total() { let t = 0, c = 0; order.forEach((q, id) => { t += byId[id].price * q; c += q; }); return { t, c }; }
    function update() {
      const { t, c } = total();
      tableEl.classList.toggle('has', order.size > 0);
      tick.classList.toggle('has', order.size > 0);
      $('.t-count span', tick).textContent = c;
      $('.t-total b', tick).textContent = money(t);
      $('.t-order', tick).disabled = !c;
      $('.t-lines', tick).innerHTML = [...order].map(([id, q]) => `<li><span>${q > 1 ? `<small>${q}×</small>` : ''}${esc(byId[id].name)}</span><b>${money(byId[id].price * q)}</b><button type="button" data-id="${id}" aria-label="Remove one ${esc(byId[id].name)}">−</button></li>`).join('');
      $$('.t-lines button', tick).forEach((b) => b.addEventListener('click', () => remove(b.dataset.id)));
      renderList();
      booking.setPre(c ? { c, t, items: [...order].map(([id, q]) => (q > 1 ? q + '× ' : '') + byId[id].name) } : null);
    }
    $('.t-clear').addEventListener('click', clear);
    $('.t-order').addEventListener('click', () => { smoothTo(document.getElementById('book')); toast('Your table is carried into the booking as a pre-order'); });
    return { add, init: renderList };
  })();

  /* ======================================================================
     3. KITCHEN + combos
     ====================================================================== */
  $('.combos').innerHTML = D.combos.map((c) => `
    <article class="combo rv">
      <div class="c-img"><img src="${sceneImg(c.scene)}" alt="" loading="lazy">
        <span class="c-tag">${esc(c.tag)}</span><span class="c-cat">${esc(c.cat)}</span>
        <span class="c-rate">${c.rating.toFixed(1)} ★<small>${esc(c.reviews)}</small></span></div>
      <div class="c-body"><h3>${esc(c.name)}</h3><p class="c-items">${esc(c.items)}</p>
        <div class="c-price"><s>${money(c.was)}</s><b>${money(c.price)}</b><em>Save ${money(c.was - c.price)}</em></div></div>
    </article>`).join('');
  $$('.combos .rv').forEach((el, i) => { el.style.transitionDelay = i * 0.08 + 's'; rvIO.observe(el); });

  /* lazy video support (when real clips are configured in DATA.media) */
  function mountVideo(holder, cfg) {
    const v = document.createElement('video');
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none';
    if (cfg.poster) v.poster = cfg.poster;
    holder.innerHTML = ''; holder.appendChild(v);
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !v.src) { const small = isPhone() || (navigator.connection && navigator.connection.saveData); v.src = (small && cfg.phone) || cfg.src; }
      if (e.intersectionRatio >= 0.15) v.play().catch(() => { }); else v.pause();
    }, { rootMargin: '600px 0px', threshold: [0, 0.15] });
    io.observe(v);
  }
  // photos under the live canvases (remove the img + glow when there is no photo)
  $$('[data-photo]').forEach((img) => {
    const src = D.media[img.dataset.photo];
    if (src) img.src = src; else { $$('.fx-glow', img.parentElement).forEach((g) => g.remove()); img.remove(); }
  });
  const hasPhoto = (k) => !!D.media[k];
  if (D.media.kitchenVideo) mountVideo($('.k-media'), D.media.kitchenVideo);
  else new FX.Fire($('[data-fx="kitchen"]'), { x: 0.6, y: 0.74, spread: 0.13, kitchen: true, overlay: hasPhoto('kitchenPhoto'), res: 0.75, glow: [0.33, 0.42] });

  /* ======================================================================
     4. DINING STRIPS
     ====================================================================== */
  (() => {
    const wrap = $('.strips');
    wrap.innerHTML = D.dining.map((s, i) => `<button class="strip${i === 1 ? ' on' : ''}" type="button" aria-label="${esc(s.name)}"><img src="${sceneImg(s.scene)}" alt="" loading="lazy"><span class="strip-v">${esc(s.name)}</span><span class="strip-o"><small>${esc(D.brand.name)}</small><b>${esc(s.name)}</b></span></button>`).join('');
    const strips = $$('.strip', wrap);
    const open = (i) => strips.forEach((s, k) => { s.classList.toggle('on', k === i); s.setAttribute('aria-expanded', k === i); });
    let tapY = -1e9;
    strips.forEach((s, i) => {
      s.addEventListener('mouseenter', () => { if (!isPhone()) open(i); });
      s.addEventListener('focus', () => open(i));
      s.addEventListener('click', () => { open(i); tapY = scrollY; });
    });
    // phones: open the strip under 55% of the screen while scrolling (a tap wins)
    let ticking = false;
    addEventListener('scroll', () => {
      if (!isPhone() || ticking) return; ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        if (Math.abs(scrollY - tapY) < vh / 3) return;
        const line = vh * 0.55;
        const hit = strips.findIndex((s) => { const r = s.getBoundingClientRect(); return r.top <= line && r.bottom >= line; });
        if (hit >= 0 && !strips[hit].classList.contains('on')) open(hit);
      });
    }, { passive: true });
  })();

  /* ======================================================================
     5. COCKTAIL REEL — pinned, vertical scroll -> horizontal cards
     ====================================================================== */
  const reel = (() => {
    const sec = $('#cocktails'), track = $('.reel-track'), cards = [];
    track.innerHTML = D.cocktails.map((c, i) => `
      <article class="ck" style="--tilt:${[-3, 2.5, -1.5, 3, -2.5, 1.5, -3, 2][i % 8]}deg;--dy:${i % 2 ? -24 : 18}px">
        <span class="ck-num">${pad(i + 1)}</span>
        <div class="ck-img"><img src="${c.photo || A.cocktail(c)}" alt="" loading="lazy"></div>
        <h3>${esc(c.name)}</h3><p><span>${esc(c.desc)}</span><b>${money(c.price)}</b></p>
      </article>`).join('');
    cards.push(...$$('.ck', track));
    let top = 0, span = 1, maxX = 0, x = 0, lastP = -1, raf = 0, active = false;
    const hold = () => vh * 0.12;
    function measure() {
      maxX = Math.max(0, track.scrollWidth - vw);
      sec.style.height = (vh + maxX + hold() * 2) + 'px';
      top = sec.getBoundingClientRect().top + scrollY;
      span = Math.max(1, sec.offsetHeight - vh);
    }
    const prog = $('.reel-progress'), count = $('.reel-count');
    let lastTf = '', lastWob = '', lastCount = '';
    function frame() {
      raf = 0;
      const p = clamp((scrollY - top - hold()) / Math.max(1, span - 2 * hold()), 0, 1);
      const tx = -p * maxX;
      const dx = tx - x;
      x += dx * (reduce ? 1 : 0.18);
      if (Math.abs(tx - x) < 0.5) x = tx;
      const tf = `translate3d(${x.toFixed(1)}px,0,0)`;
      if (tf !== lastTf) { track.style.transform = tf; lastTf = tf; }
      // cards lean with the scroll speed: one inherited variable, written only when it changes
      const wob = clamp(dx * 0.02, -6, 6).toFixed(1) + 'deg';
      if (wob !== lastWob) { track.style.setProperty('--wob', wob); lastWob = wob; }
      if (p !== lastP) {
        lastP = p;
        prog.style.setProperty('--rp', p.toFixed(3));
        const c = `${pad(Math.min(cards.length, 1 + Math.round(p * (cards.length - 1))))} / ${pad(cards.length)}`;
        if (c !== lastCount) { count.textContent = c; lastCount = c; }
      }
      if (active || x !== tx) raf = requestAnimationFrame(frame);
    }
    new IntersectionObserver(([e]) => { active = e.isIntersecting; if (active && !raf) raf = requestAnimationFrame(frame); }).observe(sec);
    return { measure, kick: () => { if (!raf) raf = requestAnimationFrame(frame); } };
  })();

  /* typed headline */
  (() => {
    const words = ['Wildly', 'Seriously', 'Deliciously'], el = $('.typed');
    if (reduce) { el.textContent = words[0]; return; }
    let w = 0, c = words[0].length, del = true, wait = 1400;
    (function loop() {
      const word = words[w];
      if (wait > 0) { const t = wait; wait = 0; return setTimeout(loop, t); }
      if (del) { c--; if (c <= 0) { del = false; w = (w + 1) % words.length; } }
      else { c++; if (c >= words[w].length) { del = true; wait = 1600; } }
      el.textContent = words[w].slice(0, Math.max(0, c)) || '​';
      setTimeout(loop, del ? 55 : 95);
    })();
  })();

  /* jelly ribbon: text on a wavy path, ripples and reacts to the mouse */
  (() => {
    const box = $('.ribbon'), svg = $('.ribbon-svg'), path = $('#ribbonPath'), band = $('.rb-band'), sh = $('.rb-shadow'), tp = $('.rb-text textPath');
    const names = [...D.cocktails.map((c) => c.name), ...D.nights.slice(0, 4).map((n) => n.title)];
    let unit = 0, W = 0, H = 0, N = 26, pts = [], mouse = null, t = 0, off = 0, run = false, raf = 0, last = 0;
    const tspans = (k) => Array.from({ length: k }, () => names.map((n) => `${esc(n)}<tspan class="star"> ◆ </tspan>`).join('')).join('');
    function measure() {
      const r = box.getBoundingClientRect(); W = r.width; H = r.height;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      pts = Array.from({ length: N }, (_, i) => ({ x: -80 + (i / (N - 1)) * (W + 160), y: H / 2, oy: 0 }));
      tp.innerHTML = tspans(1);
      unit = tp.getComputedTextLength() || 1200;
      tp.innerHTML = tspans(Math.ceil((W + 400) / unit) + 1);
    }
    function d() {
      let s = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
      for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i].x + pts[i + 1].x) / 2, my = (pts[i].y + pts[i + 1].y) / 2; s += ` Q${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`; }
      const L = pts[pts.length - 1]; return s + ` L${L.x.toFixed(1)} ${L.y.toFixed(1)}`;
    }
    function frame(now) {
      const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; t += dt;
      pts.forEach((p, i) => {
        let ty = Math.sin(t * 1.3 + i * 0.55) * H * 0.09 + Math.sin(t * 0.7 + i * 0.21) * H * 0.05;
        if (mouse) { const dx = p.x - mouse.x, f = Math.exp(-(dx * dx) / (2 * 120 * 120)); ty += (mouse.y - H / 2) * 0.9 * f + Math.sign(dx || 1) * 0; }
        p.oy += (ty - p.oy) * 0.12; p.y = H / 2 + p.oy;
      });
      path.setAttribute('d', d()); // band + shadow are <use> copies of this one path
      off = (off + dt * 70) % unit;
      tp.setAttribute('startOffset', (-off).toFixed(1));
      raf = run ? requestAnimationFrame(frame) : 0;
    }
    box.addEventListener('pointermove', (e) => { const r = box.getBoundingClientRect(); mouse = { x: e.clientX - r.left, y: clamp(e.clientY - r.top, 0, H) }; });
    box.addEventListener('pointerleave', () => (mouse = null));
    new IntersectionObserver(([e]) => { run = e.isIntersecting && !reduce; if (run && !raf) { last = 0; raf = requestAnimationFrame(frame); } }).observe(box);
    measure(); frame(performance.now());
    window.addEventListener('resize', () => measure());
    if (document.fonts) document.fonts.ready.then(measure);
  })();

  /* ======================================================================
     6. OFFERS slider
     ====================================================================== */
  (() => {
    const wrap = $('.offer-slides'), dots = $('.o-dots');
    const propsFor = { xlb: ['ginger', 'clove', 'chillihalf', 'lime'], wontons: ['chilli', 'garlic', 'anise', 'chillipair'], duck: ['anise', 'ginger2', 'spice', 'lime'] };
    const pos = [[4, 6, -20], [80, 2, 30], [2, 74, 40], [84, 72, -10]];
    wrap.innerHTML = D.offers.map((o, i) => `
      <div class="offer${i === 0 ? ' on' : ''}" aria-hidden="${i !== 0}">
        <p class="o-brand">${esc(D.brand.name.toUpperCase())}<small>Chinese kitchen</small></p>
        <div class="o-copy">
          <span class="o-kicker">${esc(o.kicker)}</span>
          <h3 class="o-title">${esc(o.title)}</h3>
          <p class="o-title2">${esc(o.title2)}</p>
          <span class="o-script">${esc(o.script)}</span>
          <div class="o-foot"><a class="btn-sun" href="#book">${esc(o.cta)}</a><p class="o-note"><b>${esc(o.note)}</b>${esc(o.note2)}</p></div>
        </div>
        <div class="o-art">
          <span class="o-ring"></span>
          ${(propsFor[o.art] || propsFor.xlb).map((p, k) => `<img class="o-prop" src="${propImg(p)}" alt="" loading="lazy" decoding="async" style="left:${pos[k][0]}%;top:${pos[k][1]}%;transform:rotate(${pos[k][2]}deg)">`).join('')}
          <img class="o-dish" src="${o.photo || A.dish(o.art, 'offer' + i)}" alt="">
        </div>
        <div class="o-badge"><span>${esc(o.badge[0])}<b>${esc(o.badge[1])}</b>${esc(o.badge[2])}</span></div>
        <p class="o-site">${esc(D.brand.site)}</p>
      </div>`).join('');
    dots.innerHTML = D.offers.map((o, i) => `<button type="button" aria-label="Offer ${i + 1}"></button>`).join('');
    const slides = $$('.offer', wrap), ds = $$('button', dots);
    let i = 0, timer;
    const DUR = 6000;
    dots.style.setProperty('--dur', DUR / 1000 + 's');
    function go(k) {
      i = (k + slides.length) % slides.length;
      slides.forEach((s, n) => { s.classList.toggle('on', n === i); s.setAttribute('aria-hidden', n !== i); });
      ds.forEach((d, n) => { d.classList.remove('on'); if (n === i) { void d.offsetWidth; d.classList.add('on'); } });
      clearTimeout(timer); if (!reduce) timer = setTimeout(() => go(i + 1), DUR);
    }
    $('.o-prev').addEventListener('click', () => go(i - 1));
    $('.o-next').addEventListener('click', () => go(i + 1));
    ds.forEach((d, n) => d.addEventListener('click', () => go(n)));
    let sx = null; wrap.addEventListener('pointerdown', (e) => (sx = e.clientX)); wrap.addEventListener('pointerup', (e) => { if (sx != null && Math.abs(e.clientX - sx) > 40) go(i + (e.clientX < sx ? 1 : -1)); sx = null; });
    go(0);
  })();

  /* ======================================================================
     7. MENU BOOK — scroll-driven page turns
     ====================================================================== */
  const book = (() => {
    const sec = $('#menu'), stage = $('.book-stage'), bookEl = $('.book'), leavesEl = $('.leaves');
    const cats = D.categories;
    const chapters = [
      { key: 'start', name: 'Dim Sum', cn: '点心', tag: 'Folded by hand every morning, steamed to order', items: D.dishes.filter((d) => d.cat === 'start') },
      { key: 'wok', name: 'From the Wok', cn: '镬炒', tag: 'Full flame, seconds in the pan, straight to you', items: D.dishes.filter((d) => d.cat === 'wok'), scene: { flame: true, bg: ['#2a0e05', '#000'], seed: 71 } },
      { key: 'roast', name: 'Roast', cn: '烧味', tag: 'Hung, lacquered and roasted over the day', items: D.dishes.filter((d) => d.cat === 'roast'), scene: { dish: 'duck', bg: ['#3d1d0e', '#0c0503'], table: 'wood', seed: 72 } },
      { key: 'noodles', name: 'Noodles & Rice', cn: '面饭', tag: 'Pulled, tossed and finished at the pass', items: D.dishes.filter((d) => d.cat === 'noodles' || d.cat === 'sweet'), scene: { dish: 'dandan', bg: ['#2f2a20', '#080706'], table: 'stone', steam: true, seed: 73 } },
      { key: 'bar', name: 'Bar & Tea', cn: '茶酒', tag: 'Cocktails with a Chinese pantry, teas poured gongfu', items: D.bar, scene: { glass: { glass: 'coupe', liquid: ['#ffb347', '#d9641c'], garnish: 'orange' }, bg: ['#3a1d08', '#060300'], lights: 'warm', seed: 74 } },
      { key: 'tasting', name: 'Tasting', cn: '品鉴', tag: 'Five courses, the whole kitchen in one evening', items: D.tasting.courses, tasting: true, scene: { dish: 'xlb', bg: ['#2a2018', '#070504'], steam: true, table: 'linen', seed: 75 } }
    ];
    const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
    const wave = `<svg class="ch-wave" viewBox="0 0 300 10" preserveAspectRatio="none"><path d="M0 6 Q37 0 75 5 T150 5 T225 5 T300 4" stroke="#b5123f" stroke-width="2" fill="none" opacity=".75"/></svg>`;
    const coverHTML = `<div class="pg cover"><span class="logo">${logoHTML()}</span><span class="cover-cn">${esc(D.brand.cn)}</span><span class="cover-t">Menu · 菜单</span><span class="cover-hint">Scroll to open</span></div>`;
    const BP = D.bookPhotos || {};
    const welcomeHTML = `<div class="pg"><img class="pg-photo" src="${BP.welcome || A.scene({ w: 800, h: 350, dish: 'xlb', bg: ['#2a2018', '#070504'], steam: true, table: 'linen', seed: 70 })}" alt="">
      <p class="pg-cn">${esc(D.brand.cn)}</p><h4 class="pg-h">Welcome to <em>${esc(D.brand.name)}</em></h4>
      <p class="pg-p">Wok hei is the smoky breath a seasoned wok gives food only at full fire. Everything on these pages is cooked for it: fast, hot, and to order.</p>
      <ul class="toc">${chapters.map((c, i) => `<li><i>${c.cn}</i>${esc(c.name)}<span></span><b>${pad(3 + i * 2)}</b></li>`).join('')}</ul><span class="pg-num">02</span></div>`;
    const listHTML = (c, i, num) => `<div class="pg"><div class="ch-head"><span class="ch-cn">${c.cn}</span><div><small>Chapter ${ROMAN[i]}</small><h4>${esc(c.name)}</h4></div><span class="ch-stamp">${c.cn[0]}</span></div>${wave}<p class="ch-tag">${esc(c.tag)}</p>
      ${c.items.slice(0, 6).map((d) => `<div class="mi"><div class="mi-top">${c.tasting ? '' : `<span class="vegmark ${d.veg ? 'veg' : ''}"></span>`}<span class="mi-name">${esc(d.name)}</span><span class="mi-dots"></span>${d.price ? `<span class="mi-price">${money(d.price)}</span>` : ''}</div><p class="mi-line">${esc(d.line || d.desc || '')}</p></div>`).join('')}
      ${c.tasting ? `<p class="tasting-price"><span>Per guest</span><b>${money(D.tasting.price)}</b></p>` : `<p class="legend"><span class="vegmark veg"></span>Veg <span class="vegmark"></span>Non-veg · ${D.brand.currency}, taxes extra</p>`}<span class="pg-num">${pad(num)}</span></div>`;
    const photoHTML = (c, num) => `<div class="pg photo-pg"><img src="${BP[c.key] || A.scene(Object.assign({ w: 600, h: 820 }, c.scene))}" alt="" loading="lazy"><div class="photo-cap"><span>${c.cn}</span><b>${esc(c.name)}</b><small>Chapter ${ROMAN[chapters.indexOf(c)]}</small></div><span class="pg-num">${pad(num)}</span></div>`;
    // leaf i: front = right page, back = left page of next spread
    const leaves = [];
    leaves.push([coverHTML, welcomeHTML]);
    chapters.forEach((c, i) => {
      const next = chapters[i + 1];
      leaves.push([listHTML(c, i, 3 + i * 2), next ? photoHTML(next, 4 + i * 2) : `<div class="pg bcover"><span>${esc(D.brand.cn)}</span></div>`]);
    });
    leavesEl.innerHTML = leaves.map(([f, b]) => `<div class="leaf"><div class="face front">${f}</div><div class="face back">${b}</div></div>`).join('');
    const L = $$('.leaf', leavesEl);
    const pages = L.length - 1; // last leaf never turns (keeps the final spread open)
    const chipNames = ['Cover', ...chapters.map((c) => c.name)];
    $('.chips').innerHTML = chipNames.map((n, i) => `<button type="button" data-k="${i}">${esc(n)}</button>`).join('');
    const chipEls = $$('.chips button');

    let top = 0, height = 1, W = 400, H = 560, p = 0, target = 0, raf = 0, lastKey = '', active = false;
    function measure() {
      const phone = isPhone();
      const pin = $('.book-pin', sec), cs = getComputedStyle(pin), gap = parseFloat(cs.rowGap) || 18;
      const availH = vh - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - $('.book-head', sec).offsetHeight - $('.book-nav', sec).offsetHeight - gap * 2 - 4;
      W = phone ? Math.min(vw - 28, availH / 1.38) : Math.min(470, (vw - 120) / 2, availH / 1.36);
      W = Math.floor(Math.max(240, W)); H = Math.round(W * (phone ? 1.38 : 1.36));
      stage.style.setProperty('--pw', W + 'px'); stage.style.setProperty('--ph', H + 'px');
      sec.style.height = Math.round(vh * (1 + pages * 0.8)) + 'px';
      top = sec.getBoundingClientRect().top + scrollY;
      height = sec.offsetHeight;
      lastKey = '';
    }
    function targetP() { return clamp((scrollY - top) / Math.max(1, height - vh), 0, 1) * pages; }
    function draw() {
      const key = p.toFixed(4);
      if (key === lastKey) return; lastKey = key;
      const ts = L.map((_, i) => (i >= pages ? 0 : ease(clamp((p - i - 0.1) / 0.8, 0, 1))));
      let topRight = ts.findIndex((t) => t === 0); if (topRight < 0) topRight = L.length;
      let topLeft = -1; ts.forEach((t, i) => { if (t === 1) topLeft = i; });
      L.forEach((leaf, i) => {
        const t = ts[i];
        if (t === 0 || t === 1) {
          leaf.style.transform = t === 1 ? 'rotateY(-180deg)' : 'none';
          // only the top page of each pile is drawn (keeps text crisp, no z-fighting)
          leaf.style.visibility = i === topRight || i === topLeft ? 'visible' : 'hidden';
          leaf.style.zIndex = t === 1 ? i : L.length - i;
          leaf.style.setProperty('--shade', 0);
        } else {
          const lift = Math.sin(Math.PI * t);
          leaf.style.transform = `rotateY(${(-180 * t).toFixed(2)}deg) translateZ(${(lift * 18).toFixed(1)}px) skewY(${(lift * (t < 0.5 ? -1.2 : 1.2)).toFixed(2)}deg)`;
          leaf.style.visibility = 'visible';
          leaf.style.zIndex = 100;
          leaf.style.setProperty('--shade', (lift * 0.95).toFixed(2));
        }
      });
      // centre: closed cover centred, open spread centred (phones: right page centred)
      const shift = isPhone() ? -W / 2 : -W / 2 * (1 - clamp(p, 0, 1));
      bookEl.style.setProperty('--shift', Math.round(shift) + 'px');
      const k = Math.round(p);
      chipEls.forEach((c, n) => c.classList.toggle('on', n === k));
    }
    function frame() {
      raf = 0;
      target = targetP();
      p += (target - p) * (reduce ? 1 : 0.16);
      if (Math.abs(target - p) < 0.0005) p = target;
      draw();
      if (active || p !== target) raf = requestAnimationFrame(frame);
    }
    function goSpread(k) {
      k = clamp(k, 0, pages);
      const y = top + (k / pages) * (height - vh) + 2;
      smoothTo(y);
    }
    chipEls.forEach((c, n) => c.addEventListener('click', () => goSpread(n)));
    $('.bn-prev').addEventListener('click', () => goSpread(Math.round(p) - 1));
    $('.bn-next').addEventListener('click', () => goSpread(Math.round(p) + 1));
    new IntersectionObserver(([e]) => { active = e.isIntersecting; if (active && !raf) raf = requestAnimationFrame(frame); }, { rootMargin: '200px 0px' }).observe(sec);
    return { measure, redraw: () => { lastKey = ''; draw(); } };
  })();

  /* ======================================================================
     8. FIRE & STEAM — drag wipe
     ====================================================================== */
  (() => {
    const words = ['Fire & Steam', 'Wok Hei', 'Dim Sum', 'Flame-made'];
    const mq = (w) => Array.from({ length: 3 }, () => w.map((x) => `<span>${esc(x)}</span><span class="st">✦</span>`).join('')).join('');
    $$('.fs .mq-track').forEach((t, i) => (t.innerHTML = mq(i ? ['Flame', 'Made to order', 'Steam', 'Smoke'] : words) + mq(i ? ['Flame', 'Made to order', 'Steam', 'Smoke'] : words)));
    const frame = $('.fs-frame'), handle = $('.fs-handle');
    if (D.media.fireVideo) mountVideo($('.fs-fire').parentElement.insertBefore(document.createElement('div'), $('.fs-fire')), D.media.fireVideo);
    else new FX.Fire($('[data-fx="fire"]'), { x: 0.3, y: 0.7, spread: 0.12, kitchen: false, overlay: hasPhoto('firePhoto'), res: 0.75, glow: [0.42, 0.38] });
    if (D.media.steamVideo) mountVideo($('.fs-steam-in'), D.media.steamVideo);
    else new FX.Steam($('[data-fx="steam"]'), { x: 0.6, y: 0.62, overlay: hasPhoto('steamPhoto'), res: 0.5 });
    // wipe = two opposite translateX on the steam layer (compositor only, no repaint)
    const steamOut = $('.fs-steam'), steamIn = $('.fs-steam-in');
    let pos = 50, touched = false, drag = false, t0 = performance.now(), vis = false, fw = frame.offsetWidth;
    new ResizeObserver(() => { fw = frame.offsetWidth; set(pos); }).observe(frame);
    const set = (v) => {
      pos = clamp(v, 4, 96);
      const px = Math.round(fw * pos / 100);
      steamOut.style.transform = `translate3d(${px}px,0,0)`;
      steamIn.style.transform = `translate3d(${-px}px,0,0)`;
      handle.style.transform = `translate3d(${px}px,0,0)`;
      handle.setAttribute('aria-valuenow', Math.round(pos));
    };
    const fromX = (x) => { const r = frame.getBoundingClientRect(); set(((x - r.left) / r.width) * 100); };
    handle.addEventListener('pointerdown', (e) => { drag = touched = true; handle.classList.add('drag'); handle.setPointerCapture(e.pointerId); fromX(e.clientX); });
    handle.addEventListener('pointermove', (e) => { if (drag) fromX(e.clientX); });
    handle.addEventListener('pointerup', () => { drag = false; handle.classList.remove('drag'); });
    frame.addEventListener('click', (e) => { if (e.target.closest('a,button,.fs-handle')) return; touched = true; fromX(e.clientX); });
    handle.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') { touched = true; set(pos - 5); } if (e.key === 'ArrowRight') { touched = true; set(pos + 5); } });
    new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis) sweep(); }).observe(frame);
    function sweep() { if (touched || !vis || reduce) return; set(50 + Math.sin((performance.now() - t0) / 1600) * 28); requestAnimationFrame(sweep); }
    set(50);
  })();

  /* ======================================================================
     9. EVERY NIGHT HAS A MOOD
     ====================================================================== */
  (() => {
    const track = $('.n-track'), strip = $('.n-strip');
    const card = (n, i, dup) => `
      <article class="nc" tabindex="${dup ? -1 : 0}" ${dup ? 'aria-hidden="true"' : ''} style="--tilt:${[-2, 1.5, -1, 2.2, -1.6, 1, -2.4, 1.8][i % 8]}deg">
        <div class="nc-img"><img src="${sceneImg(n.scene)}" alt="" loading="lazy"><span class="pill">${esc(n.tag)}</span></div>
        <div class="nc-bar"><h3>${esc(n.title)}</h3><span class="nc-arrow">↗</span></div>
        <div class="nc-det"><div><div class="in"><p class="row"><span>When</span><b>${esc(n.day)}</b></p><p>${esc(n.desc)}</p></div></div></div>
      </article>`;
    track.innerHTML = D.nights.map((n, i) => card(n, i, false)).join('') + D.nights.map((n, i) => card(n, i, true)).join('');
    track.style.animationDuration = D.nights.length * 9 + 's';
    $$('.nc', track).forEach((c) => {
      c.addEventListener('click', () => { const was = c.classList.contains('open'); $$('.nc.open', track).forEach((x) => x.classList.remove('open')); c.classList.toggle('open', !was); strip.classList.toggle('paused', !was); });
      c.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.click(); } });
    });
    document.addEventListener('click', (e) => { if (!e.target.closest('.nc')) { $$('.nc.open', track).forEach((x) => x.classList.remove('open')); strip.classList.remove('paused'); } });
  })();

  /* ======================================================================
     10. BOOKING
     ====================================================================== */
  const booking = (() => {
    const form = $('.bk-form'), ticket = $('.bk-ticket');
    const st = { date: null, time: null, zone: null, guests: 2, pre: null };
    const fmtDate = (d) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
    const tset = (k, v) => { const el = $(`[data-t="${k}"]`, ticket); el.textContent = v; el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); ticket.classList.remove('done'); };

    // photos rotating behind the ticket
    const ph = $('.bk-photos');
    ph.innerHTML = D.zones.map((z, i) => `<img class="${i === 0 ? 'on' : ''}" src="${sceneImg(Object.assign({ w: 900, h: 1100 }, z.scene))}" alt="">`).join('');
    const phs = $$('img', ph); let pi = 0;
    setInterval(() => { if (document.hidden || reduce) return; phs[pi].classList.remove('on'); pi = (pi + 1) % phs.length; phs[pi].classList.add('on'); }, 5000);

    // dates: today + 13 days, closed days disabled
    const now = new Date(), days = [];
    for (let i = 0; i < 14; i++) { const d = new Date(now); d.setDate(now.getDate() + i); d.setHours(0, 0, 0, 0); days.push(d); }
    const dRow = $('.dates', form);
    dRow.innerHTML = days.map((d, i) => `<button type="button" data-i="${i}" ${D.hours[d.getDay()] ? '' : 'disabled title="Closed"'}><small>${i === 0 ? 'Today' : i === 1 ? 'Tmrw' : d.toLocaleDateString('en-GB', { weekday: 'short' })}</small><b>${d.getDate()}</b><small>${d.toLocaleDateString('en-GB', { month: 'short' })}</small></button>`).join('');
    function times(d) {
      const h = D.hours[d.getDay()]; if (!h) return [];
      const isToday = d.toDateString() === new Date().toDateString(), m = new Date().getHours() * 60 + new Date().getMinutes();
      return D.slots.filter((s) => toMin(s) >= toMin(h[0]) && toMin(s) <= toMin(h[1]) - 60 && (!isToday || toMin(s) > m + 30));
    }
    function pickDate(i) {
      st.date = days[i];
      $$('button', dRow).forEach((b) => b.classList.toggle('on', +b.dataset.i === i));
      tset('date', fmtDate(st.date));
      const ts = times(st.date), tRow = $('.times', form);
      tRow.innerHTML = ts.length ? ts.map((t) => `<button type="button" data-t="${t}">${t}</button>`).join('') : '<p class="bk-none">No more slots that day — pick another date.</p>';
      $$('button', tRow).forEach((b) => b.addEventListener('click', () => pickTime(b.dataset.t)));
      if (st.time && ts.includes(st.time)) pickTime(st.time); else { st.time = null; tset('time', '—'); }
    }
    function pickTime(t) { st.time = t; $$('.times button', form).forEach((b) => b.classList.toggle('on', b.dataset.t === t)); tset('time', t); }
    $$('button', dRow).forEach((b) => b.addEventListener('click', () => pickDate(+b.dataset.i)));
    const firstOpen = days.findIndex((d) => times(d).length); pickDate(firstOpen < 0 ? 0 : firstOpen);

    // zones
    const zRow = $('.zones', form);
    zRow.innerHTML = D.zones.map((z) => `<button class="zone" type="button" data-z="${z.id}"><img src="${sceneImg(Object.assign({ w: 400, h: 300 }, z.scene))}" alt="" loading="lazy"><span><b>${esc(z.name)}</b><small>${esc(z.note)}</small></span></button>`).join('');
    function pickZone(id, table) {
      st.zone = id; st.table = table || null; const z = D.zones.find((x) => x.id === id);
      $$('.zone', zRow).forEach((b) => b.classList.toggle('on', b.dataset.z === id));
      $$('.vz').forEach((b) => b.classList.toggle('on', b.dataset.z === id));
      const short = table ? table.replace('Table ', '').replace('Lounge ', '').replace('Bar seat ', 'Seat ') : '';
      tset('zone', short ? `${z.name} · ${short}` : z.name);
      const k = D.zones.indexOf(z); phs.forEach((im, n) => im.classList.toggle('on', n === k)); pi = k;
    }
    $$('.zone', zRow).forEach((b) => b.addEventListener('click', () => pickZone(b.dataset.z)));
    const getSeat = () => ({ zone: st.zone, table: st.table, guests: st.guests });

    // guests
    const out = $('.stepper output', form);
    $$('.stepper button', form).forEach((b) => b.addEventListener('click', () => { st.guests = clamp(st.guests + +b.dataset.step, 1, 20); out.textContent = st.guests; tset('guests', st.guests); }));

    function setPre(pre) {
      st.pre = pre;
      const a = $('.bk-pre', form), b = $('.bt-pre', ticket);
      if (!pre) { a.hidden = b.hidden = true; return; }
      const txt = `Pre-order · ${money(pre.t)} · ${pre.items.slice(0, 4).join(', ')}${pre.items.length > 4 ? '…' : ''}`;
      a.textContent = txt; b.textContent = txt; a.hidden = b.hidden = false;
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const err = $('.bk-error', form), name = form.elements.name, phone = form.elements.phone;
      [name, phone].forEach((i) => i.classList.remove('bad'));
      const miss = [];
      if (!st.date) miss.push('a date'); if (!st.time) miss.push('a time'); if (!st.zone) miss.push('a seat');
      if (name.value.trim().length < 2) { miss.push('your name'); name.classList.add('bad'); }
      if (phone.value.replace(/\D/g, '').length < 8) { miss.push('a phone number'); phone.classList.add('bad'); }
      if (miss.length) { err.textContent = 'Please choose ' + miss.join(', ') + '.'; return; }
      err.textContent = '';
      ticket.classList.add('done');
      toast(`Thanks ${name.value.trim().split(' ')[0]} — we'll confirm your table for ${st.guests} on ${fmtDate(st.date)} at ${st.time} by phone.`);
    });

    return { setPre, pickZone, getSeat };
  })();

  /* ======================================================================
     "BOOK IN 3D" — real-time 3D venue (js/venue3d.js, three.js loaded on
     first open). Falls back to the tilted CSS floor plan if 3D can't load.
     ====================================================================== */
  (() => {
    const box = $('.venue'), floor = $('.venue-floor'), stage = $('.venue-stage'), v3dHost = $('.v3d', box);
    const tip = $('.v3d-tip', box), pickTxt = $('.venue-pick', box), confirmBtn = $('.venue-confirm', box), loadingEl = $('.v3d-loading', box);
    const zoneName = (id) => (D.zones.find((z) => z.id === id) || {}).name || '';
    const layout = { deck: [6, 26, 40, 30, 4], terrace: [54, 26, 40, 30, 4], lounge: [6, 64, 40, 30, 3], bar: [54, 64, 40, 30, 6] };
    floor.innerHTML = D.zones.map((z) => { const [x, y, w, h, n] = layout[z.id] || [10, 10, 30, 30, 4]; return `<button type="button" class="vz ${z.id === 'bar' ? 'bar' : ''}" data-z="${z.id}" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%">${'<i></i>'.repeat(n)}<b>${esc(z.name)}</b></button>`; }).join('');
    $$('.vz', floor).forEach((b) => b.addEventListener('click', () => { booking.pickZone(b.dataset.z); setTimeout(close, 450); toast(`${zoneName(b.dataset.z)} selected`); }));

    // zone chips: fly the 3D camera to a zone
    const chips = $('.venue-zones', box);
    chips.innerHTML = `<button type="button" data-z="" class="on">Whole venue</button>` + D.zones.map((z) => `<button type="button" data-z="${z.id}">${esc(z.name)}</button>`).join('');
    $$('button', chips).forEach((b) => b.addEventListener('click', () => {
      $$('button', chips).forEach((x) => x.classList.toggle('on', x === b));
      if (!view3d) return;
      if (b.dataset.z) view3d.focusZone(b.dataset.z); else view3d.overview();
    }));

    let view3d = null, mode = null, picked = null, last = null;
    const seatsTxt = (p) => (p.zone === 'bar' ? 'bar stool' : `seats ${p.seats}`);
    function mount3d() {
      if (mode) return Promise.resolve();
      if (!window.Venue3D || !Venue3D.supported()) { mode = 'plan'; return Promise.resolve(); }
      box.classList.add('loading');
      return Venue3D.load().then(() => {
        view3d = Venue3D.mount(v3dHost, {
          zones: D.zones,
          seed: new Date().toDateString(),
          onHover(p) {
            if (!p) { tip.hidden = true; return; }
            tip.hidden = false;
            tip.innerHTML = `<b>${esc(p.label)}</b> · ${esc(zoneName(p.zone))}<br><small>${p.booked ? 'Already booked tonight' : `Free · ${seatsTxt(p)}`}</small>`;
          },
          onSelect(p) {
            picked = p;
            pickTxt.innerHTML = `<b>${esc(p.label)}</b> · ${esc(zoneName(p.zone))} · ${seatsTxt(p)}`;
            confirmBtn.disabled = false;
            $$('button', chips).forEach((x) => x.classList.toggle('on', x.dataset.z === p.zone));
          },
          onBooked(p) { toast(`${p.label} is already booked — pick a free one`); }
        });
        mode = '3d'; box.classList.add('is-3d');
      }).catch(() => { mode = 'plan'; }).finally(() => box.classList.remove('loading'));
    }
    confirmBtn.addEventListener('click', () => {
      if (!picked) return;
      booking.pickZone(picked.zone, picked.label);
      toast(`${picked.label} · ${zoneName(picked.zone)} selected`);
      setTimeout(close, 300);
    });
    function open() {
      last = document.activeElement; box.hidden = false; document.body.style.overflow = 'hidden'; nav.classList.remove('open');
      $('.dv-close', box).focus();
      mount3d().then(() => {
        if (!view3d) return;
        const s = booking.getSeat();
        if (s.table) view3d.select(s.table);
        view3d.start();
      });
    }
    function close() {
      if (box.hidden) return;
      box.hidden = true; document.body.style.overflow = ''; tip.hidden = true;
      if (view3d) view3d.stop();
      if (last) last.focus(); if (!last || !last.closest('#book')) smoothTo(document.getElementById('book'));
    }
    $$('.open-3d').forEach((b) => b.addEventListener('click', open));
    $$('[data-close]', box).forEach((b) => b.addEventListener('click', close));
    addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    let dr = null;
    // tooltip follows the pointer over the 3D view
    v3dHost.addEventListener('pointermove', (e) => {
      if (tip.hidden) return;
      const r = stage.getBoundingClientRect();
      tip.style.transform = `translate(${Math.round(e.clientX - r.left + 14)}px, ${Math.round(e.clientY - r.top + 14)}px)`;
    });
    // drag-to-tilt for the fallback floor plan only
    stage.addEventListener('pointerdown', (e) => {
      if (mode === '3d' || e.target.closest('.vz')) return;
      dr = { x: e.clientX, y: e.clientY, rx: parseFloat(floor.style.getPropertyValue('--rx')) || 52, rz: parseFloat(floor.style.getPropertyValue('--rz')) || -8 };
      stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener('pointermove', (e) => { if (!dr) return; floor.style.setProperty('--rx', clamp(dr.rx - (e.clientY - dr.y) * 0.2, 10, 70) + 'deg'); floor.style.setProperty('--rz', (dr.rz + (e.clientX - dr.x) * 0.25) + 'deg'); });
    stage.addEventListener('pointerup', () => (dr = null));
  })();

  /* ======================================================================
     SCROLL + RESIZE plumbing
     ====================================================================== */
  setTable.init();
  // decode photos off the main thread so they never stall a scroll frame
  $$('img').forEach((im) => { im.decoding = 'async'; });
  requestAnimationFrame(() => sharpen(document));
  function measureAll() { vh = innerHeight; vw = innerWidth; reel.measure(); book.measure(); hero.layout(); }
  measureAll();
  let rT; addEventListener('resize', () => { if (innerWidth === vw && Math.abs(innerHeight - vh) < 120) return; clearTimeout(rT); rT = setTimeout(() => { measureAll(); book.redraw(); reel.kick(); }, 120); });
  addEventListener('load', () => { measureAll(); book.redraw(); });
  // content above the pinned sections can change height (ticket, fonts) -> re-measure tops
  let roT; new ResizeObserver(() => { clearTimeout(roT); roT = setTimeout(() => { reel.measure(); book.measure(); }, 150); }).observe($('#set-table'));
  if (document.fonts) document.fonts.ready.then(() => { measureAll(); });
  addEventListener('scroll', navScroll, { passive: true });
  navScroll();
})();
