// The valley map, drawn on the 2D canvas: terrain, places (a diamond for sites, a square for
// outposts and the dam, a triangle for masts), commanders, the Hushed your people can see, and the
// chosen target. Shapes and labels carry the meaning as well as colour; high contrast is white on
// black. Adapted from another build of the game (20 December 2026).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MapView = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TERRAIN = { moor: '#26313d', fell: '#34424f', forest: '#1d3a30', mountain: '#5a6573', lake: '#6c8ea6', perimeter: '#0b0e13' };
  const TERRAIN_HC = { mountain: '#555', lake: '#2a2a2a', perimeter: '#fff' };

  // opts: { s, map, current, hushed: the Hushed to show, targets: [{x, y, label}] (a line goes to the
  // first when there is only one; with more, each is numbered in order, and the key names them), hc,
  // highlight, targetKey: what the rings mean }
  function draw(canvas, { s, map, current, hushed, targets = [], hc = false, highlight = '#ffd23f', targetKey = 'Where you can head', names = null }) {
    const ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width, h = canvas.height, k = Math.max(1, h / 300);
    ctx.fillStyle = hc ? '#000' : '#11161d';
    ctx.fillRect(0, 0, w, h);
    const legend = w > h * 1.5;
    const size = Math.min(h - 16 * k, legend ? w * 0.6 : w - 16 * k);
    const oy = Math.round((h - size) / 2);
    // Wide enough: the whole valley, then a close-up round the commander you're giving orders to,
    // with names, then the key. The close-up is what makes the map readable on a 64-square valley.
    const fsKey = Math.round(Math.min(15 * k, (h - 2 * oy) / 12));
    const close = legend && current && map.size > 24 && w - size * 2 - 30 * k > fsKey * 13;
    const ox = legend ? Math.round(12 * k) : Math.round((w - size) / 2);
    const n = Math.min(map.size, 17), half = Math.floor(n / 2);
    const cx0 = close ? Math.max(0, Math.min(map.size - n, current.x - half)) : 0, cy0 = close ? Math.max(0, Math.min(map.size - n, current.y - half)) : 0;
    area({ ctx, s, map, current, hushed, targets, hc, highlight, k, ox, oy, size, x0: 0, y0: 0, n: map.size, labels: !close && map.size <= 24, names, frame: close ? { x0: cx0, y0: cy0, n } : null });
    const right = close ? ox + size + 14 * k : ox;
    if (close) area({ ctx, s, map, current, hushed, targets, hc, highlight, k, ox: right, oy, size, x0: cx0, y0: cy0, n, labels: true, names, frame: null });
    if (!legend) return;
    keyAt(ctx, { w, h, k, ox: right, oy, size, hc, highlight, targets, targetKey, current });
  }

  // One square of map, showing squares x0..x0+n, y0..y0+n at (ox, oy), size pixels across.
  function area({ ctx, s, map, current, hushed, targets, hc, highlight, k, ox, oy, size, x0, y0, n, labels, names, frame }) {
    const target = targets.length === 1 ? targets[0] : null;
    const cell = size / n, inside = (x, y) => x >= x0 && y >= y0 && x < x0 + n && y < y0 + n;
    ctx.save();
    ctx.beginPath(); ctx.rect(ox, oy, size, size); ctx.clip();
    for (let y = y0; y < y0 + n; y++) for (let x = x0; x < x0 + n; x++) {
      const t = map.terrain(x, y), col = hc ? TERRAIN_HC[t] : TERRAIN[t];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(ox + (x - x0) * cell, oy + (y - y0) * cell, Math.ceil(cell), Math.ceil(cell));
    }
    // A faint grid when squares are big enough to count.
    if (cell >= 14 && !hc) {
      ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 1;
      for (let i = 1; i < n; i++) { ctx.beginPath(); ctx.moveTo(ox + i * cell, oy); ctx.lineTo(ox + i * cell, oy + size); ctx.moveTo(ox, oy + i * cell); ctx.lineTo(ox + size, oy + i * cell); ctx.stroke(); }
    }
    const px = x => ox + (x - x0 + 0.5) * cell, py = y => oy + (y - y0 + 0.5) * cell;
    // Big squares get a mark for their ground, so the close-up reads as a map: trees, peaks, rises.
    if (cell >= 16) {
      ctx.lineWidth = Math.max(1, cell / 18);
      for (let y = y0; y < y0 + n; y++) for (let x = x0; x < x0 + n; x++) {
        const t = map.terrain(x, y), cx = px(x), cy = py(y), q = cell * 0.22;
        ctx.beginPath();
        if (t === 'forest') { for (const [dx, dy] of [[-0.9, 0.5], [0.9, 0.5], [0, -0.6]]) { const bx = cx + dx * q, by = cy + dy * q; ctx.moveTo(bx, by - q); ctx.lineTo(bx + q * 0.7, by + q * 0.6); ctx.lineTo(bx - q * 0.7, by + q * 0.6); ctx.closePath(); } ctx.fillStyle = hc ? '#fff' : '#2f5a48'; ctx.fill(); }
        else if (t === 'mountain') { ctx.moveTo(cx - q * 1.6, cy + q); ctx.lineTo(cx - q * 0.3, cy - q * 1.1); ctx.lineTo(cx + q * 0.5, cy + q * 0.1); ctx.lineTo(cx + q * 1.0, cy - q * 0.5); ctx.lineTo(cx + q * 1.7, cy + q); ctx.strokeStyle = hc ? '#fff' : '#8e99a7'; ctx.stroke(); }
        else if (t === 'fell') { ctx.moveTo(cx - q, cy + q * 0.3); ctx.quadraticCurveTo(cx, cy - q * 0.8, cx + q, cy + q * 0.3); ctx.strokeStyle = hc ? '#fff' : '#566676'; ctx.stroke(); }
      }
    }
    const foeCol = hc ? '#fff' : '#e07a6f', ownCol = hc ? '#fff' : '#7fd09a';
    // Marks grow a little in the close-up, but never past a square.
    const g2 = Math.min(1.8, Math.max(1, cell / 12)), m = k * g2;

    if (target && current) {
      ctx.save(); ctx.setLineDash([6 * k, 5 * k]); ctx.strokeStyle = hc ? '#fff' : highlight; ctx.lineWidth = 2 * k;
      ctx.beginPath(); ctx.moveTo(px(current.x), py(current.y)); ctx.lineTo(px(target.x), py(target.y)); ctx.stroke(); ctx.restore();
    }
    // The Hushed you can see: small crosses.
    ctx.strokeStyle = foeCol; ctx.lineWidth = 1.6 * m;
    for (const u of hushed) {
      if (!inside(u.x, u.y)) continue;
      const x = px(u.x), y = py(u.y), r = Math.max(2.5, cell * 0.32);
      ctx.beginPath(); ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r); ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r); ctx.stroke();
    }
    // Places: filled if held by your coalition, hollow if held by the Hushed.
    const r = 4.5 * m, label = [];
    for (const p of map.places) {
      if (!inside(p.x, p.y)) continue;
      const g = s.garrisons[p.id], foe = g && g.holder === 'hushed', x = px(p.x), y = py(p.y);
      ctx.beginPath();
      if (p.kind === 'site') { ctx.moveTo(x, y - r * 1.4); ctx.lineTo(x + r * 1.4, y); ctx.lineTo(x, y + r * 1.4); ctx.lineTo(x - r * 1.4, y); ctx.closePath(); }
      else if (p.kind === 'outpost' || p.kind === 'dam') ctx.rect(x - r, y - r, r * 2, r * 2);
      else if (p.kind === 'mast') { ctx.moveTo(x, y - r * 1.2); ctx.lineTo(x + r, y + r * 0.8); ctx.lineTo(x - r, y + r * 0.8); ctx.closePath(); }
      else ctx.rect(x - r * 0.45, y - r * 0.45, r * 0.9, r * 0.9);
      if (g) {
        ctx.lineWidth = 2 * k; ctx.strokeStyle = foe ? foeCol : ownCol;
        if (!foe) { ctx.fillStyle = ownCol; ctx.fill(); }
        else { ctx.fillStyle = hc ? '#000' : '#11161d'; ctx.fill(); }
        ctx.stroke();
      } else { ctx.fillStyle = hc ? '#fff' : '#c9d3de'; ctx.fill(); }
      if (labels && p.name) label.push({ x, y: y + r * 1.6, text: p.name[0].toUpperCase() + p.name.slice(1), dim: true });
    }
    // Your commanders: rings; the one you command is larger, in the highlight colour.
    for (const o of s.commanders) {
      if (!o.recruited || o.lost || o.away > 0 || !inside(o.x, o.y)) continue;
      const me = current && o.id === current.id;
      ctx.beginPath(); ctx.arc(px(o.x), py(o.y), (me ? 6.5 : 4) * m, 0, Math.PI * 2);
      ctx.fillStyle = me ? (hc ? '#fff' : highlight) : (hc ? '#000' : '#eef2f6'); ctx.fill();
      ctx.lineWidth = 1.6 * k; ctx.strokeStyle = hc ? '#fff' : '#000'; ctx.stroke();
      if (labels && names) label.push({ x: px(o.x), y: py(o.y) - (me ? 6.5 : 4) * m - 9 * k, text: names(o.id), me });
    }
    ctx.strokeStyle = hc ? '#fff' : highlight; ctx.lineWidth = 2.5 * k;
    for (const t of targets) { if (!inside(t.x, t.y)) continue; ctx.beginPath(); ctx.arc(px(t.x), py(t.y), 9 * m, 0, Math.PI * 2); ctx.stroke(); }
    // Numbers, in the order of the buttons, so each ring can be told apart.
    if (targets.length > 1) targets.forEach((t, i) => { if (inside(t.x, t.y)) badge(ctx, px(t.x) + 10 * m, py(t.y) - 10 * m, i + 1, 7 * k, hc, highlight); });
    // Names, on a dark backing so they read over any ground; later ones step down if they'd overlap.
    const fs = Math.round(Math.max(10, Math.min(14 * k, cell * 0.62)));
    ctx.font = fs + 'px system-ui, Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const placed = [];
    for (const l of label) {
      const tw = ctx.measureText(l.text).width + 8, th = fs + 4;
      let y = l.y + (l.dim ? th / 2 : 0);
      while (placed.some(b => Math.abs(b.x - l.x) < (b.w + tw) / 2 && Math.abs(b.y - y) < th)) y += th;
      const x = Math.max(ox + tw / 2, Math.min(ox + size - tw / 2, l.x));
      placed.push({ x, y, w: tw });
      ctx.fillStyle = hc ? '#000' : 'rgba(10,14,19,0.78)'; ctx.fillRect(x - tw / 2, y - th / 2, tw, th);
      if (hc) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.strokeRect(x - tw / 2, y - th / 2, tw, th); }
      ctx.fillStyle = hc ? '#fff' : l.me ? highlight : l.dim ? '#c9d3de' : '#eef2f6';
      ctx.fillText(l.text, x, y + 1);
    }
    ctx.restore();
    // The close-up's place on the whole valley.
    if (frame) {
      ctx.save(); ctx.strokeStyle = hc ? '#fff' : highlight; ctx.lineWidth = 1.5 * k; ctx.setLineDash([4 * k, 3 * k]);
      ctx.strokeRect(ox + frame.x0 * cell, oy + frame.y0 * cell, frame.n * cell, frame.n * cell); ctx.restore();
    }
    ctx.strokeStyle = hc ? '#fff' : '#3a4757'; ctx.lineWidth = 2;
    ctx.strokeRect(ox, oy, size, size);
  }
  function badge(ctx, x, y, n, br, hc, highlight) {
    ctx.beginPath(); ctx.arc(x, y, br, 0, Math.PI * 2); ctx.fillStyle = hc ? '#fff' : highlight; ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = '#000'; ctx.stroke();
    ctx.fillStyle = '#000'; ctx.font = 'bold ' + Math.round(br * 1.35) + 'px system-ui, Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(n), x, y + br * 0.08);
  }

  // The key, right of the last map drawn.
  function keyAt(ctx, { w, h, k, ox, oy, size, hc, highlight, targets, targetKey, current }) {
    const numbered = targets.length > 1;
    const foeCol = hc ? '#fff' : '#e07a6f', ownCol = hc ? '#fff' : '#7fd09a';
    // The key, beside the map.
    let lx = ox + size + 18 * k, ly = oy + 16 * k;
    const fs = Math.round(Math.min(15 * k, (h - 2 * oy) / 14.5));
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.font = 'bold ' + fs + 'px system-ui, Arial, sans-serif'; ctx.fillStyle = hc ? '#fff' : '#eef2f6';
    ctx.fillText('North is up', lx, ly); ly += fs * 1.9;
    ctx.font = fs + 'px system-ui, Arial, sans-serif';
    // With room for a second column, the targets are listed there by number and name.
    const col2 = lx + fs * 13, named = numbered && targets.some(t => t.label) && w - col2 > fs * 8;
    const rows = [
      ['me', 'You'], ['ally', 'Your commanders'], ['site', 'Site (filled: yours)'], ['held', 'Held by the Hushed'],
      ['outpost', 'Outpost or dam'], ['mast', 'Relay mast'], ['hushed', 'Hushed you can see'], ...(named ? [] : [['target', targetKey]]),
    ];
    if (named) {
      let y2 = oy + 16 * k;
      ctx.beginPath(); ctx.arc(col2 + fs * 0.5, y2, fs * 0.5, 0, Math.PI * 2); ctx.lineWidth = 1.8; ctx.strokeStyle = hc ? '#fff' : highlight; ctx.stroke();
      ctx.font = 'bold ' + fs + 'px system-ui, Arial, sans-serif'; ctx.fillStyle = hc ? '#fff' : '#eef2f6'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(targetKey, col2 + fs * 1.5, y2); y2 += fs * 1.9;
      targets.forEach((t, i) => {
        badge(ctx, col2 + fs * 0.5, y2, i + 1, fs * 0.55, hc, highlight);
        ctx.font = fs + 'px system-ui, Arial, sans-serif'; ctx.fillStyle = hc ? '#fff' : '#d0dbe6'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        // The name shortens to fit; the distance and direction always show.
        let text = (t.label || '').replace(/^\d+\. /, ''), tail = '';
        if (current && (t.x !== current.x || t.y !== current.y)) {
          const d = Math.max(Math.abs(t.x - current.x), Math.abs(t.y - current.y)), a = Math.round(Math.atan2(t.x - current.x, current.y - t.y) / (Math.PI / 4));
          tail = ', ' + d + ' ' + ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][(a + 8) % 8];
        }
        const room = w - col2 - fs * 2.5;
        while (text.length > 3 && ctx.measureText(text + tail).width > room) text = text.slice(0, -2).trimEnd() + '…';
        text += tail;
        ctx.fillText(text, col2 + fs * 1.5, y2); y2 += fs * 1.55;
      });
      ctx.font = fs + 'px system-ui, Arial, sans-serif';
    }
    const s2 = fs * 0.42;
    for (const [kind, text] of rows) {
      const x = lx + s2, y = ly;
      ctx.beginPath(); ctx.lineWidth = 1.8;
      if (kind === 'me' || kind === 'ally') { ctx.arc(x, y, kind === 'me' ? s2 * 1.2 : s2 * 0.9, 0, Math.PI * 2); ctx.fillStyle = kind === 'me' ? (hc ? '#fff' : highlight) : (hc ? '#000' : '#eef2f6'); ctx.fill(); ctx.strokeStyle = hc ? '#fff' : '#000'; ctx.stroke(); }
      else if (kind === 'site' || kind === 'held') { ctx.moveTo(x, y - s2 * 1.3); ctx.lineTo(x + s2 * 1.3, y); ctx.lineTo(x, y + s2 * 1.3); ctx.lineTo(x - s2 * 1.3, y); ctx.closePath(); ctx.strokeStyle = kind === 'held' ? foeCol : ownCol; if (kind === 'site') { ctx.fillStyle = ownCol; ctx.fill(); } ctx.stroke(); }
      else if (kind === 'outpost') { ctx.rect(x - s2, y - s2, s2 * 2, s2 * 2); ctx.fillStyle = ownCol; ctx.fill(); }
      else if (kind === 'mast') { ctx.moveTo(x, y - s2 * 1.1); ctx.lineTo(x + s2, y + s2 * 0.8); ctx.lineTo(x - s2, y + s2 * 0.8); ctx.closePath(); ctx.fillStyle = hc ? '#fff' : '#c9d3de'; ctx.fill(); }
      else if (kind === 'hushed') { ctx.moveTo(x - s2, y - s2); ctx.lineTo(x + s2, y + s2); ctx.moveTo(x + s2, y - s2); ctx.lineTo(x - s2, y + s2); ctx.strokeStyle = foeCol; ctx.stroke(); }
      else { ctx.arc(x, y, s2 * 1.2, 0, Math.PI * 2); ctx.strokeStyle = hc ? '#fff' : highlight; ctx.stroke(); }
      ctx.fillStyle = hc ? '#fff' : '#d0dbe6';
      ctx.fillText(text, lx + fs * 1.5, ly);
      ly += fs * 1.55;
    }
  }

  return { draw };
});
