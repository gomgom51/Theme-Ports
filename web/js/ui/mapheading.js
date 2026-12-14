// Navires de la carte tournés vers leur cap (choix du propriétaire, 2026-12-04 : « les deux, au choix du joueur ») :
// ☰ → Affichage → Navires sur la carte : de profil (mapships.js), trois quarts (8 caps) ou du dessus (16 caps).
// Pas de dessin à la main par cap : chaque modèle de SHIP_ART (et ses générations futures, artKey) devient une petite
// maquette en cubes, avec les mêmes repères que le profil (coque, château, cheminée, cargaison, grues, voiles, ailes
// portantes), puis elle est rendue pixel par pixel pour chaque cap, sous l'angle de la vue : des pixels nets, jamais
// une image tournée (floue). Mêmes couleurs que le profil : coque de la compagnie chargé, pâle à vide, liseré clair
// pour les navires du joueur, les deux styles (fins et gros pixels).
// L'allure se lit dans les trois vues (paceOf) : sillon pâle sans écume en vitesse économique, sillage blanc en V en
// service, vague d'étrave et fumée grise à plein régime ; la fumée noire dit un vieux navire ou un navire usé (sootOf).
import { artOf } from './futureships.js';
import { shipStyle, ramp, mix, rng } from './pixelship.js';
import { mapSize, shipDims, smokePlan, inkBox, INK, PAPER, WHITE, GLASS, STEEL, RED, SOOT, PALE, PALE_HI, BOXES } from './mapships.js';
import { KEYS, read, write } from './storage.js';
import { reducedMotion } from './motion.js';

export const MAP_SHIP_VIEWS = [['side', 'De profil'], ['three', 'Trois quarts'], ['top', 'Du dessus']];
// Angle de la caméra au-dessus de l'horizon (°), nombre de caps dessinés, largeur de la coque (exagérée pour qu'elle
// se lise vue d'en haut), hauteurs (exagérées en trois quarts pour que la silhouette du profil reste).
const VIEWS = {
  three: { pitch: 30, dirs: 8, beam: 1.25, tall: 1.2 },
  top: { pitch: 62, dirs: 16, beam: 1.45, tall: 1 },
};
// Vue par défaut : du dessus (choix du propriétaire, 2026-12-07, à la place du profil choisi le 2026-12-04). Un choix
// déjà fait dans le menu ☰ reste le sien : seuls les joueurs qui n'ont jamais choisi changent de vue.
const DEFAULT_VIEW = 'top';

let view = null;
export function mapShipView() {
  if (view == null) { const v = read(KEYS.mapShipView); view = MAP_SHIP_VIEWS.some(([id]) => id === v) ? v : DEFAULT_VIEW; }
  return view;
}
export function setMapShipView(v) {
  view = MAP_SHIP_VIEWS.some(([id]) => id === v) ? v : DEFAULT_VIEW;
  write(KEYS.mapShipView, view);
}

// Direction de l'étrave à l'écran ([x, y], y vers le bas, non normée) pour le cap theta dans la vue v ('three' ou
// 'top') : le cap dessiné le plus proche, écrasé en hauteur par l'angle de la caméra (touches de ui/mapeggs.js).
export function headingDir(theta, v = mapShipView()) {
  const P = VIEWS[v] || VIEWS.three, step = (Math.PI * 2) / P.dirs, a = Math.round(theta / step) * step;
  return [Math.sin(a), -Math.cos(a) * Math.sin((P.pitch * Math.PI) / 180)];
}

// Cap à l'écran (0 = haut, sens horaire) d'un cap vrai à la latitude lat : la carte étire les longitudes (1/cos lat).
export function screenHeading(heading, lat) {
  return Math.atan2(Math.sin(heading) / Math.max(0.2, Math.cos((lat * Math.PI) / 180)), Math.cos(heading));
}

const models = new Map(), sprites = new Map();

