const $ = (id) => document.getElementById(id);
const T = Thunder, store = Thunder.createNotesStore(chrome.storage.local);
const embedded = window.top !== window;
let note = null, dirty = false, timer = 0, saving = Promise.resolve(), deletedId = null, lastSaved = 0;
let all = [], pad = T.cleanPad({}), tasks = [], people = [], moving = null;

document.body.classList.toggle('tab', !embedded);

// The character hears only that something happened, never what was written.
const tab = embedded ? chrome.tabs.getCurrent() : Promise.resolve(null);
const tell = async (type) => { const t = await tab; if (t) chrome.tabs.sendMessage(t.id, { type }).catch(() => {}); };

tell('notepad-ready');

async function buddyName() {
  const { settings } = await chrome.storage.local.get('settings');
  return fetch(`../characters/${settings?.characterId ?? 'thunder'}/pack.json`).then((r) => r.json()).then((p) => p.name, () => 'Thunder');
}
const say = (text, bad = false) => { $('status').textContent = text; $('status').classList.toggle('bad', bad); };
const offerUndo = (id) => { deletedId = id; $('undo').hidden = !id; };

function edited() {
  dirty = true; say('Saving'); offerUndo(null); tell('typing');
  clearTimeout(timer); timer = setTimeout(flush, 300);
}
function flush() {
  clearTimeout(timer);
  if (!dirty || !note) return saving;
  dirty = false;
  const copy = structuredClone(note);
  saving = store.save(copy).then((saved) => {
    lastSaved = Math.max(lastSaved, saved.updatedAt);
    if (!dirty) say('Saved');
  }, () => { dirty = true; say('Not saved. Copy your text, then try again.', true); });
  return saving;
}

