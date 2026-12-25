// Every setting and its default. Saved settings are laid over these, so new ones appear without a migration.
(() => {
  const T = (globalThis.Thunder ??= {});
  T.DEFAULTS = {
    characterId: 'thunder', enabled: true, quiet: false, bannerOn: true, disabledSites: [],
    gestures: { click: 'menu', double: 'screenshot', triple: 'copy-url', right: 'pet-menu', long: 'tools-menu', shift: 'open-notes', alt: 'reading-mode' },
    dropText: true, dropLink: true, putDown: 'stay', sensitivity: 'normal',
    shotPreview: false, selectionBar: true, progressBar: true, linkPreview: false, rememberScroll: false,
    personality: 'balanced', frequency: 'normal', greetings: true, chats: true, invites: true, sound: false, soloSound: false, volume: 0.4, hover: 'glow', nameTag: true, theme: 'auto',
    look: { hat: 'none', clothes: 'none', neck: 'own', face: 'none', back: 'none', tints: {}, scale: 1, opacity: 1, nightClothes: true },
    littles: true, checkins: true, pad: { color: 'lemon', paper: 'lined', font: 'round', size: 15 },
    timer: { focus: 25, short: 5, long: 15, every: 4, auto: false },
  };
  const plain = (v) => v && typeof v === 'object' && !Array.isArray(v);
  const merge = (base, over) => Object.fromEntries(Object.keys({ ...base, ...over }).map((k) => [k,
    plain(base[k]) && plain(over?.[k]) ? merge(base[k], over[k]) : over?.[k] ?? structuredClone(base[k])]));
  T.mergeSettings = (saved) => merge(T.DEFAULTS, saved ?? {});
})();
