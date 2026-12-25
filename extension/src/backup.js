// One file with everything the person made or chose, and reading such a file back.
// A backup may have been edited or damaged, so only fields known here are kept, and each is checked.
(() => {
  const T = (globalThis.Thunder ??= {});
  const LISTS = ['collections', 'sessions'], ONE_BY_ONE = /^(note|item|reminder|task|person):/;
  const plain = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
  const time = (v, now) => (Number.isFinite(v) && v > 0 ? Math.min(v, now) : now);
  const web = (v) => (/^(https?|file):/i.test(v) ? text(v, 4000) : '');
  const id = (v) => (typeof v === 'string' && /^[\w-]{1,64}$/.test(v) ? v : null);

  T.packBackup = (all, now = Date.now()) => ({ app: 'thunder-desktop-buddy', format: 1, madeAt: now,
    data: Object.fromEntries(Object.entries(all).filter(([k]) => ['settings', 'progress', ...LISTS].includes(k) || ONE_BY_ONE.test(k))) });
  T.backupName = (d = new Date()) => `Thunder backup ${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;

  // Settings that exist, with values of the right kind.
  function settings(given, base = T.DEFAULTS) {
    const out = {};
    for (const [k, v] of Object.entries(plain(given) ? given : {})) {
      if (k === 'tints' && base === T.DEFAULTS.look) { out[k] = Object.fromEntries(Object.entries(plain(v) ? v : {}).filter(([slot, c]) => /^\w{1,20}$/.test(slot) && ['string', 'number'].includes(typeof c)).slice(0, 20)); continue; }
      if (!Object.hasOwn(base, k)) continue;
      if (Array.isArray(base[k])) out[k] = Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x.length < 300).slice(0, 1000) : [];
      else if (plain(base[k])) out[k] = settings(v, base[k]);
      else if (typeof v === typeof base[k] && (typeof v !== 'number' || Number.isFinite(v))) out[k] = v;
    }
    return out;
  }
  function choices(given) {
    const s = settings(given), ok = (k, test) => { if (k in s && !test(s[k])) delete s[k]; };
    ok('characterId', (v) => /^[a-z]{1,30}$/.test(v)); ok('hover', (v) => Object.hasOwn(T.HOVERS, v)); ok('personality', (v) => Object.hasOwn(T.PERSONALITIES, v));
    ok('frequency', (v) => ['off', 'calm', 'normal', 'lively'].includes(v)); ok('theme', (v) => ['auto', 'light', 'dark'].includes(v)); ok('volume', (v) => v >= 0 && v <= 1);
    if (s.pad) s.pad = T.cleanPad(s.pad);
    for (const [g, action] of Object.entries(s.gestures ?? {})) if (action !== 'none' && !T.action(action)) delete s.gestures[g];
    for (const [k, v] of Object.entries(s.timer ?? {})) if (typeof v === 'number' && !(v >= 1 && v <= 240)) delete s.timer[k];
    for (const [k, [least, most]] of Object.entries({ scale: [0.5, 1.5], opacity: [0.3, 1] })) if (s.look && k in s.look && !(s.look[k] >= least && s.look[k] <= most)) delete s.look[k];
    for (const [k, list] of Object.entries({ hat: T.HATS, clothes: T.CLOTHES, neck: T.NECK, face: T.FACE, back: T.BACK })) if (s.look && k in s.look && s.look[k] !== 'none' && !Object.hasOwn(list, s.look[k])) delete s.look[k];
    return T.mergeSettings(s);
  }
  function progress(p, now) {
    if (!plain(p)) return null;
    const count = (v) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0), counts = (o) => Object.fromEntries(Object.entries(plain(o) ? o : {}).filter(([k]) => k.length < 40).slice(0, 200).map(([k, v]) => [k, count(v)]));
    const known = (list, test) => (Array.isArray(list) ? [...new Set(list)].filter((x) => typeof x === 'string' && test(x)) : []);
    return { since: time(p.since, now), xp: count(p.xp), counts: counts(p.counts), done: known(p.done, (x) => T.ACHIEVEMENTS.some((a) => a.id === x)), finds: counts(p.finds), stamps: Math.min(T.CARD - 1, count(p.stamps)), presents: count(p.presents), gifts: known(p.gifts, (x) => Object.hasOwn(T.GIFTS, x)), best: counts(p.best), lastDay: text(p.lastDay, 40), day: null };
  }
  const make = {
    note: (n, key, now) => (n.deletedAt ? null : { id: key, title: text(n.title, 200), body: text(n.body, 500000), checklist: (Array.isArray(n.checklist) ? n.checklist : []).filter(plain).slice(0, 2000).map((c) => ({ ...(id(c.id) ? { id: c.id } : {}), text: text(c.text, 2000), done: c.done === true })), createdAt: time(n.createdAt, now), updatedAt: time(n.updatedAt, now), ...(Object.hasOwn(T.PAD_COLORS, n.color ?? '') ? { color: n.color } : {}), ...(web(n.url) ? { url: web(n.url), pageTitle: text(n.pageTitle, 300) } : {}) }),
    item: (i, key, now) => {
      if (!['page', 'link', 'snippet', 'shot'].includes(i.kind) || (['page', 'link'].includes(i.kind) && !web(i.url))) return null;
      const flags = Object.fromEntries(['read', 'favourite', 'pinned'].filter((k) => typeof i[k] === 'boolean').map((k) => [k, i[k]]));
      return { id: key, kind: i.kind, title: text(i.title, 300), url: web(i.url), text: text(i.text, 20000), note: text(i.note, 20000), collection: id(i.collection) ?? '', ...flags, savedAt: time(i.savedAt, now),
        ...(i.kind === 'shot' ? { name: text(i.name, 120).replace(/[\\/:*?"<>|]/g, '-') || 'Screenshot.png', thumb: /^data:image\/(png|jpeg);base64,[\w+/=]+$/.test(i.thumb ?? '') ? i.thumb : '' } : {}) };
    },
    // A task that ran out while the backup lay there comes back as a gravestone, without a fuss.
    task: (t, key, now) => (id(t.noteId) && [t.due, t.from].every(Number.isFinite) && t.due > t.from ? { id: key, noteId: t.noteId, text: text(t.text, 300), who: /^[a-z]{1,30}$/.test(t.who) ? t.who : 'thunder', born: time(t.born, now), from: Math.min(t.from, now), age: t.age >= 0 && t.age <= 1 ? t.age : 0, due: t.due, ...(t.warnedAt || t.due <= now ? { warnedAt: now } : {}), ...(t.due <= now ? { toldAt: now } : {}), ...(t.doneAt ? { doneAt: time(t.doneAt, now) } : {}), ...(t.counted ? { counted: true } : {}), ...(id(t.person) ? { person: t.person } : {}), ...(t.followedAt ? { followedAt: time(t.followedAt, now) } : {}) } : null),
    person: (p, key, now) => {
      const clean = T.cleanPerson(p, { id: key, since: time(p.since, now), updatedAt: time(p.updatedAt, now), ...(p.nudgedAt ? { nudgedAt: time(p.nudgedAt, now) } : {}), ...(id(p.noteId) ? { noteId: p.noteId } : {}) });
      return clean.name ? { ...clean, meets: (Array.isArray(p.meets) ? p.meets : []).filter((m) => plain(m) && id(m.id) && Number.isFinite(m.at)).slice(0, T.MEETS).map((m) => ({ id: m.id, at: time(m.at, now), text: text(m.text, 5000) })) } : null;
    },
    // Reminders that went by while the backup lay there stay quiet.
    reminder: (r, key, now) => (id(r.noteId) && Number.isFinite(r.dueAt) && typeof r.token === 'string' ? { id: key, noteId: r.noteId, token: text(r.token, 40), text: text(r.text, 2000), dueAt: r.dueAt, ...(r.deliveredAt || r.dueAt <= now ? { deliveredAt: now, seenAt: now } : {}) } : null),
  };

  // Returns { data, shots, count }. Throws in plain words when the file is something else.
  T.readBackup = (raw, now = Date.now()) => {
    let file; try { file = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch { /* said below */ }
    if (file?.app !== 'thunder-desktop-buddy' || !plain(file.data)) throw new Error('That is not a backup made by your buddy.');
    if (!(file.format <= 1)) throw new Error('That backup is from a newer version. Update your buddy first.');
    const data = {}, count = { notes: 0, items: 0, shots: 0, people: 0 };
    for (const [k, v] of Object.entries(file.data)) {
      const [kind, key] = k.split(':');
      if (!ONE_BY_ONE.test(k) || !id(key) || !plain(v)) continue;
      const clean = make[kind](v, key, now);
      if (clean) { data[k] = clean; if (kind === 'note') count.notes++; if (kind === 'item') count.items++; if (kind === 'person') count.people++; }
    }
    if (plain(file.data.settings)) data.settings = choices(file.data.settings);
    const p = progress(file.data.progress, now); if (p) data.progress = p;
    data.collections = (Array.isArray(file.data.collections) ? file.data.collections : []).filter((c) => id(c?.id) && text(c.name, 40)).map((c) => ({ id: c.id, name: text(c.name, 40) }));
    data.sessions = (Array.isArray(file.data.sessions) ? file.data.sessions : []).filter((s) => id(s?.id) && Array.isArray(s.tabs)).slice(0, 30).map((s) => ({ id: s.id, at: time(s.at, now), name: text(s.name, 100), tabs: s.tabs.filter((t) => /^https?:/.test(t?.url ?? '')).slice(0, 200).map((t) => ({ url: web(t.url), title: text(t.title, 300) })) }));
    const shots = Object.fromEntries(Object.entries(plain(file.shots) ? file.shots : {}).filter(([k, v]) => data[`item:${k}`]?.kind === 'shot' && /^data:image\/png;base64,[\w+/=]+$/.test(v)));
    count.shots = Object.keys(shots).length;
    return { data, shots, count, madeAt: time(file.madeAt, now) };
  };
  // What is here now, with the backup laid over it. Nothing is taken away, and the better rewards win.
  T.mergeBackup = (here, data) => {
    const both = (k) => [...(data[k] ?? []), ...(here[k] ?? []).filter((x) => !(data[k] ?? []).some((y) => y.id === x.id))];
    const out = { ...data, collections: both('collections'), sessions: both('sessions') };
    if ((here.progress?.xp ?? 0) > (data.progress?.xp ?? 0)) delete out.progress;
    for (const k of Object.keys(data)) if (/^(note|person):/.test(k) && here[k]?.updatedAt > data[k].updatedAt && !here[k].deletedAt) delete out[k];
    for (const k of Object.keys(data)) if (k.startsWith('task:') && here[k]) delete out[k];   // it has moved on since
    return out;
  };
})();
