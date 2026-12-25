importScripts('clock.js', 'reminders.js');
const DEFAULTS = { characterId: 'thunder', enabled: true, quiet: false, bannerOn: true, disabledSites: [] };
const NORMAL = { windowTypes: ['normal'] };
const local = chrome.storage.local;

// Only extension pages may read storage, so note text never reaches a web page's process.
const locked = local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });

const getSettings = async () => ({ ...DEFAULTS, ...(await local.get('settings')).settings });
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
}).then(schedule);

const getFocus = async () => (await local.get('focus')).focus ?? null;
const tellFocus = async (focus) => { for (const tab of await chrome.tabs.query({ active: true })) tell(tab.id, { type: 'focus', focus }); };
function checkFocus() {
  return inTurn(async () => {
    const focus = await getFocus();
    if (!focus) return;
    if (focus.endsAt > Date.now()) return chrome.alarms.create('focus', { when: focus.endsAt });
    await local.remove('focus'); await tellFocus(null);
    if (Date.now() - focus.endsAt > LATE) return;    // finished while Chrome was closed
    if (!await showOnPage({ type: 'celebrate' })) notify('focus', 'Focus time is done', `You focused for ${focus.minutes} minutes.`);
  });
}
chrome.alarms.onAlarm.addListener(({ name }) => (name === 'focus' ? checkFocus() : schedule()));
chrome.notifications.onClicked.addListener(async (id) => {
  chrome.notifications.clear(id);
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
async function tellActive() {
  const win = await chrome.windows.getLastFocused(NORMAL).catch(() => null);
  const tabs = await chrome.tabs.query({});
  const [focus, { unseen }] = await Promise.all([getFocus(), readReminders()]);
  for (const tab of tabs) if (tab.active) tell(tab.id, { type: 'active', on: tab.windowId === win?.id, focus, unseen });
  // The tab just left normally notices by itself; tell it anyway so there are never two.
  const left = tabs.filter((t) => !t.active && t.windowId === win?.id).sort((a, b) => b.lastAccessed - a.lastAccessed)[0];
  if (left) tell(left.id, { type: 'active', on: false });
}

const handlers = {
  async hello(_, sender) {
    await locked;
    const [active, settings, state, focus, { unseen }] = await Promise.all([isActive(sender.tab), getSettings(), getState(), getFocus(), readReminders()]);
    return { active, settings, spot: state.lastSpot, focus, unseen };
  },
  'claim-hour': ({ key }) => changeState((s) => s.lastAnnouncedHour !== key && !!(s.lastAnnouncedHour = key)),
  'open-window': () => chrome.windows.create({ url: 'notepad/notepad.html', type: 'popup', width: 380, height: 560 }).then(() => true),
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
  // The page could not show the card, so say it another way.
  'card-blocked': async () => notifyReminders((await readReminders()).reminders.filter((r) => r.deliveredAt && !r.seenAt)),
  spot: ({ x }) => changeState((s) => { s.lastSpot = x; }),
};
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (!Object.hasOwn(handlers, message?.type)) return;
  handlers[message.type](message, sender).then(reply, () => reply(null));
  return true;
});

chrome.tabs.onActivated.addListener(tellActive);
chrome.windows.onFocusChanged.addListener((id) => { if (id !== chrome.windows.WINDOW_ID_NONE) tellActive(); });
local.onChanged.addListener(async (changes) => {
  for (const key of Object.keys(changes)) if (key.startsWith('note:')) syncNote(key.slice(5));
  if (!changes.settings) return;
  const settings = await getSettings();
  for (const tab of await chrome.tabs.query({})) tell(tab.id, { type: 'settings', settings });
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== 'toggle-notepad') return;
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  const done = tab && await tell(tab.id, { type: 'toggle-notepad' });
  if (!done) chrome.tabs.create({ url: 'notepad/notepad.html' });
});

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  if (reason === 'install') await changeState((s) => { s.lastAnnouncedHour = Thunder.hourKey(new Date()); });
  // Tabs that were already open do not get content scripts by themselves.
  const files = chrome.runtime.getManifest().content_scripts[0].js;
  for (const tab of await chrome.tabs.query({ url: ['http://*/*', 'https://*/*'] })) {
    chrome.scripting.executeScript({ target: { tabId: tab.id }, files }).catch(() => {});
  }
});

// Runs whenever Chrome starts this worker, including at launch: catches anything missed while closed.
schedule(); checkFocus();
chrome.runtime.onStartup.addListener(() => { schedule(); checkFocus(); });
