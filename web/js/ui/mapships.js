// Navires sur la carte : petits sprites de profil en pixel art, un par modèle, tirés de SHIP_ART (futureships.js)
// (château, cheminée, grues, cuves, conteneurs…), dans le style choisi par le joueur :
//  fine   : contours colorés (le ton sombre de chaque matière), trois tons ;
//  chunky : contour encré partout, aplats.
// Chargé : coque aux couleurs de la compagnie, enfoncée. À vide : coque pâle avec une bande
// de la couleur de la compagnie à la flottaison, plus haute sur l'eau. La cheminée porte
// toujours la couleur de la compagnie. Les navires du joueur ont un liseré clair.
// En mer, le sillage dit l'allure (économique, de service, à plein régime : paceOf). À quai, plus de dessin : une
// étiquette au bout du nom du port (map.js, drawTag). Vues trois quarts et du dessus, au choix du joueur :
// mapheading.js, qui reprend ces repères.
import { artOf } from './futureships.js';
import { SHIP_TYPES } from '../data/ships.js';
import { slowShare } from '../sim/core.js';
import { ageYears } from '../sim/economy.js';
import { inspectionThreshold } from '../sim/incidents.js';
import { lostKnots } from '../sim/defects.js';
import { shipStyle, ramp, mix, rng } from './pixelship.js';
import { uiScale } from './scale.js';
import { reducedMotion } from './motion.js';

// Palette des navires de la carte (partagée avec les vues orientées, mapheading.js).
export const INK = '#1c2a33', PAPER = 'rgba(251,248,241,0.95)';
export const WHITE = '#f3efe4', GLASS = '#26343c', STEEL = '#9aa3a8', RED = '#c4362c', SOOT = '#1a1f23';
export const PALE = '#ece8dc', PALE_HI = '#f8f5ec';
// Conteneurs sur la carte : tons sourds, pour que la couleur de la compagnie se lise d'abord.
export const BOXES = ['#8a4a2a', '#7d8a90', '#e4dccb', '#2f5f63', '#a39274', '#5c6b70', '#c9b48a'];

const cache = new Map();

// Taille des navires et des noms de ports sur la carte pour un écran de 1920 × 1080 (×1,5 et
// 13 px, choix du propriétaire) ; sur un écran plus grand, tout grandit avec l'interface (uiScale :
// ×1,33 en 2560 × 1440, réglable dans le menu ☰). ui : facteur des autres textes de la carte.
const MAP_SHIPS = 1.5, CITY_PX = 13;
export function mapSize() {
  const ui = uiScale();
  return { ship: MAP_SHIPS * ui, city: Math.round(CITY_PX * ui), ui };
}

// Les navires grandissent quand on zoome (choix du propriétaire, 2026-11-30 : « pixels doublés ») : même dessin,
// pixels ×1, ×2 puis ×3 (toujours entiers, donc nets), moins vite que la carte (la racine du zoom arrondie) :
// ×1 jusqu'à 2,25 fois le zoom de la vue du monde, ×2 jusqu'à 6,25 fois, ×SHIP_ZOOM_MAX au-delà.
const SHIP_ZOOM_MAX = 3;
export function shipZoom(scale, minScale) {
  const r = Math.max(1, scale / (minScale || scale));
  return Math.min(SHIP_ZOOM_MAX, Math.round(Math.sqrt(r)));
}

// Allure d'un navire en mer, pour son sillage : 'eco' dès que l'allure économique rapporte de la vertu (slowShare, le
// bonus montré sous le curseur), 'full' au haut du curseur (sa vitesse maximale, arrondie au demi-nœud), 'service' entre
// les deux. Relative au navire : un porte-conteneurs en vitesse économique ne paraît pas plus pressé qu'un caboteur à
// plein régime.
export function paceOf(typeId, speed) {
  const T = SHIP_TYPES[typeId];
  if (!T || !speed) return 'service';
  return speed >= T.maxSpeed - 0.3 ? 'full' : slowShare(speed, T.speed) > 0 ? 'eco' : 'service';
}

