// The wardrobe: try things on, choose colours, or let chance decide.
(() => {
  const T = globalThis.Thunder, P = T.panel, { el } = T;
  let tab = 'hat';
  const COLOURS = { red: 'Red', orange: 'Orange', yellow: 'Yellow', green: 'Green', teal: 'Teal', blue: 'Blue', purple: 'Purple', pink: 'Pink', brown: 'Brown', black: 'Black', white: 'White' };

  P.view('wardrobe', { title: 'Wardrobe', back: 'settings', async show(box) {
    const { pack, make } = await P.sprite(), { progress } = await P.local.get('progress');
    const locked = (slot, id) => !T.isOpen(progress, slot, id) && P.settings().look[slot] !== id;
    const look = () => P.settings().look, still = matchMedia('(prefers-reduced-motion: reduce)').matches;

    const mirror = el('canvas', { className: 'mirror', role: 'img' }), big = make(mirror), small = el('canvas'), one = make(small), started = performance.now();
    const describe = () => { const on = T.wearing(look()), names = Object.entries(on).filter(([k, id]) => id !== T.EMPTY[k] && id !== 'bare').map(([k, id]) => T.SLOTS[k][1][id].label.toLowerCase()); mirror.setAttribute('aria-label', names.length ? `${pack.name} wearing: ${names.join(', ')}` : `${pack.name} wearing nothing extra`); };
    const reflect = () => { const t = performance.now() - started; big.draw({ animation: Math.floor(t / 4000) % 2 && !still ? 'idle' : 'sit', time: t, facing: 1, still, look: look() }); };
    const tile = (slot, id) => { one.draw({ animation: 'sit', time: 0, facing: 1, still: true, look: { ...look(), [slot]: id } }); const c = el('canvas', { width: 72, height: 66 }); c.getContext('2d').drawImage(small, -6, -13); return c; };

    const wear = async (change) => {
      await P.save({ look: { ...look(), ...change } }); reflect(); paint();
      const on = T.wearing(look()); P.ask({ type: 'award', kind: 'dress', full: Object.keys(on).every((k) => on[k] !== T.EMPTY[k] && on[k] !== 'bare') });
    };
    const tabs = el('div', { className: 'line tabs', role: 'group', 'aria-label': 'What to change' }), colours = el('div', { className: 'swatches', role: 'group', 'aria-label': 'Colour' }), picks = el('div', { className: 'picks' });
    function paint() {
      describe();
      const [, items] = T.SLOTS[tab], on = T.wearing(look())[tab], tint = items[on].tint, had = box.contains(document.activeElement) && document.activeElement.dataset;
      const again = had && { ...had };
      tabs.replaceChildren(...Object.entries(T.SLOTS).map(([id, [label]]) => P.button(label, () => { tab = id; paint(); }, { 'aria-pressed': String(id === tab), data: { tab: id } })));
      colours.hidden = !tint;
      colours.replaceChildren(...(tint ? Object.entries(COLOURS).map(([id, label]) => P.button('', () => wear({ tints: { ...look().tints, [tab]: id } }), { 'aria-label': label, title: label, 'aria-pressed': String((look().tints?.[tab] ?? tint) === id), style: `background:${T.TINTS[id][0]}`, data: { tint: id } })) : []));
      picks.replaceChildren(...Object.entries(items).map(([id, item]) => {
        const shut = locked(tab, id);
        return P.button([tile(tab, id), item.label, ...(shut ? [el('span', { className: 'soft' }, T.howTo(`${tab}:${id}`))] : [])], () => wear({ [tab]: id }), { 'aria-pressed': String(id === on), disabled: shut, data: { wear: id } });
      }));
      // Everything was rebuilt, so put the keyboard back where it was.
      if (again) for (const k of ['tab', 'tint', 'wear']) if (again[k]) box.querySelector(`[data-${k}="${again[k]}"]`)?.focus();
    }
    const any = (list) => list[Math.floor(Math.random() * list.length)];
    const surprise = () => {
      const change = { tints: {} };
      for (const [slot, [, items]] of Object.entries(T.SLOTS)) {
        const open = Object.keys(items).filter((id) => id !== T.EMPTY[slot] && id !== 'bare' && !locked(slot, id));
        change[slot] = Math.random() < { hat: 0.9, clothes: 0.8, neck: 0.4, face: 0.45, back: 0.4 }[slot] ? any(open) : T.EMPTY[slot];
        change.tints[slot] = any(Object.keys(COLOURS));
      }
      return wear(change);
    };
    box.append(el('div', { className: 'dressing' }, mirror, el('div', {}, P.button('Surprise me', surprise, { className: 'main' }), P.button('Take it all off', () => wear({ ...T.EMPTY, tints: {} })), P.button('Photo booth', () => P.go('photo')))), tabs, colours, picks);
    paint(); reflect();
    const clock = still ? 0 : setInterval(reflect, 120);
    return () => clearInterval(clock);
  } });
})();
