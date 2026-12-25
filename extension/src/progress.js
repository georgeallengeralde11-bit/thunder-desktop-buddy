// Experience, achievements and small finds. Counts only what the person does with the pet, never which pages they visit.
(() => {
  const T = (globalThis.Thunder ??= {});
  const XP = { screenshot: 5, note: 3, save: 3, focus: 25, pet: 1, command: 1, photo: 5 };
  T.ACHIEVEMENTS = [
    { id: 'cheese', label: 'Say cheese', about: 'Take your first screenshot', need: ['screenshot', 1], gift: 'beret' },
    { id: 'packed', label: 'Packed lunch', about: 'Put 5 things in the backpack', need: ['save', 5], gift: 'party' },
    { id: 'library', label: 'Tiny librarian', about: 'Save 25 things', need: ['save', 25], gift: 'scholar' },
    { id: 'focused', label: 'Page turner', about: 'Finish a focus session', need: ['focus', 1], gift: 'headphones' },
    { id: 'deep', label: 'Deep reader', about: 'Finish 10 focus sessions', need: ['focus', 10], gift: 'crown' },
    { id: 'friend', label: 'Best friends', about: 'Pat your buddy 20 times', need: ['pet', 20], gift: 'bow' },
    { id: 'model', label: 'Model pet', about: 'Take a photo of your buddy', need: ['photo', 1] },
    { id: 'pilot', label: 'Command pilot', about: 'Run 15 commands', need: ['command', 15] },
  ];
  T.FINDS = ['Smooth pebble', 'Acorn cap', 'Blue button', 'Lost key', 'Sea shell', 'Shiny bolt', 'Four-leaf clover', 'Paper star', 'Moon rock', 'Golden biscuit'];
  T.level = (xp) => Math.floor(Math.sqrt(xp / 25)) + 1;
  T.levelStart = (level) => 25 * (level - 1) ** 2;
  T.award = (before, kind, random = Math.random, now = Date.now()) => {
    const p = { since: now, xp: 0, counts: {}, done: [], finds: {}, ...structuredClone(before ?? {}) }, news = [], was = T.level(p.xp);
    p.xp += XP[kind] ?? 0; p.counts[kind] = (p.counts[kind] ?? 0) + 1;
    for (const a of T.ACHIEVEMENTS) if (!p.done.includes(a.id) && (p.counts[a.need[0]] ?? 0) >= a.need[1]) { p.done.push(a.id); news.push(`${a.label}!${a.gift ? ` New to wear: ${{ scholar: 'scholar cap', party: 'party hat' }[a.gift] ?? a.gift}.` : ''}`); }
    if (T.level(p.xp) > was) news.push(`Level ${T.level(p.xp)}!`);
    if (kind === 'focus' || (kind !== 'pet' && random() < 0.08)) { const f = T.FINDS[Math.floor(random() * T.FINDS.length)]; p.finds[f] = (p.finds[f] ?? 0) + 1; news.push(`Found something: ${f.toLowerCase()}.`); }
    return { progress: p, news };
  };
  T.unlocked = (progress) => T.ACHIEVEMENTS.filter((a) => a.gift && progress?.done?.includes(a.id)).map((a) => a.gift);
})();
