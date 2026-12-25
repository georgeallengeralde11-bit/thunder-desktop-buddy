// The one list of things the companion can do. Menus, gestures, shortcuts and commands all use these ids.
(() => {
  const T = (globalThis.Thunder ??= {});
  const A = (id, label, icon, about, words = '') => ({ id, label, icon, about, words });
  T.ACTIONS = [
    A('screenshot', 'Screenshot', 'camera', 'Capture the visible part of this page', 'take capture photo picture'),
    A('screenshot-page', 'Whole page', 'tall', 'A screenshot from the top of the page to the bottom', 'full page screenshot capture scrolling long'),
    A('screenshot-area', 'Part of page', 'crop', 'Draw a box and take a picture of that', 'screenshot area region crop selection capture'),
    A('open-notes', 'Notes', 'note', 'Open or hide the notepad', 'open notes write'),
    A('schedule-task', 'Schedule a task', 'clock', 'Give something a time, and an egg starts to grow', 'schedule task reminder deadline due egg little one'),
    A('my-team', 'My Team', 'people', 'The people you lead, one-on-ones and who has which task', 'team people leader manager delegate one-on-one 1:1 check-in follow up'),
    A('save-page', 'Save page', 'save', 'Put this page in the backpack', 'reading list bookmark'),
    A('copy-url', 'Copy URL', 'link', 'Copy this page\'s address', 'copy url address link'),
    A('toggle-timer', 'Focus timer', 'clock', 'Start, pause or resume a focus session', 'start timer pomodoro'),
    A('open-backpack', 'Backpack', 'bag', 'Everything you saved', 'open backpack library snippets'),
    A('reading-mode', 'Reading', 'book', 'Bigger text, fewer distractions', 'reading mode comfort'),
    A('page-outline', 'Outline', 'list', 'Jump to a heading on this page', 'page outline navigator headings'),
    A('settings', 'Settings', 'gear', 'Looks, gestures and behaviour', 'pet settings options customize'),
    A('command-center', 'Search', 'command', 'Find actions, tabs, notes and saved things, or do a sum', 'command center palette search find'),
    A('calculator', 'Calculator', 'calc', 'Quick sums', 'math arithmetic'),
    A('text-tools', 'Text tools', 'text', 'Count, change case and tidy text', 'word character count uppercase lowercase whitespace'),
    A('qr-code', 'QR code', 'qr', 'Make a QR code for this page', 'share phone'),
    A('page-info', 'Page info', 'info', 'Headings, links, images and words', 'inspector'),
    A('inspect-element', 'Inspect', 'target', 'Point at something to see its size, font and colours', 'element css'),
    A('tabs', 'Tabs', 'tabs', 'Switch, tidy, group and save tabs', 'switcher duplicates sessions'),
    A('timer', 'Timer setup', 'clock', 'Focus and break lengths', 'pomodoro break'),
    A('wardrobe', 'Wardrobe', 'star', 'Hats, clothes, glasses and more', 'dress outfit costume wear hat clothes accessories customize'),
    A('photo', 'Photo booth', 'photo', 'Take a picture of your buddy', 'pet photo mode'),
    A('achievements', 'Rewards', 'gift', 'Daily tasks, achievements and presents', 'achievements level experience xp collectibles tasks quests stamps unlock'),
    A('guide', 'Guide', 'info', 'Everything your buddy can do, and what is new', 'help how to new tips tutorial'),
    A('scroll-top', 'Scroll to top', 'up', 'Go to the start of the page', 'scroll to top'),
    A('scroll-bottom', 'Scroll to bottom', 'down', 'Go to the end of the page', 'scroll to bottom'),
    A('show-pet', 'Show pet', 'eye', 'Bring your buddy back', 'show pet'),
    A('hide-pet', 'Hide pet', 'moon', 'Send your buddy home', 'hide pet home'),
    A('hide-here', 'Hide on this site', 'close', 'Keep your buddy off this website', 'disable site'),
    A('come-down', 'Let go', 'down', 'Drop to the ground and wander again', 'unpin fall'),
    A('show-time', 'Show the time', 'clock', 'Wave the time banner', 'show time banner'),
    A('pat', 'Pat', 'heart', 'Give your buddy a pat', 'pet stroke'),
    A('talk', 'Say something', 'heart', 'A cheerful line or a question', 'motivate motivation quote question chat'),
    A('wave', 'Wave', 'hand', 'Say hello', 'trick hello hi'), A('flip', 'Backflip', 'undo', 'One turn in the air', 'trick jump somersault'), A('ball', 'Play ball', 'target', 'Bounce a ball on the head', 'trick juggle game'),
    A('sing', 'Sing', 'music', 'A short tune', 'trick song music'), A('snack', 'Snack', 'cookie', 'Share a biscuit', 'trick feed eat food cookie'), A('exercise', 'Star jumps', 'up', 'Warm up together', 'trick exercise stretch workout'),
    A('peekaboo', 'Peekaboo', 'eye', 'Now you see me', 'trick hide'), A('dance', 'Dance', 'heart', 'A little dance', 'trick party'), A('signature', 'Special', 'star', 'The trick only this buddy can do', 'trick signature'),
    A('juggle', 'Juggle', 'juggle', 'Three balls at once', 'trick'), A('magic', 'Magic', 'wand', 'Stars out of nowhere', 'trick wand'), A('spin', 'Spin', 'redo', 'Round and round', 'trick twirl'),
    A('game-catch', 'Catch treats', 'cookie', 'Catch the snacks, leave the socks', 'game play catch the treats'), A('game-hide', 'Hide and seek', 'eye', 'Find your buddy on this page', 'game play'), A('game-copy', 'Copy me', 'music', 'Remember the moves', 'game play memory simon'),
    A('game-rps', 'Rock paper', 'scissors', 'Rock, paper, scissors. First to three', 'game play rock paper scissors'), A('game-oxo', 'Tic-tac-toe', 'grid', 'Three in a row', 'game play noughts crosses'),
    A('games-menu', 'Games', 'game', 'Play with your buddy', ''),
    A('tricks-menu', 'Tricks', 'star', 'Things your buddy can do', ''),
    A('menu', 'Quick menu', 'list', 'The main menu', ''),
    A('tools-menu', 'Tools menu', 'target', 'More tools', ''),
    A('pet-menu', 'Pet menu', 'heart', 'Games, tricks and pet actions', ''),
  ];
  T.action = (id) => T.ACTIONS.find((a) => a.id === id);
  T.MENUS = {
    menu: ['screenshot', 'open-notes', 'save-page', 'copy-url', 'toggle-timer', 'open-backpack', 'my-team', 'schedule-task', 'reading-mode', 'page-outline', 'command-center', 'settings'],
    'tools-menu': ['command-center', 'screenshot-page', 'screenshot-area', 'calculator', 'text-tools', 'qr-code', 'page-info', 'inspect-element', 'tabs', 'timer', 'photo', 'guide'],
    'tricks-menu': ['wave', 'flip', 'ball', 'sing', 'snack', 'exercise', 'peekaboo', 'dance', 'signature'],
    'games-menu': ['game-catch', 'game-hide', 'game-copy', 'game-rps', 'game-oxo', 'achievements'],
    'pet-menu': ['games-menu', 'wardrobe', 'tricks-menu', 'pat', 'show-time', 'come-down', 'achievements', 'hide-here', 'hide-pet'],
  };
  // Earned tricks join the menu once they are unlocked.
  T.EXTRA_TRICKS = ['juggle', 'magic', 'spin'];
  // Best matches first: the start of a name beats the middle, and a name beats a keyword.
  T.findActions = (query) => {
    const q = query.trim().toLowerCase();
    const list = T.ACTIONS.filter((a) => !a.id.endsWith('menu'));
    if (!q) return list;
    const score = (a) => {
      const name = a.label.toLowerCase(), all = `${name} ${a.id.replace(/-/g, ' ')} ${a.words}`;
      if (name === q || a.id.replace(/-/g, ' ') === q) return 4;
      if (name.startsWith(q)) return 3;
      if (all.includes(q)) return 2;
      return q.split(/\s+/).every((w) => all.includes(w)) ? 1 : 0;
    };
    return list.map((a) => [score(a), a]).filter(([s]) => s).sort((x, y) => y[0] - x[0]).map(([, a]) => a);
  };
})();