function renderChecklist() {
  $('checklist').replaceChildren(...note.checklist.map((item, i) => {
    const li = document.createElement('li'), box = document.createElement('input'), text = document.createElement('input'), drop = document.createElement('button');
    box.type = 'checkbox'; box.checked = item.done; box.setAttribute('aria-label', `Done: ${item.text}`);
    text.value = item.text; text.className = item.done ? 'done' : ''; text.setAttribute('aria-label', 'Checklist item');
    drop.textContent = '×'; drop.setAttribute('aria-label', `Remove: ${item.text}`);
    box.onchange = () => { item.done = box.checked; text.className = item.done ? 'done' : ''; edited(); };
    text.oninput = () => { item.text = text.value; edited(); };
    drop.onclick = () => { note.checklist.splice(i, 1); renderChecklist(); edited(); $('new-item').focus(); };
    li.append(box, text, drop);
    return li;
  }));
}
// What the background understood, so a misread time is easy to spot.
async function renderReminders() {
  const { id } = note, all = Object.entries(await chrome.storage.local.get(null));
  if (note.id !== id) return;
  const mine = all.filter(([k, r]) => k.startsWith('reminder:') && r.noteId === id && !r.deliveredAt).map(([, r]) => r).sort((a, b) => a.dueAt - b.dueAt);
  $('reminders').replaceChildren(...mine.map((r) => {
    const li = document.createElement('li');
    li.textContent = `${new Date(r.dueAt).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })}: ${r.text}`;
    return li;
  }));
}
// --- Scheduled tasks. The background keeps them; here they are shown, added, moved and crossed out. ---
const ask = async (message) => {
  const r = await chrome.runtime.sendMessage(message).catch(() => null);
  if (!r?.ok) say(r?.error ?? 'That did not work. Try again.', true);
  return r?.ok ? r : null;
};
async function readTasks() {
  const saved = await chrome.storage.local.get(null);
  tasks = Object.entries(saved).filter(([k]) => k.startsWith('task:')).map(([, t]) => t); people = T.peopleIn(saved);
  renderTasks();
}
function renderTasks() {
  if (!note) return;
  const mine = tasks.filter((t) => t.noteId === note.id).sort((a, b) => !!a.doneAt - !!b.doneAt || a.due - b.due), typing = document.activeElement?.closest?.('#tasks li');
  if (typing && ['text', 'textarea'].includes(document.activeElement.type)) { for (const li of $('tasks').children) li.tick?.(); return; }     // not while its words are being changed
  $('tasks').replaceChildren(...mine.map((t) => {
    const li = document.createElement('li'), face = document.createElement('span'), box = document.createElement('input'), text = document.createElement('input'), drop = document.createElement('button'), when = document.createElement('span'), words = document.createElement('span'), more = document.createElement('button');
    const person = people.find((p) => p.id === t.person);
    li.dataset.id = t.id; li.className = t.doneAt ? 'finished' : ''; face.className = 'face'; when.className = 'when'; drop.className = 'drop';
    box.type = 'checkbox'; box.checked = !!t.doneAt; box.setAttribute('aria-label', `Finished: ${t.text}`);
    text.value = t.text; text.className = t.doneAt ? 'done' : ''; text.maxLength = 300; text.setAttribute('aria-label', 'Scheduled task');
    drop.textContent = '×'; drop.setAttribute('aria-label', `Remove: ${t.text}`); more.textContent = 'More time';
    li.tick = () => {
      const now = Date.now(), stage = T.taskStage(t, now), late = !t.doneAt && t.due <= now, i = T.LITTLE.frames.indexOf(stage === 'done' ? 'grown' : stage);
      face.style.backgroundImage = `url(../characters/${t.who}/little.png)`; face.style.backgroundPositionX = `${-i * T.LITTLE.width}px`;
      li.dataset.stage = stage; words.className = late ? 'late' : '';
      words.textContent = t.doneAt ? `Finished ${T.clockText(t.doneAt)}${person ? ` by ${person.name}` : ''}` : `${T.clockText(t.due)}, ${T.dueText(t, now)}`; more.hidden = !!t.doneAt;
    };
    box.onchange = () => ask({ type: 'task-done', id: t.id, on: box.checked });
    text.onchange = () => { if (text.value.trim()) ask({ type: 'task-text', id: t.id, text: text.value }); else text.value = t.text; };
    text.onkeydown = (e) => { if (e.key === 'Enter') text.blur(); };
    text.onblur = () => setTimeout(renderTasks, 200);
    drop.onclick = () => ask({ type: 'task-remove', id: t.id });
    more.onclick = () => openTaskForm(t);
    const extra = [];
    if (people.length && !t.doneAt) {
      const who = document.createElement('select'); who.setAttribute('aria-label', `Who does it: ${t.text}`);
      who.append(new Option('Me', ''), ...people.map((p) => new Option(T.shortName(p, people), p.id))); who.value = person?.id ?? '';
      who.onchange = () => ask({ type: 'task-give', id: t.id, person: who.value || null }); extra.push(who);
    }
    if (person && !t.doneAt) {
      const chase = document.createElement('button'); chase.textContent = 'Follow up'; extra.push(chase);
      chase.onclick = () => { const open = li.querySelector('.follow'); if (open) return open.remove(); li.append(T.followUpBox({ task: t, person, done: say, fail: (text) => say(text, true) })); li.querySelector('.follow').scrollIntoView({ block: 'nearest' }); };
    }
    when.append(words, more, ...extra); li.append(face, box, text, drop, when); li.tick();
    return li;
  }));
}
setInterval(() => { for (const li of $('tasks').children) li.tick?.(); }, 5000);
const localTime = (ms) => new Date(ms - new Date(ms).getTimezoneOffset() * 60000).toISOString().slice(0, 16);
function openTaskForm(task = null) {
  moving = task?.id ?? null;
  $('task-form').hidden = false; $('schedule').setAttribute('aria-expanded', 'true');
  $('task-about').textContent = task ? `More time for: ${task.text}` : 'Schedule a task';
  $('task-text').hidden = !!task; $('task-text').value = task ? '' : $('new-item').value.trim(); $('task-ok').textContent = task ? 'Give more time' : 'Hatch an egg';
  $('task-for').replaceChildren(new Option('Me', ''), ...people.map((p) => new Option(p.name, p.id)), new Option('Somebody new', 'new')); $('task-for').parentElement.hidden = !!task; $('task-name').value = ''; $('task-name').hidden = true;
  $('task-when').value = 'h1'; pickTime();
  (task ? $('task-when') : $('task-text')).focus({ preventScroll: true });
}
function closeTaskForm() { $('task-form').hidden = true; $('schedule').setAttribute('aria-expanded', 'false'); moving = null; }
function pickTime() {
  const own = $('task-when').value === 'own', now = Date.now();
  $('task-at').hidden = !own; $('task-at').min = localTime(now); if (own) $('task-at').value = localTime(now + 3600000);
  $('task-form').scrollIntoView({ block: 'nearest' });
}
for (const [k, label] of [...Object.entries(T.TASK_TIMES), ['own', 'Pick a day and time']]) $('task-when').append(new Option(label, k));
$('task-when').onchange = pickTime;
$('task-for').onchange = () => { const fresh = $('task-for').value === 'new'; $('task-name').hidden = !fresh; if (fresh) $('task-name').focus(); };
$('schedule').onclick = () => ($('task-form').hidden ? openTaskForm() : closeTaskForm());
$('task-no').onclick = closeTaskForm;
$('task-form').onsubmit = async (e) => {
  e.preventDefault();
  const key = $('task-when').value, due = key === 'own' ? new Date($('task-at').value).getTime() : T.taskTime(key, Date.now()), text = $('task-text').value.trim(), id = moving;
  if (!id && !text) { say('Write what the task is first.', true); return $('task-text').focus(); }
  if (!(due > Date.now())) return say('Pick a time that is still to come.', true);
  let person = id ? null : $('task-for').value || null;
  if (person === 'new') {
    const name = $('task-name').value.trim();
    if (!name) { say('Write their name first.', true); return $('task-name').focus(); }
    const added = await ask({ type: 'person-save', name, who: await T.nextLook(chrome.storage.local) }); if (!added) return;
    person = added.id; people = T.peopleIn(await chrome.storage.local.get(null));
    $('task-for').add(new Option(name, person), 1); $('task-for').value = person; $('task-name').hidden = true;      // if the next step fails, they are not added twice
  }
  if (!id) await flush();
  if (!await ask(id ? { type: 'task-more', id, due } : { type: 'task-add', noteId: note.id, text, due, person })) return;
  if (!id && $('new-item').value.trim() === text) $('new-item').value = '';
  closeTaskForm(); say(id ? 'More time given.' : 'An egg is waiting at the bottom of the page.');
};

