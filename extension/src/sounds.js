// Small synthesised sounds: a voice for each character, and noises for what they do. Off unless the person turns sound on.
(() => {
  const T = (globalThis.Thunder ??= {});
  // A sound is a list of [wave, from Hz, to Hz, seconds, loudness, start]. "hiss" is filtered noise.
  const tune = (notes, gap = 0.09, len = 0.12, wave = 'triangle') => notes.map((hz, i) => [wave, hz, hz, len, 1, i * gap]);
  T.VOICES = {
    thunder: [['square', 330, 150, 0.1, 0.4, 0], ['hiss', 900, 300, 0.07, 0.4, 0], ['square', 350, 140, 0.13, 0.4, 0.18], ['hiss', 900, 300, 0.07, 0.4, 0.18]],
    mochi: [['triangle', 520, 920, 0.14, 1, 0], ['triangle', 920, 460, 0.28, 1, 0.13]],
    pip: [0, 0.09, 0.27, 0.36].map((at, i) => ['square', i % 2 ? 150 : 170, i % 2 ? 270 : 235, 0.07, 0.35, at]),
    clover: [['sine', 1400, 2100, 0.07, 0.8, 0], ['sine', 1500, 2300, 0.08, 0.8, 0.12]],
    pebble: [['triangle', 850, 1300, 0.09, 0.9, 0], ['triangle', 1250, 700, 0.17, 0.9, 0.11]],
    maple: [0, 0.07, 0.14, 0.24, 0.31].map((at, i) => ['triangle', 1050 + (i % 2) * 130, 800, 0.06, 0.8, at]),
    boba: [['sine', 280, 820, 0.1, 1, 0], ['sine', 380, 1150, 0.09, 1, 0.13], ['sine', 330, 980, 0.1, 1, 0.27]],
    nova: [['triangle', 300, 520, 0.12, 0.9, 0], ['triangle', 520, 700, 0.1, 0.9, 0.11], ['hiss', 1400, 600, 0.12, 0.3, 0.2]],
    sunny: [['sawtooth', 430, 300, 0.1, 0.4, 0], ['sawtooth', 450, 290, 0.13, 0.4, 0.16]],
  };
  const NOISES = {
    happy: tune([660, 880]), curious: tune([520, 620]), proud: tune([523, 659, 784, 1047]), surprised: tune([900, 500]), playful: tune([700, 560, 840]), sleepy: tune([330, 262]),
    pop: [['sine', 380, 760, 0.06, 0.8, 0]], tick: [['sine', 1100, 1000, 0.025, 0.35, 0]], shutter: [['hiss', 3500, 2500, 0.035, 0.8, 0], ['hiss', 2200, 1500, 0.05, 0.8, 0.08]],
    lift: [['sine', 260, 620, 0.12, 0.8, 0]], land: [['sine', 170, 60, 0.12, 1.4, 0], ['hiss', 500, 200, 0.06, 0.5, 0]], whoosh: [['hiss', 500, 2600, 0.26, 0.6, 0]],
    giggle: [0, 1, 2, 3, 4].map((i) => ['triangle', 820 + (i % 2) * 160, 700 + (i % 2) * 160, 0.07, 0.7, i * 0.1]), peek: [['sine', 300, 300, 0.09, 0.8, 0], ['sine', 880, 1180, 0.2, 0.9, 1.26]],
    song: [[523, 0], [659, 0.3], [784, 0.6], [659, 0.9], [698, 1.2], [880, 1.5], [784, 1.8], [587, 2.4], [698, 2.7], [659, 3], [523, 3.3]].map(([hz, at]) => ['triangle', hz, hz * 1.01, 0.26, 0.75, at]),
    bounce: [0, 1, 2, 3, 4, 5].map((i) => ['sine', 240, 420, 0.07, 0.8, i * 0.5]), hopping: [0, 1, 2, 3, 4, 5].map((i) => ['sine', 300, 520, 0.06, 0.7, 0.27 + i * 0.54]),
    munch: [0.26, 0.4, 0.78, 0.92, 1.3, 1.44].map((at) => ['hiss', 1500, 700, 0.05, 0.8, at]), sneeze: [['triangle', 420, 760, 0.42, 0.6, 0.2], ['hiss', 2600, 600, 0.22, 1.1, 0.78], ['square', 500, 180, 0.12, 0.35, 0.78]],
    flip: [['hiss', 500, 2600, 0.3, 0.6, 0.2], ['sine', 350, 950, 0.32, 0.6, 0.2], ['sine', 180, 70, 0.1, 1.2, 0.95]], aww: [['triangle', 620, 880, 0.16, 0.6, 0], ['triangle', 880, 700, 0.26, 0.6, 0.15]],
    wobble: [0, 1, 2, 3].map((i) => ['sine', i % 2 ? 340 : 520, i % 2 ? 520 : 340, 0.2, 0.7, i * 0.2]), clap: [0, 1, 2, 3, 4].map((i) => ['hiss', 1900, 1200, 0.03, 1, i * 0.28]),
    bubble: [['sine', 180, 520, 0.85, 0.5, 0.2], ['sine', 900, 1500, 0.05, 1, 2]], splash: [0.53, 0.88, 1.23, 1.58].map((at) => ['hiss', 1800, 500, 0.16, 0.8, at]),
    chime: [1047, 1319, 1568, 2093].map((hz, i) => ['sine', hz, hz, 0.35, 0.5, i * 0.16]), crash: [['hiss', 3000, 1200, 0.16, 0.8, 1.75], ['triangle', 1900, 1500, 0.09, 0.6, 1.75], ['triangle', 2400, 2100, 0.09, 0.5, 1.83]],
    gulp: [['hiss', 900, 2400, 0.1, 0.6, 1.5], ['sine', 420, 160, 0.13, 1, 1.75]], zap: [0, 1, 2].map((i) => ['sawtooth', 1400, 300, 0.07, 0.3, i * 0.13]), yawn: [['triangle', 420, 640, 0.35, 0.5, 0.2], ['triangle', 640, 260, 0.7, 0.5, 0.55]],
    yum: [['sine', 520, 880, 0.08, 0.9, 0], ['sine', 880, 1040, 0.08, 0.7, 0.07]], ouch: [['square', 220, 110, 0.18, 0.4, 0]],
    note0: tune([392], 0, 0.28), note1: tune([523], 0, 0.28), note2: tune([659], 0, 0.28), note3: tune([784], 0, 0.28),
    juggle: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ['sine', 300 + (i % 3) * 90, 480 + (i % 3) * 90, 0.06, 0.7, i * 0.4]), magic: [784, 988, 1175, 1568, 1976].map((hz, i) => ['sine', hz, hz * 1.02, 0.22, 0.6, 0.5 + i * 0.1]), twirl: [0, 1, 2].map((i) => ['hiss', 700, 2200, 0.3, 0.45, i * 0.48]),
    paper: [['hiss', 3200, 1800, 0.09, 0.5, 0], ['hiss', 2600, 3800, 0.09, 0.5, 0.11]], cheer: tune([784, 988, 1175, 1568], 0.08, 0.16),
  };
  // What each activity sounds like. Tricks without a noise use the character's voice.
  T.ACT_SOUNDS = { wave: 'voice', giggle: 'giggle', peekaboo: 'peek', sing: 'song', ball: 'bounce', snack: 'munch', exercise: 'hopping', sneeze: 'sneeze', flip: 'flip', shy: 'aww', dizzy: 'wobble', clap: 'clap', juggle: 'juggle', magic: 'magic', spin: 'twirl', sulk: 'aww', yawn: 'yawn', eat: 'munch', deliver: 'whoosh',
    spark: 'zap', cup: 'crash', fly: 'gulp', carrot: 'munch', snow: 'chime', leaf: 'chime', bubble: 'bubble', puddle: 'splash', flare: 'magic' };
  T.soundOf = (name, who) => (name === 'voice' ? T.VOICES[who] ?? T.VOICES.thunder : NOISES[name]);

  T.createSound = () => {
    let audio = null, hiss = null, settings = { sound: false, volume: 0 }, who = 'thunder', long = [];
    const lastAt = {};
    const stop = () => { for (const s of long) try { s.stop(); } catch { /* already over */ } long = []; };
    return {
      configure(s) { settings = s; who = s.characterId ?? who; if (!s.sound) { audio?.close(); audio = hiss = null; long = []; } },
      play(name) {
        const parts = T.soundOf(name, who);
        // Chrome only allows sound after the person has used the page.
        if (!settings.sound || !parts || !navigator.userActivation?.hasBeenActive) return false;
        const now = performance.now();
        if (now - (lastAt[name] ?? -1e9) < 70) return false;
        lastAt[name] = now; audio ??= new AudioContext();
        for (const [wave, from, to, length, loud, start] of parts) {
          const at = audio.currentTime + start, g = audio.createGain();
          let source, pitch;
          if (wave === 'hiss') {
            if (!hiss) { hiss = audio.createBuffer(1, audio.sampleRate, audio.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
            source = audio.createBufferSource(); source.buffer = hiss; const f = audio.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2; pitch = f.frequency; source.connect(f).connect(g);
          } else { source = audio.createOscillator(); source.type = wave; pitch = source.frequency; source.connect(g); }
          pitch.setValueAtTime(from, at); if (to !== from) pitch.exponentialRampToValueAtTime(to, at + length);
          const peak = Math.max(0.0002, settings.volume * 0.18 * loud);
          g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(peak, at + Math.min(0.012, length / 3)); g.gain.exponentialRampToValueAtTime(0.0001, at + length);
          g.connect(audio.destination); source.start(at); source.stop(at + length + 0.02);
          if (start > 0.3) { long.push(source); source.onended = () => { long = long.filter((s) => s !== source); }; }
        }
        return true;
      },
      // The rest of a long sound, when what it belongs to was cut short.
      stop,
      close() { audio?.close(); audio = null; },
    };
  };
})();
