// Things to wear. Drawn over the sprite at the spot the pack gives for each frame, so every character can wear them.
(() => {
  const T = (globalThis.Thunder ??= {});
  const C = { r: '#e0485a', R: '#b02f45', w: '#ffffff', W: '#d9d3ef', y: '#ffd84a', Y: '#f2a32c', s: '#f0d9a0', S: '#d2b26c', p: '#ff8fb1', P: '#d9608a', n: '#3a3f73', N: '#2b2f59', b: '#6fb4ff', g: '#6fd08c', v: '#9d7bea', V: '#7455c4', k: '#4a4d6e', K: '#33355a', t: '#a8744a', T: '#7d5232', G: '#3f945a', o: '#ff9a4a', c: '#b8ecff' };
  // x and y move it from the middle of the head; y counts down from the brow.
  T.HATS = {
    none: { label: 'Nothing', free: true },
    beanie: { label: 'Snow beanie', free: true, art: ['......www......', '......www......', '....rrrrrrr....', '...rrRrrRrrr...', '..rrrRrrRrrrr..', '..rrrRrrRrrrr..', '..wwwwwwwwwww..', '..WwWwWwWwWwW..'] },
    sunhat: { label: 'Sun hat', free: true, art: ['.....sssss.....', '....sssssss....', '....sssssss....', '....ppppppp....', 'sssssssssssssss', '.SSSSSSSSSSSSS.'] },
    rainhat: { label: 'Rain hat', free: true, art: ['.....yyyyy.....', '...yyyyyyyyy...', '..yyyyyyyyyyy..', '..YYYYYYYYYYY..', 'yyyyyyyyyyyyyyy', 'YYYYYYYYYYYYYYY'] },
    beret: { label: 'Beret', art: ['.......r.......', '...rrrrrrrrr...', '.rrrrrrrrrrrrr.', '.RrrrrrrrrrrrR.', '...RRRRRRRRR...'] },
    party: { label: 'Party hat', art: ['.......w.......', '......www......', '.......v.......', '......vvv......', '......yyy......', '.....vvvvv.....', '.....vvvvv.....', '....yyyyyyy....', '....vvvvvvv....', '...vvvvvvvvv...'] },
    scholar: { label: 'Scholar cap', art: ['....nnnnnnn....', '.nnnnnnnnnnnnn.', '...nnnnnnnnn.y.', '...NNNNNNNNN.y.', '...NNNNNNNNN.Y.'] },
    headphones: { label: 'Headphones', y: 8, art: ['.......nnnnnnnnnnnnn.......', '....nnn.............nnn....', '..nn...................nn..', '.n.......................n.', '.n.......................n.', '.n.......................n.', 'rrr.....................rrr', 'rrr.....................rrr', 'rrr.....................rrr', 'RRR.....................RRR'] },
    crown: { label: 'Crown', art: ['..y....y....y..', '..yy..yyy..yy..', '..yyyyyyyyyyy..', '..yryyybyyyry..', '..YYYYYYYYYYY..'] },
    tophat: { label: 'Top hat', free: true, art: ['...kkkkkkkkk...', '...kkkkkkkkk...', '...kkkkkkkkk...', '...kkkkkkkkk...', '...kkkkkkkkk...', '...rrrrrrrrr...', '.kkkkkkkkkkkkk.', '..KKKKKKKKKKK..'] },
    wizard: { label: 'Wizard hat', free: true, art: ['.........vv....', '.......vvvv....', '......vvvv.....', '.....vvyvv.....', '.....vvvvvv....', '....vvvvvvv....', '....vvvvvyv....', '...vyvvvvvvv...', '...yyyyyyyyy...', 'vvvvvvvvvvvvvvv', '.VVVVVVVVVVVVV.'] },
    cowboy: { label: 'Cowboy hat', free: true, art: ['....ttt.ttt....', '....ttttttt....', '...ttttttttt...', '...ttttttttt...', 't..TTTyyyTTT..t', 'tttttttttttttttt'.slice(1), '.TTTTTTTTTTTTT.'] },
    chef: { label: 'Chef hat', free: true, art: ['....www.www....', '..wwwwwwwwwww..', '.wwwwwwwwwwwww.', '.wwwwwwwwwwwww.', '..wwwwwwwwwww..', '...wWwwWwwWw...', '...wWwwWwwWw...', '...wwwwwwwww...', '...WWWWWWWWW...'] },
    pirate: { label: 'Pirate hat', free: true, art: ['.....kkkkk.....', '...kkkkkkkkk...', '..kkkkwwwkkkk..', '.kkkkwkwkwkkkk.', '.kkkkwwwwwkkkk.', 'kkkkkkwwwkkkkkk', 'yyyyyyyyyyyyyyy', '.KKKKKKKKKKKKK.'] },
    santa: { label: 'Santa hat', free: true, art: ['......rrrr.....', '....rrrrrrr....', '...rrrrrrrrrr..', '..rrrrrrrr.rrr.', '..rrrrrrrrr.www', '..rrrrrrrrr.www', '.wwwwwwwwwwwww.', '.wWwwWwwWwwWww.'] },
    flowers: { label: 'Flower crown', free: true, art: ['..ppp...ppp....', '..pyp.www.pp...', 'vvpppgwywgppvvv', 'vyvgggwwwgggvyv', 'vvvGGGGGGGGGvvv'] },
    propeller: { label: 'Propeller cap', free: true, art: ['..rrrr...bbbb..', '.rrrrryyybbbbb.', '.......y.......', '.....rrybb.....', '...rrryyybbb...', '..rrryyyyybbb..', '..rrryyyyybbb..', '..RRRYYYYYRRR..'] },
    mushroom: { label: 'Mushroom cap', free: true, art: ['.....rrrrr.....', '...rrrrwwrrr...', '..rwwrrwwrrrr..', '.rrwwrrrrrwwrr.', '.rrrrrrrrrwwrr.', 'rrrwwrrrrrrrrrr', 'RRRwwRRRwwRRRRR', '..ssssssssss...'] },
    strawberry: { label: 'Strawberry hat', free: true, art: ['.......G.......', '...g..gGg..g...', '...ggggGgggg...', '..rrgrrgrrgrr..', '..ryrrryrrryr..', '.rrrryrrryrrrr.', '.ryrrrryrrrryr.', '.RRRRRRRRRRRRR.'] },
    halo: { label: 'Halo', free: true, y: -4, art: ['...yyyyyyyyy...', '.yyy.......yyy.', 'yy...........yy', '.YYY.......YYY.', '...YYYYYYYYY...'] },
    unicorn: { label: 'Unicorn horn', free: true, art: ['.......w.......', '.......w.......', '......wp.......', '......ppw......', '......pwv......', '.....wvvw......', '.....vvwpp.....', '..pp.vwppw.vv..', '.pppp.ppp.vvvv.'] },
    antennae: { label: 'Bug antennae', free: true, art: ['.yy.........yy.', 'yyyy.......yyyy', '.yy.........yy.', '..k.........k..', '...k.......k...', '...kkkkkkkkk...', '..kkkkkkkkkkk..'] },
    viking: { label: 'Viking helmet', free: true, art: ['w.............w', 'ww...........ww', 'wwW.WWWWWWW.Www', '.wwWWWWyWWWWww.', '..WWWWWyWWWWW..', '..WWWWWyWWWWW..', '..YyYyYyYyYyY..'] },
    sprout: { label: 'Little sprout', free: true, art: ['.ggg.....ggg...', 'ggggg...ggggg..', '.ggggg.gggGg...', '...gGGgGGg.....', '......G........', '......G........', '......G........'] },
    bow: { label: 'Bow', x: 6, y: 2, art: ['pp...pp', 'pppPppp', 'pppPppp', 'pp...pp'] },
  };
  T.drawHat = (dot, id, [cx, brow], line) => {
    const hat = T.HATS[id];
    if (!hat?.art) return;
    const x0 = cx + (hat.x ?? 0) - (hat.art[0].length >> 1), y0 = brow + (hat.y ?? 0) - hat.art.length + 1;
    const each = (fn) => hat.art.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') fn(x0 + x, y0 + y, c); }));
    each((x, y) => { dot(x - 1, y, 3, 1, line); dot(x, y - 1, 1, 3, line); });
    each((x, y, c) => dot(x, y, 1, 1, C[c]));
  };
})();