// Asked for from the menu or the search, perhaps before this page was ready.
async function wantTask() {
  const { wantTask: at } = await chrome.storage.local.get('wantTask');
  if (!at) return;
  await chrome.storage.local.remove('wantTask');
  if (Date.now() - at < 10000) { view(false); openTaskForm(); }
}

// --- How it looks ---
const colorOf = (n) => (Object.hasOwn(T.PAD_COLORS, n?.color ?? '') ? n.color : pad.color);
function paint() {
  const color = colorOf(note), [, paper, rule, ink, soft, tabColor] = T.PAD_COLORS[color], s = document.documentElement.style, night = color === 'night';
  for (const [k, v] of Object.entries({ paper, rule, ink, soft, tab: tabColor, size: `${pad.size}px`, lead: `${Math.round(pad.size * 1.6)}px`, letters: T.PAD_FONTS[pad.font][1], focus: night ? '#ffd84a' : '#4b57d6', link: night ? '#a9d4ff' : '#333e9e' })) s.setProperty(`--${k}`, v);
  document.body.dataset.color = color; document.body.dataset.paper = pad.paper; $('size').textContent = `${pad.size} px`;
  $('smaller').disabled = pad.size <= T.PAD_SIZE[0]; $('bigger').disabled = pad.size >= T.PAD_SIZE[1];
  for (const [box, v] of [['colors', color], ['papers', pad.paper], ['fonts', pad.font]]) for (const i of $(box).querySelectorAll('input')) i.checked = i.value === v;
}
let padTimer = 0, padWaits = false;
function changePad(change) {
  pad = T.cleanPad(change, pad); padWaits = true; paint();
  clearTimeout(padTimer); padTimer = setTimeout(savePad, 400);
}
async function savePad() { clearTimeout(padTimer); if (!padWaits) return; await chrome.runtime.sendMessage({ type: 'pad', pad }).catch(() => {}); padWaits = false; }
function choices(box, list, pick, dress) {
  $(box).append(...Object.entries(list).map(([k, v]) => {
    const l = document.createElement('label'), i = document.createElement('input'), label = Array.isArray(v) ? v[0] : v;
    i.type = 'radio'; i.name = box; i.value = k; i.setAttribute('aria-label', label); i.onchange = () => pick(k); l.append(i); dress(l, v, label);
    return l;
  }));
}
choices('colors', T.PAD_COLORS, (color) => { note.color = color; paint(); edited(); renderTabs(); }, (l, v, label) => { l.style.background = v[0] === 'Night' ? v[1] : v[5]; if (v[0] === 'White') l.style.background = '#fff'; l.title = label; });
choices('papers', T.PAD_PAPERS, (paper) => changePad({ paper }), (l, v, label) => l.append(label));
choices('fonts', T.PAD_FONTS, (font) => changePad({ font }), (l, v, label) => { l.style.fontFamily = v[1]; l.append(label); });
$('color-all').onclick = async () => {
  await flush(); const color = colorOf(note); pad.color = color;
  if (await ask({ type: 'pad', pad, all: true })) { note.color = color; say(`Every note is ${T.PAD_COLORS[color][0].toLowerCase()} now.`); }
};
function resize(by) {
  const size = pad.size + by; changePad({ size });
  let big = $('big'); if (!big) { big = document.createElement('div'); big.id = 'big'; big.setAttribute('aria-hidden', 'true'); document.querySelector('.pad').append(big); }
  big.textContent = `${pad.size} px`; clearTimeout(big.timer); big.timer = setTimeout(() => big.remove(), 700);
}
$('smaller').onclick = () => resize(-1); $('bigger').onclick = () => resize(1);
// Shift + scroll. Chrome turns it sideways, and a touchpad sends many tiny steps, so those are added up.
let rolled = 0, rolledAt = 0;
addEventListener('wheel', (e) => {
  if (!e.shiftKey || e.ctrlKey) return;
  e.preventDefault();
  const move = (e.deltaY || e.deltaX) * (e.deltaMode ? 40 : 1);
  if (e.timeStamp - rolledAt > 400 || Math.sign(move) !== Math.sign(rolled)) rolled = 0;
  rolled += move; rolledAt = e.timeStamp;
  if (Math.abs(rolled) >= 40) { resize(rolled < 0 ? 1 : -1); rolled = 0; }
}, { passive: false });
function toggleStyle(on = $('style-box').hidden) { $('style-box').hidden = !on; $('style').setAttribute('aria-expanded', String(on)); }
$('style').onclick = () => toggleStyle();

