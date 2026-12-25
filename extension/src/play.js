// The games on the page. A dimmed stage lies under the buddy; the page underneath is left alone.
(() => {
  const T = (globalThis.Thunder ??= {});
  const LINE = '#221f3d';
  const KEY = { b: '#dfa35c', B: '#b87a3a', k: LINE, r: '#ff5d73', R: '#c93a55', g: '#62c07a', G: '#3f945a', y: '#ffd84a', Y: '#f2a32c', w: '#ffffff', c: '#7cc4f4', C: '#4a90d9', s: '#c9cfe6', S: '#9aa2c4', p: '#ff9dbd', t: '#fff0c0' };
  const ART = {
    biscuit: ['..bbbbb..', '.bbbbkbb.', 'bbkbbbbbb', 'bbbbbbbkb', 'bbbbkbbbb', 'bkbbbbbbb', 'bbbbbbkbb', '.BbbbbbB.', '..BBBBB..'],
    berry: ['...g.g...', '..ggggg..', '.rrgggrr.', 'rrrrgrrrr', 'rtrrrrrtr', 'rrrrtrrrr', '.rrrrrrr.', '..RrtrR..', '...RRR...', '....R....'],
    fish: ['.....cc.......', '...cccccc...c.', '..cccccccc.cc.', '.ckccccccccc..', '.cccccccccccc.', '..CcccccCC.CC.', '...CCCCC....C.'],
    star: ['.....y.....', '....yyy....', '....yyy....', 'yyyyyyyyyyy', '.yyywywyyy.', '..yyyyyyy..', '..yyyyyyy..', '.YyyyYyyyY.', '.YYY...YYY.'],
    sock: ['sssss....', 'rrrrr....', 'sssss....', 'rrrrr....', 'sssss....', 'sssssss..', '.sssssss.', '..sssssss', '..SSSSSSS', 'c...c...c'],
    rock: ['....ssss....', '..ssssssss..', '.ssswssssss.', '.sswssssssss', 'ssssssssSsss', 'sssssssSsssS', '.SsssssssSS.', '..SSSSSSSS..'],
    paper: ['wwwwwwww..', 'wssssssww.', 'wwwwwwwwww', 'wsssssssww', 'wwwwwwwwww', 'wssssssssw', 'wwwwwwwwww', 'wssssswwww', 'wwwwwwwwww'],
    scissors: ['s.......s', 'ss.....ss', '.ss...ss.', '..ss.ss..', '...sss...', '...sSs...', '.rrr.rrr.', 'r..r.r..r', 'r..r.r..r', '.rr...rr.'],
    you: ['pp.....pp', 'ppp...ppp', '.ppp.ppp.', '..ppppp..', '...ppp...', '..ppppp..', '.ppp.ppp.', 'ppp...ppp', 'pp.....pp'],
    pet: ['..cc.cc..', '..cc.cc..', 'cc..c..cc', 'cc.ccc.cc', '..ccccc..', '.ccccccc.', '.ccccccc.', '.CCcCcCC.'],
    heart: ['.rr.rr.', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'],
  };
  // A small outlined picture. size: how many pixels each block is.
  T.picture = (name, size = 3) => {
    const rows = ART[name], w = rows[0].length + 2, c = T.el('canvas', { width: w, height: rows.length + 2, className: 'pic', 'aria-hidden': 'true' }), g = c.getContext('2d');
    c.style.cssText = `width:${w * size}px;height:${(rows.length + 2) * size}px;image-rendering:pixelated`;
    const each = (fn) => rows.forEach((row, y) => [...row].forEach((k, x) => k !== '.' && fn(x + 1, y + 1, k)));
    g.fillStyle = LINE; each((x, y) => { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); }); each((x, y, k) => { g.fillStyle = KEY[k]; g.fillRect(x, y, 1, 1); });
    return c;
  };
  const CSS = `
    @keyframes dim{from{opacity:0}} @keyframes rise{to{opacity:0;transform:translateY(-34px)}}
    .ui{
    .stage{position:absolute;inset:0;pointer-events:auto;background:rgba(24,20,58,.55);overflow:hidden;touch-action:none;outline:none;user-select:none;animation:dim .2s ease-out} .stage.shut{background:#18143a}
    
    .hud{left:50%;top:10px;transform:translateX(-50%);display:flex;align-items:center;gap:14px;padding:6px 8px 6px 14px;white-space:nowrap;max-width:calc(100vw - 24px)} .hud b{font-size:15px} .hud span{display:flex;align-items:center;gap:4px;min-width:30px;font-weight:700;font-variant-numeric:tabular-nums} .hud .off{filter:grayscale(1);opacity:.35} .hud button{padding:4px;line-height:0} .hud button:hover{background:var(--hot)}
    .treat{position:absolute;left:0;top:0;will-change:transform} .plus{position:absolute;color:#fff;font-weight:700;font-size:18px;text-shadow:0 2px 0 #221f3d,2px 0 0 #221f3d,-2px 0 0 #221f3d,0 -2px 0 #221f3d;animation:rise .7s ease-out forwards;pointer-events:none}
    
    .board{left:50%;transform:translateX(-50%);padding:12px 14px;text-align:center;max-width:calc(100vw - 24px)} .board p{margin:0 0 10px;min-height:19px;font-weight:700} .board .set{display:flex;gap:8px;justify-content:center}
    .big{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;width:84px;height:80px;background:var(--card)!important;border:2px solid var(--line)!important;font-size:12px!important;font-weight:700!important} .big:hover:not(:disabled),.big.lit{background:var(--hot)!important} .big.lit{transform:translateY(3px)} .big:disabled{cursor:default}
    .oxo{display:grid;grid-template-columns:repeat(3,64px);gap:6px;justify-content:center} .oxo .big{width:64px;height:64px} .oxo .won{background:var(--hot)!important}
    .hand{padding:9px 11px;animation:pop .14s ease-out} .hand canvas{display:block}
    .spot{position:absolute;opacity:0} .spot:focus-visible{opacity:1} .stage .count{position:absolute;inset:0;display:grid;place-items:center;color:#fff;font-size:30px;line-height:40px;font-weight:700;text-align:center;padding:20px}
    .end{left:50%;top:50%;transform:translate(-50%,0);padding:16px 20px;text-align:center;width:300px;max-width:calc(100vw - 24px)} .end strong{display:block;font-size:20px;line-height:26px;margin-bottom:4px} .end p{margin:0 0 12px} .end div{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
    @media (prefers-reduced-motion:reduce){.stage,.hand,.plus{animation:none}}}`;

  // before: the stage goes under this. report: tells the rest that a game is over and answers with the best score.
  T.createGames = ({ root, before, listen, view, ledges, size, body, noise, report, onStart, onEnd, more, hops = () => false }) => {
    const { el, icon, clamp } = T;
    const wrap = el('div', { className: 'ui' }); before.before(el('style', { textContent: CSS }), wrap);
    let game = null;
    const name = () => game?.id ?? null;

    function start(id) {
      stop(true);
      // Looked up first: once the stage is there, it covers everything.
      const back = document.activeElement, boxes = id === 'hide' ? ledges().map((l) => l.box) : [], label = T.GAMES[id].label;
      const hud = el('span', {}), stage = el('div', { className: 'stage', role: 'dialog', 'aria-modal': 'true', 'aria-label': label, tabIndex: -1 },
        el('div', { className: 'box hud' }, el('b', {}, label), hud, el('button', { 'aria-label': 'Stop playing', on: { click: () => stop() } }, icon('close', 16))));
      const me = game = { id, boxes, stage, hud, back, act: 'idle', since: performance.now(), clip: '', timers: new Set(), over: false, step: null, key: null };
      me.alive = () => game === me;
      me.later = (ms, fn) => { const t = setTimeout(() => { me.timers.delete(t); if (me.alive()) fn(); }, ms); me.timers.add(t); };
      me.pose = (act, again) => { if (act !== me.act || again) { me.act = act; me.since = performance.now(); } };
      me.tell = (text) => { me.live.textContent = text; };
      me.live = el('div', { role: 'status', 'aria-live': 'polite', style: 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)' }); stage.append(me.live);
      wrap.replaceChildren(stage); onStart(); stage.focus({ preventScroll: true });
      GAMES[id](me);
    }
    function stop(quietly) {
      if (!game) return;
      const me = game; game = null;
      for (const t of me.timers) clearTimeout(t);
      wrap.replaceChildren(); onEnd(quietly);
      if (me.back?.isConnected && me.back !== document.body) me.back.focus?.({ preventScroll: true });
    }
    // Ends with a card. result: { won, score, same }.
    async function finish(me, head, text, { won = false, score = 0, same = false } = {}) {
      if (!me.alive() || me.over) return;
      me.over = true; me.step = null; me.key = null; me.clip = '';
      me.pose(won ? 'celebrate' : 'sulk'); noise(won ? 'cheer' : 'aww');
      for (const n of [...me.stage.children]) if (!n.matches('.hud') && n !== me.live) n.remove();
      const best = el('span', {}), again = el('button', { className: 'btn', on: { click: () => start(me.id) } }, 'Play again');
      const card = el('div', { className: 'box end' }, el('strong', {}, head), el('p', {}, text, best), el('div', {}, again, el('button', { className: 'btn', on: { click: () => { stop(); more(); } } }, 'Other games'), el('button', { className: 'btn', on: { click: () => stop() } }, 'Done')));
      me.stage.append(card); me.on = card; me.tell(`${head} ${text}`); again.focus({ preventScroll: true });
      const r = await report({ game: me.id, won, score, same });
      if (me.alive() && ['catch', 'copy'].includes(me.id) && r?.best) best.textContent = ` Your best: ${r.best}.`;
    }

    const board = (me, ...kids) => { const line = el('p', {}), box = el('div', { className: 'box board' }, line, ...kids); me.stage.append(box); me.on = box; me.ask = (text) => { line.textContent = text; me.tell(text); }; return box; };
    const big = (pic, label, click, props = {}) => el('button', { className: 'big', ...props, on: { click } }, pic, label);

    const GAMES = {
      catch(me) {
        const { width, height } = view(), s = size(), g = me.rules = T.createCatch({ width, height, half: 36 * s + 14, top: 88 * s });
        const shown = new Map(), score = el('b', {}), clock = el('b', {}), hearts = Array.from({ length: g.hearts }, () => T.picture('heart', 2)); let keys = { left: false, right: false }, to = body.x, flash = 0;
        me.hud.style.gap = '9px'; me.hud.append(score, el('span', {}, ...hearts), clock);
        const intro = el('div', { className: 'count' }, T.GAMES.catch.how); me.stage.append(intro); me.later(2200, () => intro.remove());
        const aim = (e) => { to = e.clientX; }; me.stage.addEventListener('pointermove', aim); me.stage.addEventListener('pointerdown', aim);
        me.key = (k, down) => { const way = { ArrowLeft: 'left', ArrowRight: 'right', a: 'left', d: 'right' }[k]; if (!way) return false; keys[way] = down; to = body.x; return true; };
        body.x = clamp(body.x, 30, width - 30);
        me.step = (dt, now) => {
          const run = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), reach = 0.72 * dt, was = body.x;
          if (run) { body.x += run * reach; to = body.x; } else body.x += clamp(to - body.x, -reach, reach);
          body.x = clamp(body.x, 26, Math.max(26, view().width - 26)); body.y = view().height;
          const moved = body.x - was; if (Math.abs(moved) > 0.5) body.facing = Math.sign(moved);
          if (now > flash) me.pose(Math.abs(moved) > 0.5 ? 'walk' : 'sit');
          for (const what of g.step(dt, body.x)) {
            if (what === 'over') { me.later(0, () => finish(me, g.won ? 'Yum! What a catch!' : g.hearts ? 'Time is up!' : 'Too many socks!', `You caught ${g.score}.`, { won: g.won, score: g.score })); continue; }
            noise({ yum: 'yum', star: 'cheer', ouch: 'ouch' }[what]); me.pose(what === 'ouch' ? 'startled' : 'clap', true); flash = now + 260;
            const plus = el('div', { className: 'plus', style: `left:${body.x - 14}px;top:${body.y - 120 * s}px` }, { yum: '+1', star: '+3', ouch: 'Yuck!' }[what]); me.stage.append(plus); me.later(700, () => plus.remove());
          }
          for (const i of g.items) { let c = shown.get(i.id); if (!c) { c = T.picture(i.kind, 3); c.classList.add('treat'); shown.set(i.id, c); me.stage.append(c); } c.style.transform = `translate(${Math.round(i.x - c.width * 1.5)}px,${Math.round(i.y - c.height * 1.5)}px)`; }
          for (const [id, c] of shown) if (!g.items.some((i) => i.id === id)) { c.remove(); shown.delete(id); }
          score.textContent = `${g.score} of ${T.CATCH.goal}`; clock.textContent = `${Math.max(0, Math.ceil(g.left / 1000))} s`; hearts.forEach((h, n) => h.classList.toggle('off', n >= g.hearts));
        };
      },

      hide(me) {
        const s = size(), spots = me.spots = T.hidingSpots(me.boxes, view(), s), used = new Set(), found = el('b', {}); let round = 0, wrong = 0, spot, began;
        me.hud.append(found);
        me.stage.addEventListener('click', (e) => { if (e.target === me.stage && spot) { wrong++; noise('tick'); const no = el('div', { className: 'plus', style: `left:${e.clientX - 20}px;top:${e.clientY - 12}px` }, 'Not here!'); me.stage.append(no); me.later(700, () => no.remove()); } });
        const next = () => {
          for (const b of me.stage.querySelectorAll('.spot,.count')) b.remove();
          found.textContent = `Found ${round} of 3`; spot = null; me.clip = 'none'; me.stage.classList.add('shut');
          const text = round ? 'Again! Close your eyes...' : `${T.GAMES.hide.how} Close your eyes...`; me.stage.append(el('div', { className: 'count' }, text)); me.tell(text);
          const fresh = spots.filter((x) => !used.has(x)), pool = fresh.length ? fresh : spots, inside = pool.filter((x) => !x.wall), from = inside.length && Math.random() < 0.75 ? inside : pool, pick = from[Math.floor(Math.random() * from.length)];
          used.add(pick);
          me.later(round ? 1500 : 2600, () => {
            me.stage.classList.remove('shut'); me.stage.querySelector('.count')?.remove(); spot = pick; began = performance.now(); me.tell('Ready! Where are they?');
            // A button for every hiding place, so the keyboard can look too.
            for (const [n, x] of spots.entries()) { const b = T.hiddenAt(x, 30 * s, s).box, here = x === spot; const look = el('button', { className: 'spot btn', 'aria-label': `Look in hiding place ${n + 1}`, style: `left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px`, data: { here }, on: { click: () => { if (here) hit(); else { wrong++; me.tell('Not here!'); noise('tick'); look.disabled = true; } } } }); me.stage.append(look); }
          });
        };
        const hit = () => {
          if (!spot) return;
          spot = null; round++; me.clip = ''; found.textContent = `Found ${round} of 3`; noise('peek'); me.tell('Found!'); for (const b of me.stage.querySelectorAll('.spot')) b.remove(); me.stage.focus({ preventScroll: true });
          const v = view(); body.x = clamp(body.x, 50 * s, v.width - 50 * s); body.y = clamp(body.y, 110 * s, v.height); me.pose('startled', true); me.later(700, () => me.pose('giggle'));
          me.later(1700, () => (round < 3 ? next() : finish(me, 'You found them every time!', wrong ? `With ${wrong} wrong ${wrong === 1 ? 'guess' : 'guesses'}.` : 'Without one wrong guess!', { won: true, score: 3 })));
        };
        me.hit = hit;
        me.step = (dt, now) => {
          if (!spot) return;
          const age = now - began, side = spot.side === 'top' ? 22 : 17, peek = (side + Math.min(24, age / 900) + (age % 4200 < 700 ? Math.sin((age % 4200) / 700 * Math.PI) * 7 : 0)) * s, h = T.hiddenAt(spot, peek, s);
          body.x = h.x; body.y = h.y; body.facing = spot.side === 'left' ? -1 : 1; me.pose('sit');
          const far = 4000, l = (h.keep.left ?? h.x - far) - h.x, r = (h.keep.right ?? h.x + far) - h.x, b = (h.keep.bottom ?? h.y + far) - h.y;
          me.clip = `polygon(${l}px ${-far}px,${r}px ${-far}px,${r}px ${b}px,${l}px ${b}px)`;
          const here = me.stage.querySelector('[data-here=true]'); if (here) Object.assign(here.style, { left: `${h.box.left}px`, top: `${h.box.top}px`, width: `${h.box.width}px`, height: `${h.box.height}px` });
        };
        me.clip = 'none'; next();
      },

      copy(me) {
        const g = me.rules = T.createCopy(), moves = [['wave', 'Wave', 'hand'], ['exercise', 'Jump', 'up'], ['sing', 'Sing', 'music'], ['shy', 'Blush', 'heart']], round = el('b', {}); let mine = false;
        const buttons = moves.map(([, label, pic], i) => big(icon(pic, 27), label, () => press(i), { data: { move: i } }));
        me.hud.append(round); board(me, el('div', { className: 'set' }, ...buttons)); me.pose('sit');
        const light = (i, ms) => { buttons[i].classList.add('lit'); noise(`note${i}`); me.pose(moves[i][0], true); me.later(ms, () => { buttons[i].classList.remove('lit'); me.pose('sit'); }); };
        const turn = (on) => { mine = on; me.mine = on; for (const b of buttons) b.disabled = !on; if (on) { me.ask('Your turn!'); buttons[0].focus({ preventScroll: true }); } else me.stage.focus({ preventScroll: true }); };
        const show = (text = 'Watch me...') => {
          round.textContent = `Round ${g.rounds + 1} of ${T.COPY.rounds}`; turn(false); me.ask(text);
          const each = Math.max(480, 860 - g.list.length * 45); g.list.forEach((m, n) => me.later(900 + n * each, () => light(m, each - 160))); me.later(900 + g.list.length * each, () => turn(true));
        };
        const press = (i) => {
          if (!mine) return;
          const r = g.press(i); if (r === 'good' || r === 'round' || (r === 'over' && g.won)) light(i, 260);
          if (r === 'round') { turn(false); me.ask(['Yes!', 'Well done!', 'Perfect!'][g.rounds % 3]); me.later(900, () => { g.grow(); show(); }); }
          if (r === 'again') { noise('ouch'); me.pose('startled', true); turn(false); me.ask('Nearly! Watch once more.'); me.later(1100, () => show('Nearly! Watch once more.')); }
          if (r === 'over') { turn(false); me.later(500, () => finish(me, g.won ? (g.rounds === T.COPY.rounds ? 'A perfect memory!' : 'You really are a copycat!') : 'Oops, that was not it!', `You copied ${g.rounds} ${g.rounds === 1 ? 'round' : 'rounds'}.`, { won: g.won, score: g.rounds })); }
        };
        me.key = (k, down) => { const i = '1234'.indexOf(k); if (i < 0 || !k) return false; if (down) press(i); return true; };
        g.grow(); show(`${T.GAMES.copy.how}`);
      },

      rps(me) {
        const wins = [0, 0], tally = el('b', {}), row = T.HANDS.map((h) => big(T.picture(h, 3), h[0].toUpperCase() + h.slice(1), () => pick(h), { data: { hand: h } })); let busy = false, same = 0, bubble;
        const count = () => { tally.textContent = `You ${wins[0]}, buddy ${wins[1]}`; };
        me.hud.append(tally); count(); board(me, el('div', { className: 'set' }, ...row)); me.pose('sit'); me.ask(T.GAMES.rps.how); row[0].focus({ preventScroll: true });
        const pick = (mine) => {
          if (busy) return; busy = true; bubble?.remove(); for (const b of row) { b.disabled = true; b.classList.toggle('lit', b.dataset.hand === mine); }
          me.stage.focus({ preventScroll: true }); me.ask('Rock...'); me.pose('dance'); noise('tick'); me.later(330, () => { me.ask('Paper...'); noise('tick'); }); me.later(660, () => { me.ask('Scissors...'); noise('tick'); });
          me.later(1000, () => {
            const theirs = T.HANDS[Math.floor(Math.random() * 3)], r = T.beats(mine, theirs); if (r) wins[r > 0 ? 0 : 1]++; else same++;
            bubble = el('div', { className: 'box hand', style: `left:${body.x + 52 * size()}px;top:${body.y - 96 * size()}px` }, T.picture(theirs, 4)); me.stage.append(bubble); count();
            me.pose(r > 0 ? 'startled' : r < 0 ? 'celebrate' : 'giggle', true); noise(r > 0 ? 'yum' : r < 0 ? 'giggle' : 'pop');
            me.ask(r ? `${theirs[0].toUpperCase() + theirs.slice(1)}! ${r > 0 ? 'You win this one.' : 'My point!'}` : `${theirs[0].toUpperCase() + theirs.slice(1)} too! Great minds.`);
            me.later(1500, () => { if (Math.max(...wins) === 3) return finish(me, wins[0] === 3 ? 'You win!' : 'Your buddy wins!', `${wins[0]} to ${wins[1]}.`, { won: wins[0] === 3, score: wins[0], same: same >= 3 }); busy = false; me.pose('sit'); for (const b of row) { b.disabled = false; b.classList.remove('lit'); } me.ask('Again! Pick one.'); row[T.HANDS.indexOf(mine)].focus({ preventScroll: true }); });
          });
        };
        me.key = (k, down) => { const h = T.HANDS['123'.indexOf(k)]; if (!h || !k) return false; if (down) pick(h); return true; };
      },

      oxo(me) {
        const cells = Array(9).fill(null), where = (i) => `${['Top', 'Middle', 'Bottom'][Math.floor(i / 3)]} ${['left', 'middle', 'right'][i % 3]}`; let mine = false;
        const grid = cells.map((_, i) => el('button', { className: 'big', 'aria-label': `${where(i)}, empty`, data: { cell: i }, on: { click: () => put(i) } }));
        board(me, el('div', { className: 'oxo' }, ...grid));
        const mark = (i, who) => { cells[i] = who; grid[i].append(T.picture(who, 4)); grid[i].setAttribute('aria-label', `${where(i)}, ${who === 'you' ? 'yours' : 'your buddy\'s'}`); noise(who === 'you' ? 'pop' : 'tick'); };
        const over = () => {
          const end = T.oxoEnd(cells); if (!end) return false;
          mine = false; for (const i of end.line) grid[i].classList.add('won'); me.pose(end.who === 'pet' ? 'celebrate' : end.who ? 'startled' : 'giggle');
          me.later(1300, () => finish(me, end.who === 'you' ? 'You win!' : end.who ? 'Your buddy wins!' : 'Nobody wins!', end.who === 'you' ? 'Three in a row.' : end.who ? 'Want another try?' : 'You are both too clever.', { won: end.who === 'you' }));
          return true;
        };
        const theirs = () => { mine = false; me.ask('Hmm, let me think...'); me.pose('think'); me.later(950, () => { mark(T.oxoMove(cells), 'pet'); if (!over()) yours(); }); };
        const yours = () => { mine = true; me.pose('sit'); me.ask('Your turn!'); const at = grid.indexOf(root.activeElement); if (at < 0) grid[4].focus({ preventScroll: true }); };
        const put = (i) => { if (!mine || cells[i]) return; mark(i, 'you'); if (!over()) theirs(); };
        me.key = (k, down) => { const at = grid.indexOf(root.activeElement), by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }[k]; if (!by) return false; if (down) grid[at < 0 ? 4 : (at + by + 9) % 9].focus({ preventScroll: true }); return true; };
        if (T.oxoFirst = !T.oxoFirst) { me.ask(T.GAMES.oxo.how); me.later(900, yours); me.pose('sit'); } else theirs();
      },
    };

    // Moves the buddy and says how to draw them.
    function frame(now, dt) {
      const me = game, s = size(), v = view();
      if (me.id === 'catch' && !me.over && !document.hasFocus()) dt = 0;          // waits while you are elsewhere
      if (me.on) {                                       // sitting on top of the board or the last card
        const h = me.on.offsetHeight, top = clamp((v.height - h) / 2 + 60 * s, Math.min(70 + 100 * s, v.height - h - 10), Math.max(60, v.height - h - 10));
        me.on.style.top = `${Math.round(top)}px`; body.x = v.width / 2; body.y = Math.round(top) - 4; body.facing = 1;
      }
      me.step?.(dt, now);
      if (game !== me) return null;
      return { act: me.act, since: me.since, clip: me.clip, lift: me.act === 'walk' && hops() ? T.hop(now - me.since).lift : 0 };
    }

    // While a game is on, keys belong to it. Shortcuts with Ctrl, Alt or Command still work.
    const key = (e) => {
      if (!game || e.ctrlKey || e.metaKey || e.altKey || !e.isTrusted) return;
      const down = e.type === 'keydown', all = [...game.stage.querySelectorAll('button:not(:disabled)')];
      e.stopImmediatePropagation();
      if (e.type === 'keypress') return;
      if (e.key === 'Escape') { e.preventDefault(); if (down) stop(); return; }
      if (e.key === 'Tab') { e.preventDefault(); if (down && all.length) all[(all.indexOf(root.activeElement) + (e.shiftKey ? -1 + (all.includes(root.activeElement) ? 0 : 1) : 1) + all.length) % all.length].focus({ preventScroll: true }); return; }
      if (game.key?.(e.key, down)) { e.preventDefault(); return; }
      if (!((e.key === 'Enter' || e.key === ' ') && all.includes(root.activeElement))) e.preventDefault();       // no typing into, or scrolling, the page
    };
    for (const type of ['keydown', 'keyup', 'keypress']) listen(window, type, key, { capture: true, passive: false });
    listen(wrap, 'wheel', (e) => e.preventDefault(), { passive: false });
    listen(wrap, 'contextmenu', (e) => e.preventDefault(), { passive: false });
    listen(window, 'resize', () => { if (game && game.id === 'hide' && !game.over) start('hide'); });
    return { start, stop, on: () => !!game, name, frame, now: () => game, theme: (dark) => wrap.classList.toggle('dark', dark) };
  };
})();
