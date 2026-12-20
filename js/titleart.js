// The title screen's backdrop, drawn in code: Lanternhold at dusk under the mountains, snow falling,
// the Quiet's fog drifting down from the north, a mast sending its silent rings, and a slow line of
// the Hushed half-seen in the fog. Decoration only (aria-hidden): the menu says everything.
// start(canvas, {motion}) draws it, moving unless motion is false; stop() clears it.
(function (root) {
  'use strict';

  let canvas = null, ctx = null, back = null, raf = 0, moving = false, w = 0, h = 0, scale = 1, flakes = [], t0 = 0;

  // Seeded numbers, so the mountains are the same every time.
  function rng(seed) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // A ridge line across the width: a few octaves of smoothed random heights.
  function ridge(r, n, rough) {
    const pts = [];
    const a = Array.from({ length: n + 3 }, () => r()), b = Array.from({ length: n * 3 + 3 }, () => r());
    const smooth = (arr, x) => { const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f); return arr[i] + (arr[i + 1] - arr[i]) * s; };
    // Ridged: folding the noise at its middle gives sharp peaks and soft valleys.
    for (let i = 0; i <= 200; i++) { const x = i / 200, big = 1 - Math.abs(smooth(a, x * n) * 2 - 1); pts.push(big * big * 0.8 + smooth(b, x * n * 3) * rough); }
    return pts;
  }

  // Where Lanternhold stands, as a fraction of the window.
  const SITE = { x: 0.7, y: 0.74 };

  // The parts that never move, drawn once per size into `back`.
  function paintBack() {
    back = document.createElement('canvas'); back.width = w; back.height = h;
    const g = back.getContext('2d'), r = rng(1952);
    // Sky: night above, a cold dusk at the horizon, a last warm glow to the west.
    const sky = g.createLinearGradient(0, 0, 0, h * 0.75);
    sky.addColorStop(0, '#070b12'); sky.addColorStop(0.55, '#141c28'); sky.addColorStop(1, '#3a4452');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    const glow = g.createRadialGradient(w * 0.15, h * 0.7, 0, w * 0.15, h * 0.7, w * 0.5);
    glow.addColorStop(0, 'rgba(160,110,80,0.28)'); glow.addColorStop(1, 'rgba(160,110,80,0)');
    g.fillStyle = glow; g.fillRect(0, 0, w, h);
    // Stars, faint, only high up.
    for (let i = 0; i < 140; i++) { g.fillStyle = `rgba(220,230,255,${0.15 + r() * 0.5})`; g.fillRect(r() * w, r() * h * 0.45, scale * (r() < 0.1 ? 1.6 : 1), scale * (r() < 0.1 ? 1.6 : 1)); }
    // Three ranges of mountains, far to near, each with snow along its crest.
    const ranges = [
      { base: 0.56, height: 0.3, top: '#5d6878', col: '#252d39', snow: 'rgba(210,220,235,0.45)', n: 5, rough: 0.25 },
      { base: 0.64, height: 0.24, top: '#465160', col: '#19202a', snow: 'rgba(215,224,236,0.35)', n: 7, rough: 0.3 },
      { base: 0.72, height: 0.14, top: '#2c3440', col: '#11161d', snow: 'rgba(220,228,238,0.25)', n: 9, rough: 0.35 },
    ];
    for (const m of ranges) {
      const pts = ridge(r, m.n, m.rough), y = i => h * (m.base - pts[i] * m.height);
      g.beginPath(); g.moveTo(0, h);
      pts.forEach((_, i) => g.lineTo(i / 200 * w, y(i)));
      g.lineTo(w, h); g.closePath();
      const face = g.createLinearGradient(0, h * (m.base - m.height), 0, h * m.base);
      face.addColorStop(0, m.top); face.addColorStop(1, m.col);
      g.fillStyle = face; g.fill();
      g.beginPath(); pts.forEach((_, i) => { const x = i / 200 * w; i ? g.lineTo(x, y(i)) : g.moveTo(x, y(i)); });
      g.strokeStyle = m.snow; g.lineWidth = 2 * scale; g.stroke();
    }
    // The snowfield, and a low rise for Lanternhold.
    const snow = g.createLinearGradient(0, h * 0.7, 0, h);
    snow.addColorStop(0, '#5d6a79'); snow.addColorStop(1, '#a9b6c4');
    g.beginPath(); g.moveTo(0, h * 0.78);
    g.bezierCurveTo(w * 0.35, h * 0.74, w * 0.55, h * 0.76, w * SITE.x, h * (SITE.y + 0.005));
    g.bezierCurveTo(w * 0.85, h * 0.73, w * 0.95, h * 0.77, w, h * 0.76);
    g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.fillStyle = snow; g.fill();
    // Pines along the edge of the snow.
    for (let i = 0; i < 70; i++) {
      const x = r() * w, y = h * (0.765 + r() * 0.02), s = (6 + r() * 12) * scale;
      if (Math.abs(x - w * SITE.x) < w * 0.09) continue;
      g.beginPath(); g.moveTo(x, y - s * 2.4); g.lineTo(x + s * 0.6, y); g.lineTo(x - s * 0.6, y); g.closePath();
      g.fillStyle = '#0d1218'; g.fill();
    }
    // Lanternhold: a long, low block with a tower, dark against the snow. Windows are drawn live.
    const sx = w * SITE.x, sy = h * SITE.y, u = Math.min(w, h * 1.6) / 100;
    g.fillStyle = '#0a0e13';
    g.fillRect(sx - 9 * u, sy - 3.2 * u, 18 * u, 3.4 * u);
    g.fillRect(sx - 3 * u, sy - 6.5 * u, 4.5 * u, 6.7 * u);
    g.fillRect(sx + 5 * u, sy - 4.2 * u, 3 * u, 4.4 * u);
    // The mast beside it.
    const mx = sx + 12 * u;
    g.strokeStyle = '#0a0e13'; g.lineWidth = Math.max(1, 0.35 * u);
    g.beginPath(); g.moveTo(mx - 1 * u, sy + 0.2 * u); g.lineTo(mx, sy - 17 * u); g.lineTo(mx + 1 * u, sy + 0.2 * u); g.stroke();
    for (let k = 1; k < 6; k++) { const yy = sy - k * 3 * u, half = (1 - k / 6) * 1 * u; g.beginPath(); g.moveTo(mx - half, yy); g.lineTo(mx + half, yy); g.stroke(); }
  }

  function resize() {
    scale = Math.min(1.5, window.devicePixelRatio || 1);
    w = Math.round(canvas.clientWidth * scale); h = Math.round(canvas.clientHeight * scale);
    if (!w || !h) return false;
    canvas.width = w; canvas.height = h;
    paintBack();
    const r = rng(7);
    flakes = Array.from({ length: Math.round(Math.min(260, w * h / 9000)) }, () => ({ x: r(), y: r(), z: 0.3 + r() * 0.7, sway: r() * 6.28 }));
    return true;
  }

  function frame(now) {
    const t = (now - t0) / 1000;
    ctx.drawImage(back, 0, 0);
    const sx = w * SITE.x, sy = h * SITE.y, u = Math.min(w, h * 1.6) / 100, mx = sx + 12 * u, my = sy - 17 * u;
    // Windows: a warm row, one of them flickering.
    for (let i = 0; i < 7; i++) {
      const lit = i !== 2 && i !== 5, f = i === 4 ? 0.65 + 0.35 * Math.sin(t * 7.3) * Math.sin(t * 2.1) : 1;
      if (!lit) continue;
      ctx.fillStyle = `rgba(255,196,110,${0.85 * f})`;
      ctx.fillRect(sx - 8 * u + i * 2.3 * u, sy - 2.2 * u, 0.9 * u, 0.9 * u);
    }
    ctx.fillStyle = 'rgba(255,196,110,0.9)'; ctx.fillRect(sx - 1.4 * u, sy - 5.4 * u, 0.8 * u, 0.9 * u);
    // The mast's lamp, and every few seconds a silent ring going out from it.
    const blink = (t % 2) < 0.9 ? 1 : 0.25;
    const lamp = ctx.createRadialGradient(mx, my, 0, mx, my, 2.2 * u);
    lamp.addColorStop(0, `rgba(255,70,50,${0.95 * blink})`); lamp.addColorStop(1, 'rgba(255,70,50,0)');
    ctx.fillStyle = lamp; ctx.fillRect(mx - 3 * u, my - 3 * u, 6 * u, 6 * u);
    for (let k = 0; k < 3; k++) {
      const p = ((t + k * 2.2) % 6.6) / 6.6;
      ctx.beginPath(); ctx.arc(mx, my, p * 40 * u, Math.PI * 1.05, Math.PI * 1.95);
      ctx.strokeStyle = `rgba(255,120,100,${0.35 * (1 - p)})`; ctx.lineWidth = Math.max(1, 0.25 * u); ctx.stroke();
    }
    // The Hushed: a slow line of grey figures walking south through the fog, fading in and out.
    for (let i = 0; i < 9; i++) {
      const p = ((t * 0.008 + i * 0.11) % 1), x = w * (0.3 + p * 0.32), y = h * (0.815 + 0.006 * Math.sin(i * 2.1)), s = 2.2 * u * (0.85 + 0.15 * Math.sin(i));
      const a = 0.75 * Math.sin(p * Math.PI) * (0.6 + 0.4 * Math.sin(t * 0.3 + i));
      ctx.fillStyle = `rgba(48,54,64,${a})`;
      ctx.fillRect(x - 0.16 * s, y - 1.6 * s, 0.32 * s, 1.25 * s);
      ctx.beginPath(); ctx.arc(x, y - 1.75 * s, 0.17 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(x - 0.13 * s, y - 0.4 * s, 0.1 * s, 0.4 * s); ctx.fillRect(x + 0.03 * s, y - 0.4 * s, 0.1 * s, 0.4 * s);
    }
    // The Quiet: soft bands of fog drifting down the valley.
    for (let i = 0; i < 4; i++) {
      const y = h * (0.62 + i * 0.045), drift = ((t * (6 + i * 3) * scale) % (w * 1.6)) - w * 0.3, fw = w * (0.5 + i * 0.12);
      const fog = ctx.createRadialGradient(drift, y, 0, drift, y, fw / 2);
      fog.addColorStop(0, `rgba(170,180,192,${0.16 - i * 0.02})`); fog.addColorStop(1, 'rgba(170,180,192,0)');
      ctx.save(); ctx.translate(drift, y); ctx.scale(1, 0.18); ctx.translate(-drift, -y);
      ctx.fillStyle = fog; ctx.fillRect(drift - fw / 2, y - fw / 2, fw, fw); ctx.restore();
    }
    // Snow, nearer flakes bigger and faster.
    ctx.fillStyle = 'rgba(235,240,248,0.8)';
    for (const f of flakes) {
      const y = ((f.y + t * 0.03 * f.z) % 1) * h, x = ((f.x + Math.sin(t * 0.5 + f.sway) * 0.004 + t * 0.004 * f.z) % 1) * w;
      const s = (0.6 + f.z * 1.6) * scale;
      ctx.globalAlpha = 0.25 + f.z * 0.6; ctx.fillRect(x, y, s, s);
    }
    ctx.globalAlpha = 1;
    // Keep the menu side readable: darker to the left, and a soft vignette.
    const shade = ctx.createLinearGradient(0, 0, w * 0.6, 0);
    shade.addColorStop(0, 'rgba(7,10,16,0.82)'); shade.addColorStop(1, 'rgba(7,10,16,0)');
    ctx.fillStyle = shade; ctx.fillRect(0, 0, w, h);
    const vig = ctx.createRadialGradient(w * 0.6, h * 0.55, Math.min(w, h) * 0.3, w * 0.6, h * 0.55, Math.max(w, h) * 0.8);
    vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = vig; ctx.fillRect(0, 0, w, h);
    if (moving && !document.hidden) raf = requestAnimationFrame(frame);
  }

  function onResize() { if (canvas && resize()) { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); } }
  function onVisible() { if (canvas && moving && !document.hidden) { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); } }

  function start(el, { motion = true } = {}) {
    const fresh = canvas !== el;
    canvas = el; ctx = el.getContext('2d'); moving = motion;
    if (fresh) { t0 = performance.now() - 12000; window.addEventListener('resize', onResize); document.addEventListener('visibilitychange', onVisible); }
    if (!resize()) return;
    cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }
  function stop() {
    cancelAnimationFrame(raf); raf = 0;
    if (!canvas) return;
    window.removeEventListener('resize', onResize); document.removeEventListener('visibilitychange', onVisible);
    canvas = null;
  }

  root.TitleArt = { start, stop };
})(typeof self !== 'undefined' ? self : this);
