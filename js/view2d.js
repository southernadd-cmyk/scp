// The 2D stand-in for the landscape. It's used until the Unity renderer exists, and stays as the
// fallback for machines that can't run WebGL. The picture and the spoken description come from the
// same generated features, so they always agree.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.View2D = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const FACINGS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];

  // Small seeded random numbers (mulberry32).
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // What lies in one direction: a far ridge, a few hills, some forest and maybe a mast.
  // dist is in squares (1 to 6); x is -1 (left edge) to 1 (right edge).
  function features(seed, facing) {
    const r = rng(seed * 8 + facing + 1);
    const out = [];
    out.push({ kind: 'mountains', dist: 6, x: 0, height: 0.5 + r() * 0.5 });
    const hills = 1 + Math.floor(r() * 3);
    for (let i = 0; i < hills; i++) out.push({ kind: 'fell', dist: 3 + Math.floor(r() * 3), x: r() * 2 - 1, height: 0.4 + r() * 0.6 });
    const woods = Math.floor(r() * 4);
    for (let i = 0; i < woods; i++) out.push({ kind: 'forest', dist: 1 + Math.floor(r() * 4), x: r() * 2 - 1, height: 0.6 + r() * 0.4 });
    if (r() < 0.35) out.push({ kind: 'mast', dist: 2 + Math.floor(r() * 4), x: r() * 1.6 - 0.8, height: 1 });
    return out.sort((a, b) => b.dist - a.dist);
  }

  const NAMES = { mountains: 'mountains', fell: 'low fells', forest: 'pine forest', mast: 'a relay mast' };
  const NEAR = ['', 'just ahead', 'close by', 'a little way off', 'some way off', 'far off', 'on the horizon'];

  // One sentence for the speech and the text line. Nearest first, at most three things.
  function describe(seed, facing) {
    const list = features(seed, facing).slice().sort((a, b) => a.dist - b.dist || Math.abs(a.x) - Math.abs(b.x));
    const seen = new Set(), parts = [];
    for (const f of list) {
      if (seen.has(f.kind)) continue;
      seen.add(f.kind);
      parts.push(NAMES[f.kind] + ' ' + NEAR[f.dist]);
      if (parts.length === 3) break;
    }
    const sentence = parts.length ? parts[0][0].toUpperCase() + parts[0].slice(1) + (parts.length > 1 ? '; ' + parts.slice(1).join('; ') : '') + '.' : 'Open moor.';
    return 'Facing ' + FACINGS[facing] + '. ' + sentence;
  }

  // hour: 0 (dawn) to 8 (dusk). quiet: 0 to 1, how thick the grey veil is.
  function draw(canvas, { seed, facing, hour, quiet, contrast }) {
    const ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width, h = canvas.height, horizon = Math.round(h * 0.55);
    const light = Math.sin(Math.PI * Math.min(1, Math.max(0, hour / 8)));
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    if (contrast) { sky.addColorStop(0, '#000'); sky.addColorStop(1, '#000'); }
    else {
      sky.addColorStop(0, `hsl(215, 45%, ${10 + light * 30}%)`);
      sky.addColorStop(1, `hsl(${25 + light * 180}, 35%, ${22 + light * 45}%)`);
    }
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, horizon);
    ctx.fillStyle = contrast ? '#000' : `hsl(210, 12%, ${30 + light * 45}%)`;
    ctx.fillRect(0, horizon, w, h - horizon);

    const line = contrast ? '#fff' : null;
    for (const f of features(seed, facing)) {
      const scale = 1 / f.dist;
      const base = horizon + (h - horizon) * (1 - Math.min(1, f.dist / 6)) * 0.85;
      const cx = w / 2 + f.x * w * 0.48;
      const fade = 1 - f.dist / 8;
      if (f.kind === 'mountains') {
        const r = rng(seed * 31 + facing);
        ctx.beginPath(); ctx.moveTo(0, horizon);
        for (let x = 0; x <= w; x += w / 12) ctx.lineTo(x, horizon - h * 0.12 * f.height * (0.4 + r() * 0.6));
        ctx.lineTo(w, horizon); ctx.closePath();
        ctx.fillStyle = contrast ? '#000' : `hsl(215, 15%, ${45 + light * 30}%)`;
        ctx.fill(); if (line) { ctx.strokeStyle = line; ctx.lineWidth = 2; ctx.stroke(); }
      } else if (f.kind === 'fell') {
        const rw = w * 0.35 * scale * 2, rh = h * 0.18 * scale * f.height * 2;
        ctx.beginPath(); ctx.ellipse(cx, base, rw, rh, 0, Math.PI, 0); ctx.closePath();
        ctx.fillStyle = contrast ? '#000' : `hsla(200, 10%, ${55 + light * 30}%, ${fade})`;
        ctx.fill(); if (line) { ctx.strokeStyle = line; ctx.lineWidth = 2; ctx.stroke(); }
      } else if (f.kind === 'forest') {
        const trees = 7, tw = w * 0.05 * scale * 1.6, th = h * 0.28 * scale * f.height;
        for (let i = 0; i < trees; i++) {
          const tx = cx + (i - trees / 2) * tw * 0.7;
          ctx.beginPath(); ctx.moveTo(tx, base - th); ctx.lineTo(tx + tw / 2, base); ctx.lineTo(tx - tw / 2, base); ctx.closePath();
          ctx.fillStyle = contrast ? '#000' : `hsla(160, 25%, ${12 + light * 15}%, ${0.5 + fade / 2})`;
          ctx.fill(); if (line) { ctx.strokeStyle = line; ctx.lineWidth = 1.5; ctx.stroke(); }
        }
      } else if (f.kind === 'mast') {
        const mh = h * 0.5 * scale;
        ctx.strokeStyle = contrast ? '#fff' : `hsla(0, 0%, ${15 + light * 10}%, ${fade})`;
        ctx.lineWidth = Math.max(1.5, 4 * scale);
        ctx.beginPath(); ctx.moveTo(cx, base); ctx.lineTo(cx, base - mh);
        ctx.moveTo(cx - mh * 0.12, base); ctx.lineTo(cx, base - mh * 0.7); ctx.lineTo(cx + mh * 0.12, base);
        ctx.stroke();
      }
    }
    // The Quiet: a grey veil, thicker where it's stronger. In high contrast it's left out of the
    // picture; its strength is always written in words as well.
    if (!contrast && quiet > 0) {
      const veil = ctx.createLinearGradient(0, 0, 0, h);
      veil.addColorStop(0, `rgba(190, 195, 200, ${0.15 * quiet})`);
      veil.addColorStop(0.55, `rgba(190, 195, 200, ${0.55 * quiet})`);
      veil.addColorStop(1, `rgba(190, 195, 200, ${0.25 * quiet})`);
      ctx.fillStyle = veil; ctx.fillRect(0, 0, w, h);
    }
  }

  return { FACINGS, features, describe, draw };
});
