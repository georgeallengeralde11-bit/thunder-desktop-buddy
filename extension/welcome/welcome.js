// The first page after installing. The buddy lives on it for real: the same scripts as on any web page.
(async () => {
  const $ = (id) => document.getElementById(id), read = async (path) => (await fetch(path)).json();
  for (const file of chrome.runtime.getManifest().content_scripts[0].js) {
    await new Promise((done, bad) => { const s = document.createElement('script'); s.src = `../${file}`; s.onload = done; s.onerror = bad; document.head.append(s); });
  }
  const T = globalThis.Thunder, settings = async () => T.mergeSettings((await chrome.storage.local.get('settings')).settings);
  const key = (await chrome.commands.getAll()).find((c) => c.name === 'toggle-pet')?.shortcut;
  if (key) $('key').textContent = key; else $('key').parentElement.lastChild.remove();

  const mine = (await settings()).characterId, hidden = 'nova';           // somebody to meet later
  for (const id of (await read('../characters/index.json')).filter((x) => x !== hidden || x === mine)) {
    const pack = await read(`../characters/${id}/pack.json`), radio = T.el('input', { type: 'radio', name: 'friend', value: id, checked: id === mine }), canvas = T.el('canvas', { width: pack.frame, height: pack.frame });
    if (id === mine) $('name').textContent = pack.name;
    radio.onchange = async () => { await chrome.storage.local.set({ settings: { ...await settings(), characterId: id } }); $('name').textContent = pack.name; };
    $('friends').append(T.el('label', { className: 'pick', title: pack.about }, radio, canvas, pack.name));
    const sheet = new Image(), f = pack.animations.sit.frames[0];
    sheet.onload = () => canvas.getContext('2d').drawImage(sheet, (f % pack.columns) * pack.frame, Math.floor(f / pack.columns) * pack.frame, pack.frame, pack.frame, 0, 0, pack.frame, pack.frame);
    sheet.src = `../characters/${id}/sheet.png`;
  }

  // Ticks each thing off as it is tried.
  const left = new Set([...$('steps').children].map((li) => li.dataset.step));
  const tick = (step) => { if (!left.delete(step)) return; $('steps').querySelector(`[data-step=${step}]`).classList.add('on'); if (!left.size) { $('done').textContent = 'That is all you need! Open any web page and I will be there.'; T.buddy.send('celebrate'); } };
  const watch = setInterval(() => {
    const now = T.buddy?.look(); if (!now) return;
    if (now.menu) tick(T.buddy.root.querySelector('.menu:not(.bye)')?.dataset.name === 'pet-menu' ? 'right' : 'click');
    if (now.doing === 'dangle' || now.pin) tick('drag'); if (now.doing === 'pet') tick('pet');
    if (!left.size) clearInterval(watch);
  }, 150);
  document.body.dataset.ready = 'true';
})();
