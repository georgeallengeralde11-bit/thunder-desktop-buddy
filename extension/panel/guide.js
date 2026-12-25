// What the buddy can do, in the order people need it, and what is new.
(() => {
  const T = globalThis.Thunder, P = T.panel, { el, icon } = T;
  const NEW = [
    ['people', 'My Team', 'Remember your people, and see who has which task', 'my-team'],
    ['clock', 'Scheduled tasks', 'An egg hatches and grows up as the time comes closer', 'schedule-task'], ['note', 'A notepad to dress up', 'Tabs, colours, paper and letters', 'open-notes'],
    ['game', 'Five games', 'Right-click, then Games', 'games-menu'], ['gift', 'Daily tasks and presents', 'Stamps, achievements and somebody new', 'achievements'],
    ['star', 'New friends and a wardrobe', 'Hats, clothes, glasses and more', 'wardrobe'], ['command', 'One search for everything', 'Tabs, notes, saved things and sums', 'command-center'],
    ['tall', 'Whole-page pictures', 'Or draw a box around the part you want', 'screenshot-page'], ['save', 'Backups', 'Keep a copy of everything, in Settings', 'settings'],
  ];
  const DOES = { click: 'Click', double: 'Double-click', triple: 'Triple-click', right: 'Right-click', long: 'Press and hold', shift: 'Shift + click', alt: 'Alt + click' };
  P.view('guide', { title: 'Guide', back: 'tools', async show(box) {
    const { gestures } = P.settings(), keys = (await chrome.commands.getAll()).filter((c) => c.name !== '_execute_action' && c.shortcut);
    const lines = (rows) => el('dl', { className: 'guide' }, ...rows.flatMap(([k, v]) => [el('dt', {}, k), el('dd', {}, v)]));
    box.append(
      el('h2', {}, 'New'), el('div', {}, ...NEW.map(([i, label, about, id]) => el('button', { className: 'cmd', type: 'button', on: { click: P.try(() => P.run(id)) } }, icon(i, 18), el('span', {}, el('strong', {}, label), el('span', { className: 'soft' }, about))))),
      el('h2', {}, 'On your buddy'), lines([...Object.entries(DOES).filter(([k]) => T.action(gestures[k])).map(([k, label]) => [label, T.action(gestures[k]).label]), ['Stroke back and forth', 'A pat'], ['Drag', 'Carry somewhere else'], ['Throw', 'Wheee'], ['Drop text or a link on', 'Into the backpack']]),
      ...(keys.length ? [el('h2', {}, 'On the keyboard'), lines(keys.map((c) => [c.shortcut, c.description]))] : []),
      el('h2', {}, 'Good to know'), el('ul', { className: 'plain' }, ...['In a note, a line like "@3pm call Sam" becomes a reminder.', 'Shift + scroll in the notepad makes the letters bigger or smaller.', 'In a note, press Schedule to give a task a time. Its little one calls you 5 minutes before.', 'Give a task to somebody on your team and its egg wears their name. If it runs late, I write a follow-up for you to copy.', 'Too late? Click the gravestone to say if it is finished, or to hatch a new egg.', 'Select text on a page for copy, save, note, read aloud and more.', 'Chrome keeps every extension off its own pages and the Web Store, so your buddy is not there.', 'Your notes, your team and saved things stay on this computer. Save a backup in Settings now and then.'].map((t) => el('li', {}, t))),
      P.button('Change gestures and more', () => P.go('settings')),
    );
  } });
})();
