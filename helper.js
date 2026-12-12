// Murdle Print Helper v6 (book-style layout, fingerprints, reads cards without flipping through them)
// Injected by the Murdle Print Helper extension when you click its toolbar button.
// Reads the day's cards through Murdle's own card code, so every suspect, weapon, location and
// motive (when the day has motives) is included with exactly the details the site shows.
(() => {
  if (window.__mp) window.__mp.destroy();

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const $id = id => document.getElementById(id);
  const make = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const shown = el => el && getComputedStyle(el).display !== 'none' && el.innerText.trim().length > 0;

  const CATS = [
    { key: 'suspects', type: 'name', q: 'Who?', list: () => window.names },
    { key: 'weapons', type: 'weapon', q: 'How?', list: () => window.weapons },
    { key: 'locations', type: 'room', q: 'Where?', list: () => window.rooms },
    { key: 'motives', type: 'motive', q: 'Why?', list: () => (window.motive_mode ? window.motives : []) },
  ];

  // ---------- Styles ----------
  const style = document.createElement('style');
  style.id = 'mp-style';
  style.textContent = `
    @page { size: letter; margin: 0.5in; }

    #mp-bar {
      all: initial; position: fixed; top: 12px; right: 12px; z-index: 2147483647;
      display: flex; gap: 6px; flex-wrap: wrap; max-width: 420px;
      padding: 8px; border-radius: 8px; background: #111; color: #fff;
      font: 13px/1.3 system-ui, -apple-system, sans-serif; box-shadow: 0 4px 16px rgba(0,0,0,.35);
    }
    #mp-bar button {
      all: initial !important; display: inline-block !important; font: 13px/1.3 system-ui, -apple-system, sans-serif !important;
      padding: 5px 9px !important; border-radius: 5px !important; background: #333 !important; color: #fff !important; cursor: pointer !important;
    }
    #mp-bar button.on { background: #2a6edb !important; }
    #mp-bar button:disabled { opacity: .5 !important; cursor: default !important; }
    #mp-bar small { all: initial; flex-basis: 100%; color: #ccc; font: 12px/1.3 system-ui, -apple-system, sans-serif; }

    .mp-hide { opacity: .15 !important; }
    .mp-break { box-shadow: 0 -5px 0 #2a6edb !important; }
    .mp-hover { outline: 3px dashed #d33 !important; outline-offset: -3px; }
    html.mp-picking #mp-print * { cursor: crosshair !important; }

    @media screen {
      #mp-print { position: fixed; inset: 0; z-index: 2147483646; overflow: auto; background: #8a8a8a; padding: 24px 0 80px; }
      #mp-print.mp-off { display: none; }
      #mp-print .mp-page { width: 8.5in; min-height: 11in; margin: 0 auto; padding: .5in; background: #fff; box-shadow: 0 2px 12px rgba(0,0,0,.4); }
    }
    @media print {
      html, body { height: auto !important; overflow: visible !important; background: #fff !important; }
      body > *:not(#mp-print) { display: none !important; }
      #mp-bar { display: none !important; }
      #mp-print, #mp-print.mp-off { display: block !important; position: static !important; }
      .mp-hide { display: none !important; }
      .mp-break { break-before: page !important; page-break-before: always !important; box-shadow: none !important; }
      .mp-hover { outline: none !important; }
    }

    #mp-print { --mp-sans: 'Helvetica Neue', Helvetica, Arial, sans-serif; --mp-serif: Georgia, 'Times New Roman', serif; }
    #mp-print * { box-sizing: border-box; }
    #mp-print .mp-page { color: #000; font: 10pt/1.4 var(--mp-serif); text-align: left; }
    #mp-print a { color: inherit !important; text-decoration: none !important; }
    #mp-print h1 { font: 700 17pt/1.15 var(--mp-sans); text-transform: uppercase; letter-spacing: .02em; margin: 0; color: #000; }
    #mp-print .mp-date { font: 700 7.5pt var(--mp-sans); letter-spacing: .14em; text-transform: uppercase; color: #555; margin: 4px 0 10px; }
    #mp-print .mp-intro p { margin: 0 0 6px; }
    #mp-print h2 { font: 700 9.5pt var(--mp-sans); letter-spacing: .16em; text-transform: uppercase; margin: 14px 0 6px; color: #000; break-after: avoid; page-break-after: avoid; }
    #mp-print .mp-note { font: 7.5pt var(--mp-sans); color: #555; margin: -4px 0 6px; }

    #mp-print .mp-slist { display: grid; gap: 8px; }
    #mp-print .mp-scard { display: flex; gap: 14px; align-items: center; border: 1.5px solid #000; border-radius: 12px; padding: 8px 14px; break-inside: avoid; page-break-inside: avoid; }
    #mp-print .mp-sid { flex: 0 0 1.35in; text-align: center; }
    #mp-print .mp-sinfo { flex: 1; min-width: 0; }

    #mp-print .mp-igrid { display: grid; gap: 8px; }
    #mp-print .mp-icard { border: 1.5px solid #000; border-radius: 12px; padding: 10px; text-align: center; break-inside: avoid; page-break-inside: avoid; }
    #mp-print .mp-icard .mp-desc { text-align: left; margin-top: 8px; }

    #mp-print .mp-name { font: 700 7.5pt/1.3 var(--mp-sans); letter-spacing: .14em; text-transform: uppercase; margin-top: 4px; }
    #mp-print .mp-sub { font: 6.5pt/1.3 var(--mp-sans); letter-spacing: .08em; text-transform: uppercase; color: #555; margin-top: 2px; }
    #mp-print .mp-desc { margin: 0; font-size: 9pt; }
    #mp-print .mp-attrs { margin-top: 5px; font: 700 6.5pt/1.4 var(--mp-sans); letter-spacing: .06em; text-transform: uppercase; }

    #mp-print .mp-ico { display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px; font-size: 17px; line-height: 1; }
    #mp-print .mp-ico-lg { width: 40px; height: 40px; font-size: 32px; }
    html.mp-gray #mp-print .mp-ico { filter: grayscale(1) contrast(1.2); }

    #mp-print .mp-solve { break-inside: avoid; page-break-inside: avoid; }
    #mp-print .mp-clues { margin: 0 0 14px; padding-left: 18px; }
    #mp-print .mp-clues li { margin: 0 0 5px; }
    #mp-print .mp-solverow { display: flex; flex-wrap: wrap; gap: 28px; align-items: flex-start; }

    #mp-print table.mp-grid { border-collapse: collapse; }
    #mp-print .mp-grid th, #mp-print .mp-grid td { padding: 0; border: 0; background: none; }
    #mp-print .mp-grid td { width: var(--mp-cell); height: var(--mp-cell); }
    #mp-print .mp-grid td.mp-c { border: 1px solid #000; }
    #mp-print .mp-grid td.mp-bl { border-left: 2px solid #000; }
    #mp-print .mp-grid td.mp-bt { border-top: 2px solid #000; }
    #mp-print .mp-grid td.mp-br { border-right: 2px solid #000; }
    #mp-print .mp-grid td.mp-bb { border-bottom: 2px solid #000; }
    #mp-print .mp-ghead { font: 6.5pt var(--mp-sans); letter-spacing: .14em; text-transform: uppercase; color: #555; padding-bottom: 4px !important; text-align: center; }
    #mp-print .mp-gicon { width: var(--mp-cell); height: var(--mp-cell); text-align: center; vertical-align: middle; }
    #mp-print .mp-gside { font: 6.5pt var(--mp-sans); letter-spacing: .14em; text-transform: uppercase; color: #555; width: 16px; text-align: center; }
    #mp-print .mp-gside span { writing-mode: vertical-rl; transform: rotate(180deg); display: inline-block; }

    #mp-print .mp-prints { margin: 0 0 14px; }
    #mp-print .mp-fprow { display: flex; flex-wrap: wrap; gap: 10px; align-items: flex-start; }
    #mp-print .mp-fp { width: 1.15in; text-align: center; border: 1.5px solid #000; border-radius: 12px; padding: 8px 6px 6px; break-inside: avoid; page-break-inside: avoid; }
    #mp-print .mp-fp-found { border-width: 3px; margin-right: 10px; }
    #mp-print .mp-fpimg { display: block; width: .85in; height: .85in; object-fit: contain; margin: 0 auto; }
    #mp-print .mp-answers { flex: 1; min-width: 2in; max-width: 3in; }
    #mp-print .mp-ans { border-top: 1px solid #000; margin-top: 40px; padding-top: 3px; text-align: right; font: 700 8.5pt var(--mp-sans); letter-spacing: .12em; text-transform: uppercase; }

    #mp-print .mp-clone > * { position: static !important; transform: none !important; inset: auto !important; height: auto !important; max-height: none !important; overflow: visible !important; max-width: 100% !important; opacity: 1 !important; margin: 0 auto !important; }
  `;
  document.head.appendChild(style);

  // ---------- Helpers ----------
  const cleanClone = el => {
    const c = el.cloneNode(true);
    [c, ...c.querySelectorAll('*')].forEach(n => ['class', 'style', 'id', 'onclick'].forEach(a => n.removeAttribute(a)));
    $$('p', c).forEach(p => { if (!p.textContent.trim()) p.remove(); });
    return c;
  };
  const stripBullet = el => {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (!n.textContent.trim()) continue;
      n.textContent = n.textContent.replace(/^\s*•\s*/, '');
      break;
    }
    return el;
  };
  // A paragraph that is only a link to one of Murdle's help pages, like the HELP under the statements
  const isHelpLink = p => {
    const links = $$('a', p);
    if (!links.length) return false;
    const linkText = links.map(a => a.innerText).join('').trim();
    if (linkText !== p.innerText.trim()) return false;
    return links.some(a => /help/i.test(a.getAttribute('onclick') || '') || /^help$/i.test(a.innerText.trim()));
  };
  const listItems = box => {
    if (!box) return [];
    return $$(':scope > p', box)
      .filter(p => !p.classList.contains('clue-header') && p.innerText.trim() && !isHelpLink(p))
      .map(p => { const li = make('li'); li.append(...cleanClone(p).childNodes); return stripBullet(li); });
  };
  const cloneFor = el => { // used for Alt+click copies; keeps classes, canvas drawings and form state
    const c = el.cloneNode(true);
    const srcC = $$('canvas', el), dstC = $$('canvas', c);
    srcC.forEach((cv, i) => { try { const img = new Image(); img.src = cv.toDataURL(); img.style.width = cv.offsetWidth + 'px'; dstC[i].replaceWith(img); } catch (e) {} });
    const srcI = $$('input, select, textarea', el), dstI = $$('input, select, textarea', c);
    srcI.forEach((inp, i) => {
      const d = dstI[i]; if (!d) return;
      if (inp.type === 'checkbox' || inp.type === 'radio') d.checked = inp.checked; else d.value = inp.value;
      if (inp.tagName === 'SELECT') d.selectedIndex = inp.selectedIndex;
    });
    return c;
  };
  const iconEl = (item, cls = 'mp-ico') => make('span', cls, item.emoji || '•');

  // ---------- Capture ----------
  // Murdle builds each card's text in research(), seeded by the day and the card's name, and draws it
  // into #mainbox synchronously. Calling it and reading #mainbox in the same moment, then putting the
  // main page back before the browser repaints, gives exactly the site's text without anything
  // visibly changing on screen.
  const readCard = (type, name) => {
    window.research(type, name);
    const mb = $id('mainbox');
    const emoji = (mb.querySelector('.emoji') || {}).textContent || '';
    const desc = $$('.card-text', mb).map(p => p.innerText.trim()).filter(Boolean).join(' ');
    const attrs = $$('strong', mb).flatMap(s => s.innerText.split('•')).map(s => s.trim()).filter(Boolean);
    return { name, emoji: emoji.trim(), desc, attrs };
  };

  // Fingerprint evidence: a clue links to Murdle's fingerprint page, which shows the print that was
  // found and each suspect's recorded print. Read them from Murdle's own data; the prints are listed
  // in suspect-card order (the site's own tray follows the solution's order).
  const hasFingerprintClue = () => !!document.querySelector('#evidence a[onclick*="fingerprint"]');
  const printSrc = file => new URL('prints/' + file, location.href).href;
  const readFingerprintsFromData = () => {
    // These are top-level let/const in Murdle's scripts: reachable by name, but not on window.
    if (typeof suspect_details === 'undefined' || typeof fingerprint_id === 'undefined') return null;
    const sd = suspect_details, idOf = typeof fingerprintID === 'function' ? fingerprintID : () => '';
    const rec = n => sd[n] && sd[n].characteristics && sd[n].characteristics.print;
    if (!rec(fingerprint_id)) return null;
    const suspects = (window.names || []).filter(rec).map(n => ({
      name: n.toUpperCase(), src: printSrc(rec(n)), alt: `Fingerprint Pattern ${idOf(n)}`,
    }));
    return { found: { src: printSrc(rec(fingerprint_id)), alt: `Pattern ${idOf(fingerprint_id)}` }, suspects };
  };
  // Fallback if Murdle renames its data: draw the fingerprint page and read it in the same moment.
  const readFingerprintsFromPage = () => {
    window.newPage('fingerprint');
    const mb = $id('mainbox');
    const tray = $id('fingerprint-tray');
    const found = $$('img.fingerprint-image', mb).find(img => !(tray && tray.contains(img)));
    const order = (window.names || []).map(n => n.toUpperCase());
    const suspects = tray ? $$('.file', tray).map(f => {
      const img = f.querySelector('img.fingerprint-image');
      const nameEl = f.querySelector('.file-name');
      return { name: nameEl ? nameEl.textContent.trim() : '', src: img ? img.src : '', alt: img ? img.alt : '' };
    }).filter(s => s.src) : [];
    suspects.sort((a, b) => order.indexOf(a.name.toUpperCase()) - order.indexOf(b.name.toUpperCase()));
    window.newPage('return');
    if (!found && !suspects.length) return null;
    return { found: found ? { src: found.src, alt: found.alt } : null, suspects };
  };
  const readFingerprints = () => {
    try { const d = readFingerprintsFromData(); if (d) return d; } catch (e) { console.warn('Murdle Print Helper: fingerprint data', e); }
    return readFingerprintsFromPage();
  };

  const capture = async () => {
    if (typeof window.research !== 'function' || !Array.isArray(window.names)) {
      throw new Error('Murdle data not found. Wait for the puzzle to finish loading, then click Rebuild.');
    }
    if (!$id('filebox')) window.research('return'); // a card or other page was open

    const titleEl = $id('title-gen');
    const title = titleEl ? titleEl.innerText.trim() : '';
    const date = titleEl && titleEl.nextElementSibling ? titleEl.nextElementSibling.innerText.trim() : '';

    const intro = [];
    const setup = $id('setup') && $id('setup').cloneNode(true);
    if (setup) {
      $$('#theme-block, #mini-murdle', setup).forEach(e => e.remove());
      if (setup.textContent.trim()) intro.push(cleanClone(setup));
    }
    const rules = $id('evidence-intro') && $id('evidence-intro').querySelector('.explainer');
    if (rules) intro.push(cleanClone(rules));

    const clues = listItems($id('evidence'));
    const statements = shown($id('statements')) ? listItems($id('statements')) : [];
    const statementNote = shown($id('statement-intro')) ? $id('statement-intro').innerText.trim() : '';

    const cats = [];
    let prints = null;
    try {
      if (hasFingerprintClue()) prints = readFingerprints();
      for (const c of CATS) {
        const items = (c.list() || []).map(n => readCard(c.type, n));
        cats.push({ ...c, label: c.key, items });
      }
    } finally {
      if (!$id('filebox')) window.research('return');
    }
    return { title, date, intro, clues, statements, statementNote, cats, prints };
  };

  // ---------- Layout ----------
  const suspectCard = it => {
    const c = make('div', 'mp-scard');
    const left = make('div', 'mp-sid');
    left.append(iconEl(it, 'mp-ico mp-ico-lg'), make('div', 'mp-name', it.name));
    const right = make('div', 'mp-sinfo');
    if (it.desc) right.append(make('p', 'mp-desc', it.desc));
    if (it.attrs.length) right.append(make('div', 'mp-attrs', it.attrs.join(' • ')));
    c.append(left, right);
    return c;
  };
  const itemCard = it => {
    const c = make('div', 'mp-icard');
    c.append(iconEl(it, 'mp-ico mp-ico-lg'), make('div', 'mp-name', it.name));
    if (it.attrs.length) c.append(make('div', 'mp-sub', it.attrs.join(' • ')));
    if (it.desc) c.append(make('p', 'mp-desc', it.desc));
    return c;
  };
  // Staircase grid like the books: columns = suspects + the other categories reversed; rows = the others
  const buildGrid = allCats => {
    const cats = allCats.filter(c => c.items.length);
    if (cats.length < 2) return null;
    const cols = [cats[0], ...cats.slice(1).reverse()];
    const rows = cats.slice(1);
    const totalCols = cols.reduce((n, c) => n + c.items.length, 0);
    const t = make('table', 'mp-grid');
    t.style.setProperty('--mp-cell', totalCols > 14 ? '0.24in' : totalCols > 10 ? '0.27in' : '0.3in');

    const h1 = t.insertRow();
    const corner = make('th'); corner.colSpan = 2; corner.rowSpan = 2; h1.appendChild(corner);
    cols.forEach(c => { const th = make('th', 'mp-ghead', c.label); th.colSpan = c.items.length; h1.appendChild(th); });
    const h2 = t.insertRow();
    cols.forEach(c => c.items.forEach(it => { const th = make('th', 'mp-gicon'); th.appendChild(iconEl(it)); h2.appendChild(th); }));

    rows.forEach((rc, ri) => {
      rc.items.forEach((it, j) => {
        const tr = t.insertRow();
        if (j === 0) {
          const th = make('th', 'mp-gside'); th.rowSpan = rc.items.length;
          th.appendChild(make('span', null, rc.label)); tr.appendChild(th);
        }
        const ic = make('th', 'mp-gicon'); ic.appendChild(iconEl(it)); tr.appendChild(ic);
        cols.forEach((cc, ci) => {
          const live = ci < cols.length - ri;
          cc.items.forEach((_, k) => {
            const td = make('td', live ? 'mp-c' : 'mp-e');
            if (live) {
              if (k === 0) td.classList.add('mp-bl');
              if (k === cc.items.length - 1) td.classList.add('mp-br');
              if (j === 0) td.classList.add('mp-bt');
              if (j === rc.items.length - 1) td.classList.add('mp-bb');
            }
            tr.appendChild(td);
          });
        });
      });
    });
    return t;
  };

  const printImg = (p, cls) => {
    const img = make('img', cls);
    img.src = p.src;
    img.alt = p.alt || '';
    return img;
  };
  const fingerprintSection = fp => {
    const s = make('div', 'mp-prints');
    s.appendChild(make('h2', null, 'Fingerprints'));
    const row = make('div', 'mp-fprow');
    if (fp.found) {
      const f = make('div', 'mp-fp mp-fp-found');
      f.append(printImg(fp.found, 'mp-fpimg'), make('div', 'mp-name', 'Found'));
      row.appendChild(f);
    }
    fp.suspects.forEach(sp => {
      const f = make('div', 'mp-fp');
      f.append(printImg(sp, 'mp-fpimg'), make('div', 'mp-name', sp.name));
      row.appendChild(f);
    });
    s.appendChild(row);
    return s;
  };

  const render = d => {
    const root = make('div'); root.id = 'mp-print';
    const page = make('div', 'mp-page');
    root.appendChild(page);

    const head = make('header');
    head.append(make('h1', null, d.title || 'Murdle'), make('div', 'mp-date', d.date));
    page.appendChild(head);
    if (d.intro.length) {
      const box = make('div', 'mp-intro');
      d.intro.forEach(node => { const p = make('p'); p.append(...node.childNodes); box.appendChild(p); });
      page.appendChild(box);
    }

    d.cats.forEach(c => {
      if (!c.items.length) return;
      const s = make('section');
      s.appendChild(make('h2', null, c.label));
      const isSuspects = c.key === 'suspects';
      const wrap = make('div', isSuspects ? 'mp-slist' : 'mp-igrid');
      if (!isSuspects) wrap.style.gridTemplateColumns = `repeat(${c.items.length <= 4 ? c.items.length : 3}, minmax(0, 1fr))`;
      c.items.forEach(it => wrap.appendChild(isSuspects ? suspectCard(it) : itemCard(it)));
      s.appendChild(wrap);
      page.appendChild(s);
    });

    const solve = make('section', 'mp-solve');
    solve.appendChild(make('h2', null, 'Clues & Evidence'));
    const ul = make('ul', 'mp-clues');
    d.clues.forEach(li => ul.appendChild(li));
    solve.appendChild(ul);
    if (d.prints) solve.appendChild(fingerprintSection(d.prints));
    if (d.statements.length) {
      solve.appendChild(make('h2', null, 'Statements'));
      if (d.statementNote) solve.appendChild(make('div', 'mp-note', d.statementNote));
      const su = make('ul', 'mp-clues');
      d.statements.forEach(li => su.appendChild(li));
      solve.appendChild(su);
    }
    const row = make('div', 'mp-solverow');
    const grid = buildGrid(d.cats);
    if (grid) row.appendChild(grid);
    const answers = make('div', 'mp-answers');
    d.cats.forEach(c => { if (c.items.length) answers.appendChild(make('div', 'mp-ans', c.q)); });
    row.appendChild(answers);
    solve.appendChild(row);
    page.appendChild(solve);

    document.body.appendChild(root);
    return root;
  };

  // ---------- Toolbar ----------
  const bar = make('div');
  bar.id = 'mp-bar';
  bar.innerHTML = `
    <button data-a="build">Rebuild</button>
    <button data-a="preview" class="on">Preview: on</button>
    <button data-a="pick">Pick: off</button>
    <button data-a="undo">Undo</button>
    <button data-a="gray">Grayscale icons: off</button>
    <button data-a="print">Print</button>
    <button data-a="close">Close</button>
    <small data-status></small>
  `;
  document.documentElement.appendChild(bar);
  const status = t => { bar.querySelector('[data-status]').textContent = t; };
  const history = [];
  const preview = () => $id('mp-print');
  const setPreview = on => {
    if (preview()) preview().classList.toggle('mp-off', !on);
    const b = bar.querySelector('[data-a="preview"]');
    b.textContent = `Preview: ${on ? 'on' : 'off'}`;
    b.classList.toggle('on', on);
  };

  let picking = false;
  const onOver = e => { if (preview() && preview().contains(e.target)) e.target.classList.add('mp-hover'); };
  const onOut = e => e.target.classList.remove('mp-hover');
  const onClick = e => {
    if (bar.contains(e.target)) return;
    const inPreview = preview() && preview().contains(e.target);
    if (!inPreview && !e.altKey) return; // normal clicks still reach the puzzle
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    e.target.classList.remove('mp-hover');
    if (!inPreview) {
      const page = preview() && preview().querySelector('.mp-page');
      if (!page) return;
      let extra = $id('mp-extra');
      if (!extra) { extra = make('section'); extra.id = 'mp-extra'; extra.appendChild(make('h2', null, 'Captured')); page.appendChild(extra); }
      const w = make('div', 'mp-clone'); w.appendChild(cloneFor(e.target)); extra.appendChild(w);
      status('Copied into the print preview.');
      return;
    }
    const cls = e.shiftKey ? 'mp-break' : 'mp-hide';
    const had = e.target.classList.toggle(cls);
    history.push([e.target, cls, had]);
  };
  const setPicking = on => {
    picking = on;
    document.documentElement.classList.toggle('mp-picking', on);
    const b = bar.querySelector('[data-a="pick"]');
    b.textContent = `Pick: ${on ? 'on' : 'off'}`;
    b.classList.toggle('on', on);
    const m = on ? 'addEventListener' : 'removeEventListener';
    document[m]('mouseover', onOver, true);
    document[m]('mouseout', onOut, true);
    document[m]('click', onClick, true);
    if (!on) $$('.mp-hover').forEach(el => el.classList.remove('mp-hover'));
  };

  const build = async () => {
    const btn = bar.querySelector('[data-a="build"]');
    btn.disabled = true;
    setPicking(false);
    if (preview()) preview().remove();
    try {
      const data = await capture();
      render(data);
      setPreview(true);
      const counts = data.cats.filter(c => c.items.length).map(c => `${c.items.length} ${c.key}`).join(', ');
      status(`Ready: ${counts}. Pick mode: click hides, Shift+click adds a page break.`);
    } catch (err) {
      console.error(err);
      status(err.message || 'Build failed. See the console for details.');
    }
    btn.disabled = false;
  };

  const destroy = () => {
    setPicking(false);
    bar.remove(); style.remove();
    if (preview()) preview().remove();
    document.documentElement.classList.remove('mp-gray', 'mp-picking');
    delete window.__mp;
  };

  bar.addEventListener('click', e => {
    const a = e.target.dataset && e.target.dataset.a;
    if (a === 'build') build();
    if (a === 'preview') setPreview(preview() && preview().classList.contains('mp-off'));
    if (a === 'pick') setPicking(!picking);
    if (a === 'undo') { const last = history.pop(); if (last) { const [el, cls, had] = last; el.classList.toggle(cls, !had); } }
    if (a === 'gray') {
      const on = document.documentElement.classList.toggle('mp-gray');
      e.target.textContent = `Grayscale icons: ${on ? 'on' : 'off'}`;
      e.target.classList.toggle('on', on);
    }
    if (a === 'print') { setPicking(false); setTimeout(() => window.print(), 50); }
    if (a === 'close') destroy();
  });

  window.__mp = { destroy, build };

  // Extension entry point: wait for the daily puzzle to finish generating, build, then open the print dialog.
  const AUTO_PRINT = true; // set to false to stop at the preview instead
  (async () => {
    status('Waiting for today’s Murdle to finish loading…');
    for (let i = 0; i < 60; i++) {
      if (typeof window.research === 'function' && Array.isArray(window.names) && window.names.length) break;
      await sleep(500);
    }
    await build();
    if (AUTO_PRINT && preview()) {
      setPicking(false);
      await Promise.all($$('img', preview()).map(img => img.complete ? null : new Promise(r => { img.onload = img.onerror = r; })));
      setTimeout(() => window.print(), 300);
    }
  })();
})();
