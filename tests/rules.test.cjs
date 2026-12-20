const test = require('node:test');
const assert = require('node:assert');
const M = require('../js/rules/map.js');
const W = require('../js/rules/world.js');
const N = require('../js/rules/night.js');
const D = require('../js/rules/describe.js');
const F = require('../js/rules/files.js');

const fresh = (mode = 'full', seed = 4242) => ({ s: W.create(seed, mode), map: M.generate(seed) });

test('the map is the same for the same seed, fenced, with places on open moor', () => {
  const a = M.generate(7), b = M.generate(7), c = M.generate(8);
  assert.deepStrictEqual(a.tiles, b.tiles);
  assert.notDeepStrictEqual(a.tiles, c.tiles);
  for (let i = 0; i < 64; i++) {
    assert.strictEqual(a.terrain(i, 0), 'perimeter');
    assert.strictEqual(a.terrain(63, i), 'perimeter');
  }
  for (const p of M.PLACES) assert.strictEqual(a.terrain(p.x, p.y), 'moor', p.id);
  const ids = new Set(M.PLACES.map(p => p.x + ',' + p.y));
  assert.strictEqual(ids.size, M.PLACES.length, 'no two places share a square');
});

test('every commander starts at a real place, and the save is plain JSON', () => {
  const { s } = fresh();
  for (const c of s.commanders) assert.ok(W.placeAt(c.x, c.y), c.id);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(s)), s);
  assert.strictEqual(s.hushed.length, 100);
});

test('moving costs time and stamina, more on foot and in forest', () => {
  const { s, map } = fresh();
  const mara = W.get(s, 'mara');
  mara.x = 30; mara.y = 50; mara.facing = 0;
  const to = W.ahead(mara);
  const cost = W.moveCost(map, mara, to);
  const r = W.move(s, map, mara);
  assert.ok(r.ok);
  assert.strictEqual(mara.time, W.DAY - cost);
  mara.vehicle = false; mara.facing = 1;
  const onFoot = W.moveCost(map, mara, W.ahead(mara));
  assert.ok(onFoot >= 6, 'a diagonal on foot costs at least three hours');
});

test('a commander can\'t walk through the Perimeter or past the end of the day', () => {
  const { s, map } = fresh();
  const c = W.get(s, 'fenwick');
  c.x = 1; c.y = 30; c.facing = 6;
  assert.strictEqual(W.move(s, map, c).block, 'perimeter');
  c.facing = 2; c.time = 0;
  assert.strictEqual(W.move(s, map, c).block, 'night');
});

test('the Hushed block the way; Attack moves in, Ren walks through', () => {
  const { s, map } = fresh();
  s.hushed = [{ id: 'h', x: 32, y: 56, people: 100, fast: false, order: { kind: 'hold' } }];
  const c = W.get(s, 'fenwick');
  c.x = 32; c.y = 57; c.facing = 0;
  assert.strictEqual(W.move(s, map, c).block, 'enemy-ahead');
  assert.ok(W.attack(s, map, c).ok);
  assert.strictEqual(c.y, 56);
  const ren = W.get(s, 'ren');
  ren.x = 32; ren.y = 57; ren.facing = 0;
  assert.ok(W.move(s, map, ren).ok);
  assert.strictEqual(W.attackBlock(s, map, ren), 'ren');
});

test('the Quiet is strongest near the Undercroft and Ren is never touched by it', () => {
  const { s } = fresh();
  assert.ok(W.quiet(s, 32, 5) > W.quiet(s, 32, 30));
  assert.ok(W.quiet(s, 32, 30) > W.quiet(s, 32, 58));
  const lisle = W.get(s, 'lisle');
  lisle.x = 32; lisle.y = 5;
  assert.strictEqual(W.resolveStep(s, lisle), 0);
  const ren = W.get(s, 'ren');
  ren.x = 32; ren.y = 5;
  assert.strictEqual(W.resolveStep(s, ren), 7);
  assert.ok(W.quiet(s, 32, 5) < 100, 'Ren carrying the Clapper north pushes the Quiet back');
});

