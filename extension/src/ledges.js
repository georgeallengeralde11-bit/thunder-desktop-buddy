// Finds things on the page he can stand on. Reads positions only, with a fixed amount of work per scan.
(() => {
  const T = (globalThis.Thunder ??= {});
  const NAMED = 'h1,h2,h3,button,[role="button"],img,video,figure,pre,table,blockquote,article,aside';
  const TEXT = /^H[1-3]$/;
  const MAX_NAMED = 250, COLUMNS = 9, ROWS = 7, MAX_PARENTS = 4;
  const MIN_ROOM = 142, MIN_WIDTH = 64;

  T.ROOM_ABOVE = MIN_ROOM;              // enough for the banner over his head; grows with the pet's size

  // A heading's box is as wide as its column, so use its text instead.
  T.boxOf = (el) => {
    if (!TEXT.test(el.tagName)) return el.getBoundingClientRect();
    const range = el.ownerDocument.createRange();
    range.selectNodeContents(el);
    return range.getBoundingClientRect();
  };
  T.standable = (box, view) => box.right - box.left >= MIN_WIDTH && box.height >= 12
    && box.top >= T.ROOM_ABOVE && box.top <= view.height - 30
    && box.left < view.width - 30 && box.right > 30;

  function looksSolid(el) {
    const s = getComputedStyle(el);
    return s.boxShadow !== 'none' || parseFloat(s.borderTopWidth) > 0 || !/^(transparent|rgba\(.*, 0\))$/.test(s.backgroundColor);
  }

  T.scanLedges = (doc, view) => {
    const found = new Map();
    const consider = (el, named) => {
      if (found.has(el) || el.matches('input,textarea,select,[contenteditable]')) return;
      const box = T.boxOf(el);
      const ok = T.standable(box, view) && (named || looksSolid(el));
      found.set(el, ok ? { el, box } : null);
    };
    // On a long page, start near what is on screen: things further down the code are mostly further down the page.
    const named = doc.querySelectorAll(NAMED);
    let from = 0;
    if (named.length > MAX_NAMED) {
      let to = named.length;
      while (from < to) { const mid = (from + to) >> 1; if (named[mid].getBoundingClientRect().bottom < 0) from = mid + 1; else to = mid; }
      from = Math.max(0, from - 40);
    }
    for (let i = from; i < named.length && i < from + MAX_NAMED; i++) consider(named[i], true);
    for (let c = 0; c < COLUMNS; c++) for (let r = 0; r < ROWS; r++) {
      let el = doc.elementFromPoint(((c + 0.5) / COLUMNS) * view.width, ((r + 0.5) / ROWS) * view.height);
      for (let up = 0; el && el !== doc.body && el !== doc.documentElement && up < MAX_PARENTS; up++, el = el.parentElement) consider(el, el.matches(NAMED));
    }
    // Keep only ledges whose top edge is really visible, not covered or clipped.
    return [...found.values()].filter((l) => {
      if (!l) return false;
      const x = T.clamp((l.box.left + l.box.right) / 2, 1, view.width - 1);
      const top = doc.elementFromPoint(x, l.box.top + 4);
      return top && (l.el.contains(top) || top.contains(l.el)) && getComputedStyle(l.el).visibility === 'visible';
    });
  };
})();
