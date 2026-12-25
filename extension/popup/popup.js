const $ = (id) => document.getElementById(id);
(async () => {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  const settings = Thunder.mergeSettings((await chrome.storage.local.get('settings')).settings);
  const { progress } = await chrome.storage.local.get('progress');
  const site = /^(https?|file):/.test(tab?.url ?? '') ? new URL(tab.url).hostname : null;
  const ask = (type) => chrome.tabs.sendMessage(tab.id, { type }, { frameId: 0 }).catch(() => null);

  const load = async (path) => (await fetch(`../characters/${path}`)).json();
  const packs = Object.fromEntries(await Promise.all((await load('index.json')).filter((id) => Thunder.isOpen(progress, 'character', id) || id === settings.characterId).map(async (id) => [id, await load(`${id}/pack.json`)])));
  if (!packs[settings.characterId]) settings.characterId = 'thunder';
  for (const [id, pack] of Object.entries(packs)) {
    const label = document.createElement('label'), radio = document.createElement('input'), canvas = document.createElement('canvas');
    label.className = 'pick'; canvas.width = canvas.height = pack.frame;
    Object.assign(radio, { type: 'radio', name: 'character', value: id, checked: id === settings.characterId });
    radio.onchange = () => { settings.characterId = id; save(); };
    label.append(radio, canvas, pack.name); $('characters').append(label);
    const sheet = new Image(), f = pack.animations.sit.frames[0], s = pack.frame;
    sheet.onload = () => canvas.getContext('2d').drawImage(sheet, (f % pack.columns) * s, Math.floor(f / pack.columns) * s, s, s, 0, 0, s, s);
    sheet.src = `../characters/${id}/sheet.png`;
  }

  let focus = null;
  function showFocus() {
    const left = Thunder.pomodoro.left(focus, Date.now()), s = Math.ceil(left / 1000);
    $('focus-text').textContent = left ? `${focus?.pausedLeft ? 'Paused' : focus?.phase && focus.phase !== 'focus' ? 'Break' : 'Focusing'}: ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} left` : 'Focus timer';
    $('focus-buttons').hidden = !!left; $('focus-stop').hidden = !left;
  }
  const readFocus = async () => { ({ focus } = await chrome.storage.local.get('focus')); showFocus(); };
  for (const b of $('focus-buttons').children) b.onclick = async () => { await chrome.runtime.sendMessage({ type: 'focus-start', minutes: +b.dataset.minutes }); readFocus(); };
  $('focus-stop').onclick = async () => { await chrome.runtime.sendMessage({ type: 'focus-stop' }); readFocus(); };
  setInterval(showFocus, 500); readFocus();

  async function render() {
    const { name, about } = packs[settings.characterId];
    $('name').textContent = name; $('about').textContent = about; $('out-name').textContent = `${name} is out`;
    const status = tab && await ask('status');
    const here = !!status?.shown;
    $('where').textContent = here ? `${name} is on this page.`
      : !settings.enabled ? `${name} is at home.`
      : settings.disabledSites.includes(site) ? `${name} is hidden on this site.`
      : !status ? `Chrome does not let ${name} onto this page.` : `${name} is on the way.`;
    $('notes').disabled = $('time').disabled = !here;
    $('enabled').checked = settings.enabled; $('quiet').checked = settings.quiet; $('banner').checked = settings.bannerOn;
    $('site').checked = !settings.disabledSites.includes(site); $('site').disabled = !site;
    if (site) $('site-name').textContent = `Show on ${site}`;
  }
  const save = async () => { await chrome.storage.local.set({ settings }); await render(); setTimeout(render, 250); };
  $('enabled').onchange = (e) => { settings.enabled = e.target.checked; save(); };
  $('quiet').onchange = (e) => { settings.quiet = e.target.checked; save(); };
  $('banner').onchange = (e) => { settings.bannerOn = e.target.checked; save(); };
  $('site').onchange = (e) => { settings.disabledSites = settings.disabledSites.filter((s) => s !== site); if (!e.target.checked) settings.disabledSites.push(site); save(); };
  $('more').onclick = async () => { if (!await chrome.tabs.sendMessage(tab.id, { type: 'run', action: 'settings' }, { frameId: 0 }).catch(() => null)) await chrome.runtime.sendMessage({ type: 'open-window', view: 'settings' }); window.close(); };
  $('notes').onclick = async () => { await ask('toggle-notepad'); window.close(); };
  $('time').onclick = async () => { await ask('show-time'); window.close(); };
  render();
})();
