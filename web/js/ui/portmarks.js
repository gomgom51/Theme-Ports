// États d'un port sur la carte (règle n° 1, choix du propriétaire 2026-11-30) : un trait fin sous le drapeau et le nom,
// une couleur et un motif par état (pour les daltoniens), un trait de plus en dessous pour chaque autre état ;
// au survol du nom ou du point, une bulle donne chaque état : son pictogramme et un mot souligné comme sur la carte.
//   glaces = bleu glacier, embargo = rouge plein, gang hostile = pointillé violet,
//   grève des dockers = tirets magenta (le piquet), marée noire = noir qui goutte.
import { PORTS, PORT_IDS } from '../data/ports.js';
import { EMBARGOED } from '../data/sanctions.js';
import { iceOpen } from '../sim/ice.js';
import { hullBanUntil } from '../sim/pollution.js';
import { tr } from '../i18n.js';
import { pixelRatio, toLocal, viewport } from './scale.js';

const COLOR = { ice: '#3a9ad6', embargo: '#c4372c', grudge: '#6b2fa0', strike: '#c8287a', ban: '#191512' };
const CREAM = 'rgba(251,248,241,0.95)';
// Épaisseur d'un trait, écart entre deux traits empilés, longueur des gouttes : en px à 1920 × 1080.
export const MARK = { h: 2.2, gap: 1.4, drips: 2.8 };
// Place sous le nom pour n traits (et les gouttes de la marée noire, toujours le dernier trait).
export const marksBelow = (marks) => (marks.length ? marks.length * (MARK.h + MARK.gap) + 2 + (marks.includes('ban') ? MARK.drips : 0) : 0);

// Les états d'un port pour la compagnie qui regarde (le gang n'en veut qu'à elle), dans l'ordre des tronçons.
export function portMarks(state, id, me) {
  const P = PORTS[id], t = state.t, out = [];
  if (P.ice && !iceOpen(state, id)) out.push('ice');
  if (EMBARGOED[P.flag]) out.push('embargo');
  if ((me?.grudge?.[id] || 0) > t) out.push('grudge');
  if ((state.strikes?.[id] || 0) > t) out.push('strike');
  if (hullBanUntil(state, id) > t) out.push('ban');
  return out;
}

// Signature de tous les états visibles : la carte redessine ses noms quand elle change.
export function marksKey(state, me) {
  let k = '';
  for (const id of PORT_IDS) {
    const m = portMarks(state, id, me);
    if (m.length) k += `${id}:${m.join('.')};`;
  }
  return k;
}

// Le nom de l'état dans la bulle (choix du propriétaire : le pictogramme et un mot ; le détail et les dates restent
// sur la fiche du port).
// Le trait de la carte, en bordure CSS sous le nom (même motif : plein, pointillé, tirets).
const BORDER = { ice: 'solid', embargo: 'solid', grudge: 'dotted', strike: 'dashed', ban: 'solid' };
const ON_NAVY = { ice: '#5fb2e6', embargo: '#e0574b', grudge: '#a77ad8', strike: '#e7609f', ban: '#8b97a0' }; // éclaircis sur la bulle marine
const LABEL = { ice: 'Pris par les glaces', embargo: 'Embargo', grudge: 'Gang hostile', strike: 'Grève des dockers', ban: 'Marée noire' };

// Gouttes de pétrole sous le trait (y = bas du trait).
function drips(g, x1, x2, y, u) {
  g.fillStyle = COLOR.ban;
  let i = 0;
  for (let x = x1 + 3.5 * u; x < x2 - 1.5 * u; x += 7 * u, i++) {
    const l = (i % 2 ? 0.65 : 1) * MARK.drips * u, w = 1.1 * u;
    g.beginPath();
    g.moveTo(x - w, y - 0.5);
    g.quadraticCurveTo(x - w * 1.1, y + l * 0.7, x, y + l);
    g.quadraticCurveTo(x + w * 1.1, y + l * 0.7, x + w, y - 0.5);
    g.closePath(); g.fill();
  }
}

// Un trait [x1, x2] × [y, y + h] dans le motif de l'état.
function piece(g, kind, x1, x2, y, h, u) {
  g.fillStyle = COLOR[kind];
  if (kind === 'strike') {
    const d = 5 * u, s = 2.6 * u;
    for (let x = x1; x < x2; x += d + s) g.fillRect(x, y, Math.min(d, x2 - x), h);
    return;
  }
  if (kind === 'grudge') {
    const n = Math.max(2, Math.round((x2 - x1) / (h * 2))), step = (x2 - x1 - h) / (n - 1);
    for (let i = 0; i < n; i++) { g.beginPath(); g.arc(x1 + h / 2 + i * step, y + h / 2, h * 0.56, 0, Math.PI * 2); g.fill(); }
    return;
  }
  g.fillRect(x1, y, x2 - x1, h);
  if (kind === 'ban') drips(g, x1, x2, y + h, u);
}

