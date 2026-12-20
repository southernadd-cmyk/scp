// The archive files. Story text is CC BY-SA 3.0 (see ATTRIBUTION.md).
// Where each is found: FINDS in world.js; f9 from SCP-049, f15 in the bell chamber when the bell rings.
// f10 to f15, and the fuller wording of f1 to f8, came from another build of the game (20 December 2026).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ReachFiles = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const FILES = [
    { id: 'f1', title: '1952: Recovery', tag: 'Origin',
      text: 'Recovery log, October 1952. A bronze bell, pulled from a flooded church in the upper Reach. The village on the bank cannot tell the recovery team its own name. Nobody seems troubled by this. Their kettle is still warm on the stove. The bell has no rust, though the parish ledger stopped in 1891.' },
    { id: 'f2', title: '1952: The Clapper', tag: 'Containment',
      text: 'Proposal from a junior researcher: cut out the bell\'s clapper and store it sixty kilometres south at Lanternhold, so the bell can never sound. Approved as the safer option. A note in the margin, in another hand: what does a bell do, if it tolls without sound?' },
    { id: 'f3', title: '1961: The first toll', tag: 'Incident',
      text: 'Test log, 14 March 1961. The bell is struck once under controlled conditions. It makes no sound. Two observers can no longer name their own children. One insists she drove here alone; her wedding photograph sits in her wallet. The bell is sealed inside the Undercroft, and testing ends.' },
    { id: 'f4', title: '1989: Vey appointed', tag: 'Personnel',
      text: 'Halloran Vey takes charge of the Undercroft. His first quarterly report argues for gentler containment: fewer tests, less attention, shorter incident logs. "Write down what we must," he writes, "and let the mountain keep the rest."' },
    { id: 'f5', title: '2024: Recruitment interview, R. Ashdown', tag: 'Personnel',
      text: 'A psychologist tests the candidate\'s memory and can\'t find its edge. Tuesday in April, eleven years ago: rain by noon, toast burnt at seven, a bus driver who dropped his tickets. Clipped to the file is a note in Vey\'s handwriting: "Keep this one away from the Undercroft." Nobody asked whether he meant protection or fear.' },
    { id: 'f6', title: '2003 to 2025: Vey\'s notes', tag: 'Vey',
      text: 'Twenty-two years of margins. Vey reads the whole archive, file by file. The early pages argue calmly about statistics. By 2018 the handwriting shrinks. The last six pages hold a single line, copied in neat blue ink: they feed on being known.' },
    { id: 'f7', title: 'This December: Vey\'s last memo', tag: 'Vey',
      text: 'Left taped inside the Undercroft airlock, addressed to Director Hale. "Mara. I checked the numbers twice. Every name we file is a doorway we hold open. If no one remembers them, they have nothing to feed on. I am sorry. You won\'t be."' },
    { id: 'f8', title: 'Hidden file: what the bell sounds like', tag: 'Hidden',
      text: 'An unfiled interview with the one retired researcher who heard the bell ring before 1952, as a child in the flooded village. "It didn\'t frighten me," she said. "It sounded like being called home for tea. Like every person you ever lost remembering your name at the same moment."' },
    { id: 'f9', title: 'The physician\'s offer', tag: 'Anomaly',
      text: 'A letter, in a careful hand, left on the sanatorium desk. "I have come to cure the pestilence in this valley. I ask nothing of you but that you let me work. Point me where the sick are, and I will go. I will tell you plainly: where I find the pestilence, I treat it, in whoever carries it. Keep your people strong, and they have nothing to fear from me."' },
    { id: 'f10', title: '1953: The village that returned', tag: 'Origin',
      text: 'Follow-up survey, June 1953. When the Reach was fenced off, twelve residents were resettled down-valley. Four years later all twelve drew maps of the same church steeple from memory — even though the bell had already been moved. None could draw their own street.' },
    { id: 'f11', title: '2011: Incident at Harrow Dam', tag: 'Incident',
      text: 'Water levels fell below the old sluice during winter repair. Workers heard slow footsteps under the ice, too heavy for a deer. Sergeant Baptiste locked the outer gate before sunrise and filed a single sentence: "Keep the fence lit. Something here does not forget."' },
    { id: 'f12', title: '2020: Mara\'s transfer memo', tag: 'Personnel',
      text: 'Mara Hale refused the desk twice before taking Lanternhold. Her only condition was restoring the 1970s analogue Anchor handset from storage. "Digital drops when the cold hits," she wrote. "Brass and copper keep talking."' },
    { id: 'f13', title: '2025: Ren\'s margin notebook', tag: 'Personnel',
      text: 'Ren keeps a green pocket book not to remember, but to check that nobody else has edited what happened. Page forty reads: "People say forgetting is mercy. They only say that because they don\'t have to watch the empty space where a friend used to stand."' },
    { id: 'f14', title: 'Solstice night: Tape 04', tag: 'Broadcast',
      text: 'Recovered carrier fragment recorded at 21:14, just before the relay masts dipped. A faint scraping of bronze, then Vey\'s voice, calm and tired: "Don\'t send the junior archivist up the ridge, Mara. That one remembers too cleanly. It would hurt them."' },
    { id: 'f15', title: 'The ninth name', tag: 'Hidden',
      text: 'Found beneath the old iron seat inside the bell chamber. A scrap of paper in Vey\'s steady hand with eight names from the 1961 log crossed gently through, and one left whole at the bottom: "Halloran." Underneath, smudged by snow: "I stayed so someone would turn out the lights."' },
  ];

  // What the files that change the game say they do (see FILE_EFFECTS in world.js).
  const NOTES = {
    f2: 'Clipped to it: the list of deep-cell sites. The dark stain can\'t follow the Clapper into them. Chart course now offers the nearest deep cells to whoever carries it.',
    f4: 'Clipped to it: Vey\'s stores list, showing where the containment kits were left. Chart course now offers the nearest kit.',
    f6: 'In the margins, Vey traced the routes the Hushed walk. For two nights, you can see every column of the Hushed on the Map and before nightfall.',
    f10: 'Shown this file, the valley\'s people will trust any Foundation commander, not only Mara.',
    f13: 'Ren\'s notebook vouches for Moth by name. Moth will now answer to Mara as well as Ren.',
    f14: 'The tape gives the Hushed\'s positions at the masts. For two nights, you can see every column of the Hushed on the Map and before nightfall.',
  };

  // The winter drill's one file, found at the range mast. Not one of the fifteen.
  const DRILL = [
    { id: 'd1', title: 'Drill sheet: winter exercise', tag: 'Training',
      text: 'Range office, Lanternhold. Grey team: hold the tower until relieved. Hale\'s team: take it by the second dawn. Anomalies on the range are contained and handled by their own teams; follow their lead. Ashdown will observe. Hot tea at the hut, and nobody is to touch the store shed door before day two.' },
  ];
  const find = id => FILES.find(f => f.id === id) || DRILL.find(f => f.id === id) || null;

  return {
    FILES, NOTES, DRILL,
    title: id => (find(id) || { title: 'Unknown file' }).title,
    get: find,
  };
});