test('the story campaign has a slower Quiet', () => {
  const story = W.create(1, 'story'), full = W.create(1, 'full');
  assert.ok(W.quiet(story, 30, 20) < W.quiet(full, 30, 20));
});

test('recruiting follows circles of trust', () => {
  const { s } = fresh();
  const mara = W.get(s, 'mara'), ren = W.get(s, 'ren');
  const lisle = W.get(s, 'lisle'), moth = W.get(s, 'moth'), varga = W.get(s, 'varga');
  for (const c of [mara, ren]) { c.x = lisle.x; c.y = lisle.y; }
  assert.deepStrictEqual(W.recruitable(s, mara).map(c => c.id), ['lisle']);
  assert.deepStrictEqual(W.recruitable(s, ren).map(c => c.id), []);
  for (const c of [mara, ren]) { c.x = moth.x; c.y = moth.y; }
  assert.deepStrictEqual(W.recruitable(s, mara).map(c => c.id), []);
  assert.deepStrictEqual(W.recruitable(s, ren).map(c => c.id), ['moth']);
  mara.x = varga.x; mara.y = varga.y;
  assert.ok(W.recruit(s, mara, 'varga').ok);
  assert.ok(varga.recruited);
});

test('raise and post troops in steps of 100, keeping a garrison of at least 25', () => {
  const { s } = fresh();
  const tate = W.get(s, 'tate');
  const g = s.garrisons.lanternhold;
  const start = g.people;
  assert.ok(W.raise(s, tate).ok);
  assert.strictEqual(g.people, start - 100);
  assert.strictEqual(tate.security, 100);
  assert.ok(W.guard(s, tate).ok);
  assert.strictEqual(g.people, start);
  g.people = 120;
  assert.strictEqual(W.canRaise(s, tate), false);
  assert.strictEqual(W.canRaise(s, W.get(s, 'ren')), false, 'Ren can\'t lead troops');
});

test('hiding needs no troops; Ren can\'t hide', () => {
  const { s } = fresh();
  assert.strictEqual(W.canHide(W.get(s, 'mara')), false);
  assert.strictEqual(W.canHide(W.get(s, 'ren')), false);
  const lisle = W.get(s, 'lisle'); lisle.security = 0;
  assert.ok(W.hide(lisle, true).ok);
  assert.ok(lisle.hidden);
});

test('search finds a file once and adds it to Files', () => {
  const { s } = fresh();
  const mara = W.get(s, 'mara');
  const r = W.search(s, mara);
  assert.strictEqual(r.kind, 'file');
  assert.deepStrictEqual(s.files, [r.file]);
  assert.strictEqual(W.search(s, mara).kind, 'nothing');
  assert.ok(F.get(r.file).text.length > 20);
});

test('without Mara only Ren can be given orders', () => {
  const { s } = fresh();
  W.get(s, 'mara').lost = true;
  assert.strictEqual(W.controllable(s, W.get(s, 'fenwick')), false);
  assert.strictEqual(W.controllable(s, W.get(s, 'ren')), true);
});

test('night restores the day and moves the Hushed', () => {
  const { s, map } = fresh();
  const before = s.hushed.map(h => h.x + ',' + h.y).join();
  W.get(s, 'mara').time = 0;
  const events = N.night(s, map);
  assert.ok(events.length >= 1);
  assert.strictEqual(s.day, 2);
  assert.strictEqual(W.get(s, 'mara').time, W.DAY);
  assert.notStrictEqual(s.hushed.map(h => h.x + ',' + h.y).join(), before);
  for (const h of s.hushed) assert.notStrictEqual(map.terrain(h.x, h.y), 'perimeter');
});

test('a strong force scatters a small band of Hushed', () => {
  const { s, map } = fresh();
  s.hushed = [{ id: 'h', x: 30, y: 52, people: 40, fast: false, order: { kind: 'hold' } }];
  const f = W.get(s, 'fenwick'); f.x = 30; f.y = 52;
  const report = [];
  N.battle(s, map, 30, 52, M.rng(9), report);
  assert.strictEqual(report.length, 1);
  assert.ok(report[0].scattered > 0);
});

