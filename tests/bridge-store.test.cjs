'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { profileFrom, keyFor, createStore } = require('../js/store.js');
const { applySettings, readDisplay, SCAN, VOICE } = require('../js/hub.js');
const { defaultPrefs } = require('../js/scan-core.js');
const ReachMap = require('../js/rules/map.js');
const ReachWorld = require('../js/rules/world.js');
const ReachWords = require('../js/rules/describe.js');

const ID = '0123456789abcdef0123456789abcdef';
function win(parentPath, sameOrigin = true) {
  const w = { location: { origin: 'https://example.github.io' } };
  w.parent = { location: { origin: sameOrigin ? w.location.origin : 'https://elsewhere.io', pathname: parentPath } };
  return w;
}

test('a valid switch hub launch saves under the player\'s prefix', () => {
  const p = profileFrom('?hubProfile=' + ID, win('/switch/'));
  assert.deepEqual(p, { mode: 'profile', id: ID });
  assert.equal(keyFor(p, 'campaign'), 'switch-hub-save-v1:' + ID + ':unremembered:campaign');
});

test('standalone uses the game\'s own keys', () => {
  const p = profileFrom('', { location: {}, parent: null });
  assert.equal(keyFor(p, 'campaign'), 'scp-unremembered-campaign');
});

test('a malformed or foreign hub launch saves nothing', () => {
  for (const [search, w] of [['?hubProfile=XYZ', win('/switch/')], ['?hubProfile=' + ID, win('/other/')], ['?hubProfile=' + ID, win('/switch/', false)]]) {
    const p = profileFrom(search, w);
    assert.equal(p.mode, 'invalid');
    const mem = new Map();
    const s = createStore(p, { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: k => mem.delete(k) });
    assert.equal(s.write('campaign', { day: 1 }), false);
    assert.equal(mem.size, 0);
  }
});

test('hub scan and voice settings: valid values apply, invalid ones are ignored', () => {
  const scan = defaultPrefs(), voice = { enabled: true, voiceName: null, voiceIndex: 0, rate: 1, pitch: 1, volume: 1 };
  assert.equal(applySettings(SCAN, { autoScan: true, scanInterval: 3000, parking: 'auto', loopsBeforeParking: 3, spaceBrake: false, waitForSpeech: true, inputSensitivity: 200 }, scan, voice), true);
  assert.deepEqual([scan.mode, scan.interval, scan.parking, scan.parkLoops, scan.brake, scan.wait, scan.filter], ['auto', 3000, 'auto', 3, false, true, 200]);
  assert.equal(applySettings(SCAN, { scanInterval: 1234, parking: 'sometimes', autoScan: 'yes' }, scan, voice), false);
  assert.equal(scan.interval, 3000);
  applySettings(VOICE, { ttsEnabled: false, rate: 9, voiceName: 'Daniel' }, scan, voice);
  assert.equal(voice.enabled, false);
  assert.equal(voice.rate, 1);
  assert.equal(voice.voiceName, 'Daniel');
  assert.equal(applySettings(SCAN, [1, 2], scan, voice), false);
});

test('hub display settings are read, unknown highlight colours dropped', () => {
  assert.deepEqual(readDisplay({ highContrast: true, largeText: false, reducedMotion: true, highlight: 'cyan' }), { highContrast: true, largeText: false, reducedMotion: true, highlight: 'cyan' });
  assert.deepEqual(readDisplay({ highlight: 'orange' }), {});
});

test('every direction has a spoken description that names the direction', () => {
  const s = ReachWorld.create(12345, 'full'), map = ReachMap.generate(12345), c = ReachWorld.get(s, 'mara');
  for (let f = 0; f < 8; f++) {
    c.facing = f;
    const words = ReachWords.view(s, map, c);
    assert.match(words, new RegExp('^Facing ' + ReachMap.FACINGS[f] + '\\. '));
    assert.ok(words.length < 160, 'short enough to listen to: ' + words);
  }
});

test('the Unity build files are found whatever the compression', () => {
  const View3D = require('../js/view3d.js');
  assert.deepStrictEqual(View3D.pickFiles(['u.loader.js', 'u.data.unityweb', 'u.framework.js.unityweb', 'u.wasm.unityweb']),
    { loader: 'u.loader.js', data: 'u.data.unityweb', framework: 'u.framework.js.unityweb', code: 'u.wasm.unityweb' });
  assert.deepStrictEqual(View3D.pickFiles(['u.loader.js', 'u.data', 'u.framework.js', 'u.wasm']).code, 'u.wasm');
  assert.strictEqual(View3D.pickFiles(['u.loader.js']), null);
  assert.strictEqual(View3D.pickFiles([]), null);
});
