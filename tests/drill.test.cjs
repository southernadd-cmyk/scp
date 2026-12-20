// The winter drill: the range layout, and a full playthrough through the rules alone.
const test = require('node:test');
const assert = require('node:assert');
const M = require('../js/rules/map.js');
const W = require('../js/rules/world.js');
const A = require('../js/rules/anomalies.js');
const N = require('../js/rules/night.js');
const D = require('../js/rules/describe.js');
const Rt = require('../js/rules/route.js');
const Fc = require('../js/rules/forecast.js');
const F = require('../js/rules/files.js');
const Dr = require('../js/rules/drill.js');
const T = require('../js/content.js');

test('switching layouts swaps the places and puts the valley back exactly', () => {
  const valley = JSON.stringify(M.PLACES);
  M.useLayout('range');
  assert.ok(W.placeById('hut') && W.placeById('tower'));
  assert.equal(W.placeById('undercroft'), undefined);
  const range = M.generate(1, 'range');
  assert.equal(range.size, 18);
  assert.equal(range.terrain(0, 5), 'perimeter');
  for (const p of M.PLACES) assert.equal(range.terrain(p.x, p.y), 'moor', p.id + ' stands on open ground');
  M.useLayout('valley');
  assert.equal(JSON.stringify(M.PLACES), valley);
  assert.equal(M.generate(1).size, 64);
  assert.ok(W.create(5, 'story'));
});

test('the whole drill can be played through, step by step', () => {
  const s = Dr.create(77, 'story'), map = M.generate(s.seed, 'range');
  const c = id => W.get(s, id);
  const did = ev => Dr.note(s, ev);
  const day = () => A.day(s, map);
  // Everything the game shows must describe without errors, at every step.
  const look = () => {
    const me = c(s.current);
    D.view(s, map, me); D.viewLong(s, map, me); D.viewFeatures(s, map, me); D.worldView(s, map, me); D.status(s, map, me);
    Rt.targets(s, map, me); D.forecastWords(s, map, Fc.forecast(s, map)); Dr.objectives(s);
  };
  const next = id => { look(); const st = Dr.advance(s); assert.ok(st, 'step "' + Dr.step(s).id + '" should be done'); if (id) assert.equal(st === 'end' ? 'end' : st.id, id); };
  const face = (who, dir) => { who.facing = dir; did('turn'); day(); };
  const walk = (who, n) => { for (let i = 0; i < n; i++) { const r = W.move(s, map, who); assert.ok(r.ok, who.id + ' blocked: ' + r.block); day(); } };

  assert.equal(Dr.step(s).id, 'drill');
  assert.equal(Dr.advance(s), null, 'nothing done yet');
  face(c('mara'), 7); next('walk');
  walk(c('mara'), 4); next('recruit');
  assert.ok(W.recruit(s, c('mara'), 'marsh').ok); next('troops');
  assert.ok(W.raise(s, c('mara')).ok); did('raise');
  assert.ok(W.guard(s, c('mara')).ok); did('guard'); next('squad');
  s.current = 'fenwick'; next('course');
  // Chart course offers the tower, and the march stops next to it.
  const fen = c('fenwick'), tower = Rt.targets(s, map, fen).find(t => t.id === 'retake');
  assert.ok(tower, 'the tower is a target');
  const p = Rt.preview(s, map, fen, tower.x, tower.y);
  assert.ok(p.steps >= 1);
  Rt.march(s, map, fen, tower.x, tower.y, day); next('attack');
  fen.facing = M.DIRS.findIndex(([dx, dy]) => dx === Math.sign(tower.x - fen.x) && dy === Math.sign(tower.y - fen.y));
  assert.equal(W.attackBlock(s, map, fen), null);
  W.attack(s, map, fen); day(); next('search');
  s.current = 'tate';
  const found = W.search(s, c('tate'));
  assert.equal(found.file, 'd1');
  assert.ok(F.get('d1') && D.findWords(s, found, c('tate')));
  next('files');
  did('file'); next('map');
  did('map'); next('stance');
  const fc = Fc.forecast(s, map), fight = fc.fights.find(f => f.who.includes('fenwick'));
  assert.ok(fight && fight.certain, 'Fenwick\'s fight is forecast');
  Fc.setStance(s, fight, 'hold'); did('stance'); next('dawn');
  const events = N.night(s, map);
  assert.ok(D.reportPages(s, map, events).length >= 1);
  assert.equal(s.over, null);
  next('999');
  // Day two.
  s.current = 'mara';
  assert.ok(A.can999(s, c('mara')));
  A.take999(s, c('mara')); next('173');
  const z = s.scp.s173;
  assert.equal(z.contained, false, 'the breach has begun');
  assert.ok(W.raise(s, c('mara')).ok);
  face(c('mara'), 0);
  walk(c('mara'), 3);
  assert.equal(z.x, 4); assert.equal(z.y, 7);
  assert.ok(A.canRecontain(s, c('mara')));
  assert.match(A.recontain(s, c('mara')), /test pen/); next('3008');
  s.current = 'tate'; face(c('tate'), 5); walk(c('tate'), 2);
  const exits = A.storeExits(c('tate'));
  assert.ok(exits.length && exits.every(Boolean));
  A.useStore(s, map, c('tate'), exits[0].id, M.rng(1)); did('store'); next('106');
  s.current = 'ren'; next('guide');
  did('guide'); next('signal');
  N.night(s, map);
  assert.equal(Dr.advance(s), 'end');
  assert.ok(s.drill.done);
  assert.ok(s.commanders.every(x => !x.lost), 'no one is lost in the drill');
  M.useLayout('valley');
});