test('taking the Undercroft or ringing the bell wins', () => {
  const a = fresh().s;
  a.garrisons.undercroft.holder = 'coalition';
  assert.strictEqual(N.checkEnd(a).result, 'won');
  const b = fresh().s;
  const ren = W.get(b, 'ren'); ren.x = 32; ren.y = 4;
  assert.ok(N.checkEnd(b).rang);
});

test('losing Lanternhold loses the full campaign, but not the story campaign', () => {
  const full = fresh('full').s, story = fresh('story').s;
  full.garrisons.lanternhold.holder = 'hushed';
  story.garrisons.lanternhold.holder = 'hushed';
  assert.strictEqual(N.checkEnd(full).result, 'lost');
  assert.strictEqual(N.checkEnd(story), null);
});

test('in the story campaign, a beaten commander is brought home, never lost', () => {
  const { s, map } = fresh('story');
  for (let seed = 1; seed < 40; seed++) {
    const c = W.get(s, 'lisle');
    c.x = 30; c.y = 20; c.stamina = 0; c.security = 5; c.recruited = true; c.away = 0;
    s.hushed = [{ id: 'h', x: 30, y: 20, people: 500, fast: true, order: { kind: 'hold' } }];
    N.battle(s, map, 30, 20, M.rng(seed), []);
    assert.strictEqual(c.lost, false);
  }
});

test('thirty nights of play keep the state sound', () => {
  for (const seed of [1, 2, 3]) {
    const { s, map } = fresh('full', seed);
    for (let d = 0; d < 30 && !s.over; d++) {
      const ev = N.night(s, map);
      const pages = D.reportPages(s, map, ev);
      for (const p of pages) assert.ok(typeof p === 'string' && p.length > 0 && !/undefined|NaN/.test(p), p);
    }
    for (const c of s.commanders) {
      assert.ok(c.stamina >= 0 && c.stamina <= W.MAX_STAMINA);
      assert.ok(c.agents >= 0 && c.security >= 0);
    }
  }
});

test('words: view, status and every find read cleanly', () => {
  const { s, map } = fresh();
  const mara = W.get(s, 'mara');
  for (let f = 0; f < 8; f++) {
    mara.facing = f;
    const v = D.view(s, map, mara), l = D.viewLong(s, map, mara);
    assert.match(v, /^Facing /);
    assert.ok(!/undefined|NaN/.test(v + l), v + l);
  }
  assert.ok(!/undefined|NaN/.test(D.status(s, map, mara)));
  for (const kind of ['file', 'vehicle', 'supplies', 'scp500', 'cold', 'spare', 'lost', 'nothing', 'hidden']) {
    const t = D.findWords(s, kind === 'file' ? { kind, file: 'f1' } : { kind }, mara);
    assert.ok(t && !/undefined/.test(t), kind);
  }
  s.over = { result: 'won', rang: true, retaken: false };
  for (const p of D.endPages(s)) assert.ok(!/undefined|NaN/.test(p));
});

test('the world view sends the land around, and only what the words could mention', () => {
  const s = W.create(5, 'full'), map = M.generate(5), c = W.get(s, 'mara');
  const v = D.worldView(s, map, c, 9);
  assert.strictEqual(v.cells.length, 19 * 19);
  assert.strictEqual(v.cells[9 * 19 + 9], 'm'); // places stand on moor
  assert.ok(v.things.some(t => t.x === c.x && t.y === c.y && t.kind === map.place(c.x, c.y).kind));
  for (const t of v.things) if (t.kind === 'hushed') assert.ok(Math.hypot(t.x - c.x, t.y - c.y) <= 4);
  s.scp.s106.x = c.x + 6; s.scp.s106.y = c.y;
  assert.ok(!D.worldView(s, map, c, 9).things.some(t => t.kind === 'scp106'));
  s.scp.s106.x = c.x + 3;
  assert.ok(D.worldView(s, map, c, 9).things.some(t => t.kind === 'scp106'));
});
