// Clothes, neckwear, glasses and things for the back. Hats live in hats.js.
// Each pack says where the body, neck and eyes are in every frame, and which pixels are in front, so one garment fits everyone.
(() => {
  const T = (globalThis.Thunder ??= {});
  const LINE = '#221f3d', FRONT = 0, SIDE = 1, LYING = 2, HEAD = 3, NEAR = 4;
  // [main, shade] for things that come in different colours.
  T.TINTS = { red: ['#e8505f', '#b8324a'], orange: ['#ff9a4a', '#d8702c'], yellow: ['#ffd84a', '#e0a52c'], green: ['#62c07a', '#3f945a'], teal: ['#3fb5aa', '#2b8a86'], blue: ['#5a9cf0', '#3a72c8'], purple: ['#9d7bea', '#7455c4'], pink: ['#ff9dbd', '#e0708f'], brown: ['#a8744a', '#7d5232'], black: ['#4a4d6e', '#33355a'], white: ['#ffffff', '#d5d3ea'] };
  const C = { r: '#e8505f', R: '#b8324a', o: '#ff9a4a', w: '#ffffff', W: '#d5d3ea', y: '#ffd84a', Y: '#e0a52c', g: '#62c07a', G: '#3f945a', b: '#6fb4ff', B: '#3a72c8', n: '#3a3f73', N: '#2b2f59', p: '#ff9dbd', P: '#e0708f', v: '#9d7bea', V: '#7455c4', k: LINE, t: '#a8744a', T: '#7d5232', c: '#b8ecff', s: '#c5cbe6' };
  const none = { label: 'Nothing' };
  const odd = (n, m) => ((n % m) + m) % m;

  // paint(u, v, side): the colour u across and v down from the middle of the body. m is the main colour.
  T.CLOTHES = {
    none,
    tee: { label: 'Stripy tee', tint: 'red', paint: (u, v) => (odd(v, 4) < 2 ? 'm' : 'w') },
    sweater: { label: 'Cosy sweater', tint: 'green', paint: (u, v) => (v === -1 || v === 4 ? 'w' : v === 1 + (odd(u, 4) === 0 ? 1 : 0) - (odd(u, 4) === 2 ? 1 : 0) ? 'y' : 'm') },
    hoodie: { label: 'Hoodie', tint: 'purple', paint: (u, v, side) => (side ? (v > 3 ? 'M' : 'm') : Math.abs(u) === 2 && v < 0 ? 'w' : Math.abs(u) < 6 - (v < 3 ? 1 : 0) && v > 1 && v < 6 ? 'M' : 'm') },
    dungarees: { label: 'Dungarees', tint: 'blue', paint: (u, v, side) => (side ? (v > 0 || odd(u, 9) < 2 ? 'm' : 'w') : v > 1 || (Math.abs(u) < 5 && v > -3) ? (v === -1 && Math.abs(u) === 3 ? 'y' : Math.abs(u) < 2 && v > 1 && v < 4 ? 'M' : 'm') : Math.abs(u) > 3 && Math.abs(u) < 6 ? 'm' : 'w') },
    raincoat: { label: 'Raincoat', tint: 'yellow', paint: (u, v, side) => (!side && u === 0 ? (odd(v, 3) === 0 ? 'k' : 'M') : v > 5 ? 'M' : 'm') },
    dots: { label: 'Polka dot dress', tint: 'pink', skirt: true, paint: (u, v) => (odd(v, 4) < 2 && odd(u + (odd(v, 8) < 4 ? 0 : 3), 6) < 2 ? 'w' : 'm') },
    tutu: { label: 'Tutu', tint: 'pink', skirt: 'frill', paint: (u, v) => (v > 2 ? 'w' : 'm') },
    sailor: { label: 'Sailor top', tint: 'blue', paint: (u, v, side) => (v > 3 && v < 6 ? (v === 4 ? 'm' : 'w') : !side && v < 0 && Math.abs(u) > 1 - v ? 'm' : v === 7 ? 'm' : 'w') },
    hero: { label: 'Superhero suit', tint: 'blue', paint: (u, v, side) => (Math.abs(u) + Math.abs(v - 1) < 4 ? (Math.abs(u) + Math.abs(v - 1) < 2 ? 'r' : 'y') : v > 5 ? 'r' : 'm') },
    tuxedo: { label: 'Tuxedo', tint: 'black', paint: (u, v, side) => (!side && Math.abs(u) < 5 - (v + 5) / 3 ? (u === 0 && odd(v, 3) === 0 ? 'k' : 'w') : 'm') },
    bee: { label: 'Bee suit', paint: (u, v, side) => (odd(side ? u : v, 6) < 3 ? 'y' : 'n') },
    space: { label: 'Space suit', paint: (u, v, side) => (!side && Math.abs(u) < 5 && v > -1 && v < 4 ? (v === 1 && u === -2 ? 'r' : v === 1 && u === 1 ? 'g' : 's') : v === 5 ? 'o' : 'w') },
    knight: { label: 'Knight armour', paint: (u, v, side) => (!side && Math.abs(u) < 3 && v > -2 && v < 3 - Math.abs(u) ? 'r' : v === 4 ? 't' : odd(v, 4) === 3 ? 'W' : 's') },
    galaxy: { label: 'Galaxy suit', paint: (u, v) => (odd(u * 7 + v * 5, 17) === 0 ? 'w' : odd(u * 3 + v * 11, 23) === 0 ? 'y' : odd(u * 5 - v * 3, 19) < 2 ? 'v' : 'N') },
    royal: { label: 'Royal robe', tint: 'red', paint: (u, v, side) => (v > 5 || (!side && Math.abs(u) < 3) ? (odd(v, 4) === 1 && (side ? odd(u, 5) === 0 : u === 0 || (v > 5 && odd(u, 5) === 0)) ? 'k' : 'w') : !side && Math.abs(u) === 3 ? 'y' : 'm') },
    gingerbread: { label: 'Gingerbread suit', paint: (u, v, side) => (!side && Math.abs(u) < 2 && odd(v, 5) < 2 && v > -3 ? 'r' : v === 2 + (odd(u, 4) < 2 ? 0 : 1) || v === -5 ? 'w' : 't') },
    stars: { label: 'Starry pyjamas', tint: 'purple', paint: (u, v) => { const a = odd(u + (odd(v, 10) < 5 ? 0 : 4), 8) - 2, b = odd(v, 5) - 2; return Math.abs(a) + Math.abs(b) < 2 ? 'y' : 'm'; } },
  };

  // Drawn with the top row three above the neck; the head hides whatever it covers.
  T.NECK = {
    own: { label: 'The usual' },
    bare: { label: 'Nothing' },
    scarf: { label: 'Long scarf', tint: 'red', art: ['...mmmmmmmmmmmmm...', '.mmmmmmmmmmmmmmmmm.', 'mmwwmmmwwmmmwwmmmwm', 'mmwwmmmwwmmmwwmmmwm', '.MMMMMMMMMMMMMMMMM.', '...mmmmm...........', '...mmmmm...........', '...wwwww...........', '...mmmmm...........', '...mmmmm...........', '...m.m.m...........'] },
    bowtie: { label: 'Bow tie', tint: 'red', y: 2, art: ['mm.......mm', 'mmmm...mmmm', 'mmmmMMMmmmm', 'mmmmMMMmmmm', 'MMMM...MMMM', 'MM.......MM'] },
    tie: { label: 'Neck tie', tint: 'blue', y: 2, art: ['wwwwwwwwwww', '...mmmmm...', '....MMM....', '....mmm....', '....mwm....', '...mmwmm...', '...mwmmm...', '...mmmmm...', '....mmm....', '.....m.....'] },
    bandana: { label: 'Bandana', tint: 'orange', y: 1, art: ['mmmmmmmmmmmmmmmmm', 'mmmmmmmmmmmmmmmmm', '.mmmwmmmwmmmwmmm.', '...mmmmmmmmmmm...', '....mmmwmwmmm....', '......mmmmm......', '........m........'] },
    bell: { label: 'Bell collar', tint: 'red', y: 2, art: ['mmmmmmmmmmmmmmmmm', 'MMMMMMMMMMMMMMMMM', '......yyyyy......', '......yyyyy......', '......YkkkY......', '.......YYY.......'] },
    pearls: { label: 'Pearls', y: 2, art: ['w...............w', 'ww.............ww', '.ww...........ww.', '..www.......www..', '....wwwwwwwww....', '.......www.......'] },
    star: { label: 'Star pendant', y: 2, art: ['s...............s', '.s.............s.', '..ss.........ss..', '....ss..y..ss....', '.......yyy.......', '....yyyyyyyyy....', '.....yyyyyyy.....', '.....yyyyyyy.....', '.....YY...YY.....'] },
    candy: { label: 'Sweets necklace', y: 1, art: ['p...............g', 'bb.............yy', '.vv...........pp.', '..ggg.......bbb..', '....yyyrrrvvv....', '.......rrr.......'] },
    lei: { label: 'Flower garland', y: 1, art: ['ppp...........ppp', 'pypvvv.....wwwpyp', 'pppvyvooooowywppp', '...vvvooyoowww...', '.......ooo.......'] },
    medal: { label: 'Gold medal', tint: 'blue', y: 2, art: ['mm...........mm', '.mmm.......mmm.', '...mmm...mmm...', '.....mmmmm.....', '......yyy......', '.....yywyy.....', '.....ywwwy.....', '.....YywyY.....', '......YYY......'] },
    camera: { label: 'Camera', y: 2, art: ['T.............T', '.T...........T.', '..TT.......TT..', '....nnwwwnn....', '...nnnnnnnnn...', '...nnncccnnr...', '...nnncwcnnn...', '...NNNcccNNN...'] },
  };

  // Two lenses that sit round the eyes. # is the frame, L the lens.
  const pair = (rows, bridge) => rows.map((r, i) => r + (i === bridge ? '####' : '....') + [...r].reverse().join(''));
  T.FACE = {
    none,
    round: { label: 'Round glasses', frame: '#7d5232', lens: 'rgba(190,230,255,.28)', art: pair(['..###..', '.#LLL#.', '#LLLLL#', '#LLLLL#', '#LLLLL#', '#LLLLL#', '.#LLL#.', '..###..'], 3) },
    reading: { label: 'Reading glasses', frame: '#e8505f', lens: 'rgba(255,255,255,.2)', art: pair(['#######', '#LLLLL#', '#LLLLL#', '#LLLLL#', '#LLLLL#', '#LLLLL#', '#######'], 2) },
    shades: { label: 'Sunglasses', frame: LINE, lens: '#3a3f73', shine: true, art: pair(['########', '#LLLLLL#', '#LLLLLL#', '#LLLLLL#', '.#LLLL#.', '..####..'], 0) },
    hearts: { label: 'Heart glasses', frame: '#e0508a', lens: 'rgba(255,125,170,.72)', shine: true, art: pair(['.##.##..', '#LL#LL#.', '#LLLLL#.', '#LLLLL#.', '#LLLLL#.', '.#LLL#..', '..#L#...', '...#....'], 2) },
    stars: { label: 'Star glasses', frame: '#e0a52c', lens: 'rgba(255,216,74,.8)', shine: true, art: pair(['....#...', '...#L#..', '####L###', '#LLLLLL#', '.#LLLL#.', '.#LLLL#.', '#LL##LL#', '###..###'], 3) },
    pixel: { label: 'Pixel shades', frame: LINE, lens: '#ffffff', y: 1, art: ['##################', '.##L###....##L###.', '.###L##....###L##.', '..####......####..'] },
    cinema: { label: '3D glasses', frame: LINE, lens: 'rgba(255,70,90,.85)', lens2: 'rgba(60,200,240,.85)', art: ['##################', '#LLLLLL####RRRRRR#', '#LLLLLL#..#RRRRRR#', '#LLLLLL#..#RRRRRR#', '#LLLLL##..##RRRRR#', '.######....######.'] },
    monocle: { label: 'Monocle', frame: '#e0a52c', lens: 'rgba(200,240,255,.35)', art: ['.............###..', '............#LLL#.', '...........#LLLLL#', '...........#LLLLL#', '...........#LLLLL#', '...........#LLLLL#', '............#LLL#.', '.............####.', '.................#', '................#.', '.................#'] },
    patch: { label: 'Eye patch', frame: LINE, lens: LINE, art: ['##................', '..###.......#####.', '.....#########LL##', '...........######.', '...........######.', '...........######.', '............####..'] },
    mask: { label: 'Hero mask', frame: LINE, lens: '#e8505f', art: ['..######....######..', '.#LLLLLL####LLLLLL#.', '#LL....LLLLLL....LL#', '#LL....LLLLLL....LL#', '#LL....LLLLLL....LL#', '#LL....LL##LL....LL#', '.#LL..LL#..#LL..LL#.', '..######....######..'] },
    nose: { label: 'Clown nose', frame: LINE, lens: '#ff4d5e', y: 6, shine: true, art: ['.###.', '#LLL#', '#LLL#', '#LLL#', '.###.'] },
    moustache: { label: 'Moustache', frame: '#5b3a34', lens: '#5b3a34', y: 9, art: ['#...##.##...#', '##.#######.##', '.###########.', '..####.####..'] },
  };

  // art is drawn behind the character, side on top of it when it is seen from the side. at and sideAt: where the bottom middle goes, from the middle of the body.
  const both = (half) => half.map((r) => r + '.'.repeat(16) + [...r].reverse().join(''));
  const WING = ['...www.......', '..wwwwww.....', '.wwwwwwwww...', 'wwwwwwwwwwww.', 'wwwwWwwwwwwww', '.wwwWwwwWwwww', '.wwWwwwWwwwww', '..wwwwWwwwwww', '...wwWwwwwwww', '....wwwwwwww.', '......wwwww..'];
  const FLUTTER = ['..mmmm.......', '.mmwwmmm.....', 'mmwwwwmmmm...', 'mmwwwmmmmmm..', 'mmmmmmmMmmmm.', '.mmmmmMMmmmmm', '..MMMMMMMmmmm', '...mmmmmmmmm.', '..mmyymmmmm..', '..mmyymmmm...', '...mmmmm.....'];
  const BAT = ['n............', 'nn....n......', 'nnn..nnn...n.', 'nnnnnnnnnnnnn', 'nnnnnnnnnnnnn', '.nnnnnnnnnnnn', '.nnNnnnNnnnnn', '..n.nnn.nnnn.', '.....n...nn..'];
  const DRAGON = ['..M..........', '.MM...M......', '.MmM.MmM.....', 'MmmmMmmmM....', 'MmmmMmmmmMM..', 'MmmmmMmmmmmMM', '.MmmmMmmmmmmm', '.Mm.mMmm.mmmm', '..M..Mm...mm.', '.....M.......'];
  // A guitar slung across the back: the body low on one side, the neck over the other shoulder.
  const GUITAR = (() => { const W = 46, H = 20, a = Array.from({ length: H }, () => Array(W).fill('.')), disc = (x, y, r, c) => { for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if ((i - x) ** 2 + (j - y) ** 2 <= r * r) a[j][i] = c; }; for (let i = 0; i <= 36; i++) for (const d of [0, 1, 2]) a[Math.round(12 - i * 0.28) + d - 1][36 - i] = i > 32 ? 'T' : 'n'; for (const x of [1, 3]) a[0][x] = 's'; disc(38, 12, 6.4, 'o'); disc(32, 9, 4.6, 'o'); disc(36, 11.5, 2, 'T'); return a.map((r) => r.join('')); })();
  T.BACK = {
    none,
    cape: { label: 'Cape', tint: 'red', art: [[6, 'm'], [5, 'm'], [4, 'm'], [3, 'm'], [3, 'm'], [2, 'm'], [2, 'm'], [1, 'm'], [1, 'm'], [0, 'm'], [0, 'm'], [0, 'm'], [0, 'M'], [1, 'M']].map(([gap, c]) => '.'.repeat(gap) + c.repeat(34 - 2 * gap) + '.'.repeat(gap)), at: [0, 7],
      side: ['.............mmmmmm', '........mmmmmmmmmmm', '.....mmmmmmmmmmmmmm', '...mmmmmmmmmmmmmmmm', '..mmmmmmmmmmmmmmmmm', '.mmmmmmmmmmmmmmmmm.', '.mmmmmmmmmmmmmmmmm.', 'mmmmmmmmmmmmmmmmm..', 'mmmmmmmmmmmmmmmm...', 'MMmmmmmmmmmmMMM....', '..MMMMMMMMMM.......'], sideAt: [-5, 3] },
    angel: { label: 'Angel wings', art: both(WING), at: [0, 0], side: WING, sideAt: [-5, 0], flap: true },
    flutter: { label: 'Butterfly wings', tint: 'purple', art: both(FLUTTER), at: [0, 1], side: FLUTTER, sideAt: [-5, 0], flap: true },
    bat: { label: 'Bat wings', art: both(BAT), at: [0, 0], side: BAT, sideAt: [-5, -1], flap: true },
    backpack: { label: 'Little backpack', tint: 'teal', strap: true, art: ['....' + 'M'.repeat(20) + '....', '..' + 'm'.repeat(24) + '..', ...Array(3).fill('.' + 'm'.repeat(26) + '.'), '.w' + 'm'.repeat(24) + 'w.', ...Array(4).fill('.' + 'm'.repeat(26) + '.'), '.' + 'M'.repeat(26) + '.'], at: [0, 4], 
      side: ['.....MMM.....', '...mmmmmmm...', '..mmmmmmmmm..', '..mmmmmmmmm..', '..mwwwwwwwm..', '..mwmmmmmwm..', '..mwmmymmwm..', '..mwwwwwwwm..', '..MMMMMMMMM..', '..MMMMMMMMM..'], sideAt: [-4, 0] },
    dragon: { label: 'Dragon wings', tint: 'teal', art: both(DRAGON), at: [0, 0], side: DRAGON, sideAt: [-5, 0], flap: true },
    guitar: { label: 'Guitar', art: GUITAR, at: [0, 5], side: ['..oooo......', '.oooooo.TT..', 'oooToooonnnn', 'oooToooonnnn', '.oooooo.TT..', '..oooo......'], sideAt: [-4, 2] },
    jetpack: { label: 'Jetpack', art: ['.rr.', 'rrrr', 'ssss', 'ssss', 'swss', 'swss', 'swss', 'ssss', 'nnnn', '.oo.', '.yy.', '.y..'].map((l) => l + '.'.repeat(21) + l), at: [0, 6],
      side: ['...rr...', '..rrrr..', '..ssss..', '..swss..', '..swss..', '..swss..', '..nnnn..', '...oo...', '...yy...'], sideAt: [-4, 1], flap: true },
    balloon: { label: 'Balloon', tint: 'red', balloon: true },
  };
  T.SLOTS = { hat: ['Hats', T.HATS], clothes: ['Clothes', T.CLOTHES], neck: ['Neck', T.NECK], face: ['Face', T.FACE], back: ['Back', T.BACK] };
  T.EMPTY = { hat: 'none', clothes: 'none', neck: 'own', face: 'none', back: 'none' };
  // What someone has on, with anything unknown left out.
  T.wearing = (look = {}) => Object.fromEntries(Object.entries(T.EMPTY).map(([k, v]) => [k, Object.hasOwn(T.SLOTS[k][1], look[k] ?? '') ? look[k] : v]));

  const colours = (item, slot, look) => { const [m, M] = T.TINTS[look.tints?.[slot]] ?? T.TINTS[item.tint] ?? []; return { ...C, m, M }; };
  const paintArt = (dot, art, x0, y0, key, { outline = true, clear = () => true } = {}) => {
    const each = (fn) => art.forEach((row, j) => [...row].forEach((c, i) => c !== '.' && fn(x0 + i, y0 + j, c)));
    if (outline) each((x, y) => { for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (clear(x + i, y + j)) dot(x + i, y + j, 1, 1, LINE); });
    each((x, y, c) => clear(x, y) && dot(x, y, 1, 1, key[c]));
  };

  // fit: [kind, body, neck, eyes] for this frame. dot uses the frame's own coordinates.
  T.wearBehind = (dot, look, [kind, body], t) => {
    const item = T.BACK[T.wearing(look).back], key = colours(item, 'back', look);
    if (item.balloon) {
      const x = body[0] - 18 + Math.round(Math.sin(t / 900) * 2), y = body[1] - (kind === LYING ? 40 : 45) + Math.round(Math.sin(t / 700));
      for (let i = 0; i <= 26; i++) dot(x + 4 + (body[0] - 9 - x - 4) * (i / 26) + Math.sin(i / 4 + t / 600), y + 13 + (body[1] - y - 13) * (i / 26), 1, 1, LINE);
      paintArt(dot, ['..mmmmm..', '.mmmmmmm.', 'mmwmmmmmm', 'mwwmmmmmm', 'mwmmmmmmm', 'mmmmmmmmm', 'mmmmmmmmm', '.mmmmmmM.', '.MmmmmMM.', '..MMMMM..', '....M....', '...MMM...'], x, y, key);
    } else if (item.art && kind === FRONT) paintArt(dot, item.art, body[0] + item.at[0] - (item.art[0].length >> 1), body[1] + item.at[1] - item.art.length + 1 + moved(item, t), key, { clear: (x, y) => y < 48 });
  };
  const moved = (item, t) => (item.flap ? Math.round(Math.sin(t / 260)) : 0);
  // at(x, y): which layer the character has there.
  T.wearOver = (dot, look, [kind, body, neck, eyes], at, t) => {
    const on = T.wearing(look), clothes = T.CLOTHES[on.clothes], back = T.BACK[on.back], collar = T.NECK[on.neck], face = T.FACE[on.face];
    if (clothes.paint) {
      const key = colours(clothes, 'clothes', look), shade = { m: 'M', w: 'W', y: 'Y', r: 'R', n: 'N', s: 'W' };
      for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) if (at(x, y) === 1) {
        const c = clothes.paint(x - body[0], y - body[1], kind !== FRONT), low = at(x + 1, y + 2) !== 1;
        dot(x, y, 1, 1, key[low ? shade[c] ?? c : c]);
      }
      if (clothes.skirt && kind === FRONT) {
        const rows = [[9, 'm'], [11, 'm'], [12, clothes.skirt === 'frill' ? 'w' : 'm'], [13, clothes.skirt === 'frill' ? 'm' : 'M']], clear = (x, y) => at(x, y) < HEAD;
        const y0 = body[1] + 1, inside = (u, j) => j >= 0 && j < 4 && Math.abs(u) <= rows[j][0] - (j === 3 && odd(u, 4) === 0 ? 1 : 0);
        for (let j = -1; j < 5; j++) for (let u = -14; u <= 14; u++) {
          const x = body[0] + u; if (!clear(x, y0 + j)) continue;
          if (inside(u, j)) dot(x, y0 + j, 1, 1, key[clothes.skirt === true && j > 0 && j < 3 && odd(u, 6) < 2 ? 'w' : rows[j][1]]);
          else if (j >= 0 && (inside(u - 1, j) || inside(u + 1, j) || inside(u, j - 1))) dot(x, y0 + j, 1, 1, LINE);
        }
      }
    }
    if (back.strap && kind === FRONT) { const key = colours(back, 'back', look); for (let y = 0; y < 48; y++) for (const u of [-7, -6, 6, 7]) if (at(body[0] + u, y) === 1 && y < body[1] + 4) dot(body[0] + u, y, 1, 1, key[Math.abs(u) === 6 ? 'm' : 'M']); }
    // Seen from the side, things for the back rest on the near flank.
    if (back.side && kind !== FRONT) paintArt(dot, back.side, body[0] + back.sideAt[0] - (back.side[0].length >> 1), body[1] + back.sideAt[1] - back.side.length + 1 + moved(back, t), colours(back, 'back', look), { clear: (x, y) => at(x, y) < 2 });
    if (collar.art && neck) paintArt(dot, collar.art, neck[0] - (collar.art[0].length >> 1), neck[1] - 3 + (collar.y ?? 0), colours(collar, 'neck', look), { clear: (x, y) => at(x, y) < HEAD });
    if (face.art && eyes) {
      const w = face.art[0].length, x0 = eyes[0] - Math.floor(w / 2), y0 = eyes[1] - 5 + (face.y ?? 0);
      face.art.forEach((row, j) => [...row].forEach((c, i) => {
        if (c === '.' || at(x0 + i, y0 + j) === NEAR) return;
        const left = i < w / 2 && w > 8 ? i : w > 8 ? i - Math.ceil(w / 2) : i;
        dot(x0 + i, y0 + j, 1, 1, c === '#' ? face.frame : c === 'R' ? face.lens2 : face.shine && ((j === 2 && left === 2) || (j === 1 && left === 3)) ? '#ffffff' : face.lens);
      }));
    }
  };
})();