// ---------- Maquette ----------
// Cubes (x le long du navire, poupe → étrave ; y en travers ; z en hauteur), chacun avec la couleur de ses flancs (s)
// et de son dessus (t). Mêmes règles que le profil (mapships.js, build) pour les longueurs, hauteurs et couleurs.
function model(key, color, laden, fine, size, beamK) {
  const id = `${key}|${color}|${laden ? 1 : 0}|${fine ? 1 : 0}|${size}|${beamK}`;
  let M = models.get(id);
  if (M) return M;
  const A = artOf(key);
  const { cpx, s, L1, Ls, V, small, col } = shipDims(A, fine, size);
  let Wb = Math.max(3, Math.round(Ls * (A.B / A.L) * beamK));
  if (Wb % 2 === 0) Wb++;
  const cy = (Wb - 1) / 2, half = Wb / 2, ym = Math.round(cy);
  const r = rng(key);
  const CO = ramp(color), CL = A.livery;
  const gear = CL.gear && !['#f7f7f3', '#f6f4ee', '#f1eee6'].includes(CL.gear) ? CL.gear : '#d8d4c8';
  const vox = new Map();
  const K = (x, y, z) => x + y * 1024 + z * 1048576;
  const put = (x, y, z, side, top = side) => { if (x >= 0 && x < Ls && y >= 0 && y < Wb && z >= 0) vox.set(K(x, y, z), { x, y, z, s: side, t: top }); };
  const has = (x, y, z) => vox.has(K(x, y, z));
  // Plan de la coque : étrave en ogive, poupe carrée (arrondie sur les navires anciens).
  const bowFr = A.box ? 0.1 : A.bow === 'straight' ? 0.24 : 0.2;
  const hw = (x) => {
    const fr = x / (Ls - 1);
    let w = half;
    if (fr > 1 - bowFr) { const t = (fr - (1 - bowFr)) / bowFr; w = half * Math.sqrt(Math.max(0, 1 - t * t)); }
    if (A.stern === 'cruiser' && fr < 0.08) { const t = 1 - fr / 0.08; w = Math.min(w, half * Math.sqrt(1 - t * t * 0.55)); }
    else if (x === 0) w = Math.min(w, half - 0.6);
    return w;
  };
  const inHull = (x, y, inset = 0) => Math.abs(y - cy) <= hw(x) - 0.35 - inset;

  // Navires de demain : jambes d'ailes portantes ou jupe de coussin d'air sous la coque, qui s'élève d'autant.
  const lr = A.lift ? V(1) + (A.lift.kind === 'foil' ? V(1) : 0) : 0;
  if (A.lift?.kind === 'foil') for (const fr of A.lift.struts) for (const y of [1, Wb - 2]) for (let z = 0; z < lr; z++) put(col(fr), y, z, '#5d6a72');
  if (A.lift?.kind === 'hover') for (let z = 0; z < lr; z++) for (let x = col(0.02) + z; x <= col(0.97) - z; x++) for (let y = 0; y < Wb; y++) if (inHull(x, y, z * 0.5)) put(x, y, z, '#2b2f33');

  // ---------- Coque ----------
  const hr = V(L1 >= 30 ? 4 : L1 >= 20 ? 3 : 2) + (laden ? 0 : V(1));
  const deck = laden ? CO[2] : PALE, rim = laden ? (fine ? CO[3] : CO[2]) : CO[2];
  for (let x = 0; x < Ls; x++) for (let y = 0; y < Wb; y++) {
    if (!inHull(x, y)) continue;
    const edge = !inHull(x, y, 1);
    for (let k = 0; k < hr; k++) {
      const top = k === hr - 1, bot = k === 0;
      const c = laden ? (top ? (fine ? CO[3] : CO[2]) : bot ? CO[1] : CO[2]) : bot ? CO[2] : top && fine ? PALE_HI : PALE;
      put(x, y, lr + k, c, edge ? rim : deck);
    }
  }
  const Z0 = lr + hr; // première couche au-dessus du pont

  // ---------- Château et cheminée ----------
  let funnel = null;
  const house = (hsp, bridge) => {
    const x1 = col(hsp.x);
    let x2 = col(hsp.x + hsp.w);
    const minW = V(small ? 2 : 3);
    if (x2 - x1 + 1 < minW) x2 = x1 + minW - 1;
    const hh = V(Math.max(2, Math.min(small ? 3 : L1 >= 30 ? 6 : 5, Math.round(hsp.decks * 0.5) + (small ? 0 : 1)))) + (hsp.band ? V(1) : 0);
    for (let k = 0; k < hh; k++) {
      const a = hsp.style === 'classic' && k >= hh - V(1) && hh > 2 ? x1 + V(1) : x1;
      const wings = k >= hh - V(1); // passerelle et ses ailerons : toute la largeur
      const inset = wings ? 0 : 1;
      for (let x = a; x <= x2; x++) for (let y = 0; y < Wb; y++) {
        if (!inHull(x, y, inset)) continue;
        let c = WHITE;
        if (bridge && wings && x > a && (x === x2 || !inHull(x, y, inset + 1))) c = GLASS;
        else if (!small && k > 0 && !wings && fine && (s === 1 || k % 2 === 1) && (x - a) % 2 === 1 && x < x2) c = GLASS;
        if (hsp.band && k >= hh - 2 * V(1) && k < hh - V(1)) c = CO[2]; // sans cheminée : la bande de la compagnie
        put(x, y, Z0 + k, c, fine ? '#fbf8ef' : WHITE);
      }
    }
    if (!hsp.noFunnel) {
      const fw = x2 - x1 >= V(4) ? V(2) : V(1), fh = V(hsp.style === 'classic' ? (small ? 2 : 3) : L1 >= 30 ? 3 : 2);
      const base = Z0 + hh - (hsp.style === 'classic' && hh > 2 ? V(1) : 0), fy = Math.max(0, Math.floor((fw - 1) / 2));
      for (let k = 0; k < fh; k++) for (let x = x1; x < x1 + fw; x++) for (let y = ym - fy; y <= ym + fy; y++) put(x, y, base + k, k >= fh - V(1) ? SOOT : CO[2], k >= fh - 1 ? SOOT : CO[2]);
      funnel = [x1 + fw / 2 - 0.5, cy, base + fh];
    }
  };
  if (A.aftHouse) house(A.aftHouse, false);
  if (A.house) house(A.house, true);
  if (A.funnelTower) {
    const t = A.funnelTower, x = col(t.x);
    const th = A.box ? 0 : V(Math.max(2, Math.min(4, Math.round(t.h / 7))));
    for (let k = 0; k < th; k++) put(x, ym, Z0 + k, WHITE);
    const base = Z0 + th + (A.box ? V(small ? 2 : 3) : 0), fh = V(2), fw = V(A.box ? 2 : 1);
    for (let k = 0; k < fh; k++) for (let i = 0; i < fw; i++) put(x + i, ym, base + k, k >= fh - V(1) ? SOOT : CO[2], SOOT);
    funnel = [x, cy, base + fh];
  }

  // ---------- Cargaison ----------
  if (A.box) { // transporteur de voitures : un grand coffre blanc, passerelle vitrée à l'avant
    const rows = V(small ? 2 : 3);
    for (let k = 0; k < rows; k++) for (let x = col(0.02); x <= Ls - 2 - (k === rows - 1 ? V(1) : 0); x++) for (let y = 0; y < Wb; y++) {
      if (!inHull(x, y)) continue;
      let c = WHITE;
      if (k % V(2) === Math.floor(V(2) / 2) && k < rows - 1 && !small && x % V(2) === 0 && x < col(0.84)) c = '#c9c7bd';
      if (k === rows - 1 && x >= col(A.box.bridge)) c = GLASS;
      put(x, y, Z0 + k, c, '#e6e2d6');
    }
  }
  if (A.hatches) {
    const hc = CL.hatch || '#3d5a4a';
    for (const [a, b] of A.hatches) for (let x = col(a) + 1; x <= col(b) - (small ? 0 : 1); x++) for (let y = 0; y < Wb; y++) {
      if (!inHull(x, y, Wb >= 9 ? 1.5 : 0.8)) continue;
      for (let k = 0; k < V(1); k++) if (!has(x, y, Z0 + k)) put(x, y, Z0 + k, hc, fine ? mix(hc, '#ffffff', y === ym ? 0.05 : 0.14) : hc);
    }
  }
  if (A.project && laden && !small) for (const c of A.project) for (let x = col(c.x); x <= col(c.x + c.w); x++) for (let y = 0; y < Wb; y++) {
    if (!inHull(x, y, 2)) continue;
    for (let k = 0; k < V(2); k++) put(x, y, Z0 + k, c.kind === 'boiler' ? '#e3b23c' : '#b4875a');
  }
  if (A.containers) { // piles de conteneurs : deux cubes de long, deux de large, hauteurs inégales
    const c = A.containers;
    const segs = c.segments || [[c.from, c.to], ...(c.aft ? [c.aft] : [])];
    const tr = V(Math.max(1, Math.min(small ? 2 : 4, Math.round(c.tiers * (small ? 0.3 : 0.45)))));
    for (const [a, b] of segs) for (let x = col(a); x <= col(b); x += 2) {
      const rows = laden ? tr - (r() < 0.25 ? V(1) : 0) : (r() < 0.3 ? V(1) : 0);
      for (let y0 = 0; y0 < Wb; y0 += 2) {
        const n = rows - (laden && r() < 0.2 ? V(1) : 0);
        for (let k = 0; k < n; k++) {
          const bc = BOXES[Math.floor(r() * BOXES.length)], bd = fine ? mix(bc, INK, 0.18) : bc;
          for (let y = y0; y < y0 + 2; y++) {
            if (inHull(x, y, 0.6)) put(x, y, Z0 + k, bc);
            if (x + 1 <= col(b) && inHull(x + 1, y, 0.6)) put(x + 1, y, Z0 + k, bd, fine ? mix(bc, INK, 0.12) : bc);
          }
        }
      }
    }
  }
  const aft = A.aftHouse || A.house;
  if (A.tanker || A.chem) { // tuyauterie le long du pont, manifold rouge au milieu
    const start = aft ? col(aft.x + aft.w) + 1 : 2;
    const q = V(1), tk = A.chem ? Math.max(3, V(3)) : 3, pw = Wb >= 11 ? 1 : 0;
    for (let x = start; x <= Ls - 3; x++) for (let y = ym - pw; y <= ym + pw; y++) for (let k = 0; k < q; k++) {
      const c = A.chem && fine ? (x % tk < tk / 3 ? '#e3b23c' : x % tk < (2 * tk) / 3 ? '#3a78b5' : STEEL) : STEEL;
      if (!has(x, y, Z0 + k)) put(x, y, Z0 + k, c, fine ? mix(c, '#ffffff', 0.25) : c);
    }
    const mx = col(A.tanker ? A.tanker.manifold : A.chem.manifold);
    for (let i = 0; i < q; i++) {
      for (let y = 0; y < Wb; y++) if (inHull(mx + i, y, 1)) for (let k = 0; k < q; k++) put(mx + i, y, Z0 + k, RED);
      for (let k = 0; k < q; k++) put(mx + i, ym, Z0 + q + k, RED);
    }
  }
  if (A.spheres) { // méthanier : dômes
    const sp = A.spheres, gap = ((sp.to - sp.from) * (Ls - 1)) / sp.count;
    const rr = Math.max(1, gap * 0.46), ry = Math.min(rr, half - 0.8);
    for (let k = 0; k < sp.count; k++) {
      const cx = sp.from * (Ls - 1) + gap * (k + 0.5);
      for (let x = Math.floor(cx - rr); x <= Math.ceil(cx + rr); x++) for (let y = 0; y < Wb; y++) for (let z = 0; z <= rr; z++) {
        const nx = (x - cx) / rr, ny = (y - cy) / (ry + 0.3), nz = (z + 0.5) / (rr * 0.85 + 0.5);
        if (nx * nx + ny * ny + nz * nz > 1) continue;
        put(x, y, Z0 + z, '#ecebe4', fine ? (nx + ny < -0.3 ? '#f8f7f1' : nx + ny > 0.5 ? '#cfcec4' : '#ecebe4') : '#ecebe4');
      }
    }
  }
  if (A.cylinders) { // gazier : cuves couchées
    const cyl = A.cylinders, gap = ((cyl.to - cyl.from) * (Ls - 1)) / cyl.count, rows = V(small ? 1 : 2), ry = half - 1.2;
    for (let k = 0; k < cyl.count; k++) {
      const a = Math.round(cyl.from * (Ls - 1) + gap * k), b = Math.round(cyl.from * (Ls - 1) + gap * (k + 1)) - V(2);
      for (let x = a; x <= b; x++) for (let y = 0; y < Wb; y++) for (let z = 0; z <= rows; z++) {
        const ny = (y - cy) / (ry + 0.3), nz = (z + 0.5) / (rows + 0.5);
        if (ny * ny + nz * nz <= 1) put(x, y, Z0 + z, '#dfe2dd', fine && y < cy ? '#eef0ec' : '#dfe2dd');
      }
    }
  }

  // ---------- Apparaux ----------
  for (const gr of A.gear || []) {
    const x = col(gr.x);
    if (gr.kind === 'duct') { // hélice carénée : un anneau aux couleurs de la compagnie, face à l'arrière
      const d = V(small ? 2 : 3);
      for (let k = 0; k < d; k++) for (let i = 0; i < d; i++) put(x, ym - (d >> 1) + i, Z0 + V(1) + k, (k === 0 || k === d - 1 || i === 0 || i === d - 1) ? CO[2] : SOOT, CO[2]);
      continue;
    }
    if (gr.kind === 'wing') { // voile rigide : un pan blanc haut et mince, haut aux couleurs de la compagnie
      const w = Math.max(1, Math.round(((gr.chord || 10) / A.L) * (Ls - 1) * 0.8)), hgt = V(small ? 3 : Math.min(7, Math.round(gr.h / 5)));
      const x1 = x - (w >> 1), y0 = Z0 + (A.box ? V(small ? 2 : 3) : 0);
      for (let k = 0; k < hgt; k++) for (let i = 0; i < w; i++) put(x1 + i, ym, y0 + k, gr.band && k >= hgt - V(1) ? CO[2] : '#f4f5f0', gr.band ? CO[2] : '#f4f5f0');
      continue;
    }
    if (gr.kind === 'mast') { for (let k = 0; k < V(small ? 1 : 2); k++) put(x, ym, Z0 + k, fine ? '#e8e4d6' : WHITE); continue; }
    const post = V(gr.kind === 'heavy' ? (small ? 3 : 5) : gr.kind === 'derrick' ? (small ? 2 : 3) : (small ? 1 : 2));
    for (let k = 0; k < post; k++) put(x, ym, Z0 + k, gear);
    if (!small) { // flèche : un trait en diagonale
      const dir = gr.aft ? -1 : (gr.dir ?? 1), jib = V(gr.kind === 'heavy' ? 2 : 1);
      for (let i = 1; i <= jib; i++) put(x + dir * i, ym, Z0 + post - 1 + i, gear);
    }
  }
  M = { vox: [...vox.values()], has, Ls, Wb, cy, funnel, px: fine ? 1 : cpx, size, fine, bowLen: bowFr * (Ls - 1) };
  models.set(id, M);
  return M;
}

