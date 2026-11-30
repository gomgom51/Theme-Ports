// États d'un port sur la carte (règle n° 1, choix du propriétaire 2026-11-30) : un trait sous le drapeau et le nom,
// une couleur et un motif par état (pour les daltoniens), partagé en tronçons quand le port en cumule plusieurs ;
// au survol du nom ou du point, une bulle donne chaque état en quelques mots.
//   glaces = bleu glacier liseré de givre, embargo = rouge plein, gang hostile = pointillé violet,
//   grève des dockers = tirets magenta (le piquet), marée noire = noir qui goutte.
import { PORTS, PORT_IDS } from '../data/ports.js';
import { EMBARGOED } from '../data/sanctions.js';
import { iceOpen, iceForecast } from '../sim/ice.js';
import { hullBanUntil } from '../sim/pollution.js';
import { DARK } from '../sim/dark.js';
import { formatDay } from '../sim/util.js';
import { tr } from '../i18n.js';
import { pixelRatio, toLocal, viewport } from './scale.js';

const COLOR = { ice: '#3a9ad6', embargo: '#c4372c', grudge: '#6b2fa0', strike: '#c8287a', ban: '#191512' };
const CREAM = 'rgba(251,248,241,0.95)';
// Hauteur du trait, place sous le nom (trait + gouttes), largeur minimale d'un tronçon : en px à 1920 × 1080.
export const MARK = { h: 4, below: 6, drips: 4, seg: 16 };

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

// Les mots-clés de la bulle (choix du propriétaire : quelques mots, pas de phrase).
export function markWords(state, id, kind, me) {
  if (kind === 'ice') {
    const f = iceForecast(state, id);
    return f.known ? `Glaces · dégel le ${formatDay(f.at)}` : `Glaces · dégel ${formatDay(f.from)} – ${formatDay(f.to)}`;
  }
  if (kind === 'embargo') return 'Embargo · navire marqué un an';
  if (kind === 'grudge') return `Gang hostile · ${Math.round(DARK.grudgeSeize * 100)} % de saisie · jusqu'au ${formatDay(me.grudge[id])}`;
  if (kind === 'strike') return `Grève des dockers · jusqu'au ${formatDay(state.strikes[id])}`;
  return `Marée noire · coque renforcée exigée des pétroliers · jusqu'au ${formatDay(hullBanUntil(state, id))}`;
}

// Gouttes de pétrole sous un tronçon (y = bas du trait).
function drips(g, x1, x2, y, u) {
  g.fillStyle = COLOR.ban;
  let i = 0;
  for (let x = x1 + 3.5 * u; x < x2 - 1.5 * u; x += 7 * u, i++) {
    const l = (i % 2 ? 2.6 : 3.8) * u, w = 1.35 * u;
    g.beginPath();
    g.moveTo(x - w, y - 0.5);
    g.quadraticCurveTo(x - w * 1.1, y + l * 0.7, x, y + l);
    g.quadraticCurveTo(x + w * 1.1, y + l * 0.7, x + w, y - 0.5);
    g.closePath(); g.fill();
  }
}

// Un tronçon [x1, x2] × [y, y + h] dans le motif de l'état.
function piece(g, kind, x1, x2, y, h, u) {
  g.fillStyle = COLOR[kind];
  if (kind === 'strike') {
    const d = 5 * u, s = 2.6 * u;
    for (let x = x1; x < x2; x += d + s) g.fillRect(x, y, Math.min(d, x2 - x), h);
    return;
  }
  if (kind === 'grudge') {
    const n = Math.max(2, Math.round((x2 - x1) / (h * 1.9))), step = (x2 - x1 - h) / (n - 1);
    for (let i = 0; i < n; i++) { g.beginPath(); g.arc(x1 + h / 2 + i * step, y + h / 2, h * 0.62, 0, Math.PI * 2); g.fill(); }
    return;
  }
  if (kind === 'ice') { // liseré de givre, comme le bord des glaces sur la carte
    g.fillStyle = '#ffffff'; g.fillRect(x1 - 0.8 * u, y - 0.8 * u, x2 - x1 + 1.6 * u, h + 1.6 * u);
    g.fillStyle = COLOR.ice;
  }
  g.fillRect(x1, y, x2 - x1, h);
  if (kind === 'ban') drips(g, x1, x2, y + h, u);
}

// Le trait sous le nom, sur un liseré crème, partagé en autant de tronçons que d'états.
export function drawUnderline(g, x1, x2, y, u, marks) {
  const h = MARK.h * u, gap = 2 * u, n = marks.length, w = (x2 - x1 - gap * (n - 1)) / n;
  g.save();
  g.fillStyle = CREAM;
  g.beginPath(); g.roundRect(x1 - 1.6 * u, y - 1.6 * u, x2 - x1 + 3.2 * u, h + 3.2 * u, 2 * u); g.fill();
  marks.forEach((kind, i) => { const a = x1 + i * (w + gap); piece(g, kind, a, a + w, y, h, u); });
  g.restore();
}

// Bulle au survol : une ligne par état, l'échantillon du trait puis les mots-clés.
let tip = null;
export function showPortTip(rows, clientX, clientY) {
  if (!rows.length) { hidePortTip(); return; }
  if (!tip) {
    tip = document.createElement('div');
    tip.className = 'game-tip port-tip';
    tip.setAttribute('role', 'tooltip');
    tip.dataset.noTr = ''; // les mots arrivent déjà traduits
    document.body.append(tip);
  }
  tip.replaceChildren(...rows.map(([kind, words]) => {
    const row = document.createElement('div'), c = document.createElement('canvas'), k = pixelRatio(), W = 26, H = 12;
    row.className = 'port-tip-row';
    c.width = Math.round(W * k); c.height = Math.round(H * k); c.style.width = `${W}px`; c.style.height = `${H}px`;
    const g = c.getContext('2d'); g.scale(k, k);
    g.fillStyle = CREAM; g.beginPath(); g.roundRect(0, 0, W, H - 2, 3); g.fill();
    piece(g, kind, 3, W - 3, 3, 4, 0.5);
    const t = document.createElement('span'); t.textContent = tr(words);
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
