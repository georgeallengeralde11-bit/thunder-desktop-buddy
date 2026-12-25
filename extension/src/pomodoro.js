// Focus timer rules. The state is plain data: { phase, minutes, endsAt, round, pausedLeft? }.
(() => {
  const T = (globalThis.Thunder ??= {});
  T.PHASES = { focus: 'Focus', short: 'Short break', long: 'Long break' };
  T.pomodoro = {
    start: (cfg, now, { phase = 'focus', round = 1, minutes = cfg[phase] } = {}) => ({ phase, round, minutes, endsAt: now + minutes * 60000 }),
    pause: (s, now) => (s.pausedLeft ? s : { ...s, pausedLeft: Math.max(1000, s.endsAt - now) }),
    resume: ({ pausedLeft, ...s }, now) => (pausedLeft ? { ...s, endsAt: now + pausedLeft } : s),
    left: (s, now) => (s ? Math.max(0, s.pausedLeft ?? s.endsAt - now) : 0),
    reading: (s) => !!s && (s.phase ?? 'focus') === 'focus' && !s.pausedLeft,
    // A long break after every few focus sessions.
    next: (s, cfg) => ((s.phase ?? 'focus') === 'focus'
      ? { phase: (s.round ?? 1) % cfg.every === 0 ? 'long' : 'short', round: s.round ?? 1 } : { phase: 'focus', round: (s.round ?? 1) + 1 }),
  };
})();
