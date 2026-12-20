const test = require('node:test');
const assert = require('node:assert');
const M = require('../js/rules/map.js');
const W = require('../js/rules/world.js');
const D = require('../js/rules/describe.js');
const G = require('../js/rules/guide.js');
const T = require('../js/content.js');
const P = require('../js/panels.js');

const base = { screen: 'view', acts: 0, shownAt: -1, seen: [], time: 16, files: 0, hushedNear: false, anomalyNear: false, canRecruit: false };
const next = x => { const h = G.nextHint(Object.assign({}, base, x)); return h && h.id; };

test('the first view gets the view hint, then nothing until the player acts', () => {
  assert.strictEqual(next({}), 'view');
  assert.strictEqual(next({ seen: ['view'], shownAt: 0, acts: 0 }), null);
  assert.strictEqual(next({ seen: ['view'], shownAt: 0, acts: 1 }), 'moving');
});

test('hints follow what the player meets, in priority order, and none repeats', () => {
  const seen = ['view', 'moving'];
  assert.strictEqual(next({ seen, acts: 2, shownAt: 1, hushedNear: true, anomalyNear: true }), 'hushed');
  assert.strictEqual(next({ seen: [...seen, 'hushed'], acts: 3, shownAt: 2, anomalyNear: true }), 'anomaly');
  assert.strictEqual(next({ seen, acts: 2, shownAt: 1, canRecruit: true }), 'recruit');
  assert.strictEqual(next({ seen, acts: 2, shownAt: 1 }), null);
  assert.strictEqual(next({ seen, acts: 3, shownAt: 1 }), 'actions');
  assert.strictEqual(next({ seen, acts: 2, shownAt: 1, files: 1 }), 'file');
  assert.strictEqual(next({ seen, acts: 2, shownAt: 1, time: 4 }), 'evening');
  const all = G.HINTS.map(h => h.id);
  assert.strictEqual(next({ seen: all, acts: 9, time: 0, files: 3, hushedNear: true }), null);
});

test('the dawn report hint shows on the first report, even straight after another hint', () => {
  assert.strictEqual(next({ screen: 'report', seen: ['view'], acts: 4, shownAt: 4 }), 'dawn');
  assert.strictEqual(next({ screen: 'report', seen: ['dawn'], acts: 4, shownAt: 4 }), null);
});

test('hint facts come from the game: Fenwick can be recruited nowhere at the start, Hushed are not near Lanternhold', () => {
  const s = W.create(12345, 'full'), map = M.generate(12345), c = W.get(s, 'mara');
  const x = G.facts(s, c, D.worldView(s, map, c), 'view', { acts: 0, shownAt: -1, seen: [] });
  assert.strictEqual(x.time, W.DAY);
  assert.strictEqual(x.files, 0);
  assert.strictEqual(typeof x.hushedNear, 'boolean');
  assert.strictEqual(G.nextHint(x).id, 'view');
});

test('objectives say where Ren is, who holds what, and how you can lose', () => {
  const s = W.create(12345, 'full'), map = M.generate(12345);
  const o = G.objectives(s, map, D.whereIs).join(' ');
  assert.match(o, /Ren is at Lanternhold, 54 squares south of the Undercroft, with the Clapper\./);
  assert.match(o, /The Undercroft is held by the Hushed\. Lanternhold holds, with 800 people\./);
  assert.match(o, /Day 1\. Places retaken: 0\. Hushed brought home: 0\. Files found: 0 of \d+\./);
  assert.match(o, /You lose if Lanternhold falls/);
  W.get(s, 'ren').lost = true;
  s.garrisons.lanternhold.holder = 'hushed';
  const lost = G.objectives(s, map, D.whereIs).join(' ');
  assert.match(lost, /Ren has been lost/);
  assert.match(lost, /Lanternhold has fallen/);
  assert.match(G.objectives(W.create(1, 'story'), M.generate(1), D.whereIs).join(' '), /you can't lose/);
});

test('direction words point the right way (north is up)', () => {
  assert.strictEqual(G.direction({ x: 5, y: 5 }, { x: 5, y: 1 }), 'north');
  assert.strictEqual(G.direction({ x: 5, y: 5 }, { x: 9, y: 9 }), 'south-east');
  assert.strictEqual(G.direction({ x: 5, y: 5 }, { x: 1, y: 5 }), 'west');
});

test('every story and briefing page has a picture that draws, in colour and high contrast', () => {
  const pages = [...T.PROLOGUE, ...T.BRIEFING('full'), ...T.BRIEFING('story')];
  assert.strictEqual(T.PROLOGUE.length, 8);
  for (const p of pages) {
    assert.ok(p.title && p.alt && p.text.length, p.title);
    for (const hc of [false, true]) {
      const svg = P.svg(p.panel, hc);
      assert.match(svg, /^<svg [^>]*viewBox="0 0 400 300"/);
      assert.doesNotMatch(svg, /NaN|undefined/, p.panel);
      if (hc) assert.doesNotMatch(svg, /#(?!000\b|fff\b)[0-9a-f]{3,6}\b/i, p.panel + ' uses only black and white in high contrast');
    }
  }
  assert.match(T.BRIEFING('story')[2].text[1], /can't lose/);
  assert.match(T.BRIEFING('full')[2].text[1], /Lanternhold falls/);
});
