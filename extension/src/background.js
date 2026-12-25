importScripts('defaults.js', 'clock.js', 'reminders.js', 'notes-store.js', 'backpack-store.js', 'shots.js', 'pomodoro.js', 'tasks.js', 'team.js', 'progress.js', 'backup.js', 'lines.js', 'chat.js');
const NORMAL = { windowTypes: ['normal'] };
const local = chrome.storage.local;

// Only extension pages may read storage, so note text never reaches a web page's process.
const locked = local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });

const getSettings = async () => Thunder.mergeSettings((await local.get('settings')).settings);
const getState = async () => (await local.get('state')).state ?? {};

// Changes to state run one at a time, so two tabs cannot both claim the same hour.
let queue = Promise.resolve();
const inTurn = (fn) => (queue = queue.catch(() => {}).then(fn));
const changeState = (fn) => inTurn(async () => {
  const state = await getState();
  const result = fn(state);
  await local.set({ state });
  return result;
});

// --- Reminders and the focus timer. Only this file writes them. ---
const LATE = 5 * 60000, SNOOZE = 10 * 60000;
const reminderKey = (id) => `reminder:${id}`;
async function readReminders() {
  const all = await local.get(null);
  const reminders = Object.entries(all).filter(([k]) => k.startsWith('reminder:')).map(([, r]) => r);
  const live = (r) => { const n = all[`note:${r.noteId}`]; return !!n && !n.deletedAt; };
  return { all, reminders, live, unseen: reminders.filter((r) => r.deliveredAt && !r.seenAt).length };
}
const save = (list) => local.set(Object.fromEntries(list.map((r) => [reminderKey(r.id), r])));

// The page hears only how many reminders wait, never what they say.
async function showOnPage(message) {
  const win = await chrome.windows.getLastFocused(NORMAL).catch(() => null);
  if (!win) return false;
  const [tab] = await chrome.tabs.query({ active: true, windowId: win.id });
  const shown = tab && await tell(tab.id, message);
  return shown === true && win.focused;
}
const notify = (id, title, message) => chrome.notifications.create(id, { type: 'basic', iconUrl: chrome.runtime.getURL('icons/128.png'), title, message });
const clockTime = (ms) => new Date(ms).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' });
const notifyReminders = (list) => { for (const r of list) notify(reminderKey(r.id), r.text, clockTime(r.dueAt)); };

// Delivers everything due, then sets one alarm for the next.
function schedule() {
  return inTurn(async () => {
    const now = Date.now();
    const { reminders, live, unseen } = await readReminders();
    const pending = reminders.filter((r) => !r.deliveredAt && live(r));
    const due = pending.filter((r) => r.dueAt <= now);
    const next = Math.min(...pending.filter((r) => r.dueAt > now).map((r) => r.dueAt));
    if (Number.isFinite(next)) await chrome.alarms.create('reminders', { when: next }); else await chrome.alarms.clear('reminders');
    if (!due.length) return;
    for (const r of due) r.deliveredAt = now;
    await save(due);
    if (!await showOnPage({ type: 'reminder', unseen: unseen + due.length })) notifyReminders(due);
  });
}
const syncNote = (id) => inTurn(async () => {
  const { all, reminders } = await readReminders();
  const note = all[`note:${id}`], mine = reminders.filter((r) => r.noteId === id);
  if (note?.deletedAt) return;                       // kept, silent, in case of undo
  const { set, remove } = note ? Thunder.syncReminders(mine, note, Date.now()) : { set: [], remove: mine.map((r) => r.id) };
  if (set.length) await save(set);
  if (remove.length) await local.remove(remove.map(reminderKey));
  if (!note) { const gone = Object.keys(all).filter((k) => k.startsWith('task:') && all[k].noteId === id); if (gone.length) await local.remove(gone); }
}).then(schedule);

