// La page du rapport d'analyse (tools/analysis/report.mjs l'insère telle quelle, avec les données en JSON) : motifs sur
// toutes les parties, résultats, puis une carte par dirigeant avec ses courbes mois par mois. Texte en anglais (le
// propriétaire lit le rapport en anglais) ; les noms et les notes viennent des parties : toujours posés en textContent.
(() => {
  const P = JSON.parse(document.getElementById('payload').textContent);
  const PATHS = ['domination', 'reputation', 'legend', 'shadow'];
  const PATH_NAME = { domination: 'Sole master', reputation: 'Most respected', legend: 'Legendary', shadow: 'Ghost fleet' };
  const PATH_COLOR = { domination: 'var(--s-dom)', reputation: 'var(--s-rep)', legend: 'var(--s-leg)', shadow: 'var(--s-sha)' };
  const CO_COLOR = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c5)', 'var(--c6)'];
  const AREA_NAME = { role: 'Role', decisions: 'Decisions', opportunities: 'Opportunities' };
  const TIERS = ['prudent', 'ambitious', 'bold']; // (tools/analysis/checks.mjs TIERS)
  const paid = (p) => p.reward ?? (p.tries ? `${p.tries} places in attempts` : 'ships'); // reward : les parties d'avant le 2027-01-02
  const r1 = (v) => (v == null ? '—' : Math.round(v * 10) / 10);
  const yrs = (y) => `year ${r1(y)}`;

  // Un élément : h('div', { class: 'x' }, 'texte', autreElement). Les chaînes passent par des nœuds texte.
  function h(tag, attrs = {}, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'style') e.style.cssText = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v);
    }
    for (const k of kids.flat()) if (k != null && k !== false) e.append(k instanceof Node ? k : document.createTextNode(String(k)));
    return e;
  }
  const NS = 'http://www.w3.org/2000/svg';
  function s(tag, attrs = {}) {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v);
    return e;
  }
  const pill = (grade) => h('span', { class: `pill ${grade}` }, grade === 'good' ? '✓ good' : grade === 'weak' ? '! weak' : '✕ failing');
  const table = (head, rows, cls = '') => h('table', { class: cls }, h('thead', {}, h('tr', {}, head.map((x) => h('th', {}, x)))), h('tbody', {}, rows.map((r) => h('tr', {}, r.map((x) => h('td', {}, x))))));

  // ---------- Courbe : lignes, barres, repères, bandes ; réticule et infobulle ----------
  // opts : { series: [{ name, color, dash, pts: [[x, y]], bars }], x1, unit, marks: [{ x, color, label, glyph }],
  //          bands: [{ x0, x1, label }], tip: (i) => [lignes en plus] }
  function chart(opts) {
    const W = 560, H = 210, L = 44, R = 70, T = 10, B = 24;
    const all = opts.series.flatMap((sr) => sr.pts.map((p) => p[1])).filter((v) => v != null && isFinite(v));
    let y0 = Math.min(0, ...all), y1 = Math.max(1, ...all);
    if (opts.yMax) y1 = Math.max(y1, opts.yMax);
    y1 *= 1.06;
    const X = (x) => L + (x / opts.x1) * (W - L - R), Y = (v) => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': opts.title });
    // Grille et axes (discrets).
    const step = niceStep((y1 - y0) / 4);
    for (let v = Math.ceil(y0 / step) * step; v <= y1; v += step) {
      svg.append(s('line', { x1: L, x2: W - R, y1: Y(v), y2: Y(v), class: v === 0 ? 'axis' : 'grid' }));
      const t = s('text', { x: L - 6, y: Y(v) + 4, class: 'tick', 'text-anchor': 'end' }); t.textContent = fmt(v); svg.append(t);
    }
    for (let y = 0; y <= opts.x1; y += opts.x1 > 8 ? 2 : 1) {
      const t = s('text', { x: X(y), y: H - 6, class: 'tick', 'text-anchor': 'middle' }); t.textContent = `y${y}`; svg.append(t);
    }
    for (const b of opts.bands || []) {
      const r = s('rect', { x: X(b.x0), y: T, width: Math.max(2, X(b.x1) - X(b.x0)), height: H - T - B, class: 'band' });
      const ti = s('title'); ti.textContent = b.label; r.append(ti); svg.append(r);
    }
    // Barres (une par mois), puis lignes.
    for (const sr of opts.series.filter((x) => x.bars)) {
      const w = Math.max(1.5, ((W - L - R) / Math.max(1, sr.pts.length)) - 2);
      for (const [x, v] of sr.pts) if (v > 0) svg.append(s('rect', { x: X(x) - w / 2, y: Y(v), width: w, height: Math.max(1, Y(0) - Y(v)), rx: Math.min(2, w / 2), fill: sr.color, opacity: 0.85 }));
    }
    const ends = [];
    for (const sr of opts.series.filter((x) => !x.bars)) {
      const d = sr.pts.filter((p) => p[1] != null).map((p, i) => `${i ? 'L' : 'M'}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join('');
      if (!d) continue;
      svg.append(s('path', { d, fill: 'none', stroke: sr.color, 'stroke-width': 2, 'stroke-dasharray': sr.dash ? '5 4' : null, 'stroke-linejoin': 'round' }));
      const last = sr.pts.filter((p) => p[1] != null).at(-1);
      ends.push({ y: Y(last[1]), name: sr.name, color: sr.color });
    }
    // Noms au bout des lignes (écartés pour ne pas se chevaucher).
    ends.sort((a, b) => a.y - b.y);
    for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 12) ends[i].y = ends[i - 1].y + 12;
    for (const e of ends) { const t = s('text', { x: W - R + 6, y: e.y + 4, class: 'endlabel' }); t.textContent = e.name; svg.append(t); }
    for (const m of opts.marks || []) {
      const g = s('text', { x: X(m.x), y: H - B - 3, class: 'mark', fill: m.color || 'currentColor', 'text-anchor': 'middle' });
      g.textContent = m.glyph || '▲';
      const ti = s('title'); ti.textContent = m.label; g.append(ti); svg.append(g);
    }
    // Réticule : la ligne verticale suit le pointeur et s'accroche au mois le plus proche.
    const box = h('div', { class: 'chartbox' }), tip = h('div', { class: 'tip', hidden: true });
    const hair = s('line', { y1: T, y2: H - B, class: 'hair', visibility: 'hidden' });
    svg.append(hair);
    const xs = opts.series[0].pts.map((p) => p[0]);
    const hit = s('rect', { x: L, y: T, width: W - L - R, height: H - T - B, fill: 'transparent', tabindex: 0 });
    const show = (i) => {
      if (i < 0) { hair.setAttribute('visibility', 'hidden'); tip.hidden = true; return; }
      hair.setAttribute('x1', X(xs[i])); hair.setAttribute('x2', X(xs[i])); hair.setAttribute('visibility', 'visible');
      tip.replaceChildren(h('div', { class: 'tiphead' }, yrs(xs[i])),
        ...opts.series.map((sr) => h('div', { class: 'tiprow' }, h('span', { class: 'key', style: `border-top-color:${sr.color}` }), h('b', {}, fmt(sr.pts[i]?.[1])), ' ', sr.name)),
        ...(opts.tip?.(i) || []).map((x) => h('div', { class: 'tipnote' }, x)));
      tip.hidden = false;
      const px = (X(xs[i]) / W) * box.clientWidth;
      tip.style.left = `${Math.min(px + 12, box.clientWidth - 230)}px`;
    };
    let cur = -1;
    hit.addEventListener('pointermove', (ev) => {
      const r = svg.getBoundingClientRect(), x = ((ev.clientX - r.left) / r.width) * W;
      let best = 0;
      xs.forEach((v, i) => { if (Math.abs(X(v) - x) < Math.abs(X(xs[best]) - x)) best = i; });
      show((cur = best));
    });
    hit.addEventListener('pointerleave', () => show((cur = -1)));
    hit.addEventListener('focus', () => show((cur = xs.length - 1)));
    hit.addEventListener('blur', () => show((cur = -1)));
    hit.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowLeft') show((cur = Math.max(0, cur - 1)));
      if (ev.key === 'ArrowRight') show((cur = Math.min(xs.length - 1, cur + 1)));
    });
    svg.append(hit);
    const legend = h('div', { class: 'legend' }, opts.series.map((sr) => h('span', {}, h('span', { class: sr.bars ? 'lkey bar' : sr.dash ? 'lkey dash' : 'lkey', style: `--k:${sr.color}` }), sr.name)));
    box.append(svg, tip);
    return h('figure', { class: 'fig' }, h('figcaption', {}, opts.title, opts.unit ? h('span', { class: 'unit' }, ` (${opts.unit})`) : null), legend, box);
  }
  function niceStep(raw) {
    const p = Math.pow(10, Math.floor(Math.log10(Math.max(raw, 1e-9)))), n = raw / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
  }
  function fmt(v) {
    if (v == null || !isFinite(v)) return '—';
    const a = Math.abs(v);
    return a >= 1000 ? `${Math.round(v / 100) / 10}k` : a >= 100 ? `${Math.round(v)}` : `${Math.round(v * 10) / 10}`;
  }

  // ---------- Les sections ----------
  const root = document.getElementById('root');
  const runs = P.runs;

  function header() {
    const r = runs[0];
    root.append(h('header', {},
      h('h1', {}, 'How the computer leaders played'),
      h('p', { class: 'sub' }, runs.map((x) => `${x.label}: ${x.meta.version || '?'}${x.meta.commit ? ` (${x.meta.commit})` : ''}, ${x.games.length} games`).join(' · '),
        ` · up to ${r.meta.years ?? '?'} years · ${r.meta.date || ''}`),
      h('p', { class: 'help' }, 'Each leader gets three grades: role (does it play its plan), decisions (money and fleet), opportunities (what it let pass). ',
        'A grade is failing with one serious signal or three signals, weak with one. Every signal names the game, the date and the numbers behind it. ',
        'Signals are fixed checks with tool thresholds (tools/analysis/checks.mjs), not game rules.')));
  }

  function compare() {
    if (runs.length < 2) return;
    const [A, B] = runs, codes = [...new Set([...A.patterns, ...B.patterns].map((p) => p.code))];
    const row = (run, code) => run.patterns.find((p) => p.code === code);
    const winsOf = (run) => { const w = {}; for (const g of run.games) for (const x of g.data.meta.wins) w[x.kind] = (w[x.kind] || 0) + 1; return w; };
    const wa = winsOf(A), wb = winsOf(B);
    const firstWin = (run) => { const ys = run.games.map((g) => g.data.meta.wins[0]?.y).filter((y) => y != null).sort((a, b) => a - b); return ys.length ? r1(ys[Math.floor(ys.length / 2)]) : '—'; };
    root.append(h('section', {}, h('h2', {}, `Two versions side by side: ${A.label} vs ${B.label}`),
      table(['', A.label, B.label], [
        ...PATHS.map((k) => [`Wins: ${PATH_NAME[k]}`, wa[k] || 0, wb[k] || 0]),
        ['Games with no winner', A.games.filter((g) => !g.data.meta.wins.length).length, B.games.filter((g) => !g.data.meta.wins.length).length],
        ['Median first win (year)', firstWin(A), firstWin(B)],
        ...codes.map((c) => [`Signal: ${(row(A, c) || row(B, c)).title}`, `${row(A, c)?.leaders || 0} leaders`, `${row(B, c)?.leaders || 0} leaders`]),
      ], 'cmp')));
  }

  function patterns(run) {
    const sec = h('section', {}, h('h2', {}, runs.length > 1 ? `Patterns across games (${run.label})` : 'Patterns across games'));
    if (!run.patterns.length) { sec.append(h('p', {}, 'No signal fired.')); root.append(sec); return; }
    const n = run.games.reduce((a, g) => a + Object.keys(g.analysis).length, 0);
    sec.append(h('p', { class: 'help' }, `${n} leaders in ${run.games.length} games. Most frequent first; open a line for every case.`));
    for (const p of run.patterns) {
      sec.append(h('details', { class: 'pattern' },
        h('summary', {}, h('span', { class: `area ${p.area}` }, AREA_NAME[p.area]), h('b', {}, p.title),
          ` · ${p.leaders} of ${n} leaders, ${p.games} of ${run.games.length} games${p.high ? `, ${p.high} serious` : ''} · by starting plan: `,
          Object.entries(p.byPlan).map(([k, v]) => `${PATH_NAME[k] || k} ${v}`).join(', ')),
        h('ul', {}, p.cases.map((c) => h('li', {}, h('a', { href: `#g${run.label}-${c.seed}-${c.cid}` }, `seed ${c.seed}, ${c.who}`), ': ', c.facts)))));
    }
    root.append(sec);
  }

  function results(run) {
    const rows = run.games.map((g) => {
      const M = g.data.meta, w = M.wins[0];
      return [h('a', { href: `#g${run.label}-${M.seed}` }, `seed ${M.seed}`), w ? `${w.winner} · ${PATH_NAME[w.kind] || w.kind} · year ${r1(w.y)}` : 'no winner',
        h('div', { class: 'leaders' }, M.companies.filter((c) => c.brain).map((c) => {
          const a = g.analysis[c.id];
          return h('div', {}, h('a', { href: `#g${run.label}-${M.seed}-${c.id}` }, c.who), ` ${PATH_NAME[c.plan0] || c.plan0 || '—'}${c.plan !== c.plan0 ? ` → ${PATH_NAME[c.plan] || c.plan}` : ''}${c.out ? ` · ${c.out}` : ''} `,
            a ? Object.values(a.grades).map(pill) : null);
        }))];
    });
    root.append(h('section', {}, h('h2', {}, 'Results'), table(['Game', 'Winner', 'Leaders (start plan → end plan, grades: role, decisions, opportunities)'], rows, 'results')));
  }

  function game(run, g) {
    const M = g.data.meta, D = g.data, x1 = Math.max(1, Math.ceil(M.end));
    const sec = h('section', { id: `g${run.label}-${M.seed}`, class: 'game' }, h('h2', {}, `${runs.length > 1 ? `${run.label} · ` : ''}Game seed ${M.seed}`,
      h('span', { class: 'sub' }, ` · ${M.wins.length ? M.wins.map((w) => `${w.winner} wins ${PATH_NAME[w.kind]} at year ${r1(w.y)}`).join('; ') : `no winner in ${r1(M.end)} years`}`)));
    const name = (id) => M.companies.find((c) => c.id === Number(id))?.name ?? `#${id}`;
    // Valeur nette de toutes les compagnies.
    sec.append(chart({ title: 'Net worth of every company', unit: 'M$', x1,
      series: M.companies.map((c, i) => ({ name: c.name, color: CO_COLOR[i % CO_COLOR.length], pts: (D.months[c.id] || []).map((m) => [m.y, m.worth]) })).filter((x) => x.pts.length),
      marks: D.plans.map((p) => ({ x: p.y, label: `${name(p.cid)}: ${p.from} → ${p.to}`, glyph: '◆' })) }));
    for (const c of M.companies.filter((x) => x.brain)) sec.append(card(run, g, c, x1, name));
    return sec;
  }

  function card(run, g, c, x1, name) {
    const D = g.data, months = D.months[c.id] || [], a = g.analysis[c.id] || { flags: [], grades: {} };
    const el = h('article', { class: 'card', id: `g${run.label}-${g.data.meta.seed}-${c.id}` });
    const turns = D.plans.filter((p) => p.cid === c.id);
    el.append(h('h3', {}, c.who, c.nick ? h('span', { class: 'nick' }, ` « ${c.nick} »`) : null),
      h('p', { class: 'sub' }, `${c.name} · home ${c.home} · plan ${PATH_NAME[c.plan0] || c.plan0 || '—'}`,
        turns.map((p) => ` → ${PATH_NAME[p.to] || p.to} (year ${r1(p.y)})`).join(''), c.out ? ` · ${c.out}` : '',
        D.meta.wins.some((w) => w.winner === c.name) ? ' · WON' : ''));
    // Notes et signaux.
    el.append(h('div', { class: 'grades' }, ['role', 'decisions', 'opportunities'].map((k) => h('div', { class: 'grade' }, h('div', {}, AREA_NAME[k], ' ', pill(a.grades[k] || 'good')),
      h('ul', {}, a.flags.filter((f) => f.area === k).map((f) => h('li', { class: f.high ? 'high' : '' }, h('b', {}, f.title), ': ', f.facts)))))));
    // Où le plan bloque, mois après mois (les mois qui se suivent sur le même pas, regroupés).
    const spans = [];
    for (const m of months) {
      const key = `${m.plan}|${m.stuck?.step || '—'}`, last = spans.at(-1);
      if (last && last.key === key) { last.y1 = m.y; last.why = m.stuck?.why; } else spans.push({ key, plan: m.plan, step: m.stuck?.step || '—', why: m.stuck?.why, y0: m.y, y1: m.y });
    }
    el.append(h('details', { class: 'ladder', open: true }, h('summary', {}, 'Where the plan is stuck (first step not cleared, month by month)'),
      h('ol', {}, spans.map((x) => h('li', {}, h('span', { class: 'yr' }, `${r1(x.y0)}–${r1(x.y1)}`), ` ${PATH_NAME[x.plan] || x.plan || '—'}: `, h('b', {}, x.step), x.why ? ` (${x.why})` : '')))));
    // Les quatre courbes.
    const bought = D.ships.filter((x) => x.cid === c.id && x.how !== 'start');
    const gone = D.ships.filter((x) => x.cid === c.id && x.t1 != null);
    const threats = D.threats.filter((e) => e.type === 'countdown' && e.by !== c.id);
    const grid = h('div', { class: 'grid' });
    grid.append(chart({ title: 'Ships and the shareholders\' limit', unit: 'ships', x1,
      series: [{ name: 'ships', color: 'var(--c1)', pts: months.map((m) => [m.y, m.ships]) },
        { name: 'with orders', color: 'var(--c3)', pts: months.map((m) => [m.y, m.ships + (m.orders || 0)]) },
        { name: 'pact limit', color: 'var(--ink2)', dash: true, pts: months.map((m) => [m.y, m.pact]) }],
      marks: [...bought.map((x) => ({ x: x.t0, glyph: '▲', color: 'var(--good)', label: `+ ${x.type} (${x.how}${x.why ? `, ${x.why}` : ''}) ${x.price} M$` })),
        ...gone.map((x) => ({ x: x.t1, glyph: '▼', color: 'var(--bad)', label: `− ${x.type} (${x.left || 'gone'})` }))] }));
    grid.append(chart({ title: 'Cash, debt and credit limit', unit: 'M$', x1,
      series: [{ name: 'cash', color: 'var(--c1)', pts: months.map((m) => [m.y, m.cash]) },
        { name: 'debt', color: 'var(--bad)', pts: months.map((m) => [m.y, m.debt]) },
        { name: 'credit limit', color: 'var(--ink2)', dash: true, pts: months.map((m) => [m.y, m.limit]) }],
      tip: (i) => [`net worth ${fmt(months[i]?.worth)} M$ · result ${fmt(months[i]?.result)} M$ · days over limit ${months[i]?.overDays ?? 0}`] }));
    grid.append(chart({ title: 'Closeness to each victory (before any countdown)', unit: '%', x1, yMax: 100,
      series: PATHS.filter((k) => months.some((m) => m.early?.[k] != null)).map((k) => ({ name: PATH_NAME[k], color: PATH_COLOR[k], pts: months.map((m) => [m.y, m.early?.[k] ?? null]) })),
      bands: threats.map((e) => ({ x0: e.t0, x1: e.t1 ?? D.meta.end, label: `${name(e.by)} countdown (${e.path}) · answer: ${e.reactions?.[c.id] ? `${e.reactions[c.id].how} at year ${r1(e.reactions[c.id].y)}` : 'none'}` })),
      marks: turns.map((p) => ({ x: p.y, glyph: '◆', label: `plan ${p.from} → ${p.to}` })),
      tip: (i) => [`plan ${months[i]?.plan} · medal progress ${PATHS.map((k) => `${k.slice(0, 3)} ${months[i]?.medal?.[k] ?? '—'}`).join(' ')}`, `stuck: ${months[i]?.stuck?.step || '—'} ${months[i]?.stuck?.why ? `(${months[i].stuck.why})` : ''}`] }));
    grid.append(chart({ title: 'Plan savings and plan spending', unit: 'M$', x1,
      series: [{ name: 'savings', color: 'var(--c3)', pts: months.map((m) => [m.y, m.purse]) },
        { name: 'spent', color: 'var(--c7)', bars: true, pts: months.map((m) => [m.y, Object.values(m.spent || {}).reduce((s, v) => s + v, 0)]) }],
      tip: (i) => {
        const m = months[i] || {};
        return [`spent: ${Object.entries(m.spent || {}).map(([k, v]) => `${k} ${fmt(v)}`).join(', ') || 'nothing'}`,
          `into savings ${fmt(m.purseIn)}${m.purseWhy ? ` (${m.purseWhy})` : ''}`,
          `plan trips ${m.planTrips || 0} (cost ${fmt(m.planCost)}) · refused ${m.refused || 0}${Object.keys(m.refusedWhy || {}).length ? `: ${Object.entries(m.refusedWhy).map(([k, v]) => `${k} ${v}`).join(', ')}` : ''}`];
      } }));
    el.append(grid);
    // Les tableaux.
    const pacts = D.pacts.filter((p) => p.cid === c.id);
    el.append(h('details', {}, h('summary', {}, `Shareholders' promises (${pacts.filter((p) => p.verdict?.grade === 'kept').length} kept of ${pacts.filter((p) => p.verdict).length})`),
      table(['Meeting', 'Last year\'s promise', 'Verdict', 'Have / need', 'New promise', 'Ship limit', 'Buy attempts', 'Bank ceiling'], pacts.map((p) => [
        p.year, p.verdict ? `${p.verdict.kind} ${TIERS[p.verdict.tier] ?? p.verdict.tier} (${paid(p.verdict)})` : '—', p.verdict ? p.verdict.grade : '—',
        p.verdict ? `${fmt(p.verdict.have)} / ${fmt(p.verdict.need)}${p.verdict.money ? ' M$' : ''}` : '—',
        p.promise ? `${p.promise.kind} ${TIERS[p.promise.tier] ?? p.promise.tier} (${paid(p.promise)})` : 'none', p.limit ?? '—', p.buys, `${p.bank} %`]))));
    el.append(h('details', {}, h('summary', {}, `Ships bought and how they paid (${bought.length})`),
      table(['Type', 'How', 'Why', 'Year in', 'Year out', 'Price M$', 'Expected M$/y', 'Got M$/y', 'Total M$'], D.ships.filter((x) => x.cid === c.id).map((x) => [
        x.type, x.how, x.why || '', r1(x.t0), x.t1 != null ? `${r1(x.t1)} (${x.sale || x.left})` : '', x.price || '', x.expected ?? '', x.perYear ?? '', x.result]))));
    const moves = [...D.bids, ...D.breaks].filter((b) => b.by === c.id || b.target === c.id);
    if (moves.length) el.append(h('details', {}, h('summary', {}, `Offers and claims (${moves.length})`),
      table(['Kind', 'By → target', 'Year', 'Price M$', 'Odds', 'Fate', 'Why / net cash vs need'], moves.map((b) => [
        b.kind, `${name(b.by)} → ${name(b.target)}`, r1(b.t), b.price, b.odds != null ? `${b.odds} %` : '', b.fate, b.fate === 'failed' ? `${b.why || ''} (${b.cash} of ${b.need} M$)` : '']))));
    const opps = D.opps.filter((o) => o.reach?.includes(c.id));
    const sum = (kind) => { const o = opps.filter((x) => x.kind === kind); return o.length ? `${o.filter((x) => (kind === 'tender' ? x.by?.[c.id] > 0 : x.taken === c.id)).length} taken of ${o.length} in reach` : null; };
    el.append(h('details', {}, h('summary', {}, 'Opportunities in reach'),
      h('ul', {}, [['Golden deals', sum('golden')], ['Aid calls', sum('aid')], ['City tenders', sum('tender')], ['Rival buyable', sum('buyable')], ['Rival breakable', sum('breakable')]]
        .filter(([, v]) => v).map(([k, v]) => h('li', {}, `${k}: ${v}`))),
      h('p', {}, `Boat shows: ${D.salons.map((x) => `${x.year} ${x.entries?.[c.id] ?? 0}`).join(', ') || 'none'}`),
      h('p', {}, `Rival countdowns: ${threats.map((e) => `${name(e.by)} ${e.path} year ${r1(e.t0)} → ${e.reactions?.[c.id] ? `${e.reactions[c.id].how} after ${Math.round((e.reactions[c.id].y - e.t0) * 365)} days` : 'no answer'}`).join('; ') || 'none'}`)));
    const notes = D.events.filter((e) => e.cid === c.id);
    el.append(h('details', {}, h('summary', {}, `What it said it did (${notes.length} notes)`),
      h('ol', { class: 'notes' }, notes.map((e) => h('li', {}, h('span', { class: 'yr' }, r1(e.y)), ` [${e.k}] `, e.text)))));
    el.append(h('details', {}, h('summary', {}, 'Numbers, month by month'),
      table(['Year', 'Plan', 'Ships', 'Limit', 'Cash', 'Debt', 'Credit', 'Worth', 'Savings', 'Spent', 'Refused', ...PATHS.map((k) => PATH_NAME[k]), 'Trust', 'Virtue', 'Deeds', 'Records'],
        months.map((m) => [r1(m.y), m.plan || '', m.ships, m.pact ?? '', m.cash, m.debt, m.limit, m.worth, m.purse ?? '', fmt(Object.values(m.spent || {}).reduce((s2, v) => s2 + v, 0)), m.refused,
          ...PATHS.map((k) => m.early?.[k] ?? ''), m.trust, m.virtue, m.deeds, m.records]), 'num')));
    return el;
  }

  header();
  compare();
  for (const run of runs) { patterns(run); results(run); }
  // Les parties : un onglet par graine.
  const tabs = h('nav', { class: 'tabs' }), holder = h('div', {});
  const games = runs.flatMap((run) => run.games.map((g) => ({ run, g })));
  const open = (i) => {
    holder.replaceChildren(game(games[i].run, games[i].g));
    [...tabs.children].forEach((b, j) => b.setAttribute('aria-selected', String(i === j)));
  };
  games.forEach(({ run, g }, i) => tabs.append(h('button', { onclick: () => open(i) }, `${runs.length > 1 ? `${run.label} · ` : ''}seed ${g.data.meta.seed}`)));
  root.append(h('section', {}, h('h2', {}, 'Games'), tabs, holder));
  if (games.length) open(0);
  // Un lien vers une partie (#g<run>-<graine>[-<compagnie>]) ouvre son onglet puis défile jusqu'à la carte.
  const follow = () => {
    const m = /^#g(.+?)-(\d+)(?:-(\d+))?$/.exec(location.hash);
    if (!m) return;
    const i = games.findIndex(({ run, g }) => run.label === m[1] && String(g.data.meta.seed) === m[2]);
    if (i >= 0) { open(i); document.getElementById(location.hash.slice(1))?.scrollIntoView(); }
  };
  window.addEventListener('hashchange', follow);
  follow();
})();
