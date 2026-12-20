// Words shown and spoken by the menus. Story text is CC BY-SA 3.0 (see ATTRIBUTION.md).
// Each story page names a picture from js/panels.js, with a short description of it.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GameText = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const HOW_TO = [
    ['Your goal', [
      'You are Director Mara Hale. A silent bell is making the valley forget itself, and the people it takes, the Hushed, serve it.',
      'You win if Ren carries the Clapper north to the bell in the Undercroft, or if your coalition takes the Undercroft by force. Both is best.',
      'In the full campaign you lose if Lanternhold falls, or if Mara and Ren are both lost. Objectives, in Pause, shows how you are doing.',
    ]],
    ['A day', [
      'You command one person at a time. The picture shows what they can see; the words below it say the same.',
      'Turn to look around; Move ahead walks one square and uses daylight. Actions does things where you stand. Commanders switches to someone else.',
      'When everyone is done, choose Night. The Hushed move, battles are fought, and a report is read at dawn.',
    ]],
    ['Controls', [
      'With two switches, Space moves the highlight to the next choice and Enter chooses it. Holding Space moves backwards.',
      'With one switch, turn on Auto Scan in Settings. The highlight moves by itself and Enter chooses. Space pauses and restarts the scan.',
      'A blank stop between the last choice and the first means nothing is chosen by accident. Pause is always in the list.',
    ]],
    ['About', [
      'SCP: Unremembered is an original game set in the world of the SCP Foundation. Every view is described in words, so you can play by listening, and the game saves as you go.',
      'It draws on the SCP Wiki, licensed under Creative Commons Attribution-ShareAlike 3.0. The story and its text are shared under the same licence. Full credits are in the game\'s ATTRIBUTION file.',
    ]],
  ];

  // The prologue: eight short pages, each with a picture.
  const PROLOGUE = [
    { title: 'The longest night', panel: 'dusk', alt: 'Lanternhold at dusk in the snow, one window lit.', text: [
      'Dusk on the winter solstice, in a sealed valley the Foundation calls the Reach.',
      'At its southern end stands Lanternhold, the Foundation site you command.',
    ] },
    { title: 'A signal of silence', panel: 'signal', alt: 'Mara at a desk by a dark window. A screen shows a flat line.', text: [
      'At six o\'clock, your command handset picks up a signal that is only silence.',
      'Captain Fenwick reports that the Undercroft, sixty kilometres north, has stopped answering.',
    ] },
    { title: 'The archive', panel: 'archive', alt: 'A figure between tall shelves of files under a hanging lamp.', text: [
      'In Lanternhold\'s archive, the lights flicker. Ren Ashdown looks up from a file.',
      'Ren remembers every day of their life, and on none of them have those lights done that.',
    ] },
    { title: 'The bell', panel: 'bell', alt: 'A bronze bell hanging in a dark chamber. There is nothing inside it.', text: [
      'Far below the Undercroft hangs a bronze bell with no clapper. Tonight, someone rang it on purpose.',
      'It makes no sound. It takes away what people are sure of.',
    ] },
    { title: 'The Quiet', panel: 'quiet', alt: 'Grey fog pouring south down a valley between mountains.', text: [
      'The Foundation will call it the Quiet. It spreads south from the bell, thickest near the Undercroft.',
      'People caught in it forget why they are fighting, then who they are.',
    ] },
    { title: 'The Hushed', panel: 'hushed', alt: 'A line of people walking through the snow into fog, heads down.', text: [
      'By morning, the Undercroft\'s staff are walking. They don\'t speak, and they don\'t look up.',
      'They are the Hushed. They will take the valley, place by place, and bring everyone to the bell.',
    ] },
    { title: 'The Clapper', panel: 'clapper', alt: 'An open box on a table under a lamp. Inside lies a long bronze clapper.', text: [
      'In Lanternhold\'s archive sits the bell\'s missing clapper. Fitted back, it would make the bell ring true, and the Quiet would lift.',
      'And the bell can\'t touch Ren. Ren can\'t forget.',
    ] },
    { title: 'Your command', panel: 'command', alt: 'Mara standing at a map table, a route marked from the south to the north.', text: [
      'You are Director Mara Hale. Hold Lanternhold. Gather the valley\'s people. Get Ren to the bell.',
      'Bring them home.',
    ] },
  ];

  // The opening of a new game: three pages, then a one-page briefing, then play. The full story
  // (PROLOGUE) and briefing (BRIEFING) are in Objectives, under Briefing and story.
  const OPENING = [
    { title: 'The longest night', panel: 'dusk', alt: 'Lanternhold at dusk in the snow, one window lit.', text: [
      'Dusk on the winter solstice, in a sealed valley the Foundation calls the Reach. You command Lanternhold, at its southern end.',
      'Tonight the Undercroft, sixty kilometres north, stopped answering.',
    ] },
    { title: 'The bell', panel: 'quiet', alt: 'Grey fog pouring south down a valley between mountains.', text: [
      'Beneath the Undercroft, someone rang a bell with no clapper. It makes no sound. It takes away what people are sure of.',
      'This Quiet spreads south. The people it takes become the Hushed, and they walk south by night, place by place.',
    ] },
    { title: 'The Clapper', panel: 'clapper', alt: 'An open box on a table under a lamp. Inside lies a long bronze clapper.', text: [
      'Lanternhold keeps the bell\'s missing clapper. Fitted back, the bell would ring true and the Quiet would lift. And the bell can\'t touch Ren Ashdown, who can\'t forget.',
      'You are Director Mara Hale. Get Ren to the bell. Bring them home.',
    ] },
  ];
  function ORDERS(mode) {
    return { title: 'Your orders', panel: 'route', alt: 'A map of the valley, with a route from Lanternhold in the south to the Undercroft in the north.', text: [
      'Win one of two ways: Ren carries the Clapper to the bell, or your coalition takes the Undercroft. '
        + (mode === 'story' ? 'In the story campaign you can\'t lose.' : 'You lose if Lanternhold falls, or if Mara and Ren are both lost.'),
      'Turn and Move ahead to walk, or Chart course in Actions to march several squares at once. Choose Night when you\'re done. Hints will guide your first day.',
    ] };
  }

  // The full briefing file, from Objectives at any time.
  function BRIEFING(mode) {
    return [
      { title: 'Who you are', panel: 'command', alt: 'Mara at the map table.', text: [
        'You are Director Mara Hale, in command of Lanternhold. While you stand, everyone you recruit takes your orders from anywhere in the valley.',
        'You start with Ren, Captain Fenwick and Lieutenant Tate. Reach others in person to recruit them.',
      ] },
      { title: 'The situation', panel: 'quiet', alt: 'Fog pouring south down the valley.', text: [
        'The silent bell in the Undercroft, at the top of the valley, is spreading the Quiet. The Hushed hold the north and move south by night.',
        'Loose anomalies roam the valley too. Some will hurt you; some might help.',
      ] },
      { title: 'Your objectives', panel: 'route', alt: 'A map of the valley, with a route from Lanternhold in the south to the Undercroft in the north.', text: [
        'Win one of two ways: Ren carries the Clapper to the bell and it rings true, or your coalition takes the Undercroft. Both is best.',
        mode === 'story'
          ? 'This is the story campaign: you can\'t lose, and anyone lost to the Quiet comes home.'
          : 'You lose if Lanternhold falls to the Hushed, or if Mara and Ren are both lost to the Quiet.',
      ] },
      { title: 'How a day works', panel: 'day', alt: 'A compass with eight directions under the arc of the sun.', text: [
        'Turn to look around and Move ahead to walk. Walking uses daylight. Actions does things where you stand; Commanders switches to someone else.',
        'When everyone is done, choose Night. Short hints will help you through the first day.',
      ] },
    ];
  }

  return { HOW_TO, PROLOGUE, OPENING, ORDERS, BRIEFING };
});
