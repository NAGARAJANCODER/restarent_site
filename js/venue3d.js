/* =========================================================================
   VENUE 3D — a real-time 3D model of the restaurant for picking a table.
   three.js (r128) is loaded on first open. Everything is built in code:
   procedural textures, furniture, lights, sea. Renders only while open.
   Window API:  Venue3D.load() -> Promise,  Venue3D.mount(el, opts) -> view
   ========================================================================= */
(function () {
  'use strict';
  const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js';
  let loading = null;
  function load() {
    if (window.THREE) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = THREE_URL; s.async = true; s.crossOrigin = 'anonymous';
      s.onload = () => (window.THREE ? res() : rej(new Error('three missing')));
      s.onerror = () => { loading = null; rej(new Error('three failed to load')); };
      document.head.appendChild(s);
    });
    return loading;
  }
  function webglOK() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (_) { return false; } }

  /* ---------- seeded random (stable "booked" tables per date) ---------- */
  function rng(seed) { let a = 0; for (const ch of String(seed)) a = (a * 31 + ch.charCodeAt(0)) | 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  function mount(host, opts) {
    const T = window.THREE;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const R = Math.random;

    /* ---------- renderer / scene / camera ---------- */
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.domElement.className = 'v3d-canvas';
    host.appendChild(renderer.domElement);

    const scene = new T.Scene();
    scene.fog = new T.Fog(0xf0b890, 60, 190);
    const camera = new T.PerspectiveCamera(38, 1, 0.1, 400);

    /* ---------- procedural textures ---------- */
    function canvasTex(w, h, paint, repeat) {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      paint(c.getContext('2d'), w, h);
      const t = new T.CanvasTexture(c);
      t.encoding = T.sRGBEncoding; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
      return t;
    }
    const wood = (base, n, rep) => canvasTex(512, 512, (g, w, h) => {
      const pw = h / n;
      for (let i = 0; i < n; i++) {
        const l = (R() * 18 - 9) | 0;
        g.fillStyle = `hsl(${base[0] + R() * 6 - 3}, ${base[1]}%, ${base[2] + l * 0.4}%)`; g.fillRect(0, i * pw, w, pw);
        g.strokeStyle = 'rgba(40,20,8,.18)'; g.lineWidth = 1;
        for (let k = 0; k < 7; k++) { g.beginPath(); const y = i * pw + R() * pw; g.moveTo(0, y); g.bezierCurveTo(w * .3, y + R() * 6 - 3, w * .6, y + R() * 6 - 3, w, y + R() * 4 - 2); g.stroke(); }
        g.fillStyle = 'rgba(20,10,4,.55)'; g.fillRect(0, i * pw, w, 2);
        const cut = R() * w; g.fillRect(cut, i * pw, 2, pw);
      }
    }, rep);
    const texDeck = wood([28, 42, 38], 8, [6, 4]);
    const texFloorWood = wood([30, 30, 46], 10, [4, 3]);
    const texBarWood = wood([18, 45, 24], 6, [3, 1]);
    const texStone = canvasTex(512, 512, (g, w, h) => {
      const s = w / 4;
      for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) {
        const l = 80 + R() * 8; g.fillStyle = `hsl(36, 18%, ${l}%)`; g.fillRect(x * s, y * s, s, s);
        for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(120,100,80,${R() * .12})`; g.fillRect(x * s + R() * s, y * s + R() * s, 2, 2); }
      }
      g.strokeStyle = 'rgba(110,90,70,.45)'; g.lineWidth = 3;
      for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); }
    }, [5, 3.5]);
    const texSand = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#e6cfa4'; g.fillRect(0, 0, w, h);
      for (let k = 0; k < 4000; k++) { g.fillStyle = R() > .5 ? 'rgba(255,245,220,.35)' : 'rgba(150,120,80,.18)'; g.fillRect(R() * w, R() * h, 1.5, 1.5); }
    }, [16, 4]);
    const texMarble = canvasTex(512, 128, (g, w, h) => {
      g.fillStyle = '#f1ece4'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(120,110,100,.35)';
      for (let k = 0; k < 14; k++) { g.lineWidth = .5 + R() * 1.5; g.beginPath(); let x = R() * w, y = R() * h; g.moveTo(x, y); for (let s = 0; s < 6; s++) { x += 40 + R() * 60; y += R() * 30 - 15; g.lineTo(x, y); } g.stroke(); }
    });
    const texRug = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#8a2232'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#d9a441'; g.lineWidth = 6; g.strokeRect(14, 14, w - 28, h - 28);
      g.lineWidth = 2; g.strokeRect(28, 28, w - 56, h - 56);
      g.fillStyle = 'rgba(217,164,65,.55)';
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { g.save(); g.translate(48 + i * 32, 48 + j * 32); g.rotate(Math.PI / 4); g.fillRect(-5, -5, 10, 10); g.restore(); }
    });
    const texStripe = canvasTex(256, 32, (g, w, h) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#f4ead8' : '#b5123f'; g.fillRect(i * w / 16, 0, w / 16, h); } });
    const texGlow = canvasTex(64, 64, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,240,200,1)'); r.addColorStop(.25, 'rgba(255,190,90,.55)'); r.addColorStop(1, 'rgba(255,140,40,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });

    /* ---------- materials (shared) ---------- */
    const M = {
      deck: new T.MeshStandardMaterial({ map: texDeck, roughness: .78 }),
      floor: new T.MeshStandardMaterial({ map: texFloorWood, roughness: .7 }),
      stone: new T.MeshStandardMaterial({ map: texStone, roughness: .92 }),
      sand: new T.MeshStandardMaterial({ map: texSand, roughness: 1 }),
      darkWood: new T.MeshStandardMaterial({ map: texBarWood, roughness: .55 }),
      teak: new T.MeshStandardMaterial({ color: 0x7a4a2a, roughness: .6 }),
      rattan: new T.MeshStandardMaterial({ color: 0xb98a55, roughness: .85 }),
      cloth: new T.MeshStandardMaterial({ color: 0xf7f3ea, roughness: .95 }),
      plate: new T.MeshStandardMaterial({ color: 0xffffff, roughness: .25 }),
      glass: new T.MeshStandardMaterial({ color: 0xdfeef2, roughness: .05, metalness: .1, transparent: true, opacity: .35 }),
      brass: new T.MeshStandardMaterial({ color: 0xc9a050, roughness: .3, metalness: .85 }),
      steel: new T.MeshStandardMaterial({ color: 0x2b2b2e, roughness: .4, metalness: .7 }),
      marble: new T.MeshStandardMaterial({ map: texMarble, roughness: .18 }),
      linen: new T.MeshStandardMaterial({ color: 0xe8dcc6, roughness: .95 }),
      cushion: new T.MeshStandardMaterial({ color: 0xb5123f, roughness: .9 }),
      leather: new T.MeshStandardMaterial({ color: 0x5a2a18, roughness: .55 }),
      rug: new T.MeshStandardMaterial({ map: texRug, roughness: 1 }),
      pot: new T.MeshStandardMaterial({ color: 0xc4713f, roughness: .9 }),
      leaf: new T.MeshStandardMaterial({ color: 0x3f7a35, roughness: .8, side: T.DoubleSide }),
      palm: new T.MeshStandardMaterial({ color: 0x4f8a3a, roughness: .75, side: T.DoubleSide }),
      trunk: new T.MeshStandardMaterial({ color: 0x8a6a48, roughness: .95 }),
      umbrella: new T.MeshStandardMaterial({ map: texStripe, roughness: .9, side: T.DoubleSide }),
      railGlass: new T.MeshStandardMaterial({ color: 0xbfe3ee, roughness: .05, metalness: .2, transparent: true, opacity: .22, side: T.DoubleSide }),
      bulb: new T.MeshBasicMaterial({ color: 0xffe2a8 }),
      flame: new T.MeshBasicMaterial({ color: 0xffc46a }),
      wax: new T.MeshStandardMaterial({ color: 0xfff6e6, roughness: .6 }),
      sign: new T.MeshStandardMaterial({ color: 0xb5123f, roughness: .5 }),
      card: new T.MeshStandardMaterial({ color: 0xffffff, roughness: .7 }),
      sea: new T.MeshStandardMaterial({ color: 0x1d6684, roughness: .12, metalness: .45 })
    };
    const bottleCols = [0x3d7a3a, 0x8a3a12, 0xc9a050, 0xe8e2d0, 0x2a4a7a, 0x6a1a2a, 0xd88a2a];

    /* ---------- helpers ---------- */
    const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); if (shadow) { m.castShadow = true; m.receiveShadow = true; } return m; };
    const G = {
      leg: new T.CylinderGeometry(.022, .018, .45, 8),
      chairSeat: new T.BoxGeometry(.46, .05, .44),
      chairBack: new T.BoxGeometry(.46, .42, .04),
      plate: new T.CylinderGeometry(.13, .11, .015, 24),
      glass: new T.CylinderGeometry(.035, .028, .14, 12),
      candle: new T.CylinderGeometry(.03, .03, .09, 10),
      flame: new T.SphereGeometry(.018, 8, 6),
      bulb: new T.SphereGeometry(.05, 8, 6),
      stoolSeat: new T.CylinderGeometry(.2, .18, .07, 20),
      stoolPole: new T.CylinderGeometry(.025, .025, .72, 8),
      stoolBase: new T.CylinderGeometry(.2, .22, .03, 20),
      bottle: new T.CylinderGeometry(.045, .05, .28, 10),
      neck: new T.CylinderGeometry(.015, .03, .1, 8)
    };
    const glows = [];
    function glow(x, y, z, size, parent) {
      const s = new T.Sprite(new T.SpriteMaterial({ map: texGlow, color: 0xffd08a, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
      s.position.set(x, y, z); s.scale.set(size, size, 1); s.userData.base = size; s.userData.ph = R() * 6;
      (parent || scene).add(s); glows.push(s); return s;
    }
    function chair(rotY, mat) {
      const c = new T.Group();
      c.add(mesh(G.chairSeat, mat, 0, .46, 0));
      const b = mesh(G.chairBack, mat, 0, .7, -.2); b.rotation.x = -.08; c.add(b);
      [[-.2, -.18], [.2, -.18], [-.2, .18], [.2, .18]].forEach(([x, z]) => c.add(mesh(G.leg, M.steel, x, .225, z)));
      c.rotation.y = rotY; return c;
    }
    function setting(g, ang, r, y) {
      const x = Math.sin(ang) * r, z = Math.cos(ang) * r;
      g.add(mesh(G.plate, M.plate, x, y + .008, z));
      g.add(mesh(G.glass, M.glass, x + Math.cos(ang) * .16, y + .07, z - Math.sin(ang) * .16, false));
    }
    function candle(g, y) {
      g.add(mesh(G.candle, M.wax, 0, y + .045, 0));
      g.add(mesh(G.flame, M.flame, 0, y + .11, 0, false));
      glow(0, y + .12, 0, .55, g);
    }
    function roundTable(seats, clothed) {
      const g = new T.Group(), top = .76;
      if (clothed) {
        g.add(mesh(new T.CylinderGeometry(.62, .66, .3, 32, 1, true), M.cloth, 0, top - .15, 0));
        g.add(mesh(new T.CylinderGeometry(.62, .62, .02, 32), M.cloth, 0, top, 0));
      } else g.add(mesh(new T.CylinderGeometry(.58, .58, .04, 32), M.teak, 0, top, 0));
      g.add(mesh(new T.CylinderGeometry(.05, .05, top, 10), M.steel, 0, top / 2, 0));
      g.add(mesh(new T.CylinderGeometry(.28, .3, .03, 24), M.steel, 0, .015, 0));
      for (let i = 0; i < seats; i++) {
        const a = (i / seats) * Math.PI * 2 + Math.PI / 4;
        const c = chair(a + Math.PI, M.teak); c.position.set(Math.sin(a) * .95, 0, Math.cos(a) * .95); g.add(c);
        setting(g, a, .42, top + .01);
      }
      candle(g, top + .01);
      return g;
    }
    function squareTable(seats) {
      const g = new T.Group(), top = .75;
      g.add(mesh(new T.BoxGeometry(.8, .04, .8), M.teak, 0, top, 0));
      [[-.34, -.34], [.34, -.34], [-.34, .34], [.34, .34]].forEach(([x, z]) => g.add(mesh(new T.BoxGeometry(.05, top, .05), M.teak, x, top / 2, z)));
      const pos = seats === 2 ? [0, Math.PI] : [0, Math.PI / 2, Math.PI, Math.PI * 1.5];
      pos.forEach((a) => { const c = chair(a + Math.PI, M.rattan); c.position.set(Math.sin(a) * .72, 0, Math.cos(a) * .72); g.add(c); setting(g, a, .24, top + .02); });
      candle(g, top + .02);
      return g;
    }
    function sofa(w) {
      const g = new T.Group();
      g.add(mesh(new T.BoxGeometry(w, .38, .85), M.linen, 0, .26, 0));
      g.add(mesh(new T.BoxGeometry(w, .5, .2), M.linen, 0, .55, .36));
      g.add(mesh(new T.BoxGeometry(.18, .5, .85), M.linen, -w / 2 + .09, .33, 0));
      g.add(mesh(new T.BoxGeometry(.18, .5, .85), M.linen, w / 2 - .09, .33, 0));
      const n = Math.round(w / .7);
      for (let i = 0; i < n; i++) { const cu = mesh(new T.BoxGeometry(.34, .3, .1), M.cushion, -w / 2 + .45 + i * ((w - .9) / Math.max(1, n - 1)), .6, .2); cu.rotation.x = -.25; g.add(cu); }
      [[-w / 2 + .1, -.35], [w / 2 - .1, -.35], [-w / 2 + .1, .35], [w / 2 - .1, .35]].forEach(([x, z]) => g.add(mesh(new T.CylinderGeometry(.03, .02, .08, 6), M.teak, x, .04, z)));
      return g;
    }
    const leafGeo = (() => { // a curved, pointed leaf blade
      const g = new T.PlaneGeometry(.22, .8, 1, 6), p = g.attributes.position;
      for (let v = 0; v < p.count; v++) { const y = p.getY(v), k = 1 - Math.abs(y + .1) / .55; p.setX(v, p.getX(v) * Math.max(.05, k)); p.setZ(v, Math.pow((y + .4) / .8, 2) * .25); }
      g.computeVertexNormals(); return g;
    })();
    function plant(h) {
      const g = new T.Group();
      g.add(mesh(new T.CylinderGeometry(.32, .24, .55, 16), M.pot, 0, .275, 0));
      // a bushy crown of drooping leaf blades
      for (let i = 0; i < 16; i++) {
        const blade = new T.Mesh(leafGeo, i % 3 ? M.leaf : M.palm);
        const a = (i / 16) * Math.PI * 2 + R() * .3, tilt = .35 + R() * .7;
        const piv = new T.Group(); piv.position.y = .55; piv.rotation.y = a;
        blade.position.set(0, .28 + h * .3, .18); blade.rotation.x = tilt; blade.scale.setScalar(.8 + R() * .5); blade.castShadow = true;
        piv.add(blade); g.add(piv);
      }
      return g;
    }
    function palm(x, z, h, lean) {
      const g = new T.Group(); let px = 0, py = 0;
      for (let i = 0; i < 7; i++) {
        const seg = mesh(new T.CylinderGeometry(.16 - i * .012, .19 - i * .012, h / 7 + .05, 10), M.trunk, px, py + h / 14, 0);
        seg.rotation.z = -lean * (i / 7); g.add(seg);
        px += Math.sin(lean * (i / 7)) * h / 7; py += Math.cos(lean * (i / 7)) * h / 7;
      }
      for (let i = 0; i < 9; i++) {
        const fr = new T.Mesh(new T.PlaneGeometry(.55, 2.6, 1, 6), M.palm);
        const pos = fr.geometry.attributes.position;
        for (let v = 0; v < pos.count; v++) { const yy = pos.getY(v); pos.setZ(v, -Math.pow((yy + 1.3) / 2.6, 2) * .9); const k = 1 - Math.abs(yy) / 1.6; pos.setX(v, pos.getX(v) * Math.max(.15, k)); }
        fr.geometry.computeVertexNormals();
        const pivot = new T.Group(); pivot.position.set(px, py, 0); pivot.rotation.y = (i / 9) * Math.PI * 2;
        fr.position.set(0, 0, 1.2); fr.rotation.x = -Math.PI / 2 + .35; fr.castShadow = true;
        pivot.add(fr); g.add(pivot);
      }
      g.position.set(x, 0, z); scene.add(g); return g;
    }

    /* ---------- the site ---------- */
    // platform + floors
    scene.add(mesh(new T.BoxGeometry(26, .4, 18.4), M.stone, 0, -.2, 0));
    const deckFloor = mesh(new T.BoxGeometry(12, .14, 7.2), M.deck, -6, .07, -4.6); scene.add(deckFloor);
    const loungeFloor = mesh(new T.BoxGeometry(12, .06, 7.2), M.floor, -6, .03, 4.6); scene.add(loungeFloor);
    const rugA = mesh(new T.PlaneGeometry(3.6, 2.6), M.rug, -8.6, .065, 4.6); rugA.rotation.x = -Math.PI / 2; scene.add(rugA);
    const rugB = mesh(new T.PlaneGeometry(3.6, 2.6), M.rug, -3.4, .065, 4.6); rugB.rotation.x = -Math.PI / 2; scene.add(rugB);
    // beach + sea
    const sand = mesh(new T.PlaneGeometry(120, 8.5), M.sand, 0, -.35, -13.2, false); sand.rotation.x = -Math.PI / 2; sand.receiveShadow = true; scene.add(sand);
    const seaGeo = new T.PlaneGeometry(320, 140, 90, 40);
    const sea = new T.Mesh(seaGeo, M.sea); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -.42, -87); scene.add(sea);
    const seaBase = Float32Array.from(seaGeo.attributes.position.array);
    // sun
    const sun = new T.Sprite(new T.SpriteMaterial({ map: texGlow, color: 0xffb060, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
    sun.position.set(-30, 9, -170); sun.scale.set(70, 70, 1); scene.add(sun);
    // glass balustrade along the sea edge
    const rail = new T.Group();
    rail.add(mesh(new T.BoxGeometry(26, .9, .03), M.railGlass, 0, .45, -9.15, false));
    rail.add(mesh(new T.CylinderGeometry(.035, .035, 26, 8), M.brass, 0, .92, -9.15)); rail.children[1].rotation.z = Math.PI / 2;
    for (let x = -13; x <= 13; x += 2.6) rail.add(mesh(new T.BoxGeometry(.06, .95, .06), M.brass, x, .47, -9.15));
    scene.add(rail);
    // palms on the beach
    palm(-11.5, -11.5, 6.2, .35); palm(-8, -13.5, 7, -.25); palm(10.5, -12, 6.6, -.4); palm(13.5, -6, 6, .3);

    /* ---------- selectable places ---------- */
    const places = []; // { group, zone, label, seats, booked, hit }
    const booked = rng(opts.seed || new Date().toDateString());
    const hitGeo = new T.CylinderGeometry(1, 1, 1.4, 16);
    const hitMat = new T.MeshBasicMaterial({ visible: false });
    function place(group, x, z, zone, label, seats, hitR) {
      group.position.set(x, zone === 'deck' ? .14 : zone === 'lounge' ? .06 : 0, z); scene.add(group);
      const hit = new T.Mesh(hitGeo, hitMat); hit.scale.set(hitR, 1, hitR); hit.position.set(x, .7, z); scene.add(hit);
      const p = { group, zone, label, seats, booked: booked() < 0.3, hit, x, z, r: hitR };
      hit.userData.place = p;
      if (p.booked) { // "Reserved" card on booked tables
        const card = mesh(new T.BoxGeometry(.16, .1, .02), M.card, .15, (zone === 'bar' ? 1.12 : .82), -.05); card.rotation.x = -.35;
        const band = mesh(new T.BoxGeometry(.16, .03, .021), M.sign, .15, (zone === 'bar' ? 1.15 : .85), -.05); band.rotation.x = -.35;
        if (zone !== 'bar' && zone !== 'lounge') { group.add(card); group.add(band); }
      }
      places.push(p); return p;
    }
    // sunset deck: clothed round tables for four, umbrellas, string lights
    [[-9.4, -6.6], [-5.2, -6.6], [-9.4, -3], [-5.2, -3], [-1.6, -4.8]].forEach(([x, z], i) => place(roundTable(4, true), x, z, 'deck', `Table D${i + 1}`, 4, 1.35));
    [[-7.3, -6.6], [-7.3, -3]].forEach(([x, z]) => {
      const u = new T.Group();
      u.add(mesh(new T.CylinderGeometry(.03, .03, 2.5, 8), M.teak, 0, 1.25, 0));
      u.add(mesh(new T.ConeGeometry(1.5, .55, 16, 1, true), M.umbrella, 0, 2.45, 0));
      u.position.set(x, .14, z); scene.add(u);
    });
    // string lights between posts
    const posts = [[-11.8, -8.8], [-6, -8.8], [-0.2, -8.8], [-0.2, -1.2], [-11.8, -1.2]];
    posts.forEach(([x, z]) => scene.add(mesh(new T.CylinderGeometry(.05, .06, 3.1, 8), M.teak, x, 1.55 + .14, z)));
    const runs = [[0, 1], [1, 2], [2, 3], [0, 4], [1, 3]];
    runs.forEach(([a, b]) => {
      const [x1, z1] = posts[a], [x2, z2] = posts[b], n = 12;
      const pts = [];
      for (let i = 0; i <= n; i++) { const t = i / n; pts.push(new T.Vector3(x1 + (x2 - x1) * t, 3.1 - Math.sin(Math.PI * t) * .55, z1 + (z2 - z1) * t)); }
      const line = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: 0x222222 })); scene.add(line);
      pts.forEach((p, i) => { if (i % 1 === 0 && i > 0 && i < n) { scene.add(mesh(G.bulb, M.bulb, p.x, p.y - .06, p.z, false)); glow(p.x, p.y - .06, p.z, .7); } });
    });
    // terrace: two-tops on stone, plants
    [[2.6, -6.8], [6, -6.8], [9.4, -6.8], [2.6, -3.2], [6, -3.2], [9.4, -3.2]].forEach(([x, z], i) => place(squareTable(i % 3 === 1 ? 4 : 2), x, z, 'terrace', `Table T${i + 1}`, i % 3 === 1 ? 4 : 2, 1.1));
    [[1, -8.5], [12.3, -8.5], [12.3, -1.5], [1, -1.5]].forEach(([x, z]) => { const p = plant(.5); p.position.set(x, 0, z); scene.add(p); });
    // lounge: sofa sets on rugs
    [-8.6, -3.4].forEach((cx, i) => {
      const g = new T.Group();
      const s = sofa(2.4); s.position.set(0, 0, .95); s.rotation.y = Math.PI; g.add(s);
      const a1 = sofa(.95); a1.position.set(-1.45, 0, -.2); a1.rotation.y = -Math.PI / 2 - .3 + Math.PI; g.add(a1);
      const a2 = sofa(.95); a2.position.set(1.45, 0, -.2); a2.rotation.y = Math.PI / 2 + .3 + Math.PI; g.add(a2);
      g.add(mesh(new T.CylinderGeometry(.55, .55, .05, 28), M.darkWood, 0, .42, -.15));
      g.add(mesh(new T.CylinderGeometry(.08, .12, .4, 10), M.brass, 0, .2, -.15));
      candle(g, .45); g.children[g.children.length - 1].position.z = -.15; g.children[g.children.length - 2].position.z = -.15; g.children[g.children.length - 3].position.z = -.15;
      // floor lamp
      const lamp = new T.Group();
      lamp.add(mesh(new T.CylinderGeometry(.015, .015, 1.6, 6), M.brass, 0, .8, 0));
      lamp.add(mesh(new T.CylinderGeometry(.14, .22, .25, 16, 1, true), M.linen, 0, 1.62, 0));
      glow(0, 1.55, 0, 1.2, lamp);
      lamp.position.set(1.6, 0, 1.1); g.add(lamp);
      place(g, cx, 4.4, 'lounge', `Lounge L${i + 1}`, 6, 2);
    });
    [[-11.7, 1.3], [-11.7, 7.8], [-0.3, 7.8]].forEach(([x, z]) => { const p = plant(.7); p.position.set(x, 0, z); scene.add(p); });
    // bar: back bar, counter, stools, pendants
    const bar = new T.Group();
    bar.add(mesh(new T.BoxGeometry(9.4, 2.6, .4), M.darkWood, 6, 1.3, 1.6));
    for (let s = 0; s < 3; s++) {
      bar.add(mesh(new T.BoxGeometry(9, .04, .3), M.brass, 6, .95 + s * .55, 1.95));
      const strip = mesh(new T.BoxGeometry(9, .015, .02), M.bulb, 6, .93 + s * .55, 2.08, false); bar.add(strip);
      for (let b = 0; b < 26; b++) {
        const col = new T.MeshStandardMaterial({ color: bottleCols[(b * 7 + s * 3) % bottleCols.length], roughness: .15, metalness: .1, transparent: true, opacity: .85 });
        const x = 1.7 + b * .34 + (R() - .5) * .06;
        bar.add(mesh(G.bottle, col, x, 1.11 + s * .55, 1.94)); bar.add(mesh(G.neck, col, x, 1.3 + s * .55, 1.94));
      }
    }
    bar.add(mesh(new T.BoxGeometry(9.2, 1.02, .62), M.darkWood, 6, .51, 3.55));
    bar.add(mesh(new T.BoxGeometry(9.5, .07, .9), M.marble, 6, 1.06, 3.6));
    bar.add(mesh(new T.BoxGeometry(9.2, .05, .05), M.brass, 6, .2, 3.9));
    for (let i = 0; i < 4; i++) { // pendants
      const x = 2.6 + i * 2.3;
      bar.add(mesh(new T.CylinderGeometry(.006, .006, 1.4, 4), M.steel, x, 3.1, 3.6, false));
      bar.add(mesh(new T.ConeGeometry(.22, .3, 18, 1, true), M.brass, x, 2.3, 3.6));
      bar.add(mesh(new T.SphereGeometry(.07, 10, 8), M.bulb, x, 2.18, 3.6, false));
      glow(x, 2.1, 3.6, 1.4, bar);
    }
    scene.add(bar);
    for (let i = 0; i < 6; i++) {
      const g = new T.Group();
      g.add(mesh(G.stoolSeat, M.leather, 0, .76, 0)); g.add(mesh(G.stoolPole, M.brass, 0, .38, 0)); g.add(mesh(G.stoolBase, M.steel, 0, .015, 0));
      g.add(mesh(new T.TorusGeometry(.16, .012, 6, 20), M.brass, 0, .3, 0)); g.children[3].rotation.x = Math.PI / 2;
      const x = 2.4 + i * 1.45;
      g.add(mesh(G.glass, M.glass, 0, 1.17, -.62, false));
      place(g, x, 4.45, 'bar', `Bar seat ${i + 1}`, 1, .45);
    }
    [[12.4, 1.2], [12.4, 7.8], [0.6, 7.8]].forEach(([x, z]) => { const p = plant(.6); p.position.set(x, 0, z); scene.add(p); });

    /* ---------- lights: low golden sun + warm fill ---------- */
    scene.add(new T.HemisphereLight(0xffe1bd, 0x5a3a2a, .5));
    const sunL = new T.DirectionalLight(0xffbf80, 2.1);
    sunL.position.set(-18, 16, -22); sunL.castShadow = true;
    sunL.shadow.mapSize.set(2048, 2048);
    Object.assign(sunL.shadow.camera, { left: -18, right: 18, top: 14, bottom: -14, near: 1, far: 70 });
    sunL.shadow.bias = -0.0004; sunL.shadow.normalBias = 0.02;
    scene.add(sunL);
    const fill = new T.DirectionalLight(0xbfd8ff, .25); fill.position.set(14, 10, 18); scene.add(fill);
    const barLight = new T.PointLight(0xffb060, .9, 9, 2); barLight.position.set(6, 2.3, 3.6); scene.add(barLight);
    const deckLight = new T.PointLight(0xffc070, .6, 10, 2); deckLight.position.set(-6, 2.6, -4.8); scene.add(deckLight);

    /* ---------- highlight rings ---------- */
    const ringGeo = new T.RingGeometry(.92, 1, 48);
    const hoverRing = new T.Mesh(ringGeo, new T.MeshBasicMaterial({ color: 0xffc21a, transparent: true, opacity: .85, depthWrite: false }));
    const pickRing = new T.Mesh(ringGeo, new T.MeshBasicMaterial({ color: 0xb5123f, transparent: true, opacity: .95, depthWrite: false }));
    [hoverRing, pickRing].forEach((r) => { r.rotation.x = -Math.PI / 2; r.visible = false; scene.add(r); });
    const putRing = (ring, p) => { if (!p) { ring.visible = false; return; } ring.visible = true; ring.position.set(p.x, p.zone === 'deck' ? .16 : .08, p.z); const s = p.r * 1.05; ring.scale.set(s, s, 1); };

    /* ---------- camera orbit (drag / wheel / pinch) ---------- */
    const view = { az: 0.12, pol: 0.92, rad: 27, tx: 0, ty: 0, tz: 0.4 };
    const goal = Object.assign({}, view);
    const lim = { pol: [0.3, 1.32], rad: [7, 40] };
    let autoSpin = !reduce;
    function applyCam() {
      const sp = Math.sin(view.pol), cp = Math.cos(view.pol);
      camera.position.set(view.tx + view.rad * sp * Math.sin(view.az), view.ty + view.rad * cp, view.tz + view.rad * sp * Math.cos(view.az));
      camera.lookAt(view.tx, view.ty, view.tz);
    }
    const el = renderer.domElement;
    const pointers = new Map();
    let downAt = null, lastPinch = 0;
    el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); downAt = { x: e.clientX, y: e.clientY, t: performance.now() }; autoSpin = false; });
    el.addEventListener('pointermove', (e) => {
      const prev = pointers.get(e.pointerId);
      if (!prev) { hover(e); return; }
      const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) {
        goal.az -= dx * 0.006; goal.pol = Math.min(lim.pol[1], Math.max(lim.pol[0], goal.pol - dy * 0.004));
      } else if (pointers.size === 2) {
        const [a, b] = [...pointers.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (lastPinch) goal.rad = Math.min(lim.rad[1], Math.max(lim.rad[0], goal.rad * (lastPinch / d)));
        lastPinch = d;
      }
    });
    const up = (e) => {
      const wasTap = downAt && pointers.size === 1 && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) < 6 && performance.now() - downAt.t < 500;
      pointers.delete(e.pointerId); if (pointers.size < 2) lastPinch = 0;
      if (wasTap) tap(e);
      downAt = null;
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', () => { if (!pointers.size) setHover(null); });
    el.addEventListener('wheel', (e) => { e.preventDefault(); autoSpin = false; goal.rad = Math.min(lim.rad[1], Math.max(lim.rad[0], goal.rad * (1 + Math.sign(e.deltaY) * 0.09))); }, { passive: false });

    /* ---------- picking ---------- */
    const ray = new T.Raycaster(), ndc = new T.Vector2();
    const hits = () => places.map((p) => p.hit);
    function pick(e) {
      const r = el.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const h = ray.intersectObjects(hits(), false)[0];
      return h ? h.object.userData.place : null;
    }
    let hovered = null, selected = null;
    function setHover(p) {
      hovered = p; putRing(hoverRing, p && p !== selected ? p : null);
      hoverRing.material.color.set(p && p.booked ? 0x888888 : 0xffc21a);
      el.style.cursor = p ? (p.booked ? 'not-allowed' : 'pointer') : 'grab';
      opts.onHover && opts.onHover(p);
    }
    function hover(e) { if (e.pointerType === 'mouse') setHover(pick(e)); }
    function tap(e) {
      const p = pick(e);
      if (!p) return;
      if (p.booked) { opts.onBooked && opts.onBooked(p); return; }
      select(p, true);
    }
    function select(p, fly) {
      selected = p; putRing(pickRing, p); if (hovered === p) hoverRing.visible = false;
      if (fly) focusOn(p.x, p.z, p.zone === 'bar' ? 9 : 11);
      opts.onSelect && opts.onSelect(p);
    }
    function focusOn(x, z, rad) { goal.tx = x; goal.tz = z; goal.rad = rad; autoSpin = false; }
    const zoneCenter = { deck: [-6, -4.6], terrace: [6, -4.8], lounge: [-6, 4.5], bar: [6, 3.8] };
    function focusZone(id) { const c = zoneCenter[id]; if (c) { focusOn(c[0], c[1], 15); goal.pol = .85; } }
    function overview() { Object.assign(goal, { az: 0.12, pol: 0.92, rad: 27, tx: 0, ty: 0, tz: 0.4 }); }

    /* ---------- zone labels (HTML, projected) ---------- */
    const labels = (opts.zones || []).map((z) => {
      const d = document.createElement('button'); d.type = 'button'; d.className = 'v3d-label'; d.textContent = z.name;
      d.addEventListener('click', () => focusZone(z.id));
      host.appendChild(d); const c = zoneCenter[z.id] || [0, 0];
      return { d, v: new T.Vector3(c[0], 2.6, c[1]) };
    });
    const tmp = new T.Vector3();
    function placeLabels(w, h) {
      labels.forEach((l) => {
        tmp.copy(l.v).project(camera);
        const vis = tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.1;
        l.d.style.opacity = vis ? '1' : '0';
        l.d.style.transform = `translate(-50%,-50%) translate(${((tmp.x + 1) / 2 * w).toFixed(1)}px, ${((1 - tmp.y) / 2 * h).toFixed(1)}px)`;
      });
    }

    /* ---------- loop ---------- */
    let raf = 0, running = false, last = 0, t = 0, W = 1, H = 1;
    function size() {
      const r = host.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height);
      renderer.setSize(W, H, false); camera.aspect = W / H;
      camera.fov = W < 600 ? 50 : 38; camera.updateProjectionMatrix();
    }
    const ro = new ResizeObserver(size); ro.observe(host); size();
    function frame(now) {
      const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; t += dt;
      if (autoSpin) goal.az = 0.12 + Math.sin(t * 0.18) * 0.32;
      const k = 1 - Math.pow(0.0015, dt); // critically-damped-ish easing
      for (const key of ['az', 'pol', 'rad', 'tx', 'ty', 'tz']) view[key] += (goal[key] - view[key]) * k;
      applyCam();
      if (!reduce) {
        const pos = seaGeo.attributes.position, a = pos.array;
        for (let i = 0; i < a.length; i += 3) { const x = seaBase[i], y = seaBase[i + 1]; a[i + 2] = Math.sin(x * .18 + t * 1.1) * .09 + Math.cos(y * .23 + t * .8) * .08; }
        pos.needsUpdate = true; seaGeo.computeVertexNormals();
        for (const g of glows) { const s = g.userData.base * (0.92 + Math.sin(t * 7 + g.userData.ph) * .05 + Math.sin(t * 13.3 + g.userData.ph) * .03); g.scale.set(s, s, 1); }
        if (pickRing.visible) pickRing.material.opacity = .7 + Math.sin(t * 4) * .25;
      }
      renderer.render(scene, camera);
      placeLabels(W, H);
      if (running) raf = requestAnimationFrame(frame);
    }
    function start() { if (running) return; running = true; last = 0; raf = requestAnimationFrame(frame); }
    function stop() { running = false; cancelAnimationFrame(raf); }
    applyCam();

    return {
      start, stop, focusZone, overview,
      select(label) { const p = places.find((x) => x.label === label); if (p) select(p, false); },
      clear() { selected = null; pickRing.visible = false; },
      places
    };
  }

  window.Venue3D = { load, mount, supported: webglOK };
})();
