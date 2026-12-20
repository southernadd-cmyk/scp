// Chart course: pick a target and march towards it in one choice, as far as today allows, stopping at
// anything worth a look. Fewer presses for switch players; the rules of each step are unchanged.
// Adapted from another build of the game (20 December 2026).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./map.js'), require('./world.js'), require('./anomalies.js'));
  else root.ReachRoute = factory(root.ReachMap, root.ReachWorld, root.ReachAnomalies);
})(typeof self !== 'undefined' ? self : this, function (M, W, A) {
  'use strict';

  const SIGHT = 6;
  const cap = t => t[0].toUpperCase() + t.slice(1);   // how far a commander can see the Hushed

  function bearing(from, to) {
    if (from.x === to.x && from.y === to.y) return { dir: from.facing || 0, word: 'here', dist: 0 };
    const dir = A.sector(from, to);
    return { dir, word: M.FACINGS[dir], dist: M.steps(from, to) };
  }
  const where = (c, t) => { const b = bearing(c, t); return b.dist + (b.dist === 1 ? ' square ' : ' squares ') + b.word; };

  // Hushed columns any of the player's commanders can see.
  function seenHushed(s) {
    if (s.intel >= s.day) return s.hushed.filter(h => h.people > 0);   // a file showed them all
    const eyes = s.commanders.filter(c => c.recruited && !c.lost && c.away === 0);
    // Tate (scout) sees two squares further.
    return s.hushed.filter(h => h.people > 0 && eyes.some(c => M.steps(c, h) <= SIGHT + (W.hasJob(c, 'scout') ? 2 : 0)));
  }

  // Up to four targets for the commander c, most useful first.
  function targets(s, map, c) {
    const out = [];
    const add = (id, label, t, desc) => { if (t && (t.x !== c.x || t.y !== c.y) && !out.some(o => o.x === t.x && o.y === t.y)) out.push({ id, label, x: t.x, y: t.y, desc: desc + ', ' + where(c, t) + '.' }); };
    const nearest = list => list.sort((a, b) => M.steps(c, a) - M.steps(c, b))[0];
    const under = W.placeById('undercroft');
    if (c.id === 'ren') add('goal', 'The Undercroft', under, 'The bell, at the top of the valley');
    // From the files: deep cells for the Clapper, and the nearest containment kit.
    if (c.item === 'clapper' && W.knows(s, 'deep') && !A.DEEP.some(id => { const p = W.placeById(id); return p && p.x === c.x && p.y === c.y; })) {
      const deep = nearest(A.DEEP.map(W.placeById).filter(Boolean));
      add('deep', 'Deep cells', deep, 'The deep cells at ' + deep.name + ', where the dark stain can\'t follow');
    }
    if (!c.kit && W.knows(s, 'kits')) {
      const kits = Object.entries(s.finds).filter(([, f]) => f.kind === 'kit').map(([k, f]) => { const [x, y] = k.split(',').map(Number); return { x, y, kit: f.kit }; });
      const kit = nearest(kits);
      if (kit) add('kit', A.KIT_WORDS[kit.kit][0].toUpperCase() + A.KIT_WORDS[kit.kit].slice(1), kit, cap(A.KIT_WORDS[kit.kit]) + ' from Vey\'s stores list');
    }
    // Someone this commander could recruit.
    const ally = nearest(s.commanders.filter(o => !o.recruited && !o.lost && o.away === 0 && W.trusts(s, c, o)));
    if (ally) add('ally', W.info(ally.id).short, ally, W.info(ally.id).name + ', who could join you');
    if (!W.info(c.id).immune) {
      const foe = nearest(seenHushed(s));
      if (foe) add('hushed', 'The Hushed', foe, 'The nearest Hushed you can see, ' + foe.people + ' people');
      const held = nearest(M.PLACES.filter(p => s.garrisons[p.id] && s.garrisons[p.id].holder === 'hushed'));
      if (held) add('retake', cap(held.name), held, cap(held.name) + ', held by the Hushed');
    }
    const safe = nearest(M.PLACES.filter(p => s.garrisons[p.id] && s.garrisons[p.id].holder === 'coalition'));
    if (safe) add('safe', cap(safe.name), safe, cap(safe.name) + ', held by your coalition');
    if (c.id !== 'ren') add('goal', 'The Undercroft', under, 'The Undercroft, at the top of the valley');
    return out.slice(0, 4);
  }

  // Turn towards (tx, ty) and take up to `most` steps (by default, until daylight or stamina runs out). After each step, afterStep() runs the day's
  // anomalies and returns what was said. Stops on arrival, at a place, when something is said, when
  // a turn would be dangerous, when the way is blocked, or with the Hushed or an anomaly just ahead.
  function march(s, map, c, tx, ty, afterStep, most = 64) {
    let steps = 0, stop = null;
    const said = [];
    for (let i = 0; i < most; i++) {
      if (c.x === tx && c.y === ty) { stop = { kind: 'arrived' }; break; }
      const b = bearing(c, { x: tx, y: ty });
      const warn = b.dir !== c.facing && A.turnWarning(s, c, b.dir);
      if (warn) { stop = { kind: 'warning', text: warn }; break; }
      c.facing = b.dir;
      const res = W.move(s, map, c);
      if (!res.ok) { stop = { kind: 'blocked', block: res.block }; break; }
      steps++;
      const news = afterStep();
      said.push(...news);
      if (news.length) { stop = { kind: 'news' }; break; }
      if (c.x === tx && c.y === ty) { stop = { kind: 'arrived' }; break; }
      if (map.place(c.x, c.y)) { stop = { kind: 'place' }; break; }
      const front = W.ahead(c);
      if (W.enemyAt(s, front.x, front.y) || W.scpAt(s, front.x, front.y)) { stop = { kind: 'contact' }; break; }
    }
    return { steps, stop, said };
  }

  // What a march towards (tx, ty) would do today, worked out on a copy, so nothing changes. Only
  // dangers a commander can see are named. The anomalies' daytime moves aren't run on the copy.
  function preview(s, map, c, tx, ty, most = 64) {
    const copy = JSON.parse(JSON.stringify(s)), me = W.get(copy, c.id);
    const path = [];
    const res = march(copy, map, me, tx, ty, () => { path.push({ x: me.x, y: me.y }); return []; }, most);
    const near = (p, list) => list.filter(o => path.concat([p]).some(q => M.steps(q, o) <= 2));
    const eyes = s.commanders.filter(o => o.recruited && !o.lost && o.away === 0);
    const known = A.presences(s).filter(a => ['scp173', 'scp682', 'scp096'].includes(a.kind) || (a.kind === 'scp106' && c.item === 'clapper'))
      .filter(a => eyes.some(o => M.steps(o, a) <= SIGHT));
    const ahead = { x: me.x, y: me.y };
    return {
      steps: res.steps, stop: res.stop, hours: c.time - me.time, stamina: c.stamina - me.stamina,
      left: M.steps(me, { x: tx, y: ty }), dark: me.time <= 0, rough: path.some(p => M.TERRAIN[map.terrain(p.x, p.y)].extra > 0),
      hushed: near(ahead, seenHushed(s)).reduce((n, h) => n + h.people, 0),
      anomalies: near(ahead, known).map(a => a.name),
      end: { x: me.x, y: me.y },
    };
  }

  return { SIGHT, bearing, seenHushed, targets, march, preview };
});
