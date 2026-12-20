// Night: rest, the Hushed move, battles are fought, and the game checks for an ending.
// Returns the dawn report as a list of events. See docs/DESIGN.md, "Battles" and "The Hushed".
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./map.js'), require('./world.js'), require('./anomalies.js'));
  else root.ReachNight = factory(root.ReachMap, root.ReachWorld, root.ReachAnomalies);
})(typeof self !== 'undefined' ? self : this, function (M, W, A) {
  'use strict';

  const placeAt = W.placeAt;

  // Each Hushed unit marching follows routes between places that lead south towards Lanternhold.
  function nextWaypoint(from, r) {
    const south = M.PLACES.filter(p => p.y > from.y + 2 && p.kind !== 'stones');
    if (!south.length) return 'lanternhold';
    south.sort((a, b) => M.dist(a, from) - M.dist(b, from));
    const pick = south.slice(0, 2);
    return pick[Math.floor(r() * pick.length)].id;
  }

  function isMarked(s, x, y) {
    if (s.commanders.some(c => c.x === x && c.y === y && W.active(c) && !c.hidden && !W.info(c.id).immune)) return true;
    const p = placeAt(x, y);
    return !!(p && s.garrisons[p.id] && s.garrisons[p.id].holder === 'coalition' && s.garrisons[p.id].people > 0);
  }

  function stepCost(map, h, x, y) {
    const t = map.terrain(x, y);
    const c = t === 'forest' || t === 'mountain' || t === 'fell' ? 8 : 2;
    return h.fast ? c / 2 : c;
  }
  const passable = (map, x, y) => { const t = map.terrain(x, y); return t !== 'perimeter' && t !== 'mountain' && t !== 'forest'; };

  // Head roughly towards (tx, ty), avoiding forest and mountain. Returns [dx, dy] or null.
  function towards(map, h, tx, ty, r) {
    const ideal = M.DIRS.findIndex(([dx, dy]) => dx === Math.sign(tx - h.x) && dy === Math.sign(ty - h.y));
    if (ideal < 0) return null;
    let last = null;
    for (let i = 0; i < 8; i++) {
      const roll = r(), d = roll < 0.5 ? ideal : roll < 0.75 ? (ideal + 1) % 8 : (ideal + 7) % 8;
      last = M.DIRS[d];
      if (passable(map, h.x + last[0], h.y + last[1])) return last;
    }
    return map.terrain(h.x + last[0], h.y + last[1]) === 'perimeter' ? null : last;
  }

  function moveHushed(s, map, r) {
    for (const h of s.hushed) {
      if (h.people <= 0) continue;
      let spent = 0;
      while (spent < 6) {
        if (isMarked(s, h.x, h.y)) break;
        // They only notice what's on the next square.
        const near = M.DIRS.find(([dx, dy]) => isMarked(s, h.x + dx, h.y + dy));
        if (near) { h.x += near[0]; h.y += near[1]; break; }
        let step = null;
        const o = h.order;
        if (o.kind === 'hold') break;
        if (o.kind === 'wander') {
          const d = M.DIRS[Math.floor(r() * 8)];
          if (map.terrain(h.x + d[0], h.y + d[1]) !== 'perimeter') step = d;
        } else if (o.kind === 'pursue') {
          let t = W.get(s, o.target);
          if (!t || !W.active(t)) { o.target = 'mara'; t = W.get(s, 'mara'); }
          if (!W.active(t)) { h.order = { kind: 'march', to: null }; continue; }
          step = towards(map, h, t.x, t.y, r);
        } else if (o.kind === 'march') {
          if (!o.to) o.to = nextWaypoint(h, r);
          const p = W.placeById(o.to);
          if (p.x === h.x && p.y === h.y) { o.to = p.id === 'lanternhold' ? 'lanternhold' : nextWaypoint(p, r); if (p.id === 'lanternhold') break; continue; }
          step = towards(map, h, p.x, p.y, r);
        }
        if (!step) break;
        if (s.hushed.filter(o2 => o2.x === h.x + step[0] && o2.y === h.y + step[1] && o2.people > 0).length >= 30) break;
        spent += stepCost(map, h, h.x + step[0], h.y + step[1]);
        h.x += step[0]; h.y += step[1];
      }
    }
  }

  // ── Battles ──────────────────────────────────────────────
  function battle(s, map, x, y, r, report) {
    const place = placeAt(x, y), g = place && s.garrisons[place.id];
    const q = W.quiet(s, x, y);
    const walls = place && place.stronghold ? (place.stronghold === 'site' ? 32 : 16) : 0;
    const mountain = map.terrain(x, y) === 'mountain';
    const fighters = s.commanders.filter(c => c.x === x && c.y === y && W.active(c) && !c.hidden && !W.info(c.id).immune);
    const free = [], foe = [];
    // Harker (fortifier): at a place he's in, your side has twice the walls (16 at least).
    const fortified = !!place && fighters.some(c => W.hasJob(c, 'fortifier'));
    const fWalls = fortified ? Math.max(16, walls * 2) : g && g.holder === 'coalition' ? walls : 0;
    // Pressing the attack hits harder (atk) but leaves the troops open (chance is also their guard).
    // Fenwick (assault) always hits as if pressing, and is never left open by it.
    const press = c => c.stance === 'press' || W.hasJob(c, 'assault');
    const open = c => c.stance === 'press' && !W.hasJob(c, 'assault');
    const unit = (c, troop, chance) => ({ who: c, troop, get n() { return c[troop]; }, set n(v) { c[troop] = v; },
      atk: Math.min(250, chance + (press(c) ? 40 : 0)), chance: Math.max(8, chance - (open(c) ? 24 : 0)) });
    for (const c of fighters) {
      // Baptiste (holdfast): his troops have walls of their own.
      const cWalls = Math.max(fWalls, W.hasJob(c, 'holdfast') ? 16 : 0);
      if (c.agents > 0) free.push(unit(c, 'agents', Math.min(250, (c.troopStamina + cWalls + (mountain ? 32 : 64)) / 2 + 24)));
      if (c.security > 0) free.push(unit(c, 'security', Math.min(250, (c.troopStamina + cWalls * 2) / 2 + 24)));
    }
    // And a quarter of the hits on your side there do nothing.
    if (g && g.holder === 'coalition' && g.people > 0) free.push({ garrison: g, get n() { return g.people; }, set n(v) { g.people = v; }, chance: 64 + fWalls });
    const hWalls = g && g.holder === 'hushed' ? walls : 0;
    const hushed = W.hushedOn(s, x, y);
    for (const h of hushed) foe.push({ hushed: h, get n() { return h.people; }, set n(v) { h.people = v; }, chance: Math.min(250, 30 + hWalls + q * (h.fast ? 0.9 : 0.8)) });
    if (g && g.holder === 'hushed' && g.people > 0) foe.push({ garrison: g, get n() { return g.people; }, set n(v) { g.people = v; }, chance: Math.min(250, 40 + hWalls + q * 0.8) });
    if (!free.length && !fighters.length) return;
    if (!foe.length) return;

    const before = { free: free.reduce((a, b) => a + b.n, 0), foe: foe.reduce((a, b) => a + b.n, 0) };
    const alive = side => side.filter(a => a.n > 0);
    const hit = (target) => { if (fortified && free.includes(target) && r() < 0.25) return; target.n = Math.max(0, target.n - 5); };
    // The commanders go first: a few personal turns each, by skill.
    for (const c of fighters) {
      for (let i = 0; i < W.info(c.id).skill + (press(c) ? 2 : 0); i++) {
        const targets = alive(foe); if (!targets.length) break;
        if (r() * 256 < c.stamina + 128) { const t = targets[Math.floor(r() * targets.length)]; if (r() * 256 > t.chance) hit(t); }
      }
    }
    // Then the units: free, Hushed, free, Hushed.
    for (const [att, def] of [[free, foe], [foe, free], [free, foe], [foe, free]]) {
      for (const a of alive(att)) {
        const units = Math.ceil(a.n / 5);
        for (let u = 0; u < units; u++) {
          const targets = alive(def); if (!targets.length) break;
          if (r() * 256 < (a.atk || a.chance)) { const t = targets[Math.floor(r() * targets.length)]; if (r() * 256 > t.chance) hit(t); }
        }
      }
    }
    const after = { free: alive(free).reduce((a, b) => a + b.n, 0), foe: alive(foe).reduce((a, b) => a + b.n, 0) };
    const scattered = before.foe - after.foe;
    s.scattered += scattered;
    for (const c of fighters) {
      const more = open(c) ? 15 : 0;
      c.stamina = Math.max(0, c.stamina - 20 - more);
      if (!W.hasJob(c, 'hardy')) c.troopStamina = Math.max(0, c.troopStamina - 24 - more);
    }
    const ev = { kind: 'battle', x, y, place: place ? place.id : null, who: fighters.map(c => c.id), lost: before.free - after.free, scattered, result: 'continues' };
    if (after.foe === 0) {
      ev.result = 'won';
      if (g && g.holder === 'hushed') { g.holder = 'coalition'; g.people = 200; ev.taken = true; }
    } else if (after.free === 0) {
      ev.result = 'lost';
      if (g && g.holder === 'coalition') { g.holder = 'hushed'; g.people = 250; ev.fell = true; }
      ev.fates = fighters.map(c => defeat(s, map, c, r));
    }
    s.hushed = s.hushed.filter(h => h.people > 0);
    report.push(ev);
  }

  // A commander on the losing side is pushed back, may lose their vehicle, and may be lost.
  function defeat(s, map, c, r) {
    const fate = { id: c.id, vehicle: false, lost: false, home: false };
    A.drop999(s, c);
    if (c.vehicle && r() < 0.5) { c.vehicle = false; fate.vehicle = true; }
    const survive = (W.info(c.id).hardiness + c.stamina / 2 - 30) / 100;
    if (r() > survive) {
      if (s.mode === 'story' || s.mode === 'drill') {
        const home = W.placeById('lanternhold');
        c.x = home.x; c.y = home.y; c.away = s.mode === 'drill' ? 0 : 2; c.hidden = false; fate.home = true;
      } else { c.lost = true; fate.lost = true; }
      return fate;
    }
    const ways = M.DIRS.filter(([dx, dy]) => map.terrain(c.x + dx, c.y + dy) !== 'perimeter' && !W.enemyAt(s, c.x + dx, c.y + dy));
    const d = ways.length ? ways[Math.floor(r() * ways.length)] : null;
    if (d) { c.x += d[0]; c.y += d[1]; }
    return fate;
  }

  // Where a commander who withdraws goes: a free square next to them, preferring a place your
  // coalition holds, then the square with the fewest Hushed around it, then the one furthest south.
  function retreat(s, map, c) {
    const near = (x, y) => s.hushed.filter(h => h.people > 0 && M.steps(h, { x, y }) <= 1).reduce((n, h) => n + h.people, 0);
    const ways = M.DIRS.map(([dx, dy]) => ({ x: c.x + dx, y: c.y + dy }))
      .filter(p => !['perimeter', 'lake'].includes(map.terrain(p.x, p.y)) && !W.enemyAt(s, p.x, p.y) && !W.scpAt(s, p.x, p.y));
    const ours = p => { const q = placeAt(p.x, p.y); return q && s.garrisons[q.id] && s.garrisons[q.id].holder === 'coalition' ? 0 : 1; };
    ways.sort((a, b) => ours(a) - ours(b) || near(a.x, a.y) - near(b.x, b.y) || b.y - a.y);
    return ways[0] || null;
  }
  function withdraw(s, map, report) {
    for (const c of s.commanders) {
      if (c.stance !== 'withdraw' || !W.active(c) || W.info(c.id).immune) continue;
      const to = retreat(s, map, c);
      if (!to) { report.push({ kind: 'stuck', id: c.id }); continue; }
      c.x = to.x; c.y = to.y;
      report.push({ kind: 'withdrew', id: c.id, x: to.x, y: to.y });
    }
  }

  // ── Endings ──────────────────────────────────────────────
  function checkEnd(s) {
    if (s.mode === 'drill') return null;   // the drill ends when its last step is done
    const ren = W.get(s, 'ren'), mara = W.get(s, 'mara');
    const under = W.placeById('undercroft');
    const rang = !ren.lost && ren.away === 0 && ren.item === 'clapper' && ren.x === under.x && ren.y === under.y;
    const retaken = s.garrisons.undercroft.holder === 'coalition';
    if (rang || retaken) return { result: 'won', rang, retaken };
    if (s.mode !== 'story') {
      if (s.garrisons.lanternhold.holder === 'hushed') return { result: 'lost', why: 'lanternhold' };
      if (mara.lost && ren.lost) return { result: 'lost', why: 'leaders' };
    }
    return null;
  }

  // The whole night. Returns the events for the dawn report.
  function night(s, map) {
    const report = [];
    const r = M.rng(s.seed * 31 + s.day * 977);
    const ended = checkEnd(s);
    if (ended) { s.over = ended; return [{ kind: 'end', ...ended }]; }
    // Rest: more for a commander who stopped early.
    for (const c of s.commanders) {
      if (c.away > 0) {
        c.away--;
        if (c.away === 0) {
          if (c.takenBy) {
            // Back from SCP-106's pocket dimension: somewhere random, with nothing left.
            let x, y;
            do { x = 2 + Math.floor(r() * (map.size - 4)); y = 2 + Math.floor(r() * (map.size - 4)); } while (['perimeter', 'mountain', 'lake'].includes(map.terrain(x, y)));
            c.x = x; c.y = y; c.stamina = 0; c.time = W.DAY; delete c.takenBy;
            report.push({ kind: 'back', id: c.id, taken: true, x, y });
          } else { c.stamina = W.MAX_STAMINA; report.push({ kind: 'back', id: c.id }); }
        }
        continue;
      }
      const bonus = Math.floor(c.time / 2);
      c.stamina = Math.min(W.MAX_STAMINA, c.stamina + 18 + bonus);
      c.troopStamina = Math.min(W.MAX_STAMINA, c.troopStamina + 14 + bonus);
      c.time = W.DAY;
    }
    report.push(...A.night(s, map, r));
    withdraw(s, map, report);
    moveHushed(s, map, r);
    const squares = new Set();
    for (const h of s.hushed) if (h.people > 0 && isMarked(s, h.x, h.y)) squares.add(h.x + ',' + h.y);
    // Commanders who attacked into a held place fight its garrison too.
    for (const c of s.commanders) if (W.active(c) && !c.hidden && !W.info(c.id).immune && W.enemyAt(s, c.x, c.y)) squares.add(c.x + ',' + c.y);
    for (const sq of squares) { const [x, y] = sq.split(',').map(Number); battle(s, map, x, y, r, report); }
    for (const c of s.commanders) delete c.stance;
    // Lisle (medic): everyone on her square wakes rested, after the night's fighting.
    for (const m of s.commanders) if (W.hasJob(m, 'medic') && W.active(m)) {
      for (const c of W.commandersOn(s, m.x, m.y)) { c.stamina = W.MAX_STAMINA; c.troopStamina = W.MAX_STAMINA; }
    }
    report.push(...A.dawn(s));
    s.day++;
    const end = checkEnd(s);
    if (end) { s.over = end; report.push({ kind: 'end', ...end }); }
    if (!report.length) report.push({ kind: 'quiet' });
    return report;
  }

  return { night, battle, checkEnd, moveHushed, isMarked, retreat, stepCost };
});
