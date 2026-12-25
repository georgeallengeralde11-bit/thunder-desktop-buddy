(() => {
  const T = (globalThis.Thunder ??= {});
  const KEEP_DELETED = 7 * 86400000;
  // How the notepad can look. Colour belongs to a note; the rest is for the whole notepad.
  // paper, lines on it, words, quiet words, and the darker colour of its tab.
  T.PAD_COLORS = {
    lemon: ['Lemon', '#fff6cf', '#eadfa6', '#221f3d', '#6a5f3a', '#ffe27a'], peach: ['Peach', '#ffe9d9', '#f0cdb2', '#33211d', '#7a5140', '#ffc39b'],
    rose: ['Rose', '#ffe6ee', '#f2c5d4', '#37192a', '#844a62', '#ffb3cb'], lavender: ['Lavender', '#efe9ff', '#d3c8f3', '#251c46', '#60528f', '#cbb9ff'],
    sky: ['Sky', '#e3f2ff', '#bfdcf3', '#15283f', '#456380', '#a5d4ff'], mint: ['Mint', '#e2f8ea', '#bbe3ca', '#143024', '#41695a', '#a2e6bd'],
    white: ['White', '#ffffff', '#dfe2ee', '#221f3d', '#5f6279', '#dfe2ee'], night: ['Night', '#2b2a4c', '#45446e', '#f3f1ff', '#bbb8dc', '#6c69ad'],
  };
  T.PAD_PAPERS = { lined: 'Lined', squares: 'Squares', dots: 'Dots', plain: 'Plain' };
  T.PAD_FONTS = {
    round: ['Friendly', '"Trebuchet MS", "Segoe UI", system-ui, sans-serif'], clean: ['Clean', 'system-ui, "Segoe UI", Roboto, sans-serif'], book: ['Book', 'Georgia, "Times New Roman", serif'],
    type: ['Typewriter', '"Courier New", Courier, monospace'], hand: ['Handwritten', '"Segoe Print", "Bradley Hand", "Comic Sans MS", "Comic Neue", cursive'],
  };
  T.PAD_SIZE = [12, 32];
  T.cleanPad = (given, base) => {
    const p = { ...base, ...given };
    return { color: Object.hasOwn(T.PAD_COLORS, p.color) ? p.color : 'lemon', paper: Object.hasOwn(T.PAD_PAPERS, p.paper) ? p.paper : 'lined', font: Object.hasOwn(T.PAD_FONTS, p.font) ? p.font : 'round',
      size: Number.isFinite(p.size) ? Math.min(T.PAD_SIZE[1], Math.max(T.PAD_SIZE[0], Math.round(p.size))) : 15 };
  };
  T.createNotesStore = (area, now = Date.now) => {
    const key = (id) => `note:${id}`;
    const read = async (id) => (await area.get(key(id)))[key(id)];
    const write = async (note) => { await area.set({ [key(note.id)]: note }); return note; };
    const all = async () => Object.entries(await area.get(null)).filter(([k]) => k.startsWith('note:')).map(([, v]) => v);
    const list = async () => (await all()).filter((n) => !n.deletedAt).sort((a, b) => b.updatedAt - a.updatedAt);
    return {
      list, get: read,
      create(more = {}) {
        const t = now();
        return write({ id: crypto.randomUUID(), title: '', body: '', checklist: [], createdAt: t, updatedAt: t, ...more });
      },
      save: (note) => write({ ...note, updatedAt: now() }),
      async remove(id) { const n = await read(id); if (n) await write({ ...n, deletedAt: now() + 1 }); },
      async restore(id) { const n = await read(id); if (n) { delete n.deletedAt; await write(n); } },
      async purge() {
        const old = (await all()).filter((n) => n.deletedAt && now() - n.deletedAt > KEEP_DELETED);
        if (old.length) await area.remove(old.map((n) => key(n.id)));
      },
      async exportText() {
        const saved = await area.get(null), tasks = Object.entries(saved).filter(([k]) => k.startsWith('task:')).map(([, t]) => t).sort((a, b) => a.due - b.due);
        return (await list()).map((n) => [`# ${n.title || 'Untitled'}`, n.body,
          tasks.filter((t) => t.noteId === n.id).map((t) => `- [${t.doneAt ? 'x' : ' '}] ${t.text} (${saved[`person:${t.person}`] ? `${saved[`person:${t.person}`].name}, ` : ''}${new Date(t.due).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })})`).join('\n'),
          n.checklist.map((c) => `- [${c.done ? 'x' : ' '}] ${c.text}`).join('\n')].filter(Boolean).join('\n\n')).join('\n\n---\n\n');
      },
    };
  };
})();