// --- Scheduled tasks. Their words go to our own screens only; a page gets just enough to draw the little ones. ---
const taskKey = (id) => `task:${id}`;
const readTasks = async () => Thunder.liveTasks(await local.get(null));
const littles = async () => (await readTasks()).filter((t) => !t.doneAt).sort((a, b) => a.due - b.due).map(Thunder.littleOf);
const saveTasks = (list) => local.set(Object.fromEntries(list.map((t) => [taskKey(t.id), t])));
// left: those that were just finished, so they can say goodbye.
async function tellTasks(left = []) { const list = await littles(); for (const tab of await chrome.tabs.query({ active: true })) tell(tab.id, { type: 'littles', list, left }); }
async function notifyTask(t, now) {
  const person = t.person && (await local.get(personKey(t.person)))[personKey(t.person)];
  notify(taskKey(t.id), t.text, `${person ? `With ${person.name}. ` : ''}${now < t.due ? `Due ${clockTime(t.due)}, ${Thunder.dueText(t, now)}` : `This was due ${clockTime(t.due)}`}`);
}
function checkTasks() {
  return inTurn(async () => {
    const now = Date.now(), { soon, due, lost, next } = Thunder.taskNews(await readTasks(), now);
    if (next) await chrome.alarms.create('tasks', { when: next }); else await chrome.alarms.clear('tasks');
    if (![...soon, ...due, ...lost].length) return;
    for (const t of soon) t.warnedAt = now;
    for (const t of [...due, ...lost]) t.toldAt = t.warnedAt = now;
    await saveTasks([...soon, ...due, ...lost]);
    const list = await littles();
    // One card at a time: what has just run out comes before what is about to.
    const [first, ...others] = [...due, ...soon];
    if (first) {
      if (!await showOnPage({ type: 'task-alert', id: first.id, minutes: Math.max(0, Math.ceil((first.due - now) / 60000)), list })) notifyTask(first, now);
      for (const t of others) notifyTask(t, now);
    }
    if (lost.length) {
      const text = lost.length === 1 ? 'A scheduled task ran out of time.' : `${lost.length} scheduled tasks ran out of time.`;
      if (first || !await showOnPage({ type: 'task-lost', count: lost.length, list })) notify('tasks-lost', text, 'Their stones are at the bottom of the page. Click one to say if it is finished.');
    }
  });
}
const changeTask = (id, change) => inTurn(async () => {
  const t = (await local.get(taskKey(id)))[taskKey(id)], next = t && change(t);
  if (next) await saveTasks([next]);
  chrome.notifications.clear(taskKey(id));
  return next;
});

// --- The team. Names and notes stay on our own screens; a page hears only that a check-in is due. ---
const personKey = (id) => `person:${id}`;
function checkTeam() {
  return inTurn(async () => {
    const now = Date.now(), { due, next } = Thunder.teamNews((await getSettings()).checkins ? Thunder.peopleIn(await local.get(null)) : [], now);
    if (next) await chrome.alarms.create('team', { when: next }); else await chrome.alarms.clear('team');
    if (!due.length) return;
    await local.set(Object.fromEntries(due.map((p) => [personKey(p.id), { ...p, nudgedAt: now }])));
    if (!await showOnPage({ type: 'check-in', count: due.length })) notify('check-in', due.length === 1 ? `Time to catch up with ${due[0].name}` : `Time to catch up with ${due.length} people`, due.length === 1 ? `${Thunder.metText(due[0], now)}.` : due.map((p) => p.name).join(', '));
  });
}
const changePerson = (id, change) => inTurn(async () => {
  const p = (await local.get(personKey(id)))[personKey(id)];
  if (!p) throw new Error('That person is no longer on your team.');
  const next = change(p); await local.set({ [personKey(id)]: { ...next, updatedAt: Date.now() } });
  return { ok: true };
});
// Tasks given from My Team need a note to live in: one for each person.
async function teamNote(person) {
  const old = person.noteId && await notes.get(person.noteId);
  if (old && !old.deletedAt) return old.id;
  const { id } = await notes.create({ title: `Tasks for ${person.name}` });
  await local.set({ [personKey(person.id)]: { ...person, noteId: id } });
  return id;
}

