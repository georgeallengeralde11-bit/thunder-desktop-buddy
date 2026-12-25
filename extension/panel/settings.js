(() => {
  const T = globalThis.Thunder, P = T.panel, { el } = T;
  const GESTURES = { click: 'Click', double: 'Double-click', triple: 'Triple-click', right: 'Right-click', long: 'Press and hold', shift: 'Shift + click', alt: 'Alt + click' };

  P.view('settings', { title: 'Settings', async show(box) {
    const s = () => P.settings();
    const { progress } = await P.local.get('progress');
    const pick = (label, value, options, save, shut = () => null) => el('label', { className: 'set' }, label, el('select', { 'aria-label': label, on: { change: P.try((e) => save(e.target.value)) } },
      ...Object.entries(options).map(([v, text]) => el('option', { value: v, selected: v === String(value), disabled: !!shut(v) && v !== String(value) }, shut(v) ? `${text} (${shut(v).toLowerCase()})` : text))));
    const check = (label, key) => el('label', { className: 'check' }, el('input', { type: 'checkbox', checked: s()[key], data: { key }, on: { change: P.try(async (e) => { await P.save({ [key]: e.target.checked }); if (key === 'rememberScroll' && !e.target.checked) await P.local.remove('places'); }) } }), label);
    const slide = (label, value, min, max, step, show, save) => {
      const out = el('span', { className: 'soft' }, show(value));
      return el('label', { className: 'set' }, el('span', {}, label, ' ', out), el('input', { type: 'range', 'aria-label': label, min, max, step, value, on: { input: (e) => { out.textContent = show(+e.target.value); }, change: P.try((e) => save(+e.target.value)) } }));
    };
    const speaker = T.createSound(), hear = () => { speaker.configure({ ...s(), sound: true }); speaker.play('voice'); };
    const look = (k) => (v) => P.save({ look: { ...s().look, [k]: v } });
    const percent = (v) => `${Math.round(v * 100)}%`;
    const does = { none: 'Nothing', ...Object.fromEntries(T.ACTIONS.filter((a) => !['show-pet', 'command-center'].includes(a.id) || a.id === 'command-center').map((a) => [a.id, a.label])) };
    const about = el('p', { className: 'soft' }, T.PERSONALITIES[s().personality].about);
    const names = Object.fromEntries(await Promise.all((await (await fetch('../characters/index.json')).json()).filter((id) => T.isOpen(progress, 'character', id) || id === s().characterId).map(async (id) => [id, (await (await fetch(`../characters/${id}/pack.json`)).json()).name])));

    async function saveBackup() {
      const all = await P.local.get(null), pack = T.packBackup(all), parts = [JSON.stringify(pack).slice(0, -1), ',"shots":{'];
      let first = true;
      for (const i of Object.values(pack.data)) if (i?.kind === 'shot') { const got = await P.ask({ type: 'shot', id: i.id }); if (got?.ok) { parts.push(`${first ? '' : ','}${JSON.stringify(i.id)}:${JSON.stringify(got.data)}`); first = false; } }
      P.download(new Blob([...parts, '}}'], { type: 'application/json' }), T.backupName()); P.say('Backup saved to Downloads. Anyone with the file can read it.');
    }
    const found = el('div', { role: 'status' }), many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
    const file = el('input', { type: 'file', accept: '.json,application/json', hidden: true, 'aria-label': 'Backup file', on: { change: P.try(async () => {
      const picked = file.files[0]; file.value = ''; found.replaceChildren(); if (!picked) return; P.say('');
      const { data, shots, count, madeAt } = T.readBackup(await picked.text());
      const go = P.button('Bring it back', async () => {
        go.disabled = true;
        for (const [id, picture] of Object.entries(shots)) await P.ask({ type: 'restore-shot', id, data: picture });
        const r = await P.ask({ type: 'restore', data }); if (!r?.ok) throw new Error('The backup could not be brought back. Nothing was removed.');
        P.go('settings'); P.say('Welcome back! Everything from the backup is here.');
      }, { className: 'main' });
      found.replaceChildren(el('p', { style: 'margin-top:10px' }, el('strong', {}, `Backup from ${P.when(madeAt)}: `), `${many(count.notes, 'note')}, ${many(count.items, 'saved thing')}, ${many(count.shots, 'picture')} and ${count.people === 1 ? '1 person' : `${count.people} people`} on your team. They are added to what you have here. Settings come from the backup, and the higher rewards are kept.`), el('div', { className: 'line' }, go, P.button('Cancel', () => found.replaceChildren())));
      go.focus();
    }) } });

    box.append(
      el('h2', {}, 'Look'),
      pick('Buddy', s().characterId, names, (characterId) => P.save({ characterId })),
      el('div', { className: 'set' }, 'Hats, clothes and accessories', P.button('Open wardrobe', () => P.go('wardrobe'))),
      slide('Size', s().look.scale, 0.5, 1.5, 0.25, percent, look('scale')),
      slide('Visibility', s().look.opacity, 0.3, 1, 0.1, percent, look('opacity')),
      el('label', { className: 'check' }, el('input', { type: 'checkbox', checked: s().look.nightClothes, on: { change: P.try((e) => look('nightClothes')(e.target.checked)) } }), 'Wear pyjamas at night'),
      pick('Colours of menus', s().theme, { auto: 'Same as Chrome', light: 'Light', dark: 'Dark' }, (theme) => P.save({ theme })),
      el('h2', {}, 'Personality'),
      pick('Type', s().personality, Object.fromEntries(Object.entries(T.PERSONALITIES).map(([k, v]) => [k, v.label])), async (personality) => { await P.save({ personality }); about.textContent = T.PERSONALITIES[personality].about; }), about,
      pick('Random antics', s().frequency, { off: 'Never', calm: 'Seldom', normal: 'Normal', lively: 'Often' }, (frequency) => P.save({ frequency })),
      check('Stay in one place', 'quiet'), check('Say hello', 'greetings'), check('Cheer me on and ask me questions', 'chats'), check('Ask me to play sometimes', 'invites'), check('Announce the time every hour', 'bannerOn'), check('Show little ones for scheduled tasks', 'littles'), check('Tell me when a one-on-one is due', 'checkins'),
      el('h2', {}, 'Hover and sound'),
      pick('When I point at my buddy', s().hover, T.HOVERS, (hover) => P.save({ hover }), (v) => (T.isOpen(progress, 'hover', v) ? null : T.howTo(`hover:${v}`))), check('Show the name when I point', 'nameTag'),
      check('Make sounds', 'sound'), check('Sounds for random antics too', 'soloSound'),
      slide('Volume', s().volume, 0, 1, 0.1, percent, async (volume) => { await P.save({ volume }); hear(); }),
      P.button('Hear a sample', () => hear()),
      el('h2', {}, 'Gestures'),
      ...Object.entries(GESTURES).map(([k, label]) => pick(label, s().gestures[k], does, (v) => P.save({ gestures: { ...s().gestures, [k]: v } }))),
      pick('Touch sensitivity', s().sensitivity, { relaxed: 'Relaxed', normal: 'Normal', quick: 'Quick' }, (sensitivity) => P.save({ sensitivity })),
      pick('When put down', s().putDown, { stay: 'Stay there', fall: 'Fall and wander' }, (putDown) => P.save({ putDown })),
      check('Save text dropped on your buddy', 'dropText'), check('Save links dropped on your buddy', 'dropLink'),
      el('h2', {}, 'On web pages'),
      check('Show a menu when I select text', 'selectionBar'), check('Show how far I have read on long pages', 'progressBar'), check('Show where links lead before I click', 'linkPreview'), check('Remember where I stopped reading', 'rememberScroll'), check('Preview screenshots before downloading', 'shotPreview'),
      el('h2', {}, 'Backup'),
      el('p', { className: 'soft' }, 'Everything lives only in this Chrome. Removing your buddy, or clearing Chrome, removes it. A backup file keeps your notes, team, backpack, pictures, rewards and settings.'),
      el('div', { className: 'line wrap' }, P.button('Save a backup', saveBackup, { className: 'main' }), P.button('Bring back a backup', () => file.click())), file, found,
      el('h2', {}, 'Hidden on'),
      s().disabledSites.length ? el('ul', { className: 'items' }, ...s().disabledSites.map((site) => el('li', {}, el('span', { className: 'grow' }, site), P.button('Show again', async (e) => { await P.save({ disabledSites: s().disabledSites.filter((x) => x !== site) }); e.target.closest('li').remove(); })))) : el('p', { className: 'soft' }, 'No websites.'),
      el('h2', {}, 'Keyboard shortcuts'),
      ...(await chrome.commands.getAll()).filter((c) => c.name !== '_execute_action').map((c) => el('div', { className: 'set' }, c.description, el('strong', {}, c.shortcut || 'Not set'))),
      P.button('Change shortcuts', () => chrome.tabs.create({ url: 'chrome://extensions/shortcuts' })),
    );
    return () => speaker.close();
  } });
})();