// Suie d'un navire (choix du propriétaire, 2026-12-04 : « les vieux navires et les navires abîmés doivent se sentir ») :
// 0 net ; 1 vieux (l'âge où les inspecteurs deviennent plus exigeants) ou usé (sous le seuil d'inspection) ; 2 avarié
// (les avaries des machines lui coûtent au moins SOOT_KNOTS nœuds : carnet d'avaries, sim/defects.js). La fumée noire
// prévient.
const SOOT_KNOTS = 1;
export function sootOf(state, ship) {
  const age = ageYears(state, ship) || 0, c = ship.condition ?? 100;
  if (lostKnots(ship) >= SOOT_KNOTS) return 2;
  return inspectionThreshold(age) > inspectionThreshold(0) || c < inspectionThreshold(age) ? 1 : 0;
}

// Fumée d'un navire en mer : noire et visible à toute distance s'il est vieux ou usé (la fumée noire dit l'âge, guide
// de style), grise et fournie à plein régime, grise et légère de près en allure de service, aucune en allure
// économique. n bouffées, teinte rgb, opacité a, taille big, portée reach (pixels de base) ; null : pas de fumée.
export function smokePlan(pace, soot, near) {
  if (soot) return { n: (pace === 'full' ? 7 : 6) + (soot > 1 ? 1 : 0), rgb: soot > 1 ? '20,21,24' : '44,47,51', a: soot > 1 ? 1 : 0.9, big: soot > 1 ? 2.4 : 1.9, reach: pace === 'full' ? 15 : 13 };
  if (pace === 'full') return { n: 5, rgb: '150,160,165', a: 0.85, big: 1.45, reach: 10 };
  if (pace === 'service' && near) return { n: 3, rgb: '150,160,165', a: 0.7, big: 1, reach: 7 };
  return null;
}

// Mesures d'un dessin de la carte : longueur en pixels (Ls), facteur d'agrandissement (s), hauteurs (V), colonnes (col).
// Gros pixels : moitié moins de pixels, affichés deux fois plus gros, pour le même encombrement à l'écran. Plus grand
// (size) : plus de pixels (même dessin, plus détaillé) ; les gros pixels passent aussi de 2 à 3 pixels d'écran, pas
// au-delà (cpx).
export function shipDims(A, fine, size = 1) {
  const cpx = size >= 1.25 ? 3 : 2;
  const s = fine ? size : (size * 2) / cpx;
  const L1 = fine
    ? Math.round(19 + A.L * 0.066)
    : Math.round(10 + A.L * 0.034);
  const Ls = Math.round(L1 * s);
  return {
    cpx, s, L1, Ls,
    small: L1 < 18, // peu de pixels : on simplifie (fenêtres, flèches de grue…)
    V: (n) => Math.max(1, Math.round(n * s)), // hauteurs : suivent l'agrandissement
    col: (fr) => Math.max(0, Math.min(Ls - 1, Math.round(fr * (Ls - 1)))),
  };
}

/**
 * Sprite (canevas, 1 pixel = 1 pixel du dessin) et repères : waterline (ligne de flottaison),
 * stern / bow (colonnes de la poupe et de l'étrave), funnel ([x, y] du haut de la cheminée).
 */
export function mapShipSprite(typeId, color, laden, own) {
  const st = shipStyle(), sz = mapSize().ship;
  const key = `${st}|${sz}|${typeId}|${color}|${laden ? 1 : 0}|${own ? 1 : 0}`;
  let spr = cache.get(key);
  if (!spr) { spr = build(typeId, color, laden, own, st === 'fine', sz); cache.set(key, spr); }
  return spr;
}