const getFocus = async () => (await local.get('focus')).focus ?? null;
const tellFocus = async (focus) => { for (const tab of await chrome.tabs.query({ active: true })) tell(tab.id, { type: 'focus', focus }); };
function checkFocus() {
  return inTurn(async () => {
    const focus = await getFocus();
    if (!focus) return;
    if (focus.pausedLeft) return chrome.alarms.clear('focus');
    if (focus.endsAt > Date.now()) return chrome.alarms.create('focus', { when: focus.endsAt });
    const worked = Thunder.pomodoro.reading(focus), { timer } = await getSettings(), next = Thunder.pomodoro.next(focus, timer);
    const late = Date.now() - focus.endsAt > LATE;   // finished while Chrome was closed
    const follow = timer.auto && !late ? Thunder.pomodoro.start(timer, Date.now(), next) : null;
    if (follow) { await local.set({ focus: follow }); await chrome.alarms.create('focus', { when: follow.endsAt }); } else await local.remove('focus');
    await tellFocus(follow);
    if (late) return;
    const title = worked ? 'Focus time is done' : 'Break is over';
    if (!await showOnPage({ type: 'timer-done', title, worked, next: follow ? null : { ...next, minutes: timer[next.phase] } })) notify('focus', title, worked ? `You focused for ${focus.minutes} minutes.` : 'Ready for the next one?');
    if (worked) award('focus');
  });
}
chrome.alarms.onAlarm.addListener(({ name }) => (name === 'focus' ? checkFocus() : name === 'tasks' ? checkTasks() : name === 'team' ? checkTeam() : name === 'chat' ? checkChat() : schedule()));
chrome.notifications.onClicked.addListener(async (id) => {
  chrome.notifications.clear(id);
  if (id === 'check-in') return void handlers['open-window']({ view: 'team' });
  if (id.startsWith('task:')) { const t = (await local.get(id))[id]; if (t) { await local.set({ openNote: t.noteId }); handlers['open-window'](); } return; }
  if (!id.startsWith('reminder:')) return;
  const r = (await local.get(id))[id];
  if (!r) return;
  await handlers['reminder-answer']({ id: r.id, action: 'done' });
  await local.set({ openNote: r.noteId });
  handlers['open-window']();
});

async function isActive(tab) {
  if (!tab?.id) return false;
  const [now, win] = await Promise.all([chrome.tabs.get(tab.id), chrome.windows.getLastFocused(NORMAL)]);
  return now.active && now.windowId === win.id;
}
const tell = (tabId, message) => chrome.tabs.sendMessage(tabId, message, { frameId: 0 }).catch(() => null);
const backpack = Thunder.createBackpack(local), notes = Thunder.createNotesStore(local);
const PRIVATE = new Set(['shot', 'shot-save', 'shot-remove', 'restore', 'restore-shot', 'task-add', 'task-done', 'task-more', 'task-text', 'task-remove', 'task-give', 'task-followed', 'person-save', 'person-met', 'person-unmet', 'person-remove', 'pad']);
const changeSettings = (change) => inTurn(async () => { await local.set({ settings: { ...await getSettings(), ...change } }); });
const award = (what) => inTurn(async () => {
  const { progress, news, gifts, big } = Thunder.award((await local.get('progress')).progress, what);
  await local.set({ progress });
  if (news.length) showOnPage({ type: 'news', text: news.slice(0, 2).join(' '), calm: what === 'focus' || !big, gifts: gifts.length ? Thunder.unlocked(progress) : null });
  return { best: progress.best[what.game] ?? 0 };
});
// Progress as it stands today, with today's tasks dealt.
const today = () => inTurn(async () => { const progress = Thunder.today((await local.get('progress')).progress); await local.set({ progress }); return progress; });
// Cheers and questions. When the moment is wrong he tries again each minute, and gives up when the next one is due.
async function sayLine(kind, asked = false) {
  const win = await chrome.windows.getLastFocused(NORMAL).catch(() => null);
  if (!win?.focused) return false;
  const [tab] = await chrome.tabs.query({ active: true, windowId: win.id }), { chat = {} } = await local.get('chat');
  // Now and then he asks to play instead. That does not use up a question.
  if (kind === 'question' && !asked && tab && (await getSettings()).invites && Math.random() < 0.2) return await tell(tab.id, { type: 'chat', invite: true }) === true;
  const from = kind === 'question' ? Thunder.QUESTIONS : Thunder.CHEERS, { line, deck } = Thunder.dealLine(chat[kind], from.length);
  if (!tab || await tell(tab.id, { type: 'chat', line: from[line], asked }) !== true) return false;      // not said, so not used up
  await local.set({ chat: { ...chat, [kind]: deck } });
  return true;
}
function checkChat() {
  return inTurn(async () => {
    const { chats, enabled } = await getSettings(), now = Date.now();
    let { chatPlan: plan } = await local.get('chatPlan');
    if (!chats || !enabled) { await local.remove('chatPlan'); return chrome.alarms.clear('chat'); }
    if (!plan || now >= plan.until || plan.until - now > Thunder.CHAT_WINDOW) plan = Thunder.planChats(now);
    while (plan.list[1]?.at <= now) plan.list.shift();
    let next = plan.list[0]?.at ?? plan.until;
    if (next <= now) {
      if (!Thunder.pomodoro.reading(await getFocus()) && await sayLine(plan.list[0].kind)) { plan.list.shift(); next = plan.list[0]?.at ?? plan.until; } else next = now + 60000;
    }
    await local.set({ chatPlan: plan });
    await chrome.alarms.create('chat', { when: next });
  });
}
async function tellActive() {
  const win = await chrome.windows.getLastFocused(NORMAL).catch(() => null);
  const tabs = await chrome.tabs.query({});
  const [focus, { unseen }, { pin = null }, list] = await Promise.all([getFocus(), readReminders(), getState(), littles()]);
  for (const tab of tabs) if (tab.active) tell(tab.id, { type: 'active', on: tab.windowId === win?.id, focus, unseen, pin, littles: list });
  // The tab just left normally notices by itself; tell it anyway so there are never two.
  const left = tabs.filter((t) => !t.active && t.windowId === win?.id).sort((a, b) => b.lastAccessed - a.lastAccessed)[0];
  if (left) tell(left.id, { type: 'active', on: false });
}

