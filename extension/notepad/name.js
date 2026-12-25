// The name an egg wears. It lives in its own protected frame, so the website under it never holds the name of a colleague.
const T = globalThis.Thunder, id = location.hash.slice(1), box = document.getElementById('name');
const tab = chrome.tabs.getCurrent();
async function render() {
  const all = await chrome.storage.local.get(null), people = T.peopleIn(all), person = people.find((p) => p.id === all[`task:${id}`]?.person);
  box.textContent = person ? T.shortName(person, people) : '';
  const t = await tab; if (t) chrome.tabs.sendMessage(t.id, { type: 'task-name', id, on: !!person }).catch(() => {});
}
chrome.storage.local.onChanged.addListener((changes) => { if (Object.keys(changes).some((k) => k === `task:${id}` || k.startsWith('person:'))) render(); });
render();
