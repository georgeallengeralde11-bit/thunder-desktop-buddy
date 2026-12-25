// Photo booth.
(() => {
  const T = globalThis.Thunder, P = T.panel, { el } = T;
  const sprite = P.sprite = async (id = P.settings().characterId) => { const pack = await T.loadPack((f) => chrome.runtime.getURL(`characters/${id}/${f}`)); return { pack, make: (canvas) => T.createSprite(canvas, pack) }; };


  const SCENES = { Meadow: ['#aee3ff', '#8fd694', '#79c27f'], Sunset: ['#ffb38a', '#8a5a83', '#74496f'], Night: ['#2a2857', '#45417c', '#393569'], Snow: ['#cfe3f5', '#ffffff', '#e6eef8'], Studio: ['#fff0b8', '#ffd84a', '#f2c02c'], Beach: ['#9fdcff', '#ffe2a0', '#f0c878'], Space: ['#1d1a45', '#8f8bb8', '#6f6b9c'], Castle: ['#c9d8ff', '#8fce8a', '#74b872'], Candyland: ['#ffd9ea', '#fff3f8', '#ffb3d1'], Clear: null };
  P.view('photo', { title: 'Photo booth', back: 'tools', async show(box) {
    const progress = await P.ask({ type: 'rewards' }), { pack, make } = await sprite(), small = el('canvas'), draw = make(small), photo = el('canvas', { className: 'shot', style: 'cursor:default;width:260px;margin:0 auto;image-rendering:pixelated;border-width:4px', role: 'img', 'aria-label': `Photo of ${pack.name}` });
    let scene = 'Meadow', pose = 'idle', night = false;
    const W = 96, H = 96, K = 8;
    const paint = () => {
      const g = photo.getContext('2d'), c = SCENES[scene], full = (x, y, w, h, k) => { g.fillStyle = k; g.fillRect(x * K, y * K, w * K, h * K); };
      photo.width = W * K; photo.height = H * K; g.imageSmoothingEnabled = false;
      if (c) { full(0, 0, W, H, c[0]); full(0, 76, W, 20, c[1]); for (let i = 0; i < 14; i++) full((i * 37) % W, 79 + (i * 11) % 15, 3, 1, c[2]);
        if (scene === 'Night') for (let i = 0; i < 22; i++) full((i * 41) % W, (i * 23) % 60, 1, 1, '#fff6d8'); if (scene === 'Sunset') { full(66, 18, 14, 14, '#ffe08a'); full(64, 20, 18, 10, '#ffe08a'); } if (scene === 'Snow') for (let i = 0; i < 26; i++) full((i * 29) % W, (i * 17) % 74, 2, 2, '#ffffff');
        if (scene === 'Beach') { full(74, 8, 11, 11, '#fff0a0'); full(72, 10, 15, 7, '#fff0a0'); full(0, 60, W, 16, '#4aa8e0'); for (let i = 0; i < 12; i++) full((i * 23) % W, 62 + (i * 5) % 12, 5, 1, '#a9e0ff'); full(12, 36, 2, 42, '#e8505f'); for (let i = 0; i < 6; i++) full(13 - 2 - i * 2, 30 + i, 5 + i * 4, 1, i % 2 ? '#ffffff' : '#e8505f'); }
        if (scene === 'Space') { for (let i = 0; i < 40; i++) full((i * 41) % W, (i * 23) % 74, 1, 1, i % 4 ? '#fff6d8' : '#8ce6ff'); full(70, 12, 14, 14, '#ff9d7a'); full(72, 10, 10, 18, '#ff9d7a'); full(64, 18, 26, 2, '#ffd9a0'); for (const [x, y, w] of [[10, 80, 9], [40, 86, 12], [72, 81, 10]]) full(x, y, w, 2, '#5d5988'); }
        if (scene === 'Castle') { for (const [x, y, w] of [[4, 34, 14], [78, 34, 14], [18, 48, 60]]) { full(x, y, w, 76 - y, '#a9a7c9'); for (let i = 0; i < w; i += 4) full(x + i, y - 3, 2, 3, '#a9a7c9'); } for (const x of [11, 85]) { full(x, 18, 1, 13, '#5b5f84'); full(x + 1, 18, 7, 4, '#e8505f'); } for (const [x, y] of [[9, 44], [83, 44], [26, 56], [68, 56]]) full(x, y, 3, 6, '#3a3f73'); }
        if (scene === 'Candyland') { for (const [x, y, k] of [[8, 34, '#ff7fae'], [76, 28, '#7cc4f4'], [88, 46, '#b48cff']]) { full(x + 4, y + 8, 2, 76 - y - 8, '#ffffff'); full(x, y + 1, 10, 8, k); full(x + 1, y, 8, 10, k); full(x + 3, y + 3, 4, 1, '#ffffff'); full(x + 3, y + 3, 1, 4, '#ffffff'); full(x + 3, y + 6, 3, 1, '#ffffff'); } for (let i = 0; i < 16; i++) full((i * 31) % W, 80 + (i * 7) % 14, 3, 1, ['#ff7fae', '#7cc4f4', '#ffd84a'][i % 3]); } }
      draw.draw({ animation: pose, time: pose === 'celebrate' ? 700 : 0, facing: 1, frame: 0, still: pose !== 'celebrate', night, look: P.settings().look, text: '' });
      g.drawImage(small, 0, 0, small.width, small.height, 6 * K, 8 * K, small.width * K, small.height * K);
    };
    const pick = (label, value, options, save, shut = () => false) => el('label', { className: 'set' }, label, el('select', { 'aria-label': label, on: { change: (e) => { save(e.target.value); paint(); } } }, ...Object.entries(options).map(([v, t]) => el('option', { value: v, selected: v === value, disabled: shut(v) }, shut(v) ? `${t} (${T.howTo(`scene:${v}`).toLowerCase()})` : t))));
    const file = () => new Promise((done) => photo.toBlob(done, 'image/png'));
    const taken = () => P.ask({ type: 'award', kind: 'photo' });
    paint();
    box.append(photo, pick('Pose', pose, { idle: 'Standing', sit: 'Sitting', dance: 'Dancing', celebrate: 'Celebrating', sleep: 'Sleeping', read: 'Reading', coffee: 'Coffee break', yawn: 'Yawning', think: 'Writing', wave: 'Waving', giggle: 'Giggling', shy: 'Shy', sing: 'Singing', ball: 'Playing ball', clap: 'Clapping', dizzy: 'Dizzy' }, (v) => { pose = v; }), pick('Background', scene, Object.fromEntries(Object.keys(SCENES).map((k) => [k, k])), (v) => { scene = v; }, (v) => !T.isOpen(progress, 'scene', v)), P.button('Change outfit', () => P.go('wardrobe')),
      el('label', { className: 'check' }, el('input', { type: 'checkbox', on: { change: (e) => { night = e.target.checked; paint(); } } }), 'Pyjamas'),
      el('div', { className: 'line' }, P.button('Save photo', async () => { P.download(await file(), `${pack.name} photo.png`); taken(); P.say('Photo saved.'); }, { className: 'main' }), P.button('Copy photo', async () => { await navigator.clipboard.write([new ClipboardItem({ 'image/png': await file() })]); taken(); P.say('Photo copied.'); })));
  } });
})();
