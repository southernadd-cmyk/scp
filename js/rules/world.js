// The game's state and the daytime rules: commanders, time, movement, the Quiet, resolve and the
// actions. Plain data in, plain data out, so it saves as JSON and tests run without a browser.
// See docs/DESIGN.md, "The game's rules".
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./map.js'));
  else root.ReachWorld = factory(root.ReachMap);
})(typeof self !== 'undefined' ? self : this, function (M) {
  'use strict';

  const DAY = 16;                 // half-hours of daylight: eight hours
  const MAX_STAMINA = 100;

  // circle: who they are. trustedBy: the circles that will follow them. answersTo: only these people
  // can recruit them. Troops are in people.
  const COMMANDERS = [
    { id: 'mara', name: 'Director Mara Hale', short: 'Mara', home: 'lanternhold', circle: 'foundation', trustedBy: ['foundation', 'valley'], resolve: 95, skill: 4, hardiness: 70, agents: 100, security: 0, vehicle: true, recruited: true, job: 'command' },
    { id: 'ren', name: 'Ren Ashdown', short: 'Ren', home: 'lanternhold', circle: 'foundation', trustedBy: [], resolve: 100, skill: 1, hardiness: 85, agents: 0, security: 0, vehicle: false, recruited: true, immune: true, job: 'bell' },
    { id: 'fenwick', name: 'Captain Idris Fenwick', short: 'Fenwick', home: 'lanternhold', circle: 'foundation', trustedBy: ['foundation'], resolve: 80, skill: 8, hardiness: 75, agents: 300, security: 0, vehicle: true, recruited: true, job: 'assault' },
    { id: 'tate', name: 'Lieutenant Corin Tate', short: 'Tate', home: 'lanternhold', circle: 'foundation', trustedBy: ['foundation'], resolve: 75, skill: 6, hardiness: 65, agents: 150, security: 0, vehicle: true, recruited: true, job: 'scout' },
    { id: 'lisle', name: 'Dr. Hanna Lisle', short: 'Lisle', home: 'kestrel', circle: 'foundation', trustedBy: ['foundation'], resolve: 45, skill: 2, hardiness: 50, agents: 0, security: 150, vehicle: false, job: 'medic' },
    { id: 'baptiste', name: 'Sergeant Oduya Baptiste', short: 'Baptiste', home: 'dam', circle: 'foundation', trustedBy: ['foundation'], resolve: 85, skill: 7, hardiness: 80, agents: 0, security: 300, vehicle: false, job: 'holdfast' },
    { id: 'moth', name: 'Moth', short: 'Moth', home: 'ashcombe', circle: 'hand', trustedBy: ['hand'], answersTo: ['ren'], resolve: 70, skill: 6, hardiness: 70, agents: 150, security: 0, vehicle: false, job: 'smuggler' },
    { id: 'varga', name: 'Commander Ines Varga', short: 'Varga', home: 'hobs', circle: 'coalition', trustedBy: ['coalition'], answersTo: ['mara'], resolve: 80, skill: 8, hardiness: 75, agents: 250, security: 0, vehicle: true, job: 'coalition' },
    { id: 'price', name: 'Father Aled Price', short: 'Price', home: 'wythe', circle: 'valley', trustedBy: ['valley'], resolve: 80, skill: 2, hardiness: 60, agents: 0, security: 120, vehicle: false, job: 'shepherd' },
    { id: 'kell', name: 'Ada and Bram Kell', short: 'the Kells', home: 'pike', circle: 'valley', trustedBy: ['valley'], resolve: 60, skill: 2, hardiness: 55, agents: 0, security: 40, vehicle: false, job: 'sled' },
    { id: 'okafor', name: 'Director Ruth Okafor', short: 'Okafor', home: 'corran', circle: 'foundation', trustedBy: ['foundation'], resolve: 70, skill: 4, hardiness: 65, agents: 50, security: 200, vehicle: true, job: 'second' },
    { id: 'dace', name: 'Chief Tomas Dace', short: 'Dace', home: 'rime', circle: 'foundation', trustedBy: ['foundation'], resolve: 55, skill: 5, hardiness: 60, agents: 0, security: 150, vehicle: false, job: 'containment' },
    { id: 'imrie', name: 'Agent Sela Imrie', short: 'Imrie', home: 'linnet', circle: 'foundation', trustedBy: ['foundation'], resolve: 65, skill: 6, hardiness: 60, agents: 100, security: 50, vehicle: true, job: 'investigator' },
    { id: 'harker', name: 'Chief Nils Harker', short: 'Harker', home: 'garth', circle: 'foundation', trustedBy: ['foundation'], resolve: 60, skill: 5, hardiness: 65, agents: 0, security: 150, vehicle: false, job: 'fortifier' },
    { id: 'quill', name: 'Dr. Owen Quill', short: 'Quill', home: 'hask', circle: 'foundation', trustedBy: ['foundation'], resolve: 50, skill: 3, hardiness: 55, agents: 0, security: 120, vehicle: false, job: 'researcher' },
    { id: 'marsh', name: 'Constable Edie Marsh', short: 'Marsh', home: 'ashby', circle: 'valley', trustedBy: ['valley'], resolve: 70, skill: 4, hardiness: 70, agents: 0, security: 80, vehicle: false, job: 'local' },
    { id: 'rowe', name: 'Engineer Kit Rowe', short: 'Rowe', home: 'skell', circle: 'foundation', trustedBy: ['foundation'], resolve: 60, skill: 3, hardiness: 60, agents: 0, security: 60, vehicle: true, job: 'mechanic' },
    { id: 'abara', name: 'Agent Chidi Abara', short: 'Abara', home: 'evenlode', circle: 'foundation', trustedBy: ['foundation'], resolve: 70, skill: 7, hardiness: 65, agents: 120, security: 0, vehicle: true, job: 'hunter' },
    { id: 'fenn', name: 'Warden Lise Fenn', short: 'Fenn', home: 'hethel', circle: 'valley', trustedBy: ['valley'], resolve: 65, skill: 3, hardiness: 60, agents: 0, security: 100, vehicle: false, job: 'hardy' },
    { id: 'vos', name: 'Field Lead Ana Vos', short: 'Vos', home: 'fane', circle: 'coalition', trustedBy: ['coalition'], answersTo: ['mara', 'varga'], resolve: 75, skill: 7, hardiness: 70, agents: 150, security: 0, vehicle: true, job: 'pathfinder' },
  ];

  // Each commander's job: the one thing only they do. [name, what it does] (also in How to Play).
  const JOBS = {
    command: ['Command', 'Orders the whole squad, wherever they are.'],
    bell: ['The bell', 'The Quiet can\'t touch Ren, who carries the Clapper to the bell. Ren can\'t fight.'],
    assault: ['Assault', 'Always fights as if pressing the attack, at no extra cost.'],
    scout: ['Scout', 'Sees the Hushed two squares further than anyone else.'],
    holdfast: ['Holdfast', 'His troops fight as if behind walls, wherever they stand.'],
    fortifier: ['Fortifier', 'Where he is, you have double walls and fewer losses.'],
    medic: ['Medic', 'Everyone on her square wakes with full stamina.'],
    hardy: ['Hardy', 'Her troops never tire, on the march or in battle.'],
    shepherd: ['Shepherd', 'Can raise 50 villagers at a village or chapel, once at each.'],
    local: ['Local', 'If a search finds nothing, she knows where to look.'],
    coalition: ['Coalition', 'Raises 200 troops at a time instead of 100.'],
    pathfinder: ['Pathfinder', 'Crosses forest and fells as easily as open moor.'],
    mechanic: ['Mechanic', 'Can rig a sled for a commander on her square who has no vehicle.'],
    sled: ['Sled', 'Bring a vehicle for whoever recruits them.'],
    second: ['Second in command', 'If Mara is gone, commanders within six squares of her can still be given orders.'],
    containment: ['Containment', 'Can recontain the sculpture without a security unit or a crate.'],
    researcher: ['Researcher', 'Sees anomalies twice as far off; the physician heeds him.'],
    hunter: ['Hunter', 'Can stop SCP-096 without a hood, for herself or anyone on her square.'],
    investigator: ['Investigator', 'A file he finds shows all the Hushed today.'],
    smuggler: ['Smuggler', 'Can hide with her people, and move while hidden.'],
  };
  const hasJob = (c, j) => !!c && info(c.id).job === j;

  // Things to find, placed at the start. file: an archive file id (see js/rules/files.js).
  const FINDS = [
    ['lanternhold', { kind: 'file', file: 'f2' }], ['pike', { kind: 'file', file: 'f1' }], ['ashby', { kind: 'file', file: 'f3' }],
    ['rime', { kind: 'file', file: 'f4' }], ['corran', { kind: 'file', file: 'f5' }], ['merrow', { kind: 'file', file: 'f6' }],
    ['blacktarn', { kind: 'file', file: 'f7' }], ['carrow', { kind: 'file', file: 'f8' }],
    ['skell', { kind: 'vehicle' }], ['linnet', { kind: 'vehicle' }], ['garth', { kind: 'vehicle' }],
    ['hethel', { kind: 'scp500' }], ['kestrel', { kind: 'supplies' }], ['hask', { kind: 'supplies' }], ['wythe', { kind: 'file', file: 'f10' }],
    ['dam', { kind: 'file', file: 'f11' }], ['hollin', { kind: 'file', file: 'f12' }], ['coldfell', { kind: 'file', file: 'f13' }], ['brindle', { kind: 'file', file: 'f14' }],
    ['harl', { kind: 'cold' }], ['greymen', { kind: 'spare' }], ['ashcombe', { kind: 'spare' }], ['wick', { kind: 'lost' }],
    ['thorn', { kind: 'kit', kit: 'hood' }], ['saltash', { kind: 'kit', kit: 'light' }], ['hobs', { kind: 'kit', kit: 'crate' }], ['quarry', { kind: 'kit', kit: 'light' }],
    ['evenlode', { kind: 'rumour' }], ['fane', { kind: 'rumour' }], ['warehouse', { kind: 'rumour' }],
  ];

  // Files that change the game when found (the words are in files.js). deep: Chart course offers
  // deep cells to whoever carries the Clapper; kits: and the nearest containment kit; valley: any
  // Foundation commander can recruit the valley's people; moth: Moth answers to Mara; sight: every
  // column of the Hushed can be seen for two nights.
  const FILE_EFFECTS = { f2: 'deep', f4: 'kits', f6: 'sight', f10: 'valley', f13: 'moth', f14: 'sight' };
  function learn(s, file) {
    const e = FILE_EFFECTS[file];
    if (!e) return null;
    s.know = s.know || {};
    if (e === 'sight') s.intel = s.day + 1; else s.know[e] = true;
    return e;
  }
  const knows = (s, what) => !!(s.know && s.know[what]);

  const key = (x, y) => x + ',' + y;
  const placeById = id => M.PLACES.find(p => p.id === id);

  // A new campaign. mode: 'story' (no way to lose) or 'full'.
  function create(seed, mode) {
    const r = M.rng(seed ^ 0x5eed);
    const commanders = COMMANDERS.map(c => {
      const home = placeById(c.home);
      return {
        id: c.id, x: home.x, y: home.y, facing: 0, time: DAY, stamina: MAX_STAMINA,
        agents: c.agents, security: c.security, troopStamina: MAX_STAMINA,
        vehicle: c.vehicle, recruited: !!c.recruited, hidden: false, lost: false, away: 0, item: c.id === 'ren' ? 'clapper' : null, kit: null,
      };
    });
    const garrisons = {};
    for (const p of M.PLACES) if (p.stronghold) garrisons[p.id] = { holder: p.holder, people: p.garrison };
    const finds = {};
    for (const [id, f] of FINDS) { const p = placeById(id); finds[key(p.x, p.y)] = f; }

    // About a hundred units of the Hushed, gathered around the places they hold.
    const map = M.generate(seed);
    const sources = M.PLACES.filter(p => p.holder === 'hushed');
    const hushed = [];
    const targets = ['mara', 'mara', 'mara', 'fenwick', 'tate', 'lisle', 'baptiste', 'dace', 'okafor', 'imrie'];
    for (let i = 0; i < 100; i++) {
      const src = sources[i % sources.length];
      let x, y, tries = 0;
      do { x = src.x + Math.floor(r() * 7) - 3; y = src.y + Math.floor(r() * 7) - 3; tries++; }
      while ((map.terrain(x, y) === 'perimeter' || map.terrain(x, y) === 'lake') && tries < 20);
      const roll = r();
      const order = roll < 0.6 ? { kind: 'march', to: null }
        : roll < 0.75 ? { kind: 'wander' }
        : roll < 0.85 ? { kind: 'hold' }
        : { kind: 'pursue', target: targets[Math.floor(r() * targets.length)] };
      hushed.push({ id: 'h' + i, x, y, fast: r() < 0.3, people: 40 + Math.floor(r() * 25) * 5, order });
    }
    return {
      v: 3, seed, mode, day: 1, current: 'mara',
      commanders, garrisons, finds, hushed,
      files: [], over: null,
      // The anomalies (see js/rules/anomalies.js).
      scp: {
        s173: { x: 26, y: 30, contained: false },
        s096: { x: 11, y: 24, home: { x: 11, y: 24 }, hunting: null, nights: 0, contained: false },
        s682: { x: 49, y: 33, away: 0 },
        s106: { x: 32, y: 6 },
        s049: { x: 52, y: 46, regard: 50, target: 'north', resting: 0, met: false, treated: 0 },
        s999: { holder: null, x: 32, y: 58 },
      },
      scattered: 0, startHeld: Object.values(garrisons).filter(g => g.holder === 'hushed').length,
      renStart: M.dist(placeById('lanternhold'), placeById('undercroft')),
    };
  }

  const info = id => COMMANDERS.find(c => c.id === id);
  const get = (s, id) => s.commanders.find(c => c.id === id);
  const active = c => c.recruited && !c.lost && c.away === 0;
  const maraActive = s => active(get(s, 'mara'));
  // The Anchor: with Mara active, any recruited commander can be given orders. Without her, only
  // Ren can (and Mara, should she come back).
  // Okafor (second in command) keeps those within six squares of her under orders without Mara.
  const controllable = (s, c) => {
    if (!active(c)) return false;
    if (maraActive(s) || c.id === 'ren' || c.id === 'mara') return true;
    const ok = s.commanders.find(o => hasJob(o, 'second') && active(o));
    return !!ok && M.steps(ok, c) <= 6;
  };

  // ── The Quiet and resolve ────────────────────────────────
  const QUIET_WORDS = ['clear', 'faint', 'light', 'grey', 'heavy', 'thick', 'deep', 'smothering'];
  const RESOLVE_WORDS = ['utterly lost', 'very lost', 'lost', 'uneasy', 'steady', 'resolute', 'very resolute', 'utterly resolute'];
  const SLOW = { story: 0.75, full: 1 };

  function quiet(s, x, y) {
    if (s.mode === 'drill') return 0;   // a week before the bell, there is no Quiet
    const under = placeById('undercroft');
    let q = 100 - M.dist({ x, y }, under) * 1.15;
    const held = Object.values(s.garrisons).filter(g => g.holder === 'hushed').length;
    q += (held - s.startHeld) * 3;
    const mara = get(s, 'mara');
    if (active(mara)) q -= Math.max(0, 30 - 3 * M.dist({ x, y }, mara));
    let masts = 0;
    for (const p of M.PLACES) if (p.kind === 'mast' && M.dist(p, { x, y }) <= 4 && !hushedOn(s, p.x, p.y).length) masts += 10;
    q -= Math.min(20, masts);
    const ren = get(s, 'ren');
    if (!ren.lost && ren.item === 'clapper') q -= Math.max(0, (s.renStart - M.dist(ren, under)) / s.renStart) * 25;
    q *= SLOW[s.mode] || 1;
    return Math.max(0, Math.min(100, Math.round(q)));
  }
  const quietWord = q => QUIET_WORDS[Math.min(7, Math.floor(q / 12.5))];

  function resolveStep(s, c) {
    if (info(c.id).immune) return 7;
    let base = info(c.id).resolve;
    const pet = s.scp.s999;
    if (pet.holder === c.id) base += 30;
    let step = Math.floor((base - quiet(s, c.x, c.y) + 50) / 15);
    // SCP-999 at the top of its holder's scale lifts everyone on the same square a step too.
    if (pet.holder && pet.holder !== c.id) {
      const h = get(s, pet.holder);
      if (active(h) && h.x === c.x && h.y === c.y && resolveStep(s, h) === 7) step += 1;
    }
    return Math.max(0, Math.min(7, step));
  }

  // ── Looking and moving ───────────────────────────────────
  const hushedOn = (s, x, y) => s.hushed.filter(h => h.x === x && h.y === y && h.people > 0);
  const commandersOn = (s, x, y) => s.commanders.filter(c => c.x === x && c.y === y && active(c));
  const ahead = c => ({ x: c.x + M.DIRS[c.facing][0], y: c.y + M.DIRS[c.facing][1] });
  // SCP-173 and SCP-682 stand in the way; the others don't.
  const scpAt = (s, x, y) => {
    const z = s.scp;
    if (!z.s173.contained && z.s173.x === x && z.s173.y === y) return 'scp173';
    if (z.s682.away === 0 && z.s682.x === x && z.s682.y === y) return 'scp682';
    return null;
  };
  const enemyAt = (s, x, y) => {
    const p = M.PLACES.find(q => q.x === x && q.y === y);
    return hushedOn(s, x, y).length > 0 || (p && s.garrisons[p.id] && s.garrisons[p.id].holder === 'hushed');
  };

  function moveCost(map, c, to) {
    const diagonal = M.DIRS[c.facing][0] !== 0 && M.DIRS[c.facing][1] !== 0;
    let cost = diagonal ? 3 : 2;
    if (!c.vehicle) cost *= 2;
    const t = map.terrain(to.x, to.y);
    return cost + (hasJob(c, 'pathfinder') && (t === 'forest' || t === 'fell') ? 0 : M.TERRAIN[t].extra);
  }

  // Why this commander can't step forward, or null if they can.
  function moveBlock(s, map, c) {
    const to = ahead(c);
    if (c.hidden && !hasJob(c, 'smuggler')) return 'hidden';
    if (c.stamina <= 0) return 'exhausted';
    if (c.time <= 0) return 'night';
    if (M.TERRAIN[map.terrain(to.x, to.y)].blocked) return 'perimeter';
    const thing = scpAt(s, to.x, to.y);
    if (thing) return thing;
    if (!info(c.id).immune) {
      if (enemyAt(s, to.x, to.y)) return 'enemy-ahead';
      if (enemyAt(s, c.x, c.y) && c.time < DAY) return 'locked';
    }
    return null;
  }

  function spend(c, cost) {
    c.time = Math.max(0, c.time - cost);
    c.stamina = Math.max(0, c.stamina - cost);
    if (!hasJob(c, 'hardy')) c.troopStamina = Math.max(0, c.troopStamina - cost);
  }

  function move(s, map, c) {
    const block = moveBlock(s, map, c);
    if (block) return { ok: false, block };
    const to = ahead(c), cost = moveCost(map, c, to);
    c.x = to.x; c.y = to.y; delete c.stance;
    spend(c, cost);
    return { ok: true, cost };
  }

  // Attack: step into the square ahead, where the Hushed are. Battle comes at night.
  function attackBlock(s, map, c) {
    const to = ahead(c);
    if (info(c.id).immune) return 'ren';
    if (c.hidden) return 'hidden';
    if (scpAt(s, to.x, to.y) === 'scp173') return 'scp173';
    if (!enemyAt(s, to.x, to.y) && scpAt(s, to.x, to.y) !== 'scp682') return 'no-enemy';
    if (resolveStep(s, c) === 0) return 'resolve';
    if (c.time <= 0) return 'night';
    if (c.stamina <= 0) return 'exhausted';
    if (enemyAt(s, c.x, c.y)) return 'engaged';
    return null;
  }
  function attack(s, map, c) {
    const block = attackBlock(s, map, c);
    if (block) return { ok: false, block };
    const to = ahead(c), cost = moveCost(map, c, to);
    c.x = to.x; c.y = to.y; delete c.stance;
    spend(c, cost);
    return { ok: true };
  }

  // ── Actions ──────────────────────────────────────────────
  // Whether c could recruit t, wherever they are.
  function trusts(s, c, t) {
    const me = info(c.id), ti = info(t.id);
    if (ti.answersTo) return ti.answersTo.includes(c.id) || (t.id === 'moth' && c.id === 'mara' && knows(s, 'moth'));
    return me.trustedBy.includes(ti.circle) || (ti.circle === 'valley' && me.circle === 'foundation' && knows(s, 'valley'));
  }
  function recruitable(s, c) {
    if (!active(c)) return [];
    return s.commanders.filter(t => !t.recruited && !t.lost && t.x === c.x && t.y === c.y && t.id !== c.id).filter(t => trusts(s, c, t));
  }
  // Some people come with terms. Returns null, or {kind, ok} (ok false: they won't come yet).
  // guard: 100 of the recruiter's people stay behind; leave: 100 of theirs stay at home; day: the
  // recruiter's day ends; after: they wait for someone else to join first; gift: they bring a vehicle.
  function terms(s, c, t) {
    switch (t.id) {
      case 'price': return { kind: 'guard', ok: c.agents + c.security >= 100 };
      case 'baptiste': return { kind: 'leave', ok: true };
      case 'varga': return { kind: 'day', ok: true };
      case 'vos': return { kind: 'after', who: 'varga', ok: get(s, 'varga').recruited };
      case 'kell': return { kind: 'gift', ok: true, to: !c.vehicle && !info(c.id).immune };
      default: return null;
    }
  }
  function recruit(s, c, targetId) {
    const t = recruitable(s, c).find(x => x.id === targetId);
    if (!t) return { ok: false };
    const deal = terms(s, c, t);
    if (deal && !deal.ok) return { ok: false, terms: deal };
    if (deal) {
      if (deal.kind === 'guard') { const sec = Math.min(100, c.security); c.security -= sec; c.agents -= 100 - sec; }
      if (deal.kind === 'leave') { t.security = Math.max(0, t.security - 100); const g = s.garrisons.dam; if (g && g.holder === 'coalition') g.people += 100; }
      if (deal.kind === 'day') c.time = 0;
      if (deal.kind === 'gift') { if (deal.to) c.vehicle = true; else t.vehicle = true; }
    }
    t.recruited = true;
    return { ok: true, who: t, terms: deal };
  }

  const placeAt = (x, y) => M.PLACES.find(p => p.x === x && p.y === y) || null;
  function friendlyGarrison(s, c) {
    const p = placeAt(c.x, c.y);
    return p && s.garrisons[p.id] && s.garrisons[p.id].holder === 'coalition' ? { place: p, g: s.garrisons[p.id] } : null;
  }
  const canLead = c => !info(c.id).immune;
  // How many a raise takes: 100, or 200 for Varga (coalition). Price (shepherd) raises 50
  // villagers once at each village or chapel, which have no garrison.
  const raiseSize = c => hasJob(c, 'coalition') ? 200 : 100;
  function villageHere(s, c) {
    const p = placeAt(c.x, c.y);
    return hasJob(c, 'shepherd') && p && (p.kind === 'village' || p.kind === 'chapel') && !(s.villagers || []).includes(p.id) && !enemyAt(s, c.x, c.y) ? p : null;
  }
  function canRaise(s, c) {
    if (!canLead(c) || c.security >= 1000) return false;
    if (villageHere(s, c)) return true;
    const f = friendlyGarrison(s, c);
    return !!f && f.g.people >= 125;   // a garrison keeps at least 25
  }
  function raise(s, c) {
    if (!canRaise(s, c)) return { ok: false };
    const v = villageHere(s, c);
    if (v) { s.villagers = [...(s.villagers || []), v.id]; c.security += 50; return { ok: true, place: v, n: 50, villagers: true }; }
    const f = friendlyGarrison(s, c), n = f.g.people >= raiseSize(c) + 25 ? raiseSize(c) : 100;
    f.g.people -= n; c.security += n;
    return { ok: true, place: f.place, n };
  }
  function canGuard(s, c) { return !!friendlyGarrison(s, c) && c.security >= 100; }
  function guard(s, c) {
    if (!canGuard(s, c)) return { ok: false };
    const f = friendlyGarrison(s, c);
    f.g.people += 100; c.security -= 100;
    return { ok: true, place: f.place };
  }

  const canHide = c => !c.hidden && !info(c.id).immune && (c.agents + c.security === 0 || hasJob(c, 'smuggler'));
  function hide(c, on) { if (on ? canHide(c) : c.hidden) { c.hidden = on; return { ok: true }; } return { ok: false }; }

  // Marsh (local): the nearest find worth having, by distance and direction.
  const GOOD = ['file', 'vehicle', 'kit', 'supplies', 'scp500', 'spare'];
  function tip(s, c) {
    const best = Object.entries(s.finds).filter(([, f]) => GOOD.includes(f.kind))
      .map(([k, f]) => { const [x, y] = k.split(',').map(Number); return { x, y, what: f.kind, d: M.steps(c, { x, y }) }; })
      .sort((a, b) => a.d - b.d)[0];
    return best ? { kind: 'tip', x: best.x, y: best.y, what: best.what, d: best.d } : { kind: 'nothing' };
  }
  // Rowe (mechanic) rigs a sled for someone on her square without a vehicle: half her day.
  const rigFor = (s, c) => hasJob(c, 'mechanic') && active(c) && c.time >= DAY / 2 && !c.hidden ? s.commanders.filter(o => o.id !== c.id && active(o) && o.recruited && o.x === c.x && o.y === c.y && !o.vehicle && !info(o.id).immune) : [];
  function rig(s, c, id) {
    const o = rigFor(s, c).find(x => x.id === id);
    if (!o) return { ok: false };
    o.vehicle = true; c.time -= DAY / 2;
    return { ok: true, who: o };
  }

  // Search: whatever is here. Returns {kind, ...} or {kind: 'nothing'}.
  function search(s, c) {
    if (c.hidden) return { kind: 'hidden' };
    const k = key(c.x, c.y), f = s.finds[k];
    if (!f) return hasJob(c, 'local') ? tip(s, c) : { kind: 'nothing' };
    delete s.finds[k];
    switch (f.kind) {
      case 'file': {
        if (!s.files.includes(f.file)) s.files.push(f.file);
        const seen = hasJob(c, 'investigator');
        if (seen) s.intel = Math.max(s.intel || 0, s.day);
        return { kind: 'file', file: f.file, effect: learn(s, f.file), investigated: seen };
      }
      case 'vehicle': if (c.vehicle || info(c.id).immune) { s.finds[k] = f; return { kind: 'vehicle-unused' }; } c.vehicle = true; return { kind: 'vehicle' };
      case 'supplies': c.stamina = Math.min(MAX_STAMINA, c.stamina + 30); c.troopStamina = Math.min(MAX_STAMINA, c.troopStamina + 30); return { kind: 'supplies' };
      case 'scp500': c.stamina = MAX_STAMINA; c.troopStamina = MAX_STAMINA; return { kind: 'scp500' };
      case 'kit': {
        const old = c.kit;
        c.kit = f.kit;
        if (old) s.finds[k] = { kind: 'kit', kit: old };
        return { kind: 'kit', kit: f.kit, old };
      }
      case 'cold': c.stamina = 0; c.troopStamina = 0; return { kind: 'cold' };
      case 'spare': c.time = DAY; return { kind: 'spare' };
      case 'lost': c.time = 0; return { kind: 'lost' };
      case 'rumour': {
        const unrecruited = s.commanders.filter(t => !t.recruited && !t.lost);
        const t = unrecruited[Math.floor(M.rng(s.seed + s.day + c.x * 64 + c.y)() * unrecruited.length)];
        return t ? { kind: 'rumour', who: t } : { kind: 'nothing' };
      }
      default: return { kind: 'nothing' };
    }
  }

  return {
    DAY, MAX_STAMINA, COMMANDERS, QUIET_WORDS, RESOLVE_WORDS,
    create, info, get, active, controllable, maraActive,
    quiet, quietWord, resolveStep, scpAt, hushedOn, commandersOn, ahead, enemyAt, placeAt, placeById,
    moveCost, moveBlock, spend, move, attackBlock, attack,
    JOBS, hasJob, raiseSize, villageHere, rigFor, rig, tip,
    FILE_EFFECTS, learn, knows, trusts, terms, recruitable, recruit, canRaise, raise, canGuard, guard, canHide, hide, search, friendlyGarrison,
  };
});
