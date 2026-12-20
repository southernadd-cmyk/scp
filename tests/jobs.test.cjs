// Every commander's job: the one thing only they do (world.js JOBS).
const test = require('node:test');
const assert = require('node:assert');
const M = require('../js/rules/map.js');
const W = require('../js/rules/world.js');
const N = require('../js/rules/night.js');
const A = require('../js/rules/anomalies.js');
const Rt = require('../js/rules/route.js');
const D = require('../js/rules/describe.js');

const fresh = (seed = 4242) => ({ s: W.create(seed, 'full'), map: M.generate(seed) });
// A square of open moor, away from places, for a battle with no walls.
function moor(map, from = { x: 30, y: 40 }) {
  for (let r = 0; r < 20; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const x = from.x + dx, y = from.y + dy;
    if (map.terrain(x, y) === 'moor' && !W.placeAt(x, y)) return { x, y };
  }
  throw new Error('no moor');
}
const put = (c, p, extra = {}) => Object.assign(c, { x: p.x, y: p.y, recruited: true, lost: false, away: 0, hidden: false, time: W.DAY, stamina: W.MAX_STAMINA, troopStamina: W.MAX_STAMINA }, extra);
// Runs a commander's job with and without it (the same seeds), to compare.
function withAndWithout(id, run) {
  const i = W.info(id), job = i.job;
  const yes = run();
  i.job = null;
  try { return { yes, no: run() }; } finally { i.job = job; }
}
// People left on your side after many battles of the same fight.
function fight(id, extra, at = null) {
  let kept = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const { s, map } = fresh();
    const p = at ? W.placeById(at) : moor(map);
    for (const o of s.commanders) if (o.id !== id) o.x = 2;   // everyone else well away
    const c = put(W.get(s, id), p, { agents: 0, security: 0, ...extra });
    s.hushed = [{ id: 'h', x: p.x, y: p.y, people: 250, fast: false, order: { kind: 'hold' } }];
    if (at) s.garrisons[at] = { holder: 'coalition', people: 100 };
    N.battle(s, map, p.x, p.y, M.rng(seed), []);
    kept += c.agents + c.security + (at ? s.garrisons[at].people : 0);
  }
  return kept;
}

test('every commander has a job, and every job is described', () => {
  for (const c of W.COMMANDERS) {
    assert.ok(c.job && W.JOBS[c.job], c.id);
    assert.ok(W.JOBS[c.job][0] && W.JOBS[c.job][1].endsWith('.'), c.job);
  }
  assert.strictEqual(new Set(W.COMMANDERS.map(c => c.job)).size, W.COMMANDERS.length, 'no two share a job');
});

test('Fenwick (assault) hits as if pressing without its cost; Tate pressing does pay', () => {
  const run = (id, stance) => {
    const { s, map } = fresh(); const p = moor(map);
    const c = put(W.get(s, id), p, { agents: 200, security: 0, stance });
    s.hushed = [{ id: 'h', x: p.x, y: p.y, people: 200, fast: false, order: { kind: 'hold' } }];
    N.battle(s, map, p.x, p.y, M.rng(5), []);
    return [c.agents, c.troopStamina, s.hushed.reduce((n, h) => n + h.people, 0)];
  };
  assert.deepStrictEqual(run('fenwick', 'hold'), run('fenwick', 'press'));
  assert.notDeepStrictEqual(run('tate', 'hold'), run('tate', 'press'));
  const { yes, no } = withAndWithout('fenwick', () => fight('fenwick', { agents: 300 }));
  assert.ok(yes > no, 'assault keeps more people: ' + yes + ' vs ' + no);
});

test('Baptiste (holdfast) and Harker (fortifier) lose fewer people', () => {
  const b = withAndWithout('baptiste', () => fight('baptiste', { security: 300 }));
  assert.ok(b.yes > b.no, 'holdfast: ' + b.yes + ' vs ' + b.no);
  const h = withAndWithout('harker', () => fight('harker', { security: 150 }, 'garth'));
  assert.ok(h.yes > h.no, 'fortifier: ' + h.yes + ' vs ' + h.no);
});

test('Tate (scout) sees the Hushed two squares further', () => {
  const { s, map } = fresh(); const p = moor(map);
  for (const o of s.commanders) o.x = 2;
  s.hushed = [{ id: 'h', x: p.x + 7, y: p.y, people: 50, fast: false, order: { kind: 'hold' } }];
  put(W.get(s, 'fenwick'), p);
  assert.strictEqual(Rt.seenHushed(s).length, 0);
  put(W.get(s, 'tate'), p);
  assert.strictEqual(Rt.seenHushed(s).length, 1);
});

test('Lisle (medic) wakes her square rested; Fenn (hardy) never tires her troops', () => {
  const { s, map } = fresh(); const p = moor(map);
  s.hushed = [];
  put(W.get(s, 'lisle'), p);
  const t = put(W.get(s, 'tate'), p, { stamina: 10, troopStamina: 10 });
  N.night(s, map);
  assert.strictEqual(t.stamina, W.MAX_STAMINA);
  assert.strictEqual(t.troopStamina, W.MAX_STAMINA);
  const fenn = put(W.get(s, 'fenn'), moor(map, { x: 10, y: 40 }), { troopStamina: 50 });
  fenn.facing = 2;
  W.spend(fenn, 6);
  assert.strictEqual(fenn.troopStamina, 50);
});

