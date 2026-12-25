// Draws one frame of a character pack, plus the effects every character shares.
(() => {
  const T = (globalThis.Thunder ??= {});
  const W = 84, H = 78, BELOW = 34, LINE = '#221f3d';
  const LEFT = (W - 48) / 2, TOP = H - 48;
  const FONT = {
    0: '01110100011001110101110011000101110', 1: '00100011000010000100001000010001110',
    2: '01110100010000100010001000100011111', 3: '11111000100010000010000011000101110',
    4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110',
    6: '00110010001000011110100011000101110', 7: '11111000010001000100010000100001000',
    8: '01110100011000101110100011000101110', 9: '01110100011000101111000010001001100',
    A: '01110100011000111111100011000110001', P: '11110100011000111110100001000010000',
    M: '10001110111010110101100011000110001', ':': '00000001000010000000001000010000000',
  };
  const SHAPES = {
    heart: ['.#.#.', '#####', '#####', '.###.', '..#..'],
    z: ['######', '....#.', '..##..', '.#....', '######'],
    spark: ['..#', '.#.', '###', '.#.', '#..'],
    bulb: ['.#####.', '#######', '#######', '#######', '.#####.', '..###..'],
  };

  T.loadPack = async (url) => {
    const sheet = (file) => fetch(url(file)).then((r) => r.blob()).then(createImageBitmap);
    const [pack, day, night] = await Promise.all([fetch(url('pack.json')).then((r) => r.json()), sheet('sheet.png'), sheet('night.png')]);
    return { ...pack, day, night };
  };

  T.drawPlane = (canvas) => {
    canvas.width = 17; canvas.height = 13;
    const g = canvas.getContext('2d'), colours = { '#': LINE, w: '#ffffff', s: '#c5cbe6' };
    ['..............###', '...........###w#.', '........###www#..', '.....###wwww##...', '..###wwwww##w#...', '##wwwwwww#sww#...', '.###wwww#ssw#....', '....####sss#.....', '.......#s#s#.....', '.......#s###.....', '.......##........', '.......#.........', '.................']
      .forEach((row, y) => [...row].forEach((c, x) => { if (colours[c]) { g.fillStyle = colours[c]; g.fillRect(x, y, 1, 1); } }));
  };

  T.createSprite = (canvas, pack) => {
    canvas.width = W; canvas.height = H + BELOW;
    const g = canvas.getContext('2d');
    g.imageSmoothingEnabled = false;
    const dot = (x, y, w, h, colour) => { g.fillStyle = colour; g.fillRect(Math.round(x), Math.round(y), w, h); };
    const shape = (name, x, y, colour) => SHAPES[name].forEach((row, j) => [...row].forEach((c, i) => c === '#' && dot(x + i, y + j, 1, 1, colour)));
    const outlined = (name, x, y, colour) => {
      for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) shape(name, x + i, y + j, LINE);
      shape(name, x, y, colour);
    };
    const cloud = (x, y, colour) => {
      for (const [c, o] of [[LINE, 1], [colour, 0]]) {
        dot(x - o, y + 3 - o, 20 + 2 * o, 6 + 2 * o, c); dot(x + 3 - o, y - o, 7 + 2 * o, 8 + 2 * o, c); dot(x + 10 - o, y + 1 - o, 6 + 2 * o, 7 + 2 * o, c);
      }
    };

    const write = (text, x, y) => [...text].forEach((c, n) => [...(FONT[c] ?? '')].forEach((bit, k) => bit === '1' && dot(x + n * 6 + (k % 5), y + Math.floor(k / 5), 1, 1, LINE)));

    const effects = {
      sleep(t) { for (let i = 0; i < 3; i++) { const p = (t / 2600 + i / 3) % 1; g.globalAlpha = Math.min(1, 2 - 2 * p); outlined('z', 54 + p * 14, 56 - p * 30, '#cfe3ff'); } g.globalAlpha = 1; },
      pet(t) { for (let i = 0; i < 3; i++) { const p = (t / 1400 + i / 3) % 1; outlined('heart', 14 + i * 24, 34 - p * 24, '#ff7d9c'); } },
      alarm() { for (const [x, h] of [[33, 6], [41, 8], [49, 6]]) { dot(x - 1, 13, 4, h + 5, LINE); dot(x, 14, 2, h, '#ff7d5c'); dot(x, 15 + h, 2, 2, '#ff7d5c'); } },
      spark(t) { for (let i = 0; i < 4; i++) if (Math.floor(t / 110 + i) % 3) outlined('spark', 6 + (i * 13) % 26, 36 + (i * 11) % 30, '#ffd84a'); },
      rain(t) { cloud(32, 16, '#b9c0dc'); for (let i = 0; i < 4; i++) dot(35 + i * 4, 27 + ((t / 45 + i * 5) % 11), 1, 3, '#4aa8ff'); },
      think(t) {
        dot(40, 28, 3, 3, LINE); dot(41, 29, 1, 1, '#fff'); cloud(32, 15, '#fff');
        for (let i = 0; i < 3; i++) dot(36 + i * 5, 19 - (Math.floor(t / 220) % 3 === i ? 2 : 0), 2, 2, LINE);
      },
      coffee(t) { for (let i = 0; i < 3; i++) { const p = (t / 1500 + i / 3) % 1; g.globalAlpha = 0.9 - 0.8 * p; dot(37 + i * 4 + Math.round(Math.sin(p * 7 + i)), 24 - p * 12, 2, 3, '#9aa6c8'); } g.globalAlpha = 1; },
      celebrate(t) {
        const colours = ['#ff7d9c', '#ffd84a', '#6fd08c', '#7fb4ff', '#b48cff'];
        for (let i = 0; i < 26; i++) { const p = (t / 1700 + (i * 0.37) % 1) % 1; dot((i * 29) % 82 + Math.sin(p * 9 + i) * 2, p * 76, 2, i % 2 ? 3 : 2, colours[i % 5]); }
      },
      read(t, text) {
        const w = text.length * 6 + 5, x = Math.round((W - w) / 2);
        dot(x - 1, 14, w + 2, 13, LINE); dot(x, 15, w, 11, '#fff6d8'); write(text, x + 3, 17);
      },
      idea(t) {
        outlined('bulb', 39, 17, '#ffe46b'); dot(40, 23, 5, 3, '#8b90b3');
        if (Math.floor(t / 200) % 2) { dot(42, 11, 1, 3, '#f2a32c'); dot(33, 19, 3, 1, '#f2a32c'); dot(49, 19, 3, 1, '#f2a32c'); }
      },
      banner(t, text) {
        const w = text.length * 6 + 9, x0 = Math.round((W - w) / 2), y0 = 8;
        for (const x of [26, 56]) dot(x, y0 + 8, 2, 38, '#a86b3c');
        const wave = (x) => Math.round(Math.sin(x / 7 + t / 170));
        for (let x = 0; x < w; x++) {
          const y = y0 + wave(x), edge = x === 0 || x === w - 1;
          dot(x0 + x, y, 1, 17, LINE);
          if (!edge) { dot(x0 + x, y + 1, 1, 15, '#fff6d8'); dot(x0 + x, y + 2, 1, 1, '#f2a32c'); dot(x0 + x, y + 14, 1, 1, '#f2a32c'); }
        }
        [...text].forEach((c, n) => [...(FONT[c] ?? '')].forEach((bit, k) => {
          const x = 5 + n * 6 + (k % 5);
          if (bit === '1') dot(x0 + x, y0 + 5 + wave(x) + Math.floor(k / 5), 1, 1, LINE);
        }));
      },
    };

    // Drawn in front of the character and turned with it. x grows the way it faces.
    const props = {
      cup(t) {
        const push = Math.min(3, Math.floor(t / 320)) * 3, fell = Math.max(0, t - 1150);
        const x = 55 + push + Math.min(6, fell / 60), y = 70 + (fell / 1000) ** 2 * 90;
        if (y > H + BELOW) return;
        dot(x - 1, y - 1, 9, 9, LINE); dot(x + 8, y + 1, 3, 5, LINE); dot(x + 8, y + 3, 1, 1, '#8ec5ff');
        dot(x, y, 7, 7, '#8ec5ff'); dot(x, y, 7, 1, '#6b3f2a'); dot(x, y + 5, 7, 2, '#5b93d6');
        if (fell > 60) for (const i of [0, 1, 2]) dot(x + i * 3, y - 4 - i % 2 * 3, 2, 2, '#6b3f2a');
      },
      fly(t) {
        if (t > 1750) return;
        const caught = t > 1500, fx = caught ? 66 : 64 + Math.sin(t / 130) * 7, fy = caught ? 32 : 32 + Math.cos(t / 90) * 5;
        const back = caught ? Math.max(0, (t - 1600) / 150) : 0, [mx, my] = [43, 55];
        const x = fx + (mx - fx) * back, y = fy + (my - fy) * back;
        if (caught) for (const [w, c] of [[4, LINE], [2, '#f58fa8']]) for (let i = 0; i <= 40; i++) dot(mx + (x - mx) * i / 40 - w / 2 + 1, my + (y - my) * i / 40 - w / 2 + 1, w, w, c);
        const up = Math.floor(t / 60) % 2;
        dot(x - 3, y - 2 - up, 2, 2, '#dcecff'); dot(x + 2, y - 2 - up, 2, 2, '#dcecff'); dot(x - 1, y - 1, 3, 3, LINE);
      },
    };

    // still: hold one frame, for people who ask for reduced motion.
    return { width: W, height: H + BELOW, feet: H, draw({ animation, time, facing, frame, text, still, night, cloud: resting, hat = 'none' }) {
      const { frames, ms, once } = pack.animations[animation];
      const f = frames[frame ?? (still ? 0 : once ? Math.min(Math.floor(time / ms), frames.length - 1) : Math.floor(time / ms) % frames.length)];
      g.clearRect(0, 0, W, H + BELOW);
      const t = still ? 600 : time;
      if (resting) for (const [c, o] of [[LINE, 1], ['#ffffff', 0]]) {
        const y = H - 3 + Math.round(Math.sin(t / 700));
        for (const [x, dy, w, h] of [[18, 1, 48, 6], [22, -2, 11, 5], [51, -2, 10, 5], [24, 5, 14, 5], [42, 5, 18, 5]]) dot(x - o, y + dy - o, w + 2 * o, h + 2 * o, c);
      }
      if (animation === 'banner') effects.banner(t, text);
      g.save();
      if (facing < 0) { g.translate(W, 0); g.scale(-1, 1); }
      const wearing = hat !== 'none' && pack.hats?.[f];       // a hat replaces the night cap
      g.drawImage(night && !wearing ? pack.night : pack.day, (f % pack.columns) * 48, Math.floor(f / pack.columns) * 48, 48, 48, LEFT, TOP, 48, 48);
      if (wearing) T.drawHat(dot, hat, [LEFT + wearing[0], TOP + wearing[1]], LINE);
      if (animation === 'signature') props[pack.signature]?.(t);
      g.restore();
      const effect = animation === 'signature' || animation === 'startled' ? pack[animation] : animation;
      if (effect !== 'banner') effects[effect]?.(t, text);
    } };
  };
})();
