// Reading comfort. Every change to the page is one style sheet and a few marks, all removed when switched off.
(() => {
  const T = (globalThis.Thunder ??= {});
  const MAIN = 'data-thunder-main', AWAY = 'data-thunder-away', PATH = 'data-thunder-path', TITLE = 'data-thunder-title', SHEET = 330, SKIP = 'script,style,link,meta,template,noscript';
  const PAPERS = { page: null, light: ['#ffffff', '#111111', '#0b3fa8'], sepia: ['#f6ecd6', '#33281a', '#7a3d00'], dark: ['#17161f', '#eceaf5', '#a9b4ff'] };
  const words = (el) => [...el.querySelectorAll('p,li,blockquote,pre')].reduce((n, p) => n + p.textContent.trim().length, 0);

  T.findArticle = (doc) => {
    const named = [...doc.querySelectorAll('article,main,[role=main]')].map((el) => [words(el), el]).sort((a, b) => b[0] - a[0])[0];
    // The smallest box that holds most of the text. Side columns are often inside the main part too.
    let el = named?.[0] > 400 ? named[1] : doc.body;
    const total = words(el);
    if (total < 400) return null;
    for (;;) { const next = [...el.children].find((c) => words(c) > total * 0.7); if (!next || next.matches('p,li,ul,ol,blockquote,pre')) break; el = next; }
    return el === doc.body ? null : el;
  };

  T.createReader = ({ layer, view, listen }) => {
    const { el } = T;
    let on = false, main = null, sheet = null, side = false, spot = null, parts = [], how = { size: 1.15, line: 1.7, paper: 'page', focus: false, hide: true };
    const css = () => {
      const paper = PAPERS[how.paper], m = `html[data-thunder-reading] :is([${MAIN}],[${TITLE}])`, room = side && view().width > 900 ? `margin-right:${SHEET / how.size}px!important;` : '';
      return `html[data-thunder-reading] [${AWAY}]{display:none!important}
        ${m}{zoom:${how.size};box-sizing:border-box!important;max-width:min(100%,44em)!important;width:auto!important;margin-inline:auto!important;${room}padding-inline:28px!important;float:none!important}
        html[data-thunder-reading] [${PATH}]{display:block!important;width:auto!important;max-width:none!important;margin-inline:0!important;padding-inline:0!important;${paper ? 'background:none!important' : ''}}
        ${m} :is(p,li,dd,blockquote){line-height:${how.line}!important}
        ${paper ? `html[data-thunder-reading],html[data-thunder-reading] body{background:${paper[0]}!important} ${m},${m} :not(img,picture,svg,svg *,video,canvas){color:${paper[1]}!important;background-color:${paper[0]}!important;text-shadow:none!important} ${m} a,${m} a *{color:${paper[2]}!important}` : ''}`;
    };
    function clearAway() { for (const a of [AWAY, PATH, TITLE]) for (const e of document.querySelectorAll(`[${a}]`)) e.removeAttribute(a); }
    const scrolls = (e) => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY);
    function apply() {
      if (!on) return;
      sheet.replaceSync(css()); clearAway();
      if (how.hide) {
        let title = !main.querySelector('h1'), own = false;      // a title above the text stays; a page that scrolls inside a box keeps that box
        for (let e = main; e && e !== document.body && e.parentElement; e = e.parentElement) {
          own ||= scrolls(e);
          for (const s of e.parentElement.children) if (s !== e && !s.matches(SKIP)) {
            if (title && !s.matches('nav,aside') && (s.matches('h1') || s.querySelector('h1')) && s.textContent.trim().length < 500) { title = false; s.setAttribute(TITLE, ''); } else s.setAttribute(AWAY, '');
          }
          if (!own && e !== main) e.setAttribute(PATH, '');
        }
      }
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
    listen(window, 'resize', () => { if (on) sheet.replaceSync(css()); look(); });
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
      // While the controls are open, the text moves over for them.
      beside(yes) { side = yes; apply(); },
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
