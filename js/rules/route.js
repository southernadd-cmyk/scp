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

  // A course records the square the player chose, never a live reference to
  // a moving unit or a fresh search for whichever target is nearest tomorrow.
  const same = (a, b) => a.x === b.x && a.y === b.y;
  function remember(s, c, t) {
    if (s.mode === 'drill' || s.over || !W.controllable(s, c)) return;
    const { id, x, y } = t;
    const label = id === 'hushed' ? 'Last Hushed sighting' : t.label;
    c.course = { id, x, y, label };
    if (id === 'ally') c.course.ally = s.commanders.find(o => !o.recruited && same(o, t) && W.info(o.id).short === label)?.id;
    if (id === 'kit') c.course.kit = s.finds[x + ',' + y]?.kit;
  }

  // Also catch arrivals by hand, attack or travel through a store. Keep the
  // receipt through the following dawn without sending anyone back there.
  function updateCourses(s) {
    if (s.mode === 'drill') return;
    for (const c of s.commanders) {
      const t = c.course;
      if (!t) continue;
      if (c.lost || !c.recruited || t.reached < s.day - 1) { delete c.course; continue; }
      if (W.active(c) && same(c, t) && t.reached == null) t.reached = s.day;
    }
  }

  function order(s, map, c) {
    const t = c.course;
    if (s.over || s.mode === 'drill' || !t || c.lost || !c.recruited ||
        !['goal','deep','kit','ally','hushed','retake','safe'].includes(t.id) ||
        typeof t.label !== 'string' || !t.label || ![t.x,t.y].every(n => Number.isInteger(n) && n >= 0 && n < map.size)) return null;
    const target = { ...t, desc: t.label + ', ' + where(c, t) + '.' };
    const entry = (state, reason, resume = false) => ({ commander: c.id, target, state, reason, resume });
    if (t.reached != null || (W.active(c) && same(c, t))) return entry('Reached', 'Destination reached on day ' + (t.reached ?? s.day) + '.');
    if (!W.controllable(s, c)) return entry('Blocked', c.away ? 'Away from the valley.' : 'Cannot receive orders.');
    if (t.id === 'ally') {
      const ally = W.get(s, t.ally);
      if (!ally || ally.lost || ally.recruited || ally.away || !same(ally, t)) return entry('Blocked', 'This ally is no longer waiting there.');
    }
    if (t.id === 'kit' && (!t.kit || s.finds[t.x + ',' + t.y]?.kit !== t.kit)) return entry('Blocked', 'That kit is no longer there.');
    if (c.hidden) return entry('Blocked', 'Come out of hiding first.');
    if (!c.time || !c.stamina) return entry('Blocked', c.time ? 'Rest until dawn.' : 'No daylight left.');
    const dir = bearing(c, t).dir;
    if (dir !== c.facing && A.turnWarning(s, c, dir)) return entry('Urgent', 'Dangerous turn. Check the view.');
    const facing = { ...c, facing: dir };
    const next = W.ahead(facing);
    if (W.info(c.id).immune && W.enemyAt(s, next.x, next.y)) return entry('Urgent', 'Hushed ahead. Move by hand to pass.');
    const block = W.moveBlock(s, map, facing);
    if (block) return entry('Blocked', block === 'perimeter' ? 'The fence blocks the way.' : 'Danger ahead. Check the view.');
    if (W.resolveStep(s, c) <= 2) return entry('Urgent', 'Low resolve. Review before marching.', true);
    if (seenHushed(s).some(h => M.steps(c, h) <= 2)) return entry('Urgent', 'Hushed nearby. Review before marching.', true);
    return entry('Ready', where(c, t) + ' to go.', true);
  }

  function orders(s, map) {
    const priority = { Urgent: 0, Blocked: 1, Reached: 2, Ready: 3 };
    return s.commanders.map(c => order(s, map, c)).filter(Boolean)
      .sort((a, b) => priority[a.state] - priority[b.state]);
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
      // A bend can put danger directly ahead even when the previous heading
      // was clear. Ren can still choose to pass the Hushed with Move ahead.
      const next = W.ahead(c);
      if (s.mode !== 'drill' && W.info(c.id).immune && W.enemyAt(s, next.x, next.y)) {
        stop = { kind: 'contact' }; break;
      }
      const res = W.move(s, map, c);
      if (!res.ok) { stop = { kind: 'blocked', block: res.block }; break; }
      steps++;
      const news = afterStep();
      said.push(...news);
      if (news.length) { stop = { kind: 'news' }; break; }
      if (c.x === tx && c.y === ty) { stop = { kind: 'arrived' }; break; }
      if (s.mode !== 'drill' && W.recruitable(s, c).length) { stop = { kind: 'ally' }; break; }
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

  return { SIGHT, bearing, seenHushed, targets, march, preview, remember, updateCourses, order, orders };
});
