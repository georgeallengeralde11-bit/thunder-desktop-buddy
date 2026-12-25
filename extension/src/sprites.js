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
    const [pack, day, night, bare, fit] = await Promise.all([fetch(url('pack.json')).then((r) => r.json()), sheet('sheet.png'), sheet('night.png'), sheet('bare.png'), sheet('fit.png')]);
    return { ...pack, day, night, bare, layers: fit };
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

    const disc = (x, y, r, colour) => { for (let j = -Math.floor(r); j <= r; j++) { const w = Math.floor(Math.sqrt(r * r - j * j + 0.5)); dot(x - w, y + j, 2 * w + 1, 1, colour); } };
    const flake = (x, y, big) => { if (big) { for (const [i, j, w, h] of [[-3, -1, 7, 3], [-1, -3, 3, 7], [-2, -2, 5, 5]]) dot(x + i, y + j, w, h, LINE); dot(x - 2, y, 5, 1, '#fff'); dot(x, y - 2, 1, 5, '#fff'); dot(x - 1, y - 1, 3, 3, '#dff1ff'); } else { dot(x - 1, y, 3, 1, '#6fa8e6'); dot(x, y - 1, 1, 3, '#6fa8e6'); dot(x, y, 1, 1, '#fff'); } };

    const LEAF = ['......r......', '.....rrr.....', '.r...ryr...r.', '.rrr.ryr.rrr.', '..rrrryrrrr..', 'r..rrryrrr..r', 'rrryrryrryrrr', '.rrryryryrrr.', '...rryyyrr...', '..rrrryrrrr..', '......y......', '......y......'];

    const note = (x, y, two, colour) => { for (const [o, c] of [[1, LINE], [0, colour]]) { dot(x - o, y + 5 - o, 3 + 2 * o, 2 + 2 * o, c); dot(x + 2 - o, y - o, 1 + 2 * o, 6 + 2 * o, c); if (two) { dot(x + 2 - o, y - o, 6 + 2 * o, 2 + 2 * o, c); dot(x + 7 - o, y - o, 1 + 2 * o, 5 + 2 * o, c); dot(x + 5 - o, y + 4 - o, 3 + 2 * o, 2 + 2 * o, c); } else dot(x + 3 - o, y + 1 - o, 2 + 2 * o, 1 + 2 * o, c); } };
    const COLOURS = ['#ff7d9c', '#ffd84a', '#6fd08c', '#7fb4ff', '#b48cff'];
    Object.assign(effects, {
      wave(t) { const n = Math.floor(t / 190) % 2; for (const [x, y] of [[66, 38], [70, 46]]) dot(x + n * 2, y, 2, 4, '#7fb4ff'); },
      giggle(t) { for (let i = 0; i < 4; i++) if ((Math.floor(t / 130) + i) % 2) dot([16, 20, 62, 66][i], [44, 36, 36, 44][i], 3, 2, '#f2a32c'); },
      sing(t) { for (let i = 0; i < 3; i++) { const p = (t / 2100 + i / 3) % 1; g.globalAlpha = Math.min(1, 3 - 3 * p); note(Math.round(58 + i * 3 + Math.sin(p * 8 + i) * 5 - (i === 1 ? 46 : 0)), Math.round(40 - p * 32), i === 2, COLOURS[(i * 2) % 5]); } g.globalAlpha = 1; },
      sneeze(t) { const p = (t - 780) / 520; if (p < 0 || p > 1) return; g.globalAlpha = 1 - p; for (let i = 0; i < 9; i++) disc(Math.round(42 + (i - 4) * (3 + p * 7)), Math.round(64 + ((i * 5) % 7) - 3), 2 + (i % 2), i % 3 ? '#dfeaff' : '#9cc4ee'); g.globalAlpha = 1; },
      exercise(t) { for (let i = 0; i < 4; i++) { const p = (t / 540 + i / 4) % 1; dot([20, 64, 16, 68][i] + (i % 2 ? 1 : -1) * p * 5, 44 + i * 2 - Math.sin(p * 3) * 6, 2, 3, '#7cc4f4'); } },
      shy(t) { const p = (t / 1500) % 1; outlined('heart', 58, 32 - p * 14, '#ff7d9c'); },
      dizzy(t) { for (let i = 0; i < 4; i++) { const a = t / 260 + i * Math.PI / 2; outlined('spark', Math.round(41 + Math.cos(a) * 19), Math.round(31 + Math.sin(a) * 5), COLOURS[[1, 0, 3, 2][i]]); } },
      clap(t) { if (Math.floor(t / 140) % 2 === 0) for (const [x, y] of [[29, 58], [53, 58], [34, 52], [48, 52]]) dot(x, y, 2, 2, '#ffd84a'); },
      juggle() {},
      magic(t) {
        dot(59, 52, 4, 15, LINE); dot(60, 53, 2, 13, '#a8744a'); outlined('spark', 60, 47, '#ffd84a');
        const p = (t - 500) / 1700; if (p < 0 || p > 1) return;
        for (let i = 0; i < 9; i++) { const a = i * 0.7 + p * 2, r = 5 + p * 19; g.globalAlpha = Math.min(1, 2 - 2 * p); outlined(i % 3 ? 'spark' : 'heart', Math.round(60 + Math.cos(a) * r), Math.round(42 + Math.sin(a) * r), COLOURS[i % 5]); } g.globalAlpha = 1;
      },
      spin(t) { for (let i = 0; i < 3; i++) for (let k = 0; k < 9; k++) { const a = t / 110 + i * 2.1 + k * 0.13; g.globalAlpha = (k + 1) / 10; dot(41 + Math.cos(a) * (24 - i * 3), 48 + i * 11 + Math.sin(a) * 4, 2, 2, COLOURS[i + 1]); } g.globalAlpha = 1; },
      sulk(t) { const y = 12 + Math.round(Math.sin(t / 500)); cloud(32, y, '#8f95b8'); for (let i = 0; i < 3; i++) dot(35 + i * 5, y + 11 + (Math.floor(t / 260 + i) % 3) * 2, 2, 3, '#8f95b8'); },
      hearts(t) { for (let i = 0; i < 4; i++) { const p = (t / 1900 + i / 4) % 1; g.globalAlpha = Math.min(1, 3 - 3 * p); outlined('heart', [8, 66, 14, 62][i] + Math.round(Math.sin(p * 7 + i) * 3), Math.round(66 - p * 48), COLOURS[[0, 4, 3, 0][i]]); } g.globalAlpha = 1; },
      bubbles(t) { for (let i = 0; i < 7; i++) { const p = (t / 2300 + i * 0.29) % 1, r = 2 + (i % 3), x = 8 + (i * 31) % 68 + Math.round(Math.sin(p * 6 + i) * 3), y = Math.round(74 - p * 60); g.globalAlpha = 0.45; disc(x, y, r, '#a9e4ff'); g.globalAlpha = 1; for (let a = 0; a < 20; a++) dot(x + Math.cos(a / 3.18) * r, y + Math.sin(a / 3.18) * r, 1, 1, '#5b8fd0'); dot(x - 1, y - 1, 1, 1, '#fff'); } },
      sparkle(t) { for (let i = 0; i < 6; i++) { const p = (t / 900 + i * 0.37) % 1, s = p < 0.25 || p > 0.75 ? 0 : 1, x = 10 + (i * 41) % 64, y = 28 + (i * 23) % 42; for (const [o, c] of [[1, LINE], [0, '#fff3a8']]) { if (o && !s) continue; dot(x - s - o, y - o, 1 + 2 * s + 2 * o, 1 + 2 * o, c); dot(x - o, y - s - o, 1 + 2 * o, 1 + 2 * s + 2 * o, c); } } },
    });

    // Drawn in front of the character and turned with it. x grows the way it faces.
    const props = {
      // top: where the head, or the hat on it, ends.
      ball(t, top) {
        const p = (t % 500) / 500, y = Math.round(top - 6 - 4 * p * (1 - p) * 15), x = 42 + Math.round(Math.sin(t / 700) * 2), turn = Math.floor(t / 125) % 4;
        disc(x, y, 6, LINE); disc(x, y, 5, '#ff7d5c');
        const [i, j] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][turn]; dot(x - 5, y, 11, 1, '#fff6d8'); dot(x, y - 5, 1, 11, '#fff6d8'); dot(x + i * 2 - 1, y + j * 2 - 1, 2, 2, '#ffffff');
      },
      juggle(t, top) {
        for (let i = 0; i < 3; i++) { const p = (t / 1200 + i / 3) % 1, back = p > 0.5, q = back ? (p - 0.5) * 2 : p * 2, x = Math.round(back ? 58 - q * 32 : 26 + q * 32), y = Math.round(58 - 4 * q * (1 - q) * Math.max(26, 66 - top)); disc(x, y, 4, LINE); disc(x, y, 3, COLOURS[i]); dot(x - 1, y - 2, 2, 1, '#fff'); }
      },
      flare(t) {
        const p = (t - 800) / 1300; if (p < 0 || p > 1) return;
        for (let i = 0; i < 8; i++) { const q = (p * 2 + i / 8) % 1; g.globalAlpha = Math.min(1, 2 - 2 * q); outlined('spark', Math.round(60 + q * 19), Math.round(55 + Math.sin(i * 2.3) * q * 15), ['#ffd84a', '#ff9d5c', '#ff8fc0', '#b48cff'][i % 4]); } g.globalAlpha = 1;
      },
      snack(t) { if (t > 260 && t < 1600) for (let i = 0; i < 3; i++) { const p = (t / 520 + i / 3) % 1; dot(42 + (i - 1) * (4 + p * 6), 63 + p * 13, 2, 2, i % 2 ? '#dfa35c' : '#b87a3a'); } },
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
      // The carrot itself is part of the drawing; these are the crumbs.
      carrot(t) { if (t > 480 && t < 2450) for (let i = 0; i < 4; i++) { const p = (t / 660 + i / 4) % 1; dot(42 + (i - 1.5) * (4 + p * 7), 60 + p * 16, 2, 2, i % 2 ? '#ff9440' : '#dd6a22'); } },
      snow(t) {
        for (let i = 0; i < 9; i++) { const p = (t / 2600 + (i * 0.37) % 1) % 1; g.globalAlpha = Math.min(1, 4 * (1 - p)); flake(6 + (i * 31) % 72 + Math.round(Math.sin(p * 8 + i) * 2), Math.round(p * 74)); }
        g.globalAlpha = 1;
        if (t < 1200) flake(Math.round(42 + Math.sin(t / 190) * 9 * (1 - t / 1200)), Math.round(8 + t / 1200 * 47), true);     // the one he is after
      },
      leaf(t) {
        const p = Math.min(1, t / 1200), y = 6 + p * 30 - (t > 1600 ? Math.abs(Math.sin((t - 1600) / 190)) * 7 : 0), x = 42 + Math.sin(p * 9) * 15 * (1 - p);
        const px = Math.round(x) - 6, py = Math.round(y) - 6, each = (fn) => LEAF.forEach((row, j) => [...row].forEach((c, i) => c !== '.' && fn(px + i, py + j, c)));
        each((i, j) => { dot(i - 1, j, 3, 1, LINE); dot(i, j - 1, 1, 3, LINE); });
        each((i, j, c) => dot(i, j, 1, 1, c === 'r' ? '#ff5a3c' : '#ffc04d'));
      },
      bubble(t) {
        const bubble = (x, y, r) => { g.globalAlpha = 1; for (let a = 0; a < 40; a++) dot(x + Math.cos(a / 6.366) * r, y + Math.sin(a / 6.366) * r, 1, 1, '#5b8fd0'); g.globalAlpha = 0.35; disc(Math.round(x), Math.round(y), r - 1, '#a9e4ff'); g.globalAlpha = 1; dot(x - r / 2, y - r / 2, r > 4 ? 2 : 1, r > 4 ? 2 : 1, '#fff'); };
        for (let i = 0; i < 4; i++) { const p = t / 1500 - 0.25 - i * 0.22; if (p > 0 && p < 1) bubble(Math.round(50 + i * 6 + Math.sin(p * 9 + i) * 3), Math.round(54 - p * 44), 2 + i % 2); }
        const grow = Math.min(1, Math.max(0, (t - 200) / 900)), up = Math.max(0, t - 1150) / 850;
        if (t > 200 && t < 2000) bubble(Math.round(48 + grow * 9 + Math.sin(up * 5) * 3), Math.round(55 - grow * 3 - up * 32), 2 + grow * 7);
        else if (t >= 2000 && t < 2300) for (let i = 0; i < 8; i++) { const r = 8 + (t - 2000) / 50, a = i * Math.PI / 4; dot(54 + Math.cos(a) * r, 20 + Math.sin(a) * r, 2, 2, '#7cc4f4'); }
      },
      puddle(t) {
        const wide = Math.min(1, t / 250) * (t > 2600 ? Math.max(0, 1 - (t - 2600) / 200) : 1);
        for (const [w, y, h, c] of [[22, 73, 1, '#3f7fc4'], [27, 74, 1, '#3f7fc4'], [29, 75, 2, '#3f7fc4'], [25, 77, 1, '#3f7fc4'], [21, 74, 1, '#7cc4f4'], [27, 75, 1, '#7cc4f4'], [25, 76, 1, '#7cc4f4'], [9, 75, 1, '#d5efff']]) dot(42 - w * wide, y, Math.round(2 * w * wide), h, c);
        const beat = (t - 525) % 350;                          // lands every other frame
        if (t > 525 && t < 2450) for (let i = 0; i < 10; i++) { const p = beat / 350, out = (i - 4.5) * 2.4; dot(42 + Math.sign(out) * 14 + out * (0.6 + p * 1.9), 73 - Math.sin(p * Math.PI) * (9 + (i * 7) % 13), 2, i % 3 ? 2 : 3, i % 2 ? '#7cc4f4' : '#4a90d9'); }
      },
    };

    // Which part of the character is at each spot. Read once, and only when something is worn.
    let layers = null;
    const layerAt = (f, bare) => {
      if (!layers) { const c = new OffscreenCanvas(pack.layers.width, pack.layers.height), k = c.getContext('2d', { willReadFrequently: true }); k.drawImage(pack.layers, 0, 0); layers = k.getImageData(0, 0, c.width, c.height); }
      const x0 = (f % pack.columns) * 48, y0 = Math.floor(f / pack.columns) * 48;
      return (x, y) => (x < 0 || y < 0 || x > 47 || y > 47 ? 0 : Math.round(layers.data[((y0 + y) * layers.width + x0 + x) * 4 + (bare ? 1 : 0)] / 50));
    };
    const inFrame = (x, y, w, h, colour) => dot(LEFT + Math.round(x), TOP + Math.round(y), w, h, colour);

    // still: hold one frame, for people who ask for reduced motion.
    let painted = '';
    return { width: W, height: H + BELOW, feet: H, draw({ animation, time, facing, frame, text, still, night, cloud: resting, look = {}, aura = null }) {
      const { frames, ms, once } = pack.animations[animation];
      const f = frames[frame ?? (still ? (animation === 'flip' ? frames.length - 1 : 0) : once ? Math.min(Math.floor(time / ms), frames.length - 1) : Math.floor(time / ms) % frames.length)];
      const t = still ? 600 : time, special = animation === 'signature' || animation === 'startled' ? pack[animation] : animation;
      // Resting takes most of the day, so an unchanged picture is not painted again.
      const moving = animation === 'flip' || animation === 'spin' || aura || effects[special] || props[special] || T.wearing(look).back !== 'none';
      const now = moving ? '' : [f, facing, night, resting ? Math.round(Math.sin(t / 700)) : '', JSON.stringify(look)].join();
      if (now && now === painted) return;
      painted = now;
      g.clearRect(0, 0, W, H + BELOW);
      if (resting) for (const [c, o] of [[LINE, 1], ['#ffffff', 0]]) {
        const y = H - 3 + Math.round(Math.sin(t / 700));
        for (const [x, dy, w, h] of [[18, 1, 48, 6], [22, -2, 11, 5], [51, -2, 10, 5], [24, 5, 14, 5], [42, 5, 18, 5]]) dot(x - o, y + dy - o, w + 2 * o, h + 2 * o, c);
      }
      if (animation === 'banner') effects.banner(t, text);
      if (animation === 'spin' && !still && Math.floor(time / ms) % 4 === 3) facing = -facing;
      g.save();
      if (facing < 0) { g.translate(W, 0); g.scale(-1, 1); }
      if (animation === 'flip' && !still) {                 // one turn in the air, in quarter turns so the pixels stay square
        const p = T.clamp((time - 200) / 700, 0, 1);
        g.translate(0, -Math.round(Math.sin(p * Math.PI) * 14));
        const q = Math.floor(p * 4 + 0.5) % 4;
        if (q) { g.translate(42, 54); g.rotate(-q * Math.PI / 2); g.translate(-42, -54); }
      }
      const on = T.wearing(look), fit = pack.fit[f];
      const dressed = on.hat !== 'none' || on.clothes !== 'none' || on.neck !== 'own' || on.back !== 'none';      // your own choice replaces the pyjamas; glasses go with them
      if (on.back !== 'none') T.wearBehind(inFrame, look, fit, t);
      g.drawImage(on.neck !== 'own' ? pack.bare : night && !dressed ? pack.night : pack.day, (f % pack.columns) * 48, Math.floor(f / pack.columns) * 48, 48, 48, LEFT, TOP, 48, 48);
      if (dressed || on.face !== 'none') T.wearOver(inFrame, look, fit, layerAt(f, on.neck !== 'own'), t);
      if (on.hat !== 'none') T.drawHat(dot, on.hat, [LEFT + pack.hats[f][0], TOP + pack.hats[f][1]], LINE);
      props[animation === 'signature' ? pack.signature : animation]?.(t, TOP + pack.hats[f][1] - (on.hat === 'none' ? 1 : (T.HATS[on.hat].art.length - (T.HATS[on.hat].y ?? 0) + 1)));
      g.restore();
      if (special !== 'banner') effects[special]?.(t, text);
      if (aura) effects[aura]?.(t);
    } };
  };
})();