test('Price (shepherd) raises 50 at a village once; Varga (coalition) raises 200', () => {
  const { s } = fresh();
  const village = M.PLACES.find(p => p.kind === 'village' && !s.garrisons[p.id]);
  const price = put(W.get(s, 'price'), village, { security: 0 });
  assert.ok(W.canRaise(s, price));
  assert.strictEqual(W.raise(s, price).n, 50);
  assert.strictEqual(W.canRaise(s, price), false, 'once at each village');
  const varga = put(W.get(s, 'varga'), W.placeById('lanternhold'), { security: 0 });
  s.garrisons.lanternhold.people = 400;
  assert.strictEqual(W.raise(s, varga).n, 200);
  assert.strictEqual(varga.security, 200);
});

test('Marsh (local) points to the nearest find; Imrie (investigator) shows every Hushed', () => {
  const { s, map } = fresh(); const p = moor(map);
  const marsh = put(W.get(s, 'marsh'), p);
  const res = W.search(s, marsh);
  assert.strictEqual(res.kind, 'tip');
  assert.ok(!/undefined/.test(D.findWords(s, res, marsh)));
  const f = Object.entries(s.finds).find(([, x]) => x.kind === 'file');
  const [x, y] = f[0].split(',').map(Number);
  const imrie = put(W.get(s, 'imrie'), { x, y });
  assert.ok(W.search(s, imrie).investigated);
  assert.strictEqual(Rt.seenHushed(s).length, s.hushed.filter(h => h.people > 0).length);
});

test('Vos (pathfinder) crosses forest at moor cost; Rowe (mechanic) rigs a sled', () => {
  const { s, map } = fresh();
  let forest = null;
  for (let y = 2; y < 62 && !forest; y++) for (let x = 2; x < 62 && !forest; x++) if (map.terrain(x, y) === 'forest' && map.terrain(x - 1, y) === 'moor') forest = { x, y };
  const vos = put(W.get(s, 'vos'), { x: forest.x - 1, y: forest.y }, { facing: 2 });
  const tate = put(W.get(s, 'tate'), { x: forest.x - 1, y: forest.y }, { facing: 2 });
  assert.ok(W.moveCost(map, vos, forest) < W.moveCost(map, tate, forest));
  const p = moor(map);
  const rowe = put(W.get(s, 'rowe'), p);
  const lisle = put(W.get(s, 'lisle'), p, { vehicle: false });
  assert.ok(W.rigFor(s, rowe).some(o => o.id === 'lisle'));
  assert.ok(W.rig(s, rowe, 'lisle').ok);
  assert.ok(lisle.vehicle);
  assert.strictEqual(rowe.time, W.DAY / 2);
});

test('Okafor (second in command) keeps those near her under orders without Mara', () => {
  const { s, map } = fresh(); const p = moor(map);
  W.get(s, 'mara').lost = true;
  put(W.get(s, 'okafor'), p);
  const near = put(W.get(s, 'tate'), { x: p.x + 3, y: p.y });
  const far = put(W.get(s, 'fenwick'), { x: p.x + 12 > 60 ? p.x - 12 : p.x + 12, y: p.y });
  assert.ok(W.controllable(s, near));
  assert.strictEqual(W.controllable(s, far), false);
});

test('Dace recontains without troops; Quill is warned further; Abara stops SCP-096', () => {
  const { s, map } = fresh(); const p = moor(map);
  const z = s.scp.s173; z.contained = false; z.x = p.x; z.y = p.y - 1;
  const dace = put(W.get(s, 'dace'), p, { security: 0, agents: 0, facing: 0, kit: null });
  assert.ok(A.canRecontain(s, dace));
  z.x = p.x; z.y = p.y - 8;
  const quill = put(W.get(s, 'quill'), p, { facing: 0 });
  const tate = put(W.get(s, 'tate'), p, { facing: 0 });
  assert.ok(A.warnings(s, map, quill).some(w => /sculpture/.test(w)));
  assert.ok(!A.warnings(s, map, tate).some(w => /sculpture/.test(w)));
  z.contained = true;
  const pale = s.scp.s096; pale.contained = false; pale.hunting = 'tate'; pale.nights = 3; pale.x = p.x + 1; pale.y = p.y;
  put(W.get(s, 'abara'), p);
  A.night(s, map, M.rng(3));
  assert.ok(pale.contained, 'Abara on the square stops it');
  assert.strictEqual(tate.lost, false);
});

test('Moth (smuggler) hides with her people and moves while hidden', () => {
  const { s, map } = fresh(); const p = moor(map);
  const moth = put(W.get(s, 'moth'), p, { agents: 150, facing: 2 });
  assert.ok(W.canHide(moth));
  W.hide(moth, true);
  let moved = false;
  for (const f of [0, 1, 2, 3, 4, 5, 6, 7]) { moth.facing = f; if (W.move(s, map, moth).ok) { moved = true; break; } }
  assert.ok(moved);
  const tate = put(W.get(s, 'tate'), p, { agents: 150 });
  assert.strictEqual(W.canHide(tate), false);
});
