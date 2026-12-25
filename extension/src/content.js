// Puts the character on the page and connects the brain, body and ledges to it.
(() => {
  const T = globalThis.Thunder;
  if (!(document.documentElement instanceof HTMLElement)) return;
  T.buddy?.destroy();

  const SCALE = 2, HEAD = 56, CALM = new Set(['idle', 'sit', 'sleep', 'read']);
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
    .buddy canvas,.plane{position:absolute;image-rendering:pixelated;pointer-events:none}
    .buddy button{all:unset;position:absolute;left:-36px;top:-84px;width:72px;height:84px;pointer-events:auto;cursor:grab;touch-action:none;-webkit-tap-highlight-color:transparent}
    .hover canvas{filter:var(--rim)} .hover{--rim:drop-shadow(2px 0 #ffd84a) drop-shadow(-2px 0 #ffd84a) drop-shadow(0 2px #ffd84a) drop-shadow(0 -2px #ffd84a)}
    .hover[data-hover=bounce] canvas{animation:jelly .5s ease-out}
    .hover[data-hover=rainbow] canvas{animation:hue 2.4s linear infinite}
    .hover[data-hover=none],.hover[data-hover=sparkle],.hover[data-hover=hearts],.hover[data-hover=bubbles]{--rim:none}
    @keyframes jelly{25%{transform:scale(1.08,.92)}50%{transform:scale(.95,1.07)}75%{transform:scale(1.03,.98)}}
    @keyframes hue{0%,100%{filter:drop-shadow(2px 0 #ff6b81) drop-shadow(-2px 0 #ff6b81) drop-shadow(0 2px #ff6b81) drop-shadow(0 -2px #ff6b81)}25%{filter:drop-shadow(2px 0 #ffd84a) drop-shadow(-2px 0 #ffd84a) drop-shadow(0 2px #ffd84a) drop-shadow(0 -2px #ffd84a)}50%{filter:drop-shadow(2px 0 #55cf86) drop-shadow(-2px 0 #55cf86) drop-shadow(0 2px #55cf86) drop-shadow(0 -2px #55cf86)}75%{filter:drop-shadow(2px 0 #8a8cff) drop-shadow(-2px 0 #8a8cff) drop-shadow(0 2px #8a8cff) drop-shadow(0 -2px #8a8cff)}}
    @media (prefers-reduced-motion:reduce){.hover[data-hover] canvas{animation:none}}
    .faded button,.playing button{pointer-events:none}
    .buddy button:active{cursor:grabbing} .buddy button:focus-visible{outline:3px solid #4b57d6}
    .rope{position:absolute;width:4px;margin-left:-2px;background:repeating-linear-gradient(#ffd84a 0 6px,#f2a32c 6px 10px);outline:2px solid #221f3d;display:none}
    iframe{position:absolute;border:0;width:328px;pointer-events:auto;color-scheme:light;background:none}
    iframe[hidden]{display:none}
    .panel{width:400px;top:12px;right:12px;box-shadow:0 10px 24px rgba(20,16,50,.28)}
    .plane{position:absolute;left:0;top:0;width:51px;height:39px;display:none}
    .card{width:316px;height:150px}
    ${T.LITTLE_CSS}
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
  let pin = null, peeking = false, tune = T.tuning(T.DEFAULTS), wasShown = false, scrollY0 = scrollY, scrollAt = 0, capturing = false;
  let panel = null, panelReady = false, lastTouch = null;
  const moods = T.createMoods(), sound = T.createSound();
  let hover = 0, hoverSpot = null, shyDone = false, byHand = -1e9, shakes = [], hiddenAt = 0;
  let gifts = [], home = null;    // what has been earned, and where to go back to after a game
  let drag = null, stroke = { turns: [], from: 0, dir: 0 };
  let focus = null, night = false, unseen = 0, card = null, cardReady = false, planned = false;
  let frame = null, frameReady = false, frameBlocked = false, faded = false, fadeCheck = 0, typedAt = -1e9, movedAway = -1e9, hour = null, hourCheck = 0;

  const send = (type, data) => brain.send(type, clock(), data);
  const floorBox = () => ({ left: 0, right: view().width, top: view().height });
  const boxOf = (s) => (s === 'floor' ? floorBox() : s === 'cloud' ? { left: body.x - 40, right: body.x + 40, top: body.y } : T.boxOf(s));
  const size = () => settings?.look.scale ?? 1;
  const still = () => reducedMotion.matches;
  // Everyone walks at the same average speed; a hopper does it in the air.
  function advance(x, dt) {
    if (pack.gait !== 'hop') return T.walkToward(body, x, dt);
    const hop = T.hop(clock() - since);
    lift = hop.lift;
    return T.walkToward(body, x, dt * hop.pace);
  }
  const setQuiet = () => send('quiet', { on: !!settings?.quiet || still() || !!pin });

  // --- Movement ---
  function leave({ vx = 0, vy = 0, through = null } = {}) {
    if (support === null && !goal?.rope) return;
    if (support === 'cloud') setPin(null);
    support = null; dropped = through; ledgesStale = true;
    body.vx = vx; body.vy = vy; body.y = Math.max(body.y, 60);
    if (goal?.rope) goal.rope = false;
    send('airborne');
  }
  // Squash and stretch on impact, from the feet.
  function squash(much = 1) { if (!still()) canvas.animate([{ transform: 'none' }, { transform: `scale(${1 + 0.16 * much},${1 - 0.18 * much})` }, { transform: `scale(${1 - 0.06 * much},${1 + 0.08 * much})` }, { transform: 'none' }], { duration: 300, easing: 'ease-out' }); }
  function land(on) { support = on; dropped = null; body.vx = body.vy = 0; send('landed'); }

  // --- Put down by hand: stays there, on a little cloud, or half hidden behind an edge ---
  function setPin(next, tellAll = true) {
    pin = next; setQuiet();
    if (tellAll) ask({ type: 'spot', x: body.x / view().width, pin });
  }
  function usePin(next) {
    if (drag || JSON.stringify(next) === JSON.stringify(pin)) return;
    const had = !!pin; setPin(next ?? null, false);
    if (pin) { goal = null; support = 'cloud'; send('landed'); placePin(1e9); } else if (had && support === 'cloud') support = 'floor';
  }
  function putDown() {
    const { width: w, height: h } = view(), s = size(), near = 64;
    const edge = body.x < near ? 'left' : body.x > w - near ? 'right' : null;
    const y = body.y > h - near / 2 ? 1 : body.y - 96 * s < near / 2 ? 0 : body.y / h;
    support = 'cloud'; send('landed'); setPin({ x: body.x / w, y, edge });
  }
  function placePin(dt) {
    const { width: w, height: h } = view(), s = size();
    const close = Math.hypot(pointer.x - body.x, pointer.y - (body.y - 40 * s)) < 150;
    const busy = close || ui.menuOpen() || ui.bubble() || notepadOpen() || !['idle', 'sleep', 'sit', 'yawn'].includes(doing);
    const inner = 44 * s, hidden = -4 * s;
    let x = T.clamp(pin.x * w, inner, Math.max(inner, w - inner));
    if (pin.edge) { x = busy ? inner : hidden; if (pin.edge === 'right') x = w - x; if (!close) body.facing = pin.edge === 'left' ? 1 : -1; }
    const gap = x - body.x;
    peeking = !!pin.edge && Math.abs(gap) > 0.5;
    body.x = Math.abs(gap) < 0.5 || still() ? x : body.x + gap * Math.min(1, dt * 0.01);
    body.y = T.clamp(pin.y * h, Math.min(96 * s, h), h);
  }

  function keepFooting(dt) {
    if (goal?.rope || drag) return;
    if (support === 'cloud') return placePin(dt);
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
    let on = null; const speed = body.vy;
    do on = T.stepFall(body, dt, options, view().height, view().width); while (still() && !on);
    if (on) { land(on === 'floor' ? 'floor' : on.el); if (speed > 0.35) { squash(Math.min(1, speed / 1.2)); noise('land'); } }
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
    littles.avoid(f);
    const over = !!f && !drag && body.x + 44 > f.left && body.x - 44 < f.right && body.y > f.top && body.y - 100 < f.bottom;
    // Many sites focus a search box on load, so move only for real typing.
    if (over && now - typedAt < 1500 && now - movedAway > 5000 && support && support !== 'cloud' && !still() && doing !== 'notepad' && doing !== 'think') {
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
    checkHour(now);
    if (games.on()) {
      const g = games.frame(now, dt); if (!games.on() || !g) return wake();
      doing = g.act; since = g.since; lift = g.lift; buddyEl.style.clipPath = g.clip === 'none' ? 'inset(50%)' : g.clip;
      draw(now, doing); if (ui.bubble()) ui.follow();
      timer = requestAnimationFrame(step); return;
    }
    checkField(now); keepFooting(dt);

    const { activity, text } = brain.tick(now);
    if (activity !== doing) {
      // A fall during a climb keeps the climb's goal.
      if (goal?.rope && activity !== 'climb') leave();
      if (activity === 'walk') goal = startWalk();
      else if (activity === 'climb') goal = doing === 'fall' && goal?.el ? goal : startClimb();
      else if (activity !== 'fall') goal = null;
      if (activity === 'deliver') throwPlane();
      doing = activity; since = now; sound.stop();
      const heard = T.ACT_SOUNDS[activity === 'signature' ? pack.signature : activity];
      if (heard && !quietAct) noise(heard);
      quietAct = false;
    }
    lift = 0;
    if (activity === 'fall') fall(dt);
    else if (activity === 'walk') walk(dt);
    else if (activity === 'climb') climb(dt);

    draw(now, activity, text);
    if (ui.bubble() || ui.tag()) ui.follow();
    hovering(now);
    const smooth = drag || goal || !support || peeking || activity === 'banner' || ['flip', 'ball', 'juggle', 'spin', 'magic'].includes(activity);
    // Resting with nobody near, a slower look around is enough.
    const calm = CALM.has(activity) && now - pointer.t > 1500 && now - scrollAt > 1500 && !hover && !ui.bubble();
    timer = smooth ? requestAnimationFrame(step) : -setTimeout(step, calm ? 200 : 80);
  }
  let placed = '', roped = false;
  function draw(now, activity, text) {
    let animation = activity, index;
    if (activity === 'climb' && !goal?.rope) animation = support ? 'walk' : 'fall';
    if (animation === 'walk' && pack.gait === 'hop') index = lift ? 1 : 0;
    const dx = pointer.x - body.x, dy = pointer.y - (body.y - HEAD);
    if ((activity === 'idle' || activity === 'sit') && !games.on() && Math.hypot(dx, dy) < 240) {
      if (Math.abs(dx) > 12) body.facing = Math.sign(dx);
      if (activity === 'idle') { animation = 'look'; index = dy < -40 ? 0 : dy > 30 ? 2 : 1; }
    }
    sprite.draw({ animation, time: Math.max(0, now - since), facing: body.facing, frame: index, night: night && settings.look.nightClothes, still: still(), look: settings.look, aura: hover && ['sparkle', 'hearts', 'bubbles'].includes(settings.hover) ? settings.hover : null, cloud: support === 'cloud' && !games.on() && !pin?.edge && pin?.y !== 1,
      text: activity === 'read' ? `${Math.max(1, Math.ceil(T.pomodoro.left(focus, Date.now()) / 60000))}M` : text });
    // Whole pixels keep the art crisp.
    const y = Math.round(body.y - lift);
    const place = `translate(${Math.round(body.x)}px,${y}px)`;
    if (place !== placed) buddyEl.style.transform = placed = place;
    const top = goal?.rope ? T.boxOf(goal.el).top : 0;
    if (!!goal?.rope !== roped) ropeEl.style.display = (roped = !!goal?.rope) ? 'block' : 'none';
    if (goal?.rope) Object.assign(ropeEl.style, { left: `${Math.round(body.x)}px`, top: `${top}px`, height: `${Math.max(0, y - 90 - top)}px` });
  }
  // --- Hovering ---
  // Heard when the person caused it; random antics stay silent unless they ask for those too.
  let quietAct = false;
  function noise(name) { if (settings.soloSound || clock() - byHand < 2500) sound.play(name); }
  function setHover(on) {
    if (on === !!hover) return;
    hover = on ? clock() : 0; hoverSpot = null; shyDone = false;
    buddyEl.classList.toggle('hover', on); buddyEl.dataset.hover = settings.hover;
    if (!on) ui.name();
    wake();
  }
  function hovering(now) {
    if (!hover || drag) return;
    if (notepadOpen() || ui.menuOpen() || ui.bubble()) { if (ui.tag()) ui.name(); return; }
    const rest = now - hover;
    if (settings.nameTag && rest > 600 && rest < 5000 && !ui.tag() && !['fall', 'banner', 'sleep'].includes(doing)) ui.name(pack.name, T.action(settings.gestures.click) ? `Click: ${T.action(settings.gestures.click).label.toLowerCase()}` : null);
    if (rest >= 5000 && ui.tag()) ui.name();
    if (!hoverSpot && rest > 350) { hoverSpot = { ...pointer }; feel('hover'); }
    if (!shyDone && rest > 3500) { shyDone = true; if (Math.hypot(pointer.x - hoverSpot.x, pointer.y - hoverSpot.y) < 40) feel('linger'); }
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
    host.style.setProperty('display', want ? 'block' : 'none', 'important'); showLittles();
    if (want) { queueMicrotask(() => { if (shown && unseen && !planned) openCard(); }); last = clock(); send('input'); if (!host.isConnected) document.documentElement.append(host); arrive(); wake(); }
    else { games.stop(true); setHover(false); sound.stop(); endDrag(); planned = false; hideNotepad(); closeCard(); closeTask(); closePanel(); assist.clear(); ui.clear(); gestures.cancel(); ask({ type: 'spot', x: body.x / view().width }); }
  }
  async function loadCharacter() {
    const id = settings.characterId, turn = ++loading;
    const load = (who) => T.loadPack((file) => chrome.runtime.getURL(`characters/${who}/${file}`));
    const next = await load(id).catch(() => load('thunder'));
    if (turn !== loading) return;            // a newer choice was made meanwhile
    pack = next; sprite = T.createSprite(canvas, pack); label();
    dress(); refresh(); wake();
  }
  // Size and see-through settings.
  function dress() {
    if (!sprite) return;
    const s = size(), k = SCALE * s;
    Object.assign(canvas.style, { width: `${sprite.width * k}px`, height: `${sprite.height * k}px`, left: `${-sprite.width * k / 2}px`, top: `${-sprite.feet * k}px`, transformOrigin: `50% ${sprite.feet / sprite.height * 100}%`, opacity: settings.look.opacity });
    Object.assign(hit.style, { left: `${-36 * s}px`, top: `${-84 * s}px`, width: `${72 * s}px`, height: `${84 * s}px` });
    T.ROOM_ABOVE = 142 * s; ledgesStale = true; littles.resize();
  }
  // A new page, or back from another tab.
  function arrive() {
    if (wasShown) { if (hiddenAt && Date.now() - hiddenAt > 600000) feel('back'); hiddenAt = 0; if (!still()) buddyEl.firstElementChild.animate([{ transform: 'scale(.2)', filter: 'brightness(3)' }, { transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 320, easing: 'ease-out' }); return; }
    wasShown = true;
    const page = performance.getEntriesByType('navigation')[0];
    if (page?.responseStatus >= 400) feel('error');
    else if (document.readyState !== 'complete') feel('loading'); else feel('curious');
    greet().then(resume); setTimeout(tellNews, 6000);
  }
  // Once after an update.
  async function tellNews() {
    if (!shown || ui.bubble() || ui.menuOpen() || !await ask({ type: 'claim-news' }) || !shown) return;
    ui.say('I learned some new things!', { ms: 20000, buttons: [['Show me', () => openPanel('guide')], ['Not now', () => {}]] }); feel('success');
  }
  async function greet() {
    const now = new Date(), part = T.partOfDay(now);
    if (!settings.greetings || tune.reserved || !await ask({ type: 'claim-greeting', key: `${now.toDateString()} ${part}` }) || !shown) return;
    ui.say(T.greeting(part, pack.name)); send('perform', { act: 'wave', ms: 2200 });
  }
  function feel(what) {
    const r = shown && moods.feel(what, clock(), tune);
    if (!r) return;
    if (r.forced) byHand = clock(); quietAct = r.silent && doing !== r.act;
    send('perform', r); if (!r.silent && !T.ACT_SOUNDS[r.act]) noise(r.mood); wake();
  }
  const doTrick = (act) => { byHand = clock(); ask({ type: 'award', kind: 'trick' }); if (doing === act) since = clock(); send('perform', { act, ms: T.TRICKS[act], forced: true }); };
  function useSettings(next) {
    const changed = settings && settings.characterId !== next.characterId;
    settings = next; tuneUp(); setQuiet(); dress(); ui.setTheme(settings.theme); sound.configure(settings); refresh(); showLittles();
    if (changed) loadCharacter().catch(() => {});
  }
  // Tricks still to be earned are left out of the menu and the random antics.
  function useGifts(list) { if (!list) return; gifts = list; if (settings) tuneUp(); }
  const lockedTrick = (id) => T.EXTRA_TRICKS.includes(id) && !gifts.includes(`trick:${id}`);
  function tuneUp() { tune = T.tuning(settings); for (const id of T.EXTRA_TRICKS) if (lockedTrick(id)) tune.weights[id] = 0; send('tune', tune); }
  async function hello(first) {
    const data = await ask({ type: 'hello' });
    if (!data || stop.signal.aborted) return;
    active = data.active; useFocus(data.focus); useUnseen(data.unseen); useGifts(data.gifts);
    if (first) settings = data.settings; littles.use(data.littles);
    useSettings(data.settings);
    if (first) {
      body.x = T.clamp((data.spot ?? 0.8) * view().width, 40, Math.max(40, view().width - 40));
      body.y = view().height;
      if (data.spot === undefined) { body.y = 60; leave(); }   // first ever visit: drop in from the top
      usePin(data.pin);
      await loadCharacter();
    } else usePin(data.pin);
    refresh();
  }

  // --- Focus timer and reminders ---
  function useFocus(next) { focus = next ?? null; send('focus', { on: T.pomodoro.reading(focus) }); }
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

  // --- Scheduled tasks: a little one for each, and a card with the words, in a protected frame like the reminders ---
  let taskCard = null, taskReady = false;
  function openTask(id, spot) {
    closeTask();
    if (!shown) return;
    const blocked = () => ask({ type: 'task-blocked', id, clicked: !!spot });
    if (frameBlocked) return void blocked();
    const { width, height } = view(), w = Math.min(316, width - 16), mine = taskCard = document.createElement('iframe'); taskReady = false;
    mine.className = 'card'; mine.title = 'Scheduled task'; mine.src = chrome.runtime.getURL(`notepad/task.html#${id}`);
    const top = cardSpot(), under = card ? card.getBoundingClientRect().bottom + 8 : top.y;
    Object.assign(mine.style, { width: `${w}px`, visibility: 'hidden', ...(spot ? { left: `${T.clamp(spot.x - w / 2, 8, Math.max(8, width - w - 8))}px`, bottom: `${Math.min(spot.y + 14, height - 170)}px` } : { left: `${top.x}px`, top: `${under}px` }) });
    mine.addEventListener('load', () => setTimeout(() => { if (taskCard === mine && !taskReady) { closeTask(); blocked(); } }, 900));
    root.append(mine); if (spot) mine.focus();
  }
  function closeTask() { taskCard?.remove(); taskCard = null; }
  function taskAlert({ id, minutes, list }) {
    games.stop(true); littles.use(list); send('perform', { act: 'wave', ms: 2200, forced: true }); sound.play('chime'); wake();
    const who = littles.where(id) ? 'Your little one is calling! ' : '';
    ui.say(minutes ? `${who}${minutes === 1 ? 'One minute' : `${minutes} minutes`} left for a task.` : 'Time is up for a task! Is it finished?', { ms: 15000 });
    openTask(id);
  }

  // Somebody has waited a while for a one-on-one. Who it is, only the panel says.
  function checkIn(count) {
    if (!shown) return;
    if (ui.bubble() || games.on()) return void setTimeout(checkIn, 1500, count);
    ui.say(count === 1 ? 'Somebody on your team would like some time with you.' : `${count} people on your team would like some time with you.`, { ms: 25000, buttons: [['Show me', () => openPanel('team')], ['Later', () => {}]] });
    send('perform', { act: 'wave', ms: 2200, forced: true }); sound.play('chime'); wake();
  }

  // --- Notepad ---
  const label = () => { hit.setAttribute('aria-label', `${pack.name}: open menu`); if (frame) frame.title = `${pack.name}'s notepad`; };
  const notepadOpen = () => !!frame && !frame.hidden;
  function placeNotepad() {
    const { width, height } = view(), w = 328, h = Math.min(520, height - 16);
    const right = body.x + 56, x = right + w < width ? right : body.x - 56 - w;
    Object.assign(frame.style, { height: `${h}px`, left: `${T.clamp(x, 8, Math.max(8, width - w - 8))}px`, top: `${T.clamp(body.y - h, 8, Math.max(8, height - h - 8))}px` });
  }
  function openNotepad() {
    closeTask(); if (!shown || notepadOpen()) return;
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
  // --- The panel: backpack, tools, commands and settings, in a protected frame like the notepad ---
  function openPanel(name) {
    if (!shown) return false;
    if (frameBlocked) { ask({ type: 'open-window', view: name }); return true; }
    const src = chrome.runtime.getURL(`panel/panel.html#${name}`);
    if (panel && panelReady) { panel.src = src; panel.focus(); return true; }
    closePanel();
    const { width, height } = view(), mine = document.createElement('iframe');
    panel = mine; panelReady = false;
    Object.assign(mine, { className: 'panel', title: `${pack.name}'s things`, src });
    Object.assign(mine.style, { width: `${Math.min(400, width - 24)}px`, height: `${Math.min(600, height - 24)}px` });
    mine.addEventListener('load', () => setTimeout(() => {
      if (panel !== mine || panelReady) return;
      frameBlocked = true; closePanel(); ask({ type: 'open-window', view: name });
    }, 900));
    root.append(mine); mine.focus();
    return true;
  }
  function closePanel() { panel?.remove(); panel = null; }
  const toggleNotepad = () => (notepadOpen() ? hideNotepad() : openNotepad());

  // --- Actions ---
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return; } catch { /* no permission here, or not https */ }
    const box = T.el('textarea', { value: text, style: 'position:fixed;opacity:0' }), was = document.activeElement;
    root.append(box); box.select();
    const ok = document.execCommand('copy');
    box.remove(); was?.focus?.({ preventScroll: true });
    if (!ok) throw new Error('This page would not let me copy.');
  }
  const need = (reply) => { if (!reply?.ok) throw new Error(reply?.error ?? 'Your buddy lost touch with Chrome. Reload the page.'); return reply; };
  // Until a frame without us is really on the screen. A busy page can take a while; the limit is for a window that stopped drawing.
  const nextFrame = () => new Promise((done) => { requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 40)))); setTimeout(done, 2500); });
  async function screenshot(how) {
    if (capturing) return;
    capturing = true;
    try { developed(await snap(how)); } finally { capturing = false; }
  }
  // Out of the picture while it is taken.
  async function snap(message) {
    host.style.setProperty('opacity', '0', 'important');
    try { await nextFrame(); return need(await ask({ type: 'capture', width: innerWidth, ...message })); } finally { host.style.removeProperty('opacity'); }
  }
  function developed(reply, note = '') {
    byHand = clock(); noise('shutter');
    if (!still()) canvas.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(6)' }, { filter: 'brightness(1)' }], { duration: 380 });
    if (reply.preview) return openPanel(`shot/${reply.id}`);
    ui.say(`Screenshot saved to Downloads.${note}`, { buttons: [['View and edit', () => openPanel(`shot/${reply.id}`)]] });
    feel('success');
  }
  const wholePage = async () => {
    if (capturing) return;
    capturing = true; ui.closeMenu(true); closePanel(); hideNotepad();
    try {
      const { cut, ...reply } = await T.scrollShots({ view, snap: (part) => snap({ type: 'capture-part', ...part }), between: (n, of) => ui.say(`Taking the whole page: ${n} of ${of}. Escape stops it.`, { ms: 4000 }) });
      if (reply.ok) developed(reply, cut ? ' This page is very long, so the picture stops part way down.' : ''); else { ask({ type: 'capture-stop' }); ui.say('Stopped. No picture was taken.'); }
    } finally { capturing = false; }
  };
  const someOfPage = async () => { ui.hush(); const box = await T.pickArea(ui.layer, view); if (box) await screenshot({ box }); };
  const keep = async (what, done) => { const r = need(await ask({ type: 'save', ...what })); ui.say(r.again ? 'Already in the backpack. Moved to the top.' : done, { buttons: [['Open backpack', () => openPanel('backpack')]] }); feel('saved'); };
  const glide = (top) => scrollTo({ top, behavior: still() ? 'auto' : 'smooth' });
  const ACT = {
    ...Object.fromEntries(Object.keys(T.TRICKS).map((act) => [act, () => { if (lockedTrick(act)) throw new Error('Not learned yet. Look in Rewards to see how.'); doTrick(act); }])),
    ...Object.fromEntries(Object.keys(T.GAMES).map((id) => [`game-${id}`, () => { if (!shown) throw new Error('Your buddy is hidden here.'); games.start(id); }])), 'games-menu': () => ui.openMenu('games-menu'),
    'tricks-menu': () => ui.openMenu('tricks-menu'), menu: () => ui.openMenu('menu'), 'tools-menu': () => ui.openMenu('tools-menu'), 'pet-menu': () => ui.openMenu('pet-menu'),
    screenshot: () => screenshot(), 'screenshot-page': wholePage, 'screenshot-area': someOfPage, 'open-notes': () => toggleNotepad(), 'schedule-task': () => { if (!shown) throw new Error('Your buddy is hidden here.'); openNotepad(); return ask({ type: 'want-task' }); },
    'save-page': () => keep({ kind: 'page' }, 'Page saved to the backpack.'),
    'copy-url': async () => { await copyText(location.href); ui.say('Page address copied.'); feel('success'); },
    'toggle-timer': async () => {
      const f = await ask({ type: 'timer', to: 'toggle' }), left = Math.ceil(T.pomodoro.left(f, Date.now()) / 60000);
      ui.say(f?.pausedLeft ? `Paused with ${left} min left.` : `${T.PHASES[f.phase]}: ${left} min.`, { buttons: f?.pausedLeft ? [['Resume', () => run('toggle-timer')], ['Reset', () => ask({ type: 'timer', to: 'reset' })]] : [['Pause', () => run('toggle-timer')]] });
    },
    'scroll-top': () => glide(0), 'scroll-bottom': () => glide(document.documentElement.scrollHeight),
    'show-pet': () => ask({ type: 'set-enabled', on: true }), 'hide-pet': () => ask({ type: 'set-enabled', on: false }), 'hide-here': () => ask({ type: 'hide-site' }),
    talk: async () => { if (!(await ask({ type: 'talk' }))?.ok) throw new Error('Not right now. Try again in a moment.'); },
    'come-down': () => { if (support === 'cloud') leave(); else ui.say('Already on the loose!'); }, 'show-time': () => showTime(), pat: () => { byHand = clock(); send('pet'); patted(); },
  };
  for (const [id, view_] of Object.entries({ 'open-backpack': 'backpack', 'my-team': 'team', settings: 'settings', 'command-center': 'commands', calculator: 'calculator', 'text-tools': 'text', 'qr-code': 'qr', tabs: 'tabs', timer: 'timer', wardrobe: 'wardrobe', photo: 'photo', achievements: 'achievements', guide: 'guide' })) ACT[id] = () => { if (!openPanel(view_)) throw new Error('Your buddy is hidden here.'); };
  async function run(id) {
    if (!id.startsWith('game-')) games.stop(true);
    try { if (!ACT[id]) throw new Error('That is not something I can do yet.'); await ACT[id](); wake(); return true; } catch (e) { ui.say(e.message, { bad: true }); feel('error'); return false; }
  }
  // A cheer, or a question with answers. Says no when something else is going on, so it can wait.
  function chat({ line, answers, ask: question }, asked, invite) {
    if (!shown || drag || capturing || games.on()) return false;
    if (asked) closePanel();
    else if (ui.menuOpen() || ui.sheet() || ui.bubble() || panel || card || taskCard || planned || notepadOpen() || assist.reader.on() || document.fullscreenElement || ['sleep', 'yawn', 'celebrate', 'deliver', 'banner'].includes(doing)) return false;
    if (invite) { const id = Object.keys(T.GAMES)[Math.floor(Math.random() * 5)]; ui.say(`I am bored! ${T.GAMES[id].label}?`, { ms: 20000, buttons: [['Let us play', () => run(`game-${id}`)], ['Another game', () => run('games-menu')], ['Not now', () => {}]] }); return true; }
    if (!question) { ui.say(line, { ms: 9000 }); return true; }
    ui.say(question, { ms: 30000, buttons: answers.map(([label, reply]) => [label, reply !== 'write' ? () => { ui.say(reply); feel('success'); } : async () => {
      if ((await ask({ type: 'write-answer', question }))?.ok && !notepadOpen()) toggleNotepad();
    }]) });
    return true;
  }
  function patted() { byHand = clock(); sound.play('voice'); ask({ type: 'award', kind: 'pet' }); if (moods.touch(clock())) feel('playful'); }

  const ui = T.createUI({ root, host, view, listen, run, anchor: () => ({ x: body.x, y: body.y, half: 40 * size(), tall: 90 * size() }), onMenu: (on) => { if (on) { byHand = clock(); noise('pop'); } send('attend', { on }); wake(); }, onPoint: () => { byHand = clock(); noise('tick'); },
    menuOf: (name) => (name === 'tricks-menu' ? [...T.MENUS[name], ...T.EXTRA_TRICKS.filter((id) => !lockedTrick(id))] : T.MENUS[name]) });
  // --- Games. While one is on, it moves the buddy; afterwards they go back to where they were ---
  const littles = T.createLittles({ root, before: buddyEl, view, size, still, nameAt: (id) => chrome.runtime.getURL(`notepad/name.html#${id}`), open: (id, spot) => { byHand = clock(); noise('pop'); openTask(id, spot); }, sheet: (who) => fetch(chrome.runtime.getURL(`characters/${who}/little.png`)).then((r) => r.blob()).then(createImageBitmap) });
  const showLittles = () => littles.show(shown && !!settings?.littles && !games.on());
  const games = T.createGames({ root, before: buddyEl, listen, view, body, size, ledges: () => T.scanLedges(document, view()), noise: (name) => { byHand = clock(); noise(name); }, report: (result) => ask({ type: 'award', kind: 'game', ...result }), more: () => run('games-menu'), hops: () => pack.gait === 'hop',
    onStart() {
      littles.show(false); closeTask();
      endDrag(); setHover(false); ui.closeMenu(true); ui.hush(); ui.closeSheet(); hideNotepad(); closePanel(); assist.clear(); gestures.cancel(); if (goal?.rope) leave();
      home ??= { x: body.x / view().width, y: body.y, on: support }; goal = null; roped = false; ropeEl.style.display = 'none'; faded = false; buddyEl.classList.remove('faded'); buddyEl.classList.add('playing'); send('input'); wake();
    },
    onEnd() {
      buddyEl.classList.remove('playing'); buddyEl.style.clipPath = ''; queueMicrotask(showLittles);
      if (home) { body.x = T.clamp(home.x * view().width, 24, Math.max(24, view().width - 24)); body.y = home.y; support = pin ? 'cloud' : home.on === 'cloud' ? 'floor' : home.on ?? 'floor'; }
      home = null; goal = null; body.vx = body.vy = 0; doing = 'idle'; since = clock(); send('landed'); send('input'); sound.stop(); wake();
    } });
  const assist = T.createAssist({ ui, host, view, listen, copyText, ask, keep, still, settings: () => settings, active: () => shown, onAct: () => { feel('success'); wake(); } });
  Object.assign(ACT, { 'page-outline': assist.outline, 'page-info': assist.info, 'inspect-element': assist.inspect, 'reading-mode': assist.reading });
  // Offer the way back to where reading stopped. It never scrolls by itself.
  async function resume() {
    if (!settings.rememberScroll || location.hash) return;
    const far = await ask({ type: 'place' });
    if (far && scrollY < 200 && shown) ui.say('Pick up where you stopped reading?', { ms: 9000, buttons: [['Take me there', () => glide(far * document.documentElement.scrollHeight)], ['No', () => ask({ type: 'place', far: 0 })]] });
  }
  listen(window, 'pagehide', () => { if (shown && settings.rememberScroll) ask({ type: 'place', far: scrollY > 800 ? scrollY / document.documentElement.scrollHeight : 0 }); });
  const gestures = T.createGestures({
    enabled: (name) => (settings?.gestures[name] ?? 'none') !== 'none', gap: () => T.CLICK_GAP[settings.sensitivity] ?? T.CLICK_GAP.normal,
    emit: (name) => { if (moods.touch(clock())) feel('playful'); run(settings.gestures[name]); },
  });

  // --- Cursor ---
  listen(window, 'pointermove', (e) => {
    if (!e.isTrusted || !shown) return;
    const now = clock(), dt = now - pointer.t, moved = Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y);
    const near = Math.hypot(e.clientX - body.x, e.clientY - (body.y - 40)) < 110;
    if (near && !drag && !notepadOpen() && dt > 4 && dt < 60 && moved / dt > ({ relaxed: 7, quick: 2.5 }[settings.sensitivity] ?? 3.5) && now - lastStartle > 8000) { lastStartle = now; send('startle'); }
    else send('input');
    pointer = { x: e.clientX, y: e.clientY, t: now };
  }, { capture: true });
  listen(hit, 'pointerenter', (e) => { if (e.pointerType !== 'touch' && !drag) setHover(true); });
  listen(hit, 'pointerleave', () => { if (!drag) setHover(false); });
  // Things that happen on the page. Only that they happened is used, never what was copied or played.
  listen(document, 'copy', (e) => { if (e.isTrusted && e.target !== host) feel('copied'); }, { capture: true });
  listen(document, 'playing', (e) => { if (e.isTrusted && !e.target.muted && e.target.volume > 0 && !(e.target.duration < 10)) feel('music'); }, { capture: true });
  const GONE = 'The internet went away. I am still here.';
  const news = (what, text) => { if (!shown) return; feel(what); if ((!ui.bubble() || ui.bubble().firstChild.textContent === GONE) && !ui.menuOpen()) ui.say(text, { ms: 5000 }); };
  listen(window, 'offline', () => { news('offline', GONE); if (shown) ask({ type: 'award', kind: 'offline' }); });
  listen(window, 'online', () => news('online', 'We are back online!'));
  for (const type of ['keydown', 'pointerdown', 'wheel']) listen(window, type, (e) => { if (e.isTrusted && shown) send('input'); }, { capture: true });
  listen(window, 'keydown', (e) => { if (e.isTrusted) typedAt = clock(); }, { capture: true });
  listen(document.documentElement, 'pointerleave', () => { pointer = { x: -999, y: -999, t: 0 }; });
  listen(window, 'scroll', () => { ledgesStale = true; if (shown && support !== 'floor' && support !== 'cloud') wake(); scrolled(); }, { capture: true });
  function scrolled() {
    const now = clock(), speed = Math.abs(scrollY - scrollY0) / Math.max(1, now - scrollAt);
    if (now - scrollAt < 200 && speed > 9) feel('scroll');
    scrollY0 = scrollY; scrollAt = now;
  }
  listen(window, 'pointerdown', (e) => { if (e.isTrusted && taskCard?.style.bottom && e.target !== host) closeTask(); }, { capture: true });
  listen(window, 'resize', () => { littles.resize(); if (pin) wake(); ledgesStale = true; if (notepadOpen()) placeNotepad(); });

  listen(hit, 'pointermove', (e) => {
    if (drag) {
      const now = clock(), dt = Math.max(1, now - drag.t);
      if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 6) return;
      if (!drag.moved) { drag.moved = true; gestures.cancel(); ui.closeMenu(true); ui.hush(); pin = null; peeking = false; setQuiet(); if (goal?.rope) goal.rope = false; support = null; send('landed'); send('drag'); ui.name(); shakes = []; byHand = now; noise('lift'); wake(); }
      const way = Math.sign(e.clientX - drag.x);
      if (way && way !== drag.way) { if (Math.abs(e.clientX - (drag.turnX ?? drag.x0)) > 24) shakes.push(now); drag.way = way; drag.turnX = drag.x; }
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
    if (stroke.turns.length >= 3) { stroke.turns = []; if (!notepadOpen()) { send('pet'); patted(); } }
  });
  listen(hit, 'pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault(); e.stopPropagation(); hit.setPointerCapture(e.pointerId);
    gestures.down(); lastTouch = e.pointerType; ui.name(); byHand = clock();
    drag = { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: clock(), vx: 0, vy: 0, moved: false };
  }, { passive: false });
  const whirl = () => { feel('dizzy'); ask({ type: 'award', kind: 'dizzy' }); };
  function endDrag() {
    if (!drag) return false;
    const { moved, vx, vy, t } = drag;
    drag = null;
    if (!moved) return false;
    send('drop'); byHand = clock(); setHover(false);
    const whirled = shakes.filter((at) => clock() - at < 2000).length >= 5; shakes = [];
    const fresh = clock() - t < 80;
    const thrown = fresh && Math.hypot(vx, vy) > 0.7;
    if (settings.putDown === 'stay' && !thrown) { goal = null; putDown(); squash(0.6); noise('land'); if (whirled) whirl(); wake(); return true; }
    if (settings.putDown === 'stay') ask({ type: 'spot', x: body.x / view().width, pin: null });
    goal = { rope: true };        // lets leave() treat him as off the ground
    leave(fresh ? { vx: T.clamp(vx, -1.4, 1.4), vy: T.clamp(vy, -1.6, 1) } : {});
    goal = null; if (thrown) noise('whoosh'); if (whirled) whirl(); wake();
    return true;
  }
  listen(hit, 'pointerup', (e) => { if (drag && !endDrag()) gestures.up({ shift: e.shiftKey, alt: e.altKey }); });
  listen(hit, 'pointercancel', () => { gestures.cancel(); endDrag(); });
  listen(hit, 'keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); run('menu'); } }, { passive: false });
  // Shift + right-click still gives Chrome's own menu. On touch the long press has already answered.
  listen(hit, 'contextmenu', (e) => {
    if (e.shiftKey || settings.gestures.right === 'none') return;
    e.preventDefault(); e.stopPropagation(); gestures.cancel();
    if (lastTouch !== 'touch') run(settings.gestures.right);
  }, { passive: false });

  // --- Dropping text and links into the backpack ---
  const dropKind = (d) => (d.types.includes('text/uri-list') && settings.dropLink ? 'link' : d.types.includes('text/plain') && !d.types.includes('text/uri-list') && settings.dropText ? 'snippet' : null);
  listen(hit, 'dragover', (e) => {
    if (!dropKind(e.dataTransfer)) return;
    e.preventDefault(); e.stopPropagation(); e.dataTransfer.dropEffect = 'copy';
    if (!ui.bubble()) ui.say('Drop it in my backpack!');
  }, { passive: false });
  listen(hit, 'drop', (e) => {
    const kind = dropKind(e.dataTransfer);
    if (!kind) return;
    e.preventDefault(); e.stopPropagation();
    if (kind === 'snippet') return void keep({ kind, text: e.dataTransfer.getData('text/plain') }, 'Text saved to the backpack.').catch((x) => ui.say(x.message, { bad: true }));
    const url = e.dataTransfer.getData('text/uri-list').split('\n').find((l) => l && !l.startsWith('#')) ?? '';
    const title = new DOMParser().parseFromString(e.dataTransfer.getData('text/html'), 'text/html').querySelector('a')?.textContent.trim() ?? '';
    keep({ kind, url: url.trim(), title }, 'Link saved to the backpack.').catch((x) => ui.say(x.message, { bad: true }));
  }, { passive: false });

  // --- Page and extension events ---
  listen(document, 'visibilitychange', () => { if (document.visibilityState === 'visible') hello(); else { hiddenAt = Date.now(); refresh(); } });
  listen(window, 'pageshow', (e) => { if (e.persisted) hello(); });
  listen(window, 'pagehide', () => { if (shown) ask({ type: 'spot', x: body.x / view().width }); });
  listen(document, 'fullscreenchange', refresh);
  listen(reducedMotion, 'change', setQuiet);

  function onMessage(message, sender, reply) {
    if (sender.id !== chrome.runtime.id) return;
    switch (message.type) {
      case 'active': active = message.on; useFocus(message.focus); useUnseen(message.unseen); usePin(message.pin); if (message.littles) littles.use(message.littles); refresh(); break;
      case 'focus': useFocus(message.focus); break;
      case 'celebrate': reply(shown); if (shown) send('celebrate'); break;
      case 'run': if (!shown && message.action !== 'show-pet') { reply(false); break; } run(message.action).then(reply); return true;
      case 'timer-done':
        reply(shown); if (!shown) break; games.stop(true);
        if (message.worked) { send('celebrate'); sound.play('proud'); } else feel('success');
        ui.say(`${message.title}!`, { ms: 20000, buttons: message.next ? [[`Start ${T.PHASES[message.next.phase].toLowerCase()} (${message.next.minutes} min)`, () => ask({ type: 'timer', to: 'start', ...message.next })], ['Not now', () => {}]] : [] });
        break;
      case 'gifts': useGifts(message.gifts); break;
      case 'news': reply(shown); useGifts(message.gifts); if (shown) setTimeout(function tell() { if (shown && (ui.bubble() || games.on())) setTimeout(tell, 1500); else if (shown) { ui.say(message.text, { ms: 4500, buttons: [['See rewards', () => openPanel('achievements')]] }); if (!message.calm) feel('milestone'); } }, 3400); break;
      case 'chat': reply(chat(message.invite ? {} : typeof message.line === 'string' ? { line: message.line } : message.line, message.asked, message.invite)); break;
      case 'panel-ready': panelReady = true; break;
      case 'panel-close': closePanel(); break;
      case 'say': if (shown) ui.say(message.text, { bad: message.bad }); break;
      case 'reminder':
        reply(shown); unseen = message.unseen; games.stop(true);
        if (shown && card) closeCard();
        if (shown) { planned = true; send('reminder'); }
        break;
      case 'littles':
        littles.use(message.list, message.left);
        if (message.left?.length && shown && settings.littles) { feel('success'); sound.play('chime'); }
        break;
      case 'task-alert': reply(shown); if (shown) taskAlert(message); break;
      case 'task-lost': reply(shown); if (shown) { littles.use(message.list); ui.say(`${message.count === 1 ? 'A task' : `${message.count} tasks`} ran out of time. ${settings.littles ? 'Click the stone if it is finished.' : 'Look in the notepad.'}`, { ms: 12000 }); } break;
      case 'task-name': littles.named(message.id, message.on); break;
      case 'check-in': reply(shown); if (shown) checkIn(message.count); break;
      case 'task-card': if (message.close) closeTask(); else if (taskCard) {
        // A card that grows, for a draft, moves up or down as far as it must to stay in the window.
        const s = taskCard.style, room = view().height, h = Math.min(message.height, room - 24), side = s.bottom ? 'bottom' : 'top';
        taskReady = true; Object.assign(s, { visibility: 'visible', height: `${h}px`, [side]: `${T.clamp(parseFloat(s[side]), 8, Math.max(8, room - h - 8))}px` });
      } break;
      case 'card-ready': cardReady = true; if (card) Object.assign(card.style, { visibility: 'visible', height: `${Math.min(message.height, view().height - 24)}px` }); break;
      case 'card-empty': unseen = 0; closeCard(); break;
      case 'open-notepad': games.stop(true); openNotepad(); break;
      case 'settings': useSettings(message.settings); break;
      case 'status': reply({ shown }); break;
      case 'toggle-notepad': reply(shown); if (shown) { games.stop(true); toggleNotepad(); } break;
      case 'show-time': reply(shown); if (shown) showTime(); break;
      case 'notepad-ready': frameReady = true; break;
      case 'typing': if (notepadOpen()) send('typing'); break;
      case 'note-deleted': send('eat'); break;
      case 'hide-notepad': hideNotepad(); break;
    }
  }
  chrome.runtime.onMessage.addListener(onMessage);

  function destroy() {
    stop.abort(); shown = false; gestures.cancel(); assist.stop(); littles.stop(); sound.close(); host.remove();
    if (timer > 0) cancelAnimationFrame(timer); else clearTimeout(-timer);
    try { chrome.runtime.onMessage.removeListener(onMessage); } catch { /* the old extension is gone */ }
  }
  // Lives in the extension's private world; web pages cannot reach it.
  T.buddy = { destroy, body, send, look: () => ({ game: games.name(), name: pack?.name, lift, doing, shown, support, goal, faded, night, card: !!card && cardReady, notepad: notepadOpen(), task: !!taskCard && taskReady, littles: littles.look(), pin, menu: ui.menuOpen(), hover: !!hover, tag: ui.tag()?.firstChild.textContent ?? null, says: ui.bubble()?.firstChild.textContent ?? null, sheet: ui.sheet()?.dataset.id ?? null, panel: !!panel && panelReady }), run, root, usePin, assist, ui, games, ledges: () => T.scanLedges(document, view()) };
  hello(true);
})();