test('if the sculpture catches someone in the drill, they are sent home, not lost', () => {
  const s = Dr.create(3, null), map = M.generate(3, 'range');
  while (Dr.step(s).id !== '173') { s.drill.step++; }
  Dr.STEPS[s.drill.step].prepare(s);
  const mara = W.get(s, 'mara'), z = s.scp.s173;
  mara.x = z.x; mara.y = z.y + 2; mara.facing = 4;   // facing away
  let said = [];
  for (let i = 0; i < 3 && !said.some(t => /hit/.test(t)); i++) said = A.day(s, map);
  assert.ok(said.some(t => /calls a hit/.test(t)), said.join(' '));
  assert.equal(mara.lost, false);
  assert.deepEqual([mara.x, mara.y], [W.placeById('lanternhold').x, W.placeById('lanternhold').y]);
  M.useLayout('valley');
});

test('every field guide scene puts its thing in view, close in front', () => {
  for (const kind of Dr.SCENE_KINDS) {
    const { s, map, c, extra } = Dr.scene(kind);
    const f = [...D.viewFeatures(s, map, c), ...extra], w = D.worldView(s, map, c);
    const want = kind === 'scp3008' ? 'warehouse' : kind;
    assert.ok(f.some(x => x.kind === want), kind + ' in the 2D view');
    assert.ok(w.things.some(x => x.kind === want), kind + ' in the 3D view');
  }
});

test('every choice on the play screens and in Actions has a help line', () => {
  const ids = ['move', 'right', 'left', 'actions', 'commanders', 'night', 'pause', 'hear', 'status', 'course', 'map', 'search',
    'recruit-marsh', 'raise', 'guard', 'attack', 'recontain', 'physician', 'take999', 'pass-ren', 'store', 'hide', 'unhide',
    'to-retake', 'march', 'fight-0', 'end', 'wait', 'press', 'hold', 'withdraw', 'agree', 'objectives', 'files', 'guide', 'skip'];
  for (const id of ids) assert.ok(T.helpFor(id).length > 10, id);
  assert.equal(T.helpFor('back'), '');
  assert.equal(T.FIELD_GUIDE.length, Dr.SCENE_KINDS.length);
  for (const g of T.FIELD_GUIDE) assert.ok(Dr.SCENE_KINDS.includes(g.kind), g.kind);
});

test('the coach names one choice on the screen, and walks Mara to the hut by turns and steps', () => {
  const s = Dr.create(7);
  const map = M.generate(7, 'range');
  const VIEW = ['move', 'right', 'left', 'actions', 'commanders', 'night', 'pause'].map(id => ({ id, label: id }));
  let tip = Dr.coach(s, VIEW);
  assert.ok(['right', 'left'].includes(tip.target));
  // Off the way (a menu the step doesn't need), it points back.
  tip = Dr.coach(s, [{ id: 'objectives', label: 'Objectives' }, { id: 'continue', label: 'Continue' }]);
  assert.strictEqual(tip.target, 'continue');
  // Step 2: follow the coach on the view alone until Mara stands at the hut.
  W.get(s, 'mara').facing = 2; s.drill.seen.push('turn'); Dr.advance(s);
  const hut = W.placeById('hut'), mara = W.get(s, 'mara');
  for (let i = 0; i < 20 && !(mara.x === hut.x && mara.y === hut.y); i++) {
    tip = Dr.coach(s, VIEW);
    if (tip.target === 'move') assert.ok(W.move(s, map, mara).ok, 'the coach only says Move ahead when the way is open');
    else mara.facing = (mara.facing + (tip.target === 'right' ? 1 : 7)) % 8;
  }
  assert.deepStrictEqual([mara.x, mara.y], [hut.x, hut.y]);
  assert.ok(Dr.STEPS.every(st => Array.isArray(st.task) && st.task.length && typeof st.plan === 'function'));
  M.useLayout('valley');
});
