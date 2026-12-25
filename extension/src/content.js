// Puts the character on the page and connects the brain, body and ledges to it.
(() => {
  const T = globalThis.Thunder;
  if (!(document.documentElement instanceof HTMLElement)) return;
  T.buddy?.destroy();

  const SCALE = 2, HEAD = 56;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const clock = () => performance.now();
  const view = () => ({ width: document.documentElement.clientWidth || innerWidth, height: innerHeight });
  const stop = new AbortController();
  const listen = (target, type, fn, options) => target.addEventListener(type, fn, { signal: stop.signal, passive: true, ...options });
  const alive = () => !!chrome.runtime?.id;
  const ask = async (message) => { try { return await chrome.runtime.sendMessage(message); } catch { return null; } };

  const host = document.createElement('div');
  host.style.cssText = 'all:initial!important;position:fixed!important;inset:0!important;pointer-events:none!important;z-index:2147483647!important;display:none!important';
  const root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = `<style>
    .buddy{position:absolute;left:0;top:0;will-change:transform}
    .buddy.faded{opacity:.25}
    canvas{position:absolute;image-rendering:pixelated;pointer-events:none}
    button{all:unset;position:absolute;left:-36px;top:-84px;width:72px;height:84px;pointer-events:auto;cursor:grab;touch-action:none;-webkit-tap-highlight-color:transparent}
    .faded button{pointer-events:none}
    button:active{cursor:grabbing}
    .rope{position:absolute;width:4px;margin-left:-2px;background:repeating-linear-gradient(#ffd84a 0 6px,#f2a32c 6px 10px);outline:2px solid #221f3d;display:none}
    iframe{position:absolute;border:0;width:328px;pointer-events:auto;color-scheme:light;background:none}
    iframe[hidden]{display:none}
    .plane{position:absolute;left:0;top:0;width:51px;height:39px;display:none}
    .card{width:316px;height:150px}
  </style><canvas class="plane"></canvas><div class="rope"></div><div class="buddy"><canvas></canvas><button tabindex="-1" ></button></div>`;
  const buddyEl = root.querySelector('.buddy'), canvas = buddyEl.querySelector('canvas'), planeEl = root.querySelector('.plane');
  T.drawPlane(planeEl);
  const hit = root.querySelector('button'), ropeEl = root.querySelector('.rope');

  const brain = T.createBrain({ now: clock() });
  const body = { x: 120, y: 0, vx: 0, vy: 0, facing: 1 };
  let sprite, pack, settings, loading = 0, lift = 0, active = false, shown = false, timer = 0, last = clock();
  let support = 'floor';          // 'floor', a ledge element, or null while in the air
  let ledges = [], ledgesStale = true, dropped = null;
  let goal = null;                // { x } while walking, { el, rope } while climbing
  let doing = 'idle', since = clock();
  let pointer = { x: -999, y: -999, t: 0 }, lastStartle = -1e9;
  let drag = null, stroke = { turns: [], from: 0, dir: 0 };
  let focus = null, night = false, unseen = 0, card = null, cardReady = false, planned = false;
  let frame = null, frameReady = false, frameBlocked = false, faded = false, fadeCheck = 0, typedAt = -1e9, movedAway = -1e9, hour = null, hourCheck = 0;

  const send = (type, data) => brain.send(type, clock(), data);
  const floorBox = () => ({ left: 0, right: view().width, top: view().height });
  const boxOf = (s) => (s === 'floor' ? floorBox() : T.boxOf(s));
  const still = () => reducedMotion.matches;
  // Everyone walks at the same average speed; a hopper does it in the air.
  function advance(x, dt) {
    if (pack.gait !== 'hop') return T.walkToward(body, x, dt);
    const hop = T.hop(clock() - since);
    lift = hop.lift;
    return T.walkToward(body, x, dt * hop.pace);
  }
  const setQuiet = () => send('quiet', { on: !!settings?.quiet || still() });

  // --- Movement ---
  function leave({ vx = 0, vy = 0, through = null } = {}) {
    if (support === null && !goal?.rope) return;
    support = null; dropped = through; ledgesStale = true;
    body.vx = vx; body.vy = vy; body.y = Math.max(body.y, 60);
    if (goal?.rope) goal.rope = false;
    send('airborne');
  }
  function land(on) { support = on; dropped = null; body.vx = body.vy = 0; send('landed'); }

  function keepFooting() {
    if (goal?.rope || drag) return;
    if (!support) return send('airborne');       // nothing under him, whatever the reason: fall
    if (support === 'floor') { body.y = view().height; body.x = T.clamp(body.x, 24, Math.max(24, view().width - 24)); return; }
    const box = T.boxOf(support);
    const gone = !support.isConnected || !box.width || box.top < T.ROOM_ABOVE || box.top > view().height;
    if (gone || body.x < box.left - 4 || body.x > box.right + 4) leave({ vx: 0.05 * body.facing });
    else body.y = box.top;
  }
  function fall(dt) {
    if (ledgesStale) { ledges = T.scanLedges(document, view()); ledgesStale = false; }
    const options = ledges.filter((l) => l.el !== dropped);
    let on = null;
    do on = T.stepFall(body, dt, options, view().height, view().width); while (still() && !on);
    if (on) land(on === 'floor' ? 'floor' : on.el);
  }

  function startWalk() {
    const box = boxOf(support ?? 'floor'), w = view().width;
    const a = Math.max(box.left + 20, 30), b = Math.min(box.right - 20, w - 30);
    if (support !== 'floor' && Math.random() < 0.35) return { x: Math.random() < 0.5 ? box.left - 6 : box.right + 6 };
    if (b - a < 60) return null;
    let x = a + Math.random() * (b - a);
    if (Math.abs(x - body.x) < 60) x = body.x - a > b - body.x ? a : b;
    return { x };
  }
  function startClimb() {
    ledges = T.scanLedges(document, view());
    const options = ledges.filter((l) => l.el !== support);
    return options.length ? { el: options[Math.floor(Math.random() * options.length)].el } : null;
  }
  function walk(dt) {
    if (!support || !goal) return send('arrived');
    const x = T.clamp(goal.x, 10, view().width - 10);
    if (!advance(x, dt)) return;
    const box = boxOf(support);
    if (support !== 'floor' && (goal.x < box.left || goal.x > box.right)) leave({ through: support });
    send('arrived');
  }
  function climb(dt) {
    if (!goal) return send('arrived');
    const box = T.boxOf(goal.el);
    if (!goal.el.isConnected || !T.standable(box, view())) { if (goal.rope) leave(); return send('arrived'); }
    if (goal.rope) {
      body.x = T.clamp(body.x, box.left, box.right);
      body.y -= 0.09 * dt;
      if (body.y <= box.top) { body.y = box.top; goal.rope = false; land(goal.el); send('arrived'); }
      return;
    }
    if (!support) return;
    if (support === goal.el) return send('arrived');
    const plan = T.planClimb(body, boxOf(support), box);
    const x = T.clamp(plan.x, 10, view().width - 10);
    if (plan.do === 'rope') { support = null; goal.rope = true; }
    else if (advance(x, dt) && plan.do === 'drop') {
      if (support === 'floor') send('arrived'); else leave({ through: support });
    }
  }

  // --- Staying out of the way ---
  function checkField(now) {
    if (now < fadeCheck) return;
    fadeCheck = now + 250;
    let el = document.activeElement;
    while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
    const editable = el && el !== host && (el.isContentEditable || el.matches?.('textarea,input:not([type=button],[type=submit],[type=checkbox],[type=radio],[type=range])'));
    const f = editable && el.getBoundingClientRect();
    const over = !!f && !drag && body.x + 44 > f.left && body.x - 44 < f.right && body.y > f.top && body.y - 100 < f.bottom;
    // Many sites focus a search box on load, so move only for real typing.
    if (over && now - typedAt < 1500 && now - movedAway > 5000 && support && !still() && doing !== 'notepad' && doing !== 'think') {
      const room = view().width;
      const x = f.right + 70 < room ? f.right + 70 : f.left - 70 > 0 ? f.left - 70 : null;
      if (x !== null) { send('start', { activity: 'walk' }); doing = 'walk'; since = now; goal = { x }; movedAway = now; }
    }
    if (over !== faded) buddyEl.classList.toggle('faded', (faded = over));
  }

  // --- Hourly banner ---
  const showTime = () => send('banner', { text: T.timeText(new Date(), T.prefersHour12()) });
  async function checkHour(now) {
    if (now < hourCheck) return;
    hourCheck = now + 1000;
    const part = T.partOfDay(new Date());
    night = part === 'night'; send('morning', { on: part === 'morning' });
    const key = T.hourKey(new Date());
    if (key === hour) return;
    hour = key;
    if (await ask({ type: 'claim-hour', key }) && settings.bannerOn) showTime();
  }

  // --- Each frame ---
  function step() {
    timer = 0;
    if (!alive()) return destroy();
    if (!shown) return;
    if (!host.isConnected) document.documentElement.append(host);
    const now = clock(), dt = Math.min(now - last, 100);
    last = now;
    checkHour(now); checkField(now); keepFooting();

    const { activity, text } = brain.tick(now);
    if (activity !== doing) {
      // A fall during a climb keeps the climb's goal.
      if (goal?.rope && activity !== 'climb') leave();
      if (activity === 'walk') goal = startWalk();
      else if (activity === 'climb') goal = doing === 'fall' && goal?.el ? goal : startClimb();
      else if (activity !== 'fall') goal = null;
      if (activity === 'deliver') throwPlane();
      doing = activity; since = now;
    }
    lift = 0;
    if (activity === 'fall') fall(dt);
    else if (activity === 'walk') walk(dt);
    else if (activity === 'climb') climb(dt);

    draw(now, activity, text);
    const smooth = drag || goal || !support || activity === 'banner';
    timer = smooth ? requestAnimationFrame(step) : -setTimeout(step, 80);
  }
  function draw(now, activity, text) {
    let animation = activity, index;
    if (activity === 'climb' && !goal?.rope) animation = support ? 'walk' : 'fall';
    if (animation === 'walk' && pack.gait === 'hop') index = lift ? 1 : 0;
    const dx = pointer.x - body.x, dy = pointer.y - (body.y - HEAD);
    if ((activity === 'idle' || activity === 'sit') && Math.hypot(dx, dy) < 240) {
      if (Math.abs(dx) > 12) body.facing = Math.sign(dx);
      if (activity === 'idle') { animation = 'look'; index = dy < -40 ? 0 : dy > 30 ? 2 : 1; }
    }
    sprite.draw({ animation, time: now - since, facing: body.facing, frame: index, night, still: still(),
      text: activity === 'read' ? `${Math.max(1, Math.ceil(((focus?.endsAt ?? 0) - Date.now()) / 60000))}M` : text });
    // Whole pixels keep the art crisp.
    const y = Math.round(body.y - lift);
    buddyEl.style.transform = `translate(${Math.round(body.x)}px,${y}px)`;
    const top = goal?.rope ? T.boxOf(goal.el).top : 0;
    ropeEl.style.display = goal?.rope ? 'block' : 'none';
    if (goal?.rope) Object.assign(ropeEl.style, { left: `${Math.round(body.x)}px`, top: `${top}px`, height: `${Math.max(0, y - 90 - top)}px` });
  }
  function wake() {
    if (timer > 0) cancelAnimationFrame(timer); else clearTimeout(-timer);
    timer = 0;
    if (shown) step();
  }

  // --- Showing and hiding ---
  function refresh() {
    const want = !!sprite && active && !!settings?.enabled && !settings.disabledSites.includes(location.hostname)
      && document.visibilityState === 'visible' && !document.fullscreenElement;
    if (want === shown) return;
    shown = want;
    host.style.setProperty('display', want ? 'block' : 'none', 'important');
    if (want) { queueMicrotask(() => { if (shown && unseen && !planned) openCard(); }); last = clock(); send('input'); if (!host.isConnected) document.documentElement.append(host); wake(); }
    else { endDrag(); planned = false; hideNotepad(); closeCard(); ask({ type: 'spot', x: body.x / view().width }); }
  }
  async function loadCharacter() {
    const id = settings.characterId, turn = ++loading;
    const load = (who) => T.loadPack((file) => chrome.runtime.getURL(`characters/${who}/${file}`));
    const next = await load(id).catch(() => load('thunder'));
    if (turn !== loading) return;            // a newer choice was made meanwhile
    pack = next; sprite = T.createSprite(canvas, pack); label();
    Object.assign(canvas.style, { width: `${sprite.width * SCALE}px`, height: `${sprite.height * SCALE}px`, left: `${-sprite.width * SCALE / 2}px`, top: `${-sprite.feet * SCALE}px` });
    refresh(); wake();
  }
  function useSettings(next) {
    const changed = settings && settings.characterId !== next.characterId;
    settings = next; setQuiet(); refresh();
    if (changed) loadCharacter().catch(() => {});
  }
  async function hello(first) {
    const data = await ask({ type: 'hello' });
    if (!data || stop.signal.aborted) return;
    active = data.active; useFocus(data.focus); useUnseen(data.unseen);
    if (first) settings = data.settings;
    useSettings(data.settings);
    if (first) {
      body.x = T.clamp((data.spot ?? 0.8) * view().width, 40, Math.max(40, view().width - 40));
      body.y = view().height;
      if (data.spot === undefined) { body.y = 60; leave(); }   // first ever visit: drop in from the top
      await loadCharacter();
    }
    refresh();
  }

  // --- Focus timer and reminders ---
  function useFocus(next) { focus = next ?? null; send('focus', { on: !!focus }); }
  function useUnseen(count) { unseen = count ?? 0; if (!unseen) closeCard(); else if (shown && !planned) openCard(); }
  function cardSpot() {
    const w = view().width, f = notepadOpen() ? frame.getBoundingClientRect() : null;
    return { x: f && f.right > w - 340 && f.top < 200 ? 12 : Math.max(8, w - 332), y: 12 };
  }
  function throwPlane() {
    if (!planned) return;
    const to = cardSpot(), from = { x: body.x - 10, y: body.y - 120 };
    const arrive = () => { planeEl.style.display = 'none'; planned = false; if (shown && unseen) openCard(); };
    if (still()) return arrive();
    const at = (x, y, turn) => `translate(${Math.round(x)}px,${Math.round(y)}px) scaleX(${to.x < from.x ? -1 : 1}) rotate(${turn}deg)`;
    planeEl.style.display = 'block';
    const flight = planeEl.animate([
      { transform: at(from.x, from.y, -10) },
      { transform: at((from.x + to.x) / 2, Math.min(from.y, to.y) + Math.abs(from.y - to.y) * 0.7, -25), offset: 0.45 },
      { transform: at(to.x + 130, to.y + 40, 5) },
    ], { duration: 1500, delay: 260, fill: 'backwards', easing: 'ease-in-out' });
    flight.onfinish = arrive; flight.oncancel = arrive;
  }
  function openCard() {
    if (card || !shown) return;
    card = document.createElement('iframe'); cardReady = false;
    card.className = 'card'; card.title = 'Reminder'; card.src = chrome.runtime.getURL('notepad/reminder.html');
    const { x, y } = cardSpot(), mine = card;
    Object.assign(card.style, { left: `${x}px`, top: `${y}px`, width: `${Math.min(316, view().width - 16)}px`, visibility: 'hidden' });
    card.addEventListener('load', () => setTimeout(() => {
      if (card === mine && !cardReady) { mine.style.display = 'none'; ask({ type: 'card-blocked' }); }
    }, 700));
    root.append(card);
  }
  function closeCard() { card?.remove(); card = null; }

  // --- Notepad ---
  const label = () => { hit.setAttribute('aria-label', `${notepadOpen() ? 'Hide' : 'Open'} ${pack.name}'s notepad`); if (frame) frame.title = `${pack.name}'s notepad`; };
  const notepadOpen = () => !!frame && !frame.hidden;
  function placeNotepad() {
    const { width, height } = view(), w = 328, h = Math.min(440, height - 16);
    const right = body.x + 56, x = right + w < width ? right : body.x - 56 - w;
    Object.assign(frame.style, { height: `${h}px`, left: `${T.clamp(x, 8, Math.max(8, width - w - 8))}px`, top: `${T.clamp(body.y - h, 8, Math.max(8, height - h - 8))}px` });
  }
  function openNotepad() {
    if (!shown || notepadOpen()) return;
    if (frameBlocked) return ask({ type: 'open-window' });
    if (!frame) {
      frame = document.createElement('iframe');
      frame.src = chrome.runtime.getURL('notepad/notepad.html');
      // A few sites forbid embedded frames so strictly that Chrome blocks ours too. Use a small window there.
      frame.addEventListener('load', () => setTimeout(() => {
        if (frameReady || !frame) return;
        frameBlocked = true; const wanted = notepadOpen();
        if (wanted) { send('notepad-hide'); ask({ type: 'open-window' }); }
        frame.remove(); frame = null;
      }, 700));
      root.append(frame);
    }
    frame.hidden = false;
    placeNotepad(); frame.focus();
    label();
    send('notepad-open'); wake();
  }
  function hideNotepad() {
    if (!notepadOpen()) return;
    frame.hidden = true;
    label();
    send('notepad-hide');
  }
  const toggleNotepad = () => (notepadOpen() ? hideNotepad() : openNotepad());

  // --- Cursor ---
  listen(window, 'pointermove', (e) => {
    if (!e.isTrusted || !shown) return;
    const now = clock(), dt = now - pointer.t, moved = Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y);
    const near = Math.hypot(e.clientX - body.x, e.clientY - (body.y - 40)) < 110;
    if (near && !drag && !notepadOpen() && dt > 4 && dt < 60 && moved / dt > 3.5 && now - lastStartle > 8000) { lastStartle = now; send('startle'); }
    else send('input');
    pointer = { x: e.clientX, y: e.clientY, t: now };
  }, { capture: true });
  for (const type of ['keydown', 'pointerdown', 'wheel']) listen(window, type, (e) => { if (e.isTrusted && shown) send('input'); }, { capture: true });
  listen(window, 'keydown', (e) => { if (e.isTrusted) typedAt = clock(); }, { capture: true });
  listen(document.documentElement, 'pointerleave', () => { pointer = { x: -999, y: -999, t: 0 }; });
  listen(window, 'scroll', () => { ledgesStale = true; if (shown && support !== 'floor') wake(); }, { capture: true });
  listen(window, 'resize', () => { ledgesStale = true; if (notepadOpen()) placeNotepad(); });

  listen(hit, 'pointermove', (e) => {
    if (drag) {
      const now = clock(), dt = Math.max(1, now - drag.t);
      if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 6) return;
      if (!drag.moved) { drag.moved = true; if (goal?.rope) goal.rope = false; support = null; send('landed'); send('drag'); wake(); }
      drag.vx = 0.6 * drag.vx + 0.4 * (e.clientX - drag.x) / dt; drag.vy = 0.6 * drag.vy + 0.4 * (e.clientY - drag.y) / dt;
      Object.assign(drag, { x: e.clientX, y: e.clientY, t: now });
      body.x = e.clientX; body.y = Math.min(e.clientY + 60, view().height);
      return;
    }
    const step = e.movementX, now = clock();
    if (!step) return;
    if (Math.sign(step) !== stroke.dir) {
      if (Math.abs(e.clientX - stroke.from) > 6) stroke.turns.push(now);
      stroke.dir = Math.sign(step); stroke.from = e.clientX;
    }
    stroke.turns = stroke.turns.filter((t) => now - t < 1600);
    if (stroke.turns.length >= 3) { stroke.turns = []; if (!notepadOpen()) send('pet'); }
  });
  listen(hit, 'pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault(); e.stopPropagation(); hit.setPointerCapture(e.pointerId);
    drag = { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: clock(), vx: 0, vy: 0, moved: false };
  }, { passive: false });
  function endDrag() {
    if (!drag) return false;
    const { moved, vx, vy, t } = drag;
    drag = null;
    if (!moved) return false;
    send('drop');
    const fresh = clock() - t < 80;
    goal = { rope: true };        // lets leave() treat him as off the ground
    leave(fresh ? { vx: T.clamp(vx, -1.4, 1.4), vy: T.clamp(vy, -1.6, 1) } : {});
    goal = null; wake();
    return true;
  }
  listen(hit, 'pointerup', () => { if (drag && !endDrag()) toggleNotepad(); });
  listen(hit, 'pointercancel', endDrag);

  // --- Page and extension events ---
  listen(document, 'visibilitychange', () => { if (document.visibilityState === 'visible') hello(); else refresh(); });
  listen(window, 'pageshow', (e) => { if (e.persisted) hello(); });
  listen(window, 'pagehide', () => { if (shown) ask({ type: 'spot', x: body.x / view().width }); });
  listen(document, 'fullscreenchange', refresh);
  listen(reducedMotion, 'change', setQuiet);

  function onMessage(message, sender, reply) {
    if (sender.id !== chrome.runtime.id) return;
    switch (message.type) {
      case 'active': active = message.on; useFocus(message.focus); useUnseen(message.unseen); refresh(); break;
      case 'focus': useFocus(message.focus); break;
      case 'celebrate': reply(shown); if (shown) send('celebrate'); break;
      case 'reminder':
        reply(shown); unseen = message.unseen;
        if (shown && card) closeCard();
        if (shown) { planned = true; send('reminder'); }
        break;
      case 'card-ready': cardReady = true; if (card) Object.assign(card.style, { visibility: 'visible', height: `${Math.min(message.height, view().height - 24)}px` }); break;
      case 'card-empty': unseen = 0; closeCard(); break;
      case 'open-notepad': openNotepad(); break;
      case 'settings': useSettings(message.settings); break;
      case 'status': reply({ shown }); break;
      case 'toggle-notepad': reply(shown); if (shown) toggleNotepad(); break;
      case 'show-time': reply(shown); if (shown) showTime(); break;
      case 'notepad-ready': frameReady = true; break;
      case 'typing': if (notepadOpen()) send('typing'); break;
      case 'note-deleted': send('eat'); break;
      case 'hide-notepad': hideNotepad(); break;
    }
  }
  chrome.runtime.onMessage.addListener(onMessage);

  function destroy() {
    stop.abort(); shown = false; host.remove();
    if (timer > 0) cancelAnimationFrame(timer); else clearTimeout(-timer);
    try { chrome.runtime.onMessage.removeListener(onMessage); } catch { /* the old extension is gone */ }
  }
  // Lives in the extension's private world; web pages cannot reach it.
  T.buddy = { destroy, body, send, look: () => ({ name: pack?.name, lift, doing, shown, support, goal, faded, night, card: !!card && cardReady, notepad: notepadOpen() }), ledges: () => T.scanLedges(document, view()) };
  hello(true);
})();
