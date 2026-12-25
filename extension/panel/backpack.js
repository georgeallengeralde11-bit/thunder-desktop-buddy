// Everything saved, in one place: pictures, notes, pages, text and links.
(() => {
  const T = globalThis.Thunder, P = T.panel, { el, icon } = T;
  const TABS = { all: 'All', page: 'Reading list', note: 'Notes', shot: 'Pictures', snippet: 'Text', link: 'Links' };
  const NOTHING = {
    all: 'Your backpack is empty. Save a page, drop some text on your buddy or take a screenshot.', page: 'No pages yet. Choose "Save page" in the menu to keep one for later.', note: 'No notes yet. Shift + click your buddy to write one.',
    shot: 'No pictures yet. Double-click your buddy to take a screenshot.', snippet: 'No text yet. Select some on a page and drop it on your buddy.', link: 'No links yet. Drag one from a page onto your buddy.',
  };
  const site = (url) => { try { return new URL(url).hostname.replace(/^www\./, '') || 'file'; } catch { return ''; } };
  const face = (url) => (!/^https?:/.test(url ?? '') ? icon('link', 18) : el('img', { width: 20, height: 20, alt: '', src: `${chrome.runtime.getURL('_favicon/')}?pageUrl=${encodeURIComponent(url)}&size=32` }));
  let tab = 'all', group = '';

  // Two presses to delete, so nothing goes by accident.
  const remover = (label, fn) => { let sure = 0; const b = P.button(icon('trash', 14), async () => { if (!sure) { b.append(' Sure?'); sure = setTimeout(() => { sure = 0; b.replaceChildren(icon('trash', 14)); }, 3000); return; } clearTimeout(sure); await fn(); }, { 'aria-label': `Delete ${label}`, title: 'Delete' }); return b; };

  P.view('backpack', { title: 'Backpack', async show(box) {
    let groups = await P.backpack.collections();
    if (!groups.some((g) => g.id === group)) group = '';
    const search = el('input', { type: 'search', placeholder: 'Search everything you saved', 'aria-label': 'Search the backpack', on: { input: () => draw() } });
    const tabs = el('div', { className: 'line tabs', role: 'group', 'aria-label': 'Kind', style: 'margin:9px 0' }, ...Object.entries(TABS).map(([k, label]) => el('button', { data: { tab: k }, 'aria-pressed': k === tab, on: { click: () => { tab = k; for (const b of tabs.children) b.setAttribute('aria-pressed', b.dataset.tab === k); draw(); } } }, label)));
    const folders = el('div', { className: 'line' }), extra = el('div'), list = el('ul', { className: 'items' }), none = el('div');

    const load = async () => {
      const find = search.value.trim(), words = find.toLowerCase().split(/\s+/).filter(Boolean);
      const items = tab === 'note' ? [] : await P.backpack.list({ kind: tab === 'all' ? undefined : tab, collection: group || undefined, find });
      const notes = tab === 'all' || tab === 'note' ? (await P.notes.list()).filter((n) => (n.title || n.body || n.checklist?.length) && (!group || n.collection === group)
        && words.every((w) => [n.title, n.body, n.url, ...(n.checklist ?? []).map((c) => c.text)].join('\n').toLowerCase().includes(w))).map((n) => ({ ...n, kind: 'note', savedAt: n.updatedAt })) : [];
      return [...items, ...notes].sort((a, b) => b.savedAt - a.savedAt);
    };
    const change = async (i, what) => { if (i.kind === 'note') { const n = await P.notes.get(i.id); if (n) await P.notes.save({ ...n, ...what }); } else await P.backpack.update(i.id, what); };
    const choose = (i) => (groups.length ? el('select', { 'aria-label': 'Collection', style: 'width:auto;max-width:112px', on: { change: P.try(async (e) => { await change(i, { collection: e.target.value }); P.say('Moved.'); if (group) draw(); }) } }, el('option', { value: '' }, 'No collection'), ...groups.map((g) => el('option', { value: g.id, selected: g.id === i.collection }, g.name))) : null);
    const openTab = (url) => chrome.tabs.create({ url });
    // A text box in place of the text; saved while typing.
    const editor = (li, value, label, save) => {
      let timer = 0, saving = Promise.resolve(); const area = el('textarea', { value, 'aria-label': label, on: { input: () => { clearTimeout(timer); timer = setTimeout(keep, 300); }, blur: () => keep() } });
      const keep = P.try(() => { clearTimeout(timer); if (area.value !== value) { value = area.value; saving = saving.then(() => save(value)); } return saving; });
      li.querySelector('.grow').append(area, el('div', { className: 'line' }, P.button('Done', async () => { await keep(); draw(); }))); area.focus();
      li.querySelectorAll('.line')[0].hidden = true;
    };
    // A reminder is a line in a note, so it uses the notepad's own reminders and card.
    const reminder = (i) => el('select', { 'aria-label': 'Remind me', style: 'width:auto', on: { change: P.try(async (e) => {
      const when = e.target.value; e.target.value = ''; if (!when) return;
      const note = await P.notes.create(); await P.notes.save({ ...note, title: (i.title || site(i.url)).slice(0, 200), body: `@${when} Read ${(i.title || site(i.url)).replace(/\s+/g, ' ').slice(0, 80)}`, url: i.url, pageTitle: i.title });
      P.say('I will remind you. The reminder is in your notes.');
    }) } }, ...[['', 'Remind me'], ['in 20m', 'In 20 minutes'], ['in 2h', 'In 2 hours'], ['tomorrow 9am', 'Tomorrow, 9 am']].map(([v, t]) => el('option', { value: v }, t)));
    const ROWS = {
      shot: (i) => ({ lead: el('button', { className: 'thumb', 'aria-label': `Open ${i.title}`, style: `background:center top/cover url(${i.thumb})`, on: { click: () => P.go(`shot/${i.id}`) } }), title: i.title, buttons: () => [P.button([icon('pen', 14), ' View'], () => P.go(`shot/${i.id}`)), P.button(icon('down', 14), async () => { const r = await P.ask({ type: 'shot', id: i.id }); if (!r?.ok) throw new Error('That picture is no longer here.'); P.download(await (await fetch(r.data)).blob(), i.name); }, { title: 'Download', 'aria-label': 'Download' })] }),
      page: (i, li) => ({ lead: face(i.url), title: i.title || i.url, sub: site(i.url), text: i.note, buttons: () => [P.button([icon('open', 14), ' Open'], () => openTab(i.url)), P.button(i.read ? 'Read ✓' : 'Mark read', async () => { await change(i, { read: !i.read }); draw(); }, { 'aria-pressed': !!i.read }), P.button(icon('star', 14), async () => { await change(i, { favourite: !i.favourite }); draw(); }, { title: 'Favourite', 'aria-label': 'Favourite', 'aria-pressed': !!i.favourite }), reminder(i), P.button(icon('note', 14), () => editor(li(), i.note, 'Note about this page', (note) => change(i, { note })), { title: 'Add a note', 'aria-label': 'Add a note' })] }),
      link: (i) => ({ lead: face(i.url), title: i.title || i.url, sub: i.url, buttons: () => [P.button([icon('open', 14), ' Open'], () => openTab(i.url)), P.button(icon('copy', 14), () => P.copy(i.url), { title: 'Copy', 'aria-label': 'Copy link' })] }),
      snippet: (i, li) => ({ lead: icon('text', 18), text: i.text, sub: i.title, buttons: () => [P.button([icon('copy', 14), ' Copy'], () => P.copy(i.text)), P.button([icon('pen', 14), ' Edit'], () => editor(li(), i.text, 'Text', (text) => change(i, { text }))), i.url && P.button(icon('open', 14), () => openTab(i.url), { title: 'Open the page it came from', 'aria-label': 'Open the page it came from' })].filter(Boolean) }),
      note: (i, li) => ({ lead: icon('note', 18), title: i.title || i.body.trim().split('\n')[0] || 'Untitled', sub: `${i.url ? `${site(i.url)}, ` : ''}created ${P.when(i.createdAt)}`, text: i.title ? i.body : i.body.trim().split('\n').slice(1).join('\n'), buttons: () => [P.button([icon('pen', 14), ' Edit'], () => editor(li(), i.body, 'Note', (body) => change(i, { body }))), i.url && P.button(icon('open', 14), () => openTab(i.url), { title: 'Open its page', 'aria-label': 'Open its page' })].filter(Boolean) }),
    };
    const erase = (i) => (i.kind === 'note' ? P.notes.remove(i.id) : i.kind === 'shot' ? P.ask({ type: 'shot-remove', id: i.id }) : P.backpack.remove(i.id));
    let turn = 0;
    async function draw() {
      const mine = ++turn, found = await load();
      if (mine !== turn) return;
      extra.replaceChildren(...(tab === 'snippet' ? [adder()] : []));
      folders.replaceChildren(el('select', { 'aria-label': 'Show collection', on: { change: (e) => { group = e.target.value; draw(); } } }, el('option', { value: '' }, 'Every collection'), ...groups.map((g) => el('option', { value: g.id, selected: g.id === group }, g.name))),
        P.button([icon('folder', 14), ' New'], () => { const name = el('input', { type: 'text', placeholder: 'Name', 'aria-label': 'Collection name', maxLength: 40 }), add = P.try(async () => { const g = await P.backpack.addCollection(name.value); if (!g) return name.focus(); groups = await P.backpack.collections(); P.say(`Made "${g.name}".`); draw(); }); name.onkeydown = (e) => { if (e.key === 'Enter') add(); }; folders.replaceChildren(name, P.button('Make', add), P.button('Cancel', draw)); name.focus(); }, { 'aria-label': 'New collection' }),
        group ? remover('this collection', async () => { await P.backpack.removeCollection(group); group = ''; groups = await P.backpack.collections(); P.say('Collection removed. Its things are kept.'); draw(); }) : '');
      list.replaceChildren(...found.map((i) => {
        let li; const r = ROWS[i.kind](i, () => li);
        li = el('li', { data: { id: i.id, kind: i.kind } }, r.lead, el('div', { className: 'grow' }, r.title ? el('strong', {}, r.title) : null, r.text ? el('span', { className: 'clip' }, r.text) : null, el('span', { className: 'soft', style: 'overflow-wrap:anywhere' }, [r.sub, i.kind === 'note' ? '' : P.when(i.savedAt)].filter(Boolean).join(', ')),
          el('div', { className: 'line' }, ...r.buttons(), choose(i), remover(r.title ?? 'text', async () => { await erase(i); P.say('Deleted.'); draw(); }))));
        return li;
      }));
      none.replaceChildren(...(found.length ? [] : [P.empty(search.value.trim() ? 'Nothing matches that search.' : group ? 'Nothing in this collection yet.' : NOTHING[tab])]));
    }
    // The clipboard is read only when this button is pressed.
    function adder() {
      const area = el('textarea', { placeholder: 'Type or paste text to keep', 'aria-label': 'New text', style: 'min-height:56px;margin-top:9px' });
      return el('div', {}, area, el('div', { className: 'line' }, P.button('Keep text', async () => { await P.backpack.add({ kind: 'snippet', text: area.value, title: 'Added by you' }); P.ask({ type: 'award', kind: 'save' }); P.say('Kept.'); draw(); }),
        P.button('Paste from clipboard', async () => { try { area.value = await navigator.clipboard.readText(); } catch { throw new Error('Chrome keeps the clipboard closed here. Press Ctrl+V in the box instead.'); } })));
    }
    box.append(search, tabs, folders, extra, list, none);
    await draw();
  } });
})();
