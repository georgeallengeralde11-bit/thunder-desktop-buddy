// Decides what the character is doing. Knows nothing about the page.
(() => {
  const T = (globalThis.Thunder ??= {});
  const TIME = {
    idleBeforeSleep: 60000, yawn: 1600, stretch: 1300, compute: 10000, banner: 8000,
    deliver: 3000, celebrate: 5000, startled: 1400, pet: 1800, eat: 1800, typingPause: 1500, burstForIdea: 12000, idea: 2200,
    restMin: 20000, restMax: 60000,
  };
  // [activity, weight, shortest, longest]. Walks and climbs normally end when he arrives.
  const RANDOM = [
    ['walk', 4, 90000, 90000], ['climb', 4, 90000, 90000], ['sit', 2, 6000, 12000],
    ['sniff', 2, 2500, 4000], ['signature', 2, 2800, 2800], ['dance', 1, 3000, 5000], ['coffee', 5, 6000, 9000],
    ['wave', 0.6, 2200, 2200], ['giggle', 0.6, 1800, 2400], ['peekaboo', 0.7, 2300, 2300], ['sing', 0.8, 3900, 5100], ['ball', 1, 4000, 6000], ['snack', 1, 2900, 2900],
    ['exercise', 0.7, 3240, 4320], ['sneeze', 0.4, 1900, 1900], ['flip', 0.6, 1400, 1400], ['juggle', 0.8, 3600, 4800], ['magic', 0.7, 2600, 2600], ['spin', 0.6, 1900, 1900],
  ];
  const MOVING = new Set(['walk', 'climb', 'dance', 'exercise', 'flip', 'ball', 'juggle', 'spin']);

  T.ACTIVITIES = ['idle', 'walk', 'climb', 'sit', 'sniff', 'signature', 'dance', 'yawn', 'sleep', 'stretch',
    'notepad', 'think', 'idea', 'compute', 'banner', 'startled', 'pet', 'eat', 'dangle', 'fall',
    'deliver', 'read', 'celebrate', 'coffee',
    'wave', 'giggle', 'peekaboo', 'sing', 'ball', 'snack', 'exercise', 'sneeze', 'flip', 'shy', 'dizzy', 'clap', 'juggle', 'magic', 'spin', 'sulk'];

  T.createBrain = ({ now = 0, random = Math.random } = {}) => {
    const between = (a, b) => a + (b - a) * random();
    let last = now;
    let lastInput = now;
    let dragging = false, airborne = false, quiet = false, morning = false, focus = false, sleeping = false;
    let tune = { rest: 1, sleepAfter: TIME.idleBeforeSleep, weights: {} }, attending = false, show = null;
    let reaction = null;              // { name, left }
    let banner = null;                // { text, left }
    let computeLeft = 0, deliverLeft = 0, celebrateLeft = 0;
    let notepad = null;               // { typedAt, burstAt, ideaUntil }
    let action = null;                // { name, until }
    let nextAction = now + between(TIME.restMin, TIME.restMax);

    const rest = (t) => { action = null; nextAction = t + between(TIME.restMin, TIME.restMax) * tune.rest; };
    const react = (name) => { reaction = { name, left: TIME[name] }; };
    const input = (t) => {
      lastInput = t;
      if (sleeping) { sleeping = false; react('stretch'); }
    };
    function begin(name, t) {
      const spec = RANDOM.find(([n]) => n === name);
      action = { name, until: t + between(spec[2], spec[3]) };
    }
    function pick() {
      const options = RANDOM.filter(([n]) => !(quiet && MOVING.has(n)) && (morning || n !== 'coffee')).map(([n, w]) => [n, w * (tune.weights[n] ?? 1)]);
      let roll = random() * options.reduce((sum, o) => sum + o[1], 0);
      return (options.find((o) => (roll -= o[1]) < 0) ?? options.at(-1))[0];
    }

    function send(type, t, data = {}) {
      switch (type) {
        case 'input': input(t); break;
        case 'drag': input(t); reaction = null; dragging = true; break;
        case 'drop': input(t); dragging = false; break;
        case 'airborne': airborne = true; break;
        case 'landed': airborne = false; break;
        case 'startle': input(t); react('startled'); break;
        case 'pet': input(t); react('pet'); break;
        case 'eat': input(t); react('eat'); break;
        case 'notepad-open': input(t); reaction = null; computeLeft = 0; notepad ??= {}; break;
        case 'typing':
          input(t);
          if (!notepad) break;
          if (!(t - notepad.typedAt < TIME.typingPause)) notepad.burstAt = t;
          notepad.typedAt = t;
          break;
        case 'notepad-hide':
          input(t);
          if (notepad) { notepad = null; computeLeft = TIME.compute; }
          break;
        case 'banner': banner = { text: data.text, left: TIME.banner }; break;
        // A mood. Forced ones answer something the person did; the rest wait their turn or are dropped.
        case 'perform':
          if (data.forced) { input(t); reaction = { name: data.act, left: data.ms }; } else show = { name: data.act, left: data.ms };
          break;
        case 'attend': input(t); attending = data.on; break;
        case 'tune': tune = { ...tune, ...data }; if (!action) rest(t); break;
        case 'reminder': deliverLeft = TIME.deliver; break;
        case 'celebrate': celebrateLeft = TIME.celebrate; break;
        case 'focus':
          if (data.on !== focus) { focus = data.on; lastInput = t; sleeping = false; }
          break;
        case 'morning': morning = data.on; break;
        case 'quiet': quiet = data.on; if (quiet && MOVING.has(action?.name)) rest(t); break;
        case 'start': begin(data.activity, t); break;
        case 'arrived':
          if (action?.name === 'climb') begin('sit', t); else rest(t);
          break;
      }
    }

    function decide(t, dt) {
      if (dragging) return 'dangle';
      if (airborne) return 'fall';
      if (reaction) {
        if ((reaction.left -= dt) > 0) return reaction.name;
        reaction = null;
      }
      if (deliverLeft > 0) { deliverLeft -= dt; return 'deliver'; }
      if (celebrateLeft > 0) { celebrateLeft -= dt; return 'celebrate'; }
      if (banner) {
        if ((banner.left -= dt) > 0) return 'banner';
        banner = null;
      }
      if (notepad) {
        const { typedAt, burstAt } = notepad;
        if (t - typedAt < TIME.typingPause) return 'think';
        if (typedAt - burstAt >= TIME.burstForIdea) { notepad.ideaUntil = t + TIME.idea; notepad.burstAt = typedAt; }
        return t < notepad.ideaUntil ? 'idea' : 'notepad';
      }
      const wish = show; show = null;            // forgotten unless reached below
      if (attending) return 'sit';
      if (computeLeft > 0) { computeLeft -= dt; return 'compute'; }
      if (focus) return 'read';
      if (sleeping) return 'sleep';
      if (wish && (wish.left -= dt) > 0) { show = wish; return wish.name; }
      if (t - lastInput >= tune.sleepAfter + TIME.yawn) { sleeping = true; return 'sleep'; }
      if (t - lastInput >= tune.sleepAfter) return 'yawn';
      if (action && t >= action.until) rest(t);
      if (!action && t >= nextAction) begin(pick(), t);
      return action?.name ?? 'idle';
    }

    function tick(t) {
      const dt = Math.min(Math.max(t - last, 0), 1000);
      last = t;
      const activity = decide(t, dt);
      // Anything more important than a random action ends it. A fall does not: climbing includes falls.
      if (action && activity !== action.name && activity !== 'fall') rest(t);
      return { activity, text: banner?.text };
    }
    return { send, tick };
  };
})();
