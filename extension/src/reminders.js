// Reads reminders such as "@3pm call Sam" out of a note.
(() => {
  const T = (globalThis.Thunder ??= {});
  const CLOCK = String.raw`\d{1,2}(?::\d{2})?\s?(?:am|pm)|\d{1,2}:\d{2}`;
  const WAIT = String.raw`in\s+\d{1,3}\s?(?:minutes|minute|mins|min|m|hours|hour|hrs|hr|h)`;
  const LINE = new RegExp(String.raw`(?:^|\s)@((?:tomorrow\s+)?(?:${CLOCK})|${WAIT})\s+(\S.*)$`, 'i');

  // "in 20m", "3pm", "tomorrow 9:30am" -> parts, or null when the time is impossible.
  function read(token) {
    const wait = /^in (\d+)([mh])$/.exec(token);
    if (wait) return +wait[1] ? { wait: wait[1] * (wait[2] === 'h' ? 3600000 : 60000) } : null;
    const m = /^(tomorrow )?(\d+)(?::(\d+))?(am|pm)?$/.exec(token);
    if (!m) return null;
    let hour = +m[2]; const minute = +(m[3] ?? 0);
    if (minute > 59 || (m[4] ? hour < 1 || hour > 12 : hour > 23)) return null;
    if (m[4]) hour = (hour % 12) + (m[4] === 'pm' ? 12 : 0);
    return { tomorrow: !!m[1], hour, minute };
  }

  T.parseReminders = (text) => text.split('\n').flatMap((line) => {
    const m = LINE.exec(line);
    if (!m) return [];
    const token = m[1].toLowerCase().replace(/\s+/g, ' ')
      .replace(/ (am|pm)$/, '$1').replace(/^in (\d+) ?([mh]).*$/, 'in $1$2');
    return read(token) ? [{ token, text: m[2].trim() }] : [];
  });

  T.resolveTime = (token, now) => {
    const { wait, tomorrow, hour, minute } = read(token);
    if (wait) return now + wait;
    const d = new Date(now);
    d.setHours(hour, minute, 0, 0);
    // Moving the date, not adding 24 hours, keeps the clock time right when clocks change.
    if (tomorrow || d.getTime() <= now) { d.setDate(d.getDate() + 1); d.setHours(hour, minute, 0, 0); }
    return d.getTime();
  };

  // Compares a note with the reminders already made from it.
  T.syncReminders = (existing, note, now) => {
    const wanted = T.parseReminders([note.body ?? '', ...(note.checklist ?? []).filter((c) => !c.done).map((c) => c.text)].join('\n'));
    const left = [...existing], set = [], unmatched = [];
    const take = (test) => { const i = left.findIndex(test); return i < 0 ? null : left.splice(i, 1)[0]; };
    for (const w of wanted) if (!take((r) => r.token === w.token && r.text === w.text)) unmatched.push(w);
    for (const w of unmatched) {
      const same = take((r) => r.token === w.token);     // same time, new words
      set.push(same ? { ...same, text: w.text } : { id: crypto.randomUUID(), noteId: note.id, ...w, dueAt: T.resolveTime(w.token, now) });
    }
    return { set, remove: left.map((r) => r.id) };
  };
})();
