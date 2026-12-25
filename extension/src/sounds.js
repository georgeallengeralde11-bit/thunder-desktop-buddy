// Tiny synthesised chirps. Off unless the person turns sound on.
(() => {
  const T = (globalThis.Thunder ??= {});
  const TUNES = { happy: [660, 880], curious: [520, 620], proud: [523, 659, 784, 1047], surprised: [900, 500], playful: [700, 560, 840], sleepy: [330, 262] };
  T.createSound = () => {
    let audio = null, settings = { sound: false, volume: 0 };
    return {
      configure(s) { settings = s; if (!s.sound) { audio?.close(); audio = null; } },
      play(mood) {
        // Chrome only allows sound after the person has used the page.
        if (!settings.sound || !TUNES[mood] || !navigator.userActivation?.hasBeenActive) return;
        audio ??= new AudioContext();
        TUNES[mood].forEach((hz, i) => {
          const at = audio.currentTime + i * 0.09, o = audio.createOscillator(), g = audio.createGain();
          o.type = 'triangle'; o.frequency.value = hz;
          g.gain.setValueAtTime(settings.volume * 0.18, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.12);
          o.connect(g).connect(audio.destination); o.start(at); o.stop(at + 0.13);
        });
      },
      close() { audio?.close(); audio = null; },
    };
  };
})();
