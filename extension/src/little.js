// The little ones at the bottom of the page, one for each scheduled task, and the graveyard for those that ran out of time.
// They only know which buddy they take after and when they are due. A few small steps a second are enough.
(() => {
  const T = globalThis.Thunder;
  const BEAT = 280, GRAVES = 8, ALIVE = 6, { width: W, height: H, frames: FRAMES } = T.LITTLE;
  const TALL = { egg: 21, crack: 21, baby: 24, child: 27, grown: 34, call: 34, old: 28, grave: 26 };
  T.LITTLE_CSS = `
    .littles{position:absolute;inset:0;pointer-events:none}
    .little{position:absolute;left:0;bottom:0;will-change:transform} .little canvas{display:block;image-rendering:pixelated}
    .little button{all:unset;position:absolute;bottom:0;left:18%;width:64%;pointer-events:auto;cursor:pointer;-webkit-tap-highlight-color:transparent}
    .little:has(button:hover) canvas{filter:drop-shadow(2px 0 #ffd84a) drop-shadow(-2px 0 #ffd84a) drop-shadow(0 2px #ffd84a) drop-shadow(0 -2px #ffd84a)} .little button:focus-visible{outline:3px solid #4b57d6}
    .little.faded{opacity:.25} .little.faded button,.little.leaving button{pointer-events:none}
    .little iframe{left:50%;height:22px;transform:translateX(-50%);pointer-events:none;visibility:hidden} .little iframe.on{visibility:visible}
    .littles .more{position:absolute;bottom:8px;font:700 13px/18px "Trebuchet MS","Segoe UI",system-ui,sans-serif;color:#221f3d;background:#fff;border:2px solid #221f3d;padding:0 5px}`;

  T.createLittles = ({ root, before, view, size, still, sheet, open, nameAt }) => {
    const layer = document.createElement('div'), more = document.createElement('div'), here = new Map(), sheets = new Map();
    layer.className = 'littles'; more.className = 'more'; more.hidden = true; more.style.display = 'none'; root.insertBefore(layer, before); layer.append(more);
    let list = [], on = false, timer = 0, beat = 0, tall = 0;
    const scale = () => 2 * size(), wide = () => W * scale();
    const picture = (who) => { if (!sheets.has(who)) sheets.set(who, sheet(who).catch(() => sheet('thunder')).catch(() => { sheets.delete(who); return null; })); return sheets.get(who); };
    const name = (stage) => (stage === 'grave' ? 'A gravestone: did you finish this task?' : `${T.STAGE_NAMES[stage]}: open its task`);

    function draw(one, frame) {
      if (one.frame === frame || !one.sheet) return;
      one.frame = frame; const g = one.canvas.getContext('2d');
      g.clearRect(0, 0, W, H); g.drawImage(one.sheet, FRAMES.indexOf(frame) * W, 0, W, H, 0, 0, W, H);
    }
    function place(one, x, ms = 0) {
      if (ms && x !== one.x) one.canvas.style.transform = x < one.x ? 'scaleX(-1)' : '';
      one.x = x; one.el.style.transition = ms ? `transform ${Math.round(ms)}ms linear` : 'none';
      one.el.style.transform = `translateX(${Math.round(x)}px)`;
      one.arrives = ms ? Date.now() + ms : 0;
    }
    function resize(one) {
      Object.assign(one.canvas.style, { width: `${wide()}px`, height: `${H * scale()}px` });
      one.button.style.height = `${(TALL[one.stage] + 2) * scale()}px`; one.tag?.style.setProperty('bottom', `${(TALL[one.stage] + 2) * scale()}px`);
      one.tag?.style.setProperty('width', `${Math.max(46, Math.floor(wide() * (one.dead ? 0.84 : 1.12)))}px`);
    }
    function add(task, stage) {
      const el = document.createElement('div'), canvas = document.createElement('canvas'), button = document.createElement('button');
      el.className = 'little'; el.dataset.id = task.id; canvas.width = W; canvas.height = H; button.type = 'button'; button.tabIndex = -1;
      el.append(canvas, button); layer.append(el);
      const one = { task, el, canvas, button, stage, x: 0, next: Date.now() + 2000 + Math.random() * 4000, shift: Math.floor(Math.random() * 12), dead: stage === 'grave' };
      button.addEventListener('click', (e) => { if (e.isTrusted) open(task.id, { x: one.x + wide() / 2, y: TALL[one.stage] * scale() }); });
      here.set(task.id, one); wear(one); label(one); dress(one);
      return one;
    }
    const dress = (one) => { const who = one.who = one.task.who; picture(who).then((s) => { if (one.who !== who) return; one.sheet = s; one.frame = null; tick(); }); };
    // The name of the person who has the task sits in a frame of our own. This page is told only that there is one.
    function wear(one) {
      if (!!one.tag !== !!one.task.named) {
        one.tag?.remove(); one.tag = null;
        if (one.task.named) { one.tag = document.createElement('iframe'); one.tag.tabIndex = -1; one.tag.title = 'Who has this task'; one.tag.src = nameAt(one.task.id); one.el.append(one.tag); }
      }
      resize(one);
    }
    function use(one, task) { one.task = task; if (one.who !== task.who) dress(one); wear(one); }
    const label = (one) => { one.el.dataset.stage = one.stage; one.button.setAttribute('aria-label', name(one.stage)); };
    const pop = (one, from) => { if (!still()) one.canvas.animate(from, { duration: 450, easing: 'ease-out' }); };
    const RISE = [{ translate: '0 100%' }, { translate: '0 0' }], HATCH = [{ scale: '.4', filter: 'brightness(3)' }, { scale: '1.15 .9' }, { scale: '1' }];

    const home = (slot) => view().width - wide() - 8 - slot * wide() * 1.15;
    const plot = (i) => 6 + i * wide() * 0.86;
    // Puts everybody where they belong. fresh: the list changed while it was on the screen, so the change may be seen.
    function settle(fresh) {
      const now = Date.now(), stages = list.map((t) => [t, T.taskStage(t, now)]);
      const graves = stages.filter(([, s]) => s === 'grave'), room = view().width;
      const yard = Math.max(1, Math.min(GRAVES, Math.floor((room * 0.5) / (wide() * 0.86)))), dead = graves.slice(0, yard);
      const alive = stages.filter(([, s]) => s !== 'grave' && s !== 'done').slice(0, Math.max(1, Math.min(ALIVE, Math.floor((room - plot(dead.length)) / (wide() * 1.15)))));
      const wanted = new Set([...dead, ...alive].map(([t]) => t.id));
      for (const [id, one] of here) if (!wanted.has(id) && !one.leaving) { one.el.remove(); here.delete(id); }
      for (const [i, [t]] of dead.entries()) {
        let one = here.get(t.id);
        if (one && !one.dead) { ghost(one); one.el.remove(); here.delete(t.id); one = null; }
        const born = !one; one ??= add(t, 'grave'); use(one, t); place(one, plot(i), !born && fresh && !still() ? 500 : 0); one.canvas.style.transform = '';
        if (born && fresh) pop(one, RISE);
      }
      for (const [t, stage] of alive) {
        let one = here.get(t.id);
        if (one?.dead) { one.el.remove(); here.delete(t.id); one = null; }
        if (!one) {
          const taken = new Set([...here.values()].map((o) => o.slot)); let slot = 0; while (taken.has(slot)) slot++;
          one = add(t, stage); one.slot = slot; place(one, home(slot)); if (fresh) pop(one, HATCH);
        }
        use(one, t); grow(one, stage);
      }
      more.style.display = graves.length > dead.length ? 'block' : 'none'; more.textContent = `+${graves.length - dead.length}`; more.style.left = `${plot(dead.length) + 8}px`;
    }
    function grow(one, stage) {
      if (one.stage === stage) return;
      one.stage = stage; label(one); resize(one); pop(one, HATCH);
    }
    function ghost(one) {
      if (still() || !one.sheet) return;
      const el = document.createElement('canvas'); el.width = W; el.height = H; el.className = 'soul';
      Object.assign(el.style, { position: 'absolute', bottom: 0, left: `${Math.round(one.x)}px`, width: `${wide()}px`, height: `${H * scale()}px`, imageRendering: 'pixelated' });
      el.getContext('2d').drawImage(one.sheet, FRAMES.indexOf('ghost') * W, 0, W, H, 0, 0, W, H); layer.append(el);
      const up = el.animate([{ transform: 'none', opacity: 0 }, { transform: 'translate(8px,-30px)', opacity: 0.95, offset: 0.2 }, { transform: 'translate(-8px,-110px)', opacity: 0.8, offset: 0.6 }, { transform: 'translate(6px,-200px)', opacity: 0 }], { duration: 2800, easing: 'ease-in-out' });
      up.onfinish = up.oncancel = () => el.remove();
    }
    // The task is finished: a grave lets its ghost go, a living one waves and walks off the page.
    function goodbye(id) {
      const one = here.get(id);
      if (!one || one.leaving) return false;
      one.leaving = true; one.slot = null; one.el.classList.add('leaving');
      const gone = () => { one.el.remove(); if (here.get(id) === one) here.delete(id); };
      one.tag?.remove(); one.tag = null;
      if (still() || !on) { gone(); return true; }
      if (one.dead) { ghost(one); const down = one.canvas.animate([{ translate: '0 0', opacity: 1 }, { translate: '0 100%', opacity: 0 }], { duration: 700, delay: 500, fill: 'both' }); down.onfinish = gone; return true; }
      const egg = ['egg', 'crack', 'baby'].includes(one.stage);
      if (egg) { one.stage = 'child'; pop(one, HATCH); }                          // hatches in a hurry, to walk home
      one.waveTill = Date.now() + 1300;
      one.depart = () => {
        one.depart = null; const { width } = view(), to = one.x + wide() / 2 > width / 2 ? width + 10 : -wide() - 10, ms = Math.max(600, Math.abs(to - one.x) / 0.09);
        place(one, to, ms); setTimeout(gone, ms + 50);
      };
      return true;
    }

    function tick() {
      if (!on) return;
      const now = Date.now(), { width } = view();
      if (list.some((t) => { const s = T.taskStage(t, now), one = here.get(t.id); return one && !one.leaving && s !== one.stage; })) settle(true);
      for (const one of here.values()) {
        const b = beat + one.shift, moving = one.arrives > now, s = one.stage;
        if (one.depart && now > one.waveTill) one.depart();
        if (one.depart) { draw(one, s === 'child' ? 'child' : beat % 2 ? 'call2' : 'call'); continue; }
        if (s === 'grave') { draw(one, 'grave'); continue; }
        if (still()) { draw(one, s); continue; }
        if (s === 'egg') draw(one, b % 14 < 4 && b % 2 ? 'egg2' : 'egg');
        else if (s === 'crack') draw(one, b % 7 < 4 && b % 2 ? 'crack2' : 'crack');
        else if (s === 'baby') draw(one, b % 8 < 3 ? 'baby2' : 'baby');
        else if (s === 'call') draw(one, beat % 2 ? 'call2' : 'call');
        else if (s === 'old') draw(one, b % 10 < 2 ? 'old2' : 'old');
        else draw(one, moving ? [s, `${s}2`, s, `${s}3`][beat % 4] : s);
        if (!one.leaving && now > one.next && !moving && ['child', 'grown', 'old'].includes(s) && !one.button.matches(':hover')) {
          const to = T.clamp(home(one.slot) + (Math.random() - 0.5) * 180, 4, Math.max(4, width - wide() - 4)), far = Math.abs(to - one.x);
          one.next = now + 4000 + Math.random() * 7000;
          if (far > 14) place(one, to, far / (s === 'old' ? 0.012 : 0.035));
        }
      }
      beat++;
    }
    function run() { clearInterval(timer); timer = 0; if (on && (list.length || here.size)) { tick(); timer = setInterval(() => { tick(); if (!list.length && !here.size) { clearInterval(timer); timer = 0; } }, BEAT); } }
    return {
      use(next, left = []) { const seen = on && tall > 0; tall = 1; for (const id of left) goodbye(id); list = next ?? []; if (on) settle(seen); run(); },
      show(want) {
        if (want === on) return;
        on = want; layer.style.display = on ? '' : 'none';
        if (!on) for (const [id, one] of here) if (one.leaving) { one.el.remove(); here.delete(id); }
        if (on) settle(false); run();
      },
      resize() { if (!on) return; for (const one of here.values()) { resize(one); if (!one.dead && !one.leaving) place(one, home(one.slot)); } settle(false); },
      named(id, on) { here.get(id)?.tag?.classList.toggle('on', on); },
      // Out of the way of the box somebody is typing in.
      avoid(f) { for (const one of here.values()) one.el.classList.toggle('faded', !!f && one.x + wide() > f.left && one.x < f.right && f.bottom > view().height - TALL[one.stage] * scale()); },
      where: (id) => { const one = here.get(id); return one && on ? { x: one.x + wide() / 2, y: TALL[one.stage] * scale() } : null; },
      look: () => (on ? [...here.values()].map((o) => ({ id: o.task.id, stage: o.stage, x: Math.round(o.x + wide() / 2), y: Math.round(view().height - 12 * scale()), leaving: !!o.leaving, who: o.task.who, named: !!o.tag?.classList.contains('on') })) : []),
      stop() { on = false; clearInterval(timer); layer.remove(); },
    };
  };
})();