// --- Tabs: every note, in the order they were made, so they stay where they are ---
const nameOf = (n) => n.title.trim() || n.body.trim().split('\n')[0] || 'Untitled';
let tabsNow = '';
function renderTabs() {
  const list = all.map((n) => (n.id === note?.id ? note : n)), at = list.findIndex((n) => n.id === note?.id), listing = !$('list-view').hidden;
  $('page-no').textContent = at < 0 || listing ? '' : `${at + 1} of ${list.length}`;
  $('before').disabled = listing || at <= 0; $('after').disabled = listing || at < 0 || at >= list.length - 1;
  const now = JSON.stringify([listing, at, list.map((n) => [n.id, nameOf(n).slice(0, 40), colorOf(n)])]);
  if (now === tabsNow) return;
  const moved = JSON.parse(tabsNow || '[]')[1] !== at, focused = $('tabs').contains(document.activeElement); tabsNow = now;
  $('tabs').replaceChildren(...list.map((n, i) => {
    const b = document.createElement('button'), open = i === at && !listing, color = colorOf(n);
    b.role = 'tab'; b.textContent = nameOf(n).slice(0, 40); b.title = nameOf(n).slice(0, 200); b.dataset.id = n.id; b.setAttribute('aria-selected', String(open)); b.tabIndex = open || (listing && !i) ? 0 : -1;
    b.style.setProperty('--own', T.PAD_COLORS[color][5]); b.className = color === 'night' ? 'dark' : ''; b.onclick = () => turnTo(i);
    return b;
  }));
  const open = $('tabs').children[at];
  if (open && moved) $('tabs').scrollLeft = open.offsetLeft - $('tabs').offsetLeft - ($('tabs').clientWidth - open.offsetWidth) / 2;
  if (focused) open?.focus({ preventScroll: true });
}
async function turnTo(i, keep = false) {
  await flush();
  const next = all[i] && await store.get(all[i].id);
  if (!next || next.deletedAt) return;
  offerUndo(null); say(''); closeTaskForm(); show(next); view(false);
  if (keep) $('tabs').children[i]?.focus(); else $('body').focus();
}
const turn = (by, keep) => turnTo(all.findIndex((n) => n.id === note.id) + by, keep);
$('before').onclick = () => turn(-1); $('after').onclick = () => turn(1);
$('tabs').onkeydown = (e) => {
  const to = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (to) { e.preventDefault(); turn(to, true); } else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); turnTo(e.key === 'Home' ? 0 : all.length - 1, true); }
};
$('tabs').addEventListener('wheel', (e) => { if (!e.shiftKey && e.deltaY) { e.preventDefault(); $('tabs').scrollLeft += e.deltaY; } }, { passive: false });
const readNotes = async () => { all = (await store.list()).sort((a, b) => a.createdAt - b.createdAt || (a.id < b.id ? -1 : 1)); renderTabs(); };

