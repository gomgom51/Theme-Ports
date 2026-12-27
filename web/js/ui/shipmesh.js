// Maquettes des navires de la carte (choix du propriétaire, 2026-12-23 : « more accurate and realistic models ») : chaque
// modèle de SHIP_ART, et ses générations futures (artOf), devient un petit volume en triangles, à ses vraies proportions et
// dans sa propre livrée. La compagnie n'y paraît que sur la cheminée (ou le toit du château d'un navire électrique) ; sa
// lumière sous la coque est dans ui/shiprender.js. Ni page ni carte ici : ce module tourne dans un travailleur de fond.
import { artOf } from './futureships.js';
import { rng, mix } from './pixelship.js';

// Tons de la carte : une couleur de livrée trop proche d'une couleur de compagnie (COLORS, ui/logos.js), et grande vue
// d'en haut, devient plus grise (demande du propriétaire, 2026-12-23, sur le pont vert du méthanier) ; les coques sombres
// s'éclaircissent un peu pour se lire à cinquante points de long. Écart CIEDE2000 visé : 16 et plus pour les grandes surfaces.
const TONES = {
  // ponts et panneaux
  '#4a7a56': '#66806f', '#5b7f6a': '#7b9084', '#3f6f62': '#5f7872',
  '#4c6478': '#727f86', '#4f5a4b': '#7a8272', '#5c6e55': '#838a78', '#3d5a4a': '#66776d', '#5a4c3a': '#7f6f5a', '#6b3a2c': '#805f52', '#6d5a3f': '#8d7d64', '#3d4a57': '#6b767f',
  // liserés, grues
  '#22a39a': '#6b8f90', '#1f9a96': '#6b7f84', '#0f6f76': '#6b7f84', '#1e8a6e': '#7a9489', '#b8382c': '#95635a', '#e8b23a': '#e3cfa2', '#e2ad35': '#dcc797',
  // coques et œuvres vives
  '#c44a2c': '#96594a', '#9b2f24': '#7d4038', '#722823': '#6f4038', '#5b1f2a': '#613542', '#4a2c2a': '#5d423d', '#285a4b': '#3f655a', '#244233': '#3b5749', '#2f6d8c': '#42677c',
  '#24435f': '#2c5f94', '#16365c': '#22548a', '#1d3a5e': '#2a5789', '#1f4e79': '#35678f', '#122a40': '#25496a', '#15202c': '#2a3745', '#16181b': '#22262b', '#1b1c1e': '#2c2d30', '#1e1f22': '#303136', '#24292d': '#2b3136', '#2f3438': '#3c444a',
  '#a8392b': '#96463a', '#a4362a': '#96463a', '#9c3328': '#96463a',
};
const tone = (c) => TONES[c] || c;
const BOXES = ['#ab564e', '#578a94', '#d5ab63', '#ece6d6', '#639178', '#6380a5', '#824d6e', '#c4814f', '#8b969a', '#ece6d6']; // conteneurs
const STEEL = '#b9c1c1', STEEL_HI = '#e3e6e2', GLASS = '#1d2a33', ROOF = '#fffdf6', RUST = '#7d5148', RUST_HI = '#95635a', BOAT = '#d08a62', SOLAR = '#33475a';

/** Longueur d'un modèle à l'écran, en points, à la vue du monde en 2560 × 1440 : les vrais rapports, adoucis. */
export const mapLength = (key) => { const { L } = artOf(key); return 3.1 * L ** 0.6 + (L < 120 ? 5 : 0); };

/**
 * Le volume d'un navire : { T : triangles { a, b, c, col, n }, L, B, H : hauteur du pont, funnel : bouche de la cheminée,
 * foot : contour à la flottaison }. profile : pour la vue de profil, des ailerons de passerelle plus courts, qui laissent
 * voir ses vitres. Repère en mètres, centré : x de la poupe à l'étrave, y en travers, z en hauteur (0 : l'eau).
 */
