// Experience, achievements, daily tasks, presents and small finds. Counts only what the person does with the pet, never which pages they visit.
(() => {
  const T = (globalThis.Thunder ??= {});
  const XP = { screenshot: 5, note: 3, save: 3, focus: 25, pet: 1, command: 1, photo: 5, trick: 1, dress: 1, game: 5, dizzy: 0, offline: 0, little: 8 }, TASK_XP = 10;
  T.CARD = 10;                // stamps on a card
  T.FRIEND_AT = 20;           // achievements before Nova joins
  // Everything that has to be earned. What is not listed here is free.
  T.GIFTS = {
    'hat:beret': 'Beret', 'hat:party': 'Party hat', 'hat:scholar': 'Scholar cap', 'hat:headphones': 'Headphones', 'hat:crown': 'Crown', 'hat:bow': 'Bow',
    'hat:catears': 'Cat ears', 'hat:bunnyears': 'Bunny ears', 'hat:detective': 'Detective hat', 'hat:visor': 'Player visor', 'hat:rainbow': 'Rainbow', 'hat:jester': 'Jester hat', 'hat:cake': 'Birthday cake', 'hat:ufo': 'Flying saucer',
    'clothes:knight': 'Knight armour', 'clothes:galaxy': 'Galaxy suit', 'clothes:royal': 'Royal robe', 'clothes:gingerbread': 'Gingerbread suit',
    'neck:star': 'Star pendant', 'neck:candy': 'Sweets necklace', 'face:pixel': 'Pixel shades', 'face:cinema': '3D glasses', 'back:dragon': 'Dragon wings', 'back:guitar': 'Guitar',
    'trick:juggle': 'Juggling trick', 'trick:magic': 'Magic trick', 'trick:spin': 'Spinning trick',
    'scene:Beach': 'Beach photo background', 'scene:Space': 'Space photo background', 'scene:Castle': 'Castle photo background', 'scene:Candyland': 'Candyland photo background',
    'hover:hearts': 'Floating hearts hover effect', 'hover:bubbles': 'Bubbles hover effect', 'character:nova': 'Nova, a new friend',
  };
  T.LEVEL_GIFTS = { 3: 'scene:Beach', 5: 'hover:hearts', 7: 'hat:catears', 9: 'trick:spin', 12: 'scene:Castle', 15: 'clothes:royal' };
  T.MYSTERY = ['hat:cake', 'hat:jester', 'hat:ufo', 'neck:candy', 'back:guitar', 'face:cinema', 'clothes:gingerbread', 'scene:Candyland', 'hover:bubbles'];

  const A = (group, id, label, about, key, n, gift, secret) => ({ group, id, label, about, need: [key, n], gift, secret });
  T.ACHIEVEMENTS = [
    A('Together', 'friend', 'Best friends', 'Pat your buddy 20 times', 'pet', 20, 'hat:bow'),
    A('Together', 'inseparable', 'Inseparable', 'Pat your buddy 100 times', 'pet', 100, 'hat:rainbow'),
    A('Together', 'show', 'Show-off', 'Ask for 10 tricks', 'trick', 10),
    A('Together', 'model', 'Model pet', 'Take a photo of your buddy', 'photo', 1),
    A('Together', 'dressed', 'Best dressed', 'Wear a hat, clothes, neckwear, glasses and something on the back at once', 'full', 1),
    A('Together', 'week', 'Old friends', 'Spend 7 different days together', 'days', 7, 'scene:Space'),
    A('Together', 'month', 'Written in the stars', 'Spend 30 different days together', 'days', 30, 'clothes:galaxy'),
    A('Playing', 'player', 'Player two', 'Play a game together', 'game', 1, 'trick:juggle'),
    A('Playing', 'allround', 'All-rounder', 'Try all five games', 'games', 5, 'hat:visor'),
    A('Playing', 'regular', 'Game night', 'Play 25 games', 'game', 25, 'clothes:knight'),
    A('Playing', 'sport', 'Good sport', 'Finish 5 games without winning', 'lost', 5, 'face:pixel'),
    A('Playing', 'winner', 'Winning streak', 'Win 10 games', 'win', 10, 'neck:star'),
    A('Playing', 'treats', 'Full tummy', 'Catch 100 treats', 'treats', 100, 'hat:bunnyears'),
    A('Playing', 'found', 'Case closed', 'Find your buddy 15 times', 'found', 15, 'hat:detective'),
    A('Playing', 'memory', 'Copycat', 'Copy 25 rounds of moves', 'moves', 25, 'trick:magic'),
    A('Playing', 'hands', 'Lucky hand', 'Play rock, paper, scissors 5 times', 'play:rps', 5),
    A('Playing', 'rows', 'Three in a row', 'Play tic-tac-toe 5 times', 'play:oxo', 5),
    A('Getting things done', 'cheese', 'Say cheese', 'Take your first screenshot', 'screenshot', 1, 'hat:beret'),
    A('Getting things done', 'packed', 'Packed lunch', 'Put 5 things in the backpack', 'save', 5, 'hat:party'),
    A('Getting things done', 'library', 'Tiny librarian', 'Save 25 things', 'save', 25, 'hat:scholar'),
    A('Getting things done', 'focused', 'Page turner', 'Finish a focus session', 'focus', 1, 'hat:headphones'),
    A('Getting things done', 'deep', 'Deep reader', 'Finish 10 focus sessions', 'focus', 10, 'hat:crown'),
    A('Getting things done', 'parent', 'Proud parent', 'Finish a scheduled task in time', 'little', 1),
    A('Getting things done', 'family', 'Big family', 'Finish 15 scheduled tasks in time', 'little', 15),
    A('Getting things done', 'pilot', 'Command pilot', 'Run 15 commands', 'command', 15),
    A('Collecting', 'todo', 'Nicely done', 'Finish 3 daily tasks', 'task', 3),
    A('Collecting', 'fullday', 'A full day', 'Finish all three tasks in one day', 'fullday', 1),
    A('Collecting', 'busy', 'Busy bee', 'Finish 30 daily tasks', 'task', 30, 'back:dragon'),
    A('Collecting', 'card', 'Stamp collector', 'Fill a stamp card', 'cards', 1),
    A('Collecting', 'finds', 'Treasure hunter', 'Collect 5 different finds', 'finds', 5),
    A('Collecting', 'museum', 'Little museum', 'Collect all 10 finds', 'finds', 10),
    A('Secrets', 'owl', 'Night owl', 'Do something together between midnight and 5 in the morning', 'late', 1, null, true),
    A('Secrets', 'dizzy', 'Whoops', 'Shake your buddy until they are dizzy', 'dizzy', 1, null, true),
    A('Secrets', 'offline', 'Still here', 'Lose the internet together', 'offline', 1, null, true),
    A('Secrets', 'same', 'Great minds', 'Pick the same hand three times in one game', 'same', 1, null, true),
  ];
  // One from each group is dealt every day.
  const K = (id, label, key, n) => ({ id, label, need: [key, n] });
  T.TASKS = {
    care: [K('pats', 'Pat your buddy 3 times', 'pet', 3), K('tricks', 'Ask for 2 tricks', 'trick', 2), K('outfit', 'Try a different outfit', 'dress', 1), K('photo', 'Take a photo of your buddy', 'photo', 1)],
    play: [K('two', 'Play 2 games', 'game', 2), K('catch', 'Play Catch the treats', 'play:catch', 1), K('hide', 'Play Hide and seek', 'play:hide', 1), K('copy', 'Play Copy me', 'play:copy', 1), K('rps', 'Play Rock, paper, scissors', 'play:rps', 1), K('oxo', 'Play Tic-tac-toe', 'play:oxo', 1)],
    useful: [K('shot', 'Take a screenshot', 'screenshot', 1), K('save', 'Put something in the backpack', 'save', 1), K('note', 'Write a note', 'note', 1), K('little', 'Finish a scheduled task', 'little', 1), K('focus', 'Finish a focus session', 'focus', 1), K('command', 'Run a command', 'command', 1)],
  };
  const ALL_TASKS = Object.values(T.TASKS).flat();
  T.FINDS = ['Smooth pebble', 'Acorn cap', 'Blue button', 'Lost key', 'Sea shell', 'Shiny bolt', 'Four-leaf clover', 'Paper star', 'Moon rock', 'Golden biscuit'];
  const GAMES = ['catch', 'hide', 'copy', 'rps', 'oxo'];

  T.level = (xp) => Math.floor(Math.sqrt(xp / 25)) + 1;
  T.levelStart = (level) => 25 * (level - 1) ** 2;
  const any = (list, random) => list[Math.min(list.length - 1, Math.floor(random() * list.length))];
  const dayOf = (now) => { const d = new Date(now); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

  // Fills in what older versions did not save, and deals new tasks when the date changes. Stamps are never taken away.
  T.today = (before, random = Math.random, now = Date.now()) => {
    const p = { since: now, xp: 0, counts: {}, done: [], finds: {}, stamps: 0, presents: 0, gifts: [], best: {}, day: null, ...structuredClone(before ?? {}) };
    if (p.day?.key !== dayOf(now)) p.day = { key: dayOf(now), tasks: Object.values(T.TASKS).map((group) => any(group, random).id), counts: {}, done: [] };
    return p;
  };
  T.tasksOf = (p) => p.day.tasks.map((id) => ALL_TASKS.find((t) => t.id === id)).filter(Boolean).map((t) => ({ ...t, have: Math.min(p.day.counts[t.need[0]] ?? 0, t.need[1]), done: p.day.done.includes(t.id) }));
  T.have = (p, key) => (key === 'finds' ? Object.keys(p.finds ?? {}).length : key === 'games' ? GAMES.filter((g) => p.counts[`play:${g}`]).length : p.counts[key] ?? 0);

  T.unlocked = (p) => [...new Set([...T.ACHIEVEMENTS.filter((a) => a.gift && p?.done?.includes(a.id)).map((a) => a.gift),
    ...Object.entries(T.LEVEL_GIFTS).filter(([level]) => T.level(p?.xp ?? 0) >= level).map(([, gift]) => gift), ...(p?.gifts ?? []), ...((p?.done?.length ?? 0) >= T.FRIEND_AT ? ['character:nova'] : [])])];
  T.isOpen = (p, kind, id) => !Object.hasOwn(T.GIFTS, `${kind}:${id}`) || T.unlocked(p).includes(`${kind}:${id}`);
  // How to earn something, in words.
  T.howTo = (gift) => {
    const a = T.ACHIEVEMENTS.find((x) => x.gift === gift), level = Object.keys(T.LEVEL_GIFTS).find((l) => T.LEVEL_GIFTS[l] === gift);
    return a ? a.about : level ? `Reach level ${level}` : gift === 'character:nova' ? `Earn ${T.FRIEND_AT} achievements` : 'Comes in a present';
  };

  // what: a kind, or { kind, ...details }.
  T.award = (before, what, random = Math.random, now = Date.now()) => {
    const { kind, game, won, score = 0, same, full } = typeof what === 'string' ? { kind: what } : what;
    const p = T.today(before, random, now), had = new Set(T.unlocked(p)), was = T.level(p.xp), news = [], small = [];
    if (!Object.hasOwn(XP, kind) || (kind === 'game' && !GAMES.includes(game))) return { progress: p, news, gifts: [], big: false };
    const count = (key, n = 1) => { p.counts[key] = (p.counts[key] ?? 0) + n; p.day.counts[key] = (p.day.counts[key] ?? 0) + n; };
    p.xp += XP[kind]; count(kind);
    if (p.lastDay !== p.day.key) { p.lastDay = p.day.key; count('days'); }
    if (new Date(now).getHours() < 5) count('late');
    if (kind === 'dress' && full) count('full');
    if (kind === 'game') {
      count(`play:${game}`); count(won ? 'win' : 'lost'); if (same) count('same');
      const tally = { catch: 'treats', hide: 'found', copy: 'moves' }[game]; if (tally) count(tally, score);
      if (score > (p.best[game] ?? 0)) p.best[game] = score;
    }
    for (const t of T.tasksOf(p)) if (!t.done && t.have >= t.need[1]) {
      p.day.done.push(t.id); p.xp += TASK_XP; p.stamps++; count('task');
      if (p.day.done.length === p.day.tasks.length) count('fullday');
      if (p.stamps >= T.CARD) { p.stamps = 0; p.presents++; count('cards'); news.push('Your stamp card is full! A present is waiting for you.'); } else small.push(`Task done! That is a stamp: ${p.stamps} of ${T.CARD}.`);
    }
    if (kind === 'focus' || (kind !== 'pet' && random() < 0.08)) { const f = any(T.FINDS, random); p.finds[f] = (p.finds[f] ?? 0) + 1; small.push(`Found something: ${f.toLowerCase()}.`); }
    for (const a of T.ACHIEVEMENTS) if (!p.done.includes(a.id) && T.have(p, a.need[0]) >= a.need[1]) { p.done.push(a.id); news.push(`${a.label}!${a.gift ? ` You unlocked: ${T.GIFTS[a.gift].toLowerCase()}.` : ''}`); }
    const level = T.level(p.xp), gifts = T.unlocked(p).filter((g) => !had.has(g));
    if (level > was) { const got = Object.entries(T.LEVEL_GIFTS).filter(([l]) => l > was && l <= level).map(([, g]) => T.GIFTS[g].toLowerCase()); news.push(`Level ${level}!${got.length ? ` You unlocked: ${got.join(', ')}.` : ''}`); }
    if (gifts.includes('character:nova')) news.unshift('Somebody new wants to meet you! Look in Settings, under Buddy.');
    return { progress: p, news: [...news, ...small], gifts, big: news.length > 0 };
  };

  // Something not yet owned, or points once there is nothing left.
  T.openPresent = (before, random = Math.random, now = Date.now()) => {
    const p = T.today(before, random, now);
    if (!p.presents) return { progress: p, gift: null, points: 0 };
    p.presents--;
    const left = T.MYSTERY.filter((g) => !p.gifts.includes(g));
    if (!left.length) { p.xp += 100; return { progress: p, gift: null, points: 100 }; }
    const gift = any(left, random); p.gifts.push(gift);
    return { progress: p, gift, points: 0 };
  };
})();
