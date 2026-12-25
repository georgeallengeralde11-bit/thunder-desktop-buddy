// Scheduled tasks and how the little one that belongs to each grows up. Pure rules, used by the page, the notepad and the background.
// A task: { id, noteId, text, who, born, from, age, due, person?, followedAt?, warnedAt?, toldAt?, doneAt?, counted? }. It was `age` old (0 to 1) at `from`, and is 1 at `due`.
(() => {
  const T = (globalThis.Thunder ??= {});
  const MIN = 60000;
  T.WARN_FOR = 5 * MIN;       // the reminder comes this long before the time is up
  T.OLD_FOR = 10 * MIN;       // how long an overdue one stays, old and grey, before the gravestone
  // The pictures in characters/<id>/little.png, left to right. tools/draw_characters.py draws them in this order.
  T.LITTLE = { width: 32, height: 38, frames: ['egg', 'egg2', 'crack', 'crack2', 'baby', 'baby2', 'child', 'child2', 'child3', 'grown', 'grown2', 'grown3', 'call', 'call2', 'old', 'old2', 'grave', 'ghost'] };
  const clamp = (v) => Math.min(1, Math.max(0, v));

  T.taskAge = (t, now) => clamp(t.age + (1 - t.age) * (now - t.from) / Math.max(1, t.due - t.from));
  T.warnAt = (t) => t.due - Math.min(T.WARN_FOR, (t.due - t.from) / 2);
  T.taskStage = (t, now) => {
    if (t.doneAt) return 'done';
    if (now >= t.due) return now >= t.due + T.OLD_FOR ? 'grave' : 'old';
    const age = T.taskAge(t, now);
    return now >= T.warnAt(t) ? 'call' : age < 0.15 ? 'egg' : age < 0.25 ? 'crack' : age < 0.45 ? 'baby' : age < 0.7 ? 'child' : 'grown';
  };
  T.STAGE_NAMES = { egg: 'An egg', crack: 'About to hatch', baby: 'A baby', child: 'Growing up', grown: 'Grown up', call: 'Calling you', old: 'Old and grey', grave: 'Gone', done: 'Finished' };

  T.newTask = ({ id, noteId, text, due, who, person }, now) => ({ id, noteId, text, who, born: now, from: now, age: 0, due, ...(person ? { person } : {}) });
  // Tasks whose note has not been thrown away.
  T.liveTasks = (all) => Object.entries(all).filter(([k, t]) => { const n = k.startsWith('task:') && all[`note:${t.noteId}`]; return !!n && !n.deletedAt; }).map(([, t]) => t);
  // A new time. A living one keeps growing from where it was, an old one gets some youth back, and after a grave a new egg is laid.
  T.moveTask = (t, due, now) => {
    const stage = T.taskStage(t, now), { warnedAt, toldAt, doneAt, followedAt, ...rest } = t;
    return { ...rest, from: now, age: stage === 'grave' || stage === 'done' ? 0 : Math.min(0.7, T.taskAge(t, now)), due };
  };
  // What has to be said now, and when to look again.
  T.taskNews = (tasks, now) => {
    const open = tasks.filter((t) => !t.doneAt), soon = open.filter((t) => !t.warnedAt && now >= T.warnAt(t) && now < t.due), over = open.filter((t) => !t.toldAt && now >= t.due);
    const next = Math.min(...open.flatMap((t) => [T.warnAt(t), t.due]).filter((at) => at > now));
    return { soon, due: over.filter((t) => T.taskStage(t, now) === 'old'), lost: over.filter((t) => T.taskStage(t, now) === 'grave'), next: Number.isFinite(next) ? next : null };
  };
  // What a web page may know: never the words, and only that there is a name.
  T.littleOf = ({ id, who, from, age, due, person }) => ({ id, who, from, age, due, ...(person ? { named: true } : {}) });

  T.TASK_TIMES = { m15: '15 minutes', m30: '30 minutes', h1: '1 hour', h3: '3 hours', tomorrow: 'Tomorrow, 9:00', week: 'In a week, 9:00' };
  T.taskTime = (key, now) => {
    if (key === 'tomorrow' || key === 'week') { const d = new Date(now); d.setDate(d.getDate() + (key === 'week' ? 7 : 1)); d.setHours(9, 0, 0, 0); return d.getTime(); }
    return now + ({ m10: 10, m15: 15, m30: 30, h1: 60, h3: 180 }[key] ?? 60) * MIN;
  };
  T.spanText = (ms) => {
    const m = Math.max(1, Math.round(Math.abs(ms) / MIN)), many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
    return m < 60 ? many(m, 'minute') : m < 48 * 60 ? many(Math.round(m / 60), 'hour') : many(Math.round(m / 1440), 'day');
  };
  T.dueText = (t, now) => (t.doneAt ? 'Finished' : t.due > now ? `${T.spanText(Math.ceil((t.due - now) / MIN) * MIN)} left` : `${T.spanText(now - t.due)} late`);
  T.clockText = (ms, now = Date.now()) => new Date(ms).toLocaleString([], new Date(ms).toDateString() === new Date(now).toDateString() ? { timeStyle: 'short' } : { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
})();
