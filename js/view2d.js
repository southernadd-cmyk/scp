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
        case 'outpost': case 'depot': case 'sanatorium': case 'warehouse': case 'observatory':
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
          // Very tall, very thin, pale; arms that reach past the knees.
          const u = size * 0.15;
          ctx.rect(cx - u * 0.2, base - u * 1.35, u * 0.12, u * 1.35); ctx.rect(cx + u * 0.08, base - u * 1.35, u * 0.12, u * 1.35);
          ctx.rect(cx - u * 0.17, base - u * 2.4, u * 0.34, u * 1.1);
          ctx.rect(cx - u * 0.36, base - u * 2.3, u * 0.09, u * 1.9); ctx.rect(cx + u * 0.27, base - u * 2.3, u * 0.09, u * 1.9);
          ctx.moveTo(cx + u * 0.16, base - u * 2.62); ctx.arc(cx, base - u * 2.62, u * 0.16, 0, Math.PI * 2);
          ctx.fillStyle = contrast ? '#fff' : 'rgb(235,232,225)'; ctx.fill();
          break;
        }
        case 'scp682': {
          // A long, low bulk with a ridge of spines, side-on.
          const u = size * 0.15;
          for (let i = -3; i <= 3; i++) {
            const x = cx + i * u * 0.95, top = base - u * 1.7 * Math.sqrt(Math.max(0, 1 - (i * 0.95 / 4.2) ** 2));
            ctx.moveTo(x - u * 0.2, top + u * 0.15); ctx.lineTo(x, top - u * 0.65); ctx.lineTo(x + u * 0.2, top + u * 0.15); ctx.closePath();
          }
          ctx.fillStyle = contrast ? '#000' : 'rgb(150,145,120)'; finish();
          ctx.beginPath();
          ctx.ellipse(cx, base, u * 4.2, u * 1.7, 0, Math.PI, Math.PI * 2); ctx.closePath();
          ctx.moveTo(cx + u * 3.2, base); ctx.ellipse(cx + u * 4.5, base, u * 1.3, u * 1.05, 0, Math.PI, Math.PI * 2); ctx.closePath();
          ctx.moveTo(cx - u * 3.6, base - u * 0.9); ctx.lineTo(cx - u * 7.2, base - u * 0.1); ctx.lineTo(cx - u * 3.6, base); ctx.closePath();
          ctx.fillStyle = contrast ? '#000' : 'rgb(45,50,38)'; finish();
          break;
        }
        case 'scp049': {
          // A long dark coat, a hat, and a pale beaked mask.
          const u = size * 0.15;
          ctx.moveTo(cx - u * 0.5, base); ctx.lineTo(cx - u * 0.27, base - u * 1.75); ctx.lineTo(cx + u * 0.27, base - u * 1.75); ctx.lineTo(cx + u * 0.5, base); ctx.closePath();
          ctx.moveTo(cx + u * 0.2, base - u * 1.98); ctx.arc(cx, base - u * 1.98, u * 0.2, 0, Math.PI * 2);
          ctx.rect(cx - u * 0.42, base - u * 2.2, u * 0.84, u * 0.07); ctx.rect(cx - u * 0.22, base - u * 2.55, u * 0.44, u * 0.36);
          ctx.fillStyle = contrast ? '#000' : 'rgb(25,25,28)'; finish();
          ctx.beginPath(); ctx.moveTo(cx - u * 0.1, base - u * 2.0); ctx.lineTo(cx + u * 0.1, base - u * 2.0); ctx.lineTo(cx + u * 0.04, base - u * 1.55); ctx.closePath();
          ctx.fillStyle = contrast ? '#fff' : 'rgb(220,212,190)'; ctx.fill();
          break;
        }
        case 'scp106': {
          // Half-risen from its stain, leaning on it.
          const u = size * 0.15;
          ctx.ellipse(cx, base, size * 0.3, size * 0.05, 0, 0, Math.PI * 2);
          ctx.fillStyle = contrast ? '#fff' : 'rgba(20,15,10,0.8)'; ctx.fill();
          ctx.beginPath();
          ctx.moveTo(cx - u * 0.3, base); ctx.lineTo(cx - u * 0.22, base - u * 1.25); ctx.lineTo(cx + u * 0.22, base - u * 1.25); ctx.lineTo(cx + u * 0.3, base); ctx.closePath();
          ctx.moveTo(cx + u * 0.22, base - u * 1.46); ctx.arc(cx, base - u * 1.46, u * 0.22, 0, Math.PI * 2);
          ctx.moveTo(cx - u * 0.25, base - u * 1.05); ctx.lineTo(cx - u * 1.15, base); ctx.lineTo(cx - u * 0.95, base); ctx.lineTo(cx - u * 0.2, base - u * 0.85); ctx.closePath();
          ctx.moveTo(cx + u * 0.25, base - u * 1.05); ctx.lineTo(cx + u * 1.15, base); ctx.lineTo(cx + u * 0.95, base); ctx.lineTo(cx + u * 0.2, base - u * 0.85); ctx.closePath();
          ctx.fillStyle = contrast ? '#000' : 'rgb(22,18,13)'; finish();
          break;
        }
        case 'scp999': {
          // A friendly orange blob, waiting.
          const u = size * 0.15;
          ctx.ellipse(cx, base, u * 0.95, u * 0.75, 0, Math.PI, Math.PI * 2); ctx.closePath();
          ctx.moveTo(cx - u * 0.15, base - u * 0.45); ctx.ellipse(cx + u * 0.3, base - u * 0.45, u * 0.45, u * 0.42, 0, Math.PI, Math.PI * 2); ctx.closePath();
          ctx.fillStyle = contrast ? '#000' : `hsl(30, 95%, ${35 + light * 20}%)`; finish();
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
