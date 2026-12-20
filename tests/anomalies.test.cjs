const test = require('node:test');
const assert = require('node:assert');
const M = require('../js/rules/map.js');
const W = require('../js/rules/world.js');
const N = require('../js/rules/night.js');
const A = require('../js/rules/anomalies.js');
const D = require('../js/rules/describe.js');

// A quiet valley: no Hushed, everyone but the named commanders out of the way.
function setup(mode = 'full', seed = 77) {
  const s = W.create(seed, mode), map = M.generate(seed);
  s.hushed = [];
  for (const c of s.commanders) { c.x = 60; c.y = 60; }
  // Park the anomalies far from the test area unless a test places them.
  Object.assign(s.scp.s173, { x: 3, y: 3 });
  Object.assign(s.scp.s096, { x: 60, y: 3, home: { x: 60, y: 3 } });
  Object.assign(s.scp.s106, { x: 3, y: 60 });
  Object.assign(s.scp.s049, { x: 58, y: 3 });
  return { s, map, r: M.rng(5) };
}
const put = (c, x, y, facing = 0) => Object.assign(c, { x, y, facing, recruited: true });

test('SCP-173 stays still while watched and moves when nobody is facing it', () => {
  const { s, map } = setup();
  const f = W.get(s, 'fenwick');
  put(f, 30, 30, 0);
  Object.assign(s.scp.s173, { x: 30, y: 27 });
  A.day(s, map);
  assert.deepStrictEqual([s.scp.s173.x, s.scp.s173.y], [30, 27]);
  f.facing = 4;
  const said = A.day(s, map);
  assert.deepStrictEqual([s.scp.s173.x, s.scp.s173.y], [30, 28]);
  assert.match(said.join(' '), /moved closer/);
});

test('SCP-173 reaching a commander loses them; the turn warning comes first', () => {
  const { s, map } = setup();
  const f = W.get(s, 'fenwick');
  put(f, 30, 30, 0);
  Object.assign(s.scp.s173, { x: 30, y: 29 });
  assert.match(A.turnWarning(s, f, 1), /let it move/);
  f.facing = 4;
  A.day(s, map);
  assert.ok(f.lost);
});

test('SCP-173 blocks the way and can be recontained with a security unit', () => {
  const { s, map } = setup();
  const f = W.get(s, 'tate');
  put(f, 30, 30, 0);
  Object.assign(s.scp.s173, { x: 30, y: 29 });
  assert.strictEqual(W.moveBlock(s, map, f), 'scp173');
  assert.strictEqual(A.canRecontain(s, f), false, 'no security unit yet');
  f.security = 100;
  assert.ok(A.recontain(s, f));
  assert.ok(s.scp.s173.contained);
  assert.strictEqual(f.time, 0);
});

