const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../js/rules/map.js');
const W = require('../js/rules/world.js');
const D = require('../js/rules/describe.js');
const Rt = require('../js/rules/route.js');
const A = require('../js/rules/anomalies.js');

function fixture() {
  const s = W.create(4242, 'full'), map = M.generate(4242);
  s.hushed = []; s.scp.s173.contained = true; s.scp.s096.hunting = null;
  Object.assign(s.scp.s106, { x: 1, y: 1 });
  Object.assign(s.scp.s049, { x: 1, y: 1 });
  const c = W.get(s, 'fenwick');
  return { s, map, c };
}
const foe = (x,y) => ({ id: 'roster', x, y, people: 100, fast: false, order: {kind: 'hold'} });

test('roster gives exact daylight and stamina including zero, shares the job, and never changes the campaign', () => {
  const {s,map,c} = fixture();
  c.time = 5; c.stamina = 27;
  const before = JSON.stringify(s);
  let ready = D.rosterReady(s,c,Rt.seenHushed(s));
  assert.equal(ready.controllable, true);
  assert.equal(ready.summary, '2.5h · 27/100');
  assert.match(D.rosterLine(s,map,c,ready), /2 and a half hours of daylight left\. Stamina 27 of 100\./);
  assert.match(D.rosterLine(s,map,c,ready), /Job: Assault/);
  assert.equal(JSON.stringify(s), before);
  c.time = 0; c.stamina = 0; c.hidden = true;
  ready = D.rosterReady(s,c,Rt.seenHushed(s));
  assert.match(ready.summary, /Day done · 0\/100 · Exhausted · Hidden/);
  assert.match(D.rosterLine(s,map,c,ready), /Day done\. Stamina 0 of 100\. Too exhausted to move until dawn\. Hidden\./);
  assert.equal(ready.controllable, true, 'a spent commander remains selectable under the original rule');
});

test('recovering and no-orders flags follow actual control rules including Okafor', () => {
  const {s,map,c} = fixture();
  c.away = 2;
  let ready = D.rosterReady(s,c);
  assert.equal(ready.controllable, false);
  assert.match(ready.summary, /Recovering/);
  assert.match(D.rosterLine(s,map,c,ready), /Recovering at Lanternhold/);
  c.away = 0; W.get(s,'mara').lost = true;
  ready = D.rosterReady(s,c);
  assert.equal(ready.controllable, false);
  assert.match(ready.summary, /No orders/);
  assert.match(D.rosterLine(s,map,c,ready), /Cannot receive orders/);
  const ok = W.get(s,'okafor'); Object.assign(ok, { recruited: true, x:c.x, y:c.y });
  assert.equal(D.rosterReady(s,c).controllable, true);
  assert.doesNotMatch(D.rosterReady(s,c).summary, /No orders/);
  assert.equal(D.rosterReady(s,W.get(s,'ren')).controllable, true);
});

test('roster reports only same-square or known nearby Hushed, low resolve, and existing night warnings', () => {
  const {s,map,c} = fixture();
  assert.equal(W.info(c.id).immune, undefined);
  s.hushed.push(foe(c.x+15,c.y-15));
  let ready = D.rosterReady(s,c,Rt.seenHushed(s));
  assert.doesNotMatch(ready.summary, /Hushed/);
  s.hushed = [foe(c.x+1,c.y)];
  ready = D.rosterReady(s,c,Rt.seenHushed(s));
  assert.match(ready.summary, /Hushed nearby/);
  s.hushed = [foe(c.x,c.y)];
  ready = D.rosterReady(s,c,Rt.seenHushed(s));
  assert.match(ready.summary, /Hushed here/);
  assert.match(D.rosterLine(s,map,c,ready), /Hushed here/);
  assert.doesNotMatch(D.rosterReady(s,W.get(s,'ren'),Rt.seenHushed(s)).summary, /Hushed/);
  const lisle = W.get(s,'lisle'); Object.assign(lisle, {recruited:true, x:W.placeById('undercroft').x, y:W.placeById('undercroft').y});
  assert.ok(W.resolveStep(s,lisle) <= 2);
  assert.match(D.rosterReady(s,lisle).summary,/Low resolve/);
  Object.assign(s.scp.s173,{contained:false,x:c.x,y:c.y});
  s.scp.s096.hunting = c.id;
  ready = D.rosterReady(s,c,Rt.seenHushed(s));
  assert.match(ready.summary,/Sculpture near · Pale pursuer/);
  for (const risk of ready.dangers) assert.ok(A.nightWarnings(s).includes(risk.text));
  assert.match(D.rosterLine(s,map,c,ready),/Something pale is coming for Fenwick/);
  c.away=1;
  assert.doesNotMatch(D.rosterReady(s,c,Rt.seenHushed(s)).summary,/Hushed|Sculpture|Pale pursuer/);
});
