// Decides whether something that happened deserves a reaction, and which one.
(() => {
  const T = (globalThis.Thunder ??= {});
  // act: what the brain plays. every: shortest gap between two of the same. forced: may interrupt.
  const MOODS = {
    success: { mood: 'happy', act: 'pet', ms: 1300, every: 4000, forced: true },
    curious: { mood: 'curious', act: 'sniff', ms: 2200, every: 240000, chance: 0.6 },
    loading: { mood: 'curious', act: 'sniff', ms: 1800, every: 60000, chance: 1 },
    error: { mood: 'surprised', act: 'startled', ms: 1500, every: 3000, forced: true },
    milestone: { mood: 'proud', act: 'celebrate', ms: 4000, every: 0, forced: true },
    playful: { mood: 'playful', act: ['signature', 'flip', 'giggle'], every: 20000, forced: true },
    saved: { mood: 'happy', act: 'clap', ms: 1500, every: 4000, forced: true },
    dizzy: { mood: 'surprised', act: 'dizzy', ms: 2600, every: 3000, forced: true },
    // Small answers to what happens around him. None of these say what was on the page.
    hover: { mood: 'happy', act: 'wave', ms: 1900, every: 600000, chance: 0.7 },
    linger: { mood: 'happy', act: 'shy', ms: 2400, every: 60000, chance: 0.9 },
    copied: { mood: 'happy', act: 'clap', ms: 1100, every: 90000, chance: 0.5 },
    music: { mood: 'playful', act: ['sing', 'dance'], every: 300000, chance: 0.9, silent: true },
    back: { mood: 'happy', act: 'wave', ms: 2200, every: 600000, chance: 1 },
    offline: { mood: 'surprised', act: 'startled', ms: 1500, every: 10000, forced: true },
    online: { mood: 'happy', act: 'clap', ms: 1800, every: 10000, forced: true },
    scroll: { mood: 'surprised', act: 'startled', ms: 900, every: 120000, chance: 0.5 },
  };
  T.HOVERS = { glow: 'Glow', bounce: 'Glow and bounce', sparkle: 'Sparkles', rainbow: 'Rainbow glow', hearts: 'Floating hearts', bubbles: 'Bubbles', none: 'Nothing' };
  // How long each trick takes when asked for.
  T.TRICKS = { wave: 2200, flip: 1400, ball: 5000, sing: 3900, snack: 2900, exercise: 3240, peekaboo: 2300, dance: 3520, signature: 2800, giggle: 2000, sneeze: 1900, juggle: 4000, magic: 2600, spin: 1900 };
  T.PERSONALITIES = {
    balanced: { label: 'Balanced', about: 'The way your buddy has always been.' },
    playful: { label: 'Playful', about: 'More dancing, tricks and reactions.', rest: 0.6, react: 1.6, weights: { dance: 3, signature: 2.5 }, tricks: 2 },
    quiet: { label: 'Quiet', about: 'Mostly sits. Rarely reacts.', rest: 2, react: 0.3, weights: { dance: 0, walk: 0.3, climb: 0.3 }, tricks: 0.3 },
    professional: { label: 'Professional', about: 'Calm at work. No greetings or dancing.', rest: 2.5, react: 0.2, weights: { dance: 0, signature: 0.2 }, tricks: 0, reserved: true },
    sleepy: { label: 'Sleepy', about: 'Naps early and often.', rest: 1.5, react: 0.6, sleepAfter: 25000, weights: { sit: 3, climb: 0.4 }, tricks: 0.5 },
    energetic: { label: 'Energetic', about: 'Always off climbing something.', rest: 0.4, react: 1.4, sleepAfter: 150000, weights: { climb: 2, walk: 2, exercise: 3, ball: 2 } },
  };
  const OFTEN = { off: Infinity, calm: 2, normal: 1, lively: 0.5 };
  T.tuning = ({ personality, frequency }) => {
    const p = T.PERSONALITIES[personality] ?? T.PERSONALITIES.balanced;
    return { rest: (p.rest ?? 1) * (OFTEN[frequency] ?? 1), sleepAfter: p.sleepAfter ?? 60000, weights: { ...Object.fromEntries(Object.keys(T.TRICKS).filter((k) => k !== 'dance' && k !== 'signature').map((k) => [k, p.tricks ?? 1])), ...p.weights },
      react: (p.react ?? 1) * (frequency === 'off' ? 0 : frequency === 'calm' ? 0.5 : 1), reserved: !!p.reserved };
  };

  T.createMoods = ({ random = Math.random } = {}) => {
    const lastAt = {}; let touches = [];
    return {
      // Returns { act, ms, mood, forced } or null when it is better to stay calm.
      feel(name, now, tune) {
        const m = MOODS[name];
        if (!m || now - (lastAt[name] ?? -Infinity) < m.every) return null;
        if (!m.forced && random() >= (m.chance ?? 1) * tune.react) return null;
        lastAt[name] = now;
        const act = Array.isArray(m.act) ? m.act[Math.floor(random() * m.act.length)] : m.act;
        return { act, ms: m.ms ?? T.TRICKS[act], mood: m.mood, forced: !!m.forced, silent: !!m.silent };
      },
      // Four touches in ten seconds means someone wants to play.
      touch(now) {
        touches = [...touches.filter((t) => now - t < 10000), now];
        if (touches.length < 4) return false;
        touches = [];
        return true;
      },
    };
  };
  T.greeting = (part, name) => ({ morning: `Good morning! ${name} is ready.`, day: `Hello! ${name} is here if you need anything.`, night: `Working late? ${name} will keep you company.` }[part]);
})();
