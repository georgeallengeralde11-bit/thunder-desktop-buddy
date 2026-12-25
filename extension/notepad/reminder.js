// The card a paper plane opens into. Shows every delivered reminder that has not been answered.
const tab = chrome.tabs.getCurrent();
const tell = async (message) => { const t = await tab; if (t) await chrome.tabs.sendMessage(t.id, message).catch(() => {}); };
const when = (ms) => new Date(ms).toLocaleString([], new Date(ms).toDateString() === new Date().toDateString()
  ? { timeStyle: 'short' } : { weekday: 'short', hour: 'numeric', minute: '2-digit' });

function button(text, run) { const b = document.createElement('button'); b.textContent = text; b.onclick = run; return b; }
async function render() {
  const all = Object.entries(await chrome.storage.local.get(null)).filter(([k]) => k.startsWith('reminder:')).map(([, r]) => r);
  const waiting = all.filter((r) => r.deliveredAt && !r.seenAt).sort((a, b) => a.dueAt - b.dueAt);
  if (!waiting.length) return tell({ type: 'card-empty' });
  document.getElementById('cards').replaceChildren(...waiting.map((r) => {
    const card = document.createElement('section'), time = document.createElement('p'), text = document.createElement('h1'), row = document.createElement('div');
    time.textContent = when(r.dueAt); text.textContent = r.text;
    const answer = (action) => chrome.runtime.sendMessage({ type: 'reminder-answer', id: r.id, action });
    row.append(button('Done', () => answer('done')), button('In 10 minutes', () => answer('later')),
      button('Open note', async () => {
        // Answering closes this card, so ask for the note first.
        await chrome.storage.local.set({ openNote: r.noteId }); await tell({ type: 'open-notepad' }); answer('done');
      }));
    card.append(time, text, row);
    return card;
  }));
  tell({ type: 'card-ready', height: Math.ceil(document.getElementById('cards').getBoundingClientRect().height) + 24 });
}
chrome.storage.local.onChanged.addListener((changes) => { if (Object.keys(changes).some((k) => k.startsWith('reminder:'))) render(); });
render();
