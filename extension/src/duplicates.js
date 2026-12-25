(() => {
  const T = (globalThis.Thunder ??= {});
  // Extra copies of the same page, keeping the one in use. Pinned tabs are left alone.
  T.duplicateTabs = (tabs) => {
    const kept = new Map(), extra = [];
    for (const t of [...tabs].sort((a, b) => (b.pinned - a.pinned) || (b.active - a.active) || (a.id - b.id))) { if (!t.url) continue; if (!kept.has(t.url)) kept.set(t.url, t); else if (!t.pinned) extra.push(t); }
    return extra;
  };
})();