// Chrome allows two pictures of a tab a second, so quick ones wait their turn.
const MAX_TALL = 32000, rolls = new Map();
let lastLook = 0, looking = Promise.resolve();
const lookAt = (tabId) => (looking = looking.catch(() => {}).then(async () => {
  await new Promise((done) => setTimeout(done, Math.max(0, lastLook + 520 - Date.now())));
  const tab = await chrome.tabs.get(tabId);
  if (!tab.active) throw new Error('This tab is no longer in front.');
  lastLook = Date.now();
  return { tab, url: await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' }) };
}));
async function keepShot(tab, blob, url) {
  const name = Thunder.shotName(new Date()), { shotPreview } = await getSettings();
  const { item } = await backpack.add({ kind: 'shot', title: tab.title || name, url: tab.url, name, thumb: await Thunder.thumbnail(blob) });
  await Thunder.shots.put(item.id, blob);
  if (!shotPreview) await chrome.downloads.download({ url: url ?? await Thunder.toDataUrl(blob), filename: name, saveAs: false });
  award('screenshot');
  return { ok: true, id: item.id, preview: shotPreview };
}

const handlers = {
  async hello(_, sender) {
    await locked;
    const [active, settings, state, focus, { unseen }, { progress }, list] = await Promise.all([isActive(sender.tab), getSettings(), getState(), getFocus(), readReminders(), local.get('progress'), littles()]);
    return { active, settings, spot: state.lastSpot, pin: state.pin ?? null, focus, unseen, littles: list, gifts: Thunder.unlocked(progress) };
  },
  'claim-hour': ({ key }) => changeState((s) => s.lastAnnouncedHour !== key && !!(s.lastAnnouncedHour = key)),
  'claim-greeting': ({ key }) => changeState((s) => s.lastGreeting !== key && !!(s.lastGreeting = key)),
  // Where a page forbids our frames, or there is no page, the same screens open in a small window.
  'open-window': ({ view } = {}) => inTurn(async () => {
    const [file, hash] = /^[a-z-]+(\/[\w-]+)?$/.test(view ?? '') ? ['panel/panel.html', `#${view}`] : ['notepad/notepad.html', ''];
    // One that is already open is brought forward. (getURL gives a changing address for these files.)
    const home = `chrome-extension://${chrome.runtime.id}/${file}`;
    const wide = new Set((await chrome.windows.getAll({ windowTypes: ['popup'] })).map((w) => w.id));
    const open = (await chrome.runtime.getContexts({ contextTypes: ['TAB'] })).find((c) => wide.has(c.windowId) && c.frameId === 0 && c.documentUrl.startsWith(home));
    if (!open) return void await chrome.windows.create({ url: file + hash, type: 'popup', width: 430, height: 620 });
    if (hash) await chrome.tabs.update(open.tabId, { url: home + hash });
    await chrome.windows.update(open.windowId, { focused: true });
  }).then(() => true),
  'set-enabled': ({ on }) => changeSettings({ enabled: on }),
  'hide-site': (_, sender) => inTurn(async () => {
    const settings = await getSettings(), site = new URL(sender.tab.url).hostname;
    await local.set({ settings: { ...settings, disabledSites: [...new Set([...settings.disabledSites, site])] } });
  }),
  award: ({ type, ...what }) => award(what),
  rewards: () => today(),
  'open-present': () => inTurn(async () => {
    const { progress, ...got } = Thunder.openPresent((await local.get('progress')).progress);
    await local.set({ progress });
    if (got.gift) showOnPage({ type: 'gifts', gifts: Thunder.unlocked(progress) });
    return got;
  }),
  // The person asked for a line now. It comes from the same pack, and the timetable stays as it was.
  talk: () => inTurn(async () => ({ ok: await sayLine(Math.random() < 1 / 3 ? 'question' : 'cheer', true) })),
  'write-answer': async ({ question }) => { const note = await notes.create(); await notes.save({ ...note, title: String(question).slice(0, 200) }); await local.set({ openNote: note.id }); return { ok: true }; },
  timer: async ({ to, phase, round }) => {
    await inTurn(async () => {
      const { timer } = await getSettings(), now = Date.now(), P = Thunder.pomodoro;
      let focus = await getFocus();
      if (to === 'toggle') to = !focus ? 'start' : focus.pausedLeft ? 'resume' : 'pause';
      if (to === 'start') focus = P.start(timer, now, { phase, round });
      else if (to === 'skip' && focus) focus = P.start(timer, now, P.next(focus, timer));
      else if (to === 'reset') focus = null;
      else if (focus && (to === 'pause' || to === 'resume')) focus = P[to](focus, now);
      if (focus) await local.set({ focus }); else await local.remove('focus');
      if (!focus || focus.pausedLeft) await chrome.alarms.clear('focus'); else await chrome.alarms.create('focus', { when: focus.endsAt });
      await tellFocus(focus);
    });
    return getFocus();
  },
  // The visible part, or only the box the person drew on it.
  capture: async ({ box, width } = {}, sender) => {
    const { tab, url } = await lookAt(sender.tab.id);
    if (!box) return keepShot(tab, await Thunder.fromDataUrl(url), url);
    const picture = await createImageBitmap(await Thunder.fromDataUrl(url)), k = picture.width / width, canvas = new OffscreenCanvas(Math.max(1, Math.round(box.w * k)), Math.max(1, Math.round(box.h * k)));
    canvas.getContext('2d').drawImage(picture, -Math.round(box.x * k), -Math.round(box.y * k));
    return keepShot(tab, await canvas.convertToBlob());
  },
  // The whole page, one screen at a time. box: the part of the window that scrolls. at: how far down this screen is.
  'capture-part': async ({ first, last, box, width, at, height }, sender) => {
    const id = sender.tab.id;
    try {
      const { tab, url } = await lookAt(id), picture = await createImageBitmap(await Thunder.fromDataUrl(url)), k = picture.width / width;
      if (first) rolls.set(id, { tab, canvas: new OffscreenCanvas(Math.round(box.w * k), Math.min(MAX_TALL, Math.round(height * k))) });
      const roll = rolls.get(id);
      if (!roll) throw new Error('The picture was interrupted. Try again.');
      roll.canvas.getContext('2d').drawImage(picture, Math.round(box.x * k), Math.round(box.y * k), Math.round(box.w * k), Math.round(box.h * k), 0, Math.round(at * k), Math.round(box.w * k), Math.round(box.h * k));
      picture.close();
      if (!last) return { ok: true };
      rolls.delete(id);
      return await keepShot(roll.tab, await roll.canvas.convertToBlob());
    } catch (e) { rolls.delete(id); throw e; }
  },
  'capture-stop': (_, sender) => { rolls.delete(sender.tab.id); },
  // Goes to the note already linked to this page, or a new one.
  'add-note': async ({ text }, sender) => {
    const { url, title } = sender.tab, words = String(text).slice(0, 20000), old = (await notes.list()).find((n) => n.url === url);
    const note = old ?? { ...await notes.create(), title: title?.slice(0, 200) ?? '', url, pageTitle: title };
    await notes.save({ ...note, body: [note.body, words].filter(Boolean).join('\n\n') });
    award('note');
    return { ok: true, added: !!old };
  },
  // Opened only when the person presses a button that names the website.
  'look-up': ({ kind, text, lang }) => chrome.tabs.create({ url: kind === 'define' ? `https://en.wiktionary.org/wiki/${encodeURIComponent(text.toLowerCase())}`
    : `https://translate.google.com/?sl=auto&tl=${encodeURIComponent((lang ?? 'en').slice(0, 2))}&op=translate&text=${encodeURIComponent(text.slice(0, 4000))}` }).then(() => true),
  // Where reading stopped, for the last 60 pages. Only used when switched on in settings.
  place: ({ far }, sender) => inTurn(async () => {
    if (!(await getSettings()).rememberScroll) return 0;
    const { places = {} } = await local.get('places'), url = sender.tab.url.split('#')[0];
    if (far === undefined) return places[url]?.far ?? 0;
    delete places[url]; if (far > 0 && far < 1) places[url] = { far, at: Date.now() };
    await local.set({ places: Object.fromEntries(Object.entries(places).sort((a, b) => b[1].at - a[1].at).slice(0, 60)) });
  }),
  shot: async ({ id }) => {
    const [blob, item] = await Promise.all([Thunder.shots.get(id), local.get(`item:${id}`)]);
    return blob && item[`item:${id}`] ? { ok: true, data: await Thunder.toDataUrl(blob), item: item[`item:${id}`] } : { ok: false };
  },
  'shot-save': async ({ id, data }) => {
    const blob = await Thunder.fromDataUrl(data);
    await Thunder.shots.put(id, blob); await backpack.update(id, { thumb: await Thunder.thumbnail(blob) });
    return { ok: true };
  },
  // The panel has already checked the file.
  restore: ({ data }) => inTurn(async () => { await local.set(Thunder.mergeBackup(await local.get(null), data)); }).then(schedule).then(() => ({ ok: true })),
  'restore-shot': async ({ id, data }) => { await Thunder.shots.put(id, await Thunder.fromDataUrl(data)); return { ok: true }; },
  'claim-news': () => inTurn(async () => { const { whatsNew } = await local.get('whatsNew'); if (whatsNew) await local.remove('whatsNew'); return !!whatsNew; }),
  'shot-remove': async ({ id }) => { await backpack.remove(id); await Thunder.shots.remove(id); return { ok: true }; },
  // Things dragged or selected by the person. The page's own address comes from Chrome, not the page.
  save: async ({ kind, text, url, title }, sender) => {
    const from = { url: sender.tab.url, title: sender.tab.title };
    const saved = await backpack.add(kind === 'page' ? { kind, ...from } : kind === 'link' ? { kind, url, title: title || url, text: '' } : { kind: 'snippet', text, ...from });
    if (!saved.again) award('save');
    return { ok: true, again: saved.again };
  },
  'focus-start': ({ minutes }) => inTurn(async () => {
    const focus = { minutes, endsAt: Date.now() + minutes * 60000 };
    await local.set({ focus }); await tellFocus(focus);
  }).then(checkFocus),
  'focus-stop': () => inTurn(async () => { await local.remove('focus'); await chrome.alarms.clear('focus'); await tellFocus(null); }),
  'reminder-answer': ({ id, action }) => inTurn(async () => {
    const r = (await local.get(reminderKey(id)))[reminderKey(id)];
    if (!r) return;
    if (action === 'later') { r.dueAt = Date.now() + SNOOZE; delete r.deliveredAt; } else r.seenAt = Date.now();
    await save([r]); chrome.notifications.clear(reminderKey(id));
  }).then(schedule),
  'task-add': ({ noteId, text, due, person: id }) => inTurn(async () => {
    const now = Date.now(), words = String(text ?? '').trim().slice(0, 300);
    if (!words) throw new Error('Write what the task is first.');
    if (!(due > now)) throw new Error('That time has already passed.');
    const person = id && (await local.get(personKey(id)))[personKey(id)];
    if (id && !person) throw new Error('That person is no longer on your team.');
    await saveTasks([Thunder.newTask({ id: crypto.randomUUID(), noteId: noteId ?? await teamNote(person), text: words, due, who: person?.who ?? (await getSettings()).characterId, person: person?.id }, now)]);
    return { ok: true };
  }),
  // Points come once for each task, and only while its little one is still around.
  'task-done': async ({ id, on = true }) => {
    const now = Date.now(); let earned = false;
    await changeTask(id, (t) => { if (!on) { delete t.doneAt; return t; } if (t.doneAt) return null; earned = !t.counted && Thunder.taskStage(t, now) !== 'grave'; return { ...t, doneAt: now, ...(earned ? { counted: true } : {}) }; });
    if (earned) award('little');
    return { ok: true };
  },
  'task-more': async ({ id, due }) => { if (!(due > Date.now())) throw new Error('That time has already passed.'); await changeTask(id, (t) => Thunder.moveTask(t, due, Date.now())); return { ok: true }; },
  'task-text': async ({ id, text }) => { const words = String(text ?? '').trim().slice(0, 300); if (words) await changeTask(id, (t) => ({ ...t, text: words })); return { ok: true }; },
  'task-remove': ({ id }) => inTurn(async () => { await local.remove(taskKey(id)); chrome.notifications.clear(taskKey(id)); return { ok: true }; }),
  // Hand it to somebody, or take it back.
  'task-give': async ({ id, person: to }) => {
    const person = to && (await local.get(personKey(to)))[personKey(to)], { characterId } = await getSettings();
    if (to && !person) throw new Error('That person is no longer on your team.');
    await changeTask(id, ({ person: _, followedAt, ...t }) => ({ ...t, who: person?.who ?? characterId, ...(person ? { person: to } : {}) }));
    return { ok: true };
  },
  'task-followed': async ({ id }) => { await changeTask(id, (t) => ({ ...t, followedAt: Date.now() })); return { ok: true }; },
  // With an id, only what is given changes. Without one, somebody joins.
  'person-save': async ({ id, ...given }) => {
    if ('name' in given && !String(given.name ?? '').trim()) throw new Error('Write their name first.');
    if (!id) {
      const now = Date.now(), person = Thunder.cleanPerson(given, { id: crypto.randomUUID(), since: now, updatedAt: now, meets: [] });
      if (!person.name) throw new Error('Write their name first.');
      await inTurn(() => local.set({ [personKey(person.id)]: person }));
      return { ok: true, id: person.id };
    }
    await changePerson(id, (p) => Thunder.cleanPerson(given, p));
    if (given.who) await inTurn(async () => { const { who } = (await local.get(personKey(id)))[personKey(id)], mine = (await readTasks()).filter((t) => t.person === id && !t.doneAt); if (mine.length) await saveTasks(mine.map((t) => ({ ...t, who }))); });
    return { ok: true, id };
  },
  'person-met': async ({ id, at, text }) => {
    if (!(at > 0 && at <= Date.now())) throw new Error('Pick today or a day that has passed.');
    return changePerson(id, ({ nudgedAt, ...p }) => ({ ...p, meets: [{ id: crypto.randomUUID(), at, text: String(text ?? '').trim().slice(0, 5000) }, ...p.meets].sort((a, b) => b.at - a.at).slice(0, Thunder.MEETS) }));
  },
  'person-unmet': ({ id, meet }) => changePerson(id, (p) => ({ ...p, meets: p.meets.filter((m) => m.id !== meet) })),
  // Their tasks stay, and are yours again.
  'person-remove': ({ id }) => inTurn(async () => {
    const theirs = Object.values(await local.get(null)).filter((t) => t?.person === id && t.noteId);
    if (theirs.length) await saveTasks(theirs.map(({ person, followedAt, ...t }) => t));
    await local.remove(personKey(id));
    return { ok: true };
  }),
  // The page could not show the card of a little one: open its note if it was clicked, or tell in a notification.
  'task-blocked': async ({ id, clicked }) => {
    const t = (await local.get(taskKey(id)))[taskKey(id)];
    if (!t || t.doneAt) return;
    if (!clicked) return void notifyTask(t, Date.now());
    await local.set({ openNote: t.noteId }); await handlers['open-window']();
  },
  // The notepad opens its form for a new task when it sees this.
  'want-task': () => local.set({ wantTask: Date.now() }),
  // color with all: every note gets it, and new ones too.
  pad: async ({ pad, all }) => {
    await inTurn(async () => {
      const settings = await getSettings();
      settings.pad = Thunder.cleanPad(pad, settings.pad); await local.set({ settings });
      if (all) await local.set(Object.fromEntries(Object.entries(await local.get(null)).filter(([k]) => k.startsWith('note:')).map(([k, n]) => [k, { ...n, color: settings.pad.color }])));
    });
    return { ok: true };
  },
  // The page could not show the card, so say it another way.
  'card-blocked': async () => notifyReminders((await readReminders()).reminders.filter((r) => r.deliveredAt && !r.seenAt)),
  spot: ({ x, pin }) => changeState((s) => { s.lastSpot = x; if (pin !== undefined) s.pin = pin; }),
};
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (!Object.hasOwn(handlers, message?.type)) return;
  // Pages run our script too, so anything that returns saved things answers only our own screens.
  const own = sender.origin === location.origin || sender.url?.startsWith(chrome.runtime.getURL(''));
  if (PRIVATE.has(message.type) && !own) return;
  Promise.resolve().then(() => handlers[message.type](message, sender)).then(reply, (e) => reply({ ok: false, error: e?.message ?? 'Something went wrong.' }));
  return true;
});

