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

test('orders survive dawn and profile reload without spending daylight or moving automatically', () => {
  const { s, map } = fresh();
  const ren = W.get(s, 'ren'), mara = W.get(s, 'mara');
  const goal = Rt.targets(s, map, ren)[0];
  Rt.remember(s, ren, goal);
  Rt.remember(s, mara, Rt.targets(s, map, mara)[0]);
  ren.time = 1;
  assert.equal(Rt.march(s, map, ren, goal.x, goal.y, () => A.day(s, map)).steps, 1);
  assert.equal(Rt.order(s, map, ren).state, 'Blocked');
  const square = [ren.x, ren.y];
  require('../js/rules/night.js').night(s, map);
  Rt.updateCourses(s);
  const data = new Map();
  const profile = id => require('../js/store.js').createStore({ mode: 'profile', id },
    { getItem: k => data.get(k), setItem: (k, v) => data.set(k, v) });
  profile('a'.repeat(32)).write('campaign', s);
  assert.equal(profile('b'.repeat(32)).read('campaign'), null);
  const saved = profile('a'.repeat(32)).read('campaign'), c = W.get(saved, 'ren');
  const before = JSON.stringify(saved);
  assert.equal(Rt.orders(saved, map).length, 2);
  const o = Rt.order(saved, map, c);
  assert.ok(o.resume);
  assert.deepEqual([o.target.x, o.target.y], [goal.x, goal.y]);
  assert.deepEqual([c.x, c.y], square);
  Rt.preview(saved, map, c, o.target.x, o.target.y);
  assert.equal(JSON.stringify(saved), before);
});

test('a sighting stays put, and a manual arrival lasts through only the next dawn', () => {
  const { s, map } = fresh();
  const c = W.get(s, 'mara'), h = s.hushed[0];
  h.x = c.x + 2; h.y = c.y;
  const t = Rt.targets(s, map, c).find(t => t.id === 'hushed');
  Rt.remember(s, c, t);
  assert.equal(Rt.order(s, map, c).state, 'Urgent');
  h.x = 3; h.y = 3;
  assert.equal(Rt.order(s, map, c).target.x, t.x);
  c.x = t.x; c.y = t.y;
  Rt.updateCourses(s);
  c.x--; s.day++;
  Rt.updateCourses(s);
  assert.equal(Rt.order(s, map, c).state, 'Reached');
  assert.equal(Rt.order(s, map, c).resume, false);
  s.day++;
  Rt.updateCourses(s);
  assert.equal(Rt.orders(s, map).length, 0);
});

test('a discovery interrupts a saved course and Ren must pass danger manually', () => {
  const { s, map } = fresh();
  const c = W.get(s, 'ren'), t = Rt.targets(s, map, c)[0];
  Rt.remember(s, c, t);
  const result = Rt.march(s, map, c, t.x, t.y, () => ['Discovered a file.']);
  assert.equal(result.steps, 1);
  assert.equal(result.stop.kind, 'news');
  Object.assign(s.hushed[0], W.ahead(c));
  assert.equal(Rt.order(s, map, c).resume, false);
  assert.equal(Rt.march(s, map, c, t.x, t.y, () => []).steps, 0);
  assert.equal(c.course.id, 'goal');
  delete c.course;
  s.mode = 'drill';
  Rt.remember(s, c, t);
  assert.equal(c.course, undefined);
});
