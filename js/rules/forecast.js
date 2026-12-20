// The night forecast: what the player can predict before choosing Night. The fights coming, with
// odds for each stance; where the Hushed you can see are heading; the anomaly warnings; and who
// still has daylight. Odds come from fighting each battle many times on a copy of the game, with
// only the Hushed your side can see. See docs/DESIGN.md, "Sharper decisions".
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./map.js'), require('./world.js'), require('./anomalies.js'), require('./night.js'), require('./route.js'));
  else root.ReachForecast = factory(root.ReachMap, root.ReachWorld, root.ReachAnomalies, root.ReachNight, root.ReachRoute);
})(typeof self !== 'undefined' ? self : this, function (M, W, A, N, Rt) {
  'use strict';

  const STANCES = ['press', 'hold', 'withdraw'];
  const placeAt = W.placeAt;
  const copy = s => JSON.parse(JSON.stringify(s));
  const fighting = c => W.active(c) && !c.hidden && !W.info(c.id).immune;

  // The Hushed the player knows of: those a commander can see, and those beside a place you hold.
  function known(s) {
    const seen = new Set(Rt.seenHushed(s));
    const ours = M.PLACES.filter(p => s.garrisons[p.id] && s.garrisons[p.id].holder === 'coalition' && s.garrisons[p.id].people > 0);
    for (const h of s.hushed) if (h.people > 0 && ours.some(p => M.steps(p, h) <= 2)) seen.add(h);
    return [...seen];
  }

  // Squares where a fight is coming tonight: [{x, y, place, who, foes, certain}].
  // Certain: your commanders stand with the Hushed. Likely: the Hushed you know of are one square
  // from your commanders or a garrison, and they step onto the next square they notice.
  function fights(s) {
    const out = [], seen = known(s), mine = s.commanders.filter(c => c.recruited && fighting(c));
    const add = (x, y, certain) => {
      if (out.some(f => f.x === x && f.y === y)) return;
      const place = placeAt(x, y), g = place && s.garrisons[place.id];
      const who = mine.filter(c => c.x === x && c.y === y).map(c => c.id);
      const here = W.hushedOn(s, x, y).reduce((n, h) => n + h.people, 0) + (g && g.holder === 'hushed' ? g.people : 0);
      const coming = certain ? 0 : seen.filter(h => M.steps(h, { x, y }) === 1).reduce((n, h) => n + h.people, 0);
      out.push({ x, y, place: place ? place.id : null, who, foes: here + coming, certain, garrison: g && g.holder === 'coalition' ? g.people : 0 });
    };
    for (const c of mine) if (W.enemyAt(s, c.x, c.y)) add(c.x, c.y, true);
    const marked = [...mine.map(c => ({ x: c.x, y: c.y })),
      ...M.PLACES.filter(p => s.garrisons[p.id] && s.garrisons[p.id].holder === 'coalition' && s.garrisons[p.id].people > 0)];
    for (const m of marked) if (seen.some(h => M.steps(h, m) === 1)) add(m.x, m.y, false);
    return out;
  }

  // Fight one battle `runs` times on copies, with the given stance for every commander there.
  // Returns {win, lose, lost, taken, fell} as shares of the runs (lost: people, on average).
  function odds(s, map, f, stance, runs = 40) {
    let win = 0, lose = 0, lost = 0, fell = 0;
    for (let i = 0; i < runs; i++) {
      const t = copy(s);
      if (!f.certain) for (const h of known(t)) if (M.steps(h, f) === 1) { h.x = f.x; h.y = f.y; }
      for (const id of f.who) {
        const c = W.get(t, id);
        if (stance === 'withdraw') c.hidden = true; else c.stance = stance;
      }
      const report = [];
      N.battle(t, map, f.x, f.y, M.rng(s.seed * 7 + s.day * 131 + i * 9973), report);
      const e = report[0];
      if (!e) continue;
      if (e.result === 'won') win++; else if (e.result === 'lost') lose++;
      if (e.fell) fell++;
      lost += e.lost;
    }
    return { win: win / runs, lose: lose / runs, fell: fell / runs, lost: Math.round(lost / runs) };
  }

  // Where each group of known Hushed is heading. [{x, y, people, near, to, nights, hunting}]
  function heading(s) {
    const mine = s.commanders.filter(c => c.recruited && W.active(c));
    const groups = new Map();
    for (const h of known(s)) {
      const k = h.x + ',' + h.y + ',' + (h.order.to || h.order.target || h.order.kind);
      const g = groups.get(k) || { x: h.x, y: h.y, people: 0, order: h.order };
      g.people += h.people; groups.set(k, g);
    }
    const out = [];
    for (const g of groups.values()) {
      const near = mine.slice().sort((a, b) => M.steps(a, g) - M.steps(b, g))[0];
      const o = g.order, item = { x: g.x, y: g.y, people: g.people, near: near ? near.id : null, dist: near ? M.steps(near, g) : 99 };
      if (o.kind === 'march' && o.to) { const p = W.placeById(o.to); item.to = p.id; item.nights = Math.max(1, Math.ceil(M.steps(g, p) / 3)); }
      else if (o.kind === 'march') item.south = true;
      else if (o.kind === 'pursue') item.hunting = o.target;
      else item.idle = o.kind;
      out.push(item);
    }
    return out.sort((a, b) => a.dist - b.dist);
  }

  // The Clapper tonight: 'caught' (the stain reaches its carrier), 'near', 'deep' or 'far'.
  function clapper(s) {
    const c = s.commanders.find(o => o.item === 'clapper' && !o.lost && o.away === 0);
    if (!c) return null;
    const p = placeAt(c.x, c.y);
    if (p && A.DEEP.includes(p.id)) return { id: c.id, risk: 'deep' };
    const d = M.steps(s.scp.s106, c), pace = s.mode === 'story' ? 4 : 5;
    return { id: c.id, risk: d <= pace ? 'caught' : d <= 6 ? 'near' : 'far', dist: d };
  }

  function forecast(s, map) {
    const fs = fights(s).map(f => ({ ...f, stance: f.who.length ? (W.get(s, f.who[0]).stance || 'hold') : 'hold' }));
    for (const f of fs) f.odds = odds(s, map, f, f.who.length ? f.stance : 'hold');
    return {
      fights: fs, heading: heading(s), clapper: clapper(s),
      warnings: A.nightWarnings(s).filter(w => !/dark stain/.test(w)),
      fresh: s.commanders.filter(c => W.controllable(s, c) && c.time > W.DAY / 2 && !c.hidden).map(c => c.id),
    };
  }

  // Set a stance for every commander in a fight.
  function setStance(s, f, stance) {
    for (const id of f.who) { const c = W.get(s, id); if (stance === 'hold') delete c.stance; else c.stance = stance; }
  }

  return { STANCES, known, fights, odds, heading, clapper, forecast, setStance };
});