// ---------- Rendu d'un cap ----------
const FACES = [[0, 0, 1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]]; // dessus et quatre flancs (le dessous ne se voit pas)
const N = 3; // échantillons par côté de face : pas de trou entre deux cubes, quel que soit l'angle
const LIGHT = [-0.6, -0.8]; // lumière du nord-ouest, comme sur la carte

function render(M, theta, pitch, tall, own) {
  const sf = Math.sin(theta), cf = Math.cos(theta), sp = Math.sin(pitch), cp = Math.cos(pitch);
  const cx0 = (M.Ls - 1) / 2;
  // Repère du navire → écran : x à droite, y vers le bas, d = profondeur (plus grand = plus près de l'œil).
  const proj = (U, V, Z) => {
    const gx = U * sf + V * cf, gy = -U * cf + V * sf;
    return [gx, gy * sp - Z * cp * tall, gy * cp + Z * sp];
  };
  const buf = new Map();
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const v of M.vox) {
    const U0 = v.x - cx0, V0 = v.y - M.cy;
    for (const [fx, fy, fz] of FACES) {
      if (M.has(v.x + fx, v.y + fy, v.z + fz)) continue;
      let c = v.t;
      if (!fz) {
        const ngx = fx * sf + fy * cf, ngy = -fx * cf + fy * sf;
        if (ngy * cp <= 0.02) continue; // flanc tourné vers le fond
        const l = ngx * LIGHT[0] + ngy * LIGHT[1];
        c = M.fine ? (l > 0.35 ? mix(v.s, '#ffffff', 0.1) : l < -0.35 ? mix(v.s, INK, 0.16) : v.s) : (l < -0.35 ? mix(v.s, INK, 0.12) : v.s);
      }
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const a = -0.5 + (i + 0.5) / N, b = -0.5 + (j + 0.5) / N;
        let U = U0, V = V0, Z = v.z;
        if (fz) { U += a; V += b; Z += 1; } else if (fx) { U += fx * 0.5; V += a; Z += 0.5 + b; } else { V += fy * 0.5; U += a; Z += 0.5 + b; }
        const [sx, sy, d] = proj(U, V, Z);
        const ix = Math.floor(sx + 0.5), iy = Math.floor(sy + 0.5), kk = ix + 4096 * iy, dd = d + (fz ? 0.02 : 0);
        const cur = buf.get(kk);
        if (!cur || dd > cur.d) buf.set(kk, { d: dd, c, ix, iy });
        if (ix < minX) minX = ix; if (ix > maxX) maxX = ix; if (iy < minY) minY = iy; if (iy > maxY) maxY = iy;
      }
    }
  }
  const pad = own ? 2 : 1;
  const w = maxX - minX + 1 + pad * 2, h = maxY - minY + 1 + pad * 2;
  const cell = new Array(w * h).fill(null);
  for (const e of buf.values()) cell[(e.iy - minY + pad) * w + (e.ix - minX + pad)] = e.c;
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? null : cell[y * w + x]);
  // Bouche-trous : un pixel vide entouré de pixels pleins prend la couleur de celui du dessus.
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if (!cell[y * w + x] && at(x - 1, y) && at(x + 1, y) && at(x, y - 1) && at(x, y + 1)) cell[y * w + x] = at(x, y - 1);
  // Contour et liseré : comme le profil (encre en gros pixels, ton sombre de la matière en pixels fins).
  const fill = cell.slice(), outline = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (fill[y * w + x]) continue;
    const below = at(x, y + 1), above = at(x, y - 1), n = below || at(x - 1, y) || at(x + 1, y) || above;
    if (n) outline.push([x, y, M.fine ? mix(n, INK, below && !above ? 0.62 : 0.8) : INK]);
  }
  for (const [x, y, c] of outline) cell[y * w + x] = c;
  if (own) {
    const ring = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!cell[y * w + x] && (at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1))) ring.push([x, y]);
    for (const [x, y] of ring) cell[y * w + x] = PAPER;
  }
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = cell[y * w + x]; if (c) { g.fillStyle = c; g.fillRect(x, y, 1, 1); } }
  const at2 = ([sx, sy]) => [sx - minX + pad, sy - minY + pad];
  return {
    canvas: cv, w, h, px: M.px, size: M.size, theta, pitch, half: M.Wb / 2, bowLen: M.bowLen,
    center: at2(proj(0, 0, 0)), stern: at2(proj(-cx0 - 0.5, 0, 0.3)), bow: at2(proj(cx0 + 0.5, 0, 0.3)),
    funnel: M.funnel ? at2(proj(M.funnel[0] - cx0, M.funnel[1] - M.cy, M.funnel[2])) : null,
  };
}

