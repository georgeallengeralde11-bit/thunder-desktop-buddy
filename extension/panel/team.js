// My Team: a list of the people somebody leads, and a card for each. Everything here stays on this computer.
(() => {
  const T = globalThis.Thunder, P = T.panel, { el } = T;
  const face = (who, stage = 'child') => el('span', { className: 'face', 'aria-hidden': 'true', style: `background-image:url(../characters/${who}/little.png);background-position-x:${-T.LITTLE.frames.indexOf(stage) * T.LITTLE.width}px` });
  const ask = async (message) => { const r = await P.ask(message); if (!r?.ok) throw new Error(r?.error ?? 'That did not work. Try again.'); return r; };
  const local = (ms) => new Date(ms - new Date(ms).getTimezoneOffset() * 60000).toISOString();
  const openTasks = (all, id) => T.liveTasks(all).filter((t) => t.person === id && !t.doneAt).sort((a, b) => a.due - b.due);
  // Runs again when somebody or a task changes, here or elsewhere.
  const watch = (draw) => { const hear = (c) => { if (Object.keys(c).some((k) => /^(person|task|note):/.test(k))) draw(); }; P.local.onChanged.addListener(hear); return () => P.local.onChanged.removeListener(hear); };
  const looks = async () => {
    const { progress } = await P.local.get('progress'), ids = (await (await fetch('../characters/index.json')).json()).filter((id) => T.isOpen(progress, 'character', id));
    return Object.fromEntries(await Promise.all(ids.map(async (id) => [id, (await (await fetch(`../characters/${id}/pack.json`)).json()).name])));
  };

  P.view('team', { title: 'My Team', async show(box) {
    const list = el('ul', { className: 'items people' }), intro = el('div'), name = el('input', { type: 'text', placeholder: 'Name', 'aria-label': 'Name', maxLength: 80, autocomplete: 'off' }), role = el('input', { type: 'text', placeholder: 'What they do (optional)', 'aria-label': 'What they do', maxLength: 120, autocomplete: 'off' });
    async function draw() {
      const all = await P.local.get(null), now = Date.now(), people = T.peopleIn(all);
      const rows = people.map((p) => { const tasks = openTasks(all, p.id); return { p, tasks, late: tasks.filter((t) => t.due <= now).length, due: T.checkInDue(p, now) }; }).sort((a, b) => b.due - a.due || !!b.late - !!a.late);
      intro.replaceChildren(...(people.length ? [] : [el('p', {}, 'Add the people you lead, and I will remember them with you: what they are good at, when you last talked, and what you gave them to do.'), el('p', { className: 'soft' }, 'What you write about people stays in this Chrome, on this computer. It is never sent anywhere, and websites cannot see it.')]));
      list.replaceChildren(...rows.map(({ p, tasks, late, due }) => el('li', {}, el('button', { type: 'button', className: 'person', data: { id: p.id }, on: { click: () => P.go(`person/${p.id}`) } }, face(p.who), el('span', { className: 'grow' },
        el('strong', {}, p.name), p.role ? el('span', { className: 'soft' }, p.role) : null, el('span', { className: due ? 'late' : 'soft' }, `${T.metText(p, now)}${due ? '. Time to catch up' : ''}`),
        tasks.length ? el('span', { className: late ? 'late' : 'soft' }, `${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'}${late ? `, ${late} late` : ''}`) : null)))));
    }
    const add = P.try(async (e) => {
      e.preventDefault(); const { id } = await ask({ type: 'person-save', name: name.value, role: role.value, who: await T.nextLook(P.local) }); P.go(`person/${id}`);
    });
    box.append(intro, list, el('form', { className: 'box', on: { submit: add } }, el('strong', {}, 'Add somebody'), name, role, el('div', {}, el('button', { className: 'main' }, 'Add to my team'))));
    await draw(); const stop = watch(draw), timer = setInterval(draw, 60000);
    return () => { stop(); clearInterval(timer); };
  } });

  P.view('person', { title: 'My Team', back: 'team', async show(box, id) {
    const read = async () => { const all = await P.local.get(null); return { all, p: all[`person:${id}`] }; };
    const { p } = await read();
    if (!p) throw new Error('That person is no longer on your team.');
    // What is typed is kept a moment later, and at once when leaving.
    let waiting = {}, timer = 0;
    const keep = P.try(async () => { clearTimeout(timer); const change = waiting; waiting = {}; if (Object.keys(change).length) await ask({ type: 'person-save', id, ...change }); });
    const field = (label, key, props = {}, tag = 'input') => el('label', { className: 'field' }, label, el(tag, { ...(tag === 'input' ? { type: 'text' } : {}), value: p[key], ...props, on: { input: (e) => { waiting[key] = e.target.value; clearTimeout(timer); timer = setTimeout(keep, 600); }, blur: () => keep() } }));
    const pick = (label, value, options, save) => el('label', { className: 'set' }, label, el('select', { on: { change: P.try((e) => save(e.target.value)) } }, ...options.map(([v, text]) => el('option', { value: v, selected: v === String(value) }, text))));
    const look = el('div'), names = await looks(); names[p.who] ??= p.who;

    // One-on-ones
    const met = el('p', { role: 'status' }), log = el('ul', { className: 'items log' }), day = el('input', { type: 'date', 'aria-label': 'Day of the one-on-one', value: local(Date.now()).slice(0, 10), max: local(Date.now()).slice(0, 10) }), about = el('textarea', { 'aria-label': 'What you talked about', placeholder: 'What did you talk about? (optional)', style: 'min-height:60px' }); let every = false;
    const add = P.try(async (e) => {
      e.preventDefault(); if (!day.value) throw new Error('Pick the day you talked.');
      // Today means now; another day means the middle of it.
      const now = Date.now(), at = day.value === local(now).slice(0, 10) ? now : new Date(`${day.value}T12:00`).getTime();
      await ask({ type: 'person-met', id, at, text: about.value }); about.value = ''; day.value = day.max = local(now).slice(0, 10); P.say('One-on-one saved.');
    });
    // Tasks
    const list = el('ul', { className: 'items' }), what = el('input', { type: 'text', 'aria-label': 'Task', placeholder: 'What should they do?', maxLength: 300, autocomplete: 'off' }), own = el('input', { type: 'datetime-local', 'aria-label': 'Day and time', hidden: true });
    const when = el('select', { 'aria-label': 'When it is due', on: { change: () => { own.hidden = when.value !== 'own'; if (!own.hidden && !own.value) own.value = local(Date.now() + 86400000).slice(0, 16); } } }, ...[...Object.entries(T.TASK_TIMES), ['own', 'Pick a day and time']].map(([v, text]) => el('option', { value: v, selected: v === 'tomorrow' }, text)));
    const give = P.try(async (e) => {
      e.preventDefault(); const due = when.value === 'own' ? new Date(own.value).getTime() : T.taskTime(when.value, Date.now());
      if (!what.value.trim()) { what.focus(); throw new Error('Write what the task is first.'); }
      if (!(due > Date.now())) throw new Error('Pick a time that is still to come.');
      await ask({ type: 'task-add', text: what.value, due, person: id }); what.value = ''; P.say('An egg is waiting at the bottom of the page.');
    });
    let writing = null;       // the task whose follow-up is open, so that a redraw does not lose the words
    function row(t, person, now) {
      const late = t.due <= now, stage = T.taskStage(t, now);
      return el('li', { className: 'task', data: { id: t.id } }, face(t.who, stage), el('div', { className: 'grow' }, el('strong', {}, t.text), el('span', { className: late ? 'late' : 'soft' }, `${T.clockText(t.due)}, ${T.dueText(t, now)}`), t.followedAt ? el('span', { className: 'soft' }, `You followed up ${T.dayText(t.followedAt, now)}`) : null,
        el('div', { className: 'line' }, P.button('Finished', () => ask({ type: 'task-done', id: t.id })), P.button('Follow up', () => { writing = writing?.id === t.id ? null : { id: t.id, box: T.followUpBox({ task: t, person, done: (text) => { writing = null; P.say(text); draw(); }, fail: (text) => P.say(text, true) }) }; draw(); }, { 'aria-expanded': String(writing?.id === t.id) })),
        writing?.id === t.id ? writing.box : null));
    }
    async function draw() {
      const { all, p: person } = await read(), now = Date.now();
      if (!person) return P.go('team');
      const tasks = openTasks(all, id), due = T.checkInDue(person, now), last = every ? person.meets : person.meets.slice(0, 3), typing = writing?.box.contains(document.activeElement) ? document.activeElement : null;
      look.replaceChildren(face(person.who)); met.textContent = `${T.metText(person, now)}${due ? '. Time to catch up.' : '.'}`; met.className = due ? 'late' : '';
      list.replaceChildren(...tasks.map((t) => row(t, person, now))); typing?.focus();
      log.replaceChildren(...last.map((m) => el('li', {}, el('div', { className: 'grow' }, el('strong', {}, new Date(m.at).toLocaleDateString([], { dateStyle: 'medium' })), m.text || null), P.remover('this one-on-one', () => ask({ type: 'person-unmet', id, meet: m.id })))),
        ...(person.meets.length > last.length ? [el('li', {}, P.button(`Show all ${person.meets.length}`, () => { every = true; draw(); }))] : []));
    }
    box.append(
      el('div', { className: 'line' }, look, el('div', { className: 'grow' }, field('Name', 'name', { maxLength: 80 }), field('What they do', 'role', { maxLength: 120 }))),
      el('h2', {}, 'Tasks'), list, el('form', { className: 'box', on: { submit: give } }, what, el('div', { className: 'line' }, when, own), el('div', {}, el('button', { className: 'main' }, 'Give this task'))),
      el('h2', {}, 'One-on-ones'), met, el('form', { className: 'box', on: { submit: add } }, el('div', { className: 'line' }, 'We talked on', day), about, el('div', {}, el('button', { className: 'main' }, 'Save one-on-one'))), log,
      pick('Remind me to catch up', p.every, ['7', '14', '30', '0'].map((k) => [k, T.EVERY[k]]), (v) => ask({ type: 'person-save', id, every: +v })),
      el('h2', {}, 'About them'), field('Strengths', 'strengths', { placeholder: 'What are they great at?', style: 'min-height:64px' }, 'textarea'), field('Notes', 'notes', { placeholder: 'Goals, family, what motivates them' }, 'textarea'),
      pick('Their little one looks like', p.who, Object.entries(names), (who) => ask({ type: 'person-save', id, who })),
      el('div', { className: 'line', style: 'margin-top:14px' }, el('span', { className: 'grow soft' }, 'Take them off your team. Their tasks become yours.'), P.remover(p.name, async () => { waiting = {}; clearTimeout(timer); stop(); await ask({ type: 'person-remove', id }); P.go('team'); P.say('Removed from your team.'); })),
    );
    const stop = watch(draw), clock = setInterval(draw, 30000); addEventListener('pagehide', keep);
    await draw();
    return () => { stop(); clearInterval(clock); removeEventListener('pagehide', keep); keep(); };
  } });
})();
