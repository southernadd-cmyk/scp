// The loose anomalies: SCP-173, 096, 682, 106, 049, 3008 and 999. See docs/DESIGN.md, "The loose
// anomalies". Their state lives in campaign.scp (plain data, set up by ReachWorld.create). They're
// shown as presences, never in detail, and what they do to people is reported as lost, taken or
// scattered.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./map.js'), require('./world.js'));
  else root.ReachAnomalies = factory(root.ReachMap, root.ReachWorld);
})(typeof self !== 'undefined' ? self : this, function (M, W) {
  'use strict';

  const DIR_WORDS = M.FACINGS;
  // SCP-3008's doors, and the sites whose deep cells break SCP-106's trail for a night.
  const DOORS = ['warehouse', 'ashby', 'carrow', 'greymen', 'wick'];
  const DEEP = ['lanternhold', 'corran', 'kestrel', 'rime', 'hethel', 'merrow', 'blacktarn'];
  const DEPOT = { x: 25, y: 29 };
  const UNDER = { x: 32, y: 4 };
  // When SCP-106 loses the trail, or has taken someone, it sinks and comes up again far away.
  function sink(map, old, from, r) {
    for (let i = 0; i < 200; i++) {
      const x = 2 + Math.floor(r() * (map.size - 4)), y = 2 + Math.floor(r() * (map.size - 4));
      if (map.terrain(x, y) !== 'perimeter' && M.steps({ x, y }, from) >= 24) { old.x = x; old.y = y; return; }
    }
  }
  const KIT_WORDS = { hood: 'an opaque hood', light: 'a light kit', crate: 'a containment crate' };

  const short = id => W.info(id).short;
  const cap = t => t[0].toUpperCase() + t.slice(1);
  const squares = n => n === 1 ? 'one square' : n === 2 ? 'two squares' : n === 3 ? 'three squares' : n + ' squares';
  // Which of the eight directions `to` lies in, seen from `from`.
  const sector = (from, to) => ((Math.round(Math.atan2(to.x - from.x, -(to.y - from.y)) / (Math.PI / 4)) % 8) + 8) % 8;
  const step = (from, to) => ({ x: from.x + Math.sign(to.x - from.x), y: from.y + Math.sign(to.y - from.y) });
  const inside = (map, p) => map.terrain(p.x, p.y) !== 'perimeter';
  const isActive = c => W.active(c);
  const placeId = (x, y) => { const p = W.placeAt(x, y); return p ? p.id : null; };
  const where = (map, x, y) => { const p = map.place(x, y); return p ? p.name : 'the open Reach'; };

  // SCP-682 roams Harrow Water and the dam, and never leaves.
  function lakeSquares(map) {
    const out = [{ x: 46, y: 30 }];
    for (let y = 29; y <= 37; y++) for (let x = 45; x <= 53; x++) if (map.terrain(x, y) === 'lake') out.push({ x, y });
    return out;
  }

  // ── Losing people ──────────────────────────────────────
  function drop999(s, c) {
    const z = s.scp.s999;
    if (z.holder === c.id) { z.holder = null; z.x = c.x; z.y = c.y; }
  }
  // Lost for good in the full campaign; brought home to recover in the story campaign.
  function lose(s, c) {
    drop999(s, c);
    c.hidden = false;
    if (s.mode === 'drill') {
      // In the drill, a "hit" is called and the commander walks back to Lanternhold for the day.
      const home = W.placeById('lanternhold');
      c.x = home.x; c.y = home.y; c.time = 0;
      return 'The drill team calls a hit on ' + short(c.id) + ', who walks back to Lanternhold for the rest of the day.';
    }
    if (s.mode === 'story') {
      const home = W.placeById('lanternhold');
      c.x = home.x; c.y = home.y; c.away = 2; c.agents = 0; c.security = 0;
      return short(c.id) + ' was found wandering and brought back to Lanternhold to recover.';
    }
    c.lost = true;
    return cap(short(c.id)) + ' is lost.';
  }

  // ── Who is watching SCP-173 ────────────────────────────
  const near173 = (s, z) => s.commanders.filter(c => isActive(c) && M.steps(c, z) <= 3 && !(c.x === z.x && c.y === z.y));
  const watching = (c, z) => M.steps(c, z) <= 3 && sector(c, z) === c.facing;

  // After anything a commander does by day: SCP-173 moves if no one near it is facing it, and
  // anyone who looks at SCP-096 sets it off. Returns sentences to say.
  function day(s, map) {
    const said = [];
    const z = s.scp.s173;
    if (!z.contained) {
      const near = near173(s, z);
      if (near.length && !near.some(c => watching(c, z))) {
        near.sort((a, b) => M.steps(a, z) - M.steps(b, z));
        const next = step(z, near[0]);
        if (inside(map, next)) {
          z.x = next.x; z.y = next.y;
          const caught = s.commanders.filter(c => isActive(c) && c.x === z.x && c.y === z.y);
          if (caught.length) said.push('Nobody was watching. The sculpture is suddenly there. ' + caught.map(c => lose(s, c)).join(' '));
          else said.push('Nobody was watching. The sculpture has moved closer.');
        }
      }
    }
    const pale = s.scp.s096;
    if (!pale.contained && !pale.hunting) {
      const seer = s.commanders.find(c => isActive(c) && M.steps(c, pale) <= 6 && sector(c, pale) === c.facing && !(c.x === pale.x && c.y === pale.y));
      if (seer) {
        pale.hunting = seer.id; pale.nights = 2;
        said.push('Something pale at the edge of the trees lifts its head. ' + short(seer.id) + ' has seen its face, and it is coming. Reach a site, or carry an opaque hood.');
      }
    }
    return said;
  }

  // Before a turn: a warning, or null if the turn is safe.
  function turnWarning(s, c, facing) {
    const pale = s.scp.s096;
    if (!pale.contained && !pale.hunting && M.steps(c, pale) <= 6 && sector(c, pale) === facing) {
      return 'Something pale sits to the ' + DIR_WORDS[facing] + '. Turning ' + DIR_WORDS[facing] + ' means looking at it.';
    }
    const z = s.scp.s173;
    if (!z.contained && watching(c, z)) {
      const others = near173(s, z).filter(o => o.id !== c.id && watching(o, z));
      if (!others.length) return 'You are watching the sculpture. Turning away will let it move.';
    }
    return null;
  }

  // ── Night ──────────────────────────────────────────────
  function night(s, map, r) {
    const ev = [];
    if (s.mode === 'drill') return ev;   // a week before the bell, the anomalies are contained
    const say = text => ev.push({ kind: 'scp', text });

    // SCP-106 hunts whoever carries the Clapper.
    const old = s.scp.s106;
    const carrier = s.commanders.find(c => c.item === 'clapper' && !c.lost && c.away === 0);
    if (carrier) {
      const pid = placeId(carrier.x, carrier.y);
      if (pid && DEEP.includes(pid)) {
        if (M.steps(old, carrier) <= 12) say('In the deep cells at ' + W.placeById(pid).name + ', ' + short(carrier.id) + ' is out of the old man\'s reach tonight. Its trail goes cold.');
        sink(map, old, carrier, r);
      } else {
        const pace = s.mode === 'story' ? 4 : 5;
        for (let i = 0; i < pace && !(old.x === carrier.x && old.y === carrier.y); i++) Object.assign(old, step(old, carrier));
        if (old.x === carrier.x && old.y === carrier.y) {
          drop999(s, carrier);
          carrier.agents = 0; carrier.security = 0; carrier.hidden = false;
          carrier.away = 2 + Math.floor(r() * 3); carrier.takenBy = '106';
          sink(map, old, carrier, r);
          say('A dark stain spread across the ground beneath ' + short(carrier.id) + ', and in the morning they are gone. They have been taken. They still have the Clapper: the old man doesn\'t want it, only whoever carries it. They will come back, in a few days, somewhere in the Reach.');
        } else if (M.steps(old, carrier) <= 6) {
          say('Something moved under the snow in the night. A dark stain is ' + squares(M.steps(old, carrier)) + ' from ' + short(carrier.id) + '.');
        }
      }
    }

    // SCP-096 runs down whoever saw it.
    const pale = s.scp.s096;
    if (pale.hunting) {
      const t = W.get(s, pale.hunting);
      const home = () => { pale.hunting = null; pale.x = pale.home.x; pale.y = pale.home.y; };
      const site = t && W.placeAt(t.x, t.y);
      if (!t || !isActive(t)) home();
      else if (site && site.stronghold === 'site' && s.garrisons[site.id].holder === 'coalition') {
        say('Something pale circled the walls of ' + site.name + ' all night, then went back to the trees. ' + short(t.id) + ' is safe.');
        home();
      } else {
        for (let i = 0; i < 6 && !(pale.x === t.x && pale.y === t.y); i++) Object.assign(pale, step(pale, t));
        if (pale.x === t.x && pale.y === t.y) {
          // A hood, or Abara (hunter) on the square, stops it. Abara keeps her own hood-free way.
          const hunter = W.commandersOn(s, t.x, t.y).find(o => W.hasJob(o, 'hunter'));
          if (t.kit === 'hood' || hunter) {
            if (!hunter) t.kit = null;
            pale.contained = true; pale.x = pale.home.x; pale.y = pale.home.y; pale.hunting = null;
            say('It reached ' + short(t.id) + ' in the dark. ' + (hunter ? short(hunter.id) + ' was waiting for it, and got a sack over its head before it could scream.' : 'They got the opaque hood over its head, and it went quiet.') + ' SCP-096 is contained.');
          } else {
            const troops = t.agents + t.security > 0;
            t.agents = 0; t.security = 0;
            say('It reached ' + short(t.id) + ' in the dark.' + (troops ? ' Their unit scattered.' : '') + ' ' + lose(s, t));
            home();
          }
        } else if (--pale.nights <= 0) {
          say('Whatever was following ' + short(t.id) + ' has gone back to the trees.');
          home();
        } else say('Something pale is still coming for ' + short(t.id) + '. It is ' + squares(M.steps(pale, t)) + ' away.');
      }
    }

    // SCP-173 always moves at night.
    const z = s.scp.s173;
    if (!z.contained) {
      const near = s.commanders.filter(c => isActive(c) && M.steps(c, z) <= 6).sort((a, b) => M.steps(a, z) - M.steps(b, z));
      if (near.length) {
        const t = near[0];
        for (let i = 0; i < 3 && !(z.x === t.x && z.y === t.y); i++) { const n = step(z, t); if (!inside(map, n)) break; Object.assign(z, n); }
        const caught = s.commanders.filter(c => isActive(c) && c.x === z.x && c.y === z.y);
        if (caught.length) say('In the dark, no one can watch the sculpture. ' + caught.map(c => lose(s, c)).join(' '));
        else say('The sculpture moved in the night. It is ' + squares(M.steps(z, t)) + ' from ' + short(t.id) + '.');
      }
    }

    // SCP-682 roams the lake and fights anyone on its square.
    const lizard = s.scp.s682, lake = lakeSquares(map);
    if (lizard.away > 0) {
      if (--lizard.away === 0) { Object.assign(lizard, lake[Math.floor(r() * lake.length)]); say('SCP-682 is back on Harrow Water.'); }
    } else {
      const opts = lake.filter(q => M.steps(q, lizard) <= 2);
      Object.assign(lizard, opts[Math.floor(r() * opts.length)]);
      fight682(s, map, r, say);
    }

    // SCP-049 walks towards the Quiet, treating the Hushed, and anyone whose resolve has failed.
    const doc = s.scp.s049;
    if (doc.resting > 0) doc.resting--;
    else {
      const lantern = W.placeById('lanternhold');
      let goal = UNDER;
      if (doc.target === 'south') {
        const h = s.hushed.filter(u => u.people > 0).sort((a, b) => M.dist(a, lantern) - M.dist(b, lantern))[0];
        if (h) goal = h;
      }
      let treated = 0;
      for (let i = 0; i < 3; i++) {
        const here = s.hushed.filter(u => u.people > 0 && u.x === doc.x && u.y === doc.y);
        if (here.length) { for (const u of here) { treated += u.people; u.people = 0; } break; }
        if (doc.x === goal.x && doc.y === goal.y) break;
        const n = step(doc, goal);
        if (!inside(map, n)) break;
        Object.assign(doc, n);
      }
      for (const u of s.hushed) if (u.people > 0 && u.x === doc.x && u.y === doc.y) { treated += u.people; u.people = 0; }
      s.hushed = s.hushed.filter(u => u.people > 0);
      if (treated) {
        doc.treated += treated;
        if (doc.target === 'south') doc.target = 'north';
        say('The physician treated ' + (treated >= 100 ? 'over a hundred' : 'about ' + Math.round(treated / 10) * 10) + ' of the Hushed in the night. They are calm now, and they won\'t fight again.');
      }
      const limit = threshold(s);
      for (const c of s.commanders) {
        if (!isActive(c) || W.info(c.id).immune || M.steps(c, doc) > 1) continue;
        if (W.resolveStep(s, c) <= limit) say('The physician saw the pestilence in ' + short(c.id) + '\'s eyes, and took them for treatment. ' + lose(s, c));
      }
    }
    return ev;
  }

  // Anyone on SCP-682's square: five hundred people drive it off; fewer are scattered.
  function fight682(s, map, r, say) {
    const lizard = s.scp.s682, lake = lakeSquares(map);
    const here = s.commanders.filter(c => isActive(c) && !W.info(c.id).immune && c.x === lizard.x && c.y === lizard.y);
    if (here.length) {
      const people = here.reduce((a, c) => a + c.agents + c.security, 0);
      const names = here.map(c => short(c.id)).join(' and ');
      if (people >= 500) {
        for (const c of here) { c.agents = Math.floor(c.agents * 0.7 / 5) * 5; c.security = Math.floor(c.security * 0.7 / 5) * 5; }
        lizard.away = 3;
        say(cap(names) + ' fought SCP-682 on the ice. It can\'t be killed, but it was driven off, for a few nights at least. The cost was heavy.');
      } else {
        for (const c of here) {
          c.agents = 0; c.security = 0;
          const ways = M.DIRS.map(([dx, dy]) => ({ x: c.x + dx, y: c.y + dy })).filter(q => inside(map, q) && !lake.some(l => l.x === q.x && l.y === q.y));
          if (ways.length) Object.assign(c, ways[Math.floor(r() * ways.length)]);
        }
        say('SCP-682 came across the ice. ' + cap(names) + (here.length > 1 ? '\'s units were' : '\'s unit was') + ' scattered, and ' + (here.length > 1 ? 'they were' : names + ' was') + ' thrown back from the lake. It would take five hundred people to drive it off.');
      }
    }
  }

  // The physician takes commanders at the bottom two steps of resolve, or three when its regard is low.
  const threshold = s => s.scp.s049.regard < 30 ? 2 : 1;

  // At dawn, with high regard, the physician warns about commanders it thinks are unwell.
  function dawn(s) {
    if (s.mode === 'drill') return [];
    const doc = s.scp.s049;
    if (doc.regard < 70) return [];
    const unwell = s.commanders.filter(c => isActive(c) && !W.info(c.id).immune && M.steps(c, doc) <= 8 && W.resolveStep(s, c) <= threshold(s) + 1);
    return unwell.length ? [{ kind: 'scp', text: 'A note in a careful hand, from the physician: it believes ' + unwell.map(c => short(c.id)).join(' and ') + (unwell.length > 1 ? ' are' : ' is') + ' unwell, and asks that they keep their distance.' }] : [];
  }

  // Before night: who is in danger tonight. The game always asks first when this isn't empty.
  function nightRisks(s) {
    const out = [];
    const add = (c, label, text) => out.push({ commander: c.id, label, text });
    const z = s.scp.s173;
    if (!z.contained) for (const c of s.commanders) if (isActive(c) && M.steps(c, z) <= 3) add(c, 'Sculpture near', 'The sculpture is ' + squares(M.steps(c, z)) + ' from ' + short(c.id) + ', and nobody can watch it in the dark.');
    const pale = s.scp.s096;
    if (pale.hunting) { const t = W.get(s, pale.hunting); if (t && isActive(t)) add(t, 'Pale pursuer', 'Something pale is coming for ' + short(t.id) + '. They are safest at a site.'); }
    const carrier = s.commanders.find(c => c.item === 'clapper' && isActive(c));
    if (carrier && M.steps(carrier, s.scp.s106) <= 6 && !DEEP.includes(placeId(carrier.x, carrier.y))) add(carrier, 'Dark stain near', 'The dark stain is close to ' + short(carrier.id) + ', who is not in deep cells.');
    const doc = s.scp.s049;
    for (const c of s.commanders) if (isActive(c) && !W.info(c.id).immune && M.steps(c, doc) <= 2 && W.resolveStep(s, c) <= threshold(s)) add(c, 'Physician near', 'The physician is near ' + short(c.id) + ', whose resolve has failed.');
    return out;
  }

  // Keep the Night forecast's existing words and order.
  const nightWarnings = s => nightRisks(s).map(r => r.text);

  // ── Warnings in the view ────────────────────────────────
  function warnings(s, map, c) {
    const out = [];
    const far = W.hasJob(c, 'researcher') ? 2 : 1;   // Quill (researcher) is warned twice as far off
    const z = s.scp.s173;
    if (!z.contained && M.steps(c, z) <= 5 * far) {
      const d = M.steps(c, z), dir = sector(c, z);
      if (dir === c.facing) out.push('The sculpture is ' + squares(d) + ' ahead. It can\'t move while you watch it.');
      else out.push('The sculpture is ' + squares(d) + ' to the ' + DIR_WORDS[dir] + '. ' + (near173(s, z).some(o => watching(o, z)) ? 'Someone is watching it.' : 'Nobody is watching it.'));
    }
    const pale = s.scp.s096;
    if (!pale.contained) {
      if (pale.hunting === c.id) out.push('Something pale is coming for ' + short(c.id) + '. Reach a site.');
      else if (!pale.hunting && M.steps(c, pale) <= 6 * far) {
        const dir = sector(c, pale), diff = Math.min((dir - c.facing + 8) % 8, (c.facing - dir + 8) % 8);
        if (diff <= 2) out.push('Something pale sits to the ' + DIR_WORDS[dir] + '. Don\'t look ' + DIR_WORDS[dir] + '.');
      }
    }
    const lizard = s.scp.s682;
    if (lizard.away === 0 && M.steps(c, lizard) <= 3 * far) {
      const d = M.steps(c, lizard), dir = sector(c, lizard);
      out.push('SCP-682 is on the ice, ' + squares(d) + (dir === c.facing ? ' ahead' : ' to the ' + DIR_WORDS[dir]) + '.');
    }
    if (c.item === 'clapper') {
      const old = s.scp.s106, d = M.steps(c, old);
      if (d <= 6 * far) out.push('A dark stain spreads across the snow, ' + squares(d) + ' to the ' + DIR_WORDS[sector(c, old)] + '. Something is following the Clapper.');
      const pid = placeId(c.x, c.y);
      if (pid && DEEP.includes(pid)) out.push('The deep cells here will hide the Clapper tonight.');
      else {
        const deep = DEEP.map(W.placeById).filter(p => p && M.steps(p, c) <= 8).sort((a, b) => M.steps(a, c) - M.steps(b, c))[0];
        if (deep) out.push('Deep cells at ' + deep.name + ', ' + squares(M.steps(deep, c)) + ' to the ' + DIR_WORDS[sector(c, deep)] + '.');
      }
    }
    const doc = s.scp.s049, dd = M.steps(c, doc);
    if (dd === 0) out.push('The physician is here.');
    else if (dd <= 2 * far) {
      const risk = !W.info(c.id).immune && W.resolveStep(s, c) <= threshold(s) + 1;
      out.push('The physician is ' + squares(dd) + ' to the ' + DIR_WORDS[sector(c, doc)] + '.' + (risk ? ' Your resolve is low; it will notice.' : ''));
    }
    const pet = s.scp.s999;
    if (pet.holder === null && pet.x === c.x && pet.y === c.y) out.push('SCP-999 is here.');
    if (doorHere(c)) out.push('A door here opens into the endless store.');
    return out;
  }

  // ── Actions ────────────────────────────────────────────
  function canRecontain(s, c) {
    const z = s.scp.s173, a = W.ahead(c);
    return !z.contained && a.x === z.x && a.y === z.y && c.time > 0 && !c.hidden && (c.security > 0 || c.kit === 'crate' || W.hasJob(c, 'containment'));
  }
  function recontain(s, c) {
    if (!canRecontain(s, c)) return null;
    const z = s.scp.s173;
    if (c.security <= 0 && !W.hasJob(c, 'containment')) c.kit = null;
    c.time = 0;
    if (s.mode === 'drill') {
      const pen = W.placeById('pen'); z.contained = true; z.x = pen.x; z.y = pen.y;
      return short(c.id) + '\'s people never take their eyes off it, and walk it back into the test pen. The containment team logs a clean recovery.';
    }
    z.contained = true; z.x = DEPOT.x; z.y = DEPOT.y;
    return short(c.id) + '\'s people never take their eyes off it. By nightfall the sculpture is back in its cell at Skell rail depot. SCP-173 is contained.';
  }

  const metPhysician = (s, c) => { const d = s.scp.s049; return d.x === c.x && d.y === c.y; };
  // First meeting: the file "The physician's offer" is read aloud. Returns its id the first time.
  function meet(s, c) {
    const d = s.scp.s049;
    if (!metPhysician(s, c) || d.met) return null;
    d.met = true;
    if (!s.files.includes('f9')) s.files.push('f9');
    return 'f9';
  }
  // c: who is speaking. The physician listens to Quill (researcher): gains are doubled, the loss halved.
  function speak049(s, choice, c = null) {
    const d = s.scp.s049, heard = W.hasJob(c, 'researcher');
    const add = n => { d.regard = Math.max(0, Math.min(100, d.regard + (heard ? (n > 0 ? n * 2 : Math.round(n / 2)) : n))); };
    if (choice === 'north') { d.target = 'north'; add(5); return 'The physician inclines its head. "North, then, where the pestilence is worst."'; }
    if (choice === 'south') { d.target = 'south'; add(10); return 'The physician inclines its head. "I will see to the sick nearest your home first."'; }
    if (choice === 'leave') {
      add(-25); d.target = 'north'; d.resting = 3;
      const h = W.placeById('hethel'); d.x = h.x; d.y = h.y;
      return 'The physician is silent for a long moment. "As you wish." It goes back to the sanatorium.';
    }
    add(3); return 'You walk on. The physician watches you go.';
  }

  const doorHere = c => { const id = placeId(c.x, c.y); return id && DOORS.includes(id) ? id : null; };
  const storeExits = c => DOORS.filter(id => id !== doorHere(c)).map(W.placeById).filter(Boolean);
  const storeAtNight = c => c.time < 2;
  // Through the endless store: one hour by day. Anyone still inside at nightfall meets the staff.
  function useStore(s, map, c, exitId, r) {
    if (!doorHere(c) || c.hidden) return null;
    if (!storeAtNight(c)) {
      const p = W.placeById(exitId);
      c.x = p.x; c.y = p.y; c.time -= 2; c.stamina = Math.max(0, c.stamina - 2);
      return short(c.id) + ' walks for an hour between endless aisles, and steps out at ' + p.name + '.';
    }
    if (c.kit === 'light') {
      const doors = DOORS.map(W.placeById).filter(Boolean), p = doors[Math.floor(r() * doors.length)];
      c.x = p.x; c.y = p.y; c.time = 0; c.stamina = 0;
      return 'The lights went out inside the store, and the staff came. By the light kit\'s glow, ' + short(c.id) + ' found a door, and stumbled out at ' + p.name + ', exhausted.';
    }
    c.time = 0;
    return 'The lights went out inside the store, and the staff came. ' + lose(s, c);
  }

  const has999 = (s, c) => s.scp.s999.holder === c.id;
  const can999 = (s, c) => { const z = s.scp.s999; return z.holder === null && z.x === c.x && z.y === c.y && isActive(c); };
  function take999(s, c) { if (!can999(s, c)) return false; s.scp.s999.holder = c.id; return true; }
  const pass999To = (s, c) => has999(s, c) ? s.commanders.filter(o => o.id !== c.id && o.recruited && isActive(o) && o.x === c.x && o.y === c.y) : [];
  function pass999(s, c, toId) { if (!pass999To(s, c).some(o => o.id === toId)) return false; s.scp.s999.holder = toId; return true; }

  // What's in view, for the picture and "Hear the view": [{kind, x, y, name}].
  function presences(s) {
    const z = s.scp, out = [];
    if (!z.s173.contained) out.push({ kind: 'scp173', x: z.s173.x, y: z.s173.y, name: 'the sculpture' });
    if (z.s096.hunting) out.push({ kind: 'scp096', x: z.s096.x, y: z.s096.y, name: 'something pale' });
    if (z.s682.away === 0) out.push({ kind: 'scp682', x: z.s682.x, y: z.s682.y, name: 'SCP-682' });
    out.push({ kind: 'scp049', x: z.s049.x, y: z.s049.y, name: 'the physician' });
    out.push({ kind: 'scp106', x: z.s106.x, y: z.s106.y, name: 'a dark stain', near: 4 });
    if (z.s999.holder === null) out.push({ kind: 'scp999', x: z.s999.x, y: z.s999.y, name: 'SCP-999' });
    return out;
  }

  return {
    DOORS, DEEP, KIT_WORDS, sector, lakeSquares, lose, drop999,
    day, turnWarning, nightRisks, nightWarnings, night, dawn, fight682, warnings, threshold,
    canRecontain, recontain, metPhysician, meet, speak049,
    doorHere, storeExits, storeAtNight, useStore,
    has999, can999, take999, pass999To, pass999, presences,
  };
});
