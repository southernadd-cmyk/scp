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
    ['Your squad', [
      'Your commanders are your squad. Each has a day of daylight and stamina, and their own people: agents fight best in the open, security behind walls.',
      'Commanders switches between them. While Mara stands, all of them take her orders. To recruit someone, reach them and choose Recruit in Actions. Ren can\'t fight or lead troops.',
    ]],
    ['Troops and places', [
      'Sites, outposts and the dam are strongholds with a garrison. At one you hold, Raise troops takes 100 of its security into your commander\'s squad, and Post guard leaves 100 behind.',
      'A garrison holds its place at night. Squads move and attack. Keep enough people in each place you can\'t afford to lose.',
    ]],
    ['Battles', [
      'Attack, under Actions, moves your commander onto the Hushed ahead. Nothing is fought by day: battles happen at night, wherever your people and the Hushed share a square, and the Hushed also step onto anything of yours next to them.',
      'Before nightfall shows each fight coming, with its odds. Press the attack hits harder but loses more; Hold fights as normal; Withdraw pulls back a square first. The dawn report says what happened.',
    ]],
    ['Controls', [
      'With two switches, Space moves the highlight to the next choice and Enter chooses it. Holding Space moves backwards.',
      'With one switch, turn on Auto Scan in Settings. The highlight moves by itself and Enter chooses. Space pauses and restarts the scan.',
      'A blank stop between the last choice and the first means nothing is chosen by accident. Pause is always in the list.',
    ]],
    ['About', [
      'SCP: Unremembered is an original game set in the world of the SCP Foundation. Every view is described in words, so you can play by listening, and the game saves as you go.',
      'It draws on the SCP Wiki, licensed under Creative Commons Attribution-ShareAlike 3.0. The story and its text are shared under the same licence. Credits are on the next page.',
    ]],
    ['Credits', [
      'The anomalies come from SCP Wiki articles, under CC BY-SA 3.0: SCP-173 by Moto42; SCP-096 by Dr Dan; SCP-682 by Dr Gears and Epic Phail Spy; SCP-106 by Dr Gears.',
      'SCP-049 by Gabriel Jade, rewritten by djkaktus and Gabriel Jade; SCP-3008 by Mortos; SCP-999 by ProfSnider. Foundation logo by far2 and Aelanna. Sans Normalcy font by SYwaves (OFL).',
      'Every credit, with links, is in the ATTRIBUTION file at github.com/southernadd-cmyk/scp.',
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

  // One line for each choice, shown when it is highlighted. Keys are choice ids; a key ending in '-'
  // covers every id that starts with it.
  const HELP = {
    move: 'Walk one square the way you face. Uses daylight and stamina; more in forest and hills, less in a vehicle.',
    right: 'Look an eighth of the way round to the right. Free: costs no time.',
    left: 'Look an eighth of the way round to the left. Free: costs no time.',
    actions: 'Things to do here: search, recruit, raise troops, attack, chart a course, see the map, and more.',
    commanders: 'Your squad. Switch to another commander to give them orders.',
    night: 'End everyone\'s day. First you see the fights coming and where the Hushed are heading.',
    pause: 'Objectives, Files, Settings, How to Play, help, and the main menu. Your game is saved.',
    hear: 'Hear a longer description of everything in view.',
    status: 'Hear this commander\'s daylight, stamina, people and resolve.',
    course: 'Pick a target and march towards it as far as today allows. You see the cost before you go.',
    map: 'The whole valley from above: your places, your commanders and the Hushed you can see.',
    search: 'Search this square. Places often hide files, vehicles, kits or supplies.',
    'recruit-': 'Ask this person to join your squad. Some have terms.',
    raise: 'Take 100 security from this garrison into your commander\'s squad (Varga takes 200; Price raises 50 villagers at a village).',
    guard: 'Leave 100 of your security here to strengthen the garrison.',
    attack: 'Move onto the Hushed ahead. The battle is fought tonight.',
    recontain: 'Put the sculpture back in a crate. Needs security or a containment crate, and takes the rest of the day.',
    physician: 'Talk to SCP-049. It may help the sick, or decide that someone is the sickness.',
    take999: 'Bring SCP-999 along. Its holder\'s resolve rises, and it cheers anyone on the same square.',
    'pass-': 'Hand SCP-999 to someone on this square.',
    'rig-': 'Rowe builds a sled for someone on this square, so they move faster. It takes half her day.',
    store: 'Step into the endless store (SCP-3008). One hour to come out of any other door; dangerous at night.',
    hide: 'Hide with no troops. The Hushed pass you by, but you can\'t move until you come out.',
    unhide: 'Come out of hiding and carry on.',
    'to-': 'See what marching there would cost today, then choose whether to go.',
    march: 'Set off. The march stops early at places, anomalies, the Hushed or a dangerous turn.',
    'fight-': 'Choose how this commander fights tonight: press the attack, hold, or withdraw.',
    end: 'End the day. The Hushed move, battles are fought, and you hear the dawn report.',
    wait: 'Go back to the day.',
    press: 'Better odds of winning, but more losses and extra stamina spent.',
    hold: 'Fight as normal.',
    withdraw: 'Pull back one square before the fight. A garrison here fights alone.',
    agree: 'Accept their terms. They join your squad.',
    objectives: 'How to win, how it\'s going, and the briefing.',
    files: 'Archive files you have found. Some change the game when found.',
    guide: 'Every anomaly in the valley: what it does and how to deal with it.',
    training: 'A short guided drill on a small range, a week before the story. About 15 minutes.',
    skip: 'Leave the drill now. If you came from New game, the story begins.',
    help: 'Calls out "I need help, please!" so someone nearby can come.',
    main: 'Leave for the main menu. Your game is saved.',
  };

  // The field guide: every anomaly in the game, shown in the view one at a time. kind is what the
  // view draws (see js/rules/drill.js scene()). Descriptions are our own, after the SCP Wiki.
  const FIELD_GUIDE = [
    { kind: 'scp173', short: 'SCP-173', title: 'SCP-173, the sculpture', text: [
      'A concrete figure, crudely painted, that moves only when no one is looking. If nobody within three squares faces it, it comes closer each time anyone acts, and whoever it reaches is lost.',
      'Keep someone facing it. Walk up to it facing it, and Recontain it, with security or a containment crate.',
    ] },
    { kind: 'scp096', short: 'SCP-096', title: 'SCP-096, something pale', text: [
      'A tall, thin, pale figure that sits at the edge of the trees. Whoever sees its face is hunted, wherever they go. The game warns you before you turn to look its way.',
      'Don\'t look. If it is hunting someone, get them to a site, or put an opaque hood on it.',
    ] },
    { kind: 'scp682', short: 'SCP-682', title: 'SCP-682, on the ice', text: [
      'A huge reptile that hates all life and can\'t be killed. It keeps to the frozen lake and blocks the way across. At night it attacks anyone on its square.',
      'Go round the lake. Five hundred people together can drive it off, for a few nights.',
    ] },
    { kind: 'scp106', short: 'SCP-106', title: 'SCP-106, the dark stain', text: [
      'An old man who walks through solid things and leaves rot behind. Here, a dark stain in the snow that follows the Clapper. If it reaches the carrier at night, they are taken for days.',
      'Spend the night in deep cells, which it can\'t pass. Chart course can show the nearest.',
    ] },
    { kind: 'scp049', short: 'SCP-049', title: 'SCP-049, the physician', text: [
      'A figure in a plague doctor\'s robes, sure it is curing a great sickness. It treats the Hushed, who never fight again. It also takes anyone whose resolve has failed.',
      'Speak with it and point it at the Hushed. Keep resolve up near it.',
    ] },
    { kind: 'scp3008', short: 'SCP-3008', title: 'SCP-3008, the endless store', text: [
      'A furniture store far bigger inside than out. Some doors in the valley open onto it: an hour inside brings you out of any other door.',
      'Use it by day. At nightfall the staff come; only a light kit might get you out.',
    ] },
    { kind: 'scp999', short: 'SCP-999', title: 'SCP-999, the friendly one', text: [
      'A warm orange jelly, delighted by everyone it meets. Whoever carries it keeps their resolve up, and it cheers anyone on the same square.',
      'Take it along, and pass it to whoever needs it most.',
    ] },
    { kind: 'hushed', short: 'the Hushed', title: 'The Hushed', text: [
      'Not an anomaly of their own: people the Quiet has emptied, who serve the bell. They walk south at night, take places, and attack anything of yours next to them.',
      'Garrison your places, check Before nightfall, and attack where the odds are good.',
    ] },
  ];
  function helpFor(id) {
    if (!id) return '';
    if (HELP[id]) return HELP[id];
    const k = Object.keys(HELP).find(k => k.endsWith('-') && id.startsWith(k));
    return k ? HELP[k] : '';
  }

  return { HELP, helpFor, FIELD_GUIDE, HOW_TO, PROLOGUE, OPENING, ORDERS, BRIEFING };
});
