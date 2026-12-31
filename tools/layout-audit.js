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
  let illustrated = false;
  // Each screen is measured with the longest help line any of its choices can show.
  const measure = name => {
    if (name.startsWith('how to play')) {
      // In Words only mode all pages intentionally omit the illustration.
      if (name === 'how to play 1') illustrated = !document.getElementById('panel').hidden;
      if (illustrated && !document.querySelector('#panel:not([hidden]) svg'))
        problems.push(name + ' missing guide picture');
      const clips = document.querySelectorAll('.guide-clips > svg');
      if ([...clips].some(el => !el.clientWidth || !el.clientHeight))
        problems.push(name + ' hidden screenshot detail');
      if (document.querySelector('#choices').getBoundingClientRect().bottom > document.querySelector('#status').getBoundingClientRect().top + 1)
        problems.push(name + ' controls overlap status');
    }
    const help = document.getElementById('help');
    help.textContent = [...document.querySelectorAll('#choices .btn')].map(b => b.dataset.help || '').sort((a, b) => b.length - a.length)[0] || '';
    measureNow(name);
    help.textContent = '';
  };
  const measureNow = name => {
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
    measure('training offer'); await click('Straight to the story');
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
    const guidePages = Number(document.getElementById('status').textContent.split(' of ')[1]);
    for (let i = 2; i <= guidePages; i++) {
      await click('Next page'); measure('how to play ' + i);
      if (!document.getElementById('status').textContent.startsWith('Page ' + i + ' of ' + guidePages)) problems.push('guide counter on page ' + i);
    }
    if ([...document.querySelectorAll('#choices .btn')].some(b => b.textContent === 'Next page')) problems.push('guide wraps after last page');
    await click('Previous'); measure('guide previous from end');
    await click('Next page'); await click('Finish guide');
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
    // The winter drill: a step page with a picture, the drill's view with its task line, and a
    // step page that shows an anomaly in the view (reached by moving the saved drill on a step).
    await click('Training'); measure('drill step page');
    await click('Continue'); measure('drill view');
    await click('Pause'); measure('drill pause');
    const key = Object.keys(localStorage).find(k => /unremembered.drill$/.test(k)), d = JSON.parse(localStorage.getItem(key));
    d.drill.step = 13; localStorage.setItem(key, JSON.stringify(d));
    await click('Main menu'); await click('Continue training'); measure('drill scene page');
    await click('Continue'); await click('Pause'); await click('Skip training');
    measure('skip training confirmation');
    if (localStorage.getItem(key) === null) problems.push('drill deleted before confirmation');
    await click('Keep training'); measure('skip training cancellation');
    if (localStorage.getItem(key) === null) problems.push('drill deleted on cancellation');
    await click('Skip training'); await click('Skip and return to main menu');
    if (localStorage.getItem(key) !== null) problems.push('confirmed skip did not discard drill save');
    await click('Field guide');
    for (let i = 1; i <= 8; i++) { measure('field guide ' + i); await click(i < 8 ? 'Next' : 'Back'); }
  }
  document.documentElement.className = '';
  return { size: innerWidth + 'x' + innerHeight, problems };
};
