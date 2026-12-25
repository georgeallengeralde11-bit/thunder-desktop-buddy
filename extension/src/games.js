// The rules of the games. Knows nothing about the page; play.js draws them.
(() => {
  const T = (globalThis.Thunder ??= {});
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  T.GAMES = {
    catch: { label: 'Catch the treats', how: 'Move with your mouse or the arrow keys. Leave the soggy socks!' },
    hide: { label: 'Hide and seek', how: 'Find your buddy three times. Look for an ear or a tail.' },
    copy: { label: 'Copy me', how: 'Watch the moves, then do them in the same order.' },
    rps: { label: 'Rock, paper, scissors', how: 'First to three wins.' },
    oxo: { label: 'Tic-tac-toe', how: 'Get three in a row before your buddy does.' },
  };

  // --- Catch the treats ---
  // half: how far to each side something is caught. top: how high up it is caught.
  T.CATCH = { ms: 40000, hearts: 3, goal: 15 };
  T.createCatch = ({ width, height, half = 44, top = 90, random = Math.random }) => {
    let next = 500, id = 0, lastX = width / 2;
    const g = { left: T.CATCH.ms, hearts: T.CATCH.hearts, score: 0, items: [], over: false };
    g.step = (dt, x) => {
      if (g.over) return [];
      const seen = [], speed = 1 - g.left / T.CATCH.ms;
      g.left -= dt;
      if ((next -= dt) <= 0) {
        next = 950 - 480 * speed;
        const roll = random(), kind = roll < 0.07 ? 'star' : roll < 0.2 + 0.12 * speed ? 'sock' : ['biscuit', 'berry', 'fish'][Math.floor(random() * 3)];
        lastX = clamp(lastX + (random() - 0.5) * 760, 50, Math.max(50, width - 50));      // always near enough to run to
        g.items.push({ id: id++, kind, x: lastX, y: -30, v: (0.17 + 0.17 * speed) * clamp(height / 800, 0.6, 1.4) });
      }
      g.items = g.items.filter((i) => {
        i.y += i.v * dt;
        if (i.y > height - top && i.y < height - 14 && Math.abs(i.x - x) < half) {
          if (i.kind === 'sock') { g.hearts--; seen.push('ouch'); } else { g.score += i.kind === 'star' ? 3 : 1; seen.push(i.kind === 'star' ? 'star' : 'yum'); }
          return false;
        }
        return i.y < height + 40;
      });
      if (g.left <= 0 || g.hearts <= 0) { g.over = true; g.won = g.score >= T.CATCH.goal; seen.push('over'); }
      return seen;
    };
    return g;
  };

  // --- Copy me ---
  T.COPY = { moves: 4, rounds: 8, goal: 5 };
  T.createCopy = ({ random = Math.random } = {}) => {
    const g = { list: [], at: 0, rounds: 0, second: true, over: false };
    g.grow = () => { let n; do n = Math.floor(random() * T.COPY.moves); while (g.list.length > 1 && g.list.at(-1) === n && g.list.at(-2) === n); g.list.push(n); g.at = 0; return g.list; };
    // good: right so far. round: all of them. again: one mistake is forgiven. over: finished.
    g.press = (n) => {
      if (g.over) return 'over';
      if (g.list[g.at] !== n) { g.at = 0; if (g.second) { g.second = false; return 'again'; } g.over = true; g.won = g.rounds >= T.COPY.goal; return 'over'; }
      if (++g.at < g.list.length) return 'good';
      g.rounds++;
      if (g.rounds >= T.COPY.rounds) { g.over = g.won = true; return 'over'; }
      return 'round';
    };
    return g;
  };

  // --- Rock, paper, scissors: 1 when a wins, -1 when b does ---
  T.HANDS = ['rock', 'paper', 'scissors'];
  T.beats = (a, b) => [0, 1, -1][(T.HANDS.indexOf(a) - T.HANDS.indexOf(b) + 3) % 3];

  // --- Tic-tac-toe. Cells hold 'you', 'pet' or null ---
  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  T.oxoEnd = (cells) => {
    const line = LINES.find(([a, b, c]) => cells[a] && cells[a] === cells[b] && cells[a] === cells[c]);
    return line ? { who: cells[line[0]], line } : cells.every(Boolean) ? { who: null, line: [] } : null;
  };
  T.oxoMove = (cells, random = Math.random) => {
    const free = cells.flatMap((c, i) => (c ? [] : [i])), any = (list) => list[Math.floor(random() * list.length)];
    if (random() < 0.27) return any(free);                    // a silly move now and then
    const finish = (who) => free.find((i) => T.oxoEnd(cells.with(i, who))?.who === who);
    return finish('pet') ?? finish('you') ?? (free.includes(4) && random() < 0.6 ? 4 : any(free));
  };

  // --- Hide and seek ---
  // A spot is an edge to hide behind: top, left or right of something on the page, or the edge of the window.
  T.hidingSpots = (boxes, { width, height }, s = 1) => {
    const spots = [], add = (side, line, at, wall) => { const spot = { side, line, at, wall: !!wall }, b = T.hiddenAt(spot, 20 * s, s).box; const edge = wall ? 0 : 4; if (b.left >= edge && b.top >= 70 && b.left + b.width <= width - edge && b.top + b.height <= height && spots.every((o) => Math.hypot(o.mid[0] - b.left, o.mid[1] - b.top) > 90 * s)) spots.push({ ...spot, mid: [b.left, b.top] }); };
    for (const b of boxes) {
      const w = b.right - b.left, h = b.bottom - b.top;
      if (w >= 90 * s && h >= 24) for (const part of w > 420 ? [0.15, 0.5, 0.85] : [0.5]) add('top', b.top, b.left + w * part);
      if (w >= 60 * s && h >= 60 * s) { add('left', b.left, b.top + h / 2 + 42 * s); add('right', b.right, b.top + h / 2 + 42 * s); }
    }
    for (const part of [0.12, 0.38, 0.64, 0.9]) add('top', height, width * part, true);
    for (const part of [0.4, 0.75]) { add('right', 0, height * part, true); add('left', width, height * part, true); }
    return spots;
  };
  // Where the feet go so that this much shows, which part to keep, and where that part is.
  T.hiddenAt = ({ side, line, at }, peek, s = 1) => {
    const half = 30 * s, tall = 84 * s;
    if (side === 'top') return { x: at, y: line + tall - peek, keep: { bottom: line }, box: { left: at - half, top: line - peek, width: 2 * half, height: peek } };
    if (side === 'left') return { x: line - peek + half, y: at, keep: { right: line }, box: { left: line - peek, top: at - tall, width: peek, height: tall } };
    return { x: line + peek - half, y: at, keep: { left: line }, box: { left: line, top: at - tall, width: peek, height: tall } };
  };
})();
