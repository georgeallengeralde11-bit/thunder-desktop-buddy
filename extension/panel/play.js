// Photo booth and rewards.
(() => {
  const T = globalThis.Thunder, P = T.panel, { el } = T;
  const sprite = async (id = P.settings().characterId) => { const pack = await T.loadPack((f) => chrome.runtime.getURL(`characters/${id}/${f}`)); return { pack, make: (canvas) => T.createSprite(canvas, pack) }; };

  // A small still of the buddy wearing something, for pickers.
  P.portrait = async (hat) => { const c = el('canvas'), { make } = await sprite(), s = make(c); s.draw({ animation: 'idle', time: 0, facing: 1, still: true, hat }); const out = el('canvas', { width: 60, height: 62 }); out.getContext('2d').drawImage(c, -12, -16); return out; };

  const SCENES = { Meadow: ['#aee3ff', '#8fd694', '#79c27f'], Sunset: ['#ffb38a', '#8a5a83', '#74496f'], Night: ['#2a2857', '#45417c', '#393569'], Snow: ['#cfe3f5', '#ffffff', '#e6eef8'], Studio: ['#fff0b8', '#ffd84a', '#f2c02c'], Clear: null };
  P.view('photo', { title: 'Photo booth', back: 'tools', async show(box) {
    const { pack, make } = await sprite(), small = el('canvas'), draw = make(small), photo = el('canvas', { className: 'shot', style: 'cursor:default;width:260px;margin:0 auto;image-rendering:pixelated;border-width:4px', role: 'img', 'aria-label': `Photo of ${pack.name}` });
    let scene = 'Meadow', pose = 'idle', hat = P.settings().look.hat, night = false;
    const W = 96, H = 96, K = 8;
    const paint = () => {
      const g = photo.getContext('2d'), c = SCENES[scene], full = (x, y, w, h, k) => { g.fillStyle = k; g.fillRect(x * K, y * K, w * K, h * K); };
      photo.width = W * K; photo.height = H * K; g.imageSmoothingEnabled = false;
      if (c) { full(0, 0, W, H, c[0]); full(0, 76, W, 20, c[1]); for (let i = 0; i < 14; i++) full((i * 37) % W, 79 + (i * 11) % 15, 3, 1, c[2]);
        if (scene === 'Night') for (let i = 0; i < 22; i++) full((i * 41) % W, (i * 23) % 60, 1, 1, '#fff6d8'); if (scene === 'Sunset') { full(66, 18, 14, 14, '#ffe08a'); full(64, 20, 18, 10, '#ffe08a'); } if (scene === 'Snow') for (let i = 0; i < 26; i++) full((i * 29) % W, (i * 17) % 74, 2, 2, '#ffffff'); }
      draw.draw({ animation: pose, time: pose === 'celebrate' ? 700 : 0, facing: 1, frame: 0, still: pose !== 'celebrate', night, hat, text: '' });
      g.drawImage(small, 0, 0, small.width, small.height, 6 * K, 8 * K, small.width * K, small.height * K);
    };
    const pick = (label, value, options, save) => el('label', { className: 'set' }, label, el('select', { 'aria-label': label, on: { change: (e) => { save(e.target.value); paint(); } } }, ...Object.entries(options).map(([v, t]) => el('option', { value: v, selected: v === value }, t))));
    const file = () => new Promise((done) => photo.toBlob(done, 'image/png'));
    const taken = () => P.ask({ type: 'award', kind: 'photo' });
    const { progress } = await P.local.get('progress');
    paint();
    box.append(photo, pick('Pose', pose, { idle: 'Standing', sit: 'Sitting', dance: 'Dancing', celebrate: 'Celebrating', sleep: 'Sleeping', read: 'Reading', coffee: 'Coffee break', yawn: 'Yawning', think: 'Writing' }, (v) => { pose = v; }), pick('Background', scene, Object.fromEntries(Object.keys(SCENES).map((k) => [k, k])), (v) => { scene = v; }), pick('Wearing', hat, P.wardrobe(progress), (v) => { hat = v; }),
      el('label', { className: 'check' }, el('input', { type: 'checkbox', on: { change: (e) => { night = e.target.checked; paint(); } } }), 'Pyjamas'),
      el('div', { className: 'line' }, P.button('Save photo', async () => { P.download(await file(), `${pack.name} photo.png`); taken(); P.say('Photo saved.'); }, { className: 'main' }), P.button('Copy photo', async () => { await navigator.clipboard.write([new ClipboardItem({ 'image/png': await file() })]); taken(); P.say('Photo copied.'); })));
  } });

  // What may be worn now: free things, earned things, and whatever is already on.
  P.wardrobe = (progress) => { const open = T.unlocked(progress); return Object.fromEntries(Object.entries(T.HATS).filter(([id, h]) => h.free || open.includes(id) || id === P.settings().look.hat).map(([id, h]) => [id, h.label])); };

  P.view('achievements', { title: 'Achievements', back: 'tools', async show(box) {
    const { progress: p = { xp: 0, counts: {}, done: [], finds: {} } } = await P.local.get('progress'), level = T.level(p.xp), from = T.levelStart(level), to = T.levelStart(level + 1);
    const portraits = await Promise.all(T.ACHIEVEMENTS.map((a) => (a.gift ? P.portrait(a.gift) : null)));
    box.append(el('h2', {}, `Level ${level}`), el('div', { className: 'bar', role: 'progressbar', 'aria-label': 'Progress to the next level', 'aria-valuemin': from, 'aria-valuemax': to, 'aria-valuenow': p.xp }, el('i', { style: `width:${((p.xp - from) / (to - from)) * 100}%` })), el('p', { className: 'soft' }, `${to - p.xp} points to level ${level + 1}. Focus sessions give the most.`),
      p.since ? el('p', { className: 'soft' }, `Friends since ${new Date(p.since).toLocaleDateString([], { dateStyle: 'long' })}. Pats: ${p.counts.pet ?? 0}. Focus sessions: ${p.counts.focus ?? 0}. Things saved: ${p.counts.save ?? 0}.`) : null,
      el('ul', { className: 'items' }, ...T.ACHIEVEMENTS.map((a, i) => { const done = p.done.includes(a.id), n = Math.min(p.counts[a.need[0]] ?? 0, a.need[1]); if (portraits[i]) { portraits[i].style.cssText = `flex:none;width:60px;image-rendering:pixelated;${done ? '' : 'filter:grayscale(1) opacity(.45)'}`; } return el('li', { data: { id: a.id, done } }, portraits[i], el('div', { className: 'grow' }, el('strong', {}, a.label), el('span', { className: 'soft' }, a.about), el('span', {}, done ? `Done${a.gift ? `. You can wear the ${T.HATS[a.gift].label.toLowerCase()}.` : ''}` : `${n} of ${a.need[1]}`)), done && a.gift ? P.button(P.settings().look.hat === a.gift ? 'Wearing' : 'Wear', async (e) => { await P.save({ look: { ...P.settings().look, hat: a.gift } }); e.target.textContent = 'Wearing'; }) : null); })),
      el('h2', {}, `Found things, ${Object.keys(p.finds).length} of ${T.FINDS.length}`), Object.keys(p.finds).length ? el('p', {}, Object.entries(p.finds).map(([k, n]) => (n > 1 ? `${k} ×${n}` : k)).join(', ')) : el('p', { className: 'soft' }, 'Your buddy brings something back after a focus session, and now and then in between.'));
  } });
})();
