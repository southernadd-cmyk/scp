// SCP: Unremembered — the HTML shell: screens, settings, pause, saves and the switch scanner.
// The standard shape of a game follows Benny's hub guide §7; see docs/DESIGN.md.
(function () {
  'use strict';

  const $ = id => document.getElementById(id);

  // ── Saves and preferences ─────────────────────────────────
  const store = GameStore.createStore(GameStore.profileFrom(location.search, window), localStorage);
  const scan = ScanCore.defaultPrefs();
  const voice = { enabled: true, voiceName: null, voiceIndex: 0, rate: 1, pitch: 1, volume: 1 };
  const game = { graphics: 'auto', askNight: true, hints: true, hintsSeen: [] };
  const display = { contrast: null, text: null };
  (function loadPrefs() {
    const p = store.read('prefs') || {};
    if (p.scan) Object.assign(scan, pick(p.scan, ['mode', 'interval', 'brake', 'parking', 'parkLoops', 'filter', 'wait']));
    if (p.voice) Object.assign(voice, pick(p.voice, ['enabled', 'voiceName', 'voiceIndex', 'rate', 'pitch', 'volume']));
    if (['auto', 'high', 'standard', 'low', 'text'].includes(p.graphics)) game.graphics = p.graphics;
    if (typeof p.askNight === 'boolean') game.askNight = p.askNight;
    if (typeof p.hints === 'boolean') game.hints = p.hints;
    if (Array.isArray(p.hintsSeen)) game.hintsSeen = p.hintsSeen.filter(h => typeof h === 'string');
    const d = store.read('display') || {};
    if ([true, false, null].includes(d.contrast)) display.contrast = d.contrast;
    if (['standard', 'large', null].includes(d.text)) display.text = d.text;
  })();
  function pick(obj, keys) { const o = {}; for (const k of keys) if (obj[k] !== undefined) o[k] = obj[k]; return o; }
  function savePrefs() { store.write('prefs', { scan, voice, graphics: game.graphics, askNight: game.askNight, hints: game.hints, hintsSeen: game.hintsSeen }); }

  // The campaign and the winter drill are saved apart ('campaign' and 'drill'), so training never
  // touches the story. slot says which one is being played.
  let campaign = store.read('campaign'), slot = 'campaign';
  if (!validCampaign(campaign)) campaign = null;
  function validCampaign(c) { return !!c && c.v === 3 && Number.isInteger(c.day) && Array.isArray(c.commanders) && Array.isArray(c.hushed) && !!c.garrisons && !!c.scp; }
  function saveCampaign() { if (campaign) { ReachRoute.updateCourses(campaign); store.write(slot, campaign); hub.achieve(ReachAchievements.signals(campaign), store.profile); } }
  const inDrill = () => !!campaign && campaign.mode === 'drill';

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
    if (current && current.panel) drawPanel(current);
    if (current) drawTitleArt(current);
  }
  // The title screen's backdrop: only on the main menu, never in high contrast or words only, and
  // still when motion is reduced.
  function drawTitleArt(spec) {
    const el = $('title-art'), on = !!(spec && spec.titleArt) && !highContrast() && game.graphics !== 'text';
    document.body.classList.toggle('title-screen', on);
    el.hidden = !on;
    if (on) TitleArt.start(el, { motion: !reducedMotion() }); else TitleArt.stop();
  }
  function saveDisplay() { store.write('display', display); applyDisplay(); }

  // ── Speech, the hub and the scanner ───────────────────────
  const offlineSpeech = () => navigator.onLine === false || new URLSearchParams(location.search).get('hubOffline') === '1';
  function refreshOfflineSpeech() {
    const el = $('offline-speech-note');
    if (!el) return;
    const notice = speech.offlineNotice();
    el.hidden = !notice;
    el.textContent = notice ? notice + '. Text remains available. Your saved voice is unchanged.' : '';
  }
  const speech = GameSpeech.createSpeech(voice, {
    synth: window.speechSynthesis || null,
    Utterance: window.SpeechSynthesisUtterance || null,
    setTimer: (f, ms) => setTimeout(f, ms), clearTimer: id => clearTimeout(id),
    // Screen readers hear game messages through the live region when the game's own speech is off.
    onOfflineStatus: refreshOfflineSpeech,
    announce: text => { if (!voice.enabled || offlineSpeech()) { const a = $('announcer'); a.textContent = ''; a.textContent = text; } },
  });
  window.speechSynthesis?.addEventListener?.('voiceschanged', refreshOfflineSpeech);
  window.addEventListener('online', refreshOfflineSpeech);
  window.addEventListener('offline', refreshOfflineSpeech);
  // In the drill, the enemy is the grey team: a drill team standing in for the Hushed.
  function drillWords(t) {
    if (!inDrill() || typeof t !== 'string') return t;
    return t.replace(/\b(about \d+|\d+|nearest) Hushed\b/g, '$1 of the grey team').replace(/\bthe Hushed\b/g, 'the grey team')
      .replace(/\bThe Hushed\b/g, 'The grey team').replace(/\bHushed\b/g, 'grey team');
  }
  const rawSpeak = speech.speak;
  speech.speak = (text, done) => rawSpeak.call(speech, drillWords(text), done);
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
    showHelp(item && item.el);
    $('scan-status').textContent = item ? item.label
      : s.parked ? 'Parked. Press your switch to start scanning.'
      : scan.mode === 'auto' ? 'Scanning' : 'Press your Next switch to scan';
  }

  // ── Screens ───────────────────────────────────────────────
  // show({title, paragraphs, view, panel, alt, label, stamp, choices: [{id, label, speak?, act}], keepId, say, redraw, focusId})
  // panel names a story picture (js/panels.js); label and stamp dress a text screen as a Foundation document.
  // A new screen opens at the blank stop (or on keepId); a redraw keeps the highlight on the same choice.
  let current = null;
  function show(spec) {
    // In the drill, a finished task brings up the next step's page before the next play screen
    // (never over menus or the dawn report); Continue comes back here.
    if (inDrill() && spec.view && !spec.drillPage && !spec.plain && !spec.drillWait) {
      const st = R.Dr.advance(campaign);
      if (st) {
        saveCampaign();
        const again = () => show({ ...spec, redraw: false, keepId: spec.keepId ?? spec.focusId ?? null });
        if (st === 'end') showFinale(); else showDrillStep(st, again);
        return;
      }
    }
    if (inDrill() && !spec.plain) {
      const w = drillWords;
      spec = { ...spec, title: w(spec.title), status: w(spec.status), say: w(spec.say),
        paragraphs: (spec.paragraphs || []).map(p => typeof p === 'string' ? w(p) : { ...p, text: w(p.text) }),
        choices: spec.choices.map(c => ({ ...c, label: w(c.label), summary: w(c.summary), speak: w(c.speak) })) };
      // The coach: on every screen of the drill, the one choice to make next. The highlight starts
      // on it, and it is said after the screen.
      const tip = !spec.drillPage ? R.Dr.coach(campaign, spec.choices) : null;
      if (tip) {
        spec = { ...spec, coach: tip.text };
        if (spec.redraw) spec.focusId = tip.target; else spec.keepId = tip.target;
        if (spec.say) spec.say = spec.say + ' Next: ' + tip.text;
        else if (!spec.redraw) spec.say = spec.title + '. Next: ' + tip.text;
      }
    }
    const fresh = !spec.redraw;
    current = spec;
    document.body.classList.toggle('manual', !!spec.manual);
    document.body.classList.toggle('in-view', !!spec.view);
    document.body.classList.toggle('doc', !spec.view);
    document.body.classList.toggle('roster-screen', !!spec.roster);
    drawTitleArt(spec);
    drawLabel(spec.view && !spec.drillPage ? '' : spec.label || 'SCP Foundation · Reach Command');
    drawPanel(spec);
    $('screen-title').textContent = spec.title;
    document.title = spec.title === 'SCP: Unremembered' ? spec.title : spec.title + ' · SCP: Unremembered';
    const body = $('body');
    body.replaceChildren(...(spec.paragraphs || []).map(t => {
      const p = document.createElement('p');
      if (typeof t === 'string') p.textContent = t; else { p.textContent = t.text; p.className = t.className || ''; }
      return p;
    }));
    if (['SCP: Unremembered', 'Settings'].includes(spec.title)) {
      const notice = document.createElement('p'); notice.id = 'offline-speech-note'; notice.className = 'note'; notice.hidden = true; body.append(notice); refreshOfflineSpeech();
    }
    $('stage').hidden = !(spec.view && game.graphics !== 'text');
    if (spec.view) drawView();
    const box = $('choices');
    const items = spec.choices.map(c => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'btn'; b.textContent = c.label;
      if (c.summary) {
        const detail = document.createElement('span');
        detail.className = 'roster-summary'; detail.textContent = ' ' + c.summary;
        b.classList.add('roster-entry'); b.append(detail);
      }
      const item = { id: c.id, label: c.label, speak: c.speak, el: b, activate: () => c.act() };
      // Game screens (and menus that ask, with help: true) look up each choice's help by its id.
      const help = c.help || (spec.view || spec.help ? GameText.helpFor(c.id) : '');
      if (help) { b.setAttribute('aria-description', help); b.dataset.help = help; }
      b.addEventListener('click', () => { scanner.stop(); c.act(); });
      b.addEventListener('mouseenter', () => showHelp(b));
      b.addEventListener('focus', () => showHelp(b));
      return item;
    });
    box.replaceChildren(...items.map(i => i.el));
    // The help line only takes room on screens whose choices have help. In the drill, on the view,
    // it shows the task while nothing is highlighted.
    // In the drill, the coach's line takes the help line's place.
    helpIdle = '';
    $('coach').hidden = !spec.coach; $('coach-text').textContent = spec.coach || '';
    $('help').hidden = !!spec.coach || !items.some(i => i.el.dataset.help); $('help').textContent = '';
    // Long lists split into two columns, read top to bottom then left to right, so they never scroll.
    const many = !spec.view && (items.length > 6 || (spec.roster && items.length > 3));
    box.classList.toggle('roster', !!spec.roster);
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

  // The highlighted (or hovered, or focused) choice's help line.
  let helpIdle = '';
  function showHelp(el) { $('help').textContent = (el && el.dataset.help) || helpIdle; }

  function drawLabel(text) {
    const l = $('doc-label');
    if (!text) { l.replaceChildren(); return; }
    const bar = w => { const s = document.createElement('span'); s.className = 'redact'; s.style.width = w + 'em'; return s; };
    l.replaceChildren(document.createTextNode(text), bar(3.5), bar(1.6), bar(5));
  }
  // The picture beside the words, and an optional stamp. Words only shows no pictures.
  function drawPanel(spec) {
    const fig = $('panel'), page = $('page');
    const on = !!spec.panel && !spec.view && game.graphics !== 'text';
    fig.hidden = !on;
    page.classList.toggle('with-panel', on);
    page.hidden = !on && !(spec.paragraphs && spec.paragraphs.length);
    if (on) {
      if (spec.shot) {
        // Coordinates are pixels in the original 960 by 720 capture.
        // Stack distant controls without squeezing the whole screen into the guide.
        const ns = 'http://www.w3.org/2000/svg';
        const clips = document.createElement('div');
        clips.className = 'guide-clips';
        for (const [x, y, width, height] of spec.shot.regions) {
          const frame = document.createElementNS(ns, 'svg');
          frame.setAttribute('viewBox', [0, 0, width, height].join(' '));
          const crop = document.createElementNS(ns, 'svg');
          crop.setAttribute('width', width);
          crop.setAttribute('height', height);
          crop.setAttribute('overflow', 'hidden');
          frame.style.aspectRatio = width + ' / ' + height;
          const image = document.createElementNS(ns, 'image');
          image.setAttribute('x', -x);
          image.setAttribute('y', -y);
          image.setAttribute('width', 960);
          image.setAttribute('height', 720);
          image.setAttribute('href', 'img/guide/' + spec.shot.src + '.jpg');
          crop.append(image);
          frame.append(crop);
          clips.append(frame);
        }
        fig.replaceChildren(clips);
      } else fig.innerHTML = Panels.svg(spec.panel, highContrast());
      fig.setAttribute('role', 'img');
      fig.setAttribute('aria-label', spec.alt || '');
    } else { fig.replaceChildren(); fig.removeAttribute('role'); fig.removeAttribute('aria-label'); }
    page.querySelectorAll('.stamp').forEach(s => s.remove());
    if (spec.stamp && !spec.view) {
      const s = document.createElement('span'); s.className = 'stamp'; s.setAttribute('aria-hidden', 'true'); s.textContent = spec.stamp;
      page.append(s);
    }
  }

  function status(text, { speakIt = true } = {}) {
    text = drillWords(text);
    $('status').textContent = text;
    if (speakIt) speech.speak(text);
  }

  // ── Main menu ─────────────────────────────────────────────
  function showMain(keepId = null) {
    if (inDrill()) leaveDrill();
    const choices = [{ id: 'new', label: 'New game', act: () => campaign ? confirmReplace() : showNewGame() }];
    if (campaign && !campaign.over) choices.push({ id: 'continue', label: 'Continue', speak: 'Continue, day ' + campaign.day, act: () => showView() });
    const drill = savedDrill();
    choices.push(
      { id: 'training', label: drill ? 'Continue training' : 'Training', speak: drill ? 'Continue the winter drill, step ' + (drill.drill.step + 1) : 'Training: the winter drill', act: () => drill ? resumeDrill(drill) : startDrill(null) },
      { id: 'guide', label: 'Field guide', act: () => showGuide(0, () => showMain('guide')) },
      { id: 'howto', label: 'How to Play', act: () => showHowTo(0, () => showMain('howto')) },
      { id: 'settings', label: 'Settings', act: () => showSettings(() => showMain('settings')) },
      { id: 'exit', label: 'Exit Game', act: exitGame },
    );
    const paragraphs = [];
    if (store.profile.mode === 'invalid') paragraphs.push({ text: 'This hub launch could not be matched to a player, so progress won\'t be saved. Return to the hub and open the game again.', className: 'note' });
    show({ title: 'SCP: Unremembered', titleArt: true, paragraphs, choices, keepId, say: store.profile.mode === 'invalid' ? paragraphs[0].text : null });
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
        { id: 'story', label: 'Story campaign', speak: 'Story campaign. No way to lose.', act: () => offerTraining('story') },
        { id: 'full', label: 'Full campaign', speak: 'Full campaign. The standard game.', act: () => offerTraining('full') },
        { id: 'back', label: 'Back', act: () => showMain('new') },
      ],
    });
  }

  // Training first, or straight to the story. Training is recommended, so it comes first.
  function offerTraining(mode) {
    const q = 'The winter drill is a short guided level, a week before the story, on Lanternhold\'s training range. It shows how everything works, and every anomaly. It takes about 15 minutes, and you can skip it at any time.';
    show({
      title: 'Training first?', paragraphs: [q], say: q,
      choices: [
        { id: 'training', label: 'Training first (recommended)', act: () => startDrill(mode) },
        { id: 'story', label: 'Straight to the story', act: () => startCampaign(mode) },
        { id: 'back', label: 'Back', act: () => showNewGame(mode) },
      ],
    });
  }

  // ── The winter drill (js/rules/drill.js) ──────────────────
  function savedDrill() {
    const d = store.read('drill');
    return validCampaign(d) && d.mode === 'drill' && d.drill && !d.drill.done ? d : null;
  }
  function startDrill(then) {
    slot = 'drill'; map = null;
    campaign = R.Dr.create((Math.random() * 2 ** 31) >>> 0, then);
    saveCampaign();
    showDrillStep(R.Dr.step(campaign), () => showView());
  }
  function resumeDrill(d) {
    R.M.useLayout('range'); slot = 'drill'; map = null; campaign = d;
    showView();
  }
  // Back to the campaign's save and the valley.
  function leaveDrill() {
    R.M.useLayout('valley'); slot = 'campaign'; map = null;
    const c = store.read('campaign');
    campaign = validCampaign(c) ? c : null;
  }
  function finishDrill() {
    const then = campaign.drill.then;
    store.remove('drill');
    leaveDrill();
    if (then) startCampaign(then); else showMain('training');
  }
  // Skipping is different from leaving for later: finishDrill removes the separate drill save.
  // Keep the safe choice first and open on the usual blank scan stop.
  function confirmSkipDrill() {
    const then = campaign.drill.then;
    const q = 'Skipping deletes your saved winter drill progress. To take a break and continue training later, choose Main menu from Pause instead.'
      + (then ? ' If you skip, the ' + (then === 'full' ? 'full' : 'story') + ' campaign begins.' : ' Skipping returns to the main menu; your campaign is unchanged.');
    show({
      title: 'Skip the winter drill?', paragraphs: [q], say: q, plain: true,
      choices: [
        { id: 'keep', label: 'Keep training', act: () => showPause('continue') },
        { id: 'skip', label: then ? 'Skip and begin campaign' : 'Skip and return to main menu', act: finishDrill },
      ],
    });
  }
  // A step's page: what it teaches, with a picture (or the anomaly in the view), then the task.
  function showDrillStep(st, then) {
    const n = campaign.drill.step + 1, total = R.Dr.STEPS.length;
    // The task, as numbered steps; the coach then leads through them one choice at a time.
    const how = st.task.map((t, i) => (i + 1) + '. ' + t);
    const read = st.title + '. ' + st.text.join(' ') + ' What to do: ' + how.join(' ');
    show({
      title: st.title, drillPage: true, view: !!st.scene, scene: st.scene, panel: st.panel, alt: st.alt,
      paragraphs: [...st.text, { text: 'What to do:', className: 'how-head' }, ...how.map(t => ({ text: t, className: 'how' }))],
      label: 'Winter drill · ' + n + ' of ' + total, stamp: n === 1 ? 'Training' : null,
      status: 'Then follow the Next line, one choice at a time.', say: drillWords(read),
      choices: [
        ...(st.open === 'guide' ? [{ id: 'guide', label: 'Open the field guide', act: () => showGuide(0, () => { drillNote('guide'); then(); }) }] : []),
        { id: 'next', label: 'Continue', act: then },
        { id: 'again', label: 'Hear it again', act: () => speech.speak(read) },
      ],
    });
  }
  // The end of the drill: the first silent signal, then the story (or the main menu).
  function showFinale() {
    hub.achieve(ReachAchievements.drill(), store.profile);
    const p = R.Dr.FINALE, read = p.title + '. ' + p.text.join(' '), then = campaign.drill.then;
    show({
      title: p.title, drillPage: true, panel: p.panel, alt: p.alt, paragraphs: p.text, say: read,
      label: 'Winter drill · complete', stamp: 'Passed', status: 'Training complete.',
      choices: [
        { id: 'next', label: then ? 'Begin the story' : 'Main menu', act: finishDrill },
        { id: 'again', label: 'Hear it again', act: () => speech.speak(read) },
      ],
    });
  }
  function drillNote(ev) { if (inDrill()) { R.Dr.note(campaign, ev); saveCampaign(); } }

  // ── The field guide: every anomaly, shown in the view ─────
  function showGuide(i, back) {
    const G = GameText.FIELD_GUIDE, p = G[i], n = G.length, next = (i + 1) % n, read = p.title + '. ' + p.text.join(' ');
    show({
      title: p.title, view: true, scene: p.kind, plain: true, paragraphs: p.text, say: read,
      // In the drill: look through every page, then Back (highlighted on the last page).
      ...(inDrill() ? { coach: i < n - 1 ? 'Choose Next to see the next one (' + (i + 1) + ' of ' + n + ').' : 'That\'s all of them. Choose Back.', keepId: i < n - 1 ? 'next' : 'back' } : { keepId: i > 0 ? 'next' : null }),
      status: 'Field guide, page ' + (i + 1) + ' of ' + n,
      choices: [
        { id: 'next', label: 'Next: ' + G[next].short, act: () => showGuide(next, back) },
        { id: 'again', label: 'Hear it again', act: () => speech.speak(read) },
        { id: 'back', label: 'Back', act: back },
      ],
    });
  }

  function startCampaign(mode) {
    campaign = ReachWorld.create((Math.random() * 2 ** 31) >>> 0, mode);
    guide.acts = 0; guide.shownAt = -1;
    saveCampaign();
    showPrologue(0, true, () => showOrders());
  }

  // The story with pictures: the short opening of a new game, or the full eight pages from
  // Objectives. done() is where it leads afterwards.
  function showPrologue(page, short, done) {
    const P = short ? GameText.OPENING : GameText.PROLOGUE, p = P[page], last = page === P.length - 1;
    const read = p.title + '. ' + p.text.join(' ');
    show({
      title: p.title, paragraphs: p.text, panel: p.panel, alt: p.alt, say: read,
      label: (short ? 'Prologue' : 'The full story') + ' · ' + (page + 1) + ' of ' + P.length, status: 'Story page ' + (page + 1) + ' of ' + P.length,
      keepId: page > 0 ? 'next' : null,
      choices: [
        { id: 'next', label: last ? (short ? 'Your orders' : 'Done') : 'Next', act: () => last ? done() : showPrologue(page + 1, short, done) },
        { id: 'again', label: 'Hear it again', act: () => speech.speak(read) },
        { id: 'skip', label: short ? 'Skip the story' : 'Back', act: done },
      ],
    });
  }
  // One page of orders, then the first day.
  function showOrders() {
    const p = GameText.ORDERS(campaign.mode), read = p.title + '. ' + p.text.join(' ');
    show({
      title: p.title, paragraphs: p.text, panel: p.panel, alt: p.alt, say: 'Briefing file. ' + read,
      label: 'Briefing file · Director Hale', stamp: 'Eyes only', status: 'The full briefing is in Objectives, under Pause.',
      choices: [
        { id: 'next', label: 'Begin', speak: 'Begin the first day', act: () => showView() },
        { id: 'again', label: 'Hear it again', act: () => speech.speak(read) },
      ],
    });
  }

  // The briefing file: who you are, the situation, how to win and lose, and how a day works.
  // done() is where it leads afterwards: the first day, or back to Objectives.
  function showBriefing(page, done) {
    const B = GameText.BRIEFING(campaign.mode), p = B[page], last = page === B.length - 1;
    const read = p.title + '. ' + p.text.join(' ');
    show({
      title: p.title, paragraphs: p.text, panel: p.panel, alt: p.alt, say: (page === 0 ? 'Briefing file. ' : '') + read,
      label: 'Briefing file · Director Hale · ' + (page + 1) + ' of ' + B.length, stamp: page === 0 ? 'Eyes only' : null,
      status: 'Briefing page ' + (page + 1) + ' of ' + B.length, keepId: page > 0 ? 'next' : null,
      choices: [
        { id: 'next', label: last ? 'Done' : 'Next', act: () => last ? done() : showBriefing(page + 1, done) },
        { id: 'again', label: 'Hear it again', act: () => speech.speak(read) },
        { id: 'skip', label: 'Skip the briefing', act: done },
      ],
    });
  }

  // ── Hints: the guided first day ───────────────────────────
  // At most one hint at a time, the first time the player meets something, and never two in a row
  // without the player doing something between. Seen hints are kept with the player's preferences.
  const guide = { acts: 0, shownAt: -1 };
  function hintFor(screen, c, world) {
    if (!game.hints || inDrill()) return null;
    return R.G.nextHint(R.G.facts(campaign, c, world, screen, { acts: guide.acts, shownAt: guide.shownAt, seen: game.hintsSeen }));
  }
  function showHint(h, back) {
    game.hintsSeen.push(h.id); guide.shownAt = guide.acts; savePrefs();
    const read = 'Hint. ' + h.title + '. ' + h.text.join(' ');
    show({
      title: 'Hint: ' + h.title, view: true, paragraphs: h.text, say: read, status: dayLine(),
      choices: [
        { id: 'ok', label: 'Got it', act: back },
        { id: 'again', label: 'Hear it again', act: () => speech.speak(read) },
        { id: 'off', label: 'Turn hints off', speak: 'Turn hints off. You can turn them on again in Settings.', act: () => { game.hints = false; savePrefs(); back(); } },
      ],
    });
  }

  // ── The view: where play happens ──────────────────────────
  const R = { M: ReachMap, W: ReachWorld, N: ReachNight, D: ReachWords, F: ReachFiles, A: ReachAnomalies, G: ReachGuide, Rt: ReachRoute, Fc: ReachForecast, Dr: ReachDrill };
  let map = null;
  const me = () => R.W.get(campaign, campaign.current);
  function mapFor() {
    const layout = campaign.layout || 'valley';
    if (!map || map.seed !== campaign.seed || map.layout !== layout) map = R.M.generate(campaign.seed, layout);
    return map;
  }

  // Unity startup can block the same thread that handles the switches.
  // Only load the large build after an explicit 3D choice, never on the title.
  const wantsUnity = () => game.graphics === 'high' || game.graphics === 'standard';
  const view3d = View3D.create($('view3d'), {
    onReady() { if (current && current.view) drawView(); },
    onFail() { $('view3d').hidden = true; $('view3d').classList.add('off'); $('view').hidden = false; if (current && current.view) drawView(); },
  });
  const unityRatio = () => game.graphics === 'high' ? Math.min(2, window.devicePixelRatio || 1) : game.graphics === 'standard' ? 0.75 : 1;
  function drawView() {
    // The field guide (and the drill's anomaly pages) show a scene: one thing on open moor.
    const sc = current && current.scene ? R.Dr.scene(current.scene) : null;
    if ((!campaign && !sc) || game.graphics === 'text') return;
    const s = sc ? sc.s : campaign, m = sc ? sc.map : mapFor(), c = sc ? sc.c : me();
    if (!sc && current && current.map) { drawMap(c, current.map, current.mapKey); return; }
    const use3d = wantsUnity() && !view3d.failed;
    const view = {
      features: sc ? [...R.D.viewFeatures(s, m, c), ...sc.extra] : R.D.viewFeatures(s, m, c),
      hour: sc ? 3 : (R.W.DAY - c.time) / 2, quiet: R.W.quiet(s, c.x, c.y) / 100, contrast: highContrast(),
      // For the Unity view: the land around, how good to make it, and whether it may move.
      world: use3d ? R.D.worldView(s, m, c) : undefined, quality: game.graphics === 'standard' ? 'standard' : 'high', motion: !reducedMotion(),
    };
    if (use3d) { view3d.load(unityRatio()); view3d.setPixelRatio(unityRatio()); view3d.show(view); }
    const on3d = use3d && view3d.ready;
    $('view3d').classList.toggle('off', !on3d);
    // Keep a painted canvas behind the overlay, even during a context loss.
    $('view').hidden = false;
    const canvas = $('view'), stage = $('stage');
    const scale = { low: 0.5, standard: 0.75, high: 1, auto: Math.min(1, window.devicePixelRatio || 1) }[game.graphics] || 1;
    canvas.width = Math.max(320, Math.round(stage.clientWidth * scale));
    canvas.height = Math.max(160, Math.round(stage.clientHeight * scale));
    View2D.draw(canvas, view);
  }
  // The valley map takes the picture's place: always the 2D canvas, never Unity.
  function drawMap(c, targets, targetKey) {
    $('view3d').classList.add('off');
    const canvas = $('view'), stage = $('stage');
    canvas.hidden = false;
    canvas.width = Math.max(320, Math.round(stage.clientWidth * Math.min(2, window.devicePixelRatio || 1)));
    canvas.height = Math.max(160, Math.round(stage.clientHeight * Math.min(2, window.devicePixelRatio || 1)));
    MapView.draw(canvas, { s: campaign, map: mapFor(), current: c, hushed: R.Rt.seenHushed(campaign), targets: Array.isArray(targets) ? targets : [],
      hc: highContrast(), highlight: getComputedStyle(document.documentElement).getPropertyValue('--highlight').trim() || '#ffd23f', targetKey,
      names: id => R.W.info(id).short });
  }
  function dayLine(c = me()) {
    return 'Day ' + campaign.day + '. ' + R.W.info(c.id).short + ': ' + (c.time > 0 ? R.D.hours(c.time) + ' of daylight left.' : 'no daylight left.') + (inDrill() ? '' : ' The Quiet is ' + R.W.quietWord(R.W.quiet(campaign, c.x, c.y)) + '.');
  }
  // If the current commander can't be given orders any more, hand over to someone who can.
  function ensureCurrent() {
    if (R.W.controllable(campaign, me())) return true;
    const next = campaign.commanders.find(c => R.W.controllable(campaign, c));
    if (!next) return false;
    campaign.current = next.id; return true;
  }

  function showView(keepId = null, say = null, redraw = false, note = '') {
    if (campaign.over) { showEnd(); return; }
    ensureCurrent();
    const c = me(), m = mapFor(), words = R.D.view(campaign, m, c);
    const hint = hintFor('view', c, R.D.worldView(campaign, m, c));
    if (hint) { showHint(hint, () => showView(keepId, say, false, note)); return; }
    const title = R.W.info(c.id).short + ', ' + R.D.whereIs(m, c.x, c.y);
    show({
      title, view: true, keepId, redraw, focusId: redraw ? keepId : null,
      paragraphs: [words],
      status: note || dayLine(c),
      say: say !== null ? say : redraw ? null : title + '. ' + words,
      choices: [
        { id: 'move', label: 'Move ahead', act: moveAhead },
        { id: 'right', label: 'Turn right', act: () => turn(1) },
        { id: 'left', label: 'Turn left', act: () => turn(-1) },
        { id: 'actions', label: 'Actions', act: () => showActions() },
        { id: 'commanders', label: 'Commanders', act: () => showCommanders(0) },
        { id: 'night', label: 'Night', act: () => askNight() },
        { id: 'pause', label: 'Pause', act: () => showPause() },
      ],
    });
  }
  function turn(by, sure = false) {
    const c = me(), to = (c.facing + by + 8) % 8, id = by > 0 ? 'right' : 'left';
    const warn = !sure && R.A.turnWarning(campaign, c, to);
    if (warn) {
      const q = warn + ' Turn anyway?';
      show({
        title: 'Turn ' + (by > 0 ? 'right' : 'left') + '?', view: true, paragraphs: [q], say: q, status: dayLine(c),
        choices: [
          { id: 'stay', label: 'Don\'t turn', act: () => showView(id) },
          { id: 'turn', label: 'Turn anyway', act: () => turn(by, true) },
        ],
      });
      return;
    }
    c.facing = to;
    drillNote('turn');
    const said = afterAct();
    if (checkEndNow()) return;
    showView(id, [R.D.view(campaign, mapFor(), c), ...said].join(' '), !sure, said.join(' '));
  }
  // After anything done by day, the anomalies get their turn. Returns sentences to say.
  function afterAct() {
    guide.acts++;
    const said = R.A.day(campaign, mapFor());
    const met = R.A.meet(campaign, me());
    if (met) { const f = R.F.get(met); said.push('You have found the physician. ' + f.title + '. ' + f.text); }
    saveCampaign();
    return said;
  }
  function moveAhead() {
    const c = me(), res = R.W.move(campaign, mapFor(), c);
    if (!res.ok) { status(R.D.BLOCK_WORDS[res.block] || 'You can\'t go that way.'); return; }
    const said = afterAct();
    if (checkEndNow()) return;
    showView('move', [R.D.whereIs(mapFor(), c.x, c.y) + '. ' + R.D.view(campaign, mapFor(), c), ...said].join(' '), true, said.join(' '));
  }
  // Ren reaching the bell, or the Undercroft being taken, ends the game at once.
  function checkEndNow() {
    const end = R.N.checkEnd(campaign);
    if (!end) return false;
    campaign.over = end; saveCampaign(); showEnd(); return true;
  }

  // Actions that apply here and now. Anything that can't be done isn't listed.
  function showActions(keepId = null, say = null, redraw = false) {
    const c = me(), m = mapFor(), W = R.W;
    const done = (text, id) => { guide.acts++; saveCampaign(); showActions(id, text, true); };
    const choices = [
      { id: 'hear', label: 'Hear the view', act: () => speech.speak(R.D.viewLong(campaign, m, c)) },
      { id: 'status', label: 'Status', act: () => speech.speak(R.D.status(campaign, m, c)) },
    ];
    const order = R.Rt.order(campaign, m, c);
    if (order && order.state !== 'Reached') {
      const label = order.resume ? 'Continue course' : 'Review course';
      choices.push({ id: 'course', label, help: order.target.label + '. ' + order.reason,
        speak: label + '. ' + order.target.label + '. ' + order.reason, act: () => savedCourse(order) });
    } else if (!c.hidden && c.time > 0) choices.push({ id: 'course', label: 'Chart course', speak: 'Chart course. March as far as today allows in one go.', act: () => showCourse() });
    choices.push({ id: 'map', label: 'Map', speak: 'Map of the valley', act: () => showMap() });
    if (!c.hidden) choices.push({ id: 'search', label: 'Search', act: () => done(R.D.findWords(campaign, W.search(campaign, c), c), 'search') });
    for (const t of W.recruitable(campaign, c)) {
      const deal = W.terms(campaign, c, t);
      choices.push({ id: 'recruit-' + t.id, label: 'Recruit ' + W.info(t.id).short, speak: 'Recruit ' + W.info(t.id).name, act: () => deal ? showTerms(t, deal) : recruitNow(t) });
    }
    if (W.canRaise(campaign, c)) {
      const village = W.villageHere(campaign, c);
      choices.push({ id: 'raise', label: village ? 'Raise villagers' : 'Raise troops', speak: village ? 'Raise 50 villagers here' : 'Raise ' + W.raiseSize(c) + ' security from the garrison', act: () => {
        const r = W.raise(campaign, c); drillNote('raise');
        done(r.villagers ? '50 people of ' + r.place.name + ' follow ' + W.info(c.id).short + '.' : r.n + ' security from ' + r.place.name + ' join ' + W.info(c.id).short + '.', 'raise');
      } });
    }
    if (W.canGuard(campaign, c)) choices.push({ id: 'guard', label: 'Post guard', speak: 'Leave 100 security on guard here', act: () => { const r = W.guard(campaign, c); drillNote('guard'); done('100 security stay on guard at ' + r.place.name + '.', 'guard'); } });
    if (!W.attackBlock(campaign, m, c)) choices.push({ id: 'attack', label: 'Attack', speak: 'Attack the Hushed ahead. The battle is fought tonight.', act: () => {
      const lizard = W.scpAt(campaign, W.ahead(c).x, W.ahead(c).y) === 'scp682';
      W.attack(campaign, m, c);
      const said = afterAct();
      const t = [W.info(c.id).short + (lizard ? ' moves out onto the ice towards SCP-682. They will face it tonight.' : ' moves in on the Hushed. The battle will be fought tonight.'), ...said].join(' ');
      showView('actions', t, false, t);
    } });
    const A = R.A;
    if (A.canRecontain(campaign, c)) choices.push({ id: 'recontain', label: 'Recontain', speak: 'Recontain the sculpture. It takes the rest of the day.', act: () => { const t = A.recontain(campaign, c); saveCampaign(); showView('actions', t, false, t); } });
    if (A.metPhysician(campaign, c)) choices.push({ id: 'physician', label: 'Speak with the physician', act: () => showPhysician() });
    if (A.can999(campaign, c)) choices.push({ id: 'take999', label: 'Take SCP-999 along', act: () => { A.take999(campaign, c); done('SCP-999 bounds over to ' + W.info(c.id).short + ', delighted. It will keep their spirits up.', 'back'); } });
    for (const o of A.pass999To(campaign, c)) choices.push({ id: 'pass-' + o.id, label: 'Pass SCP-999 to ' + W.info(o.id).short, act: () => { A.pass999(campaign, c, o.id); done('SCP-999 goes happily to ' + W.info(o.id).short + '.', 'back'); } });
    for (const o of W.rigFor(campaign, c)) choices.push({ id: 'rig-' + o.id, label: 'Rig a sled for ' + W.info(o.id).short, speak: 'Rig a sled for ' + W.info(o.id).short + '. It takes half of ' + W.info(c.id).short + '\'s day.', act: () => { W.rig(campaign, c, o.id); done(W.info(c.id).short + ' rigs a sled from scrap. ' + W.info(o.id).short + ' can move faster now.', 'back'); } });
    if (A.doorHere(c) && !c.hidden) choices.push({ id: 'store', label: 'Enter the store', speak: 'Enter the endless store. One hour to any other door.', act: () => showStore() });
    if (W.canHide(c)) choices.push({ id: 'hide', label: 'Hide', act: () => { W.hide(c, true); done(W.info(c.id).short + ' is hidden' + (c.agents + c.security > 0 ? ', with ' + (c.agents + c.security) + ' people' : '') + '. The Hushed will pass by.' + (W.hasJob(c, 'smuggler') ? ' She can still move.' : ''), 'unhide'); } });
    if (c.hidden) choices.push({ id: 'unhide', label: 'Come out of hiding', act: () => { W.hide(c, false); done('Out of hiding.', 'hide'); } });
    choices.push({ id: 'back', label: 'Back', act: () => showView('actions') });
    show({
      title: 'Actions: ' + W.info(c.id).short, view: true, keepId, redraw, focusId: redraw ? keepId : null,
      paragraphs: [R.D.status(campaign, m, c)], status: say || dayLine(c), say,
      choices,
    });
  }

  function recruitNow(t) {
    const c = me(), W = R.W;
    const res = W.recruit(campaign, c, t.id);
    if (res.ok) {
      guide.acts++; saveCampaign();
      const text = W.info(t.id).name + ' joins you, with ' + R.D.people(t.agents + t.security) + ' people.'
        + ({ day: ' ' + W.info(c.id).short + '\'s day is over.', guard: ' 100 of ' + W.info(c.id).short + '\'s people stay on guard at Wythe.',
          leave: ' 100 of her security stay at Harrow Dam.', gift: res.terms && res.terms.to ? ' ' + W.info(c.id).short + ' takes their sledge.' : '' }[res.terms ? res.terms.kind : ''] || '');
      const job = W.JOBS[W.info(t.id).job];
      showActions('back', text + (job ? ' Their job: ' + job[0] + '. ' + job[1] : ''), true);
    }
  }
  // A recruit with terms: agree, or not now. If they won't come yet, say why.
  function showTerms(t, deal) {
    const c = me(), words = R.D.termsWords(c, t, deal);
    show({
      title: 'Recruit ' + R.W.info(t.id).short + '?', view: true, paragraphs: [words], say: words, status: dayLine(c),
      choices: [...(deal.ok ? [{ id: 'agree', label: 'Agree', act: () => recruitNow(t) }] : []),
        { id: 'back', label: deal.ok ? 'Not now' : 'Back', act: () => showActions('recruit-' + t.id) }],
    });
  }

  // ── Chart course and the map ──────────────────────────────
  // Reading an order never moves anyone. Only March commits the preview.
  function showCommanderOrders(back, page = 0) {
    const all = R.Rt.orders(campaign, mapFor()), size = 3;
    const batch = all.slice(page * size, page * size + size);
    const lines = batch.map(o => W0(R.W.get(campaign, o.commander)) + ' · ' + o.state + ' · ' + o.target.label + '. ' + o.reason);
    const choices = [];
    for (const o of batch) {
      const c = R.W.get(campaign, o.commander);
      if (o.state === 'Reached' || !R.W.controllable(campaign, c)) continue;
      const label = (o.resume ? 'Review ' : 'Command ') + W0(c);
      choices.push({ id: 'order-' + c.id, label, speak: label + '. ' + o.target.label, act: () => {
        const previous = campaign.current;
        campaign.current = c.id;
        if (o.resume) showCoursePreview(o.target, true, () => {
          campaign.current = previous;
          showCommanderOrders(back, page);
        });
        else { saveCampaign(); showView(); }
      } });
    }
    if (all.length > size) choices.push({ id: 'more', label: 'More orders', act: () => showCommanderOrders(back, (page + 1) * size < all.length ? page + 1 : 0) });
    choices.push({ id: 'back', label: 'Back', act: back });
    show({ title: 'Commander orders', paragraphs: lines, say: lines.join(' '), choices });
  }

  function savedCourse(o) {
    if (o.resume) { showCoursePreview(o.target, true); return; }
    const c = me(), text = o.state + '. ' + o.reason;
    show({ title: o.target.label, paragraphs: [text], say: W0(c) + '. ' + o.target.label + '. ' + text,
      choices: [
        ...(!c.hidden && c.time > 0 ? [{ id: 'change', label: 'Chart course', act: () => showCourse() }] : []),
        { id: 'clear', label: 'Clear course', act: clearCourse },
        { id: 'back', label: 'Back', act: () => showActions('course') },
      ] });
  }
  function clearCourse() {
    delete me().course;
    saveCampaign();
    showView('actions', 'Course cleared.', false, 'Course cleared.');
  }
  function showCourse(keepId = null) {
    const c = me(), m = mapFor(), ts = R.Rt.targets(campaign, m, c);
    const intro = 'Choose where to head. ' + W0(c) + ' marches as far as today allows, and stops at places, anomalies and the Hushed.';
    show({
      title: 'Chart course', view: true, map: ts, keepId, paragraphs: [intro], say: intro + ' ' + ts.map(t => t.desc).join(' '), status: dayLine(c),
      choices: [...ts.map((t, i) => ({ id: 'to-' + t.id, label: (ts.length > 1 ? (i + 1) + '. ' : '') + t.label, speak: t.desc, act: () => showCoursePreview(t) })),
        { id: 'back', label: 'Back', act: () => showActions('course') }],
    });
  }
  const W0 = c => R.W.info(c.id).short;
  const cap = t => t[0].toUpperCase() + t.slice(1);
  // Before marching: how far, what it costs, and what's known to be near the way.
  function showCoursePreview(t, continuing = false, back = null) {
    const c = me(), m = mapFor(), p = R.Rt.preview(campaign, m, c, t.x, t.y), words = R.D.courseWords(m, c, t, p);
    show({
      title: 'March to ' + t.label + '?', view: true, map: [t], paragraphs: [words], say: words, status: dayLine(c),
      choices: [...(p.steps ? [{ id: 'march', label: 'March', act: () => marchTo(t, continuing) }] : []),
        ...(inDrill() ? [] : continuing ? [
          { id: 'change', label: 'Change course', act: () => showCourse() },
          { id: 'clear', label: 'Clear course', act: clearCourse },
        ] : [{ id: 'save-course', label: c.course ? 'Replace course' : 'Save course', speak: 'Remember this destination without moving.', act: () => {
          R.Rt.remember(campaign, c, t); saveCampaign();
          const note = 'Course saved for ' + W0(c) + '. ' + t.label + '.';
          showView('actions', note, false, note);
        } }]),
        { id: 'back', label: 'Back', act: back || (() => continuing ? showActions('course') : showCourse('to-' + t.id)) }],
    });
  }
  function marchTo(t, continuing) {
    const c = me(), m = mapFor();
    if (!continuing && !inDrill()) R.Rt.remember(campaign, c, t);
    const res = R.Rt.march(campaign, m, c, t.x, t.y, () => afterAct());
    saveCampaign();
    if (checkEndNow()) return;
    if (!res.steps) {
      status(res.stop.kind === 'warning' ? res.stop.text : res.stop.kind === 'blocked' ? (R.D.BLOCK_WORDS[res.stop.block] || 'You can\'t go that way.') : 'Already there.');
      return;
    }
    const why = { arrived: 'Arrived at ' + t.label + '.', ally: 'Stopped near a possible recruit. Check Actions.', place: 'Stopped at ' + R.D.whereIs(m, c.x, c.y).replace(/^(at|on|in) /, '') + '.', contact: 'Stopped: something is just ahead.',
      warning: res.stop && res.stop.text, blocked: res.stop && (R.D.BLOCK_WORDS[res.stop.block] || 'The way is blocked.'), news: '' }[res.stop ? res.stop.kind : ''] || '';
    const note = [W0(c) + ' marched ' + res.steps + (res.steps === 1 ? ' square.' : ' squares.'), why, ...res.said].filter(Boolean).join(' ');
    showView('actions', [note, R.D.whereIs(m, c.x, c.y) + '. ' + R.D.view(campaign, m, c)].join(' '), false, note);
  }
  function showMap() {
    drillNote('map');
    const c = me(), m = mapFor(), ts = R.Rt.targets(campaign, m, c), seen = R.Rt.seenHushed(campaign);
    const words = [W0(c) + ' is ' + R.D.whereIs(m, c.x, c.y) + '.',
      seen.length ? 'Your commanders can see ' + seen.length + (seen.length === 1 ? ' group' : ' groups') + ' of the Hushed.' : 'None of your commanders can see the Hushed.',
      ...ts.map(t => t.desc)].join(' ');
    show({
      // The words are in the key (targets with distance and direction), spoken, and on Hear it again;
      // on screen they'd take the map's room, so only screen readers get them as text.
      title: 'Map', view: true, map: ts, paragraphs: [{ text: words, className: 'sr-only' }], say: 'Map. ' + words, status: dayLine(c),
      choices: [
        ...(c.time > 0 && !c.hidden ? [{ id: 'course', label: 'Chart course', act: () => { drillNote('map'); showCourse(); } }] : []),
        { id: 'again', label: 'Hear it again', act: () => speech.speak(words) },
        { id: 'back', label: 'Back', act: () => { drillNote('map'); showActions('map'); } },
      ],
    });
  }

  // Commanders, five to a page, nearest first. Choosing one takes control of them.
  function showCommanders(page = 0, keepId = null) {
    const c = me(), m = mapFor();
    const list = campaign.commanders.filter(o => o.recruited && !o.lost && o.id !== c.id)
      .sort((a, b) => R.M.steps(a, c) - R.M.steps(b, c));
    const size = 5, pages = Math.max(1, Math.ceil(list.length / size)), p = Math.min(page, pages - 1);
    const seen = R.Rt.seenHushed(campaign), risks = R.A.nightRisks(campaign);
    const choices = list.slice(p * size, p * size + size).map(o => {
      const ready = R.D.rosterReady(campaign, o, seen, risks);
      const job = R.W.JOBS[R.W.info(o.id).job];
      return { id: 'c-' + o.id, help: job ? job[0] + ': ' + job[1] : '', label: R.W.info(o.id).short, summary: ready.summary, speak: R.D.rosterLine(campaign, m, o, ready), act: () => {
        if (!R.W.controllable(campaign, o)) { status(R.W.info(o.id).short + (o.away > 0 ? ' is recovering at Lanternhold.' : ' cannot receive orders.')); return; }
        campaign.current = o.id; saveCampaign(); showView();
      } };
    });
    if (R.Rt.orders(campaign, m).length) choices.push({ id: 'orders', label: 'Commander orders', act: () => showCommanderOrders(() => showCommanders(p, 'orders')) });
    if (pages > 1) choices.push({ id: 'more', label: 'More commanders', speak: 'More commanders, page ' + ((p + 1) % pages + 1) + ' of ' + pages, act: () => showCommanders((p + 1) % pages, 'more') });
    choices.push({ id: 'back', label: 'Back', act: () => showView('commanders') });
    const intro = list.length ? 'Now: ' + R.W.info(c.id).short + '. Daylight in hours · Stamina out of 100.' : 'No one else is with you yet. Recruit commanders by reaching them in person.';
    show({ title: 'Commanders', roster: true, paragraphs: [intro], keepId, say: intro, status: pages > 1 ? 'Page ' + (p + 1) + ' of ' + pages : '', choices });
  }

  // SCP-049: speaking to it. The safe "walk on" is listed last, as the way back.
  function showPhysician() {
    const A = R.A, c = me();
    const reply = text => { saveCampaign(); showView('actions', text, false, text); };
    // The first time, its letter is read before anything is asked.
    const met = A.meet(campaign, c), letter = met && R.F.get(met);
    if (met) saveCampaign();
    const q = (letter ? letter.title + '. ' + letter.text + ' ' : '') + 'The physician waits, hands folded. Where should it work?';
    show({
      title: 'The physician', view: true, paragraphs: [q], say: q, status: dayLine(c),
      choices: [
        { id: 'north', label: 'Point it north', speak: 'Point it north, to the strongest Quiet', act: () => reply(A.speak049(campaign, 'north', me())) },
        { id: 'south', label: 'Point it at the Hushed near Lanternhold', act: () => reply(A.speak049(campaign, 'south', me())) },
        { id: 'leave', label: 'Ask it to leave the valley alone', act: () => reply(A.speak049(campaign, 'leave', me())) },
        { id: 'walk', label: 'Walk on', act: () => reply(A.speak049(campaign, 'walk', me())) },
      ],
    });
  }

  // SCP-3008: any other door, in an hour. With less than an hour of daylight, warn first.
  function showStore() {
    const A = R.A, c = me();
    const exits = A.storeExits(c);
    const late = A.storeAtNight(c);
    const go = id => {
      const t = A.useStore(campaign, mapFor(), c, id, R.M.rng(campaign.seed + campaign.day * 7 + c.time));
      drillNote('store');
      const said = afterAct();
      if (checkEndNow()) return;
      const all = [t, ...said].join(' ');
      showView('actions', all, false, all);
    };
    if (late) {
      const q = 'Less than an hour of daylight is left. You would still be inside the store at nightfall, when the staff come out.' + (c.kit === 'light' ? ' The light kit might get you out.' : ' Without a light kit, you would be lost.');
      show({
        title: 'The store at nightfall', view: true, paragraphs: [q], say: q, status: dayLine(c),
        choices: [
          { id: 'back', label: 'Stay outside', act: () => showActions('store') },
          { id: 'enter', label: 'Go in anyway', act: () => go(exits[0].id) },
        ],
      });
      return;
    }
    const q = 'Doors open onto the endless store. Which door will you come out of?';
    show({
      title: 'The endless store', view: true, paragraphs: [q], say: q, status: dayLine(c),
      choices: [...exits.map(p => ({ id: 'door-' + p.id, label: p.name[0].toUpperCase() + p.name.slice(1), act: () => go(p.id) })),
        { id: 'back', label: 'Back', act: () => showActions('store') }],
    });
  }

  // Night ends everyone's day. First the forecast: the fights coming, with a stance to choose for
  // each, where the Hushed are heading, and the anomalies. Skipped only when there is nothing to
  // say and Ask before Night is off (or nobody has much daylight left).
  function askNight(keepId = null) {
    const m = mapFor(), fc = R.Fc.forecast(campaign, m);
    const urgent = fc.fights.length || fc.warnings.length || (fc.clapper && ['caught', 'near'].includes(fc.clapper.risk));
    if (!urgent && !keepId && (!game.askNight || !fc.fresh.length)) { night(); return; }
    const lines = R.D.forecastWords(campaign, m, fc), read = lines.join(' ');
    // Fights where you have commanders come first, so their numbers match the buttons.
    const fights = [...fc.fights.filter(f => f.who.length), ...fc.fights.filter(f => !f.who.length)];
    const num = i => fights.length > 1 ? (i + 1) + '. ' : '';
    const choices = fights.filter(f => f.who.length).slice(0, 3).map((f, i) => {
      const n = R.D.fightName(m, f);
      return { id: 'fight-' + i, label: num(i) + n.who + ': ' + R.D.STANCE_NAMES[f.stance], speak: R.D.fightLine(m, f) + ' Choose to change.', act: () => showStance(f, i) };
    });
    show({
      title: 'Before nightfall', view: true, map: fights.map((f, i) => ({ id: 'fight-' + i, label: R.D.fightName(m, f).who, x: f.x, y: f.y })), mapKey: 'A fight tonight',
      paragraphs: [read], say: keepId ? null : 'Before nightfall. ' + read, status: dayLine(), keepId,
      choices: [...choices,
        { id: 'end', label: 'End the day', act: night },
        { id: 'wait', label: 'Keep going', speak: 'Wait, keep going', act: () => showView('night') }],
    });
  }
  // Press the attack, Hold or Withdraw, with the odds of each.
  function showStance(f, i) {
    const m = mapFor(), n = R.D.fightName(m, f);
    const odds = Object.fromEntries(R.Fc.STANCES.map(st => [st, R.Fc.odds(campaign, m, f, st)]));
    const more = { press: ' Costs extra stamina.', hold: '', withdraw: f.garrison ? ' ' + n.who + ' pull' + (f.who.length > 1 ? '' : 's') + ' back a square, and the garrison fights alone.' : ' ' + n.who + ' pull' + (f.who.length > 1 ? '' : 's') + ' back a square.' };
    const words = R.Fc.STANCES.map(st => R.D.STANCE_NAMES[st] + ': ' + R.D.oddsWords(odds[st], f, st) + more[st]);
    const intro = cap(n.who) + (f.certain ? ' will fight ' : ' will likely be attacked by ') + R.D.people(f.foes) + ' Hushed.';
    show({
      title: cap(n.who) + ', ' + (f.place ? 'at ' + n.where : n.where), view: true, map: [{ id: 'fight', label: '', x: f.x, y: f.y }], mapKey: 'The fight',
      paragraphs: [intro, ...words], say: [intro, ...words].join(' '), status: dayLine(),
      keepId: f.stance,
      choices: [...R.Fc.STANCES.map((st, k) => ({ id: st, label: R.D.STANCE_NAMES[st], speak: words[k], act: () => { R.Fc.setStance(campaign, f, st); drillNote('stance'); saveCampaign(); askNight('fight-' + i); } })),
        { id: 'back', label: 'Back', act: () => askNight('fight-' + i) }],
    });
  }
  function night() {
    const events = R.N.night(campaign, mapFor());
    ensureCurrent();
    saveCampaign();
    const pages = R.D.reportPages(campaign, mapFor(), events);
    const hint = !campaign.over && hintFor('report', me(), null);
    if (hint) showHint(hint, () => showReport(pages, 0)); else showReport(pages, 0);
  }
  function showReport(pages, i) {
    const last = i === pages.length - 1;
    const orders = last ? R.Rt.orders(campaign, mapFor()) : [];
    const summary = ['Urgent', 'Blocked', 'Reached', 'Ready'].map(state => {
      const count = orders.filter(o => o.state === state).length;
      return count ? count + ' ' + state.toLowerCase() : '';
    }).filter(Boolean).join(', ');
    const text = pages[i] + (summary ? ' Orders: ' + summary + '.' : '');
    show({
      title: 'Dawn, day ' + campaign.day, view: !campaign.over, drillWait: true, paragraphs: [text], say: (i === 0 ? 'Dawn report. ' : '') + text,
      status: 'Report ' + (i + 1) + ' of ' + pages.length,
      choices: [
        { id: 'next', label: last ? (campaign.over ? 'Continue' : 'Back to the day') : 'Next', act: () => last ? showView() : showReport(pages, i + 1) },
        ...(orders.length ? [{ id: 'orders', label: 'Commander orders', act: () => showCommanderOrders(() => showReport(pages, i)) }] : []),
        { id: 'again', label: 'Hear it again', act: () => speech.speak(text) },
      ],
    });
  }

  function showEnd(i = 0) {
    const pages = R.D.endPages(campaign), text = pages[i], last = i === pages.length - 1;
    const won = campaign.over.result === 'won';
    show({
      title: won ? 'The bell' : 'The Long Quiet', paragraphs: [text], say: text, status: 'Page ' + (i + 1) + ' of ' + pages.length,
      label: 'Final report · Day ' + campaign.day, stamp: won ? 'Resolved' : 'Lost', panel: won ? 'bell' : 'hushed', alt: won ? 'The bronze bell in its chamber.' : 'People walking into the fog.',
      choices: [
        { id: 'next', label: last ? 'Main menu' : 'Next', act: () => last ? showMain('new') : showEnd(i + 1) },
        { id: 'again', label: 'Hear it again', act: () => speech.speak(text) },
      ],
    });
  }

  // Files found, five to a page; choosing one reads it.
  function showFiles(page = 0, keepId = null) {
    const ids = campaign.files, size = 5, pages = Math.max(1, Math.ceil(ids.length / size)), p = Math.min(page, pages - 1);
    const choices = ids.slice(p * size, p * size + size).map(id => {
      const f = R.F.get(id);
      return { id: 'f-' + id, label: f.title, act: () => { drillNote('file'); if (inDrill()) show({ ...current, redraw: true, say: null, status: undefined }); $('status').textContent = f.text; speech.speak(f.title + '. ' + f.text); } };
    });
    if (pages > 1) choices.push({ id: 'more', label: 'More files', act: () => showFiles((p + 1) % pages, 'more') });
    choices.push({ id: 'back', label: 'Back', act: () => showPause('files') });
    const intro = inDrill() ? 'The range office\'s files. Choose one to hear it.' : ids.length + ' of ' + R.F.FILES.length + ' archive files found. Choose one to hear it.';
    show({ title: 'Files', paragraphs: [intro], keepId, choices });
  }

  // ── Pause: Continue, Settings, I Need Help, How to Play, Main menu, Exit Game ──
  function showPause(keepId = null) {
    show({
      title: 'Paused', keepId, say: keepId ? null : 'Paused', help: true,
      choices: [
        { id: 'continue', label: 'Continue', act: () => showView('pause') },
        { id: 'objectives', label: 'Objectives', act: () => showObjectives() },
        { id: 'settings', label: 'Settings', act: () => showSettings(() => showPause('settings')) },
        { id: 'help', label: 'I Need Help', act: needHelp },
        { id: 'files', label: 'Files', speak: 'Archive files, ' + campaign.files.length + ' found', act: () => showFiles() },
        { id: 'howto', label: 'How to Play', act: () => showHowTo(0, () => showPause('howto')) },
        { id: 'guide', label: 'Field guide', act: () => showGuide(0, () => { drillNote('guide'); showPause('guide'); }) },
        ...(inDrill() ? [{ id: 'skip', label: 'Skip training', speak: campaign.drill.then ? 'Skip training, and begin the story' : 'Skip training', act: confirmSkipDrill }] : []),
        { id: 'main', label: 'Main menu', speak: 'Main menu. Your game is saved.', act: () => showMain('continue') },
        { id: 'exit', label: 'Exit Game', act: exitGame },
      ],
    });
  }
  // What you're trying to do and how it's going, with the briefing a choice away.
  function showObjectives(keepId = null) {
    if (inDrill()) {
      const paras = R.Dr.objectives(campaign), read = paras.join(' ');
      show({
        title: 'Objectives', paragraphs: paras, say: 'Objectives. ' + read, keepId, label: 'Drill orders · Day ' + campaign.day, stamp: 'Training',
        choices: [{ id: 'again', label: 'Hear it again', act: () => speech.speak(read) }, { id: 'back', label: 'Back', act: () => showPause('objectives') }],
      });
      return;
    }
    const paras = R.G.objectives(campaign, mapFor(), R.D.whereIs);
    const read = paras.join(' ');
    show({
      title: 'Objectives', paragraphs: paras, say: 'Objectives. ' + read, keepId, label: 'Situation report · Day ' + campaign.day, stamp: 'Current',
      choices: [
        { id: 'again', label: 'Hear it again', act: () => speech.speak(read) },
        { id: 'read', label: 'Briefing and story', act: () => showReading() },
        { id: 'back', label: 'Back', act: () => showPause('objectives') },
      ],
    });
  }

  // The full briefing file and the full story, to read again at any time.
  function showReading(keepId = null) {
    show({
      title: 'Briefing and story', keepId, label: 'Archive · Lanternhold',
      paragraphs: ['The briefing file says who you are, the situation, how to win, and how a day works. The full story is the eight-page prologue.'],
      choices: [
        { id: 'briefing', label: 'Briefing', speak: 'Read the briefing', act: () => showBriefing(0, () => showReading('briefing')) },
        { id: 'story', label: 'Full story', speak: 'Read the full story', act: () => showPrologue(0, false, () => showReading('story')) },
        { id: 'back', label: 'Back', act: () => showObjectives('read') },
      ],
    });
  }

  // Says "I need help, please!" twice, even with Text to Speech off, and shows the words. Auto Scan
  // stays on this choice while it plays and moves on one interval after it ends.
  function needHelp() {
    $('status').textContent = GameSpeech.HELP_CALL;
    const a = $('announcer'); a.textContent = ''; a.textContent = GameSpeech.HELP_CALL;
    scanner.hold();
    speech.help(() => { if (speech.offlineNotice() === 'Offline speech unavailable') $('status').textContent = GameSpeech.HELP_CALL + ' Offline speech unavailable: this request is shown as text.'; scanner.release(); });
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
    const G = { auto: 'Auto (2D)', high: 'High (3D)', standard: 'Standard (3D)', low: 'Low (2D)', text: 'Words only' };
    const choices = [
      { id: 'tts', label: 'Text to speech: ' + (voice.enabled ? 'On' : 'Off'), act: disarm(() => {
        voice.enabled = !voice.enabled; if (!voice.enabled) speech.cancel(); savePrefs(); hub.tellVoice({ ttsEnabled: voice.enabled });
        again('tts', voice.enabled ? 'Text to speech on' : 'Text to speech off');
      }) },
      ...(!offlineSpeech() ? [{ id: 'voice', label: 'Voice: ' + (cv ? cv.name : 'system default'), act: disarm(() => {
        if (voices.length < 2) { again('voice', 'No other voices on this device'); return; }
        const i = (Math.max(0, voices.indexOf(cv)) + 1) % voices.length;
        voice.voiceName = voices[i].name; voice.voiceIndex = i; savePrefs();
        hub.tellVoice({ voiceName: voice.voiceName, voiceIndex: i });
        again('voice', 'Voice: ' + voice.voiceName);
      }) }] : []),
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
      { id: 'hints', label: 'Hints: ' + (game.hints ? 'On' : 'Off'), act: disarm(() => {
        game.hints = !game.hints; if (game.hints) game.hintsSeen = []; savePrefs();
        again('hints', game.hints ? 'Hints on. They start again from the beginning.' : 'Hints off.');
      }) },
      { id: 'auto', label: 'Auto scan: ' + (scan.mode === 'auto' ? 'On — One Switch' : 'Off — Two Switches'), act: disarm(() => {
        scan.mode = scan.mode === 'auto' ? 'manual' : 'auto'; savePrefs(); hub.tellScan({ autoScan: scan.mode === 'auto' }); scanner.prefsChanged();
        again('auto', scan.mode === 'auto' ? 'Auto scan on. One switch. Wait for your choice to be highlighted, then press your switch.' : 'Auto scan off. Two switches. Next switch moves the highlight; Select switch chooses.');
      }) },
      { id: 'speed', label: 'Scan speed: ' + secs + (secs === 1 ? ' second' : ' seconds'), act: disarm(() => {
        const next = secs % 5 + 1; scan.interval = next * 1000; savePrefs(); hub.tellScan({ scanInterval: scan.interval });
        again('speed', 'Scan speed ' + next + (next === 1 ? ' second' : ' seconds'));
      }) },
    ];
    // Reset Progress is two-step: the first choice arms it and says what it deletes.
    // It deletes the campaign and any training in progress, whichever is being played.
    if (campaign || savedDrill()) choices.push({ id: 'reset', label: resetArmed ? 'Reset progress: choose again to delete your game' : 'Reset progress', act: () => {
      if (!resetArmed) { resetArmed = true; again('reset', 'Reset progress deletes your saved game and any training in progress, and it can\'t be undone. Choose Reset progress again to delete it, or anything else to keep it.'); return; }
      resetArmed = false; store.remove('campaign'); store.remove('drill');
      R.M.useLayout('valley'); slot = 'campaign'; campaign = null; map = null;
      settingsBack = () => showMain('settings');
      again('back', 'Progress reset. Your saved game has been deleted.');
    } });
    choices.push({ id: 'back', label: 'Back', act: disarm(() => settingsBack()) });
    const notes = [];
    if (hub.embedded) notes.push({ text: 'Text to speech, voice, Auto Scan and scan speed are shared with the hub. Parking, the brake and Wait for Speech are in the hub\'s own settings.', className: 'note' });
    show({ title: 'Settings', paragraphs: notes, choices, redraw, keepId, focusId: keepId, say });
  }

  // ── How to Play ───────────────────────────────────────────
  function howToPages() {
    const groups = [
      ['Your starting team', 'Mara can give orders across the valley. Ren can carry the Clapper through the Quiet unharmed, but can’t fight.', 'Try sending Tate ahead. He spots the Hushed two squares further away. Fenwick can press the attack without the extra cost.'],
      ['Keeping people safe', 'If your squad is tired, spend the night with Lisle. Everyone on her square wakes with full stamina. Baptiste gives his troops the protection of walls even in the open.', 'Moth can move with her people while hidden. If you need reinforcements, Varga raises 200 troops at a time.'],
      ['Finding support', 'Price can rally 50 villagers once at each village or chapel. Recruit the Kells and they’ll bring a vehicle for the person who found them.', 'If Mara is lost, Okafor keeps commanders within six squares under your control. Dace can contain the sculpture without security or a crate.'],
      ['Gathering information', 'A file found by Imrie reveals the Hushed for the day. If a search comes up empty, Marsh knows where to look. Harker doubles the walls where he stands and reduces losses.', 'Quill spots anomalies at twice the usual distance. Even the physician listens to him.'],
      ['Travelling further', 'If someone needs a lift, Rowe can build them a sled on her square. Abara can stop SCP-096 without a hood for anyone sharing her square.', 'Fenn’s people never tire. For a route through forest or fells, try Vos. She crosses them as easily as open moor.'],
    ];
    const out = [...GameText.HOW_TO];
    const at = out.findIndex(p => p[0] === 'Battles') + 1;
    const jobs = groups.map(([title, ...words], i) => [title, words, {
      src: 'group' + i, regions: [[14, 195, 226, 265]],
      alt: 'Commanders: ' + R.W.COMMANDERS.slice(i * 4, i * 4 + 4).map(c => c.short).join(', '),
    }]);
    out.splice(at, 0, ...jobs);
    return out;
  }
  function showHowTo(page, back, keepId = null) {
    const HOW = howToPages();
    const [title, instructions, shot] = HOW[page];
    const paras = title === 'Switch controls' ? [instructions[scan.mode === 'auto' ? 1 : 0]] : instructions;
    const picture = { panel: shot.art || shot.src, shot: shot.src ? shot : null, alt: shot.alt };
    const pages = HOW.length, last = page === pages - 1;
    const counter = 'Page ' + (page + 1) + ' of ' + pages;
    const read = counter + '. ' + title + '. ' + paras.join(' ') + (last ? ' End of guide. Choose Finish guide to go back.' : '');
    show({
      ...picture, manual: true, plain: true, title: 'How to Play: ' + title, paragraphs: paras, keepId, say: read,
      status: counter + (last ? ' — End of guide' : ''),
      choices: [
        ...(last ? [{ id: 'finish', label: 'Finish guide', act: back }]
          : [{ id: 'next', label: 'Next page', act: () => showHowTo(page + 1, back, 'next') }]),
        ...(page > 0 ? [{ id: 'previous', label: 'Previous', act: () => showHowTo(page - 1, back, 'previous') }] : []),
        { id: 'read', label: 'Read aloud', act: () => speech.speak(read) },
        ...(!last ? [{ id: 'back', label: 'Back', act: back }] : []),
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