/** Sprite d'un navire pour la vue v ('three' ou 'top'), tourné vers le cap theta à l'écran (le plus proche des caps dessinés). */
export function headingSprite(key, color, laden, own, theta, v = mapShipView()) {
  const P = VIEWS[v] || VIEWS.three, st = shipStyle(), sz = mapSize().ship;
  const step = (Math.PI * 2) / P.dirs;
  const idx = ((Math.round(theta / step) % P.dirs) + P.dirs) % P.dirs;
  const id = `${v}|${st}|${sz}|${key}|${color}|${laden ? 1 : 0}|${own ? 1 : 0}|${idx}`;
  let spr = sprites.get(id);
  if (!spr) {
    spr = render(model(key, color, laden, st === 'fine', sz, P.beam), idx * step, (P.pitch * Math.PI) / 180, P.tall, own);
    sprites.set(id, spr);
  }
  return spr;
}

// Petit hasard stable (0 à 1) : l'écume se défait en paquets irréguliers, pas en tirets réguliers (les tirets sont
// ceux des routes).
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/**
 * Dessine un navire orienté, sa ligne de flottaison centrée sur (x, y), en pixels d'écran entiers.
 * opts : moving, speed (nœuds), pace (paceOf : 'eco', 'service', 'full'), soot (sootOf), t (s), seed, smoke (de près),
 * zoom (shipZoom).
 * Renvoie le demi-encombrement en pixels CSS : { hw, hh, r, k, beam } (k : pixels d'écran par pixel du dessin ; beam :
 * demi-largeur de la coque sur l'eau).
 */
