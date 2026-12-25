// Pictures bigger or smaller than the window: scrolls through a page, or lets the person draw a box.
(() => {
  const T = (globalThis.Thunder ??= {});
  const MAX_SCREENS = 25, MARK = 'data-thunder-shot', LATER = 'data-thunder-later';

  // The page itself, or the largest box that scrolls inside it, as in many web apps.
  T.findScroller = (doc, { width, height }) => {
    const root = doc.scrollingElement ?? doc.documentElement;
    if (root.scrollHeight > height + 8) return root;
    let best = root, most = width * height * 0.4;
    for (const x of [0.5, 0.75, 0.25]) for (let e = doc.elementFromPoint(width * x, height / 2); e && e !== root; e = e.parentElement) {
      const area = e.clientWidth * e.clientHeight;
      if (area > most && e.scrollHeight > e.clientHeight + 8 && /auto|scroll/.test(getComputedStyle(e).overflowY)) { best = e; most = area; }
    }
    return best;
  };

  // snap(part) takes one screen. between(n, of) may show something; it is gone again before the next screen.
  T.scrollShots = async ({ view, snap, between }) => {
    const { width, height } = view(), box = T.findScroller(document, { width, height }), page = box === (document.scrollingElement ?? document.documentElement);
    const was = [box.scrollLeft, box.scrollTop], root = document.documentElement;
    const r = page ? { left: 0, top: 0 } : box.getBoundingClientRect();
    const left = page ? 0 : Math.max(0, r.left + box.clientLeft), top = page ? 0 : Math.max(0, r.top + box.clientTop);
    const part = { x: left, y: top, w: Math.min(page ? width : box.clientWidth, width - left), h: Math.min(page ? height : box.clientHeight, height - top) };
    const full = Math.max(box.scrollHeight, part.h), tall = Math.min(full, part.h * MAX_SCREENS, 32000 / devicePixelRatio), of = Math.max(1, Math.ceil(tall / part.h));
    // Bars that follow the scrolling would show up on every screen.
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(`html,*{scroll-behavior:auto!important} [${MARK}=stuck]{position:relative!important;inset:auto!important} [${MARK}=low]{visibility:hidden!important} html[${LATER}] [${MARK}=high]{visibility:hidden!important}`);
    const hold = () => {
      if (of < 2) return;
      for (const e of document.body?.querySelectorAll(`*:not([${MARK}])`) ?? []) {
        const { position } = getComputedStyle(e);
        if (position === 'sticky') e.setAttribute(MARK, 'stuck');
        else if (position === 'fixed' && !e.contains(box)) e.setAttribute(MARK, e.getBoundingClientRect().top > height / 2 ? 'low' : 'high');
      }
    };
    const stop = new AbortController();
    addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); stop.abort(); } }, { capture: true, signal: stop.signal });
    for (const type of ['wheel', 'touchmove']) addEventListener(type, (e) => e.preventDefault(), { capture: true, passive: false, signal: stop.signal });
    let reply = null, stopped = false;
    try {
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
      for (let i = 0; i < of; i++) {
        box.scrollTo(was[0], Math.min(i * part.h, full - part.h));
        if (of > 1) { between(i + 1, of); await new Promise((done) => setTimeout(done, 350)); }      // time for pictures to load
        if ((stopped = stop.signal.aborted)) return { ok: false };
        hold(); if (i) root.setAttribute(LATER, '');
        reply = await snap({ first: !i, last: i === of - 1, box: part, at: Math.round(box.scrollTop), height: tall });
      }
      return { ...reply, cut: tall < full - 4 };
    } finally {
      if (!stopped) stop.abort();
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== sheet);
      root.removeAttribute(LATER); for (const e of document.querySelectorAll(`[${MARK}]`)) e.removeAttribute(MARK);
      box.scrollTo({ left: was[0], top: was[1], behavior: 'instant' });
    }
  };

  // Resolves to the box, or null when the person changes their mind.
  T.pickArea = (layer, view) => new Promise((resolve) => {
    const { el } = T, hole = el('div', { style: 'position:absolute;box-shadow:0 0 0 200vmax rgba(18,15,40,.5);outline:2px solid #ffd84a;display:none' });
    const tip = el('div', { className: 'box', style: 'left:50%;top:16px;transform:translateX(-50%);padding:6px 12px;pointer-events:none;font-weight:700', role: 'status' }, 'Drag over the part you want. Escape stops.');
    const cover = el('div', { style: 'position:absolute;inset:0;pointer-events:auto;cursor:crosshair;overflow:hidden;touch-action:none;background:rgba(18,15,40,.12)' }, hole, tip);
    const stop = new AbortController(), on = { signal: stop.signal };
    let from = null, box = null;
    const done = (result) => { stop.abort(); cover.remove(); resolve(result); };
    cover.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); cover.setPointerCapture(e.pointerId); from = { x: e.clientX, y: e.clientY }; tip.remove(); }, on);
    cover.addEventListener('pointermove', (e) => {
      if (!from) return;
      const { width, height } = view(), x = T.clamp(e.clientX, 0, width), y = T.clamp(e.clientY, 0, height);
      box = { x: Math.min(x, from.x), y: Math.min(y, from.y), w: Math.abs(x - from.x), h: Math.abs(y - from.y) };
      cover.style.background = 'none'; Object.assign(hole.style, { display: 'block', left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px` });
    }, on);
    cover.addEventListener('pointerup', () => { if (box?.w > 7 && box.h > 7) done(box); else { from = box = null; hole.style.display = 'none'; cover.style.background = 'rgba(18,15,40,.12)'; } }, on);
    addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(null); } }, { capture: true, ...on });
    for (const type of ['blur', 'resize']) addEventListener(type, () => done(null), on);
    layer.append(cover);
  });
})();
