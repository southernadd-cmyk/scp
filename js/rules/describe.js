// Everything the rules say in words: the view, where someone is, their status, and the dawn
// report. The same features feed the picture, so the words and the picture always agree.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./map.js'), require('./world.js'), require('./files.js'), require('./anomalies.js'));
  else root.ReachWords = factory(root.ReachMap, root.ReachWorld, root.ReachFiles, root.ReachAnomalies);
})(typeof self !== 'undefined' ? self : this, function (M, W, F, A) {
  'use strict';

  const DIR_WORDS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  const KIND_WORDS = { site: 'a site', outpost: 'an outpost', dam: 'a dam', mast: 'a relay mast', tower: 'a watchtower', chapel: 'a chapel', village: 'a ruined village', sanatorium: 'a sanatorium', depot: 'a rail depot', observatory: 'an observatory', warehouse: 'a warehouse', stones: 'standing stones' };
  const cap = t => t[0].toUpperCase() + t.slice(1);
  const hours = t => { const h = t / 2; return h === 0.5 ? 'half an hour' : h === 1 ? '1 hour' : (Number.isInteger(h) ? h : Math.floor(h) + ' and a half') + ' hours'; };
  const people = n => n >= 1000 ? 'over a thousand' : 'about ' + (n < 100 ? Math.round(n / 10) * 10 : Math.round(n / 50) * 50);

  // The squares in view: up to six ahead and five to each side, about 130 degrees wide.
  // Each feature: {kind, dist (squares), x (-1 left to 1 right), place?, hushed?}
  function viewFeatures(s, map, c) {
    const fwd = M.DIRS[c.facing], right = M.DIRS[(c.facing + 2) % 8];
    const out = [];
    for (let f = 1; f <= 6; f++) {
      for (let l = -5; l <= 5; l++) {
        const ang = Math.atan2(l, f);
        if (Math.abs(ang) > 1.13) continue;
        const x = c.x + fwd[0] * f + right[0] * l, y = c.y + fwd[1] * f + right[1] * l;
        const dist = Math.hypot(f, l), sx = ang / 1.13;
        const t = map.terrain(x, y), p = map.place(x, y);
        if (t !== 'moor') out.push({ kind: t, dist, x: sx });
        if (p) out.push({ kind: p.kind, dist, x: sx, place: p.id, held: s.garrisons[p.id] ? s.garrisons[p.id].holder : null });
        const h = W.hushedOn(s, x, y);
        if (h.length && dist <= 4) out.push({ kind: 'hushed', dist, x: sx, people: h.reduce((a, b) => a + b.people, 0) });
        for (const p of A.presences(s)) if (p.x === x && p.y === y && dist <= (p.near || 6)) out.push({ kind: p.kind, dist, x: sx, name: p.name });
      }
    }
    return out.sort((a, b) => b.dist - a.dist);
  }

  // The landscape around someone, in map coordinates, for the 3D view. Terrain is one letter a
  // square, row by row from the north-west corner (" " is off the map). Things follow the same
  // rules as viewFeatures, so the picture never shows what the words couldn't say.
  const T_CODE = { moor: 'm', fell: 'f', forest: 'F', mountain: 'M', lake: 'l', perimeter: 'p' };
  function worldView(s, map, c, radius = 9) {
    let cells = '';
    const things = [];
    for (let y = c.y - radius; y <= c.y + radius; y++) {
      for (let x = c.x - radius; x <= c.x + radius; x++) {
        const inside = x >= 0 && y >= 0 && x < map.size && y < map.size;
        cells += inside ? T_CODE[map.terrain(x, y)] || 'm' : ' ';
        if (!inside) continue;
        const dist = Math.hypot(x - c.x, y - c.y), p = map.place(x, y);
        if (p) things.push({ kind: p.kind, x, y, held: s.garrisons[p.id] ? s.garrisons[p.id].holder || '' : '' });
        const h = W.hushedOn(s, x, y);
        if (h.length && dist <= 4) things.push({ kind: 'hushed', x, y, people: h.reduce((a, b) => a + b.people, 0) });
        for (const q of A.presences(s)) if (q.x === x && q.y === y && dist <= (q.near || 6)) things.push({ kind: q.kind, x, y });
      }
    }
    return { x: c.x, y: c.y, facing: c.facing, radius, cells, things };
  }

  function placeName(id) { return W.placeById(id).name; }

  // "at Kestrel outpost", or "in pine forest, two squares south of Kestrel outpost"
  function whereIs(map, x, y) {
    const p = map.place(x, y);
    if (p) return 'at ' + p.name;
    const t = M.TERRAIN[map.terrain(x, y)].name;
    let best = null;
    for (const q of M.PLACES) { const d = M.steps(q, { x, y }); if (d <= 6 && (!best || d < best.d)) best = { q, d }; }
    const on = t === 'open moor' ? 'on open moor' : t === 'a frozen lake' ? 'on a frozen lake' : 'in ' + t;
    if (!best) return on;
    const dx = Math.sign(x - best.q.x), dy = Math.sign(y - best.q.y);
    const dir = DIR_WORDS[M.DIRS.findIndex(([a, b]) => a === dx && b === dy)];
    return on + ', ' + (best.d === 1 ? 'next to' : best.d + ' squares ' + dir + ' of') + ' ' + best.q.name;
  }

  // The short line for the view, spoken on arrival and after turning.
  function view(s, map, c) {
    const parts = ['Facing ' + DIR_WORDS[c.facing] + '.'];
    const fwd = M.DIRS[c.facing];
    // What's straight ahead: the first thing that isn't open moor, up to three squares.
    let ahead = null;
    for (let i = 1; i <= 3 && !ahead; i++) {
      const x = c.x + fwd[0] * i, y = c.y + fwd[1] * i, p = map.place(x, y), t = map.terrain(x, y);
      if (p) ahead = { text: p.name + (s.garrisons[p.id] && s.garrisons[p.id].holder === 'hushed' ? ', held by the Hushed' : ''), i };
      else if (t !== 'moor') ahead = { text: M.TERRAIN[t].name, i };
    }
    parts.push(ahead ? 'Ahead, ' + (ahead.i === 1 ? '' : ahead.i + ' squares: ') + ahead.text + '.' : 'Open moor ahead.');
    // The nearest other place in view.
    const seen = viewFeatures(s, map, c).filter(f => f.place && !(ahead && ahead.text.startsWith(placeName(f.place))));
    seen.sort((a, b) => a.dist - b.dist);
    if (seen[0]) parts.push('Further off, ' + placeName(seen[0].place) + '.');
    const front = inFront(s, c);
    if (front) parts.push(front);
    parts.push(...A.warnings(s, map, c));
    return parts.join(' ');
  }

  // Who stands on the square ahead.
  function inFront(s, c) {
    const a = W.ahead(c), h = W.hushedOn(s, a.x, a.y);
    const bits = [];
    if (h.length) bits.push('Hushed, ' + people(h.reduce((x, y) => x + y.people, 0)));
    for (const o of s.commanders) if (o.x === a.x && o.y === a.y && !o.lost && o.away === 0 && !o.hidden) bits.push(W.info(o.id).short + (o.recruited ? '' : ', not yet with you'));
    return bits.length ? 'In front: ' + bits.join('; ') + '.' : '';
  }

  // The long version, for "Hear the view".
  function viewLong(s, map, c) {
    const fs = viewFeatures(s, map, c).slice().sort((a, b) => a.dist - b.dist);
    const named = [], seen = new Set();
    for (const f of fs) {
      const label = f.name ? f.name : f.place ? placeName(f.place) : f.kind === 'hushed' ? 'Hushed, ' + people(f.people) : M.TERRAIN[f.kind] ? M.TERRAIN[f.kind].name : null;
      if (!label || seen.has(label)) continue;
      seen.add(label);
      const side = f.x < -0.35 ? ' to the left' : f.x > 0.35 ? ' to the right' : '';
      named.push(label + ' ' + (f.dist < 1.6 ? 'close by' : f.dist < 3.5 ? 'a little way off' : 'far off') + side);
      if (named.length === 5) break;
    }
    const q = W.quiet(s, c.x, c.y);
    return 'You are ' + whereIs(map, c.x, c.y) + '. ' + view(s, map, c) + (named.length ? ' In view: ' + named.join('; ') + '.' : '') + (s.mode === 'drill' ? '' : ' The Quiet is ' + W.quietWord(q) + ' here.');
  }

  const STAMINA_WORDS = ['spent', 'exhausted', 'very tired', 'tired', 'weary', 'fresh', 'very fresh', 'full of energy'];
  const staminaWord = n => n <= 0 ? 'spent, and can\'t go on today' : STAMINA_WORDS[Math.min(7, Math.floor(n / 12.6))];

  function troops(c) {
    const t = [];
    if (c.agents > 0) t.push(people(c.agents) + ' field agents');
    if (c.security > 0) t.push(people(c.security) + ' security');
    return t.length ? t.join(' and ') : 'no one';
  }

  function status(s, map, c) {
    const i = W.info(c.id);
    const bits = [i.name + ', ' + whereIs(map, c.x, c.y) + '.'];
    bits.push(c.time > 0 ? hours(c.time) + ' of daylight left.' : 'No daylight left today.');
    bits.push(cap(staminaWord(c.stamina)) + '.');
    if (i.immune) bits.push('The Quiet can\'t touch Ren.');
    else bits.push('Resolve: ' + W.RESOLVE_WORDS[W.resolveStep(s, c)] + '.' + (s.mode === 'drill' ? '' : ' The Quiet is ' + W.quietWord(W.quiet(s, c.x, c.y)) + ' here.'));
    if (!i.immune) bits.push('Leads ' + troops(c) + '.');
    if (c.item === 'clapper') bits.push('Carries the Clapper.');
    if (c.vehicle) bits.push('Has a vehicle.');
    if (c.kit) bits.push('Carries ' + A.KIT_WORDS[c.kit] + '.');
    if (A.has999(s, c)) bits.push('SCP-999 is with them.');
    if (c.hidden) bits.push('Hidden.');
    if (W.enemyAt(s, c.x, c.y) && !i.immune) bits.push('Locked in battle with the Hushed.');
    return bits.join(' ');
  }

  // Readiness on the roster uses only the same facts known to Status, Map and the Night forecast.
  // Having daylight and stamina does not promise a legal move or a safe march.
  function rosterReady(s, c, seenHushed = [], risks = A.nightRisks(s)) {
    const active = W.active(c), controllable = W.controllable(s, c), immune = W.info(c.id).immune;
    const flags = [];
    if (c.away > 0) flags.push('Recovering');
    else if (!controllable) flags.push('No orders');
    if (c.stamina <= 0) flags.push('Exhausted');
    if (c.hidden) flags.push('Hidden');
    if (active && !immune) {
      if (W.enemyAt(s, c.x, c.y)) flags.push('Hushed here');
      else if (seenHushed.some(h => M.steps(c, h) <= 2)) flags.push('Hushed nearby');
      if (W.resolveStep(s, c) <= 2) flags.push('Low resolve');
    }
    const dangers = active ? risks.filter(r => r.commander === c.id) : [];
    const resources = (c.time > 0 ? c.time / 2 + 'h' : 'Day done') + ' · ' + c.stamina + '/' + W.MAX_STAMINA;
    const summary = resources + (flags.length || dangers.length ? ' · ' + [...flags, ...dangers.map(r => r.label)].join(' · ') : '');
    return { controllable, summary, flags, dangers };
  }

  // The roster's exact resources, current conditions, location and job, spoken on its existing stop.
  function rosterLine(s, map, c, ready = rosterReady(s, c)) {
    const i = W.info(c.id), job = W.JOBS[i.job];
    const words = [i.name + ', ' + whereIs(map, c.x, c.y) + '.', c.time > 0 ? hours(c.time) + ' of daylight left.' : 'Day done.',
      'Stamina ' + c.stamina + ' of ' + W.MAX_STAMINA + '.'];
    for (const flag of ready.flags) words.push(
      flag === 'Recovering' ? 'Recovering at Lanternhold.' : flag === 'No orders' ? 'Cannot receive orders.' : flag === 'Exhausted' ? 'Too exhausted to move until dawn.' : flag + '.');
    for (const danger of ready.dangers) words.push(danger.text);
    if (job) words.push('Job: ' + job[0] + '. ' + job[1]);
    return words.join(' ');
  }

  const BLOCK_WORDS = {
    hidden: 'You are hiding. Come out of hiding first, under Actions.',
    exhausted: 'Too exhausted to go on until dawn.',
    night: 'No daylight left today. Choose Night, or another commander.',
    perimeter: 'The Perimeter fence. The Reach ends here.',
    scp173: 'The sculpture is right in front of you. Don\'t go any closer. With a security unit or a containment crate, choose Recontain under Actions.',
    scp682: 'SCP-682 is ahead, on the ice. Only an attack goes in, and it takes five hundred people to drive it off.',
    'enemy-ahead': 'The Hushed are ahead. To go in, choose Attack under Actions.',
    locked: 'Locked in battle with the Hushed. Only at dawn can you pull back.',
    resolve: 'Too lost to the Quiet to lead an attack.',
    'no-enemy': 'There are no Hushed ahead to attack.',
    engaged: 'Already in battle here.',
    ren: 'Ren can\'t lead an attack.',
  };

  function findWords(s, res, c) {
    switch (res.kind) {
      case 'file': return 'Found an archive file: ' + F.title(res.file) + '. It\'s in Files, under Pause.' + (F.NOTES[res.file] ? ' ' + F.NOTES[res.file] : '') + (res.investigated ? ' ' + W.info(c.id).short + ' reads it on the spot and works out where the Hushed are: every group shows on the map today.' : '');
      case 'vehicle': return 'Found a working vehicle. ' + W.info(c.id).short + ' can move faster now.';
      case 'vehicle-unused': return 'There is a vehicle here, but no use for it.';
      case 'supplies': return 'Found a supply cache. Everyone eats and rests a little.';
      case 'scp500': return 'Found a single dose of SCP-500. ' + W.info(c.id).short + ' is fully restored.';
      case 'kit': return 'Found ' + A.KIT_WORDS[res.kit] + '. ' + ({ hood: 'It can contain SCP-096, if it ever comes for you.', light: 'It will see you through the endless store at night.', crate: 'It lets you recontain the sculpture without a security unit.' })[res.kit] + (res.old ? ' ' + cap(A.KIT_WORDS[res.old]) + ' is left here.' : '');
      case 'cold': return 'A cold spot. It drains every bit of energy.';
      case 'spare': return 'A forgotten timetable. Somehow, the day starts again: eight hours of daylight.';
      case 'lost': return 'The hours slip away here. The day is over.';
      case 'rumour': return 'A note pinned to a door: ' + W.info(res.who.id).name + ' was last seen near ' + W.placeById(W.info(res.who.id).home).name + '.';
      case 'hidden': return 'You can\'t search while hiding.';
      case 'tip': {
        const WHAT = { file: 'an archive file', vehicle: 'a vehicle', kit: 'a containment kit', supplies: 'a supply cache', scp500: 'something that heals', spare: 'something strange' };
        const dirs = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
        const dir = dirs[((Math.round(Math.atan2(res.x - c.x, c.y - res.y) / (Math.PI / 4)) % 8) + 8) % 8];
        return 'Nothing here. But ' + W.info(c.id).short + ' knows the valley: there should be ' + WHAT[res.what] + ' ' + res.d + (res.d === 1 ? ' square ' : ' squares ') + dir + (W.placeAt(res.x, res.y) ? ', at ' + W.placeAt(res.x, res.y).name : '') + '.';
      }
      default: return 'Nothing to find here.';
    }
  }

  // The dawn report, one page per event.
  function reportPages(s, map, events) {
    const pages = [];
    for (const e of events) {
      if (e.kind === 'battle') {
        const where = e.place ? placeName(e.place) : null;
        const who = e.who.length ? e.who.map(id => W.info(id).short).join(' and ') : 'the garrison';
        let t = (where ? 'Battle at ' + where : 'Battle ' + whereIs(map, e.x, e.y)) + '. ' + cap(who) + ' fought the Hushed. ';
        t += e.scattered ? cap(people(e.scattered)) + ' Hushed were scattered. ' : '';
        t += e.lost ? 'Our side lost ' + people(e.lost) + '. ' : '';
        t += e.result === 'won' ? (e.taken ? cap(where) + (s.mode === 'drill' ? ' is ours.' : ' is ours again.') : 'The Hushed were driven off.')
          : e.result === 'lost' ? (e.fell ? cap(where) + ' has fallen to the Hushed.' : 'Our side was beaten.')
          : 'The battle goes on.';
        for (const f of e.fates || []) {
          const n = W.info(f.id).short;
          if (f.lost) t += ' ' + n + ' is lost to the Quiet.';
          else if (f.home) t += ' ' + n + ' was carried back to Lanternhold to recover.';
          else t += ' ' + n + ' was pushed back' + (f.vehicle ? ', and the vehicle was lost.' : '.');
        }
        pages.push(t.trim());
      } else if (e.kind === 'back') pages.push(e.taken ? W.info(e.id).short + ' has come back from wherever the old man took them. They are ' + whereIs(map, e.x, e.y) + ', exhausted.' : W.info(e.id).short + ' has recovered and is ready at Lanternhold.');
      else if (e.kind === 'scp') pages.push(e.text);
      else if (e.kind === 'withdrew') pages.push(W.info(e.id).short + ' pulled back at nightfall, ' + whereIs(map, e.x, e.y) + '.');
      else if (e.kind === 'stuck') pages.push(W.info(e.id).short + ' tried to pull back, but there was nowhere to go.');
      else if (e.kind === 'quiet') pages.push('The night passed without a fight. The Hushed are moving.');
      else if (e.kind === 'end') pages.push(e.result === 'won' ? 'It is over.' : 'The Reach is lost.');
    }
    const held = Object.values(s.garrisons).filter(g => g.holder === 'hushed').length;
    pages.push('Day ' + s.day + '. The Hushed hold ' + held + ' of ' + Object.keys(s.garrisons).length + ' strongholds.');
    return pages;
  }

  function endPages(s) {
    const o = s.over, pages = [];
    if (o.result === 'won') {
      if (o.rang) {
        pages.push('Ren fits the Clapper into the bell. For the first time in seventy years, it rings. The sound goes out across the whole valley, and the Quiet lifts. In the snow, the Hushed sit down and begin to remember their names.');
        const nine = F.get('f15');
        if (!s.files.includes('f15')) s.files.push('f15');
        pages.push('Beneath the iron seat in the bell chamber, Ren finds one last file. ' + nine.title + '. ' + nine.text);
      }
      if (o.retaken) pages.push('The coalition has taken the Undercroft. The bell is sealed and silent again.' + (o.rang ? '' : ' The Quiet stops spreading, but it doesn\'t lift. People are still out there in it.'));
    } else {
      pages.push(o.why === 'lanternhold' ? 'Lanternhold has fallen. With it goes the last place in the Reach where anyone remembers why they were fighting.' : 'Mara and Ren are both lost to the Quiet. There is no one left to carry the Clapper, and no one left to command.');
    }
    const lost = s.commanders.filter(c => c.lost).map(c => W.info(c.id).short);
    const retaken = Object.entries(s.garrisons).filter(([id, g]) => g.holder === 'coalition' && W.placeById(id).holder === 'hushed').length;
    const treated = s.scp.s049.treated;
    if (treated) pages.push('The physician treated ' + people(treated) + ' of the Hushed. They are calm and well, and they don\'t remember who they were before.');
    pages.push('Days: ' + s.day + '. Lost: ' + (lost.length ? lost.join(', ') : 'no one') + '. Places retaken: ' + retaken + '. Hushed scattered and brought home: ' + people(s.scattered) + '. Files found: ' + s.files.length + ' of ' + F.FILES.length + '.');
    return pages;
  }

  // A recruit's terms, in words: what they ask, or why they won't come yet.
  function termsWords(c, t, deal) {
    const me = W.info(c.id).short, them = W.info(t.id).name, they = W.info(t.id).short;
    switch (deal.kind) {
      case 'guard': return deal.ok ? them + ' will come, but he won\'t leave Wythe unguarded: 100 of ' + me + '\'s people would stay behind.'
        : them + ' won\'t leave Wythe unguarded. Come back with at least 100 people to leave on guard.';
      case 'leave': return them + ' will come, but 100 of her 300 security stay to hold Harrow Dam.';
      case 'day': return them + ' will come, but wants the rest of the day to talk terms. ' + me + '\'s day would end.';
      case 'after': return them + ' answers to Commander Ines Varga, and will join only once Varga is with you.';
      case 'gift': return them + ' will come, and bring their sledge' + (deal.to ? ': ' + me + ' could move faster.' : '.');
      default: return '';
    }
  }

  // Chart course's preview of a march, in words.
  function courseWords(map, c, t, p) {
    const who = W.info(c.id).short;
    if (!p.steps) {
      const why = p.stop && p.stop.kind === 'contact' ? 'Hushed ahead. Use Move ahead to pass them.' : p.stop && p.stop.kind === 'warning' ? p.stop.text : p.stop && p.stop.kind === 'blocked' ? (BLOCK_WORDS[p.stop.block] || 'The way is blocked.') : 'Already there.';
      return t.desc + ' ' + who + ' can\'t set off that way now. ' + why;
    }
    const dark = p.dark && (!p.stop || p.stop.kind !== 'arrived');
    const stop = dark ? ' and run out of daylight' : { ally: ' and meet a possible recruit', arrived: ' and arrive', place: ' and stop ' + whereIs(map, p.end.x, p.end.y), contact: ' and stop with something just ahead',
      blocked: p.stop && p.stop.block === 'night' ? ' and run out of daylight' : p.stop && p.stop.block === 'enemy-ahead' ? ' and stop facing the enemy' : ' and find the way blocked', warning: ' and stop before a dangerous turn' }[p.stop ? p.stop.kind : ''] || '';
    const out = [t.desc, 'Today ' + who + ' would march ' + p.steps + (p.steps === 1 ? ' square' : ' squares') + stop + ', using ' + hours(p.hours) + ' and ' + p.stamina + ' stamina.'];
    if (p.left > 0) out.push(p.left + (p.left === 1 ? ' square' : ' squares') + ' would be left.');
    if (p.rough) out.push('Rough ground slows the way.');
    const danger = [...(p.hushed ? ['about ' + p.hushed + ' Hushed'] : []), ...p.anomalies];
    out.push(danger.length ? 'Known danger near the way: ' + danger.join(', ') + '.' : 'No known danger near the way.');
    return out.join(' ');
  }

  // ── The night forecast in words ──
  const STANCE_NAMES = { press: 'Press the attack', hold: 'Hold', withdraw: 'Withdraw' };
  const tenths = x => Math.round(x * 10);
  function oddsWords(o, f, stance) {
    if (stance === 'withdraw' && !f.garrison) return 'No fight here, though the Hushed may follow.';
    const w = tenths(o.win), l = tenths(o.lose), loss = o.lost < 5 ? ' Few or no losses.' : ' ' + cap(people(o.lost)) + ' of ours lost.';
    if (w >= 10) return 'Almost sure to win.' + loss;
    if (l >= 10) return 'Almost sure to be beaten.' + loss;
    const bits = [];
    if (w > 0) bits.push('about ' + w + ' in 10 to win');
    if (l > 0) bits.push(l + ' in 10 to be beaten');
    if (!bits.length) return 'Neither side will break: still fighting at dawn.' + loss;
    return cap(bits.join(', ')) + (w + l < 10 ? ', otherwise still fighting at dawn.' : '.') + loss;
  }
  function fightName(map, f) {
    const where = f.place ? placeName(f.place) : whereIs(map, f.x, f.y);
    const who = f.who.length ? f.who.map(id => W.info(id).short).join(' and ') : cap(where) + '\'s garrison';
    return { where, who };
  }
  // One line per fight, for the forecast and its buttons.
  function fightLine(map, f) {
    const { where, who } = fightName(map, f);
    return (f.certain ? cap(who) + ' will fight ' : cap(who) + ' will likely be attacked by ') + people(f.foes) + ' Hushed ' + (f.place ? 'at ' + where : where)
      + (f.who.length ? ': ' + STANCE_NAMES[f.stance] + '. ' : '. ') + oddsWords(f.odds, f, f.stance);
  }
  function forecastWords(s, map, fc) {
    const out = [];
    for (const f of fc.fights) out.push(fightLine(map, f));
    if (!fc.fights.length) out.push('No fights are expected tonight.');
    for (const h of fc.heading.filter(h => !fc.fights.some(f => M.steps(f, h) <= 1)).slice(0, 3)) {
      const from = h.near ? ', ' + h.dist + (h.dist === 1 ? ' square ' : ' squares ') + DIR_WORDS[A.sector(W.get(s, h.near), h)] + ' of ' + W.info(h.near).short : '';
      out.push(cap(people(h.people)) + ' Hushed' + from + (h.to ? ', are heading for ' + placeName(h.to) + ', about ' + h.nights + (h.nights === 1 ? ' night' : ' nights') + ' away.'
        : h.hunting ? ', are hunting ' + W.info(h.hunting).short + '.' : h.south ? ', are heading south.' : h.idle === 'hold' ? ', are holding their ground.' : ', are wandering.'));
    }
    const cl = fc.clapper;
    if (cl) {
      const n = W.info(cl.id).short;
      out.push({ deep: 'The deep cells hide ' + n + ' and the Clapper tonight.', caught: 'The dark stain will reach ' + n + ' tonight. Only deep cells can stop it.',
        near: 'The dark stain is ' + cl.dist + ' squares from ' + n + ', who is not in deep cells.', far: 'The dark stain is far from ' + n + ' and the Clapper tonight.' }[cl.risk]);
    }
    out.push(...fc.warnings);
    if (fc.fresh.length) {
      const names = fc.fresh.slice(0, 3).map(id => W.info(id).short).join(', ') + (fc.fresh.length > 3 ? ' and ' + (fc.fresh.length - 3) + ' more' : '');
      out.push(names + ' still ' + (fc.fresh.length === 1 ? 'has' : 'have') + ' more than half the day left.');
    }
    return out;
  }

  return { termsWords, STANCE_NAMES, oddsWords, fightName, fightLine, forecastWords, courseWords, viewFeatures, worldView, view, viewLong, whereIs, status, rosterReady, rosterLine, inFront, BLOCK_WORDS, findWords, reportPages, endPages, hours, people, DIR_WORDS };
});
