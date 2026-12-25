// The command center: type to find any action, run it with Enter.
(() => {
  const T = globalThis.Thunder, P = T.panel, { el, icon } = T;
  const SUGGESTED = ['screenshot', 'save-page', 'open-notes', 'toggle-timer', 'page-outline', 'tabs'];
  // These have a screen here, so there is no need to go through the page.
  const HERE = { 'open-backpack': 'backpack', settings: 'settings', calculator: 'calculator', 'text-tools': 'text', 'qr-code': 'qr', tabs: 'tabs', timer: 'timer', photo: 'photo', wardrobe: 'wardrobe', achievements: 'achievements' };
  const QUIET = ['show-pet', 'hide-pet'];

  P.run = async (id) => {
    const { recent = [] } = await P.local.get('recent');
    await P.local.set({ recent: [id, ...recent.filter((r) => r !== id)].slice(0, 5) }); P.ask({ type: 'award', kind: 'command' });
    if (HERE[id]) return P.go(HERE[id]);
    if (QUIET.includes(id)) { await P.ask({ type: 'set-enabled', on: id === 'show-pet' }); return P.say('Done.'); }
    const tab = await P.pageTab();
    if (id === 'copy-url') { if (!tab?.url) throw new Error('There is no page to copy from.'); return P.copy(tab.url, 'Page address copied.'); }
    // Step aside first: the page needs to be visible for these.
    const done = await P.tell({ type: 'run', action: id });
    if (done === null || done === undefined) throw new Error('Your buddy cannot work on this page. Chrome keeps extensions off some pages.');
    if (!done) throw new Error('That did not work on this page.');
    if (P.embedded && id !== 'screenshot') P.tell({ type: 'panel-close' }); else P.say(`${T.action(id).label}: done.`);
  };

  P.view('commands', { title: 'What shall we do?', async show(box) {
    const { recent = [] } = await P.local.get('recent');
    let list = [], at = 0;
    const search = el('input', { type: 'search', placeholder: 'Try "screenshot" or "copy url"', 'aria-label': 'Search commands', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'cmds', autocomplete: 'off', data: { first: '' } });
    const results = el('div', { id: 'cmds', role: 'listbox', 'aria-label': 'Commands' });
    const go = P.try(() => { const a = list[at]; if (!a) throw new Error('No command matches that.'); return P.run(a.id); });
    const mark = () => { [...results.querySelectorAll('.cmd')].forEach((b, i) => { b.setAttribute('aria-selected', i === at); if (i === at) { search.setAttribute('aria-activedescendant', b.id); b.scrollIntoView({ block: 'nearest' }); } }); };
    const row = (a, i) => el('button', { className: 'cmd', id: `cmd-${i}`, role: 'option', tabIndex: -1, data: { id: a.id }, on: { click: () => { at = i; go(); } } }, icon(a.icon, 18), el('span', {}, el('strong', {}, a.label), el('span', { className: 'soft' }, a.about)));
    function fill() {
      const q = search.value.trim(); at = 0;
      const all = T.findActions(q);
      if (q) { list = all; results.replaceChildren(...(all.length ? all.map(row) : [P.empty('No command matches that.')])); } else {
        const used = recent.map(T.action).filter(Boolean), ideas = SUGGESTED.filter((i) => !recent.includes(i)).map(T.action), rest = all.filter((a) => !used.includes(a) && !ideas.includes(a));
        list = [...used, ...ideas, ...rest]; let n = 0;
        results.replaceChildren(...[['Recent', used], ['Suggested', ideas], ['Everything', rest]].flatMap(([t, g]) => (g.length ? [el('h2', {}, t), ...g.map((a) => row(a, n++))] : [])));
      }
      mark();
    }
    search.oninput = fill;
    search.onkeydown = (e) => {
      const n = list.length, to = { ArrowDown: at + 1, ArrowUp: at - 1 }[e.key];
      if (e.key === 'Enter') { e.preventDefault(); go(); } else if (to !== undefined && n) { e.preventDefault(); at = (to + n) % n; mark(); }
    };
    box.append(search, results); fill(); search.focus();
  } });
})();
