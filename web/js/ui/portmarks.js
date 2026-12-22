// États d'un port sur la carte (règle n° 1, choix du propriétaire 2026-11-30) : un trait fin et plein sous le drapeau
// et le nom, une couleur franche par état, un trait de plus collé en dessous pour chaque autre état ; au survol du nom ou du
// point, une étiquette par état : son pictogramme sur un carré de sa couleur et son nom (le détail et les dates restent
// sur la fiche du port).
//   glaces = bleu, embargo = rouge, côte fragile = vert, gang hostile = noir, grève des dockers = moutarde,
//   marée noire = gris ardoise, vendetta de la Mafia = violet (le rouge est celui de l'embargo, déjà sur ces ports : deux rouges empilés se confondaient),
//   grands travaux en cours = magenta (choix du propriétaire 2026-12-11 ; l'orange de chantier se fondait dans le trait de la grève),
//   port fermé par un ouragan (annoncé ou fermé, sim/hurricanes.js) = indigo (proposé par le fil de la carte, qui en fait le dessin),
//   activité fermée faute de livraison (sim/sequels.js, choix du propriétaire 2026-12-22) = gris, l'étiquette dit laquelle.
import { PORTS, PORT_IDS } from '../data/ports.js';
import { embargoOn } from '../data/sanctions.js';
import { iceOpen } from '../sim/ice.js';
import { hullBanUntil } from '../sim/pollution.js';
import { vendettaOf } from '../sim/dark.js';
import { worksAt } from '../sim/works.js';
import { portStormOf } from '../sim/hurricanes.js';
import { stoppedAt } from './sequels.js';
import { tr } from '../i18n.js';
import { pixelRatio, toLocal, viewport } from './scale.js';

const COLOR = { ice: '#2c83c4', embargo: '#b8322a', fragile: '#2e8c4e', grudge: '#2b1d1a', strike: '#c98a12', ban: '#4f6d86', vendetta: '#8a3fa8', works: '#c8327c', storm: '#2424b8', stopped: '#85868a' };
const CREAM = 'rgba(251,248,241,0.95)';
// Épaisseur d'un trait (traits empilés jointifs) : en px à 1920 × 1080.
export const MARK = { h: 2.2 };
// Place sous le nom pour ses traits.
export const marksBelow = (marks) => (marks.length ? marks.length * MARK.h + 2 : 0);

