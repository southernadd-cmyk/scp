'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const W = require('../js/rules/world.js'), F = require('../js/rules/files.js'), { signals, drill, START } = require('../js/achievements.js');
const { achievements } = JSON.parse(fs.readFileSync(path.join(__dirname, '../hub.config.json'), 'utf8'));
const earned = s => achievements.filter(a => a.progress ? new Set(s.filter(m => m.eventId === a.progress.event).map(m => m.occurrenceId)).size >= a.progress.target : s.some(m => m.achievementId === a.id)).map(a => a.id);
const game = (mode, over = null) => Object.assign(W.create(12345, mode), { over });
test('a new campaign has earned nothing', () => {
  for (const mode of ['story', 'full']) { const s = game(mode); s.files = []; assert.deepEqual(earned(signals(s)), []); assert.deepEqual(s.commanders.filter(c => c.recruited).map(c => c.id).sort(), [...START].sort()); }
});
test('recruits and files count, each once', () => {
  const s = game('story'); s.files = F.FILES.slice(0, 5).map(f => f.id); s.commanders.filter(c => !c.recruited).slice(0, 8).forEach(c => { c.recruited = true; });
  assert.deepEqual(earned(signals(s)), ['first-recruit', 'coalition', 'archivist']);
});
test('endings: how it was won, on which campaign, and who was lost', () => {
  const rang = { result: 'won', rang: true, retaken: false }, retaken = { result: 'won', rang: false, retaken: true };
  assert.deepEqual(earned(signals(game('story', rang))), ['ring-the-bell']);
  assert.deepEqual(earned(signals(game('full', retaken))), ['retake-the-undercroft', 'full-campaign', 'no-one-forgotten']);
  const s = game('full', rang); s.commanders[3].lost = true; assert.deepEqual(earned(signals(s)), ['ring-the-bell', 'full-campaign']);
  assert.deepEqual(earned(signals(game('full', { result: 'lost', why: 'leaders' }))), []);
});
test('the drill earns only its own', () => { assert.deepEqual(earned(drill()), ['winter-drill']); assert.deepEqual(signals({ ...game('full', { result: 'won', rang: true }), mode: 'drill' }), []); });
test('the last one asks for every file there is', () => assert.equal(achievements.at(-1).progress.target, F.FILES.length));
