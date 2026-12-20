// Layout audit, run in the browser on the main menu with a saved game:
//   const s = document.createElement('script'); s.src = 'tools/layout-audit.js'; document.body.append(s);
//   then: await layoutAudit()
// It walks the menus by clicking, in standard, large-text and high-contrast-large modes, and reports
// any screen that scrolls or puts a choice below the bottom of the window. Screens narrower than
// 601 px or shorter than 420 px are allowed to scroll (switch hub accessibility.md §5).
window.layoutAudit = async function () {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const click = async label => {
    const b = [...document.querySelectorAll('#choices .btn')].find(x => x.textContent.startsWith(label));
    if (!b) throw new Error('No "' + label + '" on ' + document.title);
    b.click(); await wait(80);
  };
  const problems = [];
  const measure = name => {
    const de = document.documentElement;
    const low = Math.max(...[...document.querySelectorAll('#choices .btn')].map(b => b.getBoundingClientRect().bottom));
    if (de.scrollHeight > innerHeight + 1 || de.scrollWidth > innerWidth + 1 || low > innerHeight + 0.5) {
      problems.push(name + ' [' + (de.className || 'standard') + '] page ' + de.scrollHeight + ' px, lowest choice ' + Math.round(low) + ' px');
    }
  };
  for (const mode of ['', 'large-text', 'hc large-text']) {
    document.documentElement.className = mode;
    measure('main menu');
    await click('Settings'); measure('settings'); await click('Back');
    await click('How to Play'); measure('how to play 1');
    await click('Next page'); measure('how to play 2');
    await click('Next page'); measure('how to play 3'); await click('Back');
    await click('Continue'); measure('view');
    await click('Actions'); measure('actions'); await click('Back');
    await click('Commanders'); measure('commanders'); await click('Back');
    await click('Night'); measure('end the day?'); await click('Wait');
    await click('Pause'); measure('pause');
    await click('Files'); measure('files'); await click('Back');
    await click('Settings'); measure('settings from pause'); await click('Back');
    await click('Main menu');
  }
  document.documentElement.className = '';
  return { size: innerWidth + 'x' + innerHeight, problems };
};
