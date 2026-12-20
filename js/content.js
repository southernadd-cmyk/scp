// Words shown and spoken by the menus. Story text is CC BY-SA 3.0 (see ATTRIBUTION.md).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GameText = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const HOW_TO = [
    ['Controls', [
      'With two switches, Space moves the highlight to the next choice and Enter chooses it. Holding Space moves backwards.',
      'With one switch, turn on Auto Scan in Settings. The highlight moves by itself and Enter chooses. Space pauses and restarts the scan.',
      'A blank stop comes between the last choice and the first, so nothing is chosen by accident. Pause is always in the list while you play.',
    ]],
    ['The game', [
      'A bell has made the people of a winter valley forget themselves. You command the last people still standing, one day at a time.',
      'Look around in eight directions and move your commanders across the valley. When everyone has done what they can, choose Night. The Hushed move in the dark, and a report is read at dawn.',
      'Every view is described in words, so you can play by listening. The game saves as you go.',
    ]],
    ['About', [
      'SCP: Unremembered is an original game set in the world of the SCP Foundation.',
      'It draws on the SCP Wiki, licensed under Creative Commons Attribution-ShareAlike 3.0. The story and its text are shared under the same licence. Full credits are in the game\'s ATTRIBUTION file.',
      'This version is an early build: the menus, settings and switch controls are ready; the valley and its rules come next.',
    ]],
  ];

  const PROLOGUE = [
    ['The longest night', [
      'Dusk on the winter solstice, in a sealed valley the Foundation calls the Reach.',
      'At Lanternhold, Director Mara Hale\'s command handset picks up a signal that is only silence. In the archive, the lights flicker. Ren Ashdown looks up from a file. Ren remembers every day of their life, and on none of them have those lights done that.',
    ]],
    ['The Quiet', [
      'Sixty kilometres north, in the Undercroft, a bell with no clapper has been rung on purpose. It makes no sound. It takes away what people are sure of.',
      'The Undercroft has stopped answering. By morning, its staff will be walking south.',
      'In Lanternhold\'s archive sits the bell\'s missing clapper, and the one person in the valley the bell cannot touch.',
    ]],
  ];

  return { HOW_TO, PROLOGUE };
});
