/* =========================================================================
   FX — live fire and steam.
   With a photo: the photo is a normal <img> underneath and the canvas is a
   transparent overlay that only draws embers / steam wisps (cheap: small
   sprites, cleared each frame, never redraws the photo).
   Without a photo: falls back to a fully drawn kitchen scene.
   Runs only while visible, caps pixel ratio, uses pre-blurred sprites.
   ========================================================================= */
window.FX = (function () {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function sprite(size, stops) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d'), gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops.forEach(([o, col]) => gr.addColorStop(o, col));
    g.fillStyle = gr; g.fillRect(0, 0, size, size);
    return c;
  }
  const S = {
    core: sprite(128, [[0, 'rgba(255,244,210,.95)'], [0.3, 'rgba(255,190,80,.7)'], [1, 'rgba(255,110,10,0)']]),
    mid: sprite(128, [[0, 'rgba(255,190,70,.8)'], [0.4, 'rgba(255,110,20,.45)'], [1, 'rgba(220,40,0,0)']]),
    tip: sprite(128, [[0, 'rgba(255,90,20,.55)'], [0.5, 'rgba(170,20,0,.25)'], [1, 'rgba(90,0,0,0)']]),
    ember: sprite(16, [[0, 'rgba(255,240,180,1)'], [0.5, 'rgba(255,160,40,.6)'], [1, 'rgba(255,90,0,0)']]),
    steam: sprite(64, [[0, 'rgba(255,255,255,.55)'], [0.5, 'rgba(255,250,240,.22)'], [1, 'rgba(255,255,255,0)']])
  };

  class Loop {
    constructor(canvas, opt) {
      this.c = canvas; this.ctx = canvas.getContext('2d'); this.running = false; this.time = 0;
      this.opt = opt; this.overlay = !!opt.overlay; this.p = []; this.e = [];
      this.resize();
      new ResizeObserver(() => this.resize()).observe(canvas);
      new IntersectionObserver(([e]) => (e.isIntersecting ? this.start() : this.stop()), { rootMargin: '80px' }).observe(canvas);
    }
    resize() {
      const r = this.c.getBoundingClientRect();
      // overlays are soft particles: low resolution is invisible and much cheaper
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5) * (this.opt.res || 1);
      this.w = Math.max(1, r.width); this.h = Math.max(1, r.height);
      this.c.width = Math.max(1, (this.w * dpr) | 0); this.c.height = Math.max(1, (this.h * dpr) | 0);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.bg = this.overlay ? null : this.paintBg();
      if (!this.running) { for (let i = 0; i < 60; i++) this.frame(1 / 30); }
    }
    start() {
      if (this.running) return;
      if (reduce) { this.frame(1 / 30); return; }
      this.running = true; let last = performance.now();
      const tick = (t) => {
        if (!this.running) return;
        const dt = Math.min(0.05, (t - last) / 1000); last = t;
        this.frame(dt);
        this.raf = requestAnimationFrame(tick);
      };
      this.raf = requestAnimationFrame(tick);
    }
    stop() { this.running = false; cancelAnimationFrame(this.raf); }
    offscreen(paint) {
      const c = document.createElement('canvas'); const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      c.width = (this.w * dpr) | 0; c.height = (this.h * dpr) | 0;
      const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); paint(g, this.w, this.h); return c;
    }
    step(list, dt, each) { // update + compact a particle list in place
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i]; p.life += dt;
        if (p.life > p.max) { list[i] = list[list.length - 1]; list.pop(); continue; }
        each(p, i);
      }
    }
  }

  /* ---------------- FIRE ---------------- */
  class Fire extends Loop {
    constructor(canvas, opt = {}) { super(canvas, Object.assign({ x: 0.58, y: 0.72, spread: 0.16, kitchen: true }, opt)); }
    paintBg() {
      const o = this.opt;
      return this.offscreen((g, w, h) => {
        const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1c120c'); gr.addColorStop(1, '#070403');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        if (o.kitchen) {
          g.strokeStyle = 'rgba(255,220,170,.06)'; g.lineWidth = 1;
          const t = Math.max(26, w / 34);
          for (let y = 0; y < h * 0.7; y += t) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
          for (let x = 0; x < w; x += t * 1.6) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h * 0.7); g.stroke(); }
        }
        const cy = h * (o.y + 0.07);
        const cg = g.createLinearGradient(0, cy, 0, h); cg.addColorStop(0, '#3a3430'); cg.addColorStop(0.08, '#181513'); cg.addColorStop(1, '#050404');
        g.fillStyle = cg; g.fillRect(0, cy, w, h - cy);
        const gl = g.createRadialGradient(w * o.x, h * o.y, 0, w * o.x, h * o.y, Math.max(w, h) * 0.55);
        gl.addColorStop(0, 'rgba(255,140,40,.35)'); gl.addColorStop(1, 'rgba(255,90,0,0)');
        g.fillStyle = gl; g.fillRect(0, 0, w, h);
      });
    }
    frame(dt) {
      const { ctx: g, w, h } = this, o = this.opt;
      this.time += dt;
      const t = this.time, scale = Math.min(w, h * 1.4) / 700;
      const burst = 0.55 + 0.45 * Math.max(0, Math.sin(t * 1.3));
      if (this.overlay) { // photo underneath: embers only
        const [gx, gy] = o.glow || [o.x, o.y], fx = w * gx, fy = h * gy;
        g.clearRect(0, 0, w, h);
        if (this.e.length < 70 && Math.random() < 0.8) this.e.push({ x: fx + (Math.random() - 0.5) * w * 0.18, y: fy + Math.random() * h * 0.12, vx: (Math.random() - 0.5) * 70 * scale, vy: -(90 + Math.random() * 200) * scale, life: 0, max: 1.6 + Math.random() * 1.8, s: 5 + Math.random() * 6 });
      } else {
        const bx = w * o.x, by = h * o.y;
        const n = Math.min(6, Math.round(160 * burst * dt + Math.random()));
        for (let i = 0; i < n && this.p.length < 160; i++) {
          this.p.push({ x: bx + (Math.random() - 0.5) * w * o.spread, y: by, vx: (Math.random() - 0.5) * 40 * scale, vy: -(140 + Math.random() * 260) * scale * burst, life: 0, max: 0.45 + Math.random() * 0.6, s: (50 + Math.random() * 70) * scale });
        }
        if (this.e.length < 60 && Math.random() < 0.6) this.e.push({ x: bx + (Math.random() - 0.5) * w * o.spread * 1.4, y: by, vx: (Math.random() - 0.5) * 80 * scale, vy: -(120 + Math.random() * 240) * scale, life: 0, max: 1.4 + Math.random() * 1.6, s: 8 });
        g.globalCompositeOperation = 'source-over';
        g.drawImage(this.bg, 0, 0, w, h);
        g.globalCompositeOperation = 'lighter';
        this.step(this.p, dt, (p) => {
          const k = p.life / p.max;
          p.vx += Math.sin(t * 4 + p.y * 0.03) * 60 * dt * scale - (p.x - bx) * 0.9 * dt;
          p.x += p.vx * dt; p.y += p.vy * dt;
          const s = p.s * (1 - k * 0.55);
          g.globalAlpha = (1 - k) * (k < 0.22 ? 0.32 : 0.42);
          g.drawImage(k < 0.22 ? S.core : k < 0.6 ? S.mid : S.tip, p.x - s / 2, p.y - s / 2, s, s);
        });
      }
      g.globalCompositeOperation = 'lighter';
      this.step(this.e, dt, (p, i) => {
        p.vx += Math.sin(t * 3 + i) * 34 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        g.globalAlpha = 1 - p.life / p.max;
        g.drawImage(S.ember, p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
      });
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
  }

  /* ---------------- STEAM ---------------- */
  class Steam extends Loop {
    constructor(canvas, opt = {}) { super(canvas, Object.assign({ x: 0.62, y: 0.7 }, opt)); }
    paintBg() {
      const o = this.opt;
      return this.offscreen((g, w, h) => {
        const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a2018'); gr.addColorStop(1, '#0c0806');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        const sx = w * o.x, sr = Math.min(w, h) * 0.24;
        for (let k = 0; k < 3; k++) {
          const yy = h * o.y - k * sr * 0.32 + sr * 0.2;
          const bg2 = g.createLinearGradient(sx - sr, 0, sx + sr, 0);
          bg2.addColorStop(0, '#6a4420'); bg2.addColorStop(0.4, '#d8a866'); bg2.addColorStop(1, '#5a3814');
          g.fillStyle = bg2; g.fillRect(sx - sr, yy - sr * 0.3, sr * 2, sr * 0.3);
          g.beginPath(); g.ellipse(sx, yy, sr, sr * 0.22, 0, 0, Math.PI); g.fill();
        }
      });
    }
    frame(dt) {
      const { ctx: g, w, h } = this, o = this.opt;
      this.time += dt;
      const scale = Math.min(w, h * 1.4) / 700, sx = w * o.x, sy = h * o.y, sr = Math.min(w, h) * 0.24;
      if (this.p.length < 45 && Math.random() < 0.5) this.p.push({ x: sx + (Math.random() - 0.5) * sr * 1.6, y: sy, vy: -(30 + Math.random() * 50) * scale, ph: Math.random() * 6, life: 0, max: 3 + Math.random() * 2, s: (60 + Math.random() * 50) * scale });
      if (this.overlay) g.clearRect(0, 0, w, h); else g.drawImage(this.bg, 0, 0, w, h);
      this.step(this.p, dt, (p) => {
        const k = p.life / p.max;
        p.y += p.vy * dt; p.x += Math.sin(this.time * 0.8 + p.ph) * 22 * dt * scale + 6 * dt * scale;
        const s = p.s * (1 + k * 2.2);
        g.globalAlpha = Math.sin(Math.PI * k) * 0.16;
        g.drawImage(S.steam, p.x - s / 2, p.y - s / 2, s, s);
      });
      g.globalAlpha = 1;
    }
  }

  return { Fire, Steam };
})();
