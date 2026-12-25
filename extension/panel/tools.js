(() => {
  const T = globalThis.Thunder, P = T.panel, { el, icon } = T;
  P.view('tools', { title: 'Tools', show(box) {
    const tiles = ['screenshot', 'screenshot-page', 'screenshot-area', 'calculator', 'text-tools', 'qr-code', 'page-outline', 'page-info', 'inspect-element', 'reading-mode', 'tabs', 'timer', 'photo', 'achievements', 'guide'].map(T.action);
    box.append(el('div', { className: 'tiles' }, ...tiles.map((a) => P.button([icon(a.icon, 24), a.label], () => P.run(a.id), { title: a.about }))));
  } });

  P.view('calculator', { title: 'Calculator', back: 'tools', show(box) {
    const input = el('input', { type: 'text', 'aria-label': 'Sum', placeholder: '12 × 3 + 4', autocomplete: 'off', style: 'font-size:20px;text-align:right', data: { first: '' } });
    const out = el('div', { className: 'big', role: 'status', style: 'font-size:34px;text-align:right;overflow-wrap:anywhere;line-height:44px;min-height:44px' });
    const quiet = () => { try { out.textContent = T.calculate(input.value).toLocaleString([], { maximumFractionDigits: 10 }); } catch { out.textContent = ''; } };
    const equals = () => { const v = T.calculate(input.value); input.value = String(v); quiet(); return v; };
    const type = (t) => { const [a, b] = [input.selectionStart, input.selectionEnd]; input.setRangeText(t, a, b, 'end'); input.focus(); quiet(); };
    input.oninput = quiet; input.onkeydown = (e) => { if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); P.try(equals)(); } };
    const keys = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '0', '.', '%', '+', '(', ')', '⌫', '='];
    box.append(input, out, el('div', { className: 'keys' }, ...keys.map((k) => P.button(k, () => { if (k === '=') equals(); else if (k === '⌫') { input.value = input.value.slice(0, -1); quiet(); } else type(k); }, k === '⌫' ? { 'aria-label': 'Delete last' } : k === '=' ? { className: 'main' } : {}))),
      el('div', { className: 'line', style: 'margin-top:10px' }, P.button('Copy result', () => P.copy(String(T.calculate(input.value)))), P.button('Clear', () => { input.value = ''; quiet(); input.focus(); })));
    input.focus();
  } });

  P.view('text', { title: 'Text tools', back: 'tools', show(box) {
    const area = el('textarea', { 'aria-label': 'Text', placeholder: 'Type or paste text here', style: 'min-height:170px', data: { first: '' } }), count = el('p', { className: 'soft', role: 'status' }); let was = null;
    const n = (v, w) => `${v} ${w}${v === 1 ? '' : 's'}`, tell = () => { const c = T.countText(area.value); count.textContent = `${n(c.words, 'word')}, ${n(c.characters, 'character')} (${c.withoutSpaces} without spaces), ${n(c.lines, 'line')}, about ${c.minutes} min to read`; };
    area.oninput = tell; tell();
    box.append(area, count, el('div', { className: 'line wrap' }, ...Object.values(T.TEXT_TOOLS).map(([label, fn]) => P.button(label, () => { was = area.value; area.value = fn(area.value); tell(); }))),
      el('div', { className: 'line', style: 'margin-top:10px' }, P.button('Copy', () => P.copy(area.value), { className: 'main' }), P.button('Undo', () => { if (was !== null) { [area.value, was] = [was, area.value]; tell(); } })));
    area.focus();
  } });

  P.view('qr', { title: 'QR code', back: 'tools', async show(box) {
    const tab = await P.pageTab(), input = el('input', { type: 'text', value: tab?.url ?? '', 'aria-label': 'Address or text' }), canvas = el('canvas', { role: 'img', 'aria-label': 'QR code', style: 'display:block;margin:12px auto;width:250px;max-width:100%;image-rendering:pixelated;border:2px solid var(--line)' });
    const draw = () => {
      const rows = T.qr(input.value || ' '), edge = 4, k = Math.max(2, Math.floor(720 / (rows.length + 2 * edge))), size = (rows.length + 2 * edge) * k, g = canvas.getContext('2d');
      canvas.width = canvas.height = size; g.fillStyle = '#fff'; g.fillRect(0, 0, size, size); g.fillStyle = '#000';
      rows.forEach((r, y) => r.forEach((on, x) => { if (on) g.fillRect((x + edge) * k, (y + edge) * k, k, k); }));
    };
    input.oninput = P.try(draw);
    box.append(el('p', { className: 'soft' }, 'Point a phone camera at it to open the page there. Made on this computer.'), input, canvas, el('div', { className: 'line', style: 'justify-content:center' },
      P.button('Download', () => new Promise((done) => canvas.toBlob((b) => { P.download(b, 'thunder-qr-code.png'); P.say('Downloaded.'); done(); })), { className: 'main' }), P.button('Copy address', () => P.copy(input.value))));
    draw();
  } });
})();
