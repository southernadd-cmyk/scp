// The archive files. These are drafts that follow docs/STORY.md; the final text is part of the
// story stage. Story text is CC BY-SA 3.0.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ReachFiles = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const FILES = [
    { id: 'f1', title: '1952: Recovery', text: 'Recovery log. A bronze bell, recovered from a flooded church in the upper Reach. The village beside the church cannot tell the recovery team its own name. Nobody in the village seems troubled by this.' },
    { id: 'f2', title: '1952: The Clapper', text: 'Proposal from a junior researcher: cut out the bell\'s clapper and keep it sixty kilometres away, so the bell can never sound. Approved as the safer option. A note in the margin, in another hand: what does a bell do, if it tolls without sound?' },
    { id: 'f3', title: '1961: The first toll', text: 'Test log. The bell is struck once under controlled conditions. It makes no sound. Two observers can no longer name their own children. The bell is moved to the Undercroft, and testing ends.' },
    { id: 'f4', title: '1989: Vey appointed', text: 'Halloran Vey takes charge of the Undercroft. His first report argues for gentler containment: fewer tests, less attention, "let it rest".' },
    { id: 'f5', title: '2024: Recruitment interview, R. Ashdown', text: 'A psychologist tests the candidate\'s memory and can\'t find its edge. Clipped to the file, a note in Vey\'s handwriting: "Keep this one away from the Undercroft."' },
    { id: 'f6', title: '2003 to 2025: Vey\'s notes', text: 'Years of notes. Vey reads the whole archive, file by file. The notes grow shorter. The last ones are a single line, repeated: they feed on being known.' },
    { id: 'f7', title: 'This December: Vey\'s last memo', text: '"If no one remembers them, they have nothing to feed on. I am sorry. You won\'t be."' },
    { id: 'f8', title: 'Hidden file: what the bell sounds like', text: 'An interview with the one researcher who heard the bell ring, before 1952, as a child in the flooded village. "It sounded like being called home. Like everyone remembering you at once."' },
    { id: 'f9', title: 'The physician\'s offer', text: 'A letter, in a careful hand, left on the sanatorium desk. "I have come to cure the pestilence in this valley. I ask nothing of you but that you let me work. Point me where the sick are, and I will go. I will tell you plainly: where I find the pestilence, I treat it, in whoever carries it. Keep your people strong, and they have nothing to fear from me."' },
  ];

  return { FILES, title: id => (FILES.find(f => f.id === id) || { title: 'Unknown file' }).title, get: id => FILES.find(f => f.id === id) || null };
});
