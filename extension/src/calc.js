// Everyday sums. A small parser: nothing typed is ever run as code.
(() => {
  const T = (globalThis.Thunder ??= {});
  T.calculate = (text) => {
    const src = text.replace(/[×x]/gi, '*').replace(/[÷]/g, '/').replace(/[−–]/g, '-').replace(/,(?=\d{3}(\D|$))/g, '').replace(/\s+/g, '');
    let i = 0;
    const fail = (m = 'That sum is not finished.') => { throw new Error(m); };
    const factor = () => {
      if (src[i] === '-') { i++; return -factor(); }
      if (src[i] === '+') { i++; return factor(); }
      let v;
      if (src[i] === '(') { i++; v = sum(); if (src[i++] !== ')') fail('A bracket is missing.'); }
      else { const m = /^(\d+\.?\d*|\.\d+)/.exec(src.slice(i)); if (!m) fail(); v = Number(m[0]); i += m[0].length; }
      while (src[i] === '%') { i++; v /= 100; }
      return v;
    };
    const product = () => {
      let v = factor();
      while (src[i] === '*' || src[i] === '/') { const op = src[i++], w = factor(); if (op === '/' && w === 0) fail('Nothing can be divided by zero.'); v = op === '*' ? v * w : v / w; }
      return v;
    };
    function sum() { let v = product(); while (src[i] === '+' || src[i] === '-') v = src[i++] === '+' ? v + product() : v - product(); return v; }
    if (!src) fail('Type a sum first.');
    const v = sum();
    if (i < src.length) fail('I can only do + − × ÷ % and brackets.');
    if (!Number.isFinite(v)) fail('That number is too large.');
    return Number(v.toPrecision(12));
  };
})();