// Les traits sous le nom, empilés (un par état, toute la largeur), sur un liseré crème.
export function drawUnderline(g, x1, x2, y, u, marks) {
  const h = MARK.h * u, step = (MARK.h + MARK.gap) * u, n = marks.length;
  g.save();
  g.fillStyle = CREAM;
  g.beginPath(); g.roundRect(x1 - 1.3 * u, y - 1.2 * u, x2 - x1 + 2.6 * u, n * step - MARK.gap * u + 2.4 * u, 1.5 * u); g.fill();
  marks.forEach((kind, i) => piece(g, kind, x1, x2, y + i * step, h, u));
  g.restore();
}


// Pictogrammes de la bulle, dans un carré de ±12 unités : flocon, balance, chapeau mou du gang, pancarte de grève,
// goéland mazouté. Liseré crème, encre, puis la couleur de l'état.
const INK = '#1c2a33';
const FILL = { ice: '#8cc8ee', embargo: '#d2463b', grudge: '#2b1d1a', strike: '#e7609f' };
const P2 = (f) => { const p = new Path2D(); f(p); return p; };
const seg = (a, b, c, d) => P2((p) => { p.moveTo(a, b); p.lineTo(c, d); });
const SHAPES = {
  ice: (() => {
    const strokes = [];
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI) / 3 + Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
      strokes.push([seg(-ca * 11, -sa * 11, ca * 11, sa * 11), 2.3]);
    }
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3 + Math.PI / 2, bx = Math.cos(a) * 7.4, by = Math.sin(a) * 7.4, l = 3.3;
      strokes.push([P2((p) => { p.moveTo(bx + Math.cos(a + 2.45) * l, by + Math.sin(a + 2.45) * l); p.lineTo(bx, by); p.lineTo(bx + Math.cos(a - 2.45) * l, by + Math.sin(a - 2.45) * l); }), 1.8]);
    }
    return { strokes, fills: [] };
  })(),
  embargo: {
    strokes: [[seg(0, -8.5, 0, 8), 2.6], [seg(-6, 9.6, 6, 9.6), 2.8], [seg(-9.5, -6, 9.5, -6), 2.4],
      [seg(-9.5, -6, -12, 1.4), 1.3], [seg(-9.5, -6, -7, 1.4), 1.3], [seg(9.5, -6, 12, 1.4), 1.3], [seg(9.5, -6, 7, 1.4), 1.3]],
    fills: [P2((p) => { p.moveTo(-13.4, 1.4); p.lineTo(-5.6, 1.4); p.arc(-9.5, 1.4, 3.9, 0, Math.PI); p.closePath(); }),
      P2((p) => { p.moveTo(5.6, 1.4); p.lineTo(13.4, 1.4); p.arc(9.5, 1.4, 3.9, 0, Math.PI); p.closePath(); }),
      P2((p) => p.arc(0, -8.8, 2, 0, Math.PI * 2))],
  },
  grudge: {
    strokes: [],
    fills: [P2((p) => { p.moveTo(-6.6, 3); p.bezierCurveTo(-7.2, -3.5, -5.6, -8.6, -2.4, -8.8); p.quadraticCurveTo(0, -6.4, 2.4, -8.8); p.bezierCurveTo(5.6, -8.6, 7.2, -3.5, 6.6, 3); p.closePath(); }),
      P2((p) => p.ellipse(0, 3.6, 12, 3.6, 0, 0, Math.PI * 2))],
    band: P2((p) => { p.moveTo(-6.75, -1.2); p.lineTo(6.75, -1.2); p.lineTo(6.65, 1.6); p.lineTo(-6.65, 1.6); p.closePath(); }),
  },
  strike: {
    strokes: [[seg(0, 0, 0, 11), 2.8]],
    fills: [P2((p) => p.rect(-10, -10.5, 20, 12))],
    lines: [seg(-6.5, -6.5, 6.5, -6.5), seg(-6.5, -2.5, 3, -2.5)],
  },
};
function gull(g) {
  g.save(); g.scale(2.05, 2.05); g.lineJoin = 'round'; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-6.4, 4.2); g.bezierCurveTo(-5.6, 2.6, -2.5, 3, -0.6, 3.1); g.bezierCurveTo(1.8, 3.2, 5.6, 2.4, 6.4, 4); g.bezierCurveTo(5.4, 6.2, -5.2, 6.4, -6.4, 4.2);
  g.fillStyle = '#141414'; g.fill();
  g.strokeStyle = '#d9822b'; g.lineWidth = 1; g.beginPath(); g.moveTo(-0.9, 1.2); g.lineTo(-1.1, 3.2); g.moveTo(0.8, 1.2); g.lineTo(0.9, 3.2); g.stroke();
  g.fillStyle = '#ffffff'; g.strokeStyle = INK; g.lineWidth = 1.05;
  g.beginPath(); g.moveTo(-5.6, -1.6); g.quadraticCurveTo(-3, -0.6, -1.6, -2.6); g.quadraticCurveTo(0.4, -3.6, 2.4, -2.6); g.quadraticCurveTo(2.6, 1.6, -0.4, 1.6); g.quadraticCurveTo(-3.2, 1.4, -5.6, -1.6); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#9aa7b2'; g.beginPath(); g.moveTo(-4.4, -1.2); g.quadraticCurveTo(-1.6, -2.2, 1, -1.4); g.quadraticCurveTo(-1, 0.6, -4.4, -1.2); g.fill();
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(2.9, -4, 1.75, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = '#f2b51e'; g.beginPath(); g.moveTo(4.4, -4.4); g.lineTo(6.6, -3.9); g.lineTo(4.4, -3.3); g.closePath(); g.fill();
  g.fillStyle = INK; g.beginPath(); g.arc(3.3, -4.3, 0.42, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#141414'; g.beginPath(); g.arc(-0.6, 1.1, 0.75, 0, Math.PI * 2); g.arc(1.3, 0.6, 0.55, 0, Math.PI * 2); g.fill();
  g.restore();
}
// Pictogramme de taille s (px), centré en (x, y).
function drawPicto(g, x, y, kind, s) {
  g.save(); g.translate(x, y); g.scale(s / 24, s / 24); g.lineCap = 'round'; g.lineJoin = 'round';
  if (kind === 'ban') { // liseré crème autour du goéland : le dessin décalé tout autour, en crème
    const c = document.createElement('canvas'); c.width = c.height = 64; const h = c.getContext('2d');
    h.translate(32, 32); gull(h);
    h.globalCompositeOperation = 'source-in'; h.fillStyle = CREAM; h.fillRect(-32, -32, 64, 64);
    for (let a = 0; a < 12; a++) g.drawImage(c, -32 + Math.cos(a * Math.PI / 6) * 2.8, -32 + Math.sin(a * Math.PI / 6) * 2.8);
    gull(g); g.restore(); return;
  }
  const S = SHAPES[kind];
  const pass = (style, extra) => {
    g.strokeStyle = style; g.fillStyle = style;
    for (const [p, w] of S.strokes) { g.lineWidth = w + extra; g.stroke(p); }
    for (const p of S.fills) { if (extra) { g.lineWidth = extra; g.stroke(p); } g.fill(p); }
  };
  pass(CREAM, kind === 'ice' ? 4.6 : 6);
  pass(INK, kind === 'ice' ? 2 : 2.6);
  pass(FILL[kind], 0);
  if (S.band) { g.fillStyle = '#9b5fd0'; g.fill(S.band); } // ruban violet, la couleur du gang sur la carte
  if (S.lines) { g.strokeStyle = INK; g.lineWidth = 1.6; for (const p of S.lines) g.stroke(p); }
  g.restore();
}

// Bulle au survol : une ligne par état, son pictogramme puis son nom souligné comme sur la carte.
let tip = null;
export function showPortTip(kinds, clientX, clientY) {
  if (!kinds.length) { hidePortTip(); return; }
  if (!tip) {
    tip = document.createElement('div');
    tip.className = 'game-tip port-tip';
    tip.setAttribute('role', 'tooltip');
    tip.dataset.noTr = ''; // les noms arrivent déjà traduits
    document.body.append(tip);
  }
  tip.replaceChildren(...kinds.map((kind) => {
    const row = document.createElement('div'), c = document.createElement('canvas'), k = pixelRatio(), W = 22;
    row.className = 'port-tip-row';
    c.width = c.height = Math.round(W * k); c.style.width = c.style.height = `${W}px`;
    const g = c.getContext('2d'); g.scale(k, k);
    drawPicto(g, W / 2, W / 2, kind, W - 3);
    const t = document.createElement('span'); t.textContent = tr(LABEL[kind]);
    t.style.borderBottom = `2px ${BORDER[kind]} ${ON_NAVY[kind]}`;
    row.append(c, t);
    return row;
  }));
  tip.classList.add('show');
  const { w: VW, h: VH } = viewport(), m = 8;
  let x = toLocal(clientX) + 14, y = toLocal(clientY) + 16;
  if (x + tip.offsetWidth > VW - m) x = toLocal(clientX) - tip.offsetWidth - 10;
  if (y + tip.offsetHeight > VH - m) y = toLocal(clientY) - tip.offsetHeight - 10;
  tip.style.left = `${Math.round(Math.max(m, x))}px`;
  tip.style.top = `${Math.round(Math.max(m, y))}px`;
}
export function hidePortTip() { tip?.classList.remove('show'); }
