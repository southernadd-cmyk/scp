// The winter drill: a guided training level on Lanternhold's small fenced range, a week before the
// story. It uses the same rules as the campaign, with the range layout (map.js), and a list of
// steps. Each step has a page that explains something, then a task; done(s, seen) says when the
// task is finished. seen holds what the player has done since the step began (game.js calls note).
// Also here: the field guide's scenes, one anomaly a short way in front of the camera.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./map.js'), require('./world.js'));
  else root.ReachDrill = factory(root.ReachMap, root.ReachWorld);
})(typeof self !== 'undefined' ? self : this, function (M, W) {
  'use strict';

  const OFF = { x: -99, y: -99 };   // where anomalies that aren't on the range are kept

  // A new drill. then: the campaign mode to start afterwards ('story' or 'full'), or null.
  function create(seed, then = null) {
    M.useLayout('range');
    const at = id => W.placeById(id);
    const start = {
      mara: [at('lanternhold'), 0], ren: [at('lanternhold'), 0],
      fenwick: [at('mast'), 0], tate: [at('mast'), 0], marsh: [at('hut'), 2],
    };
    const commanders = Object.entries(start).map(([id, [p, facing]]) => {
      const c = W.info(id);
      return {
        id, x: p.x, y: p.y, facing, time: W.DAY, stamina: W.MAX_STAMINA,
        agents: c.agents, security: c.security, troopStamina: W.MAX_STAMINA,
        vehicle: c.vehicle, recruited: !!c.recruited, hidden: false, lost: false, away: 0, item: null, kit: null,
      };
    });
    const garrisons = {};
    for (const p of M.PLACES) if (p.stronghold) garrisons[p.id] = { holder: p.holder, people: p.garrison };
    const mast = at('mast'), tower = at('tower'), pen = at('pen'), hut = at('hut');
    return {
      v: 3, seed, mode: 'drill', layout: 'range', day: 1, current: 'mara',
      commanders, garrisons, hushed: [
        // The grey team: two groups standing by their tower.
        { id: 'g1', x: tower.x - 1, y: tower.y - 1, fast: false, people: 40, order: { kind: 'hold' } },
        { id: 'g2', x: tower.x + 1, y: tower.y - 1, fast: false, people: 40, order: { kind: 'hold' } },
      ],
      finds: { [mast.x + ',' + mast.y]: { kind: 'file', file: 'd1' } },
      files: [], over: null,
      scp: {
        s173: { x: pen.x, y: pen.y, contained: true },
        s096: { ...OFF, home: { ...OFF }, hunting: null, nights: 0, contained: true },
        s682: { ...OFF, away: 99 },
        s106: { ...OFF },
        s049: { ...OFF, regard: 50, target: 'north', resting: 99, met: true, treated: 0 },
        s999: { holder: null, x: hut.x, y: hut.y },
      },
      scattered: 0, startHeld: 1, renStart: 0,
      drill: { step: 0, seen: [], then, done: false },
    };
  }

  const near = (a, b) => M.steps(a, b) <= 1;
  const on = (c, p) => c.x === p.x && c.y === p.y;
  const has = (seen, ...evs) => evs.every(e => seen.includes(e));
  const who = (s, id) => W.get(s, id);

  // The steps. panel: a story picture (js/panels.js); scene: an anomaly to show in the view instead.
  // target: the choice the highlight starts on, in the view. open: an extra choice on the page.
  const STEPS = [
    { id: 'drill', title: 'The winter drill', panel: 'day', alt: 'Lanternhold by day, in the snow.', text: [
      'A week before the solstice, Lanternhold runs its winter drill on the fenced range by the site. You are Director Mara Hale. A drill team, the grey team, plays the enemy. Nothing here can really hurt anyone.',
      'The view shows what Mara sees, in a picture and in words. Turning costs nothing. Try it.',
    ], task: 'Turn right or left to look around.', target: 'right', done: (s, seen) => has(seen, 'turn') },

    { id: 'walk', title: 'Moving', panel: 'route', alt: 'A route marked across a map of snowy ground.', text: [
      'Move ahead walks one square the way you face. Each step uses daylight and stamina: more in forest and on hills, less in a vehicle. When daylight runs out, that commander\'s day is over.',
      'Constable Edie Marsh is waiting at the north hut, four squares north-west. Face north-west, then walk there.',
    ], task: 'Walk to the north hut, four squares north-west.', target: 'move', done: s => on(who(s, 'mara'), W.placeById('hut')) },

    { id: 'recruit', title: 'Recruiting', panel: 'command', alt: 'A table with a map and a lamp.', text: [
      'Marsh is from the valley, not the Foundation. People only follow those they trust: the valley\'s people trust Mara, but not Fenwick or Tate.',
      'Actions lists what can be done where you stand. Anything that can\'t be done isn\'t listed.',
    ], task: 'Open Actions and choose Recruit Marsh.', target: 'actions', done: s => who(s, 'marsh').recruited },

    { id: 'troops', title: 'Troops and garrisons', panel: 'command', alt: 'A table with a map and a lamp.', text: [
      'Every commander has people. Agents fight best in the open; security hold places and fight best behind walls. The north hut is an outpost, with a garrison of 200 security.',
      'Raise troops takes 100 of a garrison into your commander\'s squad. Post guard leaves 100 behind. A garrison holds its place at night; a squad moves and attacks.',
    ], task: 'In Actions, choose Raise troops, then Post guard.', target: 'actions', done: (s, seen) => has(seen, 'raise', 'guard') },

    { id: 'squad', title: 'Your squad', panel: 'command', alt: 'A table with a map and a lamp.', text: [
      'You give orders to one commander at a time. Captain Fenwick and Lieutenant Tate are at the range mast, to the east. While Mara stands, the whole squad takes her orders, wherever they are.',
      'Each commander has their own daylight. When one is done, switch to another.',
    ], task: 'Choose Commanders, then Fenwick.', target: 'commanders', done: s => s.current === 'fenwick' },

    { id: 'course', title: 'Chart course', panel: 'route', alt: 'A route marked across a map of snowy ground.', text: [
      'The grey team hold the drill tower, five squares north of Fenwick. You could walk square by square, but Chart course marches for you, as far as today allows.',
      'Pick a target to see what the march would cost: squares, hours, stamina, and any danger near the way. It stops early at places, anomalies and the enemy.',
    ], task: 'In Actions, choose Chart course, then the drill tower, then March.', target: 'actions', done: s => near(who(s, 'fenwick'), W.placeById('tower')) },

    { id: 'attack', title: 'Attack', panel: 'hushed', alt: 'Figures standing in grey fog.', text: [
      'Fenwick is next to the tower. Attack moves onto the enemy\'s square. Nothing is fought by day: battles come at night, wherever your people and the enemy share a square.',
      'Fenwick has 300 agents. The tower holds about 60, with two more groups of the grey team close by.',
    ], task: 'Face the tower, then choose Attack in Actions.', target: 'actions', done: s => on(who(s, 'fenwick'), W.placeById('tower')) },

    { id: 'search', title: 'Searching', panel: 'archive', alt: 'Shelves of archive boxes.', text: [
      'Places often hide things: archive files, vehicles, containment kits and supplies. Tate is still at the range mast, where the range office left a file.',
      'In the valley, some files change the game when found. All of them tell you more.',
    ], task: 'Switch to Tate, then choose Search in Actions.', target: 'commanders', done: s => s.files.includes('d1') },

    { id: 'files', title: 'Files', panel: 'archive', alt: 'Shelves of archive boxes.', text: [
      'Files you find are kept in Pause, under Files. Choose one to hear it again. Objectives, also in Pause, always says what you are trying to do.',
    ], task: 'Open Pause, then Files, and choose the drill sheet.', target: 'pause', done: (s, seen) => has(seen, 'file') },

    { id: 'map', title: 'The map', panel: 'route', alt: 'A route marked across a map of snowy ground.', text: [
      'Map, in Actions, shows the ground from above: your places, your commanders, and the enemy your people can see.',
      'In the valley you only see the enemy near your commanders and garrisons, so the map is never the whole story.',
    ], task: 'Open Actions, then Map.', target: 'actions', done: (s, seen) => has(seen, 'map') },

    { id: 'stance', title: 'Before nightfall', panel: 'dusk', alt: 'Lanternhold at dusk in the snow, one window lit.', text: [
      'When everyone is done, choose Night. First you see the fights coming, with the odds of each. Fenwick will fight at the tower tonight.',
      'Choose how he fights. Press the attack hits harder but loses more people; Hold fights as normal; Withdraw pulls back a square first.',
    ], task: 'Choose Night, then Fenwick\'s fight, and pick a stance.', target: 'night', done: (s, seen) => has(seen, 'stance') },

    { id: 'dawn', title: 'Night and dawn', panel: 'dusk', alt: 'Lanternhold at dusk in the snow, one window lit.', text: [
      'End the day when you\'re ready. At night the enemy moves, battles are fought, and everyone rests. At dawn you hear what happened.',
    ], task: 'Choose End the day.', target: 'end', done: s => s.day >= 2 },

    { id: '999', title: 'SCP-999', scene: 'scp999', text: [
      'Day two: the anomalies. For the drill, each is safely managed. SCP-999 is a friendly orange creature that came out with the hut\'s crew.',
      'Resolve is how steady someone is; in the valley, the Quiet wears it down. Whoever carries SCP-999 keeps their resolve up, and so does anyone on their square.',
    ], task: 'Switch to Mara, then choose Take SCP-999 along in Actions.', target: 'commanders', done: s => s.scp.s999.holder !== null },

    { id: '173', title: 'SCP-173: the planned breach', scene: 'scp173', text: [
      'The sculpture is out of its test pen, four squares north of the hut. It can\'t move while someone near it is watching. Each time you act, if nobody within three squares faces it, it comes closer.',
      'Face north, walk up to it, and recontain it. That needs security with you, so raise troops at the hut first. It takes the rest of the day.',
    ], task: 'Raise troops, face north, walk up to the sculpture, then choose Recontain.', target: 'actions',
    prepare(s) { const z = s.scp.s173, p = W.placeById('pen'); z.contained = false; z.x = p.x; z.y = p.y; s.drill.breach = true; },
    done: s => s.scp.s173.contained },

    { id: '3008', title: 'SCP-3008: the store', scene: 'scp3008', text: [
      'Some doors open onto an endless store. Step in, and an hour later you can come out of any other door. Anyone still inside at nightfall meets the staff.',
      'Tate is at the mast. The store shed is two squares south-west of it; the other door is at the empty barracks, near Lanternhold.',
    ], task: 'Switch to Tate, walk to the store shed, then choose Enter the store in Actions.', target: 'commanders', done: (s, seen) => has(seen, 'store') },

    { id: '106', title: 'Ren and the Clapper', scene: 'scp106', text: [
      'Ren Ashdown remembers everything they have ever seen. Ren keeps Lanternhold\'s oldest secret: a bronze clapper in a lead case, down in the deep cells. Ren can\'t fight or lead troops.',
      'Something follows whoever carries the Clapper: a dark stain in the snow, SCP-106. Deep cells, like Lanternhold\'s, hide it.',
    ], task: 'Choose Commanders, then Ren.', target: 'commanders', done: s => s.current === 'ren' },

    { id: 'guide', title: 'The field guide', panel: 'archive', alt: 'Shelves of archive boxes.', open: 'guide', text: [
      'Some anomalies can\'t be brought onto a training range. The field guide shows every one of them, with what it does and how to deal with it. It is also in Pause, and on the main menu.',
    ], task: 'Open the field guide: Pause, then Field guide.', target: 'pause', done: (s, seen) => has(seen, 'guide') },

    { id: 'signal', title: 'The end of the drill', panel: 'dusk', alt: 'Lanternhold at dusk in the snow, one window lit.', text: [
      'That\'s everything. You have walked, recruited, raised troops, charted a course, attacked, searched, read the map, chosen a stance and met the anomalies.',
      'Choose Night and end the day to finish the drill.',
    ], task: 'Choose Night, then End the day.', target: 'night', done: s => s.day >= 3 },
  ];

  // After the last step: the first silent signal, which leads into the story.
  const FINALE = { title: 'The first signal', panel: 'signal', alt: 'A radio mast in the snow, sending out rings.', text: [
    'At dawn, the range office logs the drill as passed. At 04:12, the Undercroft\'s mast sends a carrier signal with nothing on it, for eleven seconds. Nobody can say who sent it.',
    'Six days later, at dusk on the solstice, the Undercroft stops answering.',
  ] };

  const step = s => STEPS[s.drill.step] || null;
  function note(s, ev) { if (s.drill && !s.drill.seen.includes(ev)) s.drill.seen.push(ev); }
  // If the current step's task is done, move on. Returns the new step (whose page to show), 'end'
  // when the drill is finished, or null.
  function advance(s) {
    const d = s.drill, st = step(s);
    if (!d || d.done || !st || !st.done(s, d.seen)) return null;
    d.step++; d.seen = [];
    const next = step(s);
    if (!next) { d.done = true; return 'end'; }
    if (next.prepare) next.prepare(s);
    return next;
  }
  // The drill's objectives, for Pause.
  function objectives(s) {
    const st = step(s);
    return [
      'The winter drill, a week before the solstice. Take the grey team\'s tower, and learn how everything works.',
      st ? 'Step ' + (s.drill.step + 1) + ' of ' + STEPS.length + ', ' + st.title + ': ' + st.task : 'The drill is done.',
      'To leave the drill, choose Skip training in Pause.',
    ];
  }

  // ── Field guide scenes: open moor, and one thing close in front ──
  // An anomaly (or the Hushed) stands on the commander's own square, which the Unity view draws a few
  // metres ahead; the 2D view gets it as a near feature (extra). The store, and the two that are too
  // big to see whole up close (SCP-096 and SCP-682), stand one square on.
  const SCENE_KINDS = ['scp173', 'scp096', 'scp682', 'scp106', 'scp049', 'scp3008', 'scp999', 'hushed'];
  function scene(kind) {
    const size = 13, cx = 6, cy = 9, store3008 = kind === 'scp3008', apart = ['scp3008', 'scp096', 'scp682'].includes(kind), tx = 6, ty = apart ? 8 : 9;
    const t = (x, y) => {
      if (x <= 0 || y <= 0 || x >= size - 1 || y >= size - 1) return 'perimeter';
      if (kind === 'scp682' && Math.abs(x - tx) <= 2 && y >= ty - 2 && y <= ty) return 'lake';
      if ((y <= 2 && (x + y) % 3 === 0) || (x <= 2 && y % 2 === 0) || (x >= size - 3 && y % 3 === 1)) return 'forest';
      return 'moor';
    };
    const store = kind === 'scp3008' ? { id: 'scene-store', name: 'a store door', kind: 'warehouse', x: tx, y: ty } : null;
    const map = {
      seed: 0, size, layout: 'scene', tiles: [],
      terrain: (x, y) => x < 0 || y < 0 || x >= size || y >= size ? 'perimeter' : t(x, y),
      place: (x, y) => store && x === store.x && y === store.y ? store : null,
      places: store ? [store] : [],
    };
    const s = {
      v: 3, seed: 0, mode: 'drill', layout: 'scene', day: 1, current: 'mara', garrisons: {}, finds: {}, files: [],
      commanders: [{ id: 'mara', x: cx, y: cy, facing: 0, time: W.DAY, stamina: W.MAX_STAMINA, agents: 0, security: 0, troopStamina: W.MAX_STAMINA, recruited: true, lost: false, away: 0 }],
      hushed: kind === 'hushed' ? [{ id: 'h', x: tx, y: ty, people: 60, order: { kind: 'hold' } }] : [],
      scp: {
        s173: kind === 'scp173' ? { x: tx, y: ty, contained: false } : { ...OFF, contained: true },
        s096: kind === 'scp096' ? { x: tx, y: ty, home: { x: tx, y: ty }, hunting: 'mara', nights: 0, contained: false } : { ...OFF, hunting: null, contained: true },
        s682: kind === 'scp682' ? { x: tx, y: ty, away: 0 } : { ...OFF, away: 99 },
        s106: kind === 'scp106' ? { x: tx, y: ty } : { ...OFF },
        s049: kind === 'scp049' ? { x: tx, y: ty, regard: 50, resting: 0 } : { ...OFF },
        s999: kind === 'scp999' ? { holder: null, x: tx, y: ty } : { holder: null, ...OFF },
      },
    };
    return { s, map, c: s.commanders[0], extra: apart ? [] : [{ kind, dist: 1.1, x: 0, people: 60 }] };
  }

  return { STEPS, FINALE, SCENE_KINDS, create, step, note, advance, objectives, scene };
});
