(() => {
  const T = globalThis.Thunder, P = T.panel, { el } = T;
  P.view('timer', { title: 'Focus timer', async show(box) {
    let state = (await P.local.get('focus')).focus ?? null;
    const phase = el('p', { style: 'text-align:center;margin:6px 0 0', role: 'status' }), clock = el('div', { className: 'big' }), buttons = el('div', { className: 'line wrap', style: 'justify-content:center;margin:8px 0' });
    const send = async (to, more = {}) => { state = await P.ask({ type: 'timer', to, ...more }); draw(); };
    const tick = () => { const s = Math.ceil(T.pomodoro.left(state, Date.now()) / 1000), t = state ? s : P.settings().timer.focus * 60; clock.textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
    function draw() {
      phase.textContent = !state ? 'Ready when you are' : `${T.PHASES[state.phase ?? 'focus']}${state.phase === 'focus' && state.round ? ` ${state.round}` : ''}${state.pausedLeft ? ', paused' : ''}`;
      buttons.replaceChildren(...(state ? [P.button(state.pausedLeft ? 'Resume' : 'Pause', () => send('toggle'), { className: 'main' }), P.button('Skip', () => send('skip')), P.button('Reset', () => send('reset'))]
        : [P.button('Start focus', () => send('start', { phase: 'focus' }), { className: 'main' }), P.button('Short break', () => send('start', { phase: 'short' })), P.button('Long break', () => send('start', { phase: 'long' }))]));
      tick();
    }
    const save = (k, v) => P.save({ timer: { ...P.settings().timer, [k]: v } });
    const number = (label, k, max) => el('label', { className: 'set' }, label, el('input', { type: 'number', min: 1, max, value: P.settings().timer[k], 'aria-label': label, on: { change: P.try(async (e) => { const v = Math.round(Math.max(1, Math.min(max, +e.target.value || T.DEFAULTS.timer[k]))); e.target.value = v; await save(k, v); tick(); }) } }));
    box.append(phase, clock, buttons, el('h2', {}, 'Lengths, in minutes'), number('Focus', 'focus', 180), number('Short break', 'short', 60), number('Long break', 'long', 120), number('Long break after this many', 'every', 12),
      el('label', { className: 'check' }, el('input', { type: 'checkbox', checked: P.settings().timer.auto, on: { change: P.try((e) => save('auto', e.target.checked)) } }), 'Start the next one by itself'),
      el('p', { className: 'soft' }, 'It keeps going when you change pages or close Chrome. Your buddy reads while you focus and celebrates when you finish.'));
    draw();
    const id = setInterval(tick, 500), heard = (c) => { if (c.focus) { state = c.focus.newValue ?? null; draw(); } };
    P.local.onChanged.addListener(heard);
    return () => { clearInterval(id); P.local.onChanged.removeListener(heard); };
  } });
})();