// Les états d'un port pour la compagnie qui regarde (le gang et la fermeture après sa marée noire ne visent qu'elle),
// du trait du haut à celui du bas.
export function portMarks(state, id, me) {
  const P = PORTS[id], t = state.t, out = [];
  if (P.ice && !iceOpen(state, id)) out.push('ice');
  if (embargoOn(P.flag)) out.push('embargo');
  if (P.fragile) out.push('fragile');
  if ((me?.grudge?.[id] || 0) > t) out.push('grudge');
  if (vendettaOf(state, me, id)) out.push('vendetta');
  if ((state.strikes?.[id] || 0) > t) out.push('strike');
  if (hullBanUntil(me, id) > t) out.push('ban');
  const w = worksAt(state, id); // annoncés et pas encore ouverts (sim/works.js)
  if (w && !w.done) out.push('works');
  const hs = portStormOf(state, id); // ouragan : annoncé ou port fermé (les quais engorgés restent sur la fiche du port)
  if (hs && hs.phase !== 'engorgé') out.push('storm');
  if (stoppedAt(state, id)) out.push('stopped');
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

// Le mot-clé de l'état sur son étiquette (en capitales à l'écran).
// L'étiquette d'une activité fermée dit laquelle : stoppedAt.
const LABEL = { ice: 'Pris par les glaces', embargo: 'Embargo', fragile: 'Côte fragile', grudge: 'Gang hostile', strike: 'Grève des dockers', ban: 'Marée noire', vendetta: 'Vendetta', works: 'Grands travaux', storm: 'Ouragan sur le port' };

// Les traits sous le nom, empilés (un par état, toute la largeur), sur un liseré crème.
export function drawUnderline(g, x1, x2, y, u, marks) {
  // Traits jointifs (choix du propriétaire) : bords calés sur les pixels de l'écran, sans liseré entre deux traits.
  const h = MARK.h * u, n = marks.length, k = g.getTransform().d || 1, snap = (v) => Math.round(v * k) / k;
  g.save();
  g.fillStyle = CREAM;
  g.beginPath(); g.roundRect(x1 - 1.3 * u, y - 1.2 * u, x2 - x1 + 2.6 * u, n * h + 2.4 * u, 1.5 * u); g.fill();
  marks.forEach((kind, i) => {
    const top = snap(y + i * h), bot = snap(y + (i + 1) * h);
    g.fillStyle = COLOR[kind]; g.fillRect(x1, top, x2 - x1, bot - top);
  });
  g.restore();
}


// Pictogrammes des étiquettes, dans un carré de ±12 unités : flocon, balance, corail, chapeau mou du gang, pancarte de
// grève, goéland mazouté, dynamite de la vendetta, grue des grands travaux, usine. Dessinés d'une seule couleur claire sur le carré plein de la couleur de l'état.
const INK = '#1c2a33', LIGHT = '#fbf8f1';
const P2 = (f) => { const p = new Path2D(); f(p); return p; };
const seg = (a, b, c, d) => P2((p) => { p.moveTo(a, b); p.lineTo(c, d); });
const SHAPES = {
  // Ouragan : la spirale de la carte, un œil et trois bras enroulés dans le même sens (plus lisible à 16 px que le
  // symbole météo, qui se lit « S » ou « 2 »).
  storm: (() => {
    const strokes = [];
    for (let k = 0; k < 3; k++) {
      strokes.push([P2((p) => {
        for (let i = 0; i <= 12; i++) {
          const v = i / 12, rho = 4.4 + v * 7.2, th = (k * 2 * Math.PI) / 3 + v * 1.9;
          if (i) p.lineTo(rho * Math.cos(th), rho * Math.sin(th)); else p.moveTo(rho * Math.cos(th), rho * Math.sin(th));
        }
      }), 2.6]);
    }
    return { strokes, fills: [P2((p) => p.arc(0, 0, 2.6, 0, Math.PI * 2))] };
  })(),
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
  fragile: { // corail : un tronc et ses branches, bouts arrondis, sur un rocher
    strokes: [[P2((p) => { p.moveTo(0, 9); p.lineTo(0, -1); p.lineTo(-5, -6); p.lineTo(-6, -10); p.moveTo(-5, -6); p.lineTo(-9, -5);
      p.moveTo(0, -1); p.lineTo(5, -5); p.lineTo(6, -10); p.moveTo(5, -5); p.lineTo(9.5, -3); p.moveTo(0, 3); p.lineTo(-4, 1); p.moveTo(0, -1); p.lineTo(0.5, -9); }), 3.2]],
    fills: [P2((p) => p.ellipse(0, 9.5, 8.5, 2.6, 0, 0, Math.PI * 2))],
  },
  grudge: {
    strokes: [],
    fills: [P2((p) => { p.moveTo(-6.6, 3); p.bezierCurveTo(-7.2, -3.5, -5.6, -8.6, -2.4, -8.8); p.quadraticCurveTo(0, -6.4, 2.4, -8.8); p.bezierCurveTo(5.6, -8.6, 7.2, -3.5, 6.6, 3); p.closePath(); }),
      P2((p) => p.ellipse(0, 3.6, 12, 3.6, 0, 0, Math.PI * 2))],
    band: P2((p) => { p.moveTo(-6.75, -1.2); p.lineTo(6.75, -1.2); p.lineTo(6.65, 1.6); p.lineTo(-6.65, 1.6); p.closePath(); }),
  },
  vendetta: { // un bâton de dynamite et sa mèche allumée : le même signe 🧨 que la notification et la liste Appareiller
    strokes: [[P2((p) => { p.moveTo(6.4, -3.2); p.quadraticCurveTo(9.6, -4.2, 9.6, -8.6); }), 1.6],
      [seg(9.6, -11, 9.6, -12.4), 1.2], [seg(11, -9.6, 12.2, -9.6), 1.2], [seg(10.6, -10.6, 11.5, -11.5), 1.2], [seg(8.6, -10.6, 7.8, -11.4), 1.2]],
    fills: [P2((p) => { p.moveTo(8.38, -0.29); p.lineTo(4.36, -6.03); p.lineTo(-10.38, 4.29); p.lineTo(-6.36, 10.03); p.closePath(); })],
    lines: [seg(3.47, 3.15, -0.55, -2.59), seg(-1.45, 6.59, -5.47, 0.85)],
  },
  works: { // grue à tour : mât, flèche, contrepoids, crochet (pas 🚧, qui sur la carte est l'étiquette de vos navires en commande)
    strokes: [[seg(-4, 11, -4, -7), 2.8], [seg(-11.5, -7, 11.5, -7), 2.4], [seg(-9, 11, 1, 11), 2.6],
      [P2((p) => { p.moveTo(-11.5, -7); p.lineTo(-4, -12); p.lineTo(11.5, -7); }), 1.2], [seg(7.5, -7, 7.5, 1.5), 1.2]],
    fills: [P2((p) => p.rect(-12, -7, 4.6, 4.6)), P2((p) => p.rect(5.6, 1.5, 3.8, 3.2))],
  },
  stopped: { // une usine sans fumée : toits en dents de scie et cheminée
    strokes: [],
    fills: [P2((p) => { p.moveTo(-11, 10); p.lineTo(-11, -1); p.lineTo(-5, -5); p.lineTo(-5, -1); p.lineTo(1, -5); p.lineTo(1, -1); p.lineTo(4, -3); p.lineTo(5, -11); p.lineTo(9, -11); p.lineTo(11, 10); p.closePath(); })],
    lines: [seg(-7, 3, 7, 3), seg(-7, 6.5, 7, 6.5)],
  },
  strike: {
    strokes: [[seg(0, 0, 0, 11), 2.8]],
    fills: [P2((p) => p.rect(-10, -10.5, 20, 12))],
    lines: [seg(-6.5, -6.5, 6.5, -6.5), seg(-6.5, -2.5, 3, -2.5)],
  },
};
// Le goéland garde ses couleurs (blanc, bec jaune, pattes orange) dans sa flaque de pétrole.
function gull(g) {
  g.save(); g.scale(2.05, 2.05); g.lineJoin = 'round'; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-6.4, 4.2); g.bezierCurveTo(-5.6, 2.6, -2.5, 3, -0.6, 3.1); g.bezierCurveTo(1.8, 3.2, 5.6, 2.4, 6.4, 4); g.bezierCurveTo(5.4, 6.2, -5.2, 6.4, -6.4, 4.2);
  g.fillStyle = 'rgba(10,10,10,0.85)'; g.fill();
  g.strokeStyle = '#e9a13b'; g.lineWidth = 1; g.beginPath(); g.moveTo(-0.9, 1.2); g.lineTo(-1.1, 3.2); g.moveTo(0.8, 1.2); g.lineTo(0.9, 3.2); g.stroke();
  g.fillStyle = '#ffffff'; g.strokeStyle = INK; g.lineWidth = 0.6;
  g.beginPath(); g.moveTo(-5.6, -1.6); g.quadraticCurveTo(-3, -0.6, -1.6, -2.6); g.quadraticCurveTo(0.4, -3.6, 2.4, -2.6); g.quadraticCurveTo(2.6, 1.6, -0.4, 1.6); g.quadraticCurveTo(-3.2, 1.4, -5.6, -1.6); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#9aa7b2'; g.beginPath(); g.moveTo(-4.4, -1.2); g.quadraticCurveTo(-1.6, -2.2, 1, -1.4); g.quadraticCurveTo(-1, 0.6, -4.4, -1.2); g.fill();
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(2.9, -4, 1.75, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = '#f2b51e'; g.beginPath(); g.moveTo(4.4, -4.4); g.lineTo(6.6, -3.9); g.lineTo(4.4, -3.3); g.closePath(); g.fill();
  g.fillStyle = INK; g.beginPath(); g.arc(3.3, -4.3, 0.42, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#141414'; g.beginPath(); g.arc(-0.6, 1.1, 0.75, 0, Math.PI * 2); g.arc(1.3, 0.6, 0.55, 0, Math.PI * 2); g.fill();
  g.restore();
}
// Carré de l'étiquette, côté w (px) : la couleur de l'état, le pictogramme en clair par-dessus.
function drawSquare(g, kind, w) {
  g.fillStyle = COLOR[kind]; g.fillRect(0, 0, w, w);
  g.save(); g.translate(w / 2, w / 2); g.scale((w * 0.78) / 24, (w * 0.78) / 24); g.lineCap = 'round'; g.lineJoin = 'round';
  if (kind === 'ban') { gull(g); g.restore(); return; }
  const S = SHAPES[kind];
  g.strokeStyle = LIGHT; g.fillStyle = LIGHT;
  for (const [p, lw] of S.strokes) { g.lineWidth = lw + 0.4; g.stroke(p); }
  for (const p of S.fills) g.fill(p);
  if (S.band) { g.fillStyle = '#e8a630'; g.fill(S.band); }
  if (S.lines) { g.strokeStyle = COLOR[kind]; g.lineWidth = 1.8; for (const p of S.lines) g.stroke(p); }
  g.restore();
}

// Bulle au survol (choix du propriétaire) : une étiquette par état, fond blanc bordé de sa couleur, le pictogramme à
// gauche sur un carré plein, le mot-clé dans la couleur de l'état.
const TEXT = { fragile: '#24703f', strike: '#8a5c08', works: '#a8245f', storm: '#1c1c90', stopped: '#55565a' }; // plus sombres que le trait, pour se lire sur le blanc
let tip = null;
// above : au-dessus du point (appui long au doigt, qui cache le dessous) ; stopped : le nom de l'activité fermée (stoppedAt).
export function showPortTip(kinds, clientX, clientY, above = false, stopped = null) {
  if (!kinds.length) { hidePortTip(); return; }
  if (!tip) {
    tip = document.createElement('div');
    tip.className = 'game-tip port-tip';
    tip.setAttribute('role', 'tooltip');
    tip.dataset.noTr = ''; // les noms arrivent déjà traduits
    document.body.append(tip);
  }
  tip.replaceChildren(...kinds.map((kind) => {
    const tag = document.createElement('div'), c = document.createElement('canvas'), k = pixelRatio(), W = 22;
    tag.className = 'port-tag';
    tag.style.setProperty('--c', COLOR[kind]);
    tag.style.setProperty('--t', TEXT[kind] || COLOR[kind]);
    c.width = c.height = Math.round(W * k); c.style.width = c.style.height = `${W}px`;
    const g = c.getContext('2d'); g.scale(k, k);
    drawSquare(g, kind, W);
    const t = document.createElement('span'); t.textContent = tr(kind === 'stopped' ? stopped : LABEL[kind]);
    tag.append(c, t);
    return tag;
  }));
  tip.classList.add('show');
  const { w: VW, h: VH } = viewport(), m = 8;
  let x = toLocal(clientX) + 14, y = above ? toLocal(clientY) - tip.offsetHeight - 28 : toLocal(clientY) + 16;
  if (x + tip.offsetWidth > VW - m) x = toLocal(clientX) - tip.offsetWidth - 10;
  if (above && y < m) y = toLocal(clientY) + 28;
  else if (y + tip.offsetHeight > VH - m) y = toLocal(clientY) - tip.offsetHeight - 10;
  tip.style.left = `${Math.round(Math.max(m, x))}px`;
  tip.style.top = `${Math.round(Math.max(m, y))}px`;
}
export function hidePortTip() { tip?.classList.remove('show'); }
