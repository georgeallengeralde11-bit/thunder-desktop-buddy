(() => {
  const T = (globalThis.Thunder ??= {});
  const KEEP_DELETED = 7 * 86400000;
  T.createNotesStore = (area, now = Date.now) => {
    const key = (id) => `note:${id}`;
    const read = async (id) => (await area.get(key(id)))[key(id)];
    const write = async (note) => { await area.set({ [key(note.id)]: note }); return note; };
    const all = async () => Object.entries(await area.get(null)).filter(([k]) => k.startsWith('note:')).map(([, v]) => v);
    const list = async () => (await all()).filter((n) => !n.deletedAt).sort((a, b) => b.updatedAt - a.updatedAt);
    return {
      list, get: read,
      create() {
        const t = now();
        return write({ id: crypto.randomUUID(), title: '', body: '', checklist: [], createdAt: t, updatedAt: t });
      },
      save: (note) => write({ ...note, updatedAt: now() }),
      async remove(id) { const n = await read(id); if (n) await write({ ...n, deletedAt: now() + 1 }); },
      async restore(id) { const n = await read(id); if (n) { delete n.deletedAt; await write(n); } },
      async purge() {
        const old = (await all()).filter((n) => n.deletedAt && now() - n.deletedAt > KEEP_DELETED);
        if (old.length) await area.remove(old.map((n) => key(n.id)));
      },
      async exportText() {
        return (await list()).map((n) => [`# ${n.title || 'Untitled'}`, n.body,
          n.checklist.map((c) => `- [${c.done ? 'x' : ' '}] ${c.text}`).join('\n')].filter(Boolean).join('\n\n')).join('\n\n---\n\n');
      },
    };
  };
})();
