(() => {
  const T = (globalThis.Thunder ??= {});
  const two = (n) => String(n).padStart(2, '0');
  // The offset keeps the repeated hour distinct when clocks go back.
  T.hourKey = (d) => [d.getFullYear(), two(d.getMonth() + 1), two(d.getDate()), two(d.getHours()), d.getTimezoneOffset()].join('-');
  T.partOfDay = (d) => { const h = d.getHours(); return h < 6 || h >= 22 ? 'night' : h < 11 ? 'morning' : 'day'; };
  T.timeText = (d, hour12) => hour12
    ? `${d.getHours() % 12 || 12}:${two(d.getMinutes())} ${d.getHours() < 12 ? 'AM' : 'PM'}`
    : `${two(d.getHours())}:${two(d.getMinutes())}`;
  T.prefersHour12 = () => new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hour12 ?? false;
})();