test('looking at SCP-096 sets it off; reaching a site saves you', () => {
  const { s, map, r } = setup();
  const f = W.get(s, 'fenwick');
  put(f, 9, 40, 2);                    // Site Corran, facing east
  Object.assign(s.scp.s096, { x: 13, y: 40 });
  assert.match(A.warnings(s, map, Object.assign({}, f, { facing: 1 })).join(' '), /Don't look east/);
  assert.match(A.turnWarning(s, Object.assign({}, f, { facing: 1 }), 2), /looking at it/);
  A.day(s, map);
  assert.strictEqual(s.scp.s096.hunting, 'fenwick');
  A.night(s, map, r);
  assert.strictEqual(s.scp.s096.hunting, null);
  assert.ok(!f.lost);
});

test('SCP-096 takes someone out in the open, unless they carry the hood', () => {
  for (const kit of [null, 'hood']) {
    const { s, map, r } = setup();
    const f = W.get(s, 'fenwick');
    put(f, 30, 50, 0); f.kit = kit;
    Object.assign(s.scp.s096, { x: 30, y: 46, hunting: 'fenwick', nights: 2 });
    A.night(s, map, r);
    assert.strictEqual(f.lost, !kit);
    assert.strictEqual(s.scp.s096.contained, !!kit);
  }
});

test('SCP-682 scatters a small force and is driven off by five hundred', () => {
  for (const people of [200, 600]) {
    const { s, map, r } = setup();
    const spot = A.lakeSquares(map)[2];
    Object.assign(s.scp.s682, spot);
    const f = W.get(s, 'fenwick'), v = W.get(s, 'varga');
    for (const c of [f, v]) { put(c, spot.x, spot.y); c.agents = people / 2; c.security = 0; }
    const said = [];
    A.fight682(s, map, r, t => said.push(t));
    if (people >= 500) { assert.strictEqual(s.scp.s682.away, 3); assert.ok(f.agents > 0 && f.agents < 300); }
    else { assert.strictEqual(f.agents + v.agents, 0); assert.ok(!(f.x === spot.x && f.y === spot.y), 'thrown back off the ice'); }
    assert.strictEqual(said.length, 1);
    assert.ok(!f.lost);
  }
});

test('SCP-106 hunts the Clapper, takes Ren, and Ren comes back with it', () => {
  const { s, map } = setup();
  const ren = W.get(s, 'ren');
  put(ren, 30, 30);
  Object.assign(s.scp.s106, { x: 30, y: 26 });
  W.get(s, 'mara').x = 32; W.get(s, 'mara').y = 58;
  N.night(s, map);
  assert.ok(ren.away > 0 && ren.takenBy === '106');
  assert.strictEqual(ren.item, 'clapper');
  assert.ok(M.steps(s.scp.s106, { x: 30, y: 30 }) >= 24, 'it sinks far away afterwards');
  let back = null;
  for (let i = 0; i < 5 && !back; i++) back = N.night(s, map).find(e => e.kind === 'back');
  assert.ok(back && back.taken);
  assert.strictEqual(ren.away, 0);
  assert.strictEqual(ren.stamina, 0);
});

test('deep cells break SCP-106\'s trail for a night', () => {
  const { s, map, r } = setup();
  const ren = W.get(s, 'ren'), rime = W.placeById('rime');
  put(ren, rime.x, rime.y);
  Object.assign(s.scp.s106, { x: rime.x, y: rime.y - 3 });
  const ev = A.night(s, map, r);
  assert.strictEqual(ren.away, 0);
  assert.match(ev.map(e => e.text).join(' '), /trail goes cold/);
});

test('the physician treats the Hushed and takes commanders whose resolve has failed', () => {
  const { s, map, r } = setup();
  Object.assign(s.scp.s049, { x: 32, y: 12 });
  s.hushed = [{ id: 'h', x: 32, y: 11, people: 80, fast: false, order: { kind: 'hold' } }];
  const lisle = W.get(s, 'lisle'), tate = W.get(s, 'tate');
  put(lisle, 33, 10); put(tate, 31, 58);
  const ev = A.night(s, map, r);
  assert.strictEqual(s.hushed.length, 0);
  assert.strictEqual(s.scp.s049.treated, 80);
  assert.ok(lisle.lost, 'Lisle\'s resolve has failed this close to the Undercroft');
  assert.ok(ev.length >= 1);
  assert.ok(!tate.lost);
});

test('speaking to the physician changes its regard; sending it away rests it', () => {
  const { s, map } = setup();
  const d = s.scp.s049;
  const lisle = W.get(s, 'lisle');
  put(lisle, d.x, d.y);
  assert.strictEqual(A.meet(s, lisle), 'f9');
  assert.ok(s.files.includes('f9'));
  assert.strictEqual(A.meet(s, lisle), null, 'the letter is read only once');
  A.speak049(s, 'south');
  assert.strictEqual(d.regard, 60);
  A.speak049(s, 'leave');
  assert.strictEqual(d.regard, 35);
  assert.strictEqual(d.resting, 3);
  d.regard = 20;
  assert.strictEqual(A.threshold(s), 2);
  assert.ok(D.view(s, map, lisle).length > 0);
});

test('SCP-3008: an hour to any door by day; at night only a light kit gets you out', () => {
  const { s, map, r } = setup();
  const ren = W.get(s, 'ren'), wh = W.placeById('warehouse');
  put(ren, wh.x, wh.y);
  assert.strictEqual(A.doorHere(ren), 'warehouse');
  assert.strictEqual(A.storeExits(ren).length, 4);
  A.useStore(s, map, ren, 'carrow', r);
  assert.deepStrictEqual([ren.x, ren.y], [50, 7]);
  assert.strictEqual(ren.time, W.DAY - 2);
  ren.time = 1; ren.kit = 'light';
  A.useStore(s, map, ren, 'ashby', r);
  assert.ok(!ren.lost && ren.stamina === 0 && A.doorHere(ren));
  const f = W.get(s, 'fenwick');
  put(f, wh.x, wh.y); f.time = 1;
  A.useStore(s, map, f, 'ashby', r);
  assert.ok(f.lost);
});

test('SCP-999 lifts its holder\'s resolve, passes on, and is left behind, never lost', () => {
  const { s } = setup();
  const lisle = W.get(s, 'lisle'), tate = W.get(s, 'tate');
  put(lisle, 32, 20); put(tate, 32, 20);
  const before = W.resolveStep(s, lisle);
  Object.assign(s.scp.s999, { x: 32, y: 20 });
  assert.ok(A.take999(s, lisle));
  assert.ok(W.resolveStep(s, lisle) >= Math.min(7, before + 2));
  assert.deepStrictEqual(A.pass999To(s, lisle).map(c => c.id), ['tate']);
  assert.ok(A.pass999(s, lisle, 'tate'));
  A.lose(s, tate);
  assert.strictEqual(s.scp.s999.holder, null);
  assert.deepStrictEqual([s.scp.s999.x, s.scp.s999.y], [32, 20]);
});

test('kits are found by Search and swap with the one carried', () => {
  const { s } = setup();
  const f = W.get(s, 'fenwick'), thorn = W.placeById('thorn'), hobs = W.placeById('hobs');
  put(f, thorn.x, thorn.y);
  assert.strictEqual(W.search(s, f).kit, 'hood');
  put(f, hobs.x, hobs.y);
  const r = W.search(s, f);
  assert.strictEqual(f.kit, 'crate');
  assert.strictEqual(r.old, 'hood');
  assert.strictEqual(s.finds[hobs.x + ',' + hobs.y].kit, 'hood');
  assert.ok(!/undefined/.test(D.findWords(s, r, f)));
});

test('a long game with every anomaly loose keeps its words clean', () => {
  for (const seed of [11, 12, 13, 14]) {
    const s = W.create(seed, 'full'), map = M.generate(seed);
    for (let d = 0; d < 40 && !s.over; d++) {
      for (const c of s.commanders) if (W.controllable(s, c)) { c.facing = (c.facing + d) % 8; W.move(s, map, c); A.day(s, map); }
      const pages = D.reportPages(s, map, N.night(s, map));
      for (const p of pages) assert.ok(p && !/undefined|NaN|null/.test(p), p);
      for (const c of s.commanders) if (W.active(c)) assert.ok(!/undefined|NaN|null/.test(D.view(s, map, c)));
    }
  }
});

test('night warns about the sculpture, the hunt, the stain and the physician', () => {
  const { s } = setup();
  const f = W.get(s, 'fenwick'), ren = W.get(s, 'ren');
  put(f, 30, 30); put(ren, 40, 40);
  assert.deepStrictEqual(A.nightWarnings(s), []);
  Object.assign(s.scp.s173, { x: 30, y: 28 });
  Object.assign(s.scp.s106, { x: 40, y: 44 });
  assert.strictEqual(A.nightWarnings(s).length, 2);
});

test('SCP-999 is in view while it waits, and not once someone carries it', () => {
  const s = W.create(7, 'full');
  assert.ok(A.presences(s).some(p => p.kind === 'scp999'));
  s.scp.s999.holder = 'mara';
  assert.ok(!A.presences(s).some(p => p.kind === 'scp999'));
});
