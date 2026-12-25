// The command center: type to find any action, open tab, note or saved thing, or to do a sum. Enter picks it.
(() => {
  const T = globalThis.Thunder, P = T.panel, { el, icon } = T;
  const SUGGESTED = ['screenshot', 'save-page', 'open-notes', 'toggle-timer', 'page-outline', 'tabs'];
  // These have a screen here, so there is no need to go through the page.
  const HERE = { 'open-backpack': 'backpack', 'my-team': 'team', settings: 'settings', calculator: 'calculator', 'text-tools': 'text', 'qr-code': 'qr', tabs: 'tabs', timer: 'timer', guide: 'guide', photo: 'photo', wardrobe: 'wardrobe', achievements: 'achievements' };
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
    const search = el('input', { type: 'search', placeholder: 'Search, or type a sum like 12*7', 'aria-label': 'Search commands', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'cmds', autocomplete: 'off', data: { first: '' } });
    const results = el('div', { id: 'cmds', role: 'listbox', 'aria-label': 'Commands' });
    const go = P.try(() => { const a = list[at]; if (!a) throw new Error('Nothing matches that.'); return a.open ? a.open() : P.run(a.id); });
    const mark = () => { [...results.querySelectorAll('.cmd')].forEach((b, i) => { b.setAttribute('aria-selected', i === at); if (i === at) { search.setAttribute('aria-activedescendant', b.id); b.scrollIntoView({ block: 'nearest' }); } }); };
    const row = (a, i) => el('button', { className: 'cmd', id: `cmd-${i}`, role: 'option', tabIndex: -1, data: { id: a.id ?? a.kind }, on: { click: () => { at = i; go(); } } }, icon(a.icon, 18), el('span', {}, el('strong', {}, a.label), el('span', { className: 'soft' }, a.about)));
    // Read once when the screen opens. Notes and saved things never leave the extension.
    const [tabs, notes, things, saved] = await Promise.all([chrome.tabs.query({ windowType: 'normal' }), P.notes.list(), P.backpack.list(), P.local.get(null)]);
    const tasks = Object.entries(saved).filter(([k]) => k.startsWith('task:')).map(([, t]) => t);
    const openNote = async (id) => { await P.local.set({ openNote: id }); if (!P.embedded || await P.tell({ type: 'open-notepad' }) === null) return P.ask({ type: 'open-window' }); return P.tell({ type: 'panel-close' }); };
    const go_ = { shot: (i) => P.go(`shot/${i.id}`), snippet: (i) => P.copy(i.text, 'Text copied.') }, sort = { shot: ['camera', 'Screenshot'], snippet: ['text', 'Text. Enter copies it'], page: ['save', 'Saved page'], link: ['link', 'Saved link'] };
    const short = (t) => t.replace(/\s+/g, ' ').trim().slice(0, 90);
    function finds(q) {
      const words = q.toLowerCase().split(/\s+/), has = (...parts) => { const all = parts.join(' ').toLowerCase(); return words.every((w) => all.includes(w)); };
      const sum = []; if (/\d/.test(q) && /[-+*/×÷x%−]/.test(q)) { try { const v = String(T.calculate(q)); if (v !== q) sum.push({ kind: 'sum', icon: 'calc', label: `= ${v}`, about: 'Enter copies the answer', open: () => P.copy(v, 'Answer copied.') }); } catch { /* not a sum after all */ } }
      return { sum, more: q.length < 2 ? [] : [
        ['Open tabs', tabs.filter((t) => t.title && has(t.title, t.url ?? '')).map((t) => ({ kind: 'tab', icon: 'tabs', label: short(t.title), about: t.active ? 'In front in its window' : 'Go to this tab', open: async () => { await chrome.tabs.update(t.id, { active: true }); await chrome.windows.update(t.windowId, { focused: true }); } }))],
        ['Team', T.peopleIn(saved).filter((p) => has(p.name, p.role, p.strengths, p.notes)).map((p) => ({ kind: 'person', icon: 'people', label: short(p.name), about: short(p.role) || T.metText(p, Date.now()), open: () => P.go(`person/${p.id}`) }))],
        ['Notes', notes.filter((n) => has(n.title, n.body, ...n.checklist.map((c) => c.text), ...tasks.filter((t) => t.noteId === n.id).map((t) => t.text))).map((n) => ({ kind: 'note', icon: 'note', label: short(n.title) || short(n.body) || 'Untitled', about: short(n.title && n.body ? n.body : 'Note'), open: () => openNote(n.id) }))],
        ['Backpack', things.filter((i) => has(i.title, i.url, i.text, i.note)).map((i) => ({ kind: i.kind, icon: sort[i.kind][0], label: short(i.title || i.text || i.url), about: sort[i.kind][1], open: () => (go_[i.kind] ?? ((x) => chrome.tabs.create({ url: x.url })))(i) }))],
      ].map(([name, found]) => [name, found.slice(0, 5)]).filter(([, found]) => found.length) };
    }
    function fill() {
      const q = search.value.trim(); at = 0;
      const all = T.findActions(q);
      if (q) {
        const { sum, more } = finds(q), groups = [...(sum.length ? [['Answer', sum]] : []), ...(all.length ? [['Things to do', more.length ? all.slice(0, 6) : all]] : []), ...more]; let n = 0;
        list = groups.flatMap(([, g]) => g);
        results.replaceChildren(...(groups.length > 1 || more.length ? groups.flatMap(([t, g]) => [el('h2', {}, t), ...g.map((a) => row(a, n++))]) : list.length ? list.map(row) : [P.empty('Nothing matches that.')]));
      } else {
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