function build(typeId, color, laden, own, fine, size = 1) {
  const A = artOf(typeId);
  const { cpx, s, L1, Ls, V, small, col } = shipDims(A, fine, size);
  const r = rng(typeId);
  const px = new Map(); // "x,y" → couleur ; y = 0 : haut de la coque, négatif au-dessus
  const set = (x, y, c) => { if (x >= 0 && x < Ls) px.set(`${x},${y}`, c); };
  const get = (x, y) => px.get(`${x},${y}`);
  const CO = ramp(color), CL = A.livery;
  const gear = CL.gear && CL.gear !== '#f7f7f3' && CL.gear !== '#f6f4ee' && CL.gear !== '#f1eee6' ? CL.gear : '#d8d4c8';

  // ---------- Coque ----------
  const hr = V(L1 >= 30 ? 4 : L1 >= 20 ? 3 : 2) + (laden ? 0 : V(1));
  for (let y = 0; y < hr; y++) {
    const bot = y === hr - 1;
    let xs = 0, xe = Ls - 1;
    if (A.box) xe = Ls - 1 - (y === 0 ? 1 : Math.round(y * 0.5));
    else xe = Ls - 1 - Math.round(y * (A.bow === 'straight' ? 1.2 : 0.9));
    if (A.stern === 'cruiser') xs = Math.round(y * 0.8); else if (bot) xs = V(1);
    for (let x = xs; x <= xe; x++) {
      let c;
      if (laden) c = y === 0 ? (fine ? CO[3] : CO[2]) : bot ? CO[1] : CO[2];
      else c = bot ? CO[2] : y === 0 && fine ? PALE_HI : PALE;
      set(x, y, c);
    }
  }
  const deckTop = -1; // première rangée au-dessus du pont
  // Navires de demain : jambes d'ailes portantes ou jupe de coussin d'air sous la coque.
  const lr = A.lift ? V(1) + (A.lift.kind === 'foil' ? V(1) : 0) : 0;
  if (A.lift?.kind === 'foil') for (const fr of A.lift.struts) for (let k = 0; k < lr; k++) for (let i = 0; i < (s >= 2 ? 2 : 1); i++) set(col(fr) + i, hr + k, '#5d6a72');
  if (A.lift?.kind === 'hover') for (let k = 0; k < lr; k++) for (let x = col(0.02) + k; x <= col(0.97) - k; x++) set(x, hr + k, '#2b2f33');

  // ---------- Château et cheminée ----------
  let funnel = null;
  const house = (hsp, bridge) => {
    let x1 = col(hsp.x), x2 = col(hsp.x + hsp.w);
    const minW = V(small ? 2 : 3);
    if (x2 - x1 + 1 < minW) x2 = x1 + minW - 1;
    const hh = V(Math.max(2, Math.min(small ? 3 : L1 >= 30 ? 6 : 5, Math.round(hsp.decks * 0.5) + (small ? 0 : 1))))
      + (hsp.band ? V(1) : 0); // sans cheminée : un pont de plus pour que le château se lise
    for (let k = 0; k < hh; k++) {
      const y = deckTop - k, top = k === hh - 1;
      const a = hsp.style === 'classic' && k >= hh - V(1) && hh > 2 ? x1 + V(1) : x1;
      for (let x = a; x <= x2; x++) set(x, y, WHITE);
      if (bridge && k === hh - V(1) && x2 - a >= 2) for (let x = a + 1; x <= x2; x++) set(x, y, GLASS);
      else if (!small && k > 0 && k < hh - V(1) && fine && (s === 1 || k % 2 === 1)) for (let x = a + 1; x < x2; x += 2) set(x, y, GLASS);
      // Sans cheminée : la bande aux couleurs de la compagnie, sous la passerelle.
      if (hsp.band && k >= hh - 2 * V(1) && k < hh - V(1)) for (let x = a; x <= x2; x++) set(x, y, CO[2]);
    }
    if (!hsp.noFunnel) {
      const fw = x2 - x1 >= V(4) ? V(2) : V(1), fx = x1, fh = V(hsp.style === 'classic' ? (small ? 2 : 3) : L1 >= 30 ? 3 : 2);
      const base = deckTop - hh + (hsp.style === 'classic' && hh > 2 ? V(1) : 0);
      for (let k = 0; k < fh; k++) for (let x = fx; x < fx + fw; x++) set(x, base - k, k >= fh - V(1) ? SOOT : CO[2]);
      funnel = [fx, base - fh];
    }
    return { x1, x2, hh };
  };
  if (A.aftHouse) house(A.aftHouse, false);
  const H = A.house ? house(A.house, true) : null;
  if (A.funnelTower) {
    const t = A.funnelTower, x = col(t.x);
    const th = A.box ? 0 : V(Math.max(2, Math.min(4, Math.round(t.h / 7))));
    const tw = V(1);
    for (let k = 0; k < th; k++) for (let i = 0; i < tw; i++) set(x + i, deckTop - k, WHITE);
    const base = deckTop - th - (A.box ? V(small ? 2 : 3) : 0), fh = V(2), fw = V(A.box ? 2 : 1);
    for (let k = 0; k < fh; k++) for (let i = 0; i < fw; i++) set(x + i, base - k, k >= fh - V(1) ? SOOT : CO[2]);
    funnel = [x, base - fh];
  }

  // ---------- Cargaison ----------
  if (A.box) {
    const rows = V(small ? 2 : 3);
    for (let k = 0; k < rows; k++) for (let x = col(0.02); x <= Ls - 2 - (k === rows - 1 ? V(1) : 0); x++) {
      let c = WHITE;
      if (k % V(2) === Math.floor(V(2) / 2) && k < rows - 1 && !small && x % V(2) === 0 && x < col(0.84)) c = '#c9c7bd';
      if (k === rows - 1 && x >= col(A.box.bridge)) c = GLASS;
      set(x, deckTop - k, c);
    }
  }
  if (A.hatches) {
    const hc = CL.hatch || '#3d5a4a';
    for (const [a, b] of A.hatches) for (let x = col(a) + 1; x <= col(b) - (small ? 0 : 1); x++) for (let k = 0; k < V(1); k++) if (!get(x, deckTop - k)) set(x, deckTop - k, hc);
  }
  if (A.project && laden && !small) for (const c of A.project) for (let x = col(c.x); x <= col(c.x + c.w); x++) for (let k = 0; k < V(1); k++) set(x, deckTop - V(1) - k, c.kind === 'boiler' ? '#e3b23c' : '#b4875a');
  if (A.containers) {
    const c = A.containers;
    const segs = c.segments || [[c.from, c.to], ...(c.aft ? [c.aft] : [])];
    const tr = V(Math.max(1, Math.min(small ? 2 : 4, Math.round(c.tiers * (small ? 0.3 : 0.45)))));
    for (const [a, b] of segs) {
      for (let x = col(a); x <= col(b); x += 2) {
        const rows = laden ? tr - (r() < 0.25 ? V(1) : 0) : (r() < 0.3 ? V(1) : 0);
        for (let k = 0; k < rows; k++) {
          const bc = BOXES[Math.floor(r() * BOXES.length)];
          set(x, deckTop - k, bc); if (x + 1 <= col(b)) set(x + 1, deckTop - k, fine ? mix(bc, INK, 0.18) : bc);
        }
      }
    }
  }
  const aft = A.aftHouse || A.house;
  if (A.tanker || A.chem) {
    const start = aft ? col(aft.x + aft.w) + 1 : 2;
    const q = V(1), tk = A.chem ? Math.max(3, V(3)) : 3;
    for (let x = start; x <= Ls - 3; x++) for (let k = 0; k < q; k++) if (!get(x, deckTop - k)) set(x, deckTop - k, A.chem && fine ? (x % tk < tk / 3 ? '#e3b23c' : x % tk < (2 * tk) / 3 ? '#3a78b5' : STEEL) : STEEL);
    const mx = col(A.tanker ? A.tanker.manifold : A.chem.manifold);
    for (let i = 0; i < q; i++) for (let k = 0; k < q; k++) set(mx + i, deckTop - q - k, RED);
    if (A.chem && !small) for (let x = start + 2; x <= Ls - 4; x += tk) if (Math.abs(x - mx) > q) for (let k = 0; k < q; k++) set(x, deckTop - q - k, '#d6dadb');
  }
  if (A.spheres) {
    const sp = A.spheres, gap = ((sp.to - sp.from) * (Ls - 1)) / sp.count;
    const rr = Math.max(1, Math.round(gap * 0.42));
    for (let k = 0; k < sp.count; k++) {
      const cx = sp.from * (Ls - 1) + gap * (k + 0.5);
      for (let dy = 0; dy <= rr; dy++) for (let x = Math.round(cx - rr); x <= Math.round(cx + rr - 1); x++) {
        const nx = (x + 0.5 - cx) / rr, ny = dy / (rr + 0.5);
        if (nx * nx + ny * ny > 1.05) continue;
        set(x, deckTop - dy, fine && nx > 0.35 ? '#c8c7bd' : '#ecebe4');
      }
    }
  }
  if (A.cylinders) {
    const cy = A.cylinders, gap = ((cy.to - cy.from) * (Ls - 1)) / cy.count, rows = V(small ? 1 : 2);
    for (let k = 0; k < cy.count; k++) {
      const a = Math.round(cy.from * (Ls - 1) + gap * k), b = Math.round(cy.from * (Ls - 1) + gap * (k + 1)) - V(2);
      for (let j = 0; j < rows; j++) for (let x = a + (j === rows - 1 && rows > 1 ? 1 : 0); x <= b - (j === rows - 1 && rows > 1 ? 1 : 0); x++) set(x, deckTop - j, fine && j < rows / 2 ? '#c9ccc6' : '#dfe2dd');
    }
  }
  // ---------- Apparaux ----------
  for (const g of A.gear || []) {
    const x = col(g.x);
    if (g.kind === 'duct') { // hélice carénée : un anneau aux couleurs de la compagnie
      const d = V(small ? 2 : 3);
      for (let k = 0; k < d; k++) for (let i = 0; i < d; i++) set(x + i, deckTop - V(1) - k, (k === 0 || k === d - 1 || i === 0 || i === d - 1) ? CO[2] : SOOT);
      for (let k = 0; k < V(1); k++) set(x + (d >> 1), deckTop - k, STEEL);
      continue;
    }
    if (g.kind === 'wing') { // voile rigide : un pan blanc haut et étroit, haut aux couleurs de la compagnie
      const w = Math.max(1, Math.round(((g.chord || 10) / A.L) * (Ls - 1) * 0.8)), hgt = V(small ? 3 : Math.min(7, Math.round(g.h / 5)));
      const x1 = x - (w >> 1);
      const y0 = deckTop - (A.box ? V(small ? 2 : 3) : 0); // transporteur de voitures : sur le toit
      for (let k = 0; k < hgt; k++) for (let i = 0; i < w; i++) set(x1 + i, y0 - k, g.band && k >= hgt - V(1) ? CO[2] : fine && i === w - 1 && w > 1 ? '#d9ddd8' : '#f4f5f0');
      continue;
    }
    if (g.kind === 'mast') {
      const hgt = V(small ? 1 : 2);
      for (let k = 0; k < hgt; k++) set(x, deckTop - k, fine ? '#e8e4d6' : WHITE);
      continue;
    }
    const post = V(g.kind === 'heavy' ? (small ? 3 : 5) : g.kind === 'derrick' ? (small ? 2 : 3) : (small ? 1 : 2));
    const pw = s >= 2 ? 2 : 1; // le fût s'épaissit quand on agrandit beaucoup
    for (let k = 0; k < post; k++) for (let i = 0; i < pw; i++) set(x + i, deckTop - k, gear);
    if (!small) { // flèche : un trait en diagonale, plus long quand on agrandit
      const dir = g.aft ? -1 : (g.dir ?? 1), top = deckTop - post + 1, o = dir > 0 ? pw - 1 : 0;
      const jib = V(g.kind === 'heavy' ? 2 : 1);
      for (let i = 1; i <= jib; i++) set(x + o + dir * i, top - i, gear);
      if (g.kind === 'heavy') for (let i = 0; i < V(1); i++) set(x + o + dir * jib, top - jib + 1 + i, null);
    }
  }

  // ---------- Contour, liseré, mise en canevas ----------
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [k, c] of px) {
    if (!c) { px.delete(k); continue; }
    const [x, y] = k.split(',').map(Number);
    minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  const pad = own ? 2 : 1;
  const w = maxX - minX + 1 + pad * 2, h = maxY - minY + 1 + pad * 2;
  const cell = new Array(w * h).fill(null);
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? null : cell[y * w + x]);
  for (const [k, c] of px) { const [x, y] = k.split(',').map(Number); cell[(y - minY + pad) * w + (x - minX + pad)] = c; }
  const fill = cell.slice();
  const outline = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (fill[y * w + x]) continue;
    const below = at(x, y + 1), above = at(x, y - 1), left = at(x - 1, y), right = at(x + 1, y);
    const n = below || left || right || above;
    if (!n) continue;
    outline.push([x, y, fine ? mix(n, INK, below && !above ? 0.62 : 0.8) : INK]);
  }
  for (const [x, y, c] of outline) cell[y * w + x] = c;
  if (own) { // liseré clair autour des navires du joueur
    const ring = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!cell[y * w + x] && (at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1))) ring.push([x, y]);
    for (const [x, y] of ring) cell[y * w + x] = PAPER;
  }
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = cell[y * w + x]; if (c) { g.fillStyle = c; g.fillRect(x, y, 1, 1); } }
  const ox = pad - minX, oy = pad - minY;
  return {
    canvas: cv, w, h, px: fine ? 1 : cpx, size, waterline: hr + lr - 1 + oy + 1, stern: ox, bow: Ls - 1 + ox,
    funnel: funnel ? [funnel[0] + ox, funnel[1] + oy] : null, house: H,
  };
}


