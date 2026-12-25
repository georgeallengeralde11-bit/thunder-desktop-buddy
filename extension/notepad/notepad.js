const $ = (id) => document.getElementById(id);
const store = Thunder.createNotesStore(chrome.storage.local);
const embedded = window.top !== window;
let note = null, dirty = false, timer = 0, saving = Promise.resolve(), deletedId = null, lastSaved = 0;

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
  fill($('title'), note.title); fill($('body'), note.body); renderChecklist(); renderReminders(); renderPage();
}
function view(list) {
  $('list-view').hidden = !list; $('note-view').hidden = list;
  $('delete').hidden = list; $('export').hidden = !list;
}
async function openNote(next) { await flush(); show(next); view(false); $('body').focus(); }
async function openList() { await flush(); $('search').value = ''; view(true); await renderList(); $('search').focus(); }
async function renderList() {
  const find = $('search').value.trim().toLowerCase(), all = await store.list();
  const match = all.filter((n) => [n.title, n.body, n.url, n.pageTitle, ...(n.checklist ?? []).map((c) => c.text)].join('\n').toLowerCase().includes(find));
  $('notes').replaceChildren(...match.map((n) => {
    const li = document.createElement('li'), b = document.createElement('button'), title = document.createElement('strong'), line = document.createElement('span');
    title.textContent = n.title || n.body.trim().split('\n')[0] || 'Untitled';
    line.textContent = new Date(n.updatedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
    b.append(title, line); b.onclick = () => { offerUndo(null); say(''); openNote(n); };
    li.append(b);
    return li;
  }));
  $('empty').hidden = match.length > 0;
  $('empty').textContent = find ? 'No notes match that search.' : 'No notes yet. Choose New note to start one.';
}
// Reuse a blank note rather than piling up empty ones.
async function blank() {
  const empty = (await store.list()).find((n) => !n.title && !n.body && !n.checklist.length);
  return empty ?? store.create();
}

for (const field of ['title', 'body']) $(field).oninput = () => { note[field] = $(field).value; edited(); };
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
  await store.remove(id);
  const next = (await store.list())[0] ?? await blank();
  show(next); say(`${await buddyName()} ate that note.`); offerUndo(id); tell('note-deleted');
};
$('undo').onclick = async () => { const id = deletedId; offerUndo(null); await store.restore(id); await openNote(await store.get(id)); say('Note restored.'); };
$('export').onclick = async () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([await store.exportText()], { type: 'text/markdown' }));
  a.download = 'thunder-notes.md'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000); say('Notes exported.');
};
addEventListener('keydown', (e) => { if (e.key === 'Escape' && embedded) $('hide').click(); });
addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
addEventListener('focus', () => { if (document.activeElement === document.body && note) $('body').focus(); });

// The same note may be open in another tab. The latest save wins.
chrome.storage.local.onChanged.addListener((changes) => {
  if (changes.openNote?.newValue) takeRequest().then((n) => n && openNote(n));
  if (note && Object.keys(changes).some((k) => k.startsWith('reminder:'))) renderReminders();
  if (!$('list-view').hidden) renderList();
  const change = note && changes[`note:${note.id}`];
  if (!change || dirty) return;
  if (!change.newValue || change.newValue.deletedAt) return;
  if (change.newValue.updatedAt > lastSaved) { show(change.newValue); say('Updated from another tab.'); }
});

(async () => {
  await store.purge();
  show(await takeRequest() ?? (await store.list())[0] ?? await blank());
  document.body.dataset.ready = 'true';
  $('body').focus();
})().catch(() => say('Your notes could not be opened. Reload the page to try again.', true));
