// Layout audit, run in the browser on the main menu with a saved game:
//   const s = document.createElement('script'); s.src = 'tools/layout-audit.js'; document.body.append(s);
//   then: await layoutAudit()
// It starts a new full campaign (replacing the save), reads the opening, the orders and a hint, then
// walks the menus by clicking, in standard, large-text and high-contrast-large modes, and reports
// any screen that scrolls or puts a choice below the bottom of the window. Screens narrower than
// 601 px or shorter than 420 px are allowed to scroll (switch hub accessibility.md §5).
window.layoutAudit = async function () {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const click = async label => {
    const find = () => [...document.querySelectorAll('#choices .btn')].find(x => x.textContent.startsWith(label));
    // A hint can come up in front of the view: note it and carry on.
    if (!find() && document.title.startsWith('Hint:') && label !== 'Got it') { measure('hint'); await click('Got it'); }
    const b = find();
    if (!b) throw new Error('No "' + label + '" on ' + document.title);
    b.click(); await wait(80);
  };
  const problems = [];
  const measure = name => {
    const de = document.documentElement;
    const low = Math.max(...[...document.querySelectorAll('#choices .btn')].map(b => b.getBoundingClientRect().bottom));
    // Words spilling out of their box, or the box running into the choices, count too.
    const page = document.getElementById('page'), body = document.getElementById('body'), first = document.querySelector('#choices .btn');
    const spill = !page.hidden && (body.scrollHeight > body.clientHeight + 1 || body.getBoundingClientRect().bottom > page.getBoundingClientRect().bottom + 1 || (first && page.getBoundingClientRect().bottom > first.getBoundingClientRect().top + 1));
    if (spill) problems.push(name + ' [' + (de.className || 'standard') + '] words spill out of their box');
    if (de.scrollHeight > innerHeight + 1 || de.scrollWidth > innerWidth + 1 || low > innerHeight + 0.5) {
      problems.push(name + ' [' + (de.className || 'standard') + '] page ' + de.scrollHeight + ' px, lowest choice ' + Math.round(low) + ' px');
    }
  };
  for (const mode of ['', 'large-text', 'hc large-text']) {
    document.documentElement.className = mode;
    measure('main menu');
    await click('New game');
    if (document.title.startsWith('Replace')) await click('Start a new game');
    await click('Full campaign');
    for (let i = 1; i <= 3; i++) { measure('story ' + i); await click(i < 3 ? 'Next' : 'Your orders'); }
    measure('orders'); await click('Begin');
    if (document.title.startsWith('Hint:')) { measure('hint'); await click('Got it'); }
    await click('Pause'); await click('Objectives'); measure('objectives');
    await click('Briefing and story'); measure('briefing and story');
    await click('Full story'); for (let i = 1; i <= 8; i++) { measure('full story ' + i); await click(i < 8 ? 'Next' : 'Done'); }
    await click('Briefing'); for (let i = 1; i <= 4; i++) { measure('briefing ' + i); await click(i < 4 ? 'Next' : 'Done'); }
    await click('Back'); await click('Back'); await click('Main menu');
    await click('Settings'); measure('settings'); await click('Back');
    await click('How to Play'); measure('how to play 1');
    await click('Next page'); measure('how to play 2');
    await click('Next page'); measure('how to play 3');
    await click('Next page'); measure('how to play 4'); await click('Back');
    await click('Continue'); measure('view');
    await click('Actions'); measure('actions');
    await click('Map'); measure('map'); await click('Back');
    await click('Chart course'); measure('chart course');
    document.querySelector('#choices .btn').click(); await new Promise(r => setTimeout(r, 300)); measure('march preview');
    await click('Back'); await click('Back'); await click('Back');
    await click('Commanders'); measure('commanders'); await click('Back');
    await click('Night'); measure('before nightfall'); await click('Keep going');
    await click('Pause'); measure('pause');
    await click('Files'); measure('files'); await click('Back');
    await click('Settings'); measure('settings from pause'); await click('Back');
    await click('Main menu');
  }
  document.documentElement.className = '';
  return { size: innerWidth + 'x' + innerHeight, problems };
};
