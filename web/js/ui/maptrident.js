// Le défi de l'été sur la carte (sim/trident/, doc 19 ; choix du propriétaire, 2026-12-26 : « B », les jeux qui se jouent quelque
// part se voient sur la carte, la fenêtre garde les règles et le classement). Tant que le défi court :
//   dix drapeaux : le fanion de chaque compagnie sur son port, le vôtre un peu plus grand ;
//   la caisse : une croix sur les ports déjà fouillés ; une caisse « ? » sur les ports possibles quand il en reste peu (FEW), ou
//     plus tôt par le bouton de la fenêtre (ui.crateShown) ;
//   le grenier : un sac sur les trois ports, plein comme le grenier ;
//   le tour du monde : une coche sur le pavillon des pays que votre navire a faits ;
//   les deux villes : une urne et ses voix, dorée pour la ville qui mène ;
//   le grand ouvrage : une roue dentée et ses points sur les pièces à prendre, le chantier rempli comme il avance ;
//   la cargaison de Max : l'étiquette du prix du jour sur les ports qui l'achètent, tant que la vôtre n'est pas vendue ;
//   la mallette : là où elle attend, ou le port du navire qui la porte ; pâle, celui où il va.
// Ce qui se voit en pleine mer : ui/mapsummer.js. Les autres jeux ne sont nulle part : rien. La même chose se lit au survol du port (summerTip).
import { PORTS, FLAGS } from '../data/ports.js';
import { live } from '../sim/trident/kit.js';
import { leadingCity, votesFor } from '../sim/trident/cities.js';
import { oddLoad, oddPrice } from '../sim/trident/cargo.js';
import { shipById } from '../sim/core.js';
import { money } from '../sim/format.js';
import { tr } from '../i18n.js';

export const FEW = 16; // ports possibles pour la caisse : au plus autant, la carte les montre d'elle-même
export const INK = '#1c2a33', LIGHT = 'rgba(251,248,241,0.95)';
const GOLD = '#e0a526', GREEN = '#2f8a4c';
const POLE = 22, W = 15, H = 10.5; // le fanion : hampe, étoffe

// Ce que la carte montre pour cette compagnie : { at : port → marque, done : les pavillons déjà faits }, ou null.
export function summerMarks(state, ui) {
  const now = state && live(state), X = now?.data, me = ui?.activeCompany, at = new Map();
  if (!now) return null;
  if (now.game === 'ten') for (const [port, f] of Object.entries(X.at)) at.set(port, { k: 'flag', cid: f.cid, own: f.cid === me, color: state.companies[f.cid].color });
  if (now.game === 'crate' && !X.found) {
    for (const [port, s] of Object.entries(X.searched)) at.set(port, { k: 'cross', cid: s.cid, own: s.cid === me });
    const left = X.left.filter((p) => !X.searched[p]);
    if (left.length <= FEW || ui?.crateShown) for (const port of left) at.set(port, { k: 'maybe' });
  }
  if (now.game === 'granary') for (const port of X.ports) at.set(port, { k: 'sack', fill: X.full != null ? 1 : Math.min(0.99, X.got / X.goal) });
  if (now.game === 'cities') {
    const lead = X.ports.some((p) => votesFor(now, p)) ? leadingCity(now) : null;
    for (const port of X.ports) at.set(port, { k: 'vote', n: votesFor(now, port), mine: X.votes[port][me]?.n || 0, lead: port === lead });
  }
  if (now.game === 'light') {
    for (const p of X.pieces) if (p.home == null && p.ship == null) at.set(p.port, { k: 'piece', n: p.pts });
    at.set(X.port, { k: 'site', n: X.pieces.filter((p) => p.home != null).length, all: X.pieces.length });
  }
  if (now.game === 'cargo' && !X.sold[me]) for (const port of Object.keys(X.k)) if (oddLoad(now, me)?.from !== port) { const v = oddPrice(state, now, port); at.set(port, { k: 'price', n: v, tone: v >= X.base * 1.1 ? 'up' : v <= X.base * 0.9 ? 'down' : '' }); }
  if (now.game === 'brief') {
    const s = X.holder != null ? shipById(state, X.holder) : null, port = s ? (s.status === 'sea' ? s.voyage?.to : s.port) : X.port;
    if (port) at.set(port, { k: 'case', cid: s?.owner ?? null, n: s?.name || '', going: s?.status === 'sea' });
  }
  return { at, done: new Set((now.game === 'ninety' && X.seen[me]?.flags) || []) };
}
// Signature : la carte redessine ses noms quand elle change.
export function summerKey(state, ui) {
  const S = summerMarks(state, ui);
  return S ? [...S.at].map(([p, m]) => `${p}${m.k}${m.cid ?? ''}${m.n ?? ''}${m.lead || m.going ? '!' : ''}${m.fill == null ? '' : Math.round(m.fill * 50)}`).join() + [...S.done].join() : '';
}

