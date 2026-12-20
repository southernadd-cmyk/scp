// Sharper decisions: the route preview, the night forecast and stances, files and recruits that
// change the game, and the shorter opening. See docs/DESIGN.md, "Sharper decisions".
const test = require('node:test');
const assert = require('node:assert');
const M = require('../js/rules/map.js');
const W = require('../js/rules/world.js');
const N = require('../js/rules/night.js');
const D = require('../js/rules/describe.js');
const Rt = require('../js/rules/route.js');
const Fc = require('../js/rules/forecast.js');
const T = require('../js/content.js');

const fresh = (seed = 12345, mode = 'full') => ({ s: W.create(seed, mode), map: M.generate(seed) });
const at = (c, x, y) => { c.x = x; c.y = y; c.hidden = false; c.away = 0; };
// Put every Hushed unit far away, then one band of `people` on (x, y).
function band(s, x, y, people) {
  for (const h of s.hushed) { h.x = 32; h.y = 4; }
  const h = s.hushed[0]; h.x = x; h.y = y; h.people = people; h.order = { kind: 'hold' };
  return h;
}

test('the route preview says what a march would do, and changes nothing', () => {
  const { s, map } = fresh(), c = W.get(s, 'mara'), before = JSON.stringify(s);
  const t = Rt.targets(s, map, c)[0], p = Rt.preview(s, map, c, t.x, t.y);
  assert.strictEqual(JSON.stringify(s), before);
  assert.ok(p.steps >= 1);
  assert.ok(p.hours > 0 && p.stamina > 0);
  const words = D.courseWords(map, c, t, p);
  assert.match(words, /Today Mara would march \d squares?/);
  assert.match(words, /(No known danger|Known danger)/);
  // No fixed cap: a long march goes on until daylight runs out.
  const far = Rt.targets(s, map, c).find(x => x.id === 'goal'), q = Rt.preview(s, map, c, far.x, far.y);
  assert.ok(q.steps > 4 && q.dark, 'steps ' + q.steps);
  assert.match(D.courseWords(map, c, far, q), /run out of daylight/);
});

test('the forecast finds the fights coming, with odds; pressing hits harder than holding', () => {
  const { s, map } = fresh(), c = W.get(s, 'fenwick');
  at(c, 30, 40); band(s, 30, 40, 120);
  const fc = Fc.forecast(s, map);
  const f = fc.fights.find(x => x.who.includes('fenwick'));
  assert.ok(f && f.certain);
  for (const st of Fc.STANCES) {
    const o = Fc.odds(s, map, f, st);
    assert.ok(o.win >= 0 && o.win <= 1 && o.lose >= 0 && o.win + o.lose <= 1, st);
  }
  assert.ok(Fc.odds(s, map, f, 'press').win >= Fc.odds(s, map, f, 'hold').win);
  // Next to a band you can see is a likely fight.
  at(c, 30, 41);
  const g = Fc.fights(s).find(x => x.who.includes('fenwick'));
  assert.ok(g && !g.certain && g.foes === 120);
  assert.ok(D.forecastWords(s, map, Fc.forecast(s, map)).some(l => l.startsWith('Fenwick will likely be attacked')));
});

test('withdrawing pulls a commander off the Hushed before the fight; stances end at dawn', () => {
  const { s, map } = fresh(), c = W.get(s, 'fenwick');
  at(c, 30, 40); band(s, 30, 40, 120);
  Fc.setStance(s, { who: ['fenwick'] }, 'withdraw');
  const events = N.night(s, map);
  assert.ok(events.some(e => e.kind === 'withdrew' && e.id === 'fenwick'));
  assert.ok(!(c.x === 30 && c.y === 40));
  assert.strictEqual(c.stance, undefined);
  // Moving clears a stance chosen earlier.
  c.stance = 'press'; c.time = W.DAY; c.facing = 4;
  W.move(s, map, c);
  assert.strictEqual(c.stance, undefined);
});

test('files change the game: sight, the valley, Moth, deep cells and kits', () => {
  const { s, map } = fresh();
  const mara = W.get(s, 'mara'), fenwick = W.get(s, 'fenwick'), price = W.get(s, 'price'), moth = W.get(s, 'moth');
  assert.ok(!W.trusts(s, fenwick, price) && !W.trusts(s, mara, moth));
  W.learn(s, 'f10'); W.learn(s, 'f13');
  assert.ok(W.trusts(s, fenwick, price) && W.trusts(s, mara, moth));
  const all = s.hushed.filter(h => h.people > 0).length;
  assert.ok(Rt.seenHushed(s).length < all);
  W.learn(s, 'f14');
  assert.strictEqual(Rt.seenHushed(s).length, all);
  N.night(s, map); assert.strictEqual(Rt.seenHushed(s).length, s.hushed.filter(h => h.people > 0).length, 'still the second night');
  N.night(s, map); assert.ok(Rt.seenHushed(s).length < s.hushed.filter(h => h.people > 0).length, 'gone after two nights');
  const ren = W.get(s, 'ren'); ren.item = 'clapper'; at(ren, 30, 30);
  assert.ok(!Rt.targets(s, map, ren).some(t => t.id === 'deep'));
  W.learn(s, 'f2'); W.learn(s, 'f4');
  assert.ok(Rt.targets(s, map, ren).some(t => t.id === 'deep'));
  assert.ok(Rt.targets(s, map, fenwick).some(t => t.id === 'kit'));
  assert.ok(D.findWords(s, { kind: 'file', file: 'f14' }, mara).includes('two nights'));
});

test('some recruits come with terms', () => {
  const { s } = fresh(), mara = W.get(s, 'mara');
  const meet = id => { const t = W.get(s, id); at(mara, t.x, t.y); mara.time = W.DAY; return t; };
  // Price wants 100 people left at Wythe.
  meet('price'); mara.agents = 50; mara.security = 0;
  assert.strictEqual(W.recruit(s, mara, 'price').ok, false);
  mara.agents = 100; mara.security = 30;
  assert.ok(W.recruit(s, mara, 'price').ok);
  assert.strictEqual(mara.agents + mara.security, 30);
  // Vos waits for Varga; Varga takes the rest of the day.
  meet('vos'); assert.strictEqual(W.recruit(s, mara, 'vos').terms.kind, 'after');
  meet('varga'); assert.ok(W.recruit(s, mara, 'varga').ok); assert.strictEqual(mara.time, 0);
  meet('vos'); assert.ok(W.recruit(s, mara, 'vos').ok);
  // The Kells give their sledge to someone on foot.
  const tate = W.get(s, 'tate'), kell = W.get(s, 'kell'); W.learn(s, 'f10');
  at(tate, kell.x, kell.y); tate.vehicle = false;
  assert.ok(W.recruit(s, tate, 'kell').ok); assert.ok(tate.vehicle);
  for (const id of ['price', 'baptiste', 'varga', 'vos', 'kell']) {
    const t = W.get(s, id), deal = W.terms(s, mara, t);
    assert.ok(D.termsWords(mara, t, deal).length > 20, id);
  }
});

test('the opening is three pages and one page of orders; the full story stays', () => {
  assert.strictEqual(T.OPENING.length, 3);
  assert.strictEqual(T.PROLOGUE.length, 8);
  for (const mode of ['story', 'full']) assert.strictEqual(T.ORDERS(mode).text.length, 2);
  assert.match(T.ORDERS('story').text[0], /can't lose/);
});
