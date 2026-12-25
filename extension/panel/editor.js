// Look at a screenshot, mark it up, download it. Marks are kept as a list, so undo and redo are exact.
(() => {
  const T = globalThis.Thunder, P = T.panel, { el, icon } = T;
  const TOOLS = [['pen', 'Draw', 'pen'], ['mark', 'Highlight', 'mark'], ['arrow', 'Arrow', 'arrow'], ['text', 'Text', 'text'], ['crop', 'Crop', 'crop']];
  const COLOURS = { Red: '#e5243f', Yellow: '#ffd400', Blue: '#2f6bff', Black: '#151515', White: '#ffffff' };

  T.paintMark = (g, m, k) => {
    g.save(); g.strokeStyle = g.fillStyle = m.colour; g.lineCap = g.lineJoin = 'round'; g.lineWidth = m.size * k;
    const [a] = m.points, b = m.points.at(-1);
    if (m.tool === 'text') { g.font = `700 ${m.size * 6 * k}px "Trebuchet MS", sans-serif`; g.textBaseline = 'top'; g.fillText(m.text, a.x, a.y); }
    else if (m.tool === 'arrow') {
      const turn = Math.atan2(b.y - a.y, b.x - a.x), head = Math.min(m.size * 5 * k, Math.hypot(b.x - a.x, b.y - a.y));
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y);
      for (const s of [-0.5, 0.5]) { g.moveTo(b.x, b.y); g.lineTo(b.x - head * Math.cos(turn + s), b.y - head * Math.sin(turn + s)); }
      g.stroke();
    } else {
      if (m.tool === 'mark') { g.globalAlpha = 0.38; g.lineWidth = m.size * 5 * k; g.lineCap = 'butt'; }
      g.beginPath(); g.moveTo(a.x, a.y); for (const p of m.points.slice(1)) g.lineTo(p.x, p.y); if (m.points.length === 1) g.lineTo(a.x + 0.1, a.y); g.stroke();
    }
    g.restore();
  };

  P.view('shot', { title: 'Screenshot', back: 'backpack', async show(box, id) {
    const got = await P.ask({ type: 'shot', id });
    if (!got?.ok) throw new Error('That screenshot is no longer here.');
    const picture = await createImageBitmap(await (await fetch(got.data)).blob());
    let done = [], undone = [], tool = 'pen', colour = COLOURS.Red, live = null;
    const canvas = el('canvas', { className: 'shot', 'aria-label': 'Screenshot. Draw on it with the tools above.' }), g = canvas.getContext('2d');
    const frame = () => done.filter((m) => m.tool === 'crop').at(-1)?.box ?? { x: 0, y: 0, w: picture.width, h: picture.height };
    const k = Math.max(1, picture.width / 900);          // marks scale with the picture
    function draw() {
      const f = frame(); canvas.width = f.w; canvas.height = f.h;
      g.save(); g.translate(-f.x, -f.y); g.drawImage(picture, 0, 0);
      for (const m of [...done, live]) if (m && m.tool !== 'crop') T.paintMark(g, m, k);
      g.restore();
      if (live?.tool === 'crop') { const { x, y, w, h } = live.box; g.fillStyle = 'rgba(20,16,50,.55)'; g.beginPath(); g.rect(0, 0, f.w, f.h); g.rect(x - f.x, y - f.y, w, h); g.fill('evenodd'); }
      undo.disabled = !done.length; redo.disabled = !undone.length;
    }
    const add = (m) => { done.push(m); undone = []; live = null; draw(); };
    const at = (e) => { const r = canvas.getBoundingClientRect(), f = frame(); return { x: f.x + T.clampTo((e.clientX - r.left) / r.width, 0, 1) * f.w, y: f.y + T.clampTo((e.clientY - r.top) / r.height, 0, 1) * f.h }; };
    const area = (a, b) => ({ x: Math.round(Math.min(a.x, b.x)), y: Math.round(Math.min(a.y, b.y)), w: Math.round(Math.abs(a.x - b.x)), h: Math.round(Math.abs(a.y - b.y)) });
    canvas.onpointerdown = (e) => {
      if (e.button) return;
      e.preventDefault(); const p = at(e);
      if (tool === 'text') { const text = words.value.trim(); if (!text) { P.say('Type your text first, then click where it goes.'); words.focus(); return; } return add({ tool, colour, size: 4, points: [p], text }); }
      canvas.setPointerCapture(e.pointerId); live = { tool, colour, size: 4, points: [p], box: area(p, p) }; draw();
    };
    canvas.onpointermove = (e) => { if (!live) return; const p = at(e); if (tool === 'pen') live.points.push(p); else live.points = [live.points[0], p]; live.box = area(live.points[0], p); draw(); };
    canvas.onpointerup = () => { if (!live) return; if (live.tool === 'crop' && (live.box.w < 20 || live.box.h < 20)) { live = null; draw(); P.say('Drag a larger area to crop.'); } else add(live); };
    const tools = el('div', { className: 'line wrap', role: 'group', 'aria-label': 'Tools' }, ...TOOLS.map(([t, label, i]) => el('button', { title: label, 'aria-label': label, 'aria-pressed': t === tool, on: { click: (e) => { tool = t; for (const b of tools.children) b.setAttribute('aria-pressed', b === e.currentTarget); words.hidden = t !== 'text'; if (t === 'text') words.focus(); } } }, icon(i, 16))));
    const words = el('input', { type: 'text', placeholder: 'Your text, then click the picture', 'aria-label': 'Text to add', maxLength: 120, hidden: true });
    const ink = el('select', { 'aria-label': 'Colour', style: 'width:auto', on: { change: (e) => { colour = COLOURS[e.target.value]; } } }, ...Object.keys(COLOURS).map((c) => el('option', {}, c)));
    const undo = P.button(icon('undo', 16), () => { undone.push(done.pop()); draw(); }, { 'aria-label': 'Undo', title: 'Undo' }), redo = P.button(icon('redo', 16), () => { done.push(undone.pop()); draw(); }, { 'aria-label': 'Redo', title: 'Redo' });
    const blob = () => new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error('The picture could not be made.'))), 'image/png'));
    const keys = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && e.target !== words) { e.preventDefault(); (e.shiftKey ? redo : undo).click(); } };
    addEventListener('keydown', keys);
    tools.append(ink, undo, redo);
    box.append(tools, el('div', { style: 'margin:8px 0' }, words), canvas, el('p', { className: 'soft', style: 'margin:8px 0' }, `${got.item.title}, ${P.when(got.item.savedAt)}`), el('div', { className: 'line wrap' },
      P.button('Download', async () => { P.download(await blob(), done.length ? got.item.name.replace('.png', ' edited.png') : got.item.name); P.say('Downloaded.'); }, { className: 'main' }),
      P.button('Keep edits', async () => { const r = await P.ask({ type: 'shot-save', id, data: canvas.toDataURL('image/png') }); if (!r?.ok) throw new Error('The edits could not be kept.'); P.say('Saved in the backpack.'); }),
      P.button('Copy picture', async () => { await navigator.clipboard.write([new ClipboardItem({ 'image/png': await blob() })]); P.say('Picture copied.'); }),
      P.button('Delete', async () => { await P.ask({ type: 'shot-remove', id }); P.go('backpack'); })));
    draw();
    return () => removeEventListener('keydown', keys);
  } });
  T.clampTo = (v, a, b) => Math.max(a, Math.min(b, v));
})();
