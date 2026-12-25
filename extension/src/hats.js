// Things to wear. Drawn over the sprite at the spot the pack gives for each frame, so every character can wear them.
(() => {
  const T = (globalThis.Thunder ??= {});
  const C = { r: '#e0485a', R: '#b02f45', w: '#ffffff', W: '#d9d3ef', y: '#ffd84a', Y: '#f2a32c', s: '#f0d9a0', S: '#d2b26c', p: '#ff8fb1', P: '#d9608a', n: '#3a3f73', N: '#2b2f59', b: '#6fb4ff', g: '#6fd08c', v: '#9d7bea' };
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
