// Open tabs, sets of tabs, favourites and recently closed ones. Nothing is recorded unless a set is saved.
(() => {
  const T = globalThis.Thunder, P = T.panel, { el, icon } = T;
  const face = (url) => (!/^https?:/.test(url ?? '') ? icon('tabs', 18) : el('img', { width: 18, height: 18, alt: '', src: `${chrome.runtime.getURL('_favicon/')}?pageUrl=${encodeURIComponent(url)}&size=32` }));
  const web = (t) => /^https?:/.test(t.url ?? '');
  const site = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } };

  P.view('tabs', { title: 'Tabs', back: 'tools', async show(box) {
    const search = el('input', { type: 'search', placeholder: 'Find an open tab', 'aria-label': 'Find an open tab', data: { first: '' } }), list = el('ul', { className: 'items' }), sets = el('div'), favs = el('div'), closed = el('div'), tidy = el('div', { className: 'line wrap', style: 'margin-top:9px' });
    const all = () => chrome.tabs.query({ windowType: 'normal' });
    const saved = async () => (await P.local.get('sessions')).sessions ?? [];
    const row = (t, more) => el('li', { data: { id: t.id ?? '' } }, face(t.url), el('div', { className: 'grow' }, el('strong', { className: 'clip', style: '-webkit-line-clamp:2' }, t.title || t.url || 'Private or Chrome page'), el('span', { className: 'soft' }, site(t.url) || 'Chrome page'), el('div', { className: 'line' }, ...more)));

    async function open() {
      const tabs = await all(), q = search.value.trim().toLowerCase(), found = tabs.filter((t) => `${t.title} ${t.url}`.toLowerCase().includes(q)), extra = T.duplicateTabs(tabs);
      list.replaceChildren(...found.map((t) => row(t, [P.button(t.active ? 'Here' : 'Go', async () => { await chrome.tabs.update(t.id, { active: true }); await chrome.windows.update(t.windowId, { focused: true }); }, { className: t.active ? '' : 'main', disabled: t.active }), P.button('Close', async () => { await chrome.tabs.remove(t.id); open(); }, { 'aria-label': `Close ${t.title}` })])));
      if (!found.length) list.replaceChildren(P.empty('No open tab matches that.'));
      tidy.replaceChildren(
        P.button(extra.length ? `Close ${extra.length} duplicate${extra.length > 1 ? 's' : ''}` : 'No duplicates', async () => { await chrome.tabs.remove(extra.map((t) => t.id)); P.say(`Closed ${extra.length}.`); open(); }, { disabled: !extra.length }),
        P.button('Group by website', async () => {
          const here = await P.pageTab(), mine = (await chrome.tabs.query({ windowId: here.windowId })).filter((t) => web(t) && !t.pinned), by = Map.groupBy(mine, (t) => site(t.url)); let n = 0;
          for (const ts of by.values()) if (ts.length > 1) { await chrome.tabs.group({ tabIds: ts.map((t) => t.id), createProperties: { windowId: here.windowId } }); n++; }
          P.say(n ? `Made ${n} group${n > 1 ? 's' : ''}.` : 'No two tabs are from the same website.');
        }),
        P.button('Save these tabs', async () => {
          const here = await P.pageTab(), tabs = (await chrome.tabs.query({ windowId: here.windowId })).filter(web).map(({ url, title }) => ({ url, title }));
          if (!tabs.length) throw new Error('There are no websites to save.');
          await P.local.set({ sessions: [{ id: crypto.randomUUID(), at: Date.now(), name: P.when(Date.now()), tabs }, ...await saved()].slice(0, 30) }); P.say(`Saved ${tabs.length} tab${tabs.length > 1 ? 's' : ''}.`); drawSets();
        }));
    }
    async function drawSets() {
      const list = await saved(), put = (sessions) => P.local.set({ sessions }).then(drawSets);
      sets.replaceChildren(el('h2', {}, 'Saved sets'), list.length ? el('ul', { className: 'items' }, ...list.map((s) => el('li', {}, icon('tabs', 18), el('div', { className: 'grow' }, el('input', { type: 'text', value: s.name, 'aria-label': 'Name of this set', on: { change: P.try((e) => put(list.map((x) => (x.id === s.id ? { ...x, name: e.target.value.trim() || s.name } : x)))) } }), el('span', { className: 'soft clip' }, `${s.tabs.length} tabs: ${[...new Set(s.tabs.map((t) => site(t.url)))].join(', ')}`),
        el('div', { className: 'line' }, P.button('Open all', () => chrome.windows.create({ url: s.tabs.map((t) => t.url) })), P.button('Delete', () => put(list.filter((x) => x.id !== s.id)))))))) : el('p', { className: 'soft' }, 'None yet. "Save these tabs" keeps this window\'s tabs so you can close them.'));
    }
    async function drawFavourites() {
      const list = (await P.backpack.list({ kind: 'page' })).filter((p) => p.favourite);
      favs.replaceChildren(el('h2', {}, 'Favourites'), list.length ? el('div', { className: 'line wrap' }, ...list.map((p) => P.button([face(p.url), ` ${(p.title || site(p.url)).slice(0, 24)}`], () => chrome.tabs.create({ url: p.url }), { title: p.url }))) : el('p', { className: 'soft' }, 'Mark a page in your reading list with the star to see it here.'));
    }
    async function drawClosed() {
      const may = await chrome.permissions.contains({ permissions: ['sessions'] });
      closed.replaceChildren(el('h2', {}, 'Recently closed'), ...(may && chrome.sessions ? [el('ul', { className: 'items' }, ...(await chrome.sessions.getRecentlyClosed({ maxResults: 10 })).filter((s) => s.tab && web(s.tab)).map((s) => row(s.tab, [P.button('Reopen', async () => { await chrome.sessions.restore(s.tab.sessionId); drawClosed(); })])))]
        : [el('p', { className: 'soft' }, 'Chrome asks for permission before your buddy may see tabs you closed.'), P.button('Allow', async () => { if (await chrome.permissions.request({ permissions: ['sessions'] })) drawClosed(); else P.say('Not allowed. You can choose Allow again later.'); })]));
    }
    search.oninput = open;
    box.append(search, tidy, list, sets, favs, closed);
    await Promise.all([open(), drawSets(), drawFavourites(), drawClosed()]); search.focus();
    let timer = 0; const again = () => { clearTimeout(timer); timer = setTimeout(open, 200); }, events = [chrome.tabs.onRemoved, chrome.tabs.onCreated, chrome.tabs.onActivated];
    events.forEach((e) => e.addListener(again));
    return () => { clearTimeout(timer); events.forEach((e) => e.removeListener(again)); };
  } });
})();
