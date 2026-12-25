// The people somebody leads: when a one-on-one is due, and the words of a follow-up. Pure rules, used by our own screens and the background, never by a page.
// A person: { id, name, role, strengths, notes, every, who, since, updatedAt, meets: [{ id, at, text }], nudgedAt? }. `every` is in days, 0 for never.
(() => {
  const T = (globalThis.Thunder ??= {});
  const DAY = 86400000, AGAIN = 3 * DAY, OPEN = 9, SHUT = 18;
  const words = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
  T.EVERY = { 7: 'Every week', 14: 'Every 2 weeks', 30: 'Every month', 0: 'No reminders' };
  T.MEETS = 200;              // one-on-ones kept for each person

  // A character for somebody new: not your own buddy, and one nobody else has while there are any left.
  T.nextLook = async (area) => {
    const all = await area.get(null), taken = T.peopleIn(all).map((p) => p.who), mine = all.settings?.characterId ?? 'thunder';
    const free = ['mochi', 'pip', 'clover', 'pebble', 'maple', 'boba', 'sunny', 'thunder'].filter((w) => w !== mine);
    return free.find((w) => !taken.includes(w)) ?? free[taken.length % free.length];
  };

  // Only known fields, each of the right kind. What is left out stays as it was.
  T.cleanPerson = (given, base = {}) => {
    const p = { ...base, ...given };
    return { ...base, name: words(p.name, 80).trim(), role: words(p.role, 120).trim(), strengths: words(p.strengths, 20000), notes: words(p.notes, 100000),
      every: Object.hasOwn(T.EVERY, p.every) ? +p.every : 14, who: /^[a-z]{1,30}$/.test(p.who ?? '') ? p.who : 'thunder' };
  };
  T.peopleIn = (all) => Object.entries(all).filter(([k]) => k.startsWith('person:')).map(([, p]) => p).sort((a, b) => a.name.localeCompare(b.name));

  T.lastMet = (p) => (p.meets?.length ? Math.max(...p.meets.map((m) => m.at)) : null);
  // The morning of the day the next one is due. Somebody new counts from the day they were added.
  T.checkInAt = (p) => {
    if (!p.every) return null;
    const d = new Date(T.lastMet(p) ?? p.since); d.setDate(d.getDate() + p.every); d.setHours(OPEN, 0, 0, 0);
    return d.getTime();
  };
  T.checkInDue = (p, now) => { const at = T.checkInAt(p); return at !== null && at <= now; };
  // The same moment, or the next working morning when it falls in the evening, at night or at the weekend.
  T.workTime = (ms) => {
    const d = new Date(ms);
    if (d.getHours() >= SHUT) { d.setDate(d.getDate() + 1); d.setHours(OPEN, 0, 0, 0); } else if (d.getHours() < OPEN) d.setHours(OPEN, 0, 0, 0);
    while (d.getDay() % 6 === 0) { d.setDate(d.getDate() + 1); d.setHours(OPEN, 0, 0, 0); }
    return d.getTime();
  };
  // Who to mention now, and when to look again.
  T.teamNews = (people, now) => {
    const at = (p) => { const first = T.checkInAt(p); return first === null ? Infinity : T.workTime(Math.max(first, (p.nudgedAt ?? -Infinity) + AGAIN)); };
    const working = T.workTime(now) === now, due = working ? people.filter((p) => at(p) <= now) : [];
    const next = Math.min(...people.filter((p) => !due.includes(p)).map((p) => Math.max(at(p), T.workTime(now))), ...(due.length ? [T.workTime(now + AGAIN)] : []));
    return { due, next: Number.isFinite(next) ? next : null };
  };

  const daysBetween = (a, b) => Math.round((new Date(b).setHours(12, 0, 0, 0) - new Date(a).setHours(12, 0, 0, 0)) / DAY);
  T.dayText = (ms, now) => { const n = daysBetween(ms, now); return n <= 0 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`; };
  T.metText = (p, now) => { const at = T.lastMet(p); return at === null ? 'No one-on-one yet' : `Last one-on-one ${T.dayText(at, now)}`; };

  // First names, with as much more as it takes to tell two people apart.
  T.shortName = (p, people = []) => {
    const [first, ...rest] = p.name.split(/\s+/), same = people.filter((o) => o.id !== p.id && o.name.split(/\s+/)[0].toLowerCase() === first.toLowerCase());
    if (!same.length || !rest.length) return first;
    const last = rest.at(-1);
    return same.some((o) => o.name.split(/\s+/).at(-1)[0].toLowerCase() === last[0].toLowerCase()) ? `${first} ${last}` : `${first} ${last[0]}`;
  };

  const whenText = (ms, now) => {
    const n = daysBetween(now, ms), time = new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    return n === 0 ? `today at ${time}` : n === -1 ? `yesterday at ${time}` : n === 1 ? `tomorrow at ${time}` : `on ${new Date(ms).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}`;
  };
  const LATE = [
    (n, x, w) => `Hi ${n}, I wanted to check in on ${x}. It was due ${w}. How is it going, and is there anything I can help with?`,
    (n, x, w) => `Hi ${n}, hope your day is going well! Is ${x} nearly there? It was due ${w}. If something is in the way, tell me and we will sort it out together.`,
    (n, x, w) => `Hi ${n}, a quick one about ${x}, which was due ${w}. When do you expect to finish? If the date needs to move, that is fine. Let's pick a new one.`,
  ];
  const EARLY = [
    (n, x, w) => `Hi ${n}, how is ${x} coming along? It is due ${w}. Is there anything you need from me?`,
    (n, x, w) => `Hi ${n}, just checking in on ${x}, due ${w}. Are you on track, or would some help be useful?`,
    (n, x, w) => `Hi ${n}, a quick one about ${x}, due ${w}. Would you like to go over it together before then?`,
  ];
  // Something to copy. Turn picks another way to say it.
  T.followUp = (task, person, now, turn = 0) => {
    const list = task.due <= now ? LATE : EARLY;
    return list[turn % list.length](person.name.split(/\s+/)[0], `“${task.text.trim().replace(/[.\s]+$/, '')}”`, whenText(task.due, now));
  };
})();
