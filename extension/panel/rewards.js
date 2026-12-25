// Rewards: today's tasks, the stamp card, presents, achievements and finds.
(() => {
  const T = globalThis.Thunder, P = T.panel, { el, icon } = T;
  const parts = (gift) => { const at = gift.indexOf(':'); return [gift.slice(0, at), gift.slice(at + 1)]; };
  // Puts on or tries out something earned, wherever it belongs.
  const useGift = async (gift) => {
    const [kind, id] = parts(gift), s = P.settings();
    if (T.SLOTS[kind]) { await P.save({ look: { ...s.look, [kind]: id } }); P.ask({ type: 'award', kind: 'dress' }); return P.say('Looking good!'); }
    if (kind === 'hover') { await P.save({ hover: id }); return P.say('Point at your buddy to see it.'); }
    if (kind === 'character') { await P.save({ characterId: id }); return P.say('Welcome, Nova!'); }
    if (kind === 'scene') return P.go('photo');
    return P.run(id);
  };
  const VERB = { hover: 'Use', character: 'Meet', scene: 'Open', trick: 'See it' };

  P.view('achievements', { title: 'Rewards', back: 'tools', async show(box) {
    const { pack, make } = await P.sprite(), nova = await P.sprite('nova'), small = el('canvas'), one = make(small);
    const friend = el('canvas'); nova.make(friend).draw({ animation: 'sit', time: 0, facing: 1, still: true });
    const cut = (from) => { const c = el('canvas', { width: 60, height: 62, className: 'prize' }); c.getContext('2d').drawImage(from, -12, -16); return c; };
    const picture = (gift) => { const [kind, id] = parts(gift); if (T.SLOTS[kind]) { one.draw({ animation: 'sit', time: 0, facing: 1, still: true, look: { [kind]: id } }); return cut(small); } if (kind === 'character') return cut(friend); return el('span', { className: 'prize' }, icon({ trick: { juggle: 'juggle', magic: 'wand' }[id] ?? 'redo', scene: 'photo', hover: 'heart' }[kind] ?? 'gift', 27)); };
    const meter = (have, of, label) => el('div', { className: 'bar', role: 'progressbar', 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': of, 'aria-valuenow': have }, el('i', { style: `width:${(have / of) * 100}%` }));
    const top = el('div'), rest = el('div'); box.append(top, rest); let opened = null;

    async function paint() {
      const p = await P.ask({ type: 'rewards' }), level = T.level(p.xp), from = T.levelStart(level), to = T.levelStart(level + 1), open = T.unlocked(p), next = Object.entries(T.LEVEL_GIFTS).find(([l]) => l > level);
      const tasks = T.tasksOf(p), got = opened && T.GIFTS[opened];
      top.replaceChildren(...[
        el('h2', {}, 'Today\'s tasks'),
        el('ul', { className: 'items tasks' }, ...tasks.map((t) => el('li', { data: { task: t.id, done: t.done } }, el('span', { className: `stamp${t.done ? ' on' : ''}` }, t.done ? icon('star', 18) : null), el('span', { className: 'grow' }, t.label), el('span', { className: 'soft' }, t.done ? 'Done' : `${t.have} of ${t.need[1]}`)))),
        el('p', { className: 'soft', style: 'margin-top:8px' }, 'Three new ones every day. Miss a day and you keep all your stamps.'),
        el('h2', {}, 'Stamp card'),
        el('div', { className: 'card', role: 'img', 'aria-label': `${p.stamps} of ${T.CARD} stamps` }, ...Array.from({ length: T.CARD }, (_, i) => el('span', { className: `stamp${i < p.stamps ? ' on' : ''}` }, i < p.stamps ? icon('star', 18) : i === T.CARD - 1 ? icon('gift', 18) : null))),
        p.presents ? el('div', { className: 'present' }, icon('gift', 45), el('div', {}, el('strong', {}, p.presents > 1 ? `${p.presents} presents are waiting!` : 'A present is waiting!'), P.button('Open it', async () => { const r = await P.ask({ type: 'open-present' }); opened = r.gift; if (!r.gift) P.say(`${r.points} points! You already have every surprise.`); await paint(); }, { className: 'main', data: { open: '' } }))) : null,
        got ? el('div', { className: 'present', data: { got: opened } }, picture(opened), el('div', {}, el('strong', {}, `${got}!`), P.button(T.SLOTS[parts(opened)[0]] ? 'Wear it' : VERB[parts(opened)[0]], () => useGift(opened)))) : null,
      ].filter(Boolean));
      const groups = [...new Set(T.ACHIEVEMENTS.map((a) => a.group))], isNova = open.includes('character:nova');
      const wearing = (gift) => { const [kind, id] = parts(gift); return T.SLOTS[kind] ? P.settings().look[kind] === id : kind === 'character' && P.settings().characterId === id; };
      const row = (a) => {
        const done = p.done.includes(a.id), hidden = a.secret && !done, pic = a.gift ? picture(a.gift) : el('span', { className: 'prize' }, icon(hidden ? 'lock' : 'star', 27));
        if (!done) pic.classList.add('dim');
        return el('li', { data: { id: a.id, done } }, pic, el('div', { className: 'grow' }, el('strong', {}, hidden ? '???' : a.label), el('span', { className: 'soft' }, hidden ? 'A secret. Keep exploring.' : a.about), hidden ? null : el('span', {}, done ? `Done${a.gift ? `. You have: ${T.GIFTS[a.gift].toLowerCase()}.` : '.'}` : `${Math.min(T.have(p, a.need[0]), a.need[1])} of ${a.need[1]}${a.gift ? `, for: ${T.GIFTS[a.gift].toLowerCase()}` : ''}`)),
          done && a.gift ? P.button(wearing(a.gift) ? 'Wearing' : VERB[parts(a.gift)[0]] ?? 'Wear', async (e) => { await useGift(a.gift); if (T.SLOTS[parts(a.gift)[0]]) e.target.textContent = 'Wearing'; }) : null);
      };
      rest.replaceChildren(
        el('h2', { style: 'margin-top:18px' }, `Level ${level}`), meter(p.xp - from, to - from, 'Progress to the next level'),
        el('p', { className: 'soft' }, `${to - p.xp} points to level ${level + 1}. Tasks, games and focus sessions give the most.${next ? ` At level ${next[0]}: ${T.GIFTS[next[1]].toLowerCase()}.` : ''}`),
        el('h2', {}, 'Somebody new'),
        el('div', { className: 'present', data: { nova: isNova } }, Object.assign(cut(friend), isNova ? {} : { className: 'prize shadow' }), el('div', {}, el('strong', {}, isNova ? nova.pack.name : '???'), el('span', { className: 'soft' }, isNova ? nova.pack.about : `Somebody is watching from far away. Earn ${T.FRIEND_AT} achievements to meet them.`), isNova ? (wearing('character:nova') ? null : P.button('Meet Nova', () => useGift('character:nova'))) : meter(Math.min(p.done.length, T.FRIEND_AT), T.FRIEND_AT, 'Achievements earned'), isNova ? null : el('span', {}, `${p.done.length} of ${T.FRIEND_AT}`))),
        ...groups.flatMap((g) => { const list = T.ACHIEVEMENTS.filter((a) => a.group === g); return [el('h2', {}, `${g}, ${list.filter((a) => p.done.includes(a.id)).length} of ${list.length}`), el('ul', { className: 'items' }, ...list.map(row))]; }),
        el('h2', {}, `Found things, ${Object.keys(p.finds).length} of ${T.FINDS.length}`), Object.keys(p.finds).length ? el('p', {}, Object.entries(p.finds).map(([k, n]) => (n > 1 ? `${k} ×${n}` : k)).join(', ')) : el('p', { className: 'soft' }, 'Your buddy brings something back after a focus session, and now and then in between.'),
        el('p', { className: 'soft' }, `Friends since ${new Date(p.since).toLocaleDateString([], { dateStyle: 'long' })}. Days together: ${p.counts.days ?? 0}. Games played: ${p.counts.game ?? 0}. Pats: ${p.counts.pet ?? 0}.`),
      );
    }
    await paint();
    // Something may be earned while this is open, and midnight may pass.
    const fresh = (c) => { if (c.progress && JSON.stringify(c.progress.newValue) !== JSON.stringify(c.progress.oldValue)) paint(); };
    P.local.onChanged.addListener(fresh); const clock = setInterval(paint, 60000);
    return () => { P.local.onChanged.removeListener(fresh); clearInterval(clock); };
  } });
})();