// ---------- Leur place ----------
// Un fanion se plante au bord de son point, droit ou penché, l'étoffe d'un côté ou de l'autre ; un sac, une caisse se posent autour.
// On prend la place qui couvre le moins les autres points, les épingles des sièges, les marques déjà posées et, une fois les noms écrits, les noms.
const LEAN = [[1, 0], [-1, 0], [1, 0.5], [-1, 0.5], [1, 0.95], [-1, 0.95]]; // côté, penché (radians)
const ROUND = [[0, -1], [0.8, -0.75], [-0.8, -0.75], [1, 0], [-1, 0], [0, 1]];
const spotOf = (d, u, m, i) => {
  if (m.k === 'flag') {
    const [side, a] = LEAN[i], k = u * (m.own ? 1.18 : 1), sin = Math.sin(a) * side, cos = Math.cos(a), x = d.x + (a ? sin * d.r * 0.9 : side * d.r * 0.35), y = d.y - cos * d.r * 0.85;
    const pts = [[-2, -POLE - 4], [side * (W + 2), -POLE - 4], [side * (W + 2), -POLE + H + 3], [-2, -POLE + H + 3]].map(([px, py]) => [x + k * (px * cos - py * sin), y + k * (px * sin + py * cos)]);
    return { x, y, k, side, a: a * side, box: { x1: Math.min(...pts.map((p) => p[0])), x2: Math.max(...pts.map((p) => p[0])), y1: Math.min(...pts.map((p) => p[1])), y2: Math.max(...pts.map((p) => p[1])) } };
  }
  const [dx, dy] = ROUND[i], k = u * (m.k === 'maybe' ? 1.15 : m.k === 'price' ? 1 : 1.2), w = (m.k === 'price' ? 6 + tr(money(m.n)).length * 3.6 : 10) * k, h = (m.k === 'price' ? 9 : 10.5) * k, x = d.x + dx * (d.r + w), y = d.y + dy * (d.r + h);
  return { x, y, k, box: { x1: x - w, x2: x + w, y1: y - h, y2: y + h } };
};
const COST = { dot: 2, name: 1.6, mark: 1.5 }; // ce que coûte un pixel couvert : un autre point, un nom, une autre marque
const over = (a, b) => Math.max(0, Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1)) * Math.max(0, Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1));
// dots : les points visibles ; solid : ce qu'il vaut mieux ne pas couvrir ([{ x1, x2, y1, y2, id }]). Rend les marques posées, avec leur boîte.
export function placeMarks(dots, u, marks, solid) {
  const out = dots.filter((d) => marks?.at.has(d.id)).map((d) => ({ d, m: marks.at.get(d.id) }));
  out.sort((a, b) => (b.m.own ? 1 : 0) - (a.m.own ? 1 : 0) || a.d.y - b.d.y); // les vôtres choisissent d'abord
  const pick = (o) => {
    let best = null, low = Infinity;
    (o.m.k === 'flag' ? LEAN : ROUND).forEach((_, i) => {
      const s = spotOf(o.d, u, o.m, i), area = (s.box.x2 - s.box.x1) * (s.box.y2 - s.box.y1);
      let cost = i * 0.04 * area;
      for (const b of solid) if (!(b.dot && b.id === o.d.id)) cost += over(s.box, b) * (b.dot ? COST.dot : b.ly != null ? COST.name : 1);
      for (const x of out) if (x !== o && x.box) cost += over(s.box, x.box) * COST.mark;
      if (cost < low) { low = cost; best = s; }
    });
    Object.assign(o, best);
  };
  for (let turn = 0; turn < 2; turn++) for (const o of out) if (o.m.k !== 'cross') pick(o); // au second tour, chacun voit la place des autres
  return out;
}
// Un nom sans place libre : la place qui couvre le moins les marques (celle de son port bougera d'elle-même), ou null.
export function leastCovered(boxes, marks, id) {
  const cover = (b) => marks.reduce((a, m) => a + over(b, m) * (m.id === id ? 0.3 : 1), 0);
  return boxes.map((b) => [cover(b), b]).sort((a, b) => a[0] - b[0])[0]?.[1] || null;
}