export function shipMesh(key, color, laden = true, profile = false) {
  const A = artOf(key), { L, B } = A, V = A.livery, T = [], model = key.split(/[~@#]/)[0], r = rng(key.split('#')[0]), next = key.includes('@');
  const PM = V.map || null; // peinture d'un chantier (data/paints.js) : ses tons vus d'en haut
  // Un peu plus large et plus haut que nature, pour se lire à cinquante points de long.
  const small = L < 120, wide = small ? 1.3 : L < 250 ? 1.2 : 1.1, tall = small ? 1.5 : 1.3, half = B / 2;
  const boxy = !!A.box, H = (A.D - (laden ? A.T : A.Tb) + (A.lift ? 0 : laden ? 2.5 : 3.6)) * tall;
  const hull = PM?.hull || tone(V.hull), boot = tone(V.boot), house0 = V.house;
  const trim = V.trim2 && V.trim2 !== '#b8382c' ? tone(V.trim2) : V.trim ? tone(V.trim) : boxy ? hull : '#ddd6c6';
  const deck = V.deck ? (A.spheres || A.cylinders ? '#86a08b' : tone(V.deck)) : boxy ? '#a9bcc0' : A.containers ? '#5b6a74' : next ? '#8f9a98'
    : model === 'frigorifique' ? '#98a19a' : model === 'colis_lourds' ? '#747c80' : B > 40 ? '#74544a' : '#7d5548';
  const tri = (a, b, c, col, n) => T.push({ a, b, c, col, n });
  const quad = (a, b, c, d, col) => { tri(a, b, c, col); tri(a, c, d, col); };
  const P = (x, y, z) => [x - L / 2, y * wide, z];
  const box = (x0, x1, y0, y1, z0, z1, col, top = col) => {
    quad(P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), top);
    quad(P(x0, y1, z0), P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), col);
    quad(P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1), P(x0, y0, z0), col);
    quad(P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1), P(x1, y0, z0), col);
    quad(P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0), col);
  };
  const boxAt = (cx, y, rx, ry, z0, z1, col, top) => box(cx - rx, cx + rx, y - ry, y + ry, z0, z1, col, top);

  // ---------- Coque : des couples de la poupe à l'étrave ----------
  const xbow = A.bow === 'xbow', round = A.stern === 'cruiser';
  const [bow, pw] = A.bow === 'clipper' ? [0.32, 1.6] : A.bow === 'straight' ? (L > 180 ? [0.2, 2] : [0.26, 1.9]) : A.bow === 'flared' ? (boxy ? [0.2, 2.2] : [0.24, 1.75]) : xbow ? [0.22, 1.9] : A.bow === 'plumb' ? (A.containers ? [0.22, 1.9] : [0.16, 2.3]) : A.spheres ? [0.2, 2] : B >= 42 ? [0.15, 2.4] : [0.18, 2.2];
  const hw = (x, k) => { // demi-largeur ; k : 0 à la flottaison, 1 au pont. Étrave inversée : plus longue sur l'eau que sur le pont
    const xb = xbow ? L * (1 - 0.05 * k) : L * (1 - (A.bow === 'plumb' ? 0.008 : A.bow === 'clipper' ? 0.08 : 0.035) * (1 - k)), fr = x / xb;
    if (fr >= 1) return 0;
    let w = half;
    if (fr > 1 - bow) w = half * (1 - ((fr - 1 + bow) / bow) ** (pw + (1 - k) * (xbow ? 0.2 : -0.35)));
    const st = round ? 0.14 : 0.07;
    if (fr < st) { const t = 1 - fr / st; w *= round ? Math.sqrt(1 - 0.82 * t * t) : 1 - 0.16 * t * t * (2 - k); }
    return w;
  };
  const xs = [];
  for (let i = 0; i <= 44; i++) xs.push(i < 30 ? (i / 30) * L * (1 - bow) : L * (1 - bow) + ((i - 30) / 14) * L * bow);
  const fcx = L * (small ? 0.87 : xbow ? 0.89 : 0.93), fc = A.fc ? (small ? 2.6 : 3.4) : 0, poop = A.sheer > 1 ? 1.6 : 0;
  const zTop = (x) => H + (x >= fcx ? fc : 0) + (x < L * 0.2 ? poop : 0);
  const edge = small ? 1 : 2.2, belly = A.lift ? H * 0.1 : laden ? Math.min(1.6, H * 0.14) : Math.min(H * 0.6, (A.T - A.Tb + 1.1) * tall);
  const low = PM?.low ? belly + (H - belly) * 0.36 : belly; // le ventre clair d'une baleine de Busan
  const bands = boxy ? [[0, belly, boot], [belly, low, PM?.low], [low, H * 0.5, hull], [H * 0.5, H * 0.7, A.box.band === 'company' ? color : PM ? hull : '#3c4f66'], [H * 0.7, H, hull]]
    : [[0, belly, boot], [belly, low, PM?.low], [low, H - edge, hull], [H - edge, H, trim]];
  for (let i = 0; i < xs.length - 1; i++) {
    const x0 = xs[i], x1 = xs[i + 1], zt = zTop((x0 + x1) / 2), w0 = hw(x0, 1), w1 = hw(x1, 1);
    for (const [z0, z1, col] of bands) if (z1 > z0) for (const s of [1, -1]) {
      const k0 = z0 / H, k1 = z1 / H, a = P(x0, s * hw(x0, k0), z0), b = P(x1, s * hw(x1, k0), z0), c = P(x1, s * hw(x1, k1), z1), d = P(x0, s * hw(x0, k1), z1);
      if (s > 0) quad(b, a, d, c, col); else quad(a, b, c, d, col);
    }
    if (zt > H) for (const s of [1, -1]) {
      const q = [P(x0, s * w0, H), P(x1, s * w1, H), P(x1, s * w1, zt), P(x0, s * w0, zt)];
      if (s > 0) quad(q[1], q[0], q[3], q[2], hull); else quad(...q, hull);
    }
    quad(P(x0, -w0, zt), P(x1, -w1, zt), P(x1, w1, zt), P(x0, w0, zt), deck);
    const e = boxy ? 1.7 : small ? 0.9 : B * 0.028; // pavois : un trait clair au bord du pont
    for (const s of [1, -1]) quad(P(x0, s * w0, zt + 0.1), P(x1, s * w1, zt + 0.1), P(x1, s * Math.max(0, w1 - e), zt + 0.1), P(x0, s * Math.max(0, w0 - e), zt + 0.1), boxy ? '#fbfaf5' : trim);
  }
  for (const [z0, z1, col] of bands) if (z1 > z0) { const a = hw(0, z0 / H), b = hw(0, z1 / H); quad(P(0, -a, z0), P(0, -b, z1), P(0, b, z1), P(0, a, z0), col); }

  // ---------- Château, cheminée, canots ----------
  let funnel = null;
  const stack = (x0, x1, w, z0, z1, foot = 0.45) => {
    const h = z1 - z0;
    box(x0, x1, -w, w, z0, z0 + h * foot, house0);
    box(x0, x1, -w, w, z0 + h * foot, z1, color);
    box(x0 + (x1 - x0) * 0.3, x0 + (x1 - x0) * 0.85, -w * 0.55, w * 0.55, z1, z1 + 1.6, '#1a1f23', '#30373c');
    funnel = [(x0 + x1) / 2 - L / 2, 0, z1];
  };
  const castle = (S, bridge) => {
    const classic = S.style === 'classic', a = S.x * L, b = (S.x + S.w) * L, own = !S.noFunnel;
    // Cheminée derrière le château (navires modernes) ou posée dessus (navires anciens).
    const x0 = own && !classic ? a + (b - a) * 0.36 : a, side = Math.max(half * 0.45, Math.min(half, hw(b, 1) + 1)), w = side * 0.76, n = Math.min(8, S.decks), h = S.decks * (small ? 3.7 : 4.2), dh = h / n, z = zTop(x0 + 1);
    let zz = z;
    for (let d = 0; d < n; d++) {
      const back = classic && d === n - 1 ? (b - x0) * 0.3 : 0; // la passerelle en retrait
      box(x0 + back, b, -w, w, zz, zz + dh * 0.45, house0);
      box(x0 + back + 0.2, b - 0.2, -w + 0.2, w - 0.2, zz + dh * 0.45, zz + dh * 0.8, d === n - 1 && bridge ? GLASS : '#a9b2b3');
      box(x0 + back, b, -w, w, zz + dh * 0.8, zz + dh, house0, ROOF);
      zz += dh;
    }
    if (bridge && profile) { // de profil : une rangée de vitres tout le long, l'aileron seulement à l'avant
      box(x0 + (classic ? (b - x0) * 0.3 : 0) + 0.4, b + 0.4, -w - 0.4, w + 0.4, zz - dh * 0.95, zz - dh * 0.3, GLASS);
      box(b - (b - x0) * 0.2, b + 1.4, -side, side, zz - dh * 0.4, zz + 0.4, house0, ROOF);
    } else if (bridge) { // ailerons de passerelle, d'un bord à l'autre
      box(b - (b - x0) * 0.42, b + 1, -side, side, zz - dh * 0.95, zz - dh * 0.55, GLASS);
      box(b - (b - x0) * 0.46, b + 1.4, -side - 0.6, side + 0.6, zz - dh * 0.55, zz + 0.6, house0, ROOF);
    }
    boxAt((x0 + b) / 2, 0, 0.8, 0.8, zz, zz + h * 0.35, '#6f7b80');
    if (S.band) box(x0 + 1, b - (b - x0) * 0.46, -w + 1, w - 1, zz, zz + 1.4, color); // sans cheminée : le toit aux couleurs de la compagnie
    if (own && classic) { const m = x0 + (b - x0) * 0.24, q = Math.max(1.7, (b - a) * 0.13); stack(m - q, m + q, w * 0.3, zz - dh, zz + (small ? 6 : 8), 0.2); }
    else if (own) stack(a, x0 - 0.2, w * 0.34, z, zz + h * 0.16);
    if (A.lifeboats === 'davit' && !S.noBoats) for (const s of [1, -1]) boxAt((x0 + b) / 2, s * (w + 1.2), Math.min(4, (b - x0) * 0.3), 1.2, z + dh, z + dh + 2.2, BOAT);
  };
  if (A.aftHouse) castle(A.aftHouse, false);
  if (A.house) castle(A.house, true);
  if (A.lifeboats === 'freefall' && !boxy && L > 150) boxAt(L * 0.02 + 3, half * 0.5, L * 0.014 + 1.6, B * 0.05, H, H + 4, BOAT);
  if (A.funnelTower && !boxy) { // cheminée à part : son bloc clair, puis la cheminée
    const F = A.funnelTower, x = (F.x + F.w / 2) * L, rx = F.w * L * 0.71, w = half * (A.containers ? 0.85 : 0.6), z = H + 8 + F.h * 0.72;
    box(x - rx, x + rx, -w, w, H, z, house0, '#e9e6da'); stack(x - rx * 0.7, x + rx * 0.7, half * 0.3, H, z + 6 + F.h * 0.72);
  }

  // ---------- Cargaison ----------
  if (boxy) { // transporteur de voitures : un toit plat, sa passerelle à l'avant, ses manches à air, sa rampe à la poupe
    box(0.4, 1.4, half * 0.12, half * 0.8, H * 0.1, H * 0.66, '#46525a');
    const b = (A.house ? A.house.x : A.box.bridge) * L; // la passerelle : un château sur le toit (castle) ou une bande vitrée
    if (!A.house) { box(b - 6, b + 12, -half * 0.8, half * 0.8, H, H + 5, house0, ROOF); box(b + 10, b + 12.6, -half * 0.84, half * 0.84, H + 1.4, H + 3.8, GLASS); }
    if (A.funnelTower) { const x = (A.funnelTower.x + A.funnelTower.w / 2) * L; for (const y of [-half * 0.38, half * 0.18]) { box(x, x + 7, y, y + 4, H, H + 5, color); box(x, x + 7, y, y + 4, H + 5, H + 7.6, '#1a1f23', '#30373c'); } funnel = [x + 3 - L / 2, 0, H + 8]; }
    for (let x = 34; x < b - 14; x += 13) for (const y of [-half * 0.77, half * 0.58]) box(x, x + 5, y, y + 3, H, H + 2.4, '#9aa5a8', '#c4cbca');
    for (let x = 40; x < b - 12; x += 30) box(x, x + 0.9, -half * 0.96, half * 0.96, H, H + 0.4, '#b4bab8');
    if (A.solar) for (let x = 38; x < b - 20; x += 15) box(x, x + 12, -half * 0.5, half * 0.5, H, H + 0.8, SOLAR, SOLAR); else box(L * 0.48, L * 0.56, -half / 2, half / 2, H, H + 0.5, '#8a999d');
  }
  if (A.hatches) {
    const hc = PM?.hatch || tone(V.hatch || '#4f5a4b'), hi = A.solar ? SOLAR : mix(hc, '#ffffff', 0.27), w = half * 0.67, open = !laden, n = A.hatchH > 2 ? 5.4 : 3.6;
    for (const [fa, fb] of A.hatches) {
      const a = fa * L, b = fb * L;
      box(a - 0.8, b + 0.8, -w - 0.8, w + 0.8, H, H + n * 0.45, mix(deck, '#1c2a33', 0.25));
      if (open) { // à vide : panneaux ouverts sur une cale sombre, repliés à chaque bout
        const e = Math.min(4, (b - a) * 0.16);
        box(a, b, -w, w, H + n * 0.45, H + n * 0.6, hc, '#262d33');
        for (const x of [a, b - e]) box(x, x + e, -w, w, H + n * 0.45, H + n + 2.4, hc, hi);
        continue;
      }
      box(a, b, -w, w, H + n * 0.45, H + n, hc, hi);
      const step = Math.max(3.6, (b - a) / Math.max(2, Math.round((b - a) / (small ? 4 : 5.6))));
      for (let x = a + step; x < b - 1; x += step) box(x - 0.5, x + 0.5, -w, w, H + n, H + n + 0.2, mix(hi, hc, 0.6));
      if (L > 150) box(a, b, -0.7, 0.7, H + n, H + n + 0.3, mix(hc, '#1c2a33', 0.15)); // panneaux en deux moitiés
    }
  }
  if (A.project && laden) for (const c of A.project) { // colis lourds : une chaudière, une caisse
    const a = c.x * L, b = (c.x + c.w) * L, w = half * 0.42;
    if (c.kind === 'boiler') { drum(a, b, 0, w, H + 3.4, '#d9c08c', '#c3a672'); for (const x of [a + 2, (a + b) / 2, b - 3]) box(x, x + 1.4, -w, w, H + 3, H + 4.6, '#5b666c'); } else box(a, b, -w, w, H + 3, H + 3 + c.h * 1.6, '#a88a68', '#c2a682');
  }
  if (A.containers) {
    const C = A.containers, segs = C.segments || [[C.from, C.to], ...(C.aft ? [C.aft] : [])], tiers = Math.max(1, Math.min(5, Math.round(C.tiers * 0.56))), lz = 5.2, cw = L > 250 ? 9.2 : 7.6;
    for (const [fa, fb] of segs) {
      const a = fa * L, b = fb * L, n = Math.max(1, Math.round((b - a) / 14.6)), step = (b - a) / n;
      for (let i = 0; i < n; i++) {
        const x0 = a + i * step, x1 = x0 + step - 1.8, wm = Math.min(hw(x0, 1), hw(x1, 1), half) - 1.2;
        if (wm < 2) continue;
        if (C.battery && Math.abs(fa - C.battery.at) < 0.001 && i === 0) { box(x0, x1, -wm, wm, H, H + lz, tone(C.battery.color), '#86a6a6'); continue; }
        if (!laden) { box(x0, x1, -wm, wm, H, H + 2.4, '#5a666d', '#8d999e'); continue; }
        const nb = Math.max(2, Math.round((wm * 2) / cw)), wy = (wm * 2) / nb, bay = Math.max(1, tiers - (r() < 0.35 ? 1 : 0) - (x0 > L * 0.82 && tiers > 2 ? 1 : 0));
        for (let j = 0; j < nb; j++) {
          const rows = Math.max(1, bay - (r() < 0.3 ? 1 : 0));
          let c = BOXES[(r() * BOXES.length) | 0];
          for (let t = 0; t < rows; t++) { if (r() < 0.55) c = BOXES[(r() * BOXES.length) | 0]; box(x0, x1, -wm + j * wy + 0.25, -wm + (j + 1) * wy - 0.25, H + t * lz, H + (t + 1) * lz, c); }
        }
      }
    }
  }
  const aft = A.aftHouse || A.house, from = aft ? (aft.x + aft.w) * L + 6 : 6;
  if (A.tanker) { // tuyauterie dans l'axe, collecteur en travers, ses deux grues à flexibles
    const mid = A.tanker.manifold * L, q = B / 58, mids = A.tanker.second ? [mid, A.tanker.second * L] : [mid], gap = A.house !== aft && A.house ? [A.house.x * L - 1, (A.house.x + A.house.w) * L + 1] : null;
    for (let x = from + 14; x < fcx - 8; x += 27 * Math.max(0.6, q)) if (!gap || x < gap[0] || x > gap[1]) box(x, x + 1.8, -half * 0.93, half * 0.93, H, H + 1.2, mix(deck, '#ffffff', 0.22));
    for (const y of [-6.5, -2.2, 2.2, 6.5]) for (const [a, b] of gap ? [[from, gap[0]], [gap[1], fcx - 3]] : [[from, fcx - 3]]) box(a, b, (y - 1.3) * q, (y + 1.3) * q, H + 1.2, H + 4, STEEL, STEEL_HI);
    for (const m of mids) {
      for (let i = -1.5; i <= 1.5; i++) box(m + i * 6 * q, m + i * 6 * q + 2.6 * q, -half * 0.9, half * 0.9, H + 3, H + 5, RUST, RUST_HI);
      for (const s of [1, -1]) box(m - 10 * q, m + 13 * q, s * half * 0.78 - 1.5 * q, s * half * 0.78 + 1.5 * q, H, H + 4.5, '#8f9a9c');
    }
    for (const s of [1, -1]) { boxAt(mid + 20 * q, s * half * 0.38, 2 * q, 2 * q, H, H + 22 * q, '#e9e4d6'); box(mid + 18 * q, mid + 44 * q, s * half * 0.38 - 1.2 * q, s * half * 0.38 + 1.2 * q, H + 20 * q, H + 22.4 * q, '#e9e4d6', ROOF); }
    if (B > 40) for (let i = 0; i < 28; i++) { const a = (i / 28) * 2 * Math.PI, R = 11 * q; boxAt(L * 0.74 + Math.cos(a) * R, half * 0.48 + Math.sin(a) * R * 0.95, 1.5, 1.5, H + 0.3, H + 1, '#e8dfc4'); } // l'aire d'hélicoptère
  }
  if (A.chem) { // chimiquier : un faisceau de tuyaux de plusieurs couleurs, des petites citernes, des dômes d'accès
    const mid = A.chem.manifold * L, cols = ['#d8c48f', '#7f99a6', STEEL_HI, '#a87f74', STEEL_HI];
    cols.forEach((c, i) => box(from, fcx - 3, (i - 2) * 2.1 - 0.8, (i - 2) * 2.1 + 0.8, H + 1.6, H + 3.6, c));
    for (let x = from + 5; x < fcx - 5; x += 10.5) { box(x, x + 1.2, -half * 0.9, half * 0.9, H, H + 1.6, mix(deck, '#ffffff', 0.25)); for (const s of [1, -1]) boxAt(x + 5.2, s * half * 0.66, 1.7, 1.7, H, H + 2.6, '#dfe2dd'); }
    for (let i = -2; i <= 2; i++) box(mid + i * 3.4, mid + i * 3.4 + 1.5, -half * 0.9, half * 0.9, H + 3, H + 5, RUST, RUST_HI);
    for (const s of [1, -1]) drum(mid + 14, mid + 25, s * half * 0.42, 2.6, H + 1, '#eceae2', '#cfd3cf');
  }
  if (A.spheres) {
    const S = A.spheres, gap = ((S.to - S.from) * L) / S.count, R = Math.min(gap * 0.42, half * 0.9);
    for (let i = 0; i < S.count; i++) {
      const cx = (S.from * L) + gap * (i + 0.5);
      ring(cx, R, H, H + 9, '#e6e6de'); ring(cx, R + 0.9, H + 9, H + 12, '#93a5a6'); disc(cx, R + 0.9, R - 2, H + 12, '#a9b9b8');
      ball(cx, H + 11, R - 0.6, '#f4f2ea', 0.95); boxAt(cx, 0, 2.6, 2.6, H + 30, H + 33.4, '#98a3a6');
    }
    box(S.from * L - 6, S.to * L - gap * 0.35, -1.4, 1.4, H + 31, H + 33, '#aab4b6', '#dfe3df');
  }
  if (A.cylinders) { // gazier : cuves couchées sous leurs capots clairs, une passerelle au-dessus
    const S = A.cylinders, gap = ((S.to - S.from) * L) / S.count;
    for (let i = 0; i < S.count; i++) { const a = S.from * L + gap * i, b = a + gap - 5; drum(a, b, 0, half * 0.72, H + 1, '#eceae2', '#d5d8d2'); for (const x of [a + 4, (a + b) / 2, b - 5]) box(x, x + 1.4, -half * 0.74, half * 0.74, H, H + 2.4, '#8f9a9c'); }
    box(S.from * L, S.to * L - 6, -1.1, 1.1, H + half * 0.72 + 1.6, H + half * 0.72 + 3, '#aab4b6', '#dfe3df');
  }

  // ---------- Apparaux ----------
  const gearC = tone(V.gear || '#e9e4d6'), pale = ['#f1eee6', '#f6f4ee', '#f7f7f3', '#f2f1ec'].includes(V.gear) ? '#e3dcc9' : gearC, shade = mix(pale, '#1c2a33', 0.2);
  const crane = (x, dir, h, len, w = 1) => { // tourelle, cabine, flèche posée le long du navire
    boxAt(x, 0, 2.4 * w, 2.4 * w, H, H + h * 0.75, shade, pale); boxAt(x, 0, 3.2 * w, 3.4 * w, H + h * 0.75, H + h, shade, mix(pale, '#ffffff', 0.35));
    const n = 9;
    for (let i = 0; i < n; i++) { const a = x + dir * (2 + (i * len) / n), b = x + dir * (2 + ((i + 1.15) * len) / n); box(Math.min(a, b), Math.max(a, b), -1.3 * w, 1.3 * w, H + h * 0.85 + i * 0.5 * w, H + h * 0.95 + i * 0.5 * w, shade, mix(pale, '#ffffff', 0.35)); }
  };
  for (const g of A.gear || []) {
    const x = g.x * L, dir = g.aft ? -1 : (g.dir ?? 1);
    if (g.kind === 'mast') boxAt(Math.min(x, L * 0.965), 0, small ? 0.6 : L * 0.0035, small ? 0.6 : L * 0.0035, zTop(x), zTop(x) + g.h * 1.4, '#efe9da');
    else if (g.kind === 'crane') crane(x, dir, g.h, Math.min(24, L * 0.13));
    else if (g.kind === 'heavy') crane(x, dir, g.h * 0.9, L * 0.2, 1.35);
    else if (g.kind === 'derrick') { // mât de charge : un fût, une vergue, deux cornes
      boxAt(x, 0, 1.1, 1.1, H, H + g.h * 1.45, pale); boxAt(x, 0, 1.1, B * 0.28, H + g.h * 1.3, H + g.h * 1.42, pale);
      const len = L * 0.13 * (g.boom || 0.7) * 1.4;
      for (const s of small ? [0] : [-1, 1]) box(Math.min(x, x + dir * len), Math.max(x, x + dir * len), s * B * 0.17 - 0.6, s * B * 0.17 + 0.6, H + 6, H + 7.3, pale);
    } else if (g.kind === 'dyna') { // voilier : un mât, sa voile carrée brassée et creusée par le vent, le haut aux couleurs de la compagnie
      const z0 = H + g.h * 0.12, z2 = H + g.h * 1.15, z1 = z0 + (z2 - z0) * 0.8, n = 6, at = (i, k) => { const u = (2 * i) / n - 1, w = (g.w / 2) * k; return [x + u * w * 0.45 + (1 - u * u) * 2.6 * k, u * w]; };
      boxAt(x, 0, 0.9, 0.9, H, z2 + 2, '#37444c');
      for (let i = 0; i < n; i++) for (const [a, b, ka, kb, col] of [[z0, z1, 1, 0.68, i % 2 ? '#eef3f3' : '#dfe7e9'], [z1, z2, 0.68, 0.55, color]]) {
        const p = P(...at(i, ka), a), q = P(...at(i + 1, ka), a), s = P(...at(i + 1, kb), b), t = P(...at(i, kb), b);
        quad(p, q, s, t, col); quad(q, p, t, s, col);
      }
    } else if (g.kind === 'fin') { // sa brigantine et ses focs : des triangles dans l'axe
      if (g.h) boxAt(x, 0, 0.7, 0.7, H, H + g.h * 1.1, '#37444c');
      if (g.sprit) box(x + g.sprit[0][0], x + g.sprit[1][0], -0.6, 0.6, H + 1.5, H + 3, '#37444c');
      for (const s of g.sails) { const [a, b, c] = s.pts.map(([m, z], i) => P(x + m, i === 2 ? 1.6 : 0, H + z * 1.1)); tri(a, b, c, '#e6edee'); tri(c, b, a, '#e6edee'); }
    } else if (g.kind === 'wing') { const z = H; boxAt(x, 0, (g.chord || 10) / 2, 1.5, z, z + g.h * 0.84, '#e9ece8', '#fbfbf7'); boxAt(x, 0, (g.chord || 10) / 2, 1.5, z + g.h * 0.84, z + g.h * 1.05, color); boxAt(x, 0, 2.4, 2.4, z, z + 1.6, '#8f9a9c'); }
    else if (g.kind === 'duct') for (const s of [1, -1]) { box(x - 1.2, x + 1.2, s * half * 0.45 - 2.7, s * half * 0.45 + 2.7, H, H + 6.4, color); box(x - 1.5, x - 1.1, s * half * 0.45 - 1.9, s * half * 0.45 + 1.9, H + 0.9, H + 5.4, '#1a1f23'); }
  }
  if (!boxy && fc) boxAt(fcx + (L - fcx) * 0.24, 0, (L - fcx) * 0.08, B * 0.16, H + fc, H + fc + 2.2, '#7d8a90'); // guindeau

  // ---------- Navires de demain : portés par des ailes immergées ou un coussin d'air ----------
  if (A.lift) {
    const lz = A.lift.h * (A.lift.kind === 'foil' ? 1.1 : 0.9), n = T.length;
    for (let i = 0; i < n; i++) { const t = T[i]; t.a = up(t.a, lz); t.b = up(t.b, lz); t.c = up(t.c, lz); }
    if (funnel) funnel[2] += lz;
    if (A.lift.kind === 'foil') for (const f of A.lift.struts) for (const s of [1, -1]) box(f * L - L * 0.012, f * L + L * 0.012, s * half * 0.72 - 0.8, s * half * 0.72 + 0.8, 0, lz, '#5d6a72');
    else for (let i = 0; i < xs.length - 1; i++) for (const s of [1, -1]) { const q = [P(xs[i], s * hw(xs[i], 0), 0), P(xs[i + 1], s * hw(xs[i + 1], 0), 0), P(xs[i + 1], s * hw(xs[i + 1], 0), lz), P(xs[i], s * hw(xs[i], 0), lz)]; quad(...(s > 0 ? [q[1], q[0], q[3], q[2]] : q), '#2b2f33'); }
  }
  const foot = [...xs.map((x) => P(x, hw(x, 0), 0)), ...xs.slice().reverse().map((x) => P(x, -hw(x, 0), 0))];
  return { T, L, B: B * wide, H, funnel, foot };

  // ---------- Volumes ronds ----------
  function up(p, z) { return [p[0], p[1], p[2] + z]; }
  function ring(cx, R, z0, z1, col) { const n = 26, q = (a, z) => [cx - L / 2 + Math.cos(a) * R, Math.sin(a) * R, z]; for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI, b = ((i + 1) / n) * 2 * Math.PI; quad(q(b, z0), q(a, z0), q(a, z1), q(b, z1), col); } }
  function disc(cx, R, r0, z, col) { const n = 26, q = (a, p) => [cx - L / 2 + Math.cos(a) * p, Math.sin(a) * p, z]; for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI, b = ((i + 1) / n) * 2 * Math.PI; quad(q(a, R), q(b, R), q(b, r0), q(a, r0), col); } }
  function ball(cx, z, R, col, squash) {
    const n = 18, m = 9, pt = (i, j) => { const a = (i / n) * 2 * Math.PI, e = ((j / m) * Math.PI) / 2, v = [Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), Math.sin(e)]; return { p: [cx - L / 2 + v[0] * R, v[1] * R, z + v[2] * R * squash], v }; };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1), mid = [0, 1, 2].map((k) => (a.v[k] + b.v[k] + c.v[k] + d.v[k]) / 4); tri(a.p, b.p, c.p, col, mid); tri(a.p, c.p, d.p, col, mid); }
  }
  function drum(x0, x1, y, R, z, col, end) { // cuve couchée : un demi-cylindre et ses deux bouts
    const n = 10, q = (a, x) => [x - L / 2, (y + Math.cos(a) * R) * wide, z + Math.sin(a) * R];
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI, b = ((i + 1) / n) * Math.PI, m = (a + b) / 2, nn = [0, Math.cos(m), Math.sin(m)]; tri(q(a, x0), q(a, x1), q(b, x1), col, nn); tri(q(a, x0), q(b, x1), q(b, x0), col, nn); for (const x of [x0, x1]) tri([x - L / 2, y * wide, z], q(a, x), q(b, x), end); }
  }
}
