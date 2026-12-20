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
  function draw(canvas, { s, map, current, hushed, targets = [], hc = false, highlight = '#ffd23f', targetKey = 'Where you can head' }) {
    const target = targets.length === 1 ? targets[0] : null;
    const ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width, h = canvas.height, k = Math.max(1, h / 300);
    ctx.fillStyle = hc ? '#000' : '#11161d';
    ctx.fillRect(0, 0, w, h);
    const legend = w > h * 1.5;
    const size = Math.min(h - 16 * k, legend ? w * 0.6 : w - 16 * k);
    const ox = legend ? Math.round(12 * k) : Math.round((w - size) / 2), oy = Math.round((h - size) / 2);
    const cell = size / map.size;
    for (let y = 0; y < map.size; y++) for (let x = 0; x < map.size; x++) {
      const t = map.terrain(x, y), col = hc ? TERRAIN_HC[t] : TERRAIN[t];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(ox + x * cell, oy + y * cell, Math.ceil(cell), Math.ceil(cell));
    }
    ctx.strokeStyle = hc ? '#fff' : '#3a4757'; ctx.lineWidth = 2;
    ctx.strokeRect(ox, oy, size, size);
    const px = x => ox + (x + 0.5) * cell, py = y => oy + (y + 0.5) * cell;
    const foeCol = hc ? '#fff' : '#e07a6f', ownCol = hc ? '#fff' : '#7fd09a';

    if (target && current) {
      ctx.save(); ctx.setLineDash([6 * k, 5 * k]); ctx.strokeStyle = hc ? '#fff' : highlight; ctx.lineWidth = 2 * k;
      ctx.beginPath(); ctx.moveTo(px(current.x), py(current.y)); ctx.lineTo(px(target.x), py(target.y)); ctx.stroke(); ctx.restore();
    }
    // The Hushed you can see: small crosses.
    ctx.strokeStyle = foeCol; ctx.lineWidth = 1.6 * k;
    for (const u of hushed) {
      const x = px(u.x), y = py(u.y), r = Math.max(2.5, cell * 0.45);
      ctx.beginPath(); ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r); ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r); ctx.stroke();
    }
    // Places: filled if held by your coalition, hollow if held by the Hushed.
    const r = 4.5 * k;
    for (const p of map.places) {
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
    }
    // Your commanders: rings; the one you command is larger, in the highlight colour.
    for (const o of s.commanders) {
      if (!o.recruited || o.lost || o.away > 0) continue;
      const me = current && o.id === current.id;
      ctx.beginPath(); ctx.arc(px(o.x), py(o.y), (me ? 6.5 : 4) * k, 0, Math.PI * 2);
      ctx.fillStyle = me ? (hc ? '#fff' : highlight) : (hc ? '#000' : '#eef2f6'); ctx.fill();
      ctx.lineWidth = 1.6 * k; ctx.strokeStyle = hc ? '#fff' : '#000'; ctx.stroke();
    }
    ctx.strokeStyle = hc ? '#fff' : highlight; ctx.lineWidth = 2.5 * k;
    for (const t of targets) { ctx.beginPath(); ctx.arc(px(t.x), py(t.y), 9 * k, 0, Math.PI * 2); ctx.stroke(); }
    // Numbers, in the order of the buttons, so each ring can be told apart.
    const numbered = targets.length > 1;
    const badge = (x, y, n, br) => {
      ctx.beginPath(); ctx.arc(x, y, br, 0, Math.PI * 2); ctx.fillStyle = hc ? '#fff' : highlight; ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = '#000'; ctx.stroke();
      ctx.fillStyle = '#000'; ctx.font = 'bold ' + Math.round(br * 1.35) + 'px system-ui, Arial, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(n), x, y + br * 0.08);
    };
    if (numbered) targets.forEach((t, i) => badge(px(t.x) + 10 * k, py(t.y) - 10 * k, i + 1, 7 * k));
    if (!legend) return;
    // The key, beside the map.
    let lx = ox + size + 18 * k, ly = oy + 16 * k;
    const fs = Math.round(Math.min(15 * k, (h - 2 * oy) / 12));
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
        badge(col2 + fs * 0.5, y2, i + 1, fs * 0.55);
        ctx.font = fs + 'px system-ui, Arial, sans-serif'; ctx.fillStyle = hc ? '#fff' : '#d0dbe6'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        let text = t.label || '';
        const room = w - col2 - fs * 2.5;
        while (text.length > 3 && ctx.measureText(text).width > room) text = text.slice(0, -2).trimEnd() + '…';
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