// ---------- Leur dessin ----------
export function drawMarks(g, u, placed) {
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
  for (const p of [...placed].sort((a, b) => a.d.y - b.d.y)) {
    g.save();
    if (p.m.k === 'cross') { g.translate(p.d.x, p.d.y); g.scale(u, u); cross(g, p.d.r / u); }
    else {
      g.translate(p.x, p.y); g.scale(p.k, p.k);
      if (p.m.k === 'flag') { g.rotate(p.a); g.scale(p.side, 1); flag(g, p.m.color); }
      else if (p.m.k === 'sack') sack(g, p.m.fill);
      else if (p.m.k === 'vote') urn(g, p.m);
      else if (p.m.k === 'piece') cog(g, p.m.n);
      else if (p.m.k === 'site') site(g, p.m.n / p.m.all);
      else if (p.m.k === 'price') tag(g, p.m);
      else if (p.m.k === 'case') { if (p.m.going) g.globalAlpha = 0.6; suitcase(g); }
      else crate(g);
    }
    g.restore();
  }
  g.restore();
}
const CLOTH = new Path2D(`M0.6 ${-POLE + 1}Q${W * 0.3} ${-POLE - 1.4} ${W * 0.55} ${-POLE + 0.8}T${W} ${-POLE + 0.6}V${-POLE + H}Q${W * 0.75} ${-POLE + H + 1.6} ${W * 0.55} ${-POLE + H + 0.2}T0.6 ${-POLE + H + 0.4}Z`);
function flag(g, color) {
  const pole = (w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -POLE); g.stroke(); };
  g.strokeStyle = LIGHT; g.lineWidth = 5; g.stroke(CLOTH); pole(5, LIGHT); // liseré clair, comme les épingles
  pole(3, INK); g.lineWidth = 2.6; g.stroke(CLOTH);
  g.fillStyle = color; g.fill(CLOTH);
  g.save(); g.clip(CLOTH); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(W * 0.52, -POLE - 3, W, H + 8); g.fillStyle = 'rgba(255,255,255,0.32)'; g.fillRect(0, -POLE - 3, 3, H + 8); g.restore();
  pole(1, '#f3e7c6');
}
// Un port fouillé : barré d'une croix, son point et ses anneaux restent.
function cross(g, r) {
  const k = Math.max(5, r * 0.8), path = () => { g.beginPath(); g.moveTo(-k, -k); g.lineTo(k, k); g.moveTo(k, -k); g.lineTo(-k, k); };
  g.strokeStyle = LIGHT; g.lineWidth = 5.4; path(); g.stroke();
  g.strokeStyle = INK; g.lineWidth = 2.6; path(); g.stroke();
}
export const boxed = (g, path, fill) => { g.strokeStyle = LIGHT; g.lineWidth = 4.6; g.stroke(path); g.strokeStyle = INK; g.lineWidth = 2.4; g.stroke(path); g.fillStyle = fill; g.fill(path); };
const CRATE = new Path2D('M-8 -7.5H8V8H-8Z');
function crate(g) {
  boxed(g, CRATE, '#b9824a');
  g.fillStyle = '#d6a266'; g.fillRect(-7, -6.5, 14, 2.6); g.fillRect(-7, 4.4, 14, 2.6);
  g.font = '800 14px Saira, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.strokeStyle = INK; g.lineWidth = 3.2; g.strokeText('?', 0, 1); g.fillStyle = '#fff7e2'; g.fillText('?', 0, 1);
}
const SACK = new Path2D('M-3.4 -6.4C-8 -3.6 -9.4 1 -9 5.4C-8.8 8.6 -6.4 10 0 10S8.8 8.6 9 5.4C9.4 1 8 -3.6 3.4 -6.4Z'), NECK = new Path2D('M-5 -10.4Q0 -8.4 5 -10.4L3.4 -6.4H-3.4Z');
function sack(g, fill) {
  boxed(g, NECK, '#e9dcbc'); boxed(g, SACK, '#f4ead0');
  g.save(); g.clip(SACK);
  const top = 10 - 16 * fill;
  g.fillStyle = GOLD; g.beginPath(); g.moveTo(-10, 11); g.lineTo(-10, top + 1); g.quadraticCurveTo(0, top - (fill && 1.6), 10, top + 1); g.lineTo(10, 11); g.fill();
  g.restore();
  g.strokeStyle = INK; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-3.6, -6.4); g.lineTo(3.6, -6.4); g.stroke();
}
export const word = (g, text, x, y, size, fill = '#fff7e2') => { g.font = `800 ${size}px Saira, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeStyle = INK; g.lineWidth = 3; g.strokeText(text, x, y); g.fillStyle = fill; g.fillText(text, x, y); };
// Une urne et le nombre de ses voix ; dorée pour la ville qui mène.
const URN = new Path2D('M-8.5 -5.5H8.5V8.5H-8.5Z'), BALLOT = new Path2D('M-4.5 -11H4.5V-3H-4.5Z');
function urn(g, m) {
  boxed(g, BALLOT, '#fffdf4');
  boxed(g, URN, m.lead ? GOLD : '#7f93a6');
  g.fillStyle = INK; g.fillRect(-5.5, -5, 11, 1.8);
  word(g, String(m.n), 0, 3, 11);
}
// Une pièce du grand ouvrage : une roue dentée, ses points au milieu.
const COG = (() => { const p = new Path2D(), n = 8; for (let i = 0; i < n * 4; i++) { const a = ((i - 0.5) / (n * 4)) * Math.PI * 2, r = i % 4 < 2 ? 10 : 7.6; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); return p; })();
function cog(g, pts) {
  boxed(g, COG, ['#9aa7b2', '#6d9ec4', GOLD][Math.min(2, pts - 1)]);
  word(g, String(pts), 0, 0.6, 11);
}
// Le chantier : une grue au-dessus d'un mur qui monte avec les pièces arrivées.
const WALL = new Path2D('M-9 0.5H9V9H-9Z');
function site(g, fill) {
  const crane = (w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-5.5, 1); g.lineTo(-5.5, -10); g.lineTo(8, -10); g.moveTo(-5.5, -6); g.lineTo(-1, -10); g.moveTo(5, -10); g.lineTo(5, -5.5); g.stroke(); };
  crane(5.4, LIGHT); boxed(g, WALL, '#f4ead0'); crane(2.4, INK);
  g.save(); g.clip(WALL); g.fillStyle = GREEN; g.fillRect(-9, 0.5, 18 * fill, 9); g.restore();
  g.strokeStyle = INK; g.lineWidth = 1.2; g.beginPath(); for (const x of [-3, 3]) { g.moveTo(x, 0.5); g.lineTo(x, 9); } g.stroke();
}
// Le prix que ce port donne aujourd'hui de la cargaison de Max.
function tag(g, m) {
  const text = tr(money(m.n)), w = 6 + text.length * 3.6, p = new Path2D();
  p.moveTo(-w + 4, -7.5); p.lineTo(w - 1, -7.5); p.lineTo(w - 1, 7.5); p.lineTo(-w + 4, 7.5); p.lineTo(-w - 1, 0); p.closePath();
  boxed(g, p, m.tone === 'up' ? GREEN : m.tone === 'down' ? '#b5493c' : '#8a6a3a');
  word(g, text, 1.5, 0.6, 10.5, '#fff');
}
// La mallette de Viktor.
const CASE = new Path2D('M-9.5 -4.5H9.5V8H-9.5Z'), GRIP = new Path2D('M-4 -4.5V-8.5H4V-4.5');
export function suitcase(g) {
  g.strokeStyle = LIGHT; g.lineWidth = 6; g.stroke(GRIP); g.strokeStyle = INK; g.lineWidth = 3.4; g.stroke(GRIP);
  boxed(g, CASE, '#7a4a26');
  g.fillStyle = '#96633a'; g.fillRect(-8.4, -3.4, 16.8, 3); g.fillStyle = INK; g.fillRect(-8.4, 0.4, 16.8, 1.2);
  g.fillStyle = GOLD; g.fillRect(-6, -0.6, 2.6, 3.4); g.fillRect(3.4, -0.6, 2.6, 3.4);
}
// La coche d'un pays fait, au coin du pavillon posé en (x, y).
export function drawDone(g, x, y, u) {
  g.save(); g.translate(x, y); g.scale(u, u); g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.arc(0, 0, 6.4, 0, Math.PI * 2); g.fillStyle = LIGHT; g.fill();
  g.beginPath(); g.arc(0, 0, 5.4, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
  g.beginPath(); g.arc(0, 0, 4.2, 0, Math.PI * 2); g.fillStyle = GREEN; g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = 1.7; g.beginPath(); g.moveTo(-2.1, 0.1); g.lineTo(-0.5, 1.8); g.lineTo(2.3, -1.6); g.stroke();
  g.restore();
}

// ---------- Au survol ----------
// Une marque dans le petit carré d'une bulle (de w px de côté) : k, sa taille ; son fond de papier.
export const small = (fn, k, dy = 0) => (g, w) => { g.save(); g.translate(w / 2, w / 2 + dy * w); g.scale((w / 24) * k, (w / 24) * k); g.lineCap = 'round'; g.lineJoin = 'round'; fn(g); g.restore(); };
export const paper = (g, w) => { g.fillStyle = '#f7f1e1'; g.fillRect(0, 0, w, w); };
// L'étiquette de plus dans la bulle d'un port (ui/portmarks.js showPortTip) : { text, color, ink, draw(g, côté) }, ou null.
export function summerTip(state, ui, port) {
  const S = summerMarks(state, ui), m = S?.at.get(port), co = m?.cid != null ? state.companies[m.cid].name : null, code = PORTS[port].flag;
  if (S?.done.has(code)) return { text: tr(`${FLAGS[code].name} : pays déjà fait`), color: GREEN, ink: '#24703f', draw: (g, w) => drawDone(g, w / 2, w / 2, w / 14) };
  if (!m) return null;
  if (m.k === 'flag') return { text: tr(m.own ? 'Votre drapeau' : `Drapeau de ${co}`), color: INK, ink: INK, draw: (g, w) => { paper(g, w); small((q) => { q.translate(-6, 11); flag(q, m.color); }, 0.95)(g, w); } };
  if (m.k === 'cross') return { text: tr(m.own ? 'Vous avez déjà fouillé ce port' : `Déjà fouillé par ${co}`), color: INK, ink: INK, draw: (g, w) => { paper(g, w); small((q) => cross(q, 8), 1)(g, w); } };
  if (m.k === 'maybe') return { text: tr('La caisse est peut-être ici'), color: '#8a5a2a', ink: '#7a4d20', draw: (g, w) => { paper(g, w); small(crate, 1.05)(g, w); } };
  if (m.k === 'vote') return { text: tr(m.mine ? `${m.n} voix pour ce port, dont ${m.mine} de vous` : `${m.n} voix pour ce port`), color: '#a87610', ink: '#80590a', draw: (g, w) => { paper(g, w); small((q) => urn(q, m), 1)(g, w); } };
  if (m.k === 'piece') return { text: tr(m.n > 1 ? `Une pièce du grand ouvrage à prendre : ${m.n} points` : 'Une pièce du grand ouvrage à prendre : 1 point'), color: '#4a6a86', ink: '#34506a', draw: (g, w) => { paper(g, w); small((q) => cog(q, m.n), 1)(g, w); } };
  if (m.k === 'site') return { text: tr(`Le chantier du grand ouvrage : ${m.n} pièces sur ${m.all}`), color: GREEN, ink: '#24703f', draw: (g, w) => { paper(g, w); small((q) => site(q, m.n / m.all), 1)(g, w); } };
  if (m.k === 'case') return { text: tr(m.going ? `La mallette de Viktor arrive ici, à bord du ${m.n}` : m.n ? `La mallette de Viktor est ici, à bord du ${m.n}` : 'La mallette de Viktor attend ici'), color: '#80590a', ink: '#80590a', draw: (g, w) => { paper(g, w); small(suitcase, 1)(g, w); } };
  if (m.k === 'price') return { text: tr(`La cargaison de Max se vend ${money(m.n)} ici aujourd'hui`), color: '#8a6a3a', ink: '#6a4f28', draw: (g, w) => { paper(g, w); small((q) => word(q, '$', 0, 1, 17, GOLD), 1)(g, w); } };
  return { text: tr(m.fill >= 1 ? 'Le grenier est plein' : `Grenier rempli à ${Math.floor(m.fill * 100)} %`), color: '#a87610', ink: '#80590a', draw: (g, w) => { paper(g, w); small((q) => sack(q, m.fill), 0.95)(g, w); } };
}
