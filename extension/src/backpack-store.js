// Saved pages, links, text and screenshot details. Pictures themselves live in shots.js.
(() => {
  const T = (globalThis.Thunder ??= {});
  const KINDS = ['page', 'link', 'snippet', 'shot'], MAX_TEXT = 20000;
  const web = (url) => (/^(https?|file):/i.test(url ?? '') ? url : '');
  T.createBackpack = (area, now = Date.now) => {
    const key = (id) => `item:${id}`;
    const all = async () => Object.entries(await area.get(null)).filter(([k]) => k.startsWith('item:')).map(([, v]) => v);
    const put = async (item) => { await area.set({ [key(item.id)]: item }); return item; };
    return {
      async list({ kind, collection, find = '' } = {}) {
        const words = find.toLowerCase().split(/\s+/).filter(Boolean);
        return (await all()).filter((i) => (!kind || i.kind === kind) && (!collection || i.collection === collection)
          && words.every((w) => [i.title, i.url, i.text, i.note].join('\n').toLowerCase().includes(w))).sort((a, b) => b.savedAt - a.savedAt);
      },
      // Saving the same page or link again moves it to the top instead of adding a copy.
      async add({ kind, title = '', url = '', text = '', ...more }) {
        if (!KINDS.includes(kind)) throw new Error('Unknown kind of item');
        url = web(url);
        if ((kind === 'page' || kind === 'link') && !url) throw new Error('That address cannot be saved');
        if (kind === 'snippet' && !text.trim()) throw new Error('There is no text to save');
        const old = kind === 'page' || kind === 'link' ? (await all()).find((i) => i.kind === kind && i.url === url) : null;
        const item = { id: crypto.randomUUID(), note: '', collection: '', ...old, kind, title: String(title).slice(0, 300), url, text: String(text).slice(0, MAX_TEXT), ...more, savedAt: now() };
        await put(item);
        return { item, again: !!old };
      },
      async update(id, change) { const i = (await area.get(key(id)))[key(id)]; return i ? put({ ...i, ...change, id }) : null; },
      remove: (id) => area.remove(key(id)),
      async collections() { return (await area.get('collections')).collections ?? []; },
      async addCollection(name) {
        const list = await this.collections(), clean = name.trim().slice(0, 40);
        if (!clean) return null;
        const same = list.find((c) => c.name.toLowerCase() === clean.toLowerCase());
        if (same) return same;
        const made = { id: crypto.randomUUID(), name: clean };
        await area.set({ collections: [...list, made] });
        return made;
      },
      // The things inside are kept.
      async removeCollection(id) {
        await area.set({ collections: (await this.collections()).filter((c) => c.id !== id) });
        for (const i of await all()) if (i.collection === id) await put({ ...i, collection: '' });
      },
    };
  };
})();
