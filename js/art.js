/* =========================================================================
   ART — every dish, prop, cocktail and scene is drawn here as SVG and
   returned as a cached data: URL, so it can be used like a normal <img>.
   Same "studio rules" for every dish: camera straight down, light from the
   top-left, short soft shadow to the bottom-right, the same speckled plates.
   ========================================================================= */
(function () {
  'use strict';
  const cache = new Map();
  let uid = 0;

  /* ---------- helpers ---------- */
  function hash(s) { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) {
    let a = hash(seed);
    return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const f = (n) => Math.round(n * 10) / 10;
  const TAU = Math.PI * 2;

  function smooth(pts) {
    const n = pts.length;
    let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
    }
    return d + 'Z';
  }
  function blob(R, cx, cy, r, irr = 0.12, n = 9, sy = 1) {
    const pts = [], off = R() * TAU;
    for (let i = 0; i < n; i++) {
      const a = off + (i / n) * TAU, rr = r * (1 + (R() * 2 - 1) * irr);
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * sy]);
    }
    return smooth(pts);
  }
  function inDisc(R, rad) { const a = R() * TAU, r = Math.sqrt(R()) * rad; return [200 + Math.cos(a) * r, 200 + Math.sin(a) * r]; }

  class B {
    constructor() { this.defs = []; this.body = []; }
    id() { return 'a' + (++uid); }
    stops(s) { return s.map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op != null ? ` stop-opacity="${op}"` : ''}/>`).join(''); }
    rad(s, o = {}) { const id = this.id(); this.defs.push(`<radialGradient id="${id}" cx="${o.cx || '38%'}" cy="${o.cy || '32%'}" r="${o.r || '72%'}"${o.fx ? ` fx="${o.fx}" fy="${o.fy}"` : ''}>${this.stops(s)}</radialGradient>`); return `url(#${id})`; }
    lin(s, x1 = 0, y1 = 0, x2 = 0, y2 = 1) { const id = this.id(); this.defs.push(`<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${this.stops(s)}</linearGradient>`); return `url(#${id})`; }
    clip(inner) { const id = this.id(); this.defs.push(`<clipPath id="${id}">${inner}</clipPath>`); return `url(#${id})`; }
    blur(sd) { const id = this.id(); this.defs.push(`<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${sd}"/></filter>`); return `url(#${id})`; }
    add(s) { this.body.push(s); return this; }
    svg(w = 400, h = 400, attrs = '') { return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" ${attrs}><defs>${this.defs.join('')}</defs>${this.body.join('')}</svg>`; }
  }
  const url = (svg) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

  /* ---------- tableware ---------- */
  function shadow(b, cx, cy, r, op = 0.34) {
    b.add(`<circle cx="${cx + r * 0.05}" cy="${cy + r * 0.065}" r="${r * 1.03}" fill="${b.rad([[0, '#2a1206', op], [0.86, '#2a1206', op * 0.75], [1, '#2a1206', 0]], { cx: '50%', cy: '50%', r: '50%' })}"/>`);
  }
  function plate(b, R, { deep = false, r = 182 } = {}) {
    shadow(b, 200, 200, r);
    b.add(`<circle cx="200" cy="200" r="${r}" fill="${b.rad([[0, '#fdfaf4'], [0.65, '#f1e9dc'], [1, '#dccdb8']], { cx: '40%', cy: '36%', r: '70%' })}"/>`);
    const well = r * (deep ? 0.83 : 0.74);
    b.add(`<circle cx="200" cy="200" r="${well}" fill="${b.rad(deep ? [[0, '#efe6d8'], [0.75, '#e6dac8'], [1, '#c9b9a2']] : [[0, '#f6f0e6'], [0.85, '#ece3d5'], [1, '#d9cbb7']], { cx: '58%', cy: '62%', r: '62%' })}"/>`);
    let sp = '';
    for (let i = 0; i < 110; i++) { const a = R() * TAU, rr = r * (0.2 + 0.78 * Math.sqrt(R())); sp += `<circle cx="${f(200 + Math.cos(a) * rr)}" cy="${f(200 + Math.sin(a) * rr)}" r="${f(0.5 + R() * 1.1)}" fill="#5e4836" opacity="${f(0.18 + R() * 0.35)}"/>`; }
    b.add(sp);
    b.add(`<circle cx="200" cy="200" r="${r - 1.6}" fill="none" stroke="#4e301d" stroke-width="3.4"/>`);
    b.add(`<path d="M${200 - r * 0.86} ${200 - r * 0.2} A${r * 0.88} ${r * 0.88} 0 0 1 ${200 - r * 0.1} ${200 - r * 0.87}" stroke="#fff" stroke-opacity=".55" stroke-width="5" fill="none" stroke-linecap="round"/>`);
    return well;
  }
  function steamer(b, R) {
    shadow(b, 200, 200, 184, 0.38);
    b.add(`<circle cx="200" cy="200" r="184" fill="${b.rad([[0, '#ecc78c'], [0.7, '#cf9c5c'], [1, '#93622d']])}"/>`);
    b.add(`<circle cx="200" cy="200" r="184" fill="none" stroke="#6e4419" stroke-width="2.5"/>`);
    b.add(`<circle cx="200" cy="200" r="170" fill="none" stroke="#7d5124" stroke-width="2" opacity=".7"/>`);
    b.add(`<circle cx="200" cy="200" r="163" fill="${b.rad([[0, '#b98448'], [1, '#7a4c1e']], { cx: '62%', cy: '66%' })}"/>`);
    const clip = b.clip('<circle cx="200" cy="200" r="158"/>');
    let sl = '';
    for (let x = 46; x < 360; x += 13) sl += `<rect x="${x}" y="40" width="10" height="320" fill="#d7ae72" opacity=".9"/>`;
    b.add(`<g clip-path="${clip}"><rect x="40" y="40" width="320" height="320" fill="#8a5a28"/>${sl}</g>`);
    // cabbage leaf liner
    b.add(`<path d="${blob(R, 200, 200, 150, 0.07, 14)}" fill="${b.rad([[0, '#eef7c8'], [0.55, '#c6df80'], [1, '#93b54c']], { cx: '45%', cy: '42%' })}"/>`);
    let v = '';
    for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU + R() * 0.2; v += `<path d="M200 200 Q${f(200 + Math.cos(a + 0.25) * 80)} ${f(200 + Math.sin(a + 0.25) * 80)} ${f(200 + Math.cos(a) * 146)} ${f(200 + Math.sin(a) * 146)}" stroke="#f7fbe4" stroke-width="${f(2 + R() * 2)}" fill="none" opacity=".75"/>`; }
    b.add(v);
    return 150;
  }
  function sauce(b, R, r, cols, sheen = true) {
    b.add(`<path d="${blob(R, 200, 200, r, 0.04, 12)}" fill="${b.rad(cols, { cx: '45%', cy: '40%' })}"/>`);
    if (sheen) { let s = ''; for (let i = 0; i < 16; i++) { const [x, y] = inDisc(R, r * 0.9); s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(3 + R() * 9)}" ry="${f(2 + R() * 4)}" fill="#ffd28a" opacity="${f(0.12 + R() * 0.25)}"/>`; } b.add(s); }
  }

  /* ---------- food pieces ---------- */
  function dumpling(b, R, cx, cy, r, cols, opt = {}) {
    b.add(`<circle cx="${f(cx + r * 0.08)}" cy="${f(cy + r * 0.12)}" r="${f(r * 1.02)}" fill="#3a1d08" opacity=".22"/>`);
    b.add(`<path d="${blob(R, cx, cy, r, 0.05, 11)}" fill="${b.rad(cols)}"/>`);
    if (opt.inner) b.add(`<circle cx="${f(cx + r * 0.05)}" cy="${f(cy + r * 0.05)}" r="${f(r * 0.6)}" fill="${opt.inner}" opacity=".38"/>`);
    let p = '';
    const n = opt.pleats || 14, rot = R() * TAU;
    for (let i = 0; i < n; i++) {
      const a = rot + (i / n) * TAU;
      const x1 = cx + Math.cos(a) * r * 0.14, y1 = cy + Math.sin(a) * r * 0.14;
      const qx = cx + Math.cos(a + 0.35) * r * 0.62, qy = cy + Math.sin(a + 0.35) * r * 0.62;
      const x2 = cx + Math.cos(a + 0.55) * r * 0.93, y2 = cy + Math.sin(a + 0.55) * r * 0.93;
      p += `<path d="M${f(x1)} ${f(y1)} Q${f(qx)} ${f(qy)} ${f(x2)} ${f(y2)}" stroke="${opt.pleat || '#9b7442'}" stroke-opacity=".38" stroke-width="${f(r * 0.045)}" fill="none"/>`;
    }
    b.add(p);
    b.add(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.15)}" fill="${b.rad([[0, '#fff8e8'], [1, cols[2][1]]])}"/>`);
    if (opt.truffle) b.add(`<path d="${blob(R, cx + r * 0.08, cy - r * 0.05, r * 0.24, 0.3, 7)}" fill="#2b1f19"/><path d="${blob(R, cx + r * 0.02, cy - r * 0.1, r * 0.08, 0.3, 6)}" fill="#6a5548"/>`);
    if (opt.dot) b.add(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.08)}" fill="${opt.dot}"/>`);
    b.add(`<ellipse cx="${f(cx - r * 0.35)}" cy="${f(cy - r * 0.38)}" rx="${f(r * 0.28)}" ry="${f(r * 0.14)}" transform="rotate(-35 ${f(cx - r * 0.35)} ${f(cy - r * 0.38)})" fill="#fff" opacity=".45"/>`);
  }
  function wonton(b, R, cx, cy, r) {
    b.add(`<path d="${blob(R, cx + 3, cy + 4, r, 0.2, 16)}" fill="#5a1004" opacity=".35"/>`);
    b.add(`<path d="${blob(R, cx, cy, r, 0.2, 16)}" fill="${b.rad([[0, '#fff3dc'], [0.6, '#efd3a6'], [1, '#c98f58']])}"/>`);
    b.add(`<path d="${blob(R, cx + r * 0.05, cy + r * 0.05, r * 0.45, 0.15, 8)}" fill="#e7b98a" opacity=".7"/>`);
    b.add(`<path d="${blob(R, cx + r * 0.2, cy + r * 0.25, r * 0.5, 0.25, 7)}" fill="#c3361a" opacity=".45"/>`);
  }
  function prawn(b, x, y, s, rot) {
    let seg = '';
    for (let k = 0; k < 6; k++) { const a = -2.4 + k * 0.72; seg += `<line x1="${f(Math.cos(a) * 9.5)}" y1="${f(Math.sin(a) * 9.5)}" x2="${f(Math.cos(a) * 22)}" y2="${f(Math.sin(a) * 22)}" stroke="#a9401a" stroke-width="1.1" opacity=".55"/>`; }
    b.add(`<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(s)})">
      <path d="M-15 -4 A16 16 0 1 1 9 13" fill="none" stroke="#4a1606" stroke-opacity=".35" stroke-width="15" stroke-linecap="round" transform="translate(2 3)"/>
      <path d="M-15 -4 A16 16 0 1 1 9 13" fill="none" stroke="#d9612a" stroke-width="14" stroke-linecap="round"/>
      <path d="M-14 -6 A15 15 0 1 1 8 10" fill="none" stroke="#f4995c" stroke-width="7" stroke-linecap="round" opacity=".85"/>
      <path d="M-12 -9 A12 12 0 0 1 4 -12" fill="none" stroke="#ffd2a8" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>
      ${seg}<path d="M8 12 l11 6 l-2 -13z" fill="#b8341a"/></g>`);
  }
  function chilli(b, x, y, s, rot, fresh = false) {
    b.add(`<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(s)})">
      <path d="M-17 1 C-11 -6 9 -7 17 -1 C10 5 -10 6 -17 1Z" fill="#2a0603" opacity=".3" transform="translate(1.5 2)"/>
      <path d="M-17 1 C-11 -6 9 -7 17 -1 C10 5 -10 6 -17 1Z" fill="${fresh ? '#d4231a' : '#8c140e'}"/>
      <path d="M-12 -1.5 C-4 -4 8 -4 13 -2" stroke="${fresh ? '#ff8a6a' : '#d2402c'}" stroke-width="1.6" fill="none" opacity=".75" stroke-linecap="round"/>
      <path d="M16 -1 q4 -1 7 -4" stroke="#4d6a24" stroke-width="2.6" fill="none" stroke-linecap="round"/></g>`);
  }
  function cashew(b, x, y, s, rot) {
    b.add(`<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(s)})">
      <path d="M-8 -6 C-14 5 3 13 10 4" stroke="#7a4a1c" stroke-opacity=".3" stroke-width="10" stroke-linecap="round" fill="none" transform="translate(1.5 2)"/>
      <path d="M-8 -6 C-14 5 3 13 10 4" stroke="#c9944e" stroke-width="10" stroke-linecap="round" fill="none"/>
      <path d="M-8 -6 C-13 3 1 10 8 3" stroke="#f0d29a" stroke-width="5" stroke-linecap="round" fill="none"/></g>`);
  }
  function onion(b, x, y, s = 1) {
    b.add(`<g transform="translate(${f(x)} ${f(y)}) scale(${f(s)})"><circle r="4.6" fill="#e9f5d0" opacity=".35"/><circle r="4.6" fill="none" stroke="#3e8a26" stroke-width="2.4"/><circle r="4.4" fill="none" stroke="#b7e486" stroke-width=".9"/></g>`);
  }
  function crumbs(b, R, n, rad, cols, size = 3, cx = 200, cy = 200) {
    let s = '';
    for (let i = 0; i < n; i++) { const a = R() * TAU, r = Math.sqrt(R()) * rad; s += `<path d="${blob(R, cx + Math.cos(a) * r, cy + Math.sin(a) * r, size * (0.6 + R() * 0.8), 0.35, 6)}" fill="${cols[(R() * cols.length) | 0]}"/>`; }
    b.add(s);
  }
  function seeds(b, R, n, rad, col = '#f6ead0', cx = 200, cy = 200, sz = 1) {
    let s = '';
    for (let i = 0; i < n; i++) { const a = R() * TAU, r = Math.sqrt(R()) * rad, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(2 * sz)}" ry="${f(1.1 * sz)}" transform="rotate(${(R() * 180) | 0} ${f(x)} ${f(y)})" fill="${col}"/>`; }
    b.add(s);
  }
  function leaf(b, x, y, s, rot, cols) {
    b.add(`<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(s)})">
      <path d="M0 2 C-24 -8 -26 -46 0 -58 C26 -46 24 -8 0 2Z" fill="#0d2a06" opacity=".3" transform="translate(2.5 3)"/>
      <path d="M0 2 C-24 -8 -26 -46 0 -58 C26 -46 24 -8 0 2Z" fill="${b.rad(cols)}"/>
      <path d="M0 -4 L0 -50" stroke="#c9e79c" stroke-width="1.6" opacity=".7"/>
      <path d="M0 -14 L-12 -26 M0 -24 L12 -36 M0 -34 L-10 -44" stroke="#9cc76c" stroke-width="1" opacity=".6"/>
      <path d="M0 6 C-10 -2 -10 -20 0 -28 C10 -20 10 -2 0 6Z" fill="${b.rad([[0, '#f6fbe6'], [1, '#c3dc95']])}"/>
      <circle cx="-14" cy="-36" r="3" fill="#2a1808" opacity=".45"/><circle cx="12" cy="-22" r="2.4" fill="#2a1808" opacity=".4"/></g>`);
  }
  function noodles(b, R, rad, n, cols, w = 4.5, cx = 200, cy = 200) {
    const clip = b.clip(`<circle cx="${cx}" cy="${cy}" r="${rad}"/>`);
    let s = '';
    for (let i = 0; i < n; i++) {
      let x = cx + (R() * 2 - 1) * rad, y = cy + (R() * 2 - 1) * rad;
      let d = `M${f(x)} ${f(y)}`;
      let ang = R() * TAU;
      for (let k = 0; k < 5; k++) { ang += (R() * 2 - 1) * 1.4; const nx = x + Math.cos(ang) * 38, ny = y + Math.sin(ang) * 38; d += ` Q${f(x + Math.cos(ang + 0.8) * 26)} ${f(y + Math.sin(ang + 0.8) * 26)} ${f(nx)} ${f(ny)}`; x = nx; y = ny; }
      s += `<path d="${d}" stroke="${cols[0]}" stroke-width="${w + 2}" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${cols[1]}" stroke-width="${w}" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${cols[2]}" stroke-width="${w * 0.3}" fill="none" stroke-linecap="round" opacity=".7" transform="translate(-0.8 -0.8)"/>`;
    }
    b.add(`<g clip-path="${clip}">${s}</g>`);
  }
  function fan(b, n, cx, cy, radius, span, draw) {
    for (let i = 0; i < n; i++) { const t = n === 1 ? 0.5 : i / (n - 1); const a = (-span / 2 + t * span - 90) * Math.PI / 180; draw(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius, (a * 180 / Math.PI) + 90, i); }
  }
  function dip(b, R, x, y, r, col) {
    b.add(`<circle cx="${x + 3}" cy="${y + 4}" r="${r + 2}" fill="#2a1206" opacity=".3"/><circle cx="${x}" cy="${y}" r="${r}" fill="#f4ede2" stroke="#4e301d" stroke-width="2"/><circle cx="${x}" cy="${y}" r="${r * 0.74}" fill="${b.rad(col)}"/><ellipse cx="${x - r * 0.25}" cy="${y - r * 0.3}" rx="${r * 0.25}" ry="${r * 0.12}" fill="#fff" opacity=".4"/>`);
  }

  /* ---------- the dishes ---------- */
  const DOUGH = [[0, '#fffaf0'], [0.55, '#f1ddb8'], [1, '#c9a274']];
  const DISHES = {
    xlb(b, R) { steamer(b, R); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU - 0.3; dumpling(b, R, 200 + Math.cos(a) * 92, 200 + Math.sin(a) * 92, 47, DOUGH, { truffle: true }); } dumpling(b, R, 200, 200, 40, DOUGH, { truffle: true }); },
    hargow(b, R) { steamer(b, R); const C = [[0, '#fffdf8'], [0.6, '#f3e6d8'], [1, '#d4b8a0']]; for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; dumpling(b, R, 200 + Math.cos(a) * 82, 200 + Math.sin(a) * 82, 50, C, { inner: '#f08a68', pleats: 9, pleat: '#b88c74' }); } },
    jade(b, R) { steamer(b, R); const C = [[0, '#e6f7d8'], [0.6, '#9fd283'], [1, '#4f8e3c']]; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.2; dumpling(b, R, 200 + Math.cos(a) * 92, 200 + Math.sin(a) * 92, 46, C, { pleat: '#2e6a22', dot: '#e85a2a' }); } dumpling(b, R, 200, 200, 40, C, { pleat: '#2e6a22', dot: '#e85a2a' }); },
    bao(b, R) { steamer(b, R); const C = [[0, '#ffffff'], [0.6, '#f6f0e4'], [1, '#d4c7b2']]; [[-62, -58], [62, -58], [-62, 62], [62, 62]].forEach(([dx, dy]) => dumpling(b, R, 200 + dx, 200 + dy, 58, C, { pleats: 7, pleat: '#b9a688', dot: '#f2a81d' })); },
    wontons(b, R) {
      const w = plate(b, R, { deep: true });
      sauce(b, R, w * 0.98, [[0, '#f36a2a'], [0.6, '#c62e16'], [1, '#6e140a']]);
      for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; wonton(b, R, 200 + Math.cos(a) * 82, 200 + Math.sin(a) * 82, 36); }
      wonton(b, R, 200, 200, 34);
      crumbs(b, R, 34, w * 0.9, ['#c98a46', '#e0aa62', '#a86a2c'], 3.4);
      seeds(b, R, 60, w * 0.9);
      for (let i = 0; i < 18; i++) { const [x, y] = inDisc(R, w * 0.85); onion(b, x, y, 0.8 + R() * 0.4); }
    },
    rolls(b, R) {
      plate(b, R);
      const g = b.lin([[0, '#f6c46c'], [0.5, '#d98a2c'], [1, '#9a5414']]);
      [[-20, 150, 160], [-20, 205, 190], [-20, 245, 240], [-20, 180, 250]].forEach(([rot, x, y], i) => {
        let bl = ''; const r2 = rng('roll' + i); for (let k = 0; k < 18; k++) bl += `<circle cx="${f(-44 + r2() * 88)}" cy="${f(-8 + r2() * 16)}" r="${f(1 + r2() * 2)}" fill="#ffe2a8" opacity=".55"/>`;
        b.add(`<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-52" y="-12" width="104" height="26" rx="13" fill="#3a1a06" opacity=".3" transform="translate(3 4)"/><rect x="-52" y="-13" width="104" height="26" rx="13" fill="${g}"/>${bl}<rect x="-44" y="-10" width="80" height="5" rx="2.5" fill="#fff2c8" opacity=".45"/></g>`);
      });
      dip(b, R, 285, 118, 34, [[0, '#ff7b4a'], [1, '#c3261a']]);
      seeds(b, R, 10, 18, '#fff', 285, 118);
    },
    potstickers(b, R) {
      plate(b, R);
      fan(b, 6, 200, 250, 92, 150, (x, y, rot) => {
        b.add(`<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})"><path d="M-34 8 C-30 -30 30 -30 34 8 Z" fill="#3a1a06" opacity=".3" transform="translate(3 4)"/><path d="M-34 8 C-30 -30 30 -30 34 8 Z" fill="${b.rad([[0, '#fff6e2'], [0.6, '#ecd0a2'], [1, '#c99a5c']])}"/><path d="M-33 8 C-20 2 20 2 33 8 C20 16 -20 16 -33 8Z" fill="#a85a1c"/><path d="M-26 -10 q6 -6 12 0 q6 -6 12 0 q6 -6 12 0 q6 -6 12 0" stroke="#b98c56" stroke-width="1.4" fill="none" opacity=".6"/></g>`);
      });
      dip(b, R, 200, 228, 30, [[0, '#6a3a1a'], [1, '#2a1206']]);
      for (let i = 0; i < 6; i++) onion(b, 190 + R() * 20, 220 + R() * 16, 0.7);
    },
    kungpao(b, R) {
      const w = plate(b, R, { deep: true });
      sauce(b, R, w * 0.97, [[0, '#9a3a14'], [0.6, '#6a1e08'], [1, '#3a0e04']]);
      for (let i = 0; i < 10; i++) { const [x, y] = inDisc(R, w * 0.72); prawn(b, x, y, 1.15 + R() * 0.2, R() * 360); }
      for (let i = 0; i < 12; i++) { const [x, y] = inDisc(R, w * 0.82); chilli(b, x, y, 0.9 + R() * 0.3, R() * 360); }
      for (let i = 0; i < 12; i++) { const [x, y] = inDisc(R, w * 0.8); cashew(b, x, y, 0.95, R() * 360); }
      for (let i = 0; i < 18; i++) { const [x, y] = inDisc(R, w * 0.85); onion(b, x, y, 0.9); }
      crumbs(b, R, 26, w * 0.85, ['#3a1008', '#5a2010'], 1.8);
    },
    chicken(b, R) {
      const w = plate(b, R, { deep: true });
      sauce(b, R, w * 0.96, [[0, '#a8401a'], [1, '#5a1808']]);
      for (let i = 0; i < 16; i++) { const [x, y] = inDisc(R, w * 0.7); b.add(`<path d="${blob(R, x + 2, y + 3, 15, 0.28, 8)}" fill="#2a0a02" opacity=".35"/><path d="${blob(R, x, y, 15, 0.28, 8)}" fill="${b.rad([[0, '#f0b866'], [0.6, '#c06a24'], [1, '#7a3410']])}"/>`); }
      for (let i = 0; i < 30; i++) { const [x, y] = inDisc(R, w * 0.88); chilli(b, x, y, 0.85 + R() * 0.3, R() * 360); }
      seeds(b, R, 50, w * 0.85);
      for (let i = 0; i < 10; i++) { const [x, y] = inDisc(R, w * 0.8); onion(b, x, y); }
    },
    greens(b, R) {
      plate(b, R);
      const cols = [[0, '#5fa23a'], [0.6, '#2f6e1e'], [1, '#1b4410']];
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + R() * 0.3; const rr = 40 + R() * 50; leaf(b, 200 + Math.cos(a) * rr * 0.4, 200 + Math.sin(a) * rr * 0.4, 1.35 + R() * 0.3, (a * 180 / Math.PI) + 90 + (R() * 40 - 20), cols); }
      crumbs(b, R, 34, 120, ['#e7b04a', '#f2c766', '#c98a2c'], 3.6);
      for (let i = 0; i < 6; i++) { const [x, y] = inDisc(R, 110); chilli(b, x, y, 1, R() * 360); }
    },
    mapo(b, R) {
      const w = plate(b, R, { deep: true });
      sauce(b, R, w * 0.97, [[0, '#e8441c'], [0.6, '#a81e0c'], [1, '#5a0c04']]);
      for (let i = 0; i < 15; i++) { const [x, y] = inDisc(R, w * 0.72); const rot = R() * 90; b.add(`<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})"><rect x="-13" y="-13" width="28" height="28" rx="5" fill="#3a0802" opacity=".35"/><rect x="-14" y="-14" width="27" height="27" rx="5" fill="${b.rad([[0, '#fffaee'], [0.7, '#f4e5c4'], [1, '#d8b98a']])}"/><path d="M-10 4 q8 6 18 -2" stroke="#d2401c" stroke-width="5" fill="none" opacity=".55" stroke-linecap="round"/></g>`); }
      crumbs(b, R, 40, w * 0.85, ['#5a2410', '#7a3418'], 2.6);
      crumbs(b, R, 30, w * 0.85, ['#2a0e06'], 1.4);
      for (let i = 0; i < 16; i++) { const [x, y] = inDisc(R, w * 0.85); onion(b, x, y); }
    },
    duck(b, R) {
      plate(b, R);
      const skin = b.lin([[0, '#5e1e08'], [0.5, '#9a3c12'], [1, '#c8662a']], 0, 0, 1, 0);
      fan(b, 9, 200, 300, 120, 140, (x, y, rot) => {
        b.add(`<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})"><rect x="-13" y="-46" width="28" height="92" rx="12" fill="#2a0c02" opacity=".3" transform="translate(3 4)"/><rect x="-13" y="-46" width="27" height="92" rx="12" fill="#e2a888"/><rect x="-11" y="-40" width="10" height="80" rx="5" fill="#f2d6c0" opacity=".6"/><path d="M14 -46 a12 12 0 0 1 0 0 v92 h-11 v-92z" fill="${skin}"/><rect x="2" y="-46" width="12" height="92" rx="6" fill="${skin}"/><rect x="5" y="-38" width="3" height="70" rx="1.5" fill="#f2a060" opacity=".7"/></g>`);
      });
      dip(b, R, 200, 222, 34, [[0, '#9a2a3a'], [1, '#4a0a14']]);
      for (let i = 0; i < 5; i++) b.add(`<g transform="translate(${f(120 + i * 8)} ${f(245 + i * 6)}) rotate(${-30 + i * 5})"><rect x="-26" y="-4" width="52" height="8" rx="3" fill="#2e6a1c"/><rect x="-24" y="-2" width="48" height="4" rx="2" fill="#d8efb0"/></g>`);
      for (let i = 0; i < 4; i++) b.add(`<g transform="translate(${f(270 + i * 6)} ${f(250 + i * 7)}) rotate(${30 - i * 5})"><rect x="-28" y="-3" width="56" height="6" rx="3" fill="#7cc04a"/><rect x="-28" y="-1" width="56" height="2" rx="1" fill="#f2fbe0"/></g>`);
    },
    charsiu(b, R) {
      plate(b, R);
      fan(b, 8, 200, 290, 112, 130, (x, y, rot) => {
        b.add(`<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})"><rect x="-14" y="-44" width="30" height="88" rx="8" fill="#2a0602" opacity=".3" transform="translate(3 4)"/><rect x="-14" y="-44" width="28" height="88" rx="8" fill="#e89a8a" stroke="#9a1a12" stroke-width="6"/><rect x="-6" y="-34" width="8" height="66" rx="4" fill="#f6c4b4" opacity=".7"/><rect x="8" y="-40" width="3" height="78" fill="#4a0a04" opacity=".4"/></g>`);
      });
      seeds(b, R, 40, 90, '#fff4dc', 200, 240);
      for (let i = 0; i < 8; i++) onion(b, 170 + R() * 60, 230 + R() * 30);
    },
    porkbelly(b, R) {
      plate(b, R);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
        const x = 200 + (c - 1) * 62, y = 200 + (r - 1) * 62, rot = (R() * 10 - 5);
        let bub = ''; for (let k = 0; k < 14; k++) bub += `<circle cx="${f(-22 + R() * 44)}" cy="${f(-22 + R() * 44)}" r="${f(1.5 + R() * 3)}" fill="#ffe6a0" opacity=".6"/>`;
        b.add(`<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})"><rect x="-26" y="-26" width="56" height="56" rx="6" fill="#2a0c02" opacity=".3"/><rect x="-27" y="-27" width="54" height="54" rx="6" fill="${b.rad([[0, '#f6c862'], [0.7, '#d48a2a'], [1, '#9a5410']])}"/>${bub}<rect x="-27" y="20" width="54" height="7" rx="3" fill="#f2e2cc"/></g>`);
      }
      dip(b, R, 318, 112, 22, [[0, '#ffd23a'], [1, '#d8941a']]);
    },
    dandan(b, R) {
      const w = plate(b, R, { deep: true });
      sauce(b, R, w * 0.98, [[0, '#ef5a22'], [0.6, '#b4280e'], [1, '#6a1206']]);
      noodles(b, R, w * 0.8, 26, ['#a8641e', '#f3cf86', '#fff2c8'], 5);
      crumbs(b, R, 60, 34, ['#8a3a12', '#a85020', '#6a2808'], 4, 182, 150);
      crumbs(b, R, 26, 26, ['#d8a056', '#c88a3e'], 4, 245, 178);
      leaf(b, 255, 285, 1.4, 150, [[0, '#5fa23a'], [0.6, '#2f6e1e'], [1, '#1b4410']]);
      leaf(b, 225, 300, 1.3, 190, [[0, '#6ab040'], [0.6, '#357a22'], [1, '#1f4a12']]);
      for (let i = 0; i < 16; i++) onion(b, 140 + R() * 120, 160 + R() * 70);
    },
    chowmein(b, R) {
      const w = plate(b, R);
      noodles(b, R, w * 0.92, 34, ['#6a3a12', '#c98a42', '#f0c784'], 5);
      for (let i = 0; i < 22; i++) { const [x, y] = inDisc(R, w * 0.85); b.add(`<rect x="${f(x)}" y="${f(y)}" width="${f(16 + R() * 14)}" height="3.5" rx="1.5" fill="#f2781a" transform="rotate(${(R() * 180) | 0} ${f(x)} ${f(y)})"/>`); }
      for (let i = 0; i < 16; i++) { const [x, y] = inDisc(R, w * 0.85); b.add(`<path d="${blob(R, x, y, 7, 0.4, 6)}" fill="#cfe6a0"/>`); }
      for (let i = 0; i < 14; i++) onion(b, ...inDisc(R, w * 0.8));
    },
    friedrice(b, R) {
      const w = plate(b, R, { deep: true });
      b.add(`<path d="${blob(R, 200, 200, w * 0.95, 0.05, 12)}" fill="${b.rad([[0, '#f6d690'], [1, '#c99a48']])}"/>`);
      const cols = ['#f6dc9c', '#eccb7c', '#fbe8bc', '#dcb064', '#f2d48a'];
      let s = '';
      for (let i = 0; i < 300; i++) { const [x, y] = inDisc(R, w * 0.92); s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="4" ry="1.9" transform="rotate(${(R() * 180) | 0} ${f(x)} ${f(y)})" fill="${cols[(R() * 5) | 0]}"/>`; }
      b.add(s);
      crumbs(b, R, 26, w * 0.85, ['#ffd23a', '#ffe680', '#f5c020'], 5);
      for (let i = 0; i < 7; i++) { const [x, y] = inDisc(R, w * 0.7); prawn(b, x, y, 0.95, R() * 360); }
      for (let i = 0; i < 24; i++) onion(b, ...inDisc(R, w * 0.88));
      b.add(`<path d="${blob(R, 214, 192, 22, 0.25, 8)}" fill="#8a2a10"/><path d="${blob(R, 212, 190, 14, 0.3, 7)}" fill="#c04a1c"/>`);
      crumbs(b, R, 10, 16, ['#5a1a06'], 2, 214, 192);
    },
    mango(b, R) {
      const w = plate(b, R, { deep: true });
      b.add(`<path d="${blob(R, 200, 200, w * 0.97, 0.03, 12)}" fill="${b.rad([[0, '#ffe07a'], [0.7, '#fbbd1e'], [1, '#e08e08']])}"/>`);
      let s = '';
      for (let i = 0; i < 90; i++) { const [x, y] = inDisc(R, w * 0.9); s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(2.4 + R() * 1.4)}" fill="#fff7d6" opacity=".55" stroke="#c98a10" stroke-opacity=".35" stroke-width=".8"/>`; }
      b.add(s);
      for (let i = 0; i < 14; i++) { const [x, y] = inDisc(R, w * 0.7); b.add(`<g transform="translate(${f(x)} ${f(y)}) rotate(${(R() * 90) | 0})"><rect x="-11" y="-9" width="23" height="23" rx="4" fill="#b46a00" opacity=".35"/><rect x="-12" y="-12" width="23" height="23" rx="4" fill="${b.rad([[0, '#ffd04a'], [1, '#f29a00']])}"/><rect x="-9" y="-10" width="11" height="5" rx="2" fill="#fff0a8" opacity=".75"/></g>`); }
      crumbs(b, R, 26, w * 0.75, ['#f7a08a', '#fbc2b0', '#ef8a72'], 3.4);
      b.add(`<g transform="translate(232 170) rotate(-30)"><path d="M0 0 C-10 -6 -10 -22 0 -28 C10 -22 10 -6 0 0Z" fill="#3f9a3a"/><path d="M0 0 C12 -2 24 6 26 16 C14 18 4 10 0 0Z" fill="#4aac44"/><path d="M0 -2 L0 -24 M2 2 L20 12" stroke="#a8e08a" stroke-width="1.2"/></g>`);
    },
    sesameballs(b, R) {
      plate(b, R);
      [[0, 0], [-70, -40], [70, -40], [-50, 62], [55, 62]].forEach(([dx, dy]) => {
        const x = 200 + dx, y = 200 + dy;
        b.add(`<circle cx="${x + 4}" cy="${y + 6}" r="40" fill="#3a1a06" opacity=".3"/><circle cx="${x}" cy="${y}" r="39" fill="${b.rad([[0, '#f8d690'], [0.6, '#dc9a3c'], [1, '#9a5a14']])}"/>`);
        seeds(b, R, 70, 34, '#fff3d6', x, y, 1.2);
        b.add(`<ellipse cx="${x - 12}" cy="${y - 14}" rx="12" ry="6" fill="#fff" opacity=".3" transform="rotate(-35 ${x - 12} ${y - 14})"/>`);
      });
    }
  };

  function dish(type, seed) {
    const key = 'd:' + type + ':' + (seed || '');
    if (cache.has(key)) return cache.get(key);
    const b = new B(), R = rng(type + (seed || ''));
    (DISHES[type] || DISHES.xlb)(b, R);
    const u = url(b.svg(400, 400));
    cache.set(key, u);
    return u;
  }
  function dishMarkup(type, seed) { // raw SVG for nesting into scenes
    const b = new B(), R = rng(type + (seed || '') + 'm');
    (DISHES[type] || DISHES.xlb)(b, R);
    return b;
  }

  /* ---------- loose props (fly out around the dish) ---------- */
  const PROPS = {
    chilli(b) { chilli(b, 50, 50, 2.6, -30, true); },
    cashew(b) { cashew(b, 50, 50, 3, 20); },
    spring(b) { for (let i = 0; i < 4; i++) b.add(`<g transform="translate(${30 + i * 12} ${40 + i * 8}) rotate(-35)"><rect x="-30" y="-4" width="60" height="8" rx="4" fill="#3e8a26"/><rect x="-30" y="-1.5" width="60" height="3" rx="1.5" fill="#b7e486"/></g>`); },
    ginger(b) { const R = rng('ginger'); b.add(`<path d="${blob(R, 52, 55, 30, 0.35, 9, 0.7)}" fill="#3a2008" opacity=".25" transform="translate(3 4)"/><path d="${blob(R, 50, 52, 30, 0.35, 9, 0.7)}" fill="${b.rad([[0, '#f2d6a0'], [0.7, '#d4a864'], [1, '#a8783a']])}"/><path d="M30 46 q10 -4 20 0 M44 62 q10 -3 18 2" stroke="#a87a42" stroke-width="1.5" fill="none" opacity=".6"/>`); },
    garlic(b) { b.add(`<circle cx="53" cy="56" r="30" fill="#2a1a08" opacity=".25"/><path d="M50 18 C78 22 86 50 76 72 C68 86 32 86 24 72 C14 50 22 22 50 18Z" fill="${b.rad([[0, '#fffdf6'], [0.7, '#efe4d0'], [1, '#c8b494']])}"/><path d="M50 22 C40 40 38 64 44 82 M50 22 C60 40 62 64 56 82 M50 22 C30 36 26 62 32 78 M50 22 C70 36 74 62 68 78" stroke="#c8a888" stroke-width="1.3" fill="none" opacity=".7"/><path d="M47 18 l3 -10 l3 10" fill="#b49470"/>`); },
    pepper(b) { const R = rng('pep'); for (let i = 0; i < 14; i++) { const x = 32 + R() * 36, y = 32 + R() * 36; b.add(`<circle cx="${f(x + 1)}" cy="${f(y + 1.5)}" r="5" fill="#000" opacity=".2"/><circle cx="${f(x)}" cy="${f(y)}" r="5" fill="${b.rad([[0, '#c45a3a'], [1, '#5a1a0c']])}"/><path d="M${f(x - 2)} ${f(y)} l4 0" stroke="#2a0a04" stroke-width="1"/>`); } },
    lime(b) { let seg = ''; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; seg += `<path d="M50 50 L${f(50 + Math.cos(a) * 26)} ${f(50 + Math.sin(a) * 26)} A26 26 0 0 1 ${f(50 + Math.cos(a + TAU / 8) * 26)} ${f(50 + Math.sin(a + TAU / 8) * 26)}Z" fill="${b.rad([[0, '#f2fbb0'], [1, '#b8d84a']], { cx: '50%', cy: '50%' })}" stroke="#f8ffe0" stroke-width="2"/>`; } b.add(`<circle cx="53" cy="54" r="34" fill="#1a2a06" opacity=".25"/><circle cx="50" cy="50" r="34" fill="#3e8a1e"/><circle cx="50" cy="50" r="30" fill="#f4fbd8"/>${seg}<circle cx="50" cy="50" r="3" fill="#fff"/>`); },
    mint(b) { b.add(`<g transform="translate(50 62)"><path d="M0 0 C-14 -8 -14 -32 0 -40 C14 -32 14 -8 0 0Z" fill="#3a9a3a"/><path d="M0 0 C-18 2 -34 -8 -34 -22 C-20 -24 -6 -14 0 0Z" fill="#4aac44"/><path d="M0 0 C18 2 34 -8 34 -22 C20 -24 6 -14 0 0Z" fill="#43a33e"/><path d="M0 0 L0 -34 M0 0 L-26 -16 M0 0 L26 -16" stroke="#a8e08a" stroke-width="1.4"/></g>`); },
    mango(b) { [[38, 44], [60, 40], [50, 62]].forEach(([x, y], i) => b.add(`<g transform="translate(${x} ${y}) rotate(${i * 25})"><rect x="-10" y="-8" width="22" height="22" rx="4" fill="#8a4a00" opacity=".3"/><rect x="-11" y="-11" width="22" height="22" rx="4" fill="${b.rad([[0, '#ffd04a'], [1, '#f29a00']])}"/></g>`)); },
    anise(b) { let s = ''; for (let i = 0; i < 8; i++) { const a = (i / 8) * 360; s += `<g transform="rotate(${a})"><path d="M0 0 C-7 -10 -6 -30 0 -36 C6 -30 7 -10 0 0Z" fill="${b.rad([[0, '#a8562a'], [1, '#4a1a08']])}"/><ellipse cx="0" cy="-18" rx="2.5" ry="4" fill="#d8a060"/></g>`; } b.add(`<g transform="translate(52 54)" opacity=".25"><circle r="34" fill="#000"/></g><g transform="translate(50 50)">${s}<circle r="5" fill="#5a2a10"/></g>`); }
  };
  function prop(name) {
    const key = 'p:' + name;
    if (cache.has(key)) return cache.get(key);
    const b = new B(); (PROPS[name] || PROPS.chilli)(b);
    const u = url(b.svg(100, 100)); cache.set(key, u); return u;
  }

  /* ---------- glasses / cocktails ---------- */
  function glass(b, g, x, y, s) {
    const lq = b.lin([[0, g.liquid[0]], [1, g.liquid[1]]]);
    const shine = 'stroke="#fff" stroke-opacity=".55"';
    let o = '';
    const t = g.glass;
    if (t === 'coupe') {
      o += `<path d="M-80 0 Q0 95 80 0Z" fill="${lq}" opacity=".95"/><path d="M-84 -8 Q0 100 84 -8" fill="none" ${shine} stroke-width="3"/><ellipse cx="0" cy="-4" rx="82" ry="10" fill="${g.liquid[0]}" opacity=".85"/><ellipse cx="0" cy="-8" rx="84" ry="12" fill="none" ${shine} stroke-width="2"/>`;
      o += `<rect x="-3" y="44" width="6" height="110" fill="#fff" opacity=".45"/><ellipse cx="0" cy="156" rx="46" ry="9" fill="#fff" opacity=".35"/><path d="M-60 14 Q-30 50 -10 58" stroke="#fff" stroke-opacity=".5" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    } else if (t === 'martini') {
      o += `<path d="M-86 -10 L0 88 L86 -10Z" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3"/><path d="M-70 8 L0 84 L70 8Z" fill="${lq}"/><ellipse cx="0" cy="8" rx="70" ry="8" fill="${g.liquid[0]}"/><rect x="-3" y="86" width="6" height="80" fill="#fff" opacity=".45"/><ellipse cx="0" cy="168" rx="48" ry="9" fill="#fff" opacity=".35"/><path d="M-56 18 L-14 64" stroke="#fff" stroke-opacity=".5" stroke-width="5" stroke-linecap="round"/>`;
    } else if (t === 'rocks') {
      o += `<path d="M-70 -20 L-62 150 Q0 162 62 150 L70 -20" fill="#fff" fill-opacity=".08" ${shine} stroke-width="3"/><path d="M-67 30 L-62 148 Q0 160 62 148 L67 30Z" fill="${lq}"/><ellipse cx="0" cy="30" rx="67" ry="9" fill="${g.liquid[0]}"/>`;
      o += `<rect x="-40" y="0" width="56" height="56" rx="10" fill="#fff" opacity=".28" transform="rotate(12)"/><rect x="-36" y="4" width="20" height="10" rx="5" fill="#fff" opacity=".5" transform="rotate(12)"/><path d="M-58 0 L-54 130" stroke="#fff" stroke-opacity=".45" stroke-width="6" stroke-linecap="round"/><ellipse cx="0" cy="-20" rx="70" ry="10" fill="none" ${shine} stroke-width="2"/>`;
    } else if (t === 'highball') {
      o += `<rect x="-50" y="-110" width="100" height="270" rx="10" fill="#fff" fill-opacity=".06" ${shine} stroke-width="3"/><rect x="-47" y="-70" width="94" height="227" rx="8" fill="${lq}"/><ellipse cx="0" cy="-70" rx="47" ry="7" fill="${g.liquid[0]}"/>`;
      for (let i = 0; i < 3; i++) o += `<rect x="-30" y="${-50 + i * 54}" width="46" height="46" rx="9" fill="#fff" opacity=".22" transform="rotate(${10 - i * 9} 0 ${-30 + i * 54})"/>`;
      o += `<path d="M-38 -90 L-38 140" stroke="#fff" stroke-opacity=".45" stroke-width="7" stroke-linecap="round"/><rect x="22" y="-160" width="7" height="200" fill="#111" opacity=".7" transform="rotate(10)"/>`;
    } else { // wine
      o += `<path d="M-70 -40 C-76 40 -40 90 0 92 C40 90 76 40 70 -40" fill="#fff" fill-opacity=".06" ${shine} stroke-width="3"/><path d="M-73 10 C-70 56 -38 88 0 90 C38 88 70 56 73 10Z" fill="${lq}"/><ellipse cx="0" cy="10" rx="73" ry="9" fill="${g.liquid[0]}"/><rect x="-3" y="90" width="6" height="90" fill="#fff" opacity=".45"/><ellipse cx="0" cy="182" rx="50" ry="9" fill="#fff" opacity=".35"/><path d="M-56 0 C-56 40 -40 64 -20 76" stroke="#fff" stroke-opacity=".5" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    }
    // bubbles
    const R = rng(t + g.liquid[0]);
    for (let i = 0; i < 10; i++) o += `<circle cx="${f(-40 + R() * 80)}" cy="${f((t === 'highball' ? -40 : 30) + R() * 80)}" r="${f(1 + R() * 2.4)}" fill="#fff" opacity=".5"/>`;
    // garnish
    const gy = t === 'highball' ? -110 : t === 'rocks' ? -20 : t === 'wine' ? -40 : -8, gx = t === 'highball' ? 44 : 70;
    if (g.garnish === 'orange' || g.garnish === 'lime') {
      const c = g.garnish === 'orange' ? ['#ffb020', '#ff7a10', '#ffe0a0'] : ['#9ad040', '#5a9a1a', '#eaffc0'];
      let seg = ''; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; seg += `<line x1="0" y1="0" x2="${f(Math.cos(a) * 26)}" y2="${f(Math.sin(a) * 26)}" stroke="${c[2]}" stroke-width="2"/>`; }
      o += `<g transform="translate(${gx} ${gy}) rotate(20)"><circle r="32" fill="${c[1]}"/><circle r="28" fill="${c[0]}"/>${seg}<circle r="28" fill="none" stroke="${c[2]}" stroke-width="2.5"/></g>`;
    } else if (g.garnish === 'cherry') {
      o += `<g transform="translate(${gx - 20} ${gy - 10})"><path d="M0 0 C6 -30 20 -50 40 -60" stroke="#5a3a10" stroke-width="3" fill="none"/><circle r="16" fill="${b.rad([[0, '#ff4a5a'], [1, '#7a0010']])}"/><ellipse cx="-5" cy="-6" rx="5" ry="3" fill="#fff" opacity=".6"/></g>`;
    } else if (g.garnish === 'lychee') {
      o += `<g transform="translate(${gx - 10} ${gy})"><circle r="20" fill="${b.rad([[0, '#fff6f2'], [1, '#e8c2c8']])}"/><ellipse cx="-6" cy="-7" rx="6" ry="3" fill="#fff"/></g>`;
    } else if (g.garnish === 'flower') {
      let p = ''; for (let i = 0; i < 5; i++) p += `<ellipse cx="0" cy="-14" rx="9" ry="15" fill="#fff" opacity=".95" transform="rotate(${i * 72})"/>`;
      o += `<g transform="translate(${gx - 30} ${gy - 4})">${p}<circle r="6" fill="#ffc21a"/></g>`;
    } else if (g.garnish === 'peel') {
      o += `<path d="M${gx - 30} ${gy - 30} C${gx} ${gy - 50} ${gx + 20} ${gy - 10} ${gx - 6} ${gy + 30}" stroke="#ff9a1a" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M${gx - 30} ${gy - 32} C${gx} ${gy - 52} ${gx + 20} ${gy - 12} ${gx - 6} ${gy + 28}" stroke="#ffd27a" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    }
    b.add(`<g transform="translate(${x} ${y}) scale(${s})">${o}</g>`);
  }

  /* ---------- scenes (photo-like panels) ---------- */
  function scene(o) {
    const w = o.w || 600, h = o.h || 800;
    const key = 's:' + JSON.stringify(o);
    if (cache.has(key)) return cache.get(key);
    const R = rng(o.seed || key);
    const b = new B();
    b.add(`<rect width="${w}" height="${h}" fill="${b.lin([[0, o.bg[0]], [1, o.bg[1]]])}"/>`);
    // light sources
    const soft = b.blur(28);
    if (o.lights === 'sunset') {
      b.add(`<circle cx="${w * 0.7}" cy="${h * 0.32}" r="${w * 0.16}" fill="#ffd27a" filter="${soft}" opacity=".9"/><circle cx="${w * 0.7}" cy="${h * 0.32}" r="${w * 0.1}" fill="#fff2c0"/>`);
      for (let i = 0; i < 9; i++) b.add(`<rect x="0" y="${h * 0.42 + i * 10}" width="${w}" height="${3 + i * 0.6}" fill="#ffd8a0" opacity="${0.35 - i * 0.03}"/>`);
      b.add(`<rect x="0" y="${h * 0.42}" width="${w}" height="${h * 0.2}" fill="#3a5a6a" opacity=".35"/>`);
    }
    if (o.lights === 'neon') {
      const n1 = R() > 0.5 ? '#ff2a9a' : '#2ad4ff', n2 = '#ff5a2a';
      b.add(`<path d="M${w * 0.1} ${h * 0.15} q${w * 0.2} ${-h * 0.08} ${w * 0.4} 0 t${w * 0.4} 0" stroke="${n1}" stroke-width="26" fill="none" opacity=".35" filter="${soft}"/><path d="M${w * 0.1} ${h * 0.15} q${w * 0.2} ${-h * 0.08} ${w * 0.4} 0 t${w * 0.4} 0" stroke="#fff" stroke-width="4" fill="none" opacity=".9"/>`);
      b.add(`<circle cx="${w * 0.85}" cy="${h * 0.35}" r="${w * 0.14}" fill="none" stroke="${n2}" stroke-width="22" opacity=".3" filter="${soft}"/><circle cx="${w * 0.85}" cy="${h * 0.35}" r="${w * 0.14}" fill="none" stroke="#ffd0b8" stroke-width="3"/>`);
    }
    let bk = '';
    const bcols = o.lights === 'neon' ? ['#ff3aa8', '#36d6ff', '#ffb02a'] : ['#ffcf6a', '#ff9a3a', '#fff0c0'];
    for (let i = 0; i < 16; i++) bk += `<circle cx="${f(R() * w)}" cy="${f(R() * h * 0.55)}" r="${f(10 + R() * 34)}" fill="${bcols[(R() * bcols.length) | 0]}" opacity="${f(0.08 + R() * 0.25)}"/>`;
    b.add(`<g filter="${b.blur(6)}">${bk}</g>`);
    if (o.chars) b.add(`<text x="${w * 0.5}" y="${h * 0.5}" font-size="${w * 0.6}" text-anchor="middle" fill="#fff" opacity=".05" font-family="serif">${o.chars}</text>`);
    // table surface
    const ty = h * 0.58;
    if (o.table === 'wood') {
      b.add(`<rect x="0" y="${ty}" width="${w}" height="${h - ty}" fill="${b.lin([[0, '#6a3a1a'], [1, '#2a1206']])}"/>`);
      let gr = ''; for (let i = 0; i < 20; i++) gr += `<path d="M0 ${f(ty + R() * (h - ty))} q${w / 2} ${f(R() * 20 - 10)} ${w} 0" stroke="#1a0802" stroke-width="${f(1 + R() * 2)}" fill="none" opacity=".35"/>`;
      b.add(gr);
    } else if (o.table === 'linen') {
      b.add(`<rect x="0" y="${ty}" width="${w}" height="${h - ty}" fill="${b.lin([[0, '#e8dcc6'], [1, '#9a8a72']])}"/>`);
    } else if (o.table === 'stone') {
      b.add(`<rect x="0" y="${ty}" width="${w}" height="${h - ty}" fill="${b.lin([[0, '#4a4642'], [1, '#141210']])}"/>`);
    }
    if (o.table) b.add(`<rect x="0" y="${ty - 2}" width="${w}" height="4" fill="#fff" opacity=".12"/>`);
    // flame
    if (o.flame) {
      const fx = w * 0.5, fy = h * 0.68;
      b.add(`<ellipse cx="${fx}" cy="${fy - h * 0.15}" rx="${w * 0.45}" ry="${h * 0.3}" fill="#ff7a1a" opacity=".35" filter="${b.blur(40)}"/>`);
      const fl = (sc, col, op) => `<path d="M${fx} ${fy - h * 0.55 * sc} C${fx + w * 0.08 * sc} ${fy - h * 0.38 * sc} ${fx + w * 0.3 * sc} ${fy - h * 0.25 * sc} ${fx + w * 0.22 * sc} ${fy} C${fx + w * 0.1 * sc} ${fy + h * 0.04 * sc} ${fx - w * 0.1 * sc} ${fy + h * 0.04 * sc} ${fx - w * 0.22 * sc} ${fy} C${fx - w * 0.3 * sc} ${fy - h * 0.2 * sc} ${fx - w * 0.06 * sc} ${fy - h * 0.3 * sc} ${fx} ${fy - h * 0.55 * sc}Z" fill="${col}" opacity="${op}" filter="${b.blur(6 * sc)}"/>`;
      b.add(fl(1.25, '#d8320a', 0.85) + fl(1, '#ff7a14', 0.9) + fl(0.75, '#ffb830', 0.95) + fl(0.45, '#fff2b0', 1));
      b.add(`<ellipse cx="${fx}" cy="${fy + 20}" rx="${w * 0.34}" ry="${h * 0.05}" fill="#0a0806"/><path d="M${fx - w * 0.34} ${fy + 20} Q${fx} ${fy + h * 0.16} ${fx + w * 0.34} ${fy + 20}" fill="#18120e"/><rect x="${fx + w * 0.3}" y="${fy + 10}" width="${w * 0.3}" height="10" rx="5" fill="#0a0806" transform="rotate(-8 ${fx + w * 0.3} ${fy + 10})"/>`);
      let em = ''; for (let i = 0; i < 40; i++) em += `<circle cx="${f(fx + (R() * 2 - 1) * w * 0.4)}" cy="${f(fy - R() * h * 0.6)}" r="${f(1 + R() * 2.4)}" fill="#ffd27a" opacity="${f(0.4 + R() * 0.6)}"/>`;
      b.add(em);
    }
    // dish in perspective (top-down art squashed)
    if (o.dish) {
      const d = dishMarkup(o.dish, o.seed);
      const size = w * (o.dishS || 1.1), dx = w * 0.5 - size / 2 + (o.dishX || 0) * w, dy = h * 0.72 - size * 0.3;
      b.defs.push(...d.defs);
      b.add(`<g transform="translate(${f(dx)} ${f(dy)}) scale(${f(size / 400)} ${f(size / 400 * 0.6)})">${d.body.join('')}</g>`);
    }
    if (o.teapot) {
      const cx = w * 0.5, cy = h * 0.7;
      b.add(`<ellipse cx="${cx}" cy="${cy + 70}" rx="${w * 0.3}" ry="20" fill="#000" opacity=".4"/><path d="M${cx - 110} ${cy} C${cx - 120} ${cy - 120} ${cx + 120} ${cy - 120} ${cx + 110} ${cy} C${cx + 100} ${cy + 70} ${cx - 100} ${cy + 70} ${cx - 110} ${cy}Z" fill="${b.rad([[0, '#6a8a7a'], [0.6, '#2a4a3a'], [1, '#0a1a12']])}"/><path d="M${cx + 100} ${cy - 30} C${cx + 160} ${cy - 40} ${cx + 160} ${cy - 90} ${cx + 190} ${cy - 110}" stroke="#2a4a3a" stroke-width="22" fill="none" stroke-linecap="round"/><ellipse cx="${cx}" cy="${cy - 88}" rx="44" ry="12" fill="#3a5a4a"/><circle cx="${cx}" cy="${cy - 104}" r="12" fill="#4a6a5a"/><path d="M${cx - 70} ${cy - 60} C${cx - 60} ${cy - 80} ${cx - 30} ${cy - 88} ${cx} ${cy - 90}" stroke="#fff" stroke-opacity=".3" stroke-width="8" fill="none" stroke-linecap="round"/>`);
      [[-200, 50], [190, 60]].forEach(([dx, dy]) => b.add(`<path d="M${cx + dx - 40} ${cy + dy - 30} L${cx + dx + 40} ${cy + dy - 30} L${cx + dx + 30} ${cy + dy + 20} Q${cx + dx} ${cy + dy + 30} ${cx + dx - 30} ${cy + dy + 20}Z" fill="#f2ece0"/><ellipse cx="${cx + dx}" cy="${cy + dy - 30}" rx="40" ry="10" fill="#c88a3a"/>`));
    }
    if (o.glass) glass(b, o.glass, w * 0.5, h * 0.46, w / 420);
    if (o.steam) {
      let st = '';
      for (let i = 0; i < 6; i++) { const x = w * (0.3 + R() * 0.4); st += `<path d="M${f(x)} ${f(h * 0.62)} c${f(-40 + R() * 20)} ${-h * 0.1} ${f(50 + R() * 20)} ${-h * 0.16} ${f(-10 + R() * 20)} ${-h * 0.3} s${f(40)} ${-h * 0.12} ${f(-20 + R() * 40)} ${-h * 0.24}" stroke="#fff" stroke-width="${f(18 + R() * 20)}" fill="none" opacity="${f(0.1 + R() * 0.12)}" stroke-linecap="round"/>`; }
      b.add(`<g filter="${b.blur(14)}">${st}</g>`);
    }
    // vignette + grade
    b.add(`<rect width="${w}" height="${h}" fill="${b.rad([[0, '#000', 0], [0.6, '#000', 0.1], [1, '#000', 0.65]], { cx: '50%', cy: '48%', r: '75%' })}"/>`);
    const u = url(b.svg(w, h, 'preserveAspectRatio="xMidYMid slice"'));
    cache.set(key, u);
    return u;
  }

  function cocktail(c, seed) {
    return scene({ w: 480, h: 600, bg: c.bg, lights: c.lights || 'warm', glass: { glass: c.glass, liquid: c.liquid, garnish: c.garnish }, table: 'stone', seed: seed || c.name });
  }

  window.ART = { dish, prop, scene, cocktail };
})();
