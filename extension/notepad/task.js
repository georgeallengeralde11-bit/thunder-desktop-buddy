// The card of one little one, or of its gravestone: what the task is, and is it finished?
const T = globalThis.Thunder, id = location.hash.slice(1), box = document.getElementById('cards');
const tab = chrome.tabs.getCurrent();
const tell = async (message) => { const t = await tab; if (t) await chrome.tabs.sendMessage(t.id, message).catch(() => {}); };
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const button = (text, run) => make('button', { type: 'button', textContent: text, onclick: run });
const close = () => tell({ type: 'task-card', close: true });
let choosing = false, writing = null, copied = '';       // writing: null until it is known whether a draft should open by itself

async function send(message) {
  const r = await chrome.runtime.sendMessage({ id, ...message }).catch(() => null);
  if (r?.ok) return close();
  box.querySelector('.bad')?.remove(); box.querySelector('section').append(make('p', { className: 'bad', textContent: r?.error ?? 'That did not work. Try again.' })); fit();
}
const fit = () => tell({ type: 'task-card', height: Math.ceil(box.getBoundingClientRect().height) + 24 });
async function render() {
  const all = await chrome.storage.local.get(null), t = all[`task:${id}`], person = all[`person:${t?.person}`], now = Date.now();
  if (!t || t.doneAt) return close();
  writing ??= person && t.due <= now && !t.followedAt ? true : null;
  const stage = T.taskStage(t, now), gone = stage === 'grave', row = make('div'), i = T.LITTLE.frames.indexOf(stage);
  const face = make('span', { className: 'face', ariaHidden: 'true' }); face.style.cssText = `background-image:url(../characters/${t.who}/little.png);background-position-x:${-i * T.LITTLE.width}px`;
  if (choosing) row.append(...[['m10', '10 minutes'], ['h1', '1 hour'], ['tomorrow', 'Tomorrow, 9:00']].map(([k, label]) => button(label, () => send({ type: 'task-more', due: T.taskTime(k, Date.now()) }))), button(gone ? 'Leave it for now' : 'Never mind', close));
  else row.append(button(gone ? 'Yes, finished' : 'Finished', () => send({ type: 'task-done' })), button(gone ? 'Not yet' : 'More time', () => { choosing = true; render(); }), ...(person ? [button('Follow up', () => { writing = !writing; copied = ''; render(); })] : []),
    button('Open note', async () => { await chrome.storage.local.set({ openNote: t.noteId }); await tell({ type: 'open-notepad' }); close(); }));
  const about = choosing ? (gone ? 'How long do you need? A new egg will hatch.' : 'How long do you need, from now?') : gone ? `Ran out of time ${T.clockText(t.due)}. Did ${person ? person.name : 'you'} finish it?` : `${person ? `With ${person.name}. ` : ''}${t.due > now ? 'Due' : 'Was due'} ${T.clockText(t.due)}, ${T.dueText(t, now)}`;
  const x = button('×', close); x.className = 'close'; x.setAttribute('aria-label', 'Close');
  box.replaceChildren(make('section', {}, make('header', {}, face, make('p', { textContent: about }), x), make('h1', { textContent: t.text }), row,
    ...(writing && person && !choosing ? [T.followUpBox({ task: t, person, done: (text) => { writing = false; copied = text; render(); }, fail: (text) => { copied = text; box.querySelector('section').append(make('p', { className: 'bad', textContent: text })); fit(); } })] : copied ? [make('p', { className: 'copied', textContent: copied })] : [])));
  if (document.hasFocus()) row.querySelector('button').focus({ preventScroll: true });      // never taken from somebody typing on the page
  fit();
}
addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
chrome.storage.local.onChanged.addListener((changes) => { const c = changes[`task:${id}`]; if (c && !(writing && c.newValue && !c.newValue.doneAt)) render(); });
setInterval(() => { if (!choosing && !writing) render(); }, 30000);
render();
