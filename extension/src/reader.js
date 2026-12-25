// Reading comfort. Every change to the page is one style sheet and a few marks, all removed when switched off.
(() => {
  const T = (globalThis.Thunder ??= {});
  const MAIN = 'data-thunder-main', AWAY = 'data-thunder-away', SKIP = 'script,style,link,meta,template,noscript';
  const PAPERS = { page: null, light: ['#ffffff', '#111111', '#0b3fa8'], sepia: ['#f6ecd6', '#33281a', '#7a3d00'], dark: ['#17161f', '#eceaf5', '#a9b4ff'] };
  const words = (el) => [...el.querySelectorAll('p,li,blockquote,pre')].reduce((n, p) => n + p.textContent.trim().length, 0);

  T.findArticle = (doc) => {
    const named = [...doc.querySelectorAll('article,main,[role=main]')].map((el) => [words(el), el]).sort((a, b) => b[0] - a[0])[0];
    if (named?.[0] > 400) return named[1];
    // Otherwise the smallest box that holds most of the text.
    let el = doc.body, total = words(el);
    if (total < 400) return null;
    for (;;) { const next = [...el.children].find((c) => words(c) > total * 0.7); if (!next || next.matches('p,li,ul,ol,blockquote,pre')) break; el = next; }
    return el === doc.body ? null : el;
  };

  T.createReader = ({ layer, view, listen }) => {
    const { el } = T;
    let on = false, main = null, sheet = null, spot = null, parts = [], how = { size: 1.15, line: 1.7, paper: 'page', focus: false, hide: true };
    const css = () => {
      const paper = PAPERS[how.paper], m = `html[data-thunder-reading] [${MAIN}]`;
      return `html[data-thunder-reading] [${AWAY}]{display:none!important}
        ${m}{zoom:${how.size};box-sizing:border-box!important;max-width:min(100%,44em)!important;margin-inline:auto!important;padding-inline:28px!important;float:none!important}
        ${m} :is(p,li,dd,blockquote){line-height:${how.line}!important}
        ${paper ? `html[data-thunder-reading],html[data-thunder-reading] body{background:${paper[0]}!important} ${m},${m} :not(img,picture,svg,svg *,video,canvas){color:${paper[1]}!important;background-color:${paper[0]}!important;text-shadow:none!important} ${m} a,${m} a *{color:${paper[2]}!important}` : ''}`;
    };
    function clearAway() { for (const e of document.querySelectorAll(`[${AWAY}]`)) e.removeAttribute(AWAY); }
    function apply() {
      if (!on) return;
      sheet.replaceSync(css()); clearAway();
      if (how.hide) for (let e = main; e && e !== document.body && e.parentElement; e = e.parentElement) for (const s of e.parentElement.children) if (s !== e && !s.matches(SKIP)) s.setAttribute(AWAY, '');
      parts = [...main.querySelectorAll('p,li,blockquote,pre,figure')]; look();
    }
    // Focus: darkens everything but the paragraph in the middle of the window. Drawn over the page, not in it.
    function look() {
      if (!on || !how.focus) { spot?.remove(); spot = null; return; }
      const mid = view().height * 0.42, near = parts.map((p) => [p, p.getBoundingClientRect()]).filter(([, r]) => r.height).sort((a, b) => Math.abs(a[1].top + a[1].height / 2 - mid) - Math.abs(b[1].top + b[1].height / 2 - mid))[0];
      if (!near) return;
      const r = near[1]; if (!spot) layer.prepend(spot = el('div', { style: 'position:absolute;pointer-events:none;box-shadow:0 0 0 200vmax rgba(18,15,40,.55);transition:left .15s,top .15s,width .15s,height .15s' }));
      Object.assign(spot.style, { left: `${r.left - 14}px`, top: `${r.top - 10}px`, width: `${r.width + 28}px`, height: `${r.height + 20}px` });
    }
    listen(window, 'scroll', () => { if (on && how.focus) look(); }, { capture: true });
    listen(window, 'resize', look);
    const reader = {
      on: () => on, how: () => how,
      start() {
        main = T.findArticle(document);
        if (!main) throw new Error('There is not enough text here for reading mode.');
        const keep = main.getBoundingClientRect().top;
        // A constructed sheet works even where a page forbids added styles.
        sheet = new CSSStyleSheet(); document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
        main.setAttribute(MAIN, ''); document.documentElement.setAttribute('data-thunder-reading', ''); on = true; apply();
        if (keep < 0) scrollBy(0, main.getBoundingClientRect().top - keep);
      },
      set(change) { how = { ...how, ...change }; apply(); },
      stop() {
        if (!on) return;
        on = false; clearAway(); main.removeAttribute(MAIN); document.documentElement.removeAttribute('data-thunder-reading');
        document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== sheet); sheet = main = null; parts = []; look();
      },
    };
    return reader;
  };
})();
