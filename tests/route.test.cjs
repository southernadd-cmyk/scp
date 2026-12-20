const test = require('node:test');
const assert = require('node:assert');
const M = require('../js/rules/map.js');
const W = require('../js/rules/world.js');
const A = require('../js/rules/anomalies.js');
const D = require('../js/rules/describe.js');
const F = require('../js/rules/files.js');
const Rt = require('../js/rules/route.js');

const fresh = (seed = 12345, mode = 'full') => ({ s: W.create(seed, mode), map: M.generate(seed) });

test('Ren is offered the Undercroft first; other commanders get allies, the Hushed and safe places', () => {
  const { s, map } = fresh();
  const ren = Rt.targets(s, map, W.get(s, 'ren'));
  assert.strictEqual(ren[0].id, 'goal');
  assert.ok(!ren.some(t => t.id === 'hushed' || t.id === 'retake'), 'Ren is not sent at the Hushed');
  const mara = Rt.targets(s, map, W.get(s, 'mara'));
  assert.ok(mara.length >= 2 && mara.length <= 4);
  assert.ok(mara.every(t => /squares? (north|south|east|west|north-east|north-west|south-east|south-west)\.$/.test(t.desc)), mara.map(t => t.desc).join(' | '));
  for (const t of mara) assert.ok(t.x !== W.get(s, 'mara').x || t.y !== W.get(s, 'mara').y);
});

test('the map shows only the Hushed someone can see', () => {
  const { s } = fresh();
  const seen = Rt.seenHushed(s);
  const eyes = s.commanders.filter(c => c.recruited && !c.lost);
  for (const h of seen) assert.ok(eyes.some(c => M.steps(c, h) <= Rt.SIGHT));
  assert.ok(seen.length < s.hushed.length);
});

test('a march takes at most four steps, runs the day after each, and stops at places', () => {
  const { s, map } = fresh();
  const ren = W.get(s, 'ren'), under = W.placeById('undercroft');
  let calls = 0;
  const res = Rt.march(s, map, ren, under.x, under.y, () => { calls++; return A.day(s, map); });
  assert.ok(res.steps >= 1 && res.steps <= 4, 'steps ' + res.steps);
  assert.strictEqual(calls, res.steps);
  assert.ok(res.stop === null || ['place', 'news', 'contact', 'blocked', 'warning', 'arrived'].includes(res.stop.kind));
  if (res.stop && res.stop.kind === 'place') assert.ok(map.place(ren.x, ren.y));
  assert.ok(ren.time < W.DAY, 'walking used daylight');
  // Already there: nothing happens.
  const here = Rt.march(s, map, ren, ren.x, ren.y, () => []);
  assert.deepStrictEqual([here.steps, here.stop.kind], [0, 'arrived']);
});

test('the six new archive files can be found, and the ninth name is found when the bell rings', () => {
  assert.strictEqual(F.FILES.length, 15);
  const { s, map } = fresh();
  for (const [place, file] of [['wythe', 'f10'], ['dam', 'f11'], ['hollin', 'f12'], ['coldfell', 'f13'], ['brindle', 'f14']]) {
    const p = W.placeById(place), c = W.get(s, 'mara');
    c.x = p.x; c.y = p.y; c.hidden = false;
    const res = W.search(s, c);
    assert.strictEqual(res.kind, 'file', place); assert.strictEqual(res.file, file, place);
  }
  s.over = { result: 'won', rang: true, retaken: false };
  const pages = D.endPages(s);
  assert.ok(pages.some(p => p.includes('The ninth name')));
  assert.ok(s.files.includes('f15'));
  assert.strictEqual(D.hours(1), 'half an hour');
});
