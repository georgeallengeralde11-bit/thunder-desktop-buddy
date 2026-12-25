// The small surfaces around the pet, drawn on the page: speech bubble, menus and sheets. No private data goes here.
(() => {
  const T = (globalThis.Thunder ??= {});
  T.el = (tag, props = {}, ...kids) => {
    const { on, data, ...rest } = props, node = document.createElement(tag);
    for (const [k, v] of Object.entries(rest)) if (k in node) node[k] = v; else node.setAttribute(k, v);
    Object.assign(node.dataset, data);
    for (const [k, fn] of Object.entries(on ?? {})) node.addEventListener(k, fn);
    node.append(...kids.filter((k) => k !== null && k !== undefined));
    return node;
  };
  const CSS = `
    .ui{--line:#221f3d;--paper:#fff6cf;--card:#fff;--ink:#221f3d;--soft:#6a5f3a;--hot:#ffd84a;--ring:#4b57d6;font:14px/19px "Trebuchet MS","Segoe UI",system-ui,sans-serif;color:var(--ink)}
    .ui.dark{--line:#0d0b1c;--paper:#2b2850;--card:#383463;--ink:#f3efff;--soft:#bdb6dd;--hot:#7a5cff;--ring:#a9b4ff}
    .ui *{box-sizing:border-box}
    .box{position:absolute;pointer-events:auto;background:var(--paper);color:var(--ink);margin:4px;box-shadow:0 -4px 0 0 var(--line),0 4px 0 0 var(--line),4px 0 0 0 var(--line),-4px 0 0 0 var(--line),0 10px 24px rgba(20,16,50,.28)}
    .ui button{all:unset;box-sizing:border-box;cursor:pointer;font:inherit}
    .ui button:focus-visible{outline:3px solid var(--ring);outline-offset:1px}
    .menu{width:252px;padding:8px;display:grid;grid-template-columns:repeat(3,1fr);gap:4px;transform-origin:var(--ox) var(--oy);animation:pop .16s ease-out}
    .menu.bye{animation:pop .11s ease-in reverse forwards}
    .menu button{display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 2px 7px;font-size:12px;line-height:15px;text-align:center}
    .menu button:hover,.menu button:focus-visible{background:var(--hot)} .menu button:hover svg{animation:wiggle .4s ease-in-out} .bubble button:hover{transform:translateY(-1px)}
    @keyframes wiggle{25%{transform:rotate(-14deg) scale(1.12)}75%{transform:rotate(14deg) scale(1.12)}}
    .menu button:active{transform:translateY(1px)}
    @keyframes pop{from{opacity:0;transform:scale(.7)}}
    .bubble{max-width:270px;padding:8px 11px;animation:pop .14s ease-out;transform-origin:50% 100%}
    .bubble div{display:flex;gap:6px;margin-top:7px;flex-wrap:wrap} .bubble div:empty{display:none}
    .btn,.bubble button{background:var(--card)!important;border:2px solid var(--line)!important;padding:3px 9px!important;font-weight:700!important;font-size:13px!important}
    .btn:hover,.bubble button:hover,.btn[aria-pressed=true]{background:var(--hot)!important}
    .bad{border-left:5px solid #c22643}
    .sheet{width:300px;max-height:min(460px,calc(100vh - 32px));display:flex;flex-direction:column;animation:pop .14s ease-out;transform-origin:100% 0}
    .sheet header{display:flex;align-items:center;gap:8px;padding:9px 10px 7px 13px;font-weight:700;font-size:15px}
    .sheet header span{flex:1} .sheet header button{padding:4px;line-height:0} .sheet header button:hover{background:var(--hot)}
    .sheet .in{overflow:auto;padding:0 13px 12px;overscroll-behavior:contain}
    .ui .row{box-sizing:border-box;display:block;width:100%;padding:5px 6px;text-align:left;overflow-wrap:anywhere;cursor:pointer;border-left:4px solid transparent;color:inherit;text-decoration:none}
    .ui .row:hover{background:var(--card)} .ui .row.here{border-left-color:var(--ring);background:var(--card);font-weight:700}
    .bar{display:flex;padding:4px;animation:pop .12s ease-out;transform-origin:50% 100%;max-width:calc(100vw - 16px);flex-wrap:wrap} .bar button{display:flex;flex-direction:column;align-items:center;gap:3px;padding:6px 8px 4px;font-size:11px;line-height:14px} .bar button:hover{background:var(--hot)}
    .chip{pointer-events:none;display:flex;gap:6px;align-items:center;padding:3px 8px;font-size:12px;max-width:320px;overflow-wrap:anywhere}
    .progress{position:absolute;left:0;top:0;width:100%;height:4px;pointer-events:none;transition:opacity .4s;background:rgba(34,31,61,.18)} .progress i{display:block;height:100%;background:#4b57d6;transform-origin:0 50%}
    .tag{pointer-events:none;padding:2px 9px 3px;font-weight:700;font-size:13px;white-space:nowrap;text-align:center;animation:pop .14s ease-out;transform-origin:50% 100%} .tag small{display:block;font-weight:400;font-size:11px;line-height:14px;color:var(--soft)}
    dl{margin:0;display:grid;grid-template-columns:auto 1fr;gap:5px 12px} dt{color:var(--soft)} dd{margin:0;overflow-wrap:anywhere;font-weight:700}
    .swatch{display:inline-block;width:13px;height:13px;border:2px solid var(--line);vertical-align:-2px;margin-right:5px}
    @media (prefers-reduced-motion:reduce){.menu,.bubble,.sheet,.menu.bye,.tag,.menu button:hover svg{animation:none}}`;

  T.createUI = ({ root, host, view, listen, anchor, run, onMenu, onPoint = () => {}, menuOf = (name) => T.MENUS[name] }) => {
    const { el, icon, clamp } = T;
    const layer = el('div', { className: 'ui' }), live = el('div', { role: 'status', 'aria-live': 'polite', style: 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)' });
    root.append(el('style', { textContent: CSS }), layer); layer.append(live);
    let menu = null, bubble = null, tag = null, bubbleTimer = 0, sheet = null, back = null;

    // Beside the pet, turned to whichever side has room.
    function beside(box, w, h) {
      const a = anchor(), v = view(), right = a.x + a.half + 8;
      const onRight = right + w + 8 < v.width || a.x < v.width / 2;
      const x = clamp(onRight ? right : a.x - a.half - w - 16, 4, Math.max(4, v.width - w - 12)), y = clamp(a.y - a.tall / 2 - h / 2, 4, Math.max(4, v.height - h - 12));
      Object.assign(box.style, { left: `${x}px`, top: `${y}px` });
      box.style.setProperty('--ox', onRight ? '0' : '100%'); box.style.setProperty('--oy', `${clamp(a.y - a.tall / 2 - y, 0, h)}px`);
    }
    function openMenu(name) {
      const again = menu?.dataset.name === name;
      closeMenu(true);
      if (again) return;
      const items = menuOf(name).map(T.action);
      back = document.activeElement;
      menu = el('div', { className: 'box menu', role: 'menu', 'aria-label': T.action(name).label, data: { name } }, ...items.map((a, i) =>
        el('button', { role: 'menuitem', tabIndex: i ? -1 : 0, title: a.about, data: { id: a.id }, on: { click: () => { closeMenu(); run(a.id); }, pointerenter: () => onPoint() } }, icon(a.icon, 22), a.label)));
      layer.append(menu); beside(menu, menu.offsetWidth, menu.offsetHeight);
      hush(); name_(); menu.firstChild.focus({ preventScroll: true }); onMenu(true);
    }
    function closeMenu(now) {
      if (!menu) return;
      const gone = menu; menu = null;
      if (now) gone.remove(); else { gone.inert = true; gone.classList.add('bye'); setTimeout(() => gone.remove(), 110); }
      if (back?.isConnected && back !== document.body) back.focus?.({ preventScroll: true });
      onMenu(false);
    }
    function menuKey(e) {
      const all = [...menu.children], i = all.indexOf(root.activeElement);
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + 3, ArrowUp: i - 3, Home: 0, End: all.length - 1 }[e.key];
      if (to !== undefined) all[(to + all.length) % all.length].focus();
      else if (e.key === 'Tab') closeMenu();
      else if (e.key !== 'Enter' && e.key !== ' ') return;
      if (to !== undefined) e.preventDefault();
      e.stopPropagation();
    }

    function hush() { clearTimeout(bubbleTimer); bubble?.remove(); bubble = null; }
    // buttons: [[label, run]]. Messages with a choice stay longer.
    function say(text, { bad = false, buttons = [], ms } = {}) {
      hush(); name_();
      bubble = el('div', { className: `box bubble${bad ? ' bad' : ''}` }, text, el('div', {}, ...buttons.map(([label, fn]) => el('button', { on: { click: () => { hush(); fn(); } } }, label))));
      layer.append(bubble); live.textContent = text; follow();
      bubbleTimer = setTimeout(hush, ms ?? (buttons.length ? 9000 : 3200));
    }
    // The little name tag shown while the pointer rests on the pet. Never in the way of anything else.
    function name_(text, more) {
      tag?.remove(); tag = null;
      if (!text || menu || bubble) return;
      tag = el('div', { className: 'box tag', 'aria-hidden': 'true' }, text, more ? el('small', {}, more) : null); layer.append(tag); follow();
    }
    function follow() {
      const bubble_ = bubble ?? tag; if (!bubble_) return;
      const a = anchor(), v = view(), w = bubble_.offsetWidth, h = bubble_.offsetHeight, above = a.y - a.tall - h - 12;
      const x = clamp(a.x - w / 2, 4, Math.max(4, v.width - w - 12));
      Object.assign(bubble_.style, above > 4 ? { left: `${x}px`, top: `${above}px` } : { left: `${a.x < v.width / 2 ? a.x + a.half + 6 : Math.max(4, a.x - a.half - w - 14)}px`, top: `${clamp(a.y - a.tall, 4, v.height - h - 12)}px` });
    }

    function openSheet(title, content, { onClose, id = title } = {}) {
      closeSheet();
      sheet = el('section', { className: 'box sheet', role: 'dialog', 'aria-label': title, data: { id }, style: 'right:12px;top:12px' },
        el('header', {}, el('span', {}, title), el('button', { 'aria-label': 'Close', on: { click: closeSheet } }, icon('close', 16))), el('div', { className: 'in' }, content));
      sheet.done = onClose; layer.append(sheet);
      return sheet;
    }
    function closeSheet() { const s = sheet; sheet = null; s?.remove(); s?.done?.(); }

    // Everything of ours has the host as its target when seen from the page.
    listen(window, 'pointerdown', (e) => { if (menu && e.target !== host) closeMenu(); }, { capture: true });
    listen(window, 'blur', () => { if (menu) closeMenu(); });
    listen(window, 'resize', () => closeMenu(true));
    listen(layer, 'keydown', (e) => { if (menu?.contains(root.activeElement)) menuKey(e); }, { passive: false });
    listen(window, 'keydown', (e) => {
      if (e.key !== 'Escape' || !(menu || sheet)) return;
      e.preventDefault(); e.stopPropagation(); if (menu) closeMenu(); else closeSheet();
    }, { capture: true, passive: false });

    const dark = matchMedia('(prefers-color-scheme: dark)');
    let theme = 'auto';
    const paint = () => { for (const l of root.querySelectorAll('.ui')) l.classList.toggle('dark', theme === 'dark' || (theme === 'auto' && dark.matches)); };
    listen(dark, 'change', paint);
    return { layer, openMenu, closeMenu, say, hush, follow, openSheet, closeSheet, menuOpen: () => !!menu, sheet: () => sheet, bubble: () => bubble, tag: () => tag, name: name_,
      setTheme(next) { theme = next; paint(); }, clear() { closeMenu(true); hush(); name_(); closeSheet(); } };
  };
})();
