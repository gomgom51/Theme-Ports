// La valeur nette de chaque compagnie depuis le début (page 🚩, ui/rivals.js), lue par un racheteur : la mer monte à la taille qui
// se rachète (votre valeur ÷ TAKEOVER.size). Une compagnie sous l'eau est assez petite pour vous ; un front d'orage, comme sur une
// carte météo, seulement quand une rivale en approche, dit la taille qui permet de vous racheter. Chacun porte son nom, là où
// aucune ligne ne passe (le choix du propriétaire, 2027-01-01 : pas de tirets, qui se lisent mal). Une compagnie sortie s'arrête le jour de sa sortie.
import * as TK from '../sim/takeover.js';
import { netWorth } from '../sim/core.js';
import { dateOf, yearOf } from '../sim/util.js';
import { h, money, date } from './dom.js';
import { logoBadge } from './logos.js';
import { animationsOn } from './motion.js';

const W = 660, H = 250, PAD = { l: 58, r: 186, t: 12, b: 24 }, DAY = 24;
const svg = (n, a = {}, kids = []) => { const e = document.createElementNS('http://www.w3.org/2000/svg', n); for (const k in a) if (a[k] != null) e.setAttribute(k, a[k]); e.append(...kids); return e; };
const path = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
// Un pas rond (1, 2, 2,5 ou 5 fois une puissance de dix) qui donne trois à cinq lignes.
const roundStep = (span) => { const p = 10 ** Math.floor(Math.log10(span / 3)); return [1, 2, 2.5, 5, 10].map((k) => k * p).find((s) => span / s <= 4.5); };
// Les jours où une année commence ; la première année, chaque trimestre.
function dates(t0, t1) {
  const out = [], short = t1 - t0 < 400 * DAY; let last = null;
  for (let t = Math.ceil(t0 / DAY) * DAY; t <= t1; t += DAY) { const d = dateOf(t), m = d.getUTCMonth(); if (d.getUTCDate() === 1 && (short ? m % 3 === 0 : m === 0) && last !== m + d.getUTCFullYear() * 12) { out.push([t, short && m ? date(t) : String(yearOf(t))]); last = m + d.getUTCFullYear() * 12; } }
  return out;
}
// La hauteur d'une ligne en x, ou null hors de la ligne.
const along = (pts) => (x) => { let i = 1; while (i < pts.length - 1 && pts[i][0] < x) i++; const a = pts[i - 1], b = pts[i]; return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0] || 1))); };
const bolt = (x, y) => `M${(x + 3).toFixed(1)} ${y.toFixed(1)}l-8 14h6l-5 15 14 -19h-7l6 -10z`;
// Où écrire ce que dit une zone : dans la mer, ou au-dessus des nuages, le plus loin de toutes les lignes ; null s'il n'y a pas la place.
function clearSpot({ line, side, text }, drawn, right) {
  const half = text.length * 3.2 + 2, yAt = (pts, x) => { let i = 1; while (i < pts.length - 1 && pts[i][0] < x) i++; const a = pts[i - 1], b = pts[i]; return x < pts[0][0] - 1 || x > pts.at(-1)[0] + 1 ? null : a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0] || 1))); };
  let best = null;
  for (let x = PAD.l + half + 4; x <= right - half - 6; x += 8) {
    const xs = [-1, -0.5, 0, 0.5, 1].map((q) => x + q * half), edge = xs.map((q) => yAt(line, q)), from = side > 0 ? Math.max(...edge) + 14 : PAD.t + 9, to = side > 0 ? H - PAD.b - 5 : Math.min(...edge) - 31;
    for (let y = from; y <= to; y += 3) {
      const gapTo = Math.min(...drawn.flatMap((pts) => xs.map((q) => { const v = yAt(pts, q); return v == null ? 99 : Math.abs(v - (y - 4)); }))), near = side > 0 ? y - from : to - y, score = Math.min(gapTo, 20) - near * 0.12;
      if (gapTo >= 9 && (!best || score > best[2])) best = [x, y, score];
    }
  }
  return best;
}
let aim = null; // la date sous la souris, gardée quand le panneau se redessine
/** hunted : une rivale approche de la taille qui vous rachète ; plain : les lignes seules, sans mer ni orage (écran de fin). */
export function worthChart(state, me, { hunted = false, plain = false } = {}) {
  const k = TK.TAKEOVER.size, reach = !plain && !TK.outOfTakeovers(me), now = state.t;
  const lines = state.companies.map((c) => {
    let pts = c.history.map((p) => [p.t, p.nw]); const out = c.absorbed?.t ?? null, dead = c.bankrupt || !!c.absorbed;
    if (out != null) pts = pts.filter((p) => p[0] <= out);
    else if (dead) while (pts.length > 2 && pts.at(-1)[1] === pts.at(-2)[1]) pts.pop();
    if (!dead) pts.push([now, netWorth(state, c.id)]);
    return { c, pts, dead, mine: c === me };
  }).filter((l) => l.pts.length > 1);
  const own = lines.find((l) => l.mine) || (plain ? [...lines].sort((a, b) => b.pts.length - a.pts.length)[0] : null);
  if (!own || own.pts.at(-1)[0] <= own.pts[0][0]) return null;
  // Votre taille compte votre trésor de guerre d'aujourd'hui (sim/takeover.js sizeRatio) ; son passé n'est pas gardé.
  const size = own.pts.map(([t, v], i) => [t, v + (i === own.pts.length - 1 ? TK.chestOf(me) : 0)]);
  const t0 = Math.min(...lines.map((l) => l.pts[0][0])), t1 = now, all = lines.flatMap((l) => l.pts.map((p) => p[1]));
  const low = Math.min(0, ...all), high = Math.max(...all, hunted ? own.pts.at(-1)[1] * k : 0, 1e6) * 1.05;
  const X = (t) => PAD.l + ((t - t0) / (t1 - t0)) * (W - PAD.l - PAD.r), Y = (v) => H - PAD.b - ((v - low) / (high - low)) * (H - PAD.t - PAD.b), at = (pts, f = 1) => pts.map(([t, v]) => [X(t), Y(Math.max(low, v * f))]);
  const g = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'worth-svg' }), right = W - PAD.r, step = roundStep(high - low);
  const free = []; // les légendes à poser une fois les lignes connues
  if (reach) { // la mer : plus profonde vers le bas, ses vaguelettes qui dérivent, l'écume de sa surface et ses éclats
    const top = at(size.map(([t, v]) => [t, Math.max(0, v)]), 1 / k), d = path(top), waves = [];
    for (let y = PAD.t + 6, r = 0; y < Y(0); y += 10, r++) for (let x = PAD.l - 40 + ((r * 17) % 40); x < right; x += 40) waves.push(`M${x} ${y}q3.5 -3.5 7 0t7 0`);
    g.append(svg('linearGradient', { id: 'worth-deep', gradientUnits: 'userSpaceOnUse', x1: 0, x2: 0, y1: Math.min(...top.map((p) => p[1])), y2: Y(0) }, [svg('stop', { offset: 0, class: 'shoal' }), svg('stop', { offset: 1, class: 'deep' })]),
      svg('clipPath', { id: 'worth-sea' }, [svg('path', { d: `${d}L${right} ${Y(0)}L${PAD.l} ${Y(0)}Z` })]),
      svg('g', { 'clip-path': 'url(#worth-sea)' }, [svg('rect', { x: PAD.l, y: PAD.t, width: right - PAD.l, height: Y(0) - PAD.t, fill: 'url(#worth-deep)' }), svg('path', { d: waves.join(''), class: 'wave' }),
        ...[11, 7].map((w) => svg('path', { d, class: 'lap', 'stroke-width': w }))]),
      svg('path', { d, class: 'foam' }), svg('path', { d, class: 'glint' }));
    free.push({ line: top, side: 1, text: 'assez petite pour vous', cls: 'sea' });
  }
  for (let v = Math.ceil(low / step) * step; v <= high; v += step) {
    const t = svg('text', { x: PAD.l - 7, y: Y(v) + 4, 'text-anchor': 'end', class: 'axis' }); t.textContent = money(v);
    g.append(svg('line', { x1: PAD.l, x2: right, y1: Y(v), y2: Y(v), class: Math.abs(v) < 1 ? 'zero' : 'grid' }), t);
  }
  for (const [t, text] of dates(t0, t1)) {
    if (X(t) > right - 14) continue;
    const e = svg('text', { x: X(t), y: H - 7, 'text-anchor': 'middle', class: 'axis' }); e.textContent = text;
    g.append(svg('line', { x1: X(t), x2: X(t), y1: H - PAD.b, y2: H - PAD.b + 4, class: 'zero' }), e);
  }
  if (hunted) { // le front d'orage, en trois couches (choix du propriétaire, 2027-01-01) : le trait, un rang de nuages sombres, un rang clair ; les éclairs tombent vers vous
    const top = at(own.pts, k).map(([x, y]) => [x, Math.max(PAD.t, y)]), d = path(top), yAt = along(top), puff = (row, x, n) => { const q = (v) => { const z = Math.sin(n * 12.9898 + row * 78.233 + v) * 43758.5453; return z - Math.floor(z); }; return svg('circle', { cx: (x + q(1) * 8).toFixed(1), cy: (yAt(x) - row * 11 - 1 - q(2) * 4).toFixed(1), r: (9 + q(3) * 5).toFixed(1), class: `puff p${row}` }); };
    const rows = [1, 0].flatMap((row) => Array.from({ length: Math.ceil((right - PAD.l) / 13) + 1 }, (_, n) => puff(row, PAD.l + n * 13, n)));
    g.append(svg('clipPath', { id: 'worth-sky' }, [svg('path', { d: `${d}L${right} ${PAD.t - 11}L${PAD.l} ${PAD.t - 11}Z` })]),
      svg('g', { 'clip-path': 'url(#worth-sky)' }, [...rows, svg('rect', { x: PAD.l, y: 0, width: right - PAD.l, height: H, class: 'flash' })]), svg('path', { d, class: 'front' }));
    const ownAt = along(at(own.pts));
    for (let x = PAD.l + 62, n = 0; x < right - 16; x += 92, n++) if (ownAt(x) - yAt(x) > 36) g.append(svg('path', { d: bolt(x, yAt(x)), class: 'bolt', style: `--turn:${(n * 1.7) % 5}s` }));
    free.push({ line: top, side: -1, text: 'assez grande pour vous racheter', cls: 'sky' });
  }
  for (const l of [...lines].sort((a, b) => a.mine - b.mine)) { const d = path(at(l.pts)); g.append(svg('path', { d, class: 'halo' }), svg('path', { d, class: l.mine ? 'line mine' : 'line', stroke: l.c.color })); }
  const drawn = lines.map((l) => at(l.pts)); let keyed = [];
  for (const f of free) { const spot = clearSpot(f, drawn, right); if (!spot) { keyed.push(f); continue; } const e = svg('text', { x: spot[0], y: spot[1], 'text-anchor': 'middle', class: `says ${f.cls}` }); e.textContent = f.text; g.append(e); }
  // Au bout de chaque ligne : la compagnie et sa valeur, écartées l'une de l'autre et reliées à leur point.
  const box = h('div.worth-chart', [g]), px = (x) => `${(x / W) * 100}%`, py = (y) => `${(y / H) * 100}%`;
  const ends = lines.filter((l) => !l.dead).map((l) => ({ l, y0: Y(l.pts.at(-1)[1]), y: Y(l.pts.at(-1)[1]) })).sort((a, b) => a.y0 - b.y0), gap = 31;
  ends.forEach((e, i) => { e.y = Math.max(e.y, 18, i ? ends[i - 1].y + gap : 0); });
  for (let i = ends.length - 1, max = H - 17; i >= 0; i--, max = ends[i + 1].y - gap) ends[i].y = Math.min(ends[i].y, max);
  for (const { l, y0, y } of ends) {
    g.append(svg('path', { d: `M${right} ${y0.toFixed(1)}L${right + 14} ${y.toFixed(1)}`, class: 'lead' }), svg('circle', { cx: right, cy: y0, r: l.mine ? 5 : 4, fill: l.c.color, class: 'dot' }));
    box.append(h('div.worth-end', { class: l.mine ? 'mine' : null, style: { left: px(right + 15), top: py(y) } }, [h('span.badge-wrap', { html: logoBadge(l.c.logo, l.c.color, 24) }), h('span', [h('b', money(l.pts.at(-1)[1])), h('span', { 'data-no-tr': '' }, l.c.name)])]));
  }
  for (const l of lines.filter((x) => x.dead)) { // sortie : son emblème, et le drapeau de qui l'a prise
    const [t, v] = l.pts.at(-1), by = state.companies[l.c.absorbed?.by];
    box.append(h('div.worth-gone', { style: { left: px(X(t)), top: py(Y(v)), '--by': by?.color || '#777' }, title: l.c.name }, [h('span.badge-wrap', { html: logoBadge(l.c.logo, l.c.color, 20) }), by ? h('i') : null]));
  }
  // Sous la souris : la date la plus proche, et ce que valait chacune ce jour-là.
  const rule = svg('line', { y1: PAD.t, y2: H - PAD.b, class: 'aim' }), tip = h('div.worth-tip', { hidden: true }); g.append(rule);
  const show = () => {
    const on = aim != null && aim >= t0; rule.style.display = on ? '' : 'none'; tip.hidden = !on; if (!on) return;
    const near = own.pts.reduce((a, p) => (Math.abs(p[0] - aim) < Math.abs(a[0] - aim) ? p : a))[0], x = X(near);
    rule.setAttribute('x1', x); rule.setAttribute('x2', x);
    const rows = lines.map((l) => ({ l, v: l.pts.find((p) => p[0] === near)?.[1] })).filter((r) => r.v != null).sort((a, b) => b.v - a.v);
    tip.replaceChildren(h('div.small', date(near, true)), ...rows.map((r) => h('div.worth-row', [h('i', { style: { background: r.l.c.color } }), h('b', money(r.v)), h('span', { 'data-no-tr': '' }, r.l.c.name)])));
    tip.style.left = px(x); tip.classList.toggle('left', x > (PAD.l + right) / 2);
  };
  box.append(tip);
  g.addEventListener('pointermove', (e) => { const r = g.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W; aim = x < PAD.l || x > right ? null : t0 + ((x - PAD.l) / (right - PAD.l)) * (t1 - t0); show(); });
  g.addEventListener('pointerleave', () => { aim = null; show(); });
  show();
  const phase = -(performance.now() / 1000) % 60; g.style.setProperty('--phase', `${phase.toFixed(2)}s`); // le panneau se redessine : le mouvement continue où il en était
  if (animationsOn()) g.classList.add('alive');
  return h('div', [h('div.race-top', [h('h3', 'Valeur nette'), h('span.worth-key', keyed.map((f) => h('span', [h(`i.${f.cls}`), h('span', f.text)])))]), box]);
}
