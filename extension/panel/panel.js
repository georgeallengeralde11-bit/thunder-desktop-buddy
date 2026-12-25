// Shell for the panel: header, sections, and the few services its screens share.
(() => {
  const T = globalThis.Thunder, { el, icon } = T, $ = (id) => document.getElementById(id), local = chrome.storage.local;
  const views = {}, embedded = window.top !== window;
  const NAV = [['backpack', 'Backpack', 'bag'], ['team', 'Team', 'people'], ['tools', 'Tools', 'target'], ['timer', 'Timer', 'clock'], ['commands', 'Search', 'command'], ['settings', 'Settings', 'gear']];
  let cleanup = null, settings = null, noteTimer = 0, turn = 0;

  // In a page, that page's tab. In our own window, the tab last used.
  async function pageTab() {
    if (embedded) return chrome.tabs.getCurrent();
    const win = await chrome.windows.getLastFocused({ windowTypes: ['normal'] }).catch(() => null);
    return win ? (await chrome.tabs.query({ active: true, windowId: win.id }))[0] ?? null : null;
  }
  const tell = async (message) => { const t = await pageTab(); return t ? chrome.tabs.sendMessage(t.id, message, { frameId: 0 }).catch(() => null) : null; };
  const P = T.panel = {
    local, embedded, pageTab, tell, backpack: T.createBackpack(local), notes: T.createNotesStore(local),
    view: (name, v) => { views[name] = v; },
    ask: (message) => chrome.runtime.sendMessage(message),
    settings: () => settings,
    async save(change) { settings = T.mergeSettings({ ...settings, ...change }); await local.set({ settings }); paint(); },
    go(name) { if (location.hash === `#${name}`) render(); else location.hash = name; },
    say(text, bad = false) { clearTimeout(noteTimer); $('note').textContent = text; $('note').classList.toggle('bad', bad); noteTimer = setTimeout(() => { $('note').textContent = ''; }, bad ? 7000 : 3000); },
    // Runs a button's work and shows any failure in words.
    try: (fn) => async (e) => { try { await fn(e); } catch (x) { P.say(x.message || 'That did not work.', true); } },
    button: (label, fn, props = {}) => el('button', { type: 'button', ...props, on: { click: P.try(fn) } }, ...[].concat(label)),
    copy: async (text, done = 'Copied.') => {
      await T.copyText(text); P.say(done);
    },
    // Two presses to delete, so nothing goes by accident.
    remover: (label, fn) => { let sure = 0; const b = P.button(icon('trash', 14), async () => { if (!sure) { b.append(' Sure?'); sure = setTimeout(() => { sure = 0; b.replaceChildren(icon('trash', 14)); }, 3000); return; } clearTimeout(sure); await fn(); }, { 'aria-label': `Delete ${label}`, title: 'Delete' }); return b; },
    empty: (text, ...more) => el('div', { className: 'empty' }, el('p', {}, text), ...more),
    when: (ms) => new Date(ms).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }),
    download: (blob, name) => { const a = el('a', { href: URL.createObjectURL(blob), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); },
  };
  const paint = () => document.documentElement.classList.toggle('dark', settings.theme === 'dark' || (settings.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches));

  async function render() {
    const [name, arg] = (decodeURIComponent(location.hash.slice(1)) || 'backpack').split('/'), v = views[name] ?? views.backpack, mine = ++turn;
    cleanup?.(); cleanup = null;
    $('title').textContent = v.title; $('back').hidden = !v.back; $('back').onclick = () => P.go(v.back);
    for (const b of $('nav').children) b.toggleAttribute('aria-current', b.dataset.view === name || b.dataset.view === v.back);
    const box = el('div');
    $('main').replaceChildren(box); $('main').scrollTop = 0;
    try { const end = await v.show(box, arg); if (mine === turn) cleanup = end ?? null; else end?.(); } catch (e) { box.replaceChildren(P.empty(e.message || 'This could not be opened.')); }
    if (mine === turn && !box.contains(document.activeElement)) (box.querySelector('[data-first]') ?? $('main')).focus();
  }
  document.addEventListener('DOMContentLoaded', async () => {
    $('back').append(icon('undo', 16)); $('back').className = $('close').className = 'bare'; $('close').append(icon('close', 16));
    const shut = () => (embedded ? tell({ type: 'panel-close' }) : window.close());
    $('close').onclick = shut;
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.defaultPrevented) shut(); });
    $('nav').append(...NAV.map(([view, label, i]) => el('button', { data: { view }, on: { click: () => P.go(view) } }, icon(i, 18), label)));
    settings = T.mergeSettings((await local.get('settings')).settings); paint();
    local.onChanged.addListener((c) => { if (c.settings) { settings = T.mergeSettings(c.settings.newValue); paint(); } });
    addEventListener('hashchange', render);
    await render(); tell({ type: 'panel-ready' }); document.body.dataset.ready = 'true';
  });
})();
