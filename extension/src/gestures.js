// Turns presses on the pet into one gesture each: click, double, triple, long, shift or alt.
(() => {
  const T = (globalThis.Thunder ??= {});
  T.CLICK_GAP = { relaxed: 420, normal: 280, quick: 200 };
  T.LONG_PRESS = 500;
  T.createGestures = ({ emit, enabled, gap = () => T.CLICK_GAP.normal, later = setTimeout, cancel = clearTimeout }) => {
    let pressed = false, held = false, clicks = 0, hold = null, wait = null;
    const NAMES = [null, 'click', 'double', 'triple'];
    const reset = () => { cancel(hold); cancel(wait); hold = wait = null; pressed = held = false; clicks = 0; };
    const finish = () => { const name = NAMES[clicks]; reset(); if (enabled(name)) emit(name); };
    return {
      down() {
        cancel(wait); cancel(hold); pressed = true; held = false;
        if (enabled('long')) hold = later(() => { reset(); held = true; emit('long'); }, T.LONG_PRESS);
      },
      up({ shift = false, alt = false } = {}) {
        cancel(hold);
        if (held || !pressed) { held = false; return; }
        pressed = false;
        for (const [on, name] of [[shift, 'shift'], [alt, 'alt']]) if (on && enabled(name)) { reset(); emit(name); return; }
        clicks++;
        // Wait only while a longer gesture could still follow.
        const more = clicks < 3 && (enabled('triple') || (clicks < 2 && enabled('double')));
        if (more) wait = later(finish, gap()); else finish();
      },
      cancel: reset,           // the press became a drag, or was interrupted
    };
  };
})();
