// Movement. A body's x, y is the point between its feet, in window pixels.
(() => {
  const T = (globalThis.Thunder ??= {});
  const GRAVITY = 0.0022, MAX_FALL = 1.6, WALK = 0.055, HALF = 24;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  T.clamp = clamp;

  T.stepFall = (body, dt, ledges, floorY, width) => {
    const from = body.y;
    body.vy = Math.min(body.vy + GRAVITY * dt, MAX_FALL);
    body.x += body.vx * dt;
    if (body.x < HALF || body.x > width - HALF) { body.x = clamp(body.x, HALF, Math.max(HALF, width - HALF)); body.vx *= -0.4; }
    body.y += body.vy * dt;
    let hit = null;
    if (body.vy >= 0) {
      for (const ledge of ledges) {
        const { left, right, top } = ledge.box;
        if (top >= from && top <= body.y && body.x >= left && body.x <= right && (!hit || top < hit.box.top)) hit = ledge;
      }
      if (!hit && body.y >= floorY) hit = 'floor';
    }
    if (hit) { body.y = hit === 'floor' ? floorY : hit.box.top; body.vx = body.vy = 0; }
    return hit;
  };

  T.walkToward = (body, x, dt) => {
    const gap = x - body.x, step = WALK * dt;
    if (gap) body.facing = Math.sign(gap);
    if (Math.abs(gap) <= step) { body.x = x; return true; }
    body.x += Math.sign(gap) * step;
    return false;
  };

  // Hopping: crouch for a moment, then travel only while in the air.
  const HOP = 560, CROUCH = 0.3;
  T.hop = (ms) => {
    const p = ((ms % HOP) / HOP - CROUCH) / (1 - CROUCH);
    return p <= 0 ? { lift: 0, pace: 0 } : { lift: 18 * Math.sin(Math.PI * p), pace: 1 / (1 - CROUCH) };
  };

  T.planClimb = (body, on, target) => {
    const inset = Math.min(30, (target.right - target.left) / 2);
    const ends = [target.left + inset, target.right - inset];
    const x = Math.abs(ends[0] - body.x) <= Math.abs(ends[1] - body.x) ? ends[0] : ends[1];
    if (target.top < on.top && x >= on.left && x <= on.right) {
      return Math.abs(x - body.x) < 1 ? { do: 'rope', x } : { do: 'walk', x };
    }
    // Step off whichever end is nearer the target.
    const toLeft = Math.abs(x - on.left) <= Math.abs(x - on.right);
    return { do: 'drop', x: toLeft ? on.left - 6 : on.right + 6 };
  };
})();
