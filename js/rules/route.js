// Chart course: pick a target and march up to four squares towards it in one choice, stopping at
// anything worth a look. Fewer presses for switch players; the rules of each step are unchanged.
// Adapted from another build of the game (20 December 2026).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./map.js'), require('./world.js'), require('./anomalies.js'));
  else root.ReachRoute = factory(root.ReachMap, root.ReachWorld, root.ReachAnomalies);
})(typeof self !== 'undefined' ? self : this, function (M, W, A) {
  'use strict';

  const SIGHT = 6;   // how far a commander can see the Hushed

  function bearing(from, to) {
    if (from.x === to.x && from.y === to.y) return { dir: from.facing || 0, word: 'here', dist: 0 };
    const dir = A.sector(from, to);
    return { dir, word: M.FACINGS[dir], dist: M.steps(from, to) };
  }
  const where = (c, t) => { const b = bearing(c, t); return b.dist + (b.dist === 1 ? ' square ' : ' squares ') + b.word; };

  // Hushed columns any of the player's commanders can see.
  function seenHushed(s) {
    const eyes = s.commanders.filter(c => c.recruited && !c.lost && c.away === 0);
    return s.hushed.filter(h => h.people > 0 && eyes.some(c => M.steps(c, h) <= SIGHT));
  }

  // Up to four targets for the commander c, most useful first.
  function targets(s, map, c) {
    const out = [];
    const add = (id, label, t, desc) => { if (t && (t.x !== c.x || t.y !== c.y) && !out.some(o => o.x === t.x && o.y === t.y)) out.push({ id, label, x: t.x, y: t.y, desc: desc + ', ' + where(c, t) + '.' }); };
    const nearest = list => list.sort((a, b) => M.steps(c, a) - M.steps(c, b))[0];
    const under = W.placeById('undercroft');
    if (c.id === 'ren') add('goal', 'The Undercroft', under, 'The bell, at the top of the valley');
    // Someone this commander could recruit.
    const ally = nearest(s.commanders.filter(o => !o.recruited && !o.lost && o.away === 0).filter(o => {
      const ti = W.info(o.id), mi = W.info(c.id);
      return ti.answersTo ? ti.answersTo.includes(c.id) : mi.trustedBy.includes(ti.circle);
    }));
    if (ally) add('ally', W.info(ally.id).short, ally, W.info(ally.id).name + ', who could join you');
    if (!W.info(c.id).immune) {
      const foe = nearest(seenHushed(s));
      if (foe) add('hushed', 'The Hushed', foe, 'The nearest Hushed you can see, ' + foe.people + ' people');
      const held = nearest(M.PLACES.filter(p => s.garrisons[p.id] && s.garrisons[p.id].holder === 'hushed'));
      if (held) add('retake', held.name[0].toUpperCase() + held.name.slice(1), held, held.name + ', held by the Hushed');
    }
    const safe = nearest(M.PLACES.filter(p => s.garrisons[p.id] && s.garrisons[p.id].holder === 'coalition'));
    if (safe) add('safe', safe.name[0].toUpperCase() + safe.name.slice(1), safe, safe.name + ', held by your coalition');
    if (c.id !== 'ren') add('goal', 'The Undercroft', under, 'The Undercroft, at the top of the valley');
    return out.slice(0, 4);
  }

  // Turn towards (tx, ty) and take up to `most` steps. After each step, afterStep() runs the day's
  // anomalies and returns what was said. Stops on arrival, at a place, when something is said, when
  // a turn would be dangerous, when the way is blocked, or with the Hushed or an anomaly just ahead.
  function march(s, map, c, tx, ty, afterStep, most = 4) {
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

  return { SIGHT, bearing, seenHushed, targets, march };
});
