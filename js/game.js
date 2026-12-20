// SCP: Unremembered — the HTML shell: screens, settings, pause, saves and the switch scanner.
// The standard shape of a game follows Benny's hub guide §7; see docs/DESIGN.md.
(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const FACINGS = View2D.FACINGS;

  // ── Saves and preferences ─────────────────────────────────
  const store = GameStore.createStore(GameStore.profileFrom(location.search, window), localStorage);
  const scan = ScanCore.defaultPrefs();
  const voice = { enabled: true, voiceName: null, voiceIndex: 0, rate: 1, pitch: 1, volume: 1 };
  const game = { graphics: 'auto', askNight: true };
  const display = { contrast: null, text: null };
  (function loadPrefs() {
    const p = store.read('prefs') || {};
    if (p.scan) Object.assign(scan, pick(p.scan, ['mode', 'interval', 'brake', 'parking', 'parkLoops', 'filter', 'wait']));
    if (p.voice) Object.assign(voice, pick(p.voice, ['enabled', 'voiceName', 'voiceIndex', 'rate', 'pitch', 'volume']));
    if (['auto', 'high', 'standard', 'low', 'text'].includes(p.graphics)) game.graphics = p.graphics;
    if (typeof p.askNight === 'boolean') game.askNight = p.askNight;
    const d = store.read('display') || {};
    if ([true, false, null].includes(d.contrast)) display.contrast = d.contrast;
    if (['standard', 'large', null].includes(d.text)) display.text = d.text;
  })();
  function pick(obj, keys) { const o = {}; for (const k of keys) if (obj[k] !== undefined) o[k] = obj[k]; return o; }
  function savePrefs() { store.write('prefs', { scan, voice, graphics: game.graphics, askNight: game.askNight }); }

  let campaign = store.read('campaign');
  if (!validCampaign(campaign)) campaign = null;
  function validCampaign(c) { return !!c && c.v === 1 && Number.isInteger(c.day) && Number.isInteger(c.facing) && c.facing >= 0 && c.facing < 8; }
  function saveCampaign() { if (campaign) store.write('campaign', campaign); }

  // ── Display: the hub's settings are the starting point; a choice made here wins ──
  const HIGHLIGHTS = { yellow: '#ffd23f', cyan: '#3fe0ff', white: '#ffffff', pink: '#ff7ad9' };
  const media = q => window.matchMedia && window.matchMedia(q).matches;
  const highContrast = () => display.contrast !== null ? display.contrast : hub.display.highContrast !== undefined ? hub.display.highContrast : media('(prefers-contrast: more)');
  const largeText = () => display.text !== null ? display.text === 'large' : !!hub.display.largeText;
  const reducedMotion = () => !!hub.display.reducedMotion || media('(prefers-reduced-motion: reduce)');
  function applyDisplay() {
    const root = document.documentElement;
    root.classList.toggle('hc', highContrast());
    root.classList.toggle('large-text', largeText());
    root.classList.toggle('reduced-motion', reducedMotion());
    const c = HIGHLIGHTS[hub.display.highlight];
    if (c) root.style.setProperty('--highlight', c); else root.style.removeProperty('--highlight');
    if (current && current.view) drawView();
  }
  function saveDisplay() { store.write('display', display); applyDisplay(); }

  // ── Speech, the hub and the scanner ───────────────────────
  const speech = GameSpeech.createSpeech(voice, {
    synth: window.speechSynthesis || null,
    Utterance: window.SpeechSynthesisUtterance || null,
    setTimer: (f, ms) => setTimeout(f, ms), clearTimer: id => clearTimeout(id),
    // Screen readers hear game messages through the live region when the game's own speech is off.
    announce: text => { if (!voice.enabled) { const a = $('announcer'); a.textContent = ''; a.textContent = text; } },
  });
  const hub = HubBridge.createBridge(window, scan, voice, {
    onSettings() { if (!voice.enabled) speech.cancel(); scanner.prefsChanged({ fromHub: true }); },
    onDisplay() { applyDisplay(); },
  });
  const scanner = ScanCore.createScanner({
    prefs: scan,
    now: () => performance.now(),
    setTimer: (f, ms) => setTimeout(f, ms), clearTimer: id => clearTimeout(id),
    speak: (text, done) => speech.speak(text, done),
    say: text => speech.speak(text),
    render: drawHighlight,
    isHidden: () => document.hidden,
  });

  function drawHighlight(s) {
    s.items.forEach((it, i) => {
      it.el.classList.toggle('scan-hi', i === s.index);
      it.el.classList.toggle('scan-paused', i === s.index && s.braked);
    });
    const item = s.items[s.index];
    $('scan-status').textContent = item ? item.label
      : s.parked ? 'Parked. Press Enter to start scanning.'
      : scan.mode === 'auto' ? 'Scanning' : 'Space to scan';
  }

  // ── Screens ───────────────────────────────────────────────
  // show({title, paragraphs, view, choices: [{id, label, speak?, act}], keepId, say, redraw, focusId})
  // A new screen opens at the blank stop (or on keepId); a redraw keeps the highlight on the same choice.
  let current = null;
  function show(spec) {
    const fresh = !spec.redraw;
    current = spec;
    document.body.classList.toggle('in-view', !!spec.view);
    $('screen-title').textContent = spec.title;
    document.title = spec.title === 'SCP: Unremembered' ? spec.title : spec.title + ' · SCP: Unremembered';
    const body = $('body');
    body.replaceChildren(...(spec.paragraphs || []).map(t => {
      const p = document.createElement('p');
      if (typeof t === 'string') p.textContent = t; else { p.textContent = t.text; p.className = t.className || ''; }
      return p;
    }));
    $('stage').hidden = !(spec.view && game.graphics !== 'text');
    if (spec.view) drawView();
    const box = $('choices');
    const items = spec.choices.map(c => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'btn'; b.textContent = c.label;
      const item = { id: c.id, label: c.label, speak: c.speak, el: b, activate: () => c.act() };
      b.addEventListener('click', () => { scanner.stop(); c.act(); });
      return item;
    });
    box.replaceChildren(...items.map(i => i.el));
    // Long lists split into two columns, read top to bottom then left to right, so they never scroll.
    const many = !spec.view && items.length > 6;
    box.classList.toggle('many', many);
    box.style.gridTemplateRows = many ? 'repeat(' + Math.ceil(items.length / 2) + ', auto)' : '';
    if (fresh) {
      $('status').textContent = spec.status || '';
      if (document.activeElement !== $('screen-title')) $('screen-title').focus({ preventScroll: true });
      scanner.open(items, { keepId: spec.keepId ?? null, say: spec.say ?? null });
    } else {
      if (spec.status !== undefined) $('status').textContent = spec.status;
      scanner.update(items, { focusId: spec.focusId ?? null, say: spec.say ?? null });
    }
  }

  function status(text, { speakIt = true } = {}) {
    $('status').textContent = text;
    if (speakIt) speech.speak(text);
  }

  // ── Main menu ─────────────────────────────────────────────
  function showMain(keepId = null) {
    const choices = [{ id: 'new', label: 'New game', act: () => campaign ? confirmReplace() : showNewGame() }];
    if (campaign) choices.push({ id: 'continue', label: 'Continue', speak: 'Continue, day ' + campaign.day, act: () => showView() });
    choices.push(
      { id: 'howto', label: 'How to Play', act: () => showHowTo(0, () => showMain('howto')) },
      { id: 'settings', label: 'Settings', act: () => showSettings(() => showMain('settings')) },
      { id: 'exit', label: 'Exit Game', act: exitGame },
    );
    const paragraphs = [];
    if (store.profile.mode === 'invalid') paragraphs.push({ text: 'This hub launch could not be matched to a player, so progress won\'t be saved. Return to the hub and open the game again.', className: 'note' });
    show({ title: 'SCP: Unremembered', paragraphs, choices, keepId, say: store.profile.mode === 'invalid' ? paragraphs[0].text : null });
  }

  // Starting a new campaign replaces the only save, so ask first. The safe choice comes first.
  function confirmReplace() {
    const q = 'Starting a new game replaces your saved campaign. It can\'t be undone.';
    show({
      title: 'Replace your saved game?', paragraphs: [q], say: q,
      choices: [
        { id: 'keep', label: 'Keep my saved game', act: () => showMain('new') },
        { id: 'replace', label: 'Start a new game and replace it', act: () => showNewGame() },
      ],
    });
  }

  function showNewGame(keepId = null) {
    show({
      title: 'New game', keepId,
      paragraphs: [
        'Story campaign: the Quiet is slow, lost people are brought home, and Lanternhold can\'t fall. There is no way to lose.',
        'Full campaign: the standard game. People lost to the Quiet stay lost, and Lanternhold can fall.',
      ],
      choices: [
        { id: 'story', label: 'Story campaign', speak: 'Story campaign. No way to lose.', act: () => startCampaign('story') },
        { id: 'full', label: 'Full campaign', speak: 'Full campaign. The standard game.', act: () => startCampaign('full') },
        { id: 'back', label: 'Back', act: () => showMain('new') },
      ],
    });
  }

  function startCampaign(mode) {
    campaign = { v: 1, mode, seed: (Math.random() * 2 ** 31) >>> 0, day: 1, hour: 0, facing: 0 };
    saveCampaign();
    showPrologue(0);
  }

  function showPrologue(page, turned = false) {
    const [title, paras] = GameText.PROLOGUE[page];
    const last = page === GameText.PROLOGUE.length - 1;
    const read = paras.join(' ');
    show({
      title, paragraphs: paras, say: turned ? read : title + '. ' + read,
      choices: [
        { id: 'next', label: last ? 'Begin' : 'Next', act: () => last ? showView() : showPrologue(page + 1, true) },
        { id: 'again', label: 'Hear it again', act: () => speech.speak(read) },
        { id: 'skip', label: last ? 'Back' : 'Skip the story', act: () => last ? showPrologue(page - 1, true) : showView() },
      ],
    });
  }

  // ── The view: where play happens ──────────────────────────
  function viewWords() { return View2D.describe(campaign.seed, campaign.facing); }
  function drawView() {
    if (!campaign || game.graphics === 'text') return;
    const canvas = $('view'), stage = $('stage');
    const scale = { low: 0.5, standard: 0.75, high: 1, auto: Math.min(1, window.devicePixelRatio || 1) }[game.graphics] || 1;
    canvas.width = Math.max(320, Math.round(stage.clientWidth * scale));
    canvas.height = Math.max(160, Math.round(stage.clientHeight * scale));
    View2D.draw(canvas, { seed: campaign.seed, facing: campaign.facing, hour: campaign.hour + 2, quiet: 0.35, contrast: highContrast() });
  }
  function dayLine() { return 'Day ' + campaign.day + '. ' + (8 - campaign.hour) + ' hours of daylight left.'; }

  function showView(keepId = null, say = null, redraw = false) {
    const words = viewWords();
    show({
      title: 'The Reach, day ' + campaign.day, view: true, keepId, redraw, focusId: redraw ? keepId : null,
      paragraphs: [words, { text: 'Early build: the valley and its rules come next. Turning works; the other choices say what they will do.', className: 'note' }],
      status: dayLine(),
      say: say !== null ? say : redraw ? null : 'Day ' + campaign.day + '. ' + words,
      choices: [
        { id: 'move', label: 'Move ahead', act: () => status('Moving ahead arrives with the game rules in the next build.') },
        { id: 'right', label: 'Turn right', act: () => turn(1) },
        { id: 'left', label: 'Turn left', act: () => turn(-1) },
        { id: 'actions', label: 'Actions', act: () => showActions() },
        { id: 'commanders', label: 'Commanders', act: () => status('The commanders list arrives with the game rules in the next build.') },
        { id: 'night', label: 'Night', act: () => askNight() },
        { id: 'pause', label: 'Pause', act: () => showPause() },
      ],
    });
  }
  function turn(by) {
    campaign.facing = (campaign.facing + by + 8) % 8;
    saveCampaign();
    showView(by > 0 ? 'right' : 'left', viewWords(), true);
  }

  function showActions(keepId = null) {
    show({
      title: 'Actions', view: true, keepId,
      paragraphs: [viewWords()], status: dayLine(),
      choices: [
        { id: 'hear', label: 'Hear the view', act: () => speech.speak(viewWords()) },
        { id: 'status', label: 'Status', act: () => speech.speak(dayLine() + ' The Quiet is light here.') },
        { id: 'back', label: 'Back', act: () => showView('actions') },
      ],
    });
  }

  // Night ends everyone's day. Ask first while there's daylight left, safe choice first.
  function askNight() {
    if (!game.askNight) { night(); return; }
    const q = 'End the day? Your commanders still have ' + (8 - campaign.hour) + ' hours of daylight.';
    show({
      title: 'End the day?', view: true, paragraphs: [q], say: q, status: dayLine(),
      choices: [
        { id: 'wait', label: 'Wait, keep going', act: () => showView('night') },
        { id: 'end', label: 'End the day', act: night },
      ],
    });
  }
  function night() {
    campaign.day++; campaign.hour = 0; saveCampaign();
    const report = 'Dawn of day ' + campaign.day + '. The Hushed did not reach you in the night. Nothing else stirs yet: the enemy arrives with the game rules.';
    show({
      title: 'Dawn report', view: true, paragraphs: [report], say: report, status: dayLine(),
      choices: [
        { id: 'continue', label: 'Continue', act: () => showView() },
        { id: 'again', label: 'Hear it again', act: () => speech.speak(report) },
      ],
    });
  }

  // ── Pause: Continue, Settings, I Need Help, How to Play, Main menu, Exit Game ──
  function showPause(keepId = null) {
    show({
      title: 'Paused', keepId, say: keepId ? null : 'Paused',
      choices: [
        { id: 'continue', label: 'Continue', act: () => showView('pause') },
        { id: 'settings', label: 'Settings', act: () => showSettings(() => showPause('settings')) },
        { id: 'help', label: 'I Need Help', act: needHelp },
        { id: 'howto', label: 'How to Play', act: () => showHowTo(0, () => showPause('howto')) },
        { id: 'main', label: 'Main menu', speak: 'Main menu. Your game is saved.', act: () => showMain('continue') },
        { id: 'exit', label: 'Exit Game', act: exitGame },
      ],
    });
  }
  // Says "I need help, please!" twice, even with Text to Speech off, and shows the words. Auto Scan
  // stays on this choice while it plays and moves on one interval after it ends.
  function needHelp() {
    $('status').textContent = GameSpeech.HELP_CALL;
    const a = $('announcer'); a.textContent = ''; a.textContent = GameSpeech.HELP_CALL;
    scanner.hold();
    speech.help(() => scanner.release());
  }

  // ── Settings, in Benny's order ────────────────────────────
  let settingsBack = null, resetArmed = false;
  function showSettings(back = null, keepId = null, say = null) {
    const redraw = !back;
    if (back) { settingsBack = back; resetArmed = false; }
    const again = (id, said) => showSettings(null, id, said);
    const disarm = fn => () => { resetArmed = false; fn(); };
    const voices = speech.voices(), cv = speech.currentVoice();
    const secs = Math.min(5, Math.max(1, Math.round(scan.interval / 1000)));
    const G = { auto: 'Auto', high: 'High', standard: 'Standard', low: 'Low', text: 'Words only' };
    const choices = [
      { id: 'tts', label: 'Text to speech: ' + (voice.enabled ? 'On' : 'Off'), act: disarm(() => {
        voice.enabled = !voice.enabled; if (!voice.enabled) speech.cancel(); savePrefs(); hub.tellVoice({ ttsEnabled: voice.enabled });
        again('tts', voice.enabled ? 'Text to speech on' : 'Text to speech off');
      }) },
      { id: 'voice', label: 'Voice: ' + (cv ? cv.name : 'system default'), act: disarm(() => {
        if (voices.length < 2) { again('voice', 'No other voices on this device'); return; }
        const i = (Math.max(0, voices.indexOf(cv)) + 1) % voices.length;
        voice.voiceName = voices[i].name; voice.voiceIndex = i; savePrefs();
        hub.tellVoice({ voiceName: voice.voiceName, voiceIndex: i });
        again('voice', 'Voice: ' + voice.voiceName);
      }) },
      { id: 'contrast', label: 'Contrast: ' + (highContrast() ? 'High' : 'Standard'), act: disarm(() => {
        display.contrast = !highContrast(); saveDisplay(); again('contrast', highContrast() ? 'High contrast on' : 'Standard contrast');
      }) },
      { id: 'text', label: 'Text size: ' + (largeText() ? 'Large' : 'Standard'), act: disarm(() => {
        display.text = largeText() ? 'standard' : 'large'; saveDisplay(); again('text', largeText() ? 'Large text on' : 'Standard text size');
      }) },
      { id: 'graphics', label: 'Graphics: ' + G[game.graphics], act: disarm(() => {
        const order = Object.keys(G); game.graphics = order[(order.indexOf(game.graphics) + 1) % order.length]; savePrefs();
        again('graphics', game.graphics === 'text' ? 'Graphics: words only. The landscape is described, not drawn.' : 'Graphics: ' + G[game.graphics]);
      }) },
      { id: 'night', label: 'Ask before night: ' + (game.askNight ? 'On' : 'Off'), act: disarm(() => {
        game.askNight = !game.askNight; savePrefs();
        again('night', game.askNight ? 'Ask before night on. Night asks first while there is daylight left.' : 'Ask before night off. Night ends the day at once.');
      }) },
      { id: 'auto', label: 'Auto scan: ' + (scan.mode === 'auto' ? 'On — One Switch' : 'Off — Two Switches'), act: disarm(() => {
        scan.mode = scan.mode === 'auto' ? 'manual' : 'auto'; savePrefs(); hub.tellScan({ autoScan: scan.mode === 'auto' }); scanner.prefsChanged();
        again('auto', scan.mode === 'auto' ? 'Auto scan on. One switch. The highlight moves by itself; Enter chooses.' : 'Auto scan off. Two switches. Space moves the highlight; Enter chooses.');
      }) },
      { id: 'speed', label: 'Scan speed: ' + secs + (secs === 1 ? ' second' : ' seconds'), act: disarm(() => {
        const next = secs % 5 + 1; scan.interval = next * 1000; savePrefs(); hub.tellScan({ scanInterval: scan.interval });
        again('speed', 'Scan speed ' + next + (next === 1 ? ' second' : ' seconds'));
      }) },
    ];
    // Reset Progress is two-step: the first choice arms it and says what it deletes.
    if (campaign) choices.push({ id: 'reset', label: resetArmed ? 'Reset progress: choose again to delete your game' : 'Reset progress', act: () => {
      if (!resetArmed) { resetArmed = true; again('reset', 'Reset progress deletes your saved game, and it can\'t be undone. Choose Reset progress again to delete it, or anything else to keep it.'); return; }
      resetArmed = false; store.remove('campaign'); campaign = null;
      settingsBack = () => showMain('settings');
      again('back', 'Progress reset. Your saved game has been deleted.');
    } });
    choices.push({ id: 'back', label: 'Back', act: disarm(() => settingsBack()) });
    const notes = [];
    if (hub.embedded) notes.push({ text: 'Text to speech, voice, Auto Scan and scan speed are shared with the hub. Parking, the brake and Wait for Speech are in the hub\'s own settings.', className: 'note' });
    show({ title: 'Settings', paragraphs: notes, choices, redraw, keepId, focusId: keepId, say });
  }

  // ── How to Play ───────────────────────────────────────────
  function showHowTo(page, back, turned = false) {
    const [title, paras] = GameText.HOW_TO[page];
    const pages = GameText.HOW_TO.length, next = (page + 1) % pages;
    const read = title + '. ' + paras.join(' ');
    show({
      title: 'How to Play: ' + title, paragraphs: paras, keepId: turned ? 'next' : null, say: read,
      status: 'Page ' + (page + 1) + ' of ' + pages,
      choices: [
        { id: 'next', label: 'Next page: ' + GameText.HOW_TO[next][0], act: () => showHowTo(next, back, true) },
        { id: 'read', label: 'Read this page', act: () => speech.speak(read) },
        { id: 'back', label: 'Back', act: back },
      ],
    });
  }

  // ── Exit ──────────────────────────────────────────────────
  function exitGame() {
    saveCampaign(); scanner.stop(); speech.cancel();
    if (hub.embedded) { hub.exit(); return; }
    const said = campaign ? 'Game closed. Your progress is saved. You can close this tab now.' : 'Game closed. You can close this tab now.';
    show({ title: 'Game closed', paragraphs: [said], say: said, choices: [{ id: 'menu', label: 'Back to main menu', act: () => showMain('exit') }] });
  }

  // ── Input ─────────────────────────────────────────────────
  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (scanner.keyDown(e.code, e.repeat)) e.preventDefault();
  });
  document.addEventListener('keyup', e => { if (scanner.keyUp(e.code)) e.preventDefault(); });
  window.addEventListener('blur', () => scanner.clearKeys());
  document.addEventListener('visibilitychange', () => { if (document.hidden) speech.cancel(); else hub.request(); scanner.visibility(); });
  // Tab users: the scan highlight follows keyboard focus, so Enter chooses the button they're on.
  document.addEventListener('focusin', e => {
    if (!current || !e.target.matches || !e.target.matches('#choices .btn:focus-visible')) return;
    const i = [...$('choices').children].indexOf(e.target);
    if (i >= 0) scanner.focusItem(current.choices[i].id);
  });
  window.addEventListener('resize', () => { if (current && current.view) drawView(); });

  hub.start();
  applyDisplay();
  if (window.speechSynthesis && window.speechSynthesis.addEventListener) window.speechSynthesis.addEventListener('voiceschanged', () => {});
  showMain();
})();
