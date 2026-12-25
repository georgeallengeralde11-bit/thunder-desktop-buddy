// When the buddy speaks up, and which line comes next. In every 30 minutes: one question and two cheers.
(() => {
  const T = (globalThis.Thunder ??= {});
  const MIN = 60000, RECENT = 30;
  const shuffle = (a, random) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  T.CHAT_WINDOW = 30 * MIN;
  // One in each ten minutes, at a random moment, in a random order. At least four minutes apart.
  T.planChats = (from, random = Math.random) => ({ until: from + T.CHAT_WINDOW, list: shuffle(['question', 'cheer', 'cheer'], random).map((kind, i) => ({ kind, at: Math.round(from + (i * 10 + 2 + random() * 6) * MIN) })) });
  // Deals like a pack of cards: every line is used once before any comes back, and never soon after it was last said.
  T.dealLine = (deck, size, random = Math.random) => {
    let { left = [], recent = [], of } = deck ?? {};
    if (of !== size) { left = []; recent = []; }
    if (!left.length) {
      const all = shuffle(Array.from({ length: size }, (_, i) => i), random), late = new Set(recent);
      left = [...all.filter((i) => !late.has(i)), ...all.filter((i) => late.has(i))];
    }
    const [line, ...rest] = left;
    return { line, deck: { left: rest, recent: [...recent, line].slice(-Math.min(RECENT, size >> 1)), of: size } };
  };
})();
