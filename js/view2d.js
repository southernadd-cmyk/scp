// The 2D stand-in for the landscape. It's used until the Unity renderer exists, and stays as the
// fallback for machines that can't run WebGL. It draws the same features the words describe
// (ReachWords.viewFeatures), so the picture and the speech always agree.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.View2D = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // features: [{kind, dist, x}] far to near. hour: 0 (dawn) to 8 (dusk). quiet: 0 to 1.
  function draw(canvas, { features, hour, quiet, contrast }) {
    const ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width, h = canvas.height, horizon = Math.round(h * 0.5);
    // Daylight: already light at dawn, brightest at midday, dimming towards dusk.
    // The same curve as unity/Assets/Scripts/Landscape.cs.
    const t = Math.min(1, Math.max(0, hour / 8)), arc = Math.sin(Math.PI * t);
    const light = t <= 0.5 ? 0.55 + 0.45 * arc : 0.3 + 0.7 * arc;
    const ink = contrast ? '#fff' : null;
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    if (contrast) { sky.addColorStop(0, '#000'); sky.addColorStop(1, '#000'); }
    else {
      sky.addColorStop(0, `hsl(215, 45%, ${10 + light * 30}%)`);
      // Warm near the horizon at dawn and dusk, pale blue at midday.
      sky.addColorStop(1, `hsl(${200 - (1 - arc) * 175}, ${30 + (1 - arc) * 25}%, ${22 + light * 45}%)`);
    }
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, horizon);
    ctx.fillStyle = contrast ? '#000' : `hsl(210, 12%, ${32 + light * 45}%)`;
    ctx.fillRect(0, horizon, w, h - horizon);
    if (ink) { ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, horizon); ctx.lineTo(w, horizon); ctx.stroke(); }

    const fill = (light0, light1, sat = 10, hue = 210, a = 1) => contrast ? '#000' : `hsla(${hue}, ${sat}%, ${light0 + light * light1}%, ${a})`;
    const finish = () => { ctx.fill(); if (ink) { ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke(); } };

    for (const f of features) {
      // Nearer things sit lower and larger; the horizon is fixed.
      const s = 1 / f.dist;
      const base = horizon + (h - horizon) * 0.9 * s;
      const cx = w / 2 + f.x * w * 0.5;
      const size = h * 0.55 * s;
      const fade = Math.max(0.35, 1 - f.dist / 9);
      ctx.beginPath();
      switch (f.kind) {
        case 'mountain':
          ctx.moveTo(cx - size * 0.9, base); ctx.lineTo(cx - size * 0.1, base - size * 0.95); ctx.lineTo(cx + size * 0.15, base - size * 0.8); ctx.lineTo(cx + size * 0.9, base); ctx.closePath();
          ctx.fillStyle = fill(40, 35, 12, 215, fade); finish();
          if (!contrast) { ctx.beginPath(); ctx.moveTo(cx - size * 0.3, base - size * 0.6); ctx.lineTo(cx - size * 0.1, base - size * 0.95); ctx.lineTo(cx + size * 0.15, base - size * 0.8); ctx.lineTo(cx + size * 0.25, base - size * 0.6); ctx.closePath(); ctx.fillStyle = `rgba(245,248,250,${fade})`; ctx.fill(); }
          break;
        case 'fell':
          ctx.ellipse(cx, base, size * 0.9, size * 0.3, 0, Math.PI, 0); ctx.closePath();
          ctx.fillStyle = fill(48, 35, 10, 200, fade); finish();
          break;
        case 'forest':
          for (let i = -2; i <= 2; i++) {
            const tx = cx + i * size * 0.22, th = size * (0.55 + ((i * 7 + 3) % 3) * 0.08);
            ctx.beginPath(); ctx.moveTo(tx, base - th); ctx.lineTo(tx + size * 0.12, base); ctx.lineTo(tx - size * 0.12, base); ctx.closePath();
            ctx.fillStyle = fill(12, 14, 25, 160, Math.min(1, fade + 0.2)); finish();
          }
          break;
        case 'lake':
          ctx.ellipse(cx, base, size * 0.8, size * 0.08, 0, 0, Math.PI * 2);
          ctx.fillStyle = contrast ? '#000' : `rgba(215, 232, 240, ${fade})`; finish();
          break;
        case 'perimeter':
          ctx.rect(cx - size * 0.8, base - size * 0.25, size * 1.6, size * 0.25);
          ctx.fillStyle = contrast ? '#000' : 'rgba(40,40,40,0.4)'; finish();
          break;
        case 'site': case 'dam':
          ctx.rect(cx - size * 0.45, base - size * 0.4, size * 0.9, size * 0.4);
          ctx.fillStyle = fill(22, 20, 8, 220); finish();
          ctx.beginPath(); ctx.rect(cx - size * 0.1, base - size * 0.65, size * 0.2, size * 0.25); ctx.fillStyle = fill(22, 20, 8, 220); finish();
          break;
        case 'warehouse':
          // The endless store: a long flat block, a pale sign band and a lit glass front.
          ctx.rect(cx - size * 0.42, base - size * 0.3, size * 0.84, size * 0.3);
          ctx.fillStyle = fill(30, 20, 6, 220); finish();
          ctx.beginPath(); ctx.rect(cx - size * 0.22, base - size * 0.26, size * 0.44, size * 0.05);
          ctx.fillStyle = contrast ? '#fff' : `rgba(235,235,228,${fade})`; ctx.fill();
          ctx.beginPath(); ctx.rect(cx - size * 0.12, base - size * 0.13, size * 0.24, size * 0.13);
          ctx.fillStyle = contrast ? '#fff' : `rgba(255,200,120,${fade})`; ctx.fill();
          break;
        case 'outpost': case 'depot': case 'sanatorium': case 'observatory':
          ctx.rect(cx - size * 0.25, base - size * 0.25, size * 0.5, size * 0.25);
          ctx.fillStyle = fill(26, 22, 8, 220); finish();
          ctx.beginPath(); ctx.moveTo(cx - size * 0.3, base - size * 0.25); ctx.lineTo(cx, base - size * 0.4); ctx.lineTo(cx + size * 0.3, base - size * 0.25); ctx.closePath(); ctx.fillStyle = fill(18, 18, 8, 220); finish();
          break;
        case 'village': case 'chapel':
          for (const dx of [-0.3, 0, 0.3]) { ctx.beginPath(); ctx.rect(cx + dx * size - size * 0.1, base - size * 0.18, size * 0.2, size * 0.18); ctx.fillStyle = fill(28, 22, 10, 30); finish(); }
          if (f.kind === 'chapel') { ctx.beginPath(); ctx.rect(cx - size * 0.04, base - size * 0.45, size * 0.08, size * 0.3); ctx.fillStyle = fill(28, 22, 10, 30); finish(); }
          break;
        case 'mast': case 'tower': {
          const mh = size * (f.kind === 'mast' ? 1.1 : 0.7);
          ctx.strokeStyle = contrast ? '#fff' : `hsla(0, 0%, ${15 + light * 10}%, ${fade})`;
          ctx.lineWidth = Math.max(1.5, 5 * s);
          ctx.moveTo(cx - mh * 0.1, base); ctx.lineTo(cx, base - mh); ctx.lineTo(cx + mh * 0.1, base);
          if (f.kind === 'tower') { ctx.moveTo(cx - mh * 0.12, base - mh); ctx.lineTo(cx + mh * 0.12, base - mh); }
          ctx.stroke();
          break;
        }
        case 'stones':
          for (const dx of [-0.25, -0.08, 0.1, 0.27]) { ctx.beginPath(); ctx.rect(cx + dx * size, base - size * 0.2, size * 0.07, size * 0.2); ctx.fillStyle = fill(30, 25, 5, 40); finish(); }
          break;
        // The anomalies are presences: a silhouette you'd know, never detail or harm.
        // The same shapes as unity/Assets/Scripts/Landscape.cs. u is one unit of height.
        case 'scp173': {
          // Hunched concrete, a little old paint.
          const u = size * 0.15;
          ctx.moveTo(cx - u * 0.42, base); ctx.lineTo(cx - u * 0.3, base - u * 1.6); ctx.lineTo(cx + u * 0.3, base - u * 1.6); ctx.lineTo(cx + u * 0.42, base); ctx.closePath();
          ctx.moveTo(cx + u * 0.3, base - u * 1.95); ctx.arc(cx, base - u * 1.95, u * 0.3, 0, Math.PI * 2);
          ctx.rect(cx - u * 0.48, base - u * 1.45, u * 0.12, u * 0.9); ctx.rect(cx + u * 0.36, base - u * 1.45, u * 0.12, u * 0.9);
          ctx.fillStyle = contrast ? '#000' : 'rgb(150,140,120)'; finish();
          if (!contrast) {
            ctx.fillStyle = 'rgb(125,40,25)'; ctx.fillRect(cx - u * 0.05, base - u * 2.05, u * 0.2, u * 0.22);
            ctx.fillStyle = 'rgb(55,115,65)'; ctx.fillRect(cx - u * 0.3, base - u * 0.95, u * 0.5, u * 0.08);
          }
          break;
        }
        case 'scp096': {
          // Very tall, starved-thin and hunched; arms that hang past its knees.
          const u = size * 0.15;
          const limb = (x0, y0, x1, y1, w0, w1) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
            ctx.moveTo(x0 + nx * w0, y0 + ny * w0); ctx.lineTo(x1 + nx * w1, y1 + ny * w1); ctx.lineTo(x1 - nx * w1, y1 - ny * w1); ctx.lineTo(x0 - nx * w0, y0 - ny * w0); ctx.closePath(); };
          const X = x => cx + x * u, Y = y => base - y * u;
          for (const sd of [-1, 1]) {
            limb(X(0.11 * sd), Y(0), X(0.1 * sd), Y(1.3), u * 0.06, u * 0.08);
            limb(X(0.27 * sd), Y(2.17), X(0.33 * sd), Y(1.3), u * 0.05, u * 0.045);
            limb(X(0.33 * sd), Y(1.3), X(0.39 * sd), Y(0.1), u * 0.045, u * 0.025);
          }
          limb(X(0), Y(1.3), X(0.02), Y(2.22), u * 0.08, u * 0.17);
          limb(X(-0.28), Y(2.17), X(0.28), Y(2.17), u * 0.07, u * 0.07);
          ctx.moveTo(X(0.14), Y(2.5)); ctx.ellipse(X(0.03), Y(2.5), u * 0.12, u * 0.17, 0, 0, Math.PI * 2);
          ctx.fillStyle = contrast ? '#fff' : 'rgb(235,232,225)'; ctx.fill();
          break;
        }
        case 'scp682': {
          // A huge reptile, side-on: a heavy body on splayed legs, a long tail, the jaw hanging open,
          // and a ridge of spines.
          const u = size * 0.15, X = x => cx + x * u, Y = y => base - y * u;
          ctx.moveTo(X(-7.6), Y(0.2));
          ctx.bezierCurveTo(X(-5), Y(0.7), X(-3.5), Y(1.6), X(-1.5), Y(2.05));
          ctx.bezierCurveTo(X(0.5), Y(2.3), X(2.2), Y(2.4), X(3.4), Y(2.05));
          ctx.bezierCurveTo(X(4.2), Y(2.15), X(4.9), Y(1.9), X(5.4), Y(1.45));
          ctx.lineTo(X(4.6), Y(1.25)); ctx.lineTo(X(4.9), Y(0.65)); ctx.lineTo(X(3.6), Y(0.85));
          ctx.bezierCurveTo(X(3.0), Y(0.6), X(2.6), Y(0.5), X(2.5), Y(0.1));
          ctx.lineTo(X(1.7), Y(0.1)); ctx.lineTo(X(1.6), Y(0.4));
          ctx.bezierCurveTo(X(0.5), Y(0.25), X(-0.8), Y(0.25), X(-1.3), Y(0.4));
          ctx.lineTo(X(-1.4), Y(0.1)); ctx.lineTo(X(-2.3), Y(0.1)); ctx.lineTo(X(-2.4), Y(0.5));
          ctx.bezierCurveTo(X(-4), Y(0.35), X(-6), Y(0.1), X(-7.6), Y(0.2));
          ctx.fillStyle = contrast ? '#000' : 'rgb(45,50,38)'; finish();
          ctx.beginPath();
          for (let x = -5.6; x <= 3.0; x += 0.7) {
            const top = x < -1.5 ? 0.7 + (x + 5.6) / 4.1 * 1.35 : 2.05 + 0.3 * Math.sin((x + 1.5) / 4.5 * Math.PI), h = 0.35 + 0.6 * Math.min(1, (x + 5.6) / 6);
            ctx.moveTo(X(x - 0.15), Y(top - 0.1)); ctx.lineTo(X(x - 0.3), Y(top + h)); ctx.lineTo(X(x + 0.15), Y(top - 0.1)); ctx.closePath();
          }
          ctx.fillStyle = contrast ? '#000' : 'rgb(150,145,120)'; finish();
          if (!contrast) { ctx.beginPath(); ctx.arc(X(4.45), Y(1.82), Math.max(1, u * 0.08), 0, Math.PI * 2); ctx.fillStyle = 'rgb(255,170,60)'; ctx.fill(); }
          break;
        }
        case 'scp049': {
          // A long dark robe flaring to the ground, a cape, a doctor's bag, a wide hat, and a pale
          // beaked mask.
          const u = size * 0.15, X = x => cx + x * u, Y = y => base - y * u;
          ctx.moveTo(X(-0.55), Y(0)); ctx.bezierCurveTo(X(-0.45), Y(0.9), X(-0.3), Y(1.5), X(-0.3), Y(1.78));
          ctx.lineTo(X(0.3), Y(1.78)); ctx.bezierCurveTo(X(0.3), Y(1.5), X(0.45), Y(0.9), X(0.55), Y(0)); ctx.closePath();
          ctx.moveTo(X(0.19), Y(1.98)); ctx.arc(X(0), Y(1.98), u * 0.19, 0, Math.PI * 2);
          ctx.rect(X(-0.46), Y(2.18), u * 0.92, u * 0.05); ctx.rect(X(-0.22), Y(2.52), u * 0.44, u * 0.36);
          ctx.fillStyle = contrast ? '#000' : 'rgb(25,25,28)'; finish();
          ctx.beginPath(); ctx.rect(X(0.22), Y(0.75), u * 0.42, u * 0.3);
          ctx.fillStyle = contrast ? '#000' : 'rgb(70,42,26)'; finish();
          ctx.beginPath(); ctx.moveTo(X(-0.1), Y(2.02)); ctx.lineTo(X(0.1), Y(2.02)); ctx.lineTo(X(0.05), Y(1.5)); ctx.closePath();
          ctx.fillStyle = contrast ? '#fff' : 'rgb(220,212,190)'; ctx.fill();
          break;
        }
        case 'scp106': {
          // An old man melting into a ragged black slick: stooped, arms hanging long and dripping.
          const u = size * 0.15, X = x => cx + x * u, Y = y => base - y * u;
          ctx.moveTo(X(3.2), Y(0));
          for (let i = 1; i <= 24; i++) { const a = i / 24 * Math.PI * 2, r = 3.2 * (0.75 + 0.25 * Math.sin(i * 2.3) * Math.cos(i * 1.1)); ctx.lineTo(X(Math.cos(a) * r), base - Math.sin(a) * r * u * 0.18); }
          ctx.closePath();
          ctx.fillStyle = contrast ? '#fff' : 'rgba(20,15,10,0.85)'; ctx.fill();
          ctx.beginPath();
          ctx.moveTo(X(-0.9), Y(0)); ctx.bezierCurveTo(X(-0.35), Y(0.15), X(-0.25), Y(0.5), X(-0.22), Y(1.2));
          ctx.lineTo(X(-0.38), Y(1.15)); ctx.lineTo(X(-0.48), Y(0.42)); ctx.lineTo(X(-0.5), Y(0.02)); ctx.lineTo(X(-0.42), Y(0.02)); ctx.lineTo(X(-0.4), Y(0.42)); ctx.lineTo(X(-0.3), Y(1.0));
          ctx.lineTo(X(-0.2), Y(1.25)); ctx.lineTo(X(0.2), Y(1.25)); ctx.lineTo(X(0.3), Y(1.0));
          ctx.lineTo(X(0.4), Y(0.42)); ctx.lineTo(X(0.42), Y(0.02)); ctx.lineTo(X(0.5), Y(0.02)); ctx.lineTo(X(0.48), Y(0.42)); ctx.lineTo(X(0.38), Y(1.15)); ctx.lineTo(X(0.22), Y(1.2));
          ctx.bezierCurveTo(X(0.25), Y(0.5), X(0.35), Y(0.15), X(0.9), Y(0)); ctx.closePath();
          ctx.moveTo(X(0.14), Y(1.47)); ctx.ellipse(X(0), Y(1.47), u * 0.14, u * 0.17, 0, 0, Math.PI * 2);
          ctx.fillStyle = contrast ? '#000' : 'rgb(22,18,13)'; finish();
          break;
        }
        case 'scp999': {
          // A warm, lumpy blob of orange jelly, settled on the snow.
          const u = size * 0.15, X = x => cx + x * u, Y = y => base - y * u;
          ctx.moveTo(X(-1.0), Y(0));
          ctx.bezierCurveTo(X(-1.1), Y(0.5), X(-0.6), Y(0.95), X(-0.05), Y(0.95));
          ctx.bezierCurveTo(X(0.1), Y(1.35), X(0.75), Y(1.35), X(0.8), Y(0.9));
          ctx.bezierCurveTo(X(1.15), Y(0.7), X(1.15), Y(0.2), X(0.95), Y(0));
          ctx.closePath();
          ctx.fillStyle = contrast ? '#000' : `hsl(30, 95%, ${35 + light * 20}%)`; finish();
          if (!contrast) { ctx.beginPath(); ctx.ellipse(X(0.35), Y(1.05), u * 0.18, u * 0.08, -0.3, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,230,180,0.45)'; ctx.fill(); }
          break;
        }
        case 'hushed':
          // Grey, still figures.
          for (let i = -2; i <= 2; i++) {
            const fx = cx + i * size * 0.1;
            ctx.beginPath(); ctx.rect(fx - size * 0.025, base - size * 0.16, size * 0.05, size * 0.16);
            ctx.arc(fx, base - size * 0.19, size * 0.03, 0, Math.PI * 2);
            ctx.fillStyle = contrast ? '#fff' : 'rgba(120,125,130,0.9)'; ctx.fill();
          }
          break;
      }
    }
    // The Quiet: a grey veil, thicker where it's stronger. Left out in high contrast; its strength is
    // always written in words as well.
    if (!contrast && quiet > 0) {
      const veil = ctx.createLinearGradient(0, 0, 0, h);
      veil.addColorStop(0, `rgba(190, 195, 200, ${0.12 * quiet})`);
      veil.addColorStop(0.5, `rgba(190, 195, 200, ${0.6 * quiet})`);
      veil.addColorStop(1, `rgba(190, 195, 200, ${0.2 * quiet})`);
      ctx.fillStyle = veil; ctx.fillRect(0, 0, w, h);
    }
  }

  return { draw };
});
