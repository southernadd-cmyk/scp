// The guided first day and the Objectives screen. nextHint picks at most one hint, the first time
// the player meets something, and never two in a row without the player doing something between.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./map.js'), require('./world.js'), require('./files.js'));
  else root.ReachGuide = factory(root.ReachMap, root.ReachWorld, root.ReachFiles);
})(typeof self !== 'undefined' ? self : this, function (M, W, F) {
  'use strict';

  // In order of priority. `when` gets the context described at nextHint.
  const HINTS = [
    { id: 'view', title: 'The view', when: x => x.screen === 'view', text: [
      'This is what Mara can see. The picture and the words below it show the same thing: what lies ahead, as far as the horizon.',
      'The line at the bottom gives the day, the daylight left, and how thick the Quiet is here.',
    ] },
    { id: 'moving', title: 'Looking and moving', when: x => x.screen === 'view' && x.acts >= 1, text: [
      'Turn left and Turn right look around, an eighth of the circle at a time, and cost nothing.',
      'Move ahead walks one square the way you face, and uses daylight: more over hills and through forest, less in a vehicle.',
    ] },
    { id: 'hushed', title: 'The Hushed', when: x => x.screen === 'view' && x.hushedNear, text: [
      'Those are the Hushed: people the Quiet has taken. They move by night, and they take places and people.',
      'A commander who leads troops can attack them from Actions; the battle is fought that night. Otherwise, keep your distance or hide.',
    ] },
    { id: 'anomaly', title: 'An anomaly', when: x => x.screen === 'view' && x.anomalyNear, text: [
      'Something ahead isn\'t natural. The Foundation\'s anomalies are loose in the valley, and each one behaves in its own way.',
      'Listen to what the view says about it. The archive files you find explain more.',
    ] },
    { id: 'recruit', title: 'Someone to recruit', when: x => x.screen === 'view' && x.canRecruit, text: [
      'Someone here could join you. Open Actions and choose Recruit.',
      'Each commander brings their own people and their own day of daylight.',
    ] },
    { id: 'actions', title: 'Actions', when: x => x.screen === 'view' && x.acts >= 3, text: [
      'Actions lists what can be done right where you stand: search, recruit, raise troops, hide, attack, and more. Only what\'s possible is listed.',
      'Search the places you reach: some hold supplies, kit or archive files.',
    ] },
    { id: 'commanders', title: 'Commanders', when: x => x.screen === 'view' && x.acts >= 6, text: [
      'Commanders switches to anyone else you lead. Each has a day of their own.',
      'Ren carries the Clapper. To win the quiet way, walk Ren north to the Undercroft, at the top of the valley.',
    ] },
    { id: 'file', title: 'An archive file', when: x => x.screen === 'view' && x.files >= 1, text: [
      'You found an archive file. Together, the files tell how this began.',
      'Hear them again at any time from Pause, then Files.',
    ] },
    { id: 'evening', title: 'Evening', when: x => x.screen === 'view' && x.time <= 4, text: [
      'The light is going. When a commander\'s daylight runs out, they can\'t move again until morning.',
      'When everyone has done what they can, choose Night.',
    ] },
    { id: 'dawn', title: 'The dawn report', when: x => x.screen === 'report', text: [
      'Each dawn, a report says what happened in the night: where the Hushed moved, how battles went, and who was lost or came home.',
      'Then a new day begins, with everyone\'s daylight back.',
    ] },
  ];

  // x: { screen: 'view' | 'report', acts: things done this session, shownAt: acts when the last
  // hint was shown (or -1), seen: ids already shown, and the facts the hints look at. }
  function nextHint(x) {
    if (x.shownAt >= 0 && x.acts === x.shownAt && x.screen === 'view') return null;
    return HINTS.find(h => !x.seen.includes(h.id) && h.when(x)) || null;
  }

  // The facts nextHint needs, from the game and the view's world (describe.worldView).
  function facts(s, c, world, screen, extra) {
    const things = world ? world.things : [];
    return Object.assign({
      screen, time: c.time, files: s.files.length,
      hushedNear: things.some(t => t.kind === 'hushed'),
      anomalyNear: things.some(t => t.kind.startsWith('scp')),
      canRecruit: W.recruitable(s, c).length > 0,
    }, extra);
  }

  const DIRS = M.FACINGS;
  const opposite = d => DIRS[(DIRS.indexOf(d) + 4) % 8];
  function direction(from, to) {
    const dx = to.x - from.x, dy = to.y - from.y;
    if (!dx && !dy) return '';
    const a = Math.atan2(dx, -dy);  // north is up (smaller y)
    return DIRS[(Math.round(a / (Math.PI / 4)) + 8) % 8];
  }

  // The Objectives screen's paragraphs. whereIs(map, x, y) names a square.
  function objectives(s, map, whereIs) {
    const ren = W.get(s, 'ren'), mara = W.get(s, 'mara');
    const under = W.placeById('undercroft');
    const out = ['To win, get Ren and the Clapper to the bell, or take the Undercroft by force. Both is best. ' +
      (s.mode === 'story' ? 'Story campaign: you can\'t lose.' : 'You lose if Lanternhold falls, or if Mara and Ren are both lost.')];
    if (ren.lost) out.push('Ren has been lost to the Quiet. The Undercroft can still be taken by force.');
    else if (ren.away > 0) out.push('Ren is away, and will be back in ' + ren.away + (ren.away === 1 ? ' night.' : ' nights.'));
    else {
      const d = M.dist(ren, under);
      out.push('Ren is ' + whereIs(map, ren.x, ren.y) + (d === 0 ? '' : ', ' + d + ' squares south of the Undercroft'.replace('south', opposite(direction(ren, under)))) +
        (ren.item === 'clapper' ? ', with the Clapper.' : '. Ren no longer has the Clapper.'));
    }
    const g = s.garrisons, lh = g.lanternhold;
    out.push((g.undercroft.holder === 'coalition' ? 'Your coalition holds' : 'The Hushed hold') + ' the Undercroft. ' +
      (lh.holder === 'coalition' ? 'Lanternhold holds, with ' + lh.people + ' people.' : 'Lanternhold has fallen.') +
      (mara.lost ? ' Mara has been lost; only Ren can be given orders.' : ''));
    const retaken = Object.entries(g).filter(([id, v]) => v.holder === 'coalition' && W.placeById(id).holder === 'hushed').length;
    out[out.length - 1] += ' Day ' + s.day + ': ' + retaken + (retaken === 1 ? ' place' : ' places') + ' retaken, ' + s.scattered + ' Hushed brought home, ' + s.files.length + ' of ' + F.FILES.length + ' files found.';
    return out;
  }

  return { HINTS, nextHint, facts, objectives, direction };
});