chrome.tabs.onActivated.addListener(tellActive);
chrome.windows.onFocusChanged.addListener((id) => { if (id !== chrome.windows.WINDOW_ID_NONE) tellActive(); });
local.onChanged.addListener(async (changes) => {
  for (const key of Object.keys(changes)) if (key.startsWith('note:')) syncNote(key.slice(5));
  const tasks = Object.entries(changes).filter(([k]) => k.startsWith('task:')).map(([, c]) => c);
  // A note that is thrown away or brought back takes its little ones along.
  if (tasks.length || Object.entries(changes).some(([k, c]) => k.startsWith('note:') && !c.newValue?.deletedAt !== !c.oldValue?.deletedAt)) { tellTasks(tasks.filter((c) => c.newValue?.doneAt && c.oldValue && !c.oldValue.doneAt).map((c) => c.newValue.id)); checkTasks(); }
  if (Object.keys(changes).some((k) => k.startsWith('person:'))) checkTeam();
  if (!changes.settings) return;
  checkChat(); checkTeam();
  const settings = await getSettings();
  for (const tab of await chrome.tabs.query({})) tell(tab.id, { type: 'settings', settings });
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'toggle-pet') return changeSettings({ enabled: !(await getSettings()).enabled });
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  const done = tab && await tell(tab.id, command === 'toggle-notepad' ? { type: 'toggle-notepad' } : { type: 'run', action: command });
  if (done) return;
  if (command === 'toggle-notepad') chrome.tabs.create({ url: 'notepad/notepad.html' });
  else if (command === 'command-center') handlers['open-window']({ view: 'commands' });
  else notify('blocked', 'No screenshot taken', 'Your buddy is not on this page. Chrome keeps extensions off some pages, and you may have hidden it.');
});

chrome.runtime.onInstalled.addListener(async ({ reason, previousVersion }) => {
  if (reason === 'install') { await changeState((s) => { s.lastAnnouncedHour = Thunder.hourKey(new Date()); }); chrome.tabs.create({ url: 'welcome/welcome.html' }); }
  if (reason === 'update' && previousVersion !== chrome.runtime.getManifest().version) await local.set({ whatsNew: true });
  // Tabs that were already open do not get content scripts by themselves.
  const files = chrome.runtime.getManifest().content_scripts[0].js;
  for (const tab of await chrome.tabs.query({ url: ['http://*/*', 'https://*/*'] })) {
    chrome.scripting.executeScript({ target: { tabId: tab.id }, files }).catch(() => {});
  }
});

// Runs whenever Chrome starts this worker, including at launch: catches anything missed while closed.
schedule(); checkFocus(); checkChat(); checkTasks(); checkTeam();
chrome.runtime.onStartup.addListener(() => { schedule(); checkFocus(); checkChat(); checkTasks(); checkTeam(); });
