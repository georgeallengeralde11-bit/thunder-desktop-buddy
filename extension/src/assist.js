// Help with the page itself: outline, facts, inspector, selected text, links and reading progress.
// Everything here happens on the page. Text leaves it only when a labelled button is pressed.
(() => {
  const T = (globalThis.Thunder ??= {});
  const EDIT = 'input,textarea,select,[contenteditable]:not([contenteditable=false])';
  const shown = (e) => e.checkVisibility?.({ visibilityProperty: true }) ?? true;
  T.createAssist = ({ ui, host, view, listen, copyText, ask, keep, settings, active, still, onAct }) => {
    const { el, icon, clamp } = T, layer = ui.layer, reader = T.createReader({ layer, view, listen });
    const btn = (label, fn, props = {}) => el('button', { className: 'btn', ...props, on: { click: fn } }, ...[].concat(label));
    const attempt = async (fn) => { try { await fn(); } catch (e) { ui.say(e.message, { bad: true }); } };
    // Many sites end a heading with a small link sign.
    const title = (h) => h.textContent.trim().replace(/\s+/g, ' ').replace(/\s*[#¶§🔗]+$/u, '').trim();
    const real = (h) => { const r = h.getBoundingClientRect(); return title(h) && shown(h) && r.width > 2 && r.height > 2; };
    const headings = () => {
      const all = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(real), body = all.filter((h) => !h.closest('nav,[role=navigation],[role=dialog]')), main = document.querySelector('main,[role=main]');
      const inside = main ? body.filter((h) => h.tagName === 'H1' || main.contains(h)) : [];
      return inside.length > 2 ? inside : body.length ? body : all;
    };

    // --- Outline ---
    let rows = [];
    function here() {
      if (!rows.length) return;
      // The lowest heading above the reading line. Sidebars come later in the page but sit higher up.
      let at = 0, best = -Infinity;
      rows.forEach(([h], i) => { const { top } = h.getBoundingClientRect(); if (top < view().height * 0.3 && top > best) { best = top; at = i; } });
      rows.forEach(([, r], i) => { if (r.classList.toggle('here', i === at)) r.setAttribute('aria-current', 'true'); else r.removeAttribute('aria-current'); });
    }
    function flash(target) {
      const r = target.getBoundingClientRect(), box = el('div', { style: `position:absolute;pointer-events:none;border:4px solid #ffd84a;left:${r.left - 8}px;top:${r.top - 6}px;width:${r.width + 16}px;height:${r.height + 12}px` });
      layer.append(box); setTimeout(() => box.remove(), 900);
    }
    function outline() {
      const list = headings();
      if (!list.length) throw new Error('This page has no headings to list.');
      const top = Math.min(...list.map((h) => +h.tagName[1]));
      rows = list.slice(0, 300).map((h) => [h, el('button', { className: 'row', style: `padding-left:${6 + Math.min(4, +h.tagName[1] - top) * 14}px`, on: { click: () => { h.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' }); setTimeout(() => flash(h), still() ? 50 : 600); } } }, title(h).slice(0, 140))]);
      ui.openSheet('On this page', el('div', {}, ...rows.map(([, r]) => r)), { id: 'outline', onClose: () => { rows = []; } }); here();
    }

    // --- Facts ---
    function info() {
      const words = T.countText(document.body?.innerText ?? '').words, links = [...document.querySelectorAll('a[href]')], away = links.filter((a) => /^https?:/.test(a.href) && new URL(a.href).hostname !== location.hostname).length;
      const facts = { Title: document.title || 'No title', Website: location.hostname || 'This computer', Headings: headings().length, Links: `${links.length}${away ? `, ${away} to other websites` : ''}`, Images: [...document.images].filter(shown).length, Words: `about ${words.toLocaleString()}`, 'Reading time': `about ${Math.max(1, Math.round(words / 220))} min` };
      ui.openSheet('Page info', el('dl', {}, ...Object.entries(facts).flatMap(([k, v]) => [el('dt', {}, k), el('dd', {}, String(v))])), { id: 'info' });
    }

    // --- Inspector: point, then click to hold ---
    let looking = null;
    const hex = (c) => { const m = c.match(/[\d.]+/g)?.map(Number); return !m || !c.startsWith('rgb') ? c : m[3] === 0 ? 'none' : `#${m.slice(0, 3).map((n) => Math.round(n).toString(16).padStart(2, '0')).join('')}${m[3] !== undefined ? ` at ${Math.round(m[3] * 100)}%` : ''}`; };
    function describe(e) {
      const s = getComputedStyle(e), r = e.getBoundingClientRect(), swatch = (c) => el('dd', {}, hex(c) === 'none' ? '' : el('span', { className: 'swatch', style: `background:${c}` }), hex(c));
      const name = e.tagName.toLowerCase() + (e.id ? `#${e.id}` : '') + [...e.classList].slice(0, 3).map((c) => `.${c}`).join('');
      const css = Object.fromEntries(['display', 'position', 'margin', 'padding', 'border', 'border-radius', 'box-shadow', 'opacity'].map((k) => [k, s.getPropertyValue(k)]).filter(([k, v]) => v && !['none', 'static', '0px', 'normal'].includes(v) && !(k === 'border' && v.startsWith('0px')) && !(k === 'opacity' && v === '1')));
      const text = [...Object.entries({ width: `${Math.round(r.width)}px`, height: `${Math.round(r.height)}px`, font: `${s.fontWeight} ${s.fontSize}/${s.lineHeight} ${s.fontFamily}`, color: s.color, 'background-color': s.backgroundColor }), ...Object.entries(css)].map(([k, v]) => `${k}: ${v};`).join('\n');
      return [el('dl', {}, el('dt', {}, 'Element'), el('dd', {}, name), el('dt', {}, 'Size'), el('dd', {}, `${Math.round(r.width)} × ${Math.round(r.height)} px`), el('dt', {}, 'Font'), el('dd', {}, `${s.fontFamily.split(',')[0].replace(/["']/g, '')}, ${s.fontSize}, weight ${s.fontWeight}`),
        el('dt', {}, 'Text'), swatch(s.color), el('dt', {}, 'Background'), swatch(s.backgroundColor), ...Object.entries(css).flatMap(([k, v]) => [el('dt', {}, k), el('dd', {}, v)])), text];
    }
    function inspect() {
      if (looking) return stopInspect();
      const stop = new AbortController(), frame = el('div', { style: 'position:absolute;pointer-events:none;border:2px solid #4b57d6;background:rgba(75,87,214,.14);display:none' }), body = el('div', {}, 'Point at anything on the page. Click to hold it, click again to go on.'), opts = { signal: stop.signal, capture: true };
      let held = false, css = '', target = null; looking = stop; layer.prepend(frame);
      ui.openSheet('Inspect', el('div', {}, body, el('div', { style: 'margin-top:10px' }, btn([icon('copy', 14), ' Copy CSS'], () => attempt(async () => { if (!css) throw new Error('Point at something first.'); await copyText(css); ui.say('CSS copied.'); })))), { id: 'inspect', onClose: () => { stop.abort(); frame.remove(); looking = null; } });
      const place = () => { if (!target?.isConnected) return; const r = target.getBoundingClientRect(); Object.assign(frame.style, { display: 'block', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` }); };
      addEventListener('pointermove', (e) => { if (held || e.target === host || !(e.target instanceof Element) || e.target === target) return; target = e.target; const [facts, text] = describe(target); css = text; body.replaceChildren(facts); place(); }, opts);
      addEventListener('scroll', place, opts);
      // The page must not react while the inspector is out.
      for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) addEventListener(type, (e) => { if (e.target === host) return; e.preventDefault(); e.stopImmediatePropagation(); if (type === 'click') { held = !held; frame.style.borderStyle = held ? 'dashed' : 'solid'; } }, { ...opts, passive: false });
    }
    const stopInspect = () => { if (looking) ui.closeSheet(); };

    // --- Reading mode ---
    function reading() {
      if (reader.on()) { reader.stop(); if (ui.sheet()?.dataset.id === 'reading') ui.closeSheet(); ui.say('Page back to normal.'); return; }
      reader.start(); comfort();
    }
    function comfort() {
      const h = reader.how, draw = () => {
        const step = (label, key, by, min, max, show) => el('div', { style: 'display:flex;align-items:center;gap:8px;margin:8px 0' }, el('span', { style: 'flex:1' }, label), btn('−', () => { reader.set({ [key]: clamp(+(h()[key] - by).toFixed(2), min, max) }); draw(); }, { 'aria-label': `${label}: less` }), el('b', { style: 'width:44px;text-align:center' }, show(h()[key])), btn('+', () => { reader.set({ [key]: clamp(+(h()[key] + by).toFixed(2), min, max) }); draw(); }, { 'aria-label': `${label}: more` }));
        const flip = (label, key) => btn(label, () => { reader.set({ [key]: !h()[key] }); draw(); }, { 'aria-pressed': h()[key] });
        const at = box.getRootNode().activeElement?.textContent;
        box.replaceChildren(step('Text size', 'size', 0.1, 0.8, 2, (v) => `${Math.round(v * 100)}%`), step('Line height', 'line', 0.1, 1.2, 2.4, (v) => v.toFixed(1)),
          el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin:10px 0' }, ...[['page', 'As is'], ['light', 'Light'], ['sepia', 'Sepia'], ['dark', 'Dark']].map(([k, label]) => btn(label, () => { reader.set({ paper: k }); draw(); }, { 'aria-pressed': h().paper === k }))),
          el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin:10px 0' }, flip('Focus on one paragraph', 'focus'), flip('Hide distractions', 'hide')), btn('Back to normal', reading));
        if (at) [...box.querySelectorAll('button')].find((b) => b.textContent === at)?.focus({ preventScroll: true });
      }, box = el('div');
      ui.openSheet('Reading', box, { id: 'reading', onClose: () => reader.beside(false) }); reader.beside(true); draw();
    }

    // --- Selected text ---
    let bar = null;
    const hideBar = () => { bar?.remove(); bar = null; };
    const picked = () => { const s = getSelection(), n = s?.anchorNode, e = n?.nodeType === 1 ? n : n?.parentElement; return !s || s.isCollapsed || !e || e.closest(EDIT) || document.activeElement?.matches(EDIT) ? '' : s.toString().trim(); };
    function speak(text) {
      const synth = speechSynthesis;
      if (synth.speaking) { synth.cancel(); return ui.say('Stopped.'); }
      // Only voices on this computer. Others would send the text away.
      const lang = (document.documentElement.lang || navigator.language).slice(0, 2), mine = synth.getVoices().filter((v) => v.localService), voice = mine.find((v) => v.lang.startsWith(lang)) ?? mine[0];
      if (!voice) throw new Error('No voice is installed on this computer.');
      const u = new SpeechSynthesisUtterance(text.slice(0, 5000)); u.voice = voice; u.lang = voice.lang; synth.speak(u);
      ui.say('Reading aloud.', { ms: 6000, buttons: [['Stop', () => synth.cancel()]] });
    }
    function showBar() {
      if (!settings()?.selectionBar || !active() || looking) return;
      const text = picked(); hideBar();
      if (text.length < 2) return;
      const r = getSelection().getRangeAt(0).getBoundingClientRect(), count = T.countText(text);
      if (!r.width && !r.height) return;
      const make = (i, label, about, fn) => el('button', { title: about, on: { click: () => attempt(async () => { hideBar(); await fn(); onAct(); }) } }, icon(i, 16), label);
      bar = el('div', { className: 'box bar', role: 'toolbar', 'aria-label': 'Selected text', on: { pointerdown: (e) => e.preventDefault(), mousedown: (e) => e.preventDefault() } },
        make('copy', 'Copy', 'Copy this text', async () => { await copyText(text); ui.say('Copied.'); }),
        make('bag', 'Save', 'Save to the backpack', () => keep({ kind: 'snippet', text }, 'Text saved to the backpack.')),
        make('note', 'Note', 'Add to your notes', async () => { const reply = await ask({ type: 'add-note', text }); if (!reply?.ok) throw new Error('The note could not be saved.'); ui.say(reply.added ? 'Added to this page\'s note.' : 'New note made.'); }),
        make('speak', 'Read', 'Read aloud on this computer', () => speak(text)),
        make('text', 'Count', 'Count words', () => ui.say(`${count.words} ${count.words === 1 ? 'word' : 'words'}, ${count.characters} characters.`)),
        ...(count.words === 1 ? [make('book', 'Define', 'Opens Wiktionary with this word', () => ask({ type: 'look-up', kind: 'define', text }))] : []),
        make('open', 'Translate', 'Opens Google Translate with this text', () => ask({ type: 'look-up', kind: 'translate', text, lang: navigator.language })));
      layer.append(bar);
      const v = view(), w = bar.offsetWidth, h = bar.offsetHeight, above = r.top - h - 12;
      Object.assign(bar.style, { left: `${clamp(r.left + r.width / 2 - w / 2, 4, Math.max(4, v.width - w - 12))}px`, top: `${above > 4 ? above : clamp(r.bottom + 8, 4, v.height - h - 12)}px` });
    }
    listen(window, 'pointerup', (e) => { if (e.target !== host) setTimeout(showBar, 10); }, { capture: true });
    listen(window, 'keyup', (e) => { if (e.shiftKey || (e.key === 'a' && (e.ctrlKey || e.metaKey))) showBar(); }, { capture: true });
    listen(document, 'selectionchange', () => { if (bar && !picked()) hideBar(); });
    listen(window, 'keydown', (e) => { if (e.key === 'Escape') hideBar(); }, { capture: true });

    // --- Reading progress, on long pages, while scrolling ---
    let line = null, lineTimer = 0, queued = false;
    listen(window, 'scroll', (e) => {
      if (e.target === document) hideBar();
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false; here();
        const root = document.documentElement, far = root.scrollHeight - innerHeight;
        if (!active() || !settings()?.progressBar || far < innerHeight * 2) return;
        line ??= layer.appendChild(el('div', { className: 'progress', 'aria-hidden': 'true' }, el('i')));
        line.firstChild.style.transform = `scaleX(${clamp(scrollY / far, 0, 1)})`; line.style.opacity = 1;
        clearTimeout(lineTimer); lineTimer = setTimeout(() => { if (line) line.style.opacity = 0; }, 1400);
      });
    }, { capture: true });

    // --- Where a link leads ---
    let chip = null, chipTimer = 0;
    const hideChip = () => { clearTimeout(chipTimer); chip?.remove(); chip = null; };
    listen(document, 'pointerover', (e) => {
      if (!settings()?.linkPreview || !active()) return;
      const a = e.target.closest?.('a[href]'); hideChip();
      if (!a || !/^(https?|mailto|tel):/.test(a.href)) return;
      const { clientX: x, clientY: y } = e;
      chipTimer = setTimeout(() => {
        const u = new URL(a.href), where = u.protocol.startsWith('http') ? (u.hostname === location.hostname ? 'This website' : u.hostname) : u.protocol === 'tel:' ? `Calls ${u.pathname}` : `Writes to ${u.pathname}`;
        chip = el('div', { className: 'box chip' }, icon('link', 13), el('span', {}, where, u.protocol === 'http:' && u.hostname !== 'localhost' ? ' (not secure)' : '', a.target === '_blank' ? ', new tab' : '')); layer.append(chip);
        Object.assign(chip.style, { left: `${clamp(x + 12, 4, Math.max(4, view().width - chip.offsetWidth - 12))}px`, top: `${y + 60 > view().height ? y - 46 : y + 20}px` });
      }, 450);
    });
    listen(document, 'pointerdown', hideChip); listen(window, 'scroll', hideChip, { capture: true });

    return { outline, info, inspect, reading, reader, clear() { hideBar(); hideChip(); stopInspect(); line?.remove(); line = null; }, stop() { this.clear(); clearTimeout(lineTimer); reader.stop(); } };
  };
})();
