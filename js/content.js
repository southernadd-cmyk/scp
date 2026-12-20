// Words shown and spoken by the menus. Story text is CC BY-SA 3.0 (see ATTRIBUTION.md).
// Each story page names a picture from js/panels.js, with a short description of it.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GameText = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const HOW_TO = [
    ["Your mission", ["The Hushed hold the Undercroft in the north. Get Ren there with the Clapper to silence the bell, or capture the site by force. Aim for both.", "In the full campaign, losing Lanternhold ends the game. So does losing both Mara and Ren. Check Pause, then Objectives to see who holds each site and where Ren is."], {"src": "pause", "alt": "Objectives in the Pause menu", "regions": [[16, 199, 231, 62]]}],
    ["Switch controls", ["With two switches, tap Space to move the highlight. Hold Space to go backwards. Press Enter to choose. The blank stop lets you pass the last choice safely.", "With one switch, turn on Auto scan in Settings. Wait for the choice you want, then press Enter. Space pauses or resumes scanning. Adjust Scan speed if choices pass too quickly."], {"src": "settings", "alt": "Auto scan and scan speed settings", "regions": [[485, 261, 340, 132]]}],
    ["Your first turn", ["Start a full campaign and try the training drill if you want guided practice. The story opens with Mara at Lanternhold, facing north.", "Read the line below the landscape for what lies ahead. Check the bottom line for the day, remaining daylight and the Quiet. Try Actions, then Hear the view for more detail."], {"src": "view", "alt": "Mara facing pine forest at Lanternhold", "regions": [[15, 200, 380, 274]]}],
    ["Moving safely", ["Turn right once from north to face north-east. Turn left to face north again. Each turn changes your direction by 45 degrees and costs no daylight.", "Move ahead walks one square in that direction. Forests and hills cost more daylight and stamina. A vehicle helps. Stop if you get a warning about looking at an anomaly."], {"src": "view", "alt": "Move ahead and both turn controls", "regions": [[15, 521, 184, 63], [205, 521, 184, 63], [393, 521, 184, 63]]}],
    ["Check your squad", ["Open Actions and choose Status. Daylight tells you how much time this commander has today. Stamina is their energy. Resolve tells you how well they are resisting the Quiet.", "Check who is with you before you fight. Field agents are strongest in the open. Security are strongest defending walls."], {"src": "actions", "alt": "Hear the view and Status", "regions": [[15, 521, 185, 63], [204, 521, 185, 63]]}],
    ["Search a place", ["Try Actions, then Search at Lanternhold. You search the square you stand on. Look for files, supplies, vehicles or containment kits. Read collected files under Pause, then Files.", "Choices depend on what is here. If you see Take SCP-999 along, it can boost resolve for its carrier and others on the same square."], {"src": "actions", "alt": "Search and Take SCP-999 along", "regions": [[766, 521, 181, 63], [327, 588, 305, 63]]}],
    ["Read the map", ["Choose Actions, then Map. North is up. The yellow dot marks you. White dots are other commanders. Diamonds mark sites and squares mark outposts or the dam.", "An outline marks a place the Hushed hold. Crosses show visible Hushed. An empty route may still hide danger. Hear it again repeats the distances and directions."], {"src": "map", "alt": "Map key for units and strongholds", "regions": [[414, 116, 245, 313]]}],
    ["Plan a route", ["From Map choose Chart course. Try Price, a possible recruit. The numbered list gives destinations. Choosing one opens a preview before anyone moves.", "The ring marks the target. The dashed line points towards it. Compare the full distance with how far you can travel today."], {"src": "course", "alt": "Price, Merrow outpost and the Undercroft", "regions": [[15, 585, 230, 65], [250, 585, 230, 65], [484, 585, 230, 65]]}],
    ["March to Price", ["In this example Price is 11 squares away. Three squares use all eight hours and 18 stamina. That leaves eight squares for later days. Your terrain may change these figures.", "Choose Back to reconsider or March to travel. The march may stop early at a place, anomaly or enemy. Check your position before setting off again."], {"src": "march", "alt": "Dashed route from Mara to the destination ring", "regions": [[116, 286, 206, 181]]}],
    ["Give more orders", ["When Mara runs out of daylight, choose Commanders. Pick Ren, Fenwick or Tate. Each has separate daylight, stamina and orders. Switching does not end the day.", "Ren carries the Clapper and cannot fight or lead troops. Scout ahead with a stronger commander before moving Ren along the route."], {"src": "team", "alt": "Ren, Fenwick and Tate in Commanders", "regions": [[15, 195, 185, 196]]}],
    ["Recruit and defend", ["Reach a possible ally such as Price. Open Actions and choose Recruit. Read any terms before agreeing. Use Commanders to give your recruit orders.", "At a friendly stronghold, Raise troops normally takes 100 security from its defenders. Post guard leaves 100 behind. Keep Lanternhold defended while your squad travels."], {"src": "actions", "alt": "Raise troops at Lanternhold", "regions": [[16, 589, 303, 62]]}],
    ["Anomaly warnings", ["Pause and open Field guide to identify a threat. Different anomalies need opposite responses. Looking at the face of SCP-096 starts a hunt. Cancel the turn if warned.", "SCP-173 moves when nobody nearby watches it. Keep a commander within three squares facing it. Approach while watching, then use Recontain with security or a crate."], {"src": "pause", "alt": "Field guide in the Pause menu", "regions": [[484, 197, 220, 65]]}],
    ["Before nightfall", ["Night ends the day for everyone. Leave Ask before night on in Settings to review threats and unused daylight first. In this example there are no fights, but four commanders still have time.", "Choose Keep going to give more orders. When ready, choose End the day. The Hushed move and battles are resolved. Listen to the dawn report before planning your next move."], {"src": "night", "alt": "End the day or Keep going", "regions": [[149, 587, 190, 62], [615, 587, 190, 62]]}],
    ["Battles", ["Face the Hushed and choose Actions, then Attack to enter their square. Combat waits until night. Nearby Hushed can also move onto your people.", "Check the odds before nightfall. Hold fights normally. Press the attack improves your chances but costs more people and stamina. Withdraw moves you back one square, leaving any garrison to fight alone."], ""],
    ["Saving and help", ["The game saves as you go. Pause, then Main menu lets you leave. Choose Continue to return. To review your mission, open Pause, then Objectives.", "Settings changes speech, contrast, text size and graphics. Words only removes pictures. I Need Help calls out to someone nearby. For game instructions choose How to Play."], {"src": "pause", "alt": "Settings, I Need Help and Files", "regions": [[15, 261, 218, 196]]}],
    ['About', [
      'SCP: Unremembered is an original game set in the world of the SCP Foundation. Every view is described in words, so you can play by listening, and the game saves as you go.',
      'It draws on the SCP Wiki, licensed under Creative Commons Attribution-ShareAlike 3.0. The story and its text are shared under the same licence. Credits are on the next page.',
    ]],
    ['Credits', [
      'SCP Wiki, CC BY-SA 3.0: SCP-173 by Moto42; SCP-096 by Dr Dan; SCP-682 by Dr Gears and Epic Phail Spy; SCP-106 by Dr Gears.',
      'SCP-049 by Gabriel Jade, rewritten by djkaktus and Gabriel Jade; SCP-3008 by Mortos; SCP-999 by ProfSnider. Foundation logo by far2 and Aelanna. Sans Normalcy font by SYwaves (OFL).',
      'See ATTRIBUTION at github.com/southernadd-cmyk/scp.',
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