/**
 * Dessine un navire sur la carte, centré sur (x, y) (pixels CSS), en pixels d'écran entiers.
 * opts : left (cap vers l'ouest : sprite retourné), moving, speed (nœuds), pace (paceOf), soot (sootOf), t (s), seed, smoke,
 * zoom (1, 2 ou 3 : taille des pixels selon le zoom de la carte, shipZoom).
 * Renvoie le demi-encombrement en pixels CSS : { hw, hh, r, k, top, mid } (k : pixels d'écran par pixel du dessin ; top, mid :
 * haut et milieu des pixels pleins, où pointe le fanion du navire choisi).
 */
export function drawMapShip(g, dpr, x, y, spr, { left = false, moving = false, speed = 0, pace = 'service', soot = 0, t = 0, seed = 0, smoke = false, zoom = 1 } = {}) {
  const k = Math.max(1, Math.round(dpr * spr.px * zoom)); // pixels d'écran par pixel du dessin
  const still = reducedMotion();
  const tt = still ? seed : t;
  const bob = moving && !still ? Math.round(Math.sin(tt * 2.4 + seed) * 0.6) : 0;
  const W = spr.w * k, H = spr.h * k;
  const dx = Math.round(x * dpr - W / 2), dy = Math.round(y * dpr - H / 2) + bob * k;
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = false;
  const dir = left ? 1 : -1; // le sillage part de la poupe, à l'opposé du cap
  const sx = (col) => (left ? dx + W - (col + 1) * k : dx + col * k); // colonne du sprite → x écran
  const dot = (X, Y, c) => { g.fillStyle = c; g.fillRect(X, Y, k, k); };
  if (moving && speed > 0) {
    // Sillage : écume à la flottaison derrière la poupe. Son allure se lit : en vitesse économique, un simple sillon
    // d'eau pâle, court et sans écume blanche ; en service, une traînée blanche ; à plein régime, une longue écume,
    // une vague d'étrave et de la fumée.
    const full = pace === 'full', eco = pace === 'eco';
    const u = spr.px / (spr.size || 1);                     // gros pixels : moitié moins de pixels
    const wy = dy + (spr.waterline - 1) * k - bob * k;      // dernière rangée de la coque
    const stern = sx(spr.stern);
    const flow = tt * (1.5 + speed / 6);                    // l'écume file vers l'arrière
    if (eco) {
      const len = Math.max(2, Math.round(3 / u));
      for (let d = 1; d <= len; d++) dot(stern + dir * d * k, wy, `rgba(225,240,246,${(0.6 * (1 - (d - 1) / len)).toFixed(2)})`);
    } else {
      const len = Math.max(4, Math.round((full ? 28 : 14) / u)); // en pixels du dessin
      const vivid = full ? 1 : 0.85, churn = Math.max(2, Math.round((full ? 5 : 3) / u));
      for (let d = 1; d <= len; d++) {
        const X = stern + dir * d * k, fade = 1 - (d - 1) / len;
        const ph = (((d * 0.37 - flow * 0.12 + seed) % 1) + 1) % 1;
        // Ombre bleutée sous l'écume : elle la détache d'une mer claire.
        dot(X, wy + k, `rgba(24,56,84,${(0.42 * fade * vivid).toFixed(2)})`);
        // Remous blanc derrière l'hélice (sur trois rangées à plein régime), puis une traînée qui se défait.
        if (d <= churn) {
          dot(X, wy, `rgba(255,255,255,${vivid.toFixed(2)})`); dot(X, wy - k, `rgba(255,255,255,${(0.9 * vivid).toFixed(2)})`);
          if (full) dot(X, wy - 2 * k, `rgba(255,255,255,${(0.8 * fade).toFixed(2)})`);
          continue;
        }
        if (ph < 0.6 + 0.3 * fade) dot(X, wy, `rgba(255,255,255,${(vivid * (0.45 + 0.55 * fade)).toFixed(2)})`);
        // Le sillage s'élargit en s'éloignant : quelques moutons plus bas, et au-dessus quand on va vite.
        if (d > 3 && d < len * 0.85 && ph > 0.55 && ph < 0.75) dot(X, wy + 2 * k, `rgba(255,255,255,${(0.7 * fade * vivid).toFixed(2)})`);
        if (full && d < len * 0.6 && (ph > 0.8 || ph < 0.15)) dot(X, wy - k, `rgba(255,255,255,${(0.75 * fade).toFixed(2)})`);
      }
    }
    // Vague d'étrave, à plein régime.
    if (full) { // une moustache d'écume devant l'étrave, l'eau blanche le long de l'avant, une gerbe qui saute
      const bow = sx(spr.bow), flick = Math.floor(tt * 6 + seed) % 2, n = Math.max(2, Math.round(2 / u));
      for (let i = 1; i <= n; i++) dot(bow - dir * k * i, wy, `rgba(255,255,255,${(1 - i / (n + 2)).toFixed(2)})`);
      for (let i = 1; i < n; i++) dot(bow - dir * k * i, wy - k, 'rgba(255,255,255,0.85)');
      dot(bow - dir * k * (flick ? 1 : 2), wy - 2 * k, 'rgba(255,255,255,0.7)');
      for (let i = 0; i <= n + 1; i++) dot(bow + dir * k * i, wy + k, 'rgba(255,255,255,0.8)');
    }
    // Fumée (smokePlan) : noire pour un vieux navire ou un navire usé, grise à plein régime, rien en allure économique.
    const fume = spr.funnel && smokePlan(pace, soot, smoke);
    if (fume) {
      const { n, rgb, a, big, reach } = fume;
      for (let i = 0; i < n; i++) {
        const ph = (tt * (full ? 0.9 : 0.7) + i / n + seed) % 1;
        const fx = sx(spr.funnel[0]) + dir * Math.round((ph * reach) / u) * k, fy = dy + (spr.funnel[1] - Math.round((ph * 5) / u)) * k;
        g.fillStyle = `rgba(${rgb},${((1 - ph * 0.8) * a).toFixed(2)})`;
        g.fillRect(fx, fy, k * (1 + Math.round((ph * 1.5 * big) / u)), k * (1 + Math.round((ph * big) / u)));
      }
    }
  }
  if (left) { g.translate(dx + W, dy); g.scale(-1, 1); g.drawImage(spr.canvas, 0, 0, W, H); } else g.drawImage(spr.canvas, dx, dy, W, H);
  g.restore();
  const hw = W / dpr / 2, hh = H / dpr / 2, b = inkBox(spr), mx = (b[0] + b[2]) / 2;
  return { hw, hh, r: Math.max(hw, hh), k, top: (dy + b[1] * H) / dpr, mid: (dx + (left ? 1 - mx : mx) * W) / dpr };
}

// Boîte des pixels pleins d'un dessin, en parts de sa taille [x0, y0, x1, y1] : un dessin tourné garde des marges vides,
// le fanion du navire choisi se pose au ras de la coque. Lue une fois par dessin (gardée sur le sprite).
export function inkBox(spr) {
  if (spr.inkBox) return spr.inkBox;
  const c = spr.canvas, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      if (d[(y * c.width + x) * 4 + 3] < 40) continue;
      if (x < x0) x0 = x; if (x >= x1) x1 = x + 1; if (y < y0) y0 = y; if (y >= y1) y1 = y + 1;
    }
  }
  return (spr.inkBox = x1 ? [x0 / c.width, y0 / c.height, x1 / c.width, y1 / c.height] : [0, 0, 1, 1]);
}