// A reminder card or notification asks for its note through storage.
async function takeRequest() {
  const { openNote: id } = await chrome.storage.local.get('openNote');
  if (!id) return null;
  await chrome.storage.local.remove('openNote');
  const wanted = await store.get(id);
  return wanted && !wanted.deletedAt ? wanted : null;
}
// A note can belong to the page it was written on.
async function renderPage() {
  const here = (await tab)?.url ?? '', { url, pageTitle } = note;
  $('page-link').hidden = !url;
  if (url) { $('page-link').href = url; $('page-link').textContent = pageTitle || url; }
  $('page-tie').hidden = !url && !/^https?:/.test(here);
  $('page-tie').textContent = url ? 'Unlink' : 'Link to this page';
}
$('page-tie').onclick = async () => {
  const t = await tab;
  if (note.url) { delete note.url; delete note.pageTitle; } else { note.url = t.url; note.pageTitle = t.title; }
  renderPage(); edited();
};
function fill(el, value) {
  if (el.value === value) return;
  const { selectionStart: a, selectionEnd: b } = el;
  el.value = value;
  if (document.activeElement === el) el.setSelectionRange(a, b);
}
function show(next) {
  note = structuredClone(next); note.checklist ??= []; lastSaved = note.updatedAt;
  fill($('title'), note.title); fill($('body'), note.body); renderChecklist(); renderReminders(); renderPage(); renderTasks();
  if (!all.some((n) => n.id === note.id)) all.push(note);
  paint(); renderTabs();
}
function view(list) {
  $('list-view').hidden = !list; $('note-view').hidden = list;
  $('delete').hidden = list; $('export').hidden = !list; renderTabs();
}
async function openNote(next) { await flush(); closeTaskForm(); show(next); view(false); $('body').focus(); }
async function openList() { await flush(); $('search').value = ''; view(true); await renderList(); $('search').focus(); }
async function renderList() {
  const find = $('search').value.trim().toLowerCase(), list = await store.list();
  const match = list.filter((n) => [...tasks.filter((t) => t.noteId === n.id).map((t) => t.text), n.title, n.body, n.url, n.pageTitle, ...(n.checklist ?? []).map((c) => c.text)].join('\n').toLowerCase().includes(find));
  $('notes').replaceChildren(...match.map((n) => {
    const li = document.createElement('li'), b = document.createElement('button'), title = document.createElement('strong'), line = document.createElement('span');
    title.textContent = n.title || n.body.trim().split('\n')[0] || 'Untitled';
    line.textContent = new Date(n.updatedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
    b.append(title, line); b.onclick = () => { offerUndo(null); say(''); openNote(n); };
    li.append(b);
    return li;
  }));
  $('empty').hidden = match.length > 0;
  $('empty').textContent = find ? 'No notes match that search.' : 'No notes yet. Press + to start one.';
}
// Reuse a blank note rather than piling up empty ones.
async function blank() {
  const empty = (await store.list()).find((n) => !n.title && !n.body && !n.checklist.length && !tasks.some((t) => t.noteId === n.id));
  return empty ?? store.create();
}

for (const field of ['title', 'body']) $(field).oninput = () => { note[field] = $(field).value; edited(); renderTabs(); };
$('title').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); $('body').focus(); } };
$('add-item').onsubmit = (e) => {
  e.preventDefault();
  const text = $('new-item').value.trim();
  if (!text) return;
  note.checklist.push({ text, done: false }); $('new-item').value = ''; renderChecklist(); edited();
};
$('new').onclick = async () => { await flush(); offerUndo(null); say(''); openNote(await blank()); };
$('show-list').onclick = openList;
$('search').oninput = renderList;
$('hide').onclick = async () => { await flush(); tell('hide-notepad'); };
$('delete').onclick = async () => {
  await flush();
  const { id } = note;
  const at = all.findIndex((n) => n.id === id);
  await store.remove(id); all = all.filter((n) => n.id !== id);
  const next = await store.get((all[at] ?? all[at - 1])?.id) ?? await blank();
  show(next); say(`${await buddyName()} ate that note.`); offerUndo(id); tell('note-deleted');
};
$('undo').onclick = async () => { const id = deletedId; offerUndo(null); await store.restore(id); await openNote(await store.get(id)); say('Note restored.'); };
$('export').onclick = async () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([await store.exportText()], { type: 'text/markdown' }));
  a.download = 'thunder-notes.md'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000); say('Notes exported.');
};
addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (!$('style-box').hidden) { toggleStyle(false); $('style').focus(); } else if (!$('task-form').hidden) { closeTaskForm(); $('schedule').focus(); } else if (embedded) $('hide').click(); });
addEventListener('pagehide', () => { flush(); savePad(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { flush(); savePad(); } });
addEventListener('focus', () => { if (document.activeElement === document.body && note) $('body').focus(); });

// The same note may be open in another tab. The latest save wins.
chrome.storage.local.onChanged.addListener((changes) => {
  if (changes.openNote?.newValue) takeRequest().then((n) => n && openNote(n));
  if (note && changes.wantTask?.newValue) wantTask();
  if (note && Object.keys(changes).some((k) => k.startsWith('reminder:'))) renderReminders();
  if (Object.keys(changes).some((k) => /^(task|person):/.test(k))) readTasks();
  if (changes.settings && !padWaits) { pad = T.cleanPad(changes.settings.newValue?.pad); paint(); renderTabs(); }
  if (Object.keys(changes).some((k) => k.startsWith('note:'))) readNotes();
  if (!$('list-view').hidden) renderList();
  const change = note && changes[`note:${note.id}`];
  if (change?.newValue && change.newValue.color !== note.color && !dirty) { note.color = change.newValue.color; paint(); renderTabs(); }
  if (!change || dirty) return;
  if (!change.newValue || change.newValue.deletedAt) return;
  if (change.newValue.updatedAt > lastSaved) { show(change.newValue); say('Updated from another tab.'); }
});

(async () => {
  await store.purge();
  pad = T.cleanPad((await chrome.storage.local.get('settings')).settings?.pad); await readTasks();
  all = (await store.list()).sort((a, b) => a.createdAt - b.createdAt || (a.id < b.id ? -1 : 1));
  show(await takeRequest() ?? (await store.list())[0] ?? await blank());
  document.body.dataset.ready = 'true';
  $('body').focus(); await wantTask();
})().catch(() => say('Your notes could not be opened. Reload the page to try again.', true));
