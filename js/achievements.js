// Achievements for the Switch Game Hub (switch/docs/game-achievements.md): which ones a player's own
// progress has earned, as messages. The list players see is in hub.config.json. Words and rules only;
// hub.js sends them. The hub ignores repeats, so these can be worked out again at any time.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ReachAchievements = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const unlock = id => ({ type: 'hub-achievement-unlocked', achievementId: id });
  const step = (event, id) => ({ type: 'hub-achievement-progress', eventId: event, occurrenceId: String(id) });

  const START = ['mara', 'ren', 'fenwick', 'tate'];
  // c: a story or full campaign. The winter drill has its own (drill), and otherwise earns nothing.
  function signals(c) {
    if (!c || c.mode === 'drill') return [];
    const o = c.over, won = !!o && o.result === 'won';
    const out = c.commanders.filter(m => m.recruited && !START.includes(m.id)).map(m => step('commander-recruited', m.id));
    // (the file under the bell is read out on the last pages, after the campaign is saved)
    for (const f of won && o.rang ? [...c.files, 'f15'] : c.files) out.push(step('file-found', f));
    if (won && o.rang) out.push(unlock('ring-the-bell'));
    if (won && o.retaken) out.push(unlock('retake-the-undercroft'));
    if (won && c.mode === 'full') out.push(unlock('full-campaign'));
    if (won && c.mode === 'full' && !c.commanders.some(m => m.lost)) out.push(unlock('no-one-forgotten'));
    return out;
  }
  const drill = () => [unlock('winter-drill')];
  return { signals, drill, START };
});