export function drawHeadingShip(g, dpr, x, y, spr, { moving = false, speed = 0, pace = 'service', soot = 0, t = 0, seed = 0, smoke = false, zoom = 1 } = {}) {
  const k = Math.max(1, Math.round(dpr * spr.px * zoom)); // pixels d'écran par pixel du dessin
  const still = reducedMotion();
  const tt = still ? seed : t;
  const bob = moving && !still ? Math.round(Math.sin(tt * 2.4 + seed) * 0.6) : 0;
  const W = spr.w * k, H = spr.h * k;
  const dx = Math.round(x * dpr - spr.center[0] * k), dy = Math.round(y * dpr - spr.center[1] * k) + bob * k;
  const sp = Math.sin(spr.pitch), cp = Math.cos(spr.pitch);
  const gv = (a) => [Math.sin(a), -Math.cos(a) * sp]; // direction sur l'eau → écran
  const back = gv(spr.theta + Math.PI), side = gv(spr.theta + Math.PI / 2), fwd = gv(spr.theta);
  const S = (spr.size || 1) / spr.px; // pixels du dessin pour un pixel de base
  const full = moving && speed > 0 && pace === 'full', eco = pace === 'eco';
  // Flocon d'écume : un carré blanc, une ombre bleutée dessous qui le détache d'une mer claire.
  const flake = (X, Y, a, z) => {
    const x0 = dx + Math.round(X - z / 2) * k, y0 = dy + Math.round(Y - z / 2) * k;
    g.fillStyle = `rgba(20,52,80,${(0.45 * a).toFixed(2)})`; g.fillRect(x0, y0 + z * k, z * k, k);
    g.fillStyle = `rgba(255,255,255,${Math.min(1, a).toFixed(2)})`; g.fillRect(x0, y0, z * k, z * k);
  };
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = false;
  if (moving && speed > 0) {
    // Sillage : en vitesse économique, un court sillon d'eau pâle, sans écume blanche. Sinon un remous plein derrière
    // l'hélice, puis une traînée qui se défait et deux bras en V, plus ouverts et plus longs à plein régime.
    const fs = full ? Math.max(1, Math.round(S)) : Math.max(1, Math.floor(S * 0.75));
    const [sx0, sy0] = spr.stern, F = Math.floor(tt * (1.5 + speed / 6) * 1.6), sd = Math.floor(seed * 100);
    if (eco) {
      const len = Math.max(2, Math.round(3 * S)), z = Math.max(1, Math.floor(S * 0.75));
      for (let d = 1; d <= len; d++) {
        const x0 = dx + Math.round(sx0 + back[0] * d - z / 2) * k, y0 = dy + Math.round(sy0 + back[1] * d - z / 2) * k;
        g.fillStyle = `rgba(225,240,246,${(0.6 * (1 - (d - 1) / len)).toFixed(2)})`; g.fillRect(x0, y0, z * k, z * k);
      }
    } else {
      const len = Math.max(5, Math.round((full ? 30 : 15) * S * 0.8));
      const vivid = full ? 1 : 0.85, spread = full ? 0.5 : 0.32, hb = spr.half * 0.42;
      for (let d = 1; d <= len; d++) {
        const fade = 1 - (d - 1) / len, m = d - F + sd; // m glisse vers l'arrière avec le temps : l'écume file
        const cxw = sx0 + back[0] * d, cyw = sy0 + back[1] * d;
        const churn = d <= (full ? 3 : 2) * S;
        if (churn || hash(m) < 0.3 + 0.45 * fade) flake(cxw, cyw, vivid * (0.45 + 0.55 * fade), churn || d < len * 0.4 ? fs : Math.max(1, fs - 1));
        if (d < 2) continue;
        for (const sgn of [-1, 1]) {
          const hr = hash(m * 3.1 + sgn * 17);
          if (hr > 0.22 + 0.3 * fade) continue;
          const off = hb + d * spread + (hash(m * 5.3 + sgn) - 0.5) * 1.2;
          flake(cxw + side[0] * off * sgn, cyw + side[1] * off * sgn, vivid * (0.3 + 0.7 * fade), full && d < len * 0.55 ? fs : Math.max(1, fs - 1));
        }
      }
    }
    // Vague d'étrave (plein régime) : une moustache d'écume de chaque côté de l'étrave, qui frémit.
    if (full) {
      const [bx, by] = spr.bow, fl = Math.floor(tt * 6 + seed) % 2, n = Math.max(3, Math.round(2.5 * S));
      for (const sgn of [-1, 1]) for (let i = 0; i < n; i++) {
        if (i === n - 1 && !fl) continue;
        const dd = 0.5 + i * (fs + 0.6), tq = Math.max(0, 1 - dd / spr.bowLen);
        const off = spr.half * Math.sqrt(1 - tq * tq) + fs * 0.6 + i * 0.7;
        flake(bx + back[0] * dd + side[0] * sgn * off, by + back[1] * dd + side[1] * sgn * off, 1 - (i / n) * 0.35, fs);
      }
    }
  }
  g.drawImage(spr.canvas, dx, dy, W, H);
  if (full) { // gerbe d'embruns sur l'étrave, qui saute
    const fs = Math.max(1, Math.round(S)), f2 = Math.max(1, fs - 1), [bx, by] = spr.bow;
    const up = cp * 0.9 + 0.5, hop = Math.floor(tt * 5 + seed) % 3;
    flake(bx + fwd[0] * fs * 0.8, by + fwd[1] * fs * 0.8, 1, fs);
    flake(bx + fwd[0] * fs * 0.4 + side[0] * fs * 0.6, by + fwd[1] * fs * 0.4 - fs * up * (hop === 1 ? 2 : 1), 0.9, f2);
    flake(bx + fwd[0] * fs * 0.4 - side[0] * fs * 0.6, by + fwd[1] * fs * 0.4 - fs * up * (hop === 2 ? 2 : 1), 0.9, f2);
  }
  // Fumée (smokePlan) : noire pour un vieux navire ou un navire usé, grise à plein régime, rien en allure économique.
  const fume = moving && speed > 0 && spr.funnel && smokePlan(pace, soot, smoke);
  if (fume) {
    const u = 1 / S, { n, rgb, a, big, reach } = fume;
    for (let i = 0; i < n; i++) {
      const ph = (tt * (full ? 0.9 : 0.7) + i / n + seed) % 1;
      const rise = (ph * 6 * cp) / 0.87 / u;
      const X = spr.funnel[0] + (back[0] * ph * reach) / u, Y = spr.funnel[1] + (back[1] * ph * reach) / u - rise;
      const z = 1 + Math.round((ph * 1.5 * big) / u);
      g.fillStyle = `rgba(${rgb},${((1 - ph * 0.8) * a).toFixed(2)})`;
      g.fillRect(dx + Math.round(X - z / 2) * k, dy + Math.round(Y - z / 2) * k, k * z, k * z);
    }
  }
  g.restore();
  const hw = W / dpr / 2, hh = H / dpr / 2, b = inkBox(spr);
  // beam : demi-largeur de la coque (le clone de ui/mapeggs.js) ; top, mid : haut et milieu des pixels pleins (le fanion).
  return { hw, hh, r: Math.max(hw, hh), k, beam: (spr.half * k) / dpr, top: (dy + b[1] * H) / dpr, mid: (dx + ((b[0] + b[2]) / 2) * W) / dpr };
}
