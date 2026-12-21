// ÉCHANTILLONS (pas encore dans le jeu) : le QG stratégique vu en biais, du bout de la table, en pixel art.
// Un lancer de rayons au pixel du dessin : la pièce (sol, murs, horloges des grands ports), la table, les fauteuils.
import { ramp } from './pixelship.js';
import { BAYER } from './pixel.js';

const bay = (x, y) => BAYER[(y & 3) * 4 + (x & 3)] / 16;
const ints = new Map();
const I = (h) => {
  let v = ints.get(h);
  if (v === undefined) {
    const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16);
    v = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0; ints.set(h, v);
  }
  return v;
};
const mixI = (a, b, k) => {
  k = Math.max(0, Math.min(1, k));
  const r = (a & 255) + (((b & 255) - (a & 255)) * k), g = ((a >>> 8) & 255) + ((((b >>> 8) & 255) - ((a >>> 8) & 255)) * k);
  const bl = ((a >>> 16) & 255) + ((((b >>> 16) & 255) - ((a >>> 16) & 255)) * k);
  return ((255 << 24) | (Math.round(bl) << 16) | (Math.round(g) << 8) | Math.round(r)) >>> 0;
};
const rampCache = new Map();
const RP = (h) => { let v = rampCache.get(h); if (!v) { v = ramp(h).map(I); rampCache.set(h, v); } return v; };
const DEEP = I('#0b1218'), WARM = I('#fff1c8'), INK = I('#121b21');
const hash = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y, s) => noise(x, y, s) * 0.55 + noise(x * 2.1, y * 2.1, s + 7) * 0.3 + noise(x * 4.3, y * 4.3, s + 13) * 0.15;

const LOOKS = [
  { floor: 'concrete', base: '#6b6f70', wood: '#9a7448', inlay: '#5e4428', chair: '#5f666c', wall: '#4a5258' },
  { floor: 'planks', base: '#b89466', wood: '#86602f', inlay: '#e8dcc0', chair: '#3d6c97', wall: '#3c5266' },
  { floor: 'herring', base: '#7a5434', wood: '#5a3820', inlay: '#c9a24a', chair: '#2a3c5a', wall: '#34404e' },
  { floor: 'carpet', base: '#2a3f7c', wood: '#6e2a1a', inlay: '#d8a83a', chair: '#2c4c9e', wall: '#2c3446' },
  { floor: 'marble', base: '#e6e3dc', wood: '#24272c', inlay: '#c8ccd2', chair: '#ece6da', wall: '#5d6670' },
];

// La pièce, en mètres : x à droite (la longueur de la table), y en haut, z vers le fond. On se tient au grand côté.
const TX = 2.85, TZ = 2.0, TY = 0.76, SLAB = 0.07; // demi-longueur, demi-profondeur, hauteur du plateau
const RW = 4.6, RZ = TZ + 1.5; // murs : x = ±RW, fond z = RZ

function boxes() {
  const B = [];
  const add = (x0, y0, z0, x1, y1, z1, m, extra) => B.push({ a: [x0, y0, z0], b: [x1, y1, z1], m, ...extra });
  add(-TX, TY - SLAB, -TZ, TX, TY, TZ, 'table');
  add(-TX + 0.12, 0, -TZ + 0.12, TX - 0.12, TY - SLAB, TZ - 0.12, 'apron'); // le pied plein, en retrait
  // Fauteuils du côté d'en face : leur dossier capitonné nous regarde.
  for (const x of [-2.1, -0.7, 0.7, 2.1]) {
    const zs = TZ + 0.32;
    add(x - 0.28, 0.40, zs - 0.27, x + 0.28, 0.50, zs + 0.27, 'seat');
    add(x - 0.31, 0.5, zs - 0.27, x - 0.27, 0.68, zs + 0.27, 'arm');
    add(x + 0.27, 0.5, zs - 0.27, x + 0.31, 0.68, zs + 0.27, 'arm');
    add(x - 0.3, 0.0, TZ + 0.6, x + 0.3, 1.14, TZ + 0.7, 'back', { s: 1, ax: 'z' });
  }
  // Un fauteuil à chaque bout.
  for (const s of [-1, 1]) {
    const xs = s * (TX + 0.32), xb = s * (TX + 0.62);
    add(xs - 0.27, 0.40, -0.28, xs + 0.27, 0.50, 0.28, 'seat');
    add(xs - 0.27, 0.5, -0.31, xs + 0.27, 0.68, -0.27, 'arm');
    add(xs - 0.27, 0.5, 0.27, xs + 0.27, 0.68, 0.31, 'arm');
    add(Math.min(xb, xb + s * 0.1), 0.0, -0.3, Math.max(xb, xb + s * 0.1), 1.14, 0.3, 'back', { s, ax: 'x' });
  }
  return B;
}

function hitBox(o, d, bx) {
  let t0 = -Infinity, t1 = Infinity, ax = -1;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-9) { if (o[i] < bx.a[i] || o[i] > bx.b[i]) return null; continue; }
    let ta = (bx.a[i] - o[i]) / d[i], tb = (bx.b[i] - o[i]) / d[i];
    if (ta > tb) { const t = ta; ta = tb; tb = t; }
    if (ta > t0) { t0 = ta; ax = i; }
    if (tb < t1) t1 = tb;
    if (t0 > t1) return null;
  }
  if (t1 < 0 || t0 < 0) return null;
  const n = [0, 0, 0]; n[ax] = d[ax] > 0 ? -1 : 1; // la face touchée regarde vers le rayon
  return { t: t0, n };
}

/**
 * o : W, H, tier, shadow, top ('screen' | 'wood' | 'slate' | 'glass'), cam, pawns (couleurs des compagnies).
 * Renvoie { img, quad } : quad = les coins du plateau projetés (pixels du dessin).
 */
export function paintWarRoom3(o) {
  const W = o.W | 0, H = o.H | 0;
  const L = LOOKS[Math.max(0, Math.min(4, o.tier | 0))];
  const buf = new Uint32Array(W * H);
  const B = boxes();
  // Caméra : debout au bout de la table, un peu au-dessus.
  const CAMS = {
    a1: { e: [0, 6.6, -6.4], t: [0, 0.6, 0.45], fov: 29 },
    a2: { e: [0, 5.6, -7.2], t: [0, 0.6, 0.55], fov: 28 },
    a3: { e: [0, 7.4, -5.4], t: [0, 0.5, 0.35], fov: 31 },
    a4: { e: [0, 6.28, -3.91], t: [0, 0.76, 0.4], fov: 38 },
    a5: { e: [0, 4.77, -4.16], t: [0, 0.76, 0.3], fov: 38 },
  };
  const CAM = CAMS[o.cam] || CAMS.a4;
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const nrm = (a) => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const E = CAM.e, F = nrm(sub(CAM.t, E)), R = nrm(cross([0, 1, 0], F)), U = cross(F, R);
  const foc = (H / 2) / Math.tan((CAM.fov * Math.PI) / 360);
  const project = (p) => { const v = sub(p, E), z = dot(v, F); return [W / 2 + (dot(v, R) * foc) / z, H / 2 - (dot(v, U) * foc) / z]; };
  const LIGHTS = [[-1.9, 2.6, 0.2], [0, 2.6, 0.2], [1.9, 2.6, 0.2]];
  const glass = o.top === 'glass';

  const Fl = RP(L.base), Wd = RP(L.wood), Ch = RP(L.chair), Wl = RP(L.wall);
  const inlay = I(L.inlay);
  // La craie sur l'ardoise : flèches, cercles, croix et pointillés (les plans contre les concurrents).
  const seg = (x, z, ax, az, bx, bz) => { const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / l2)); return Math.hypot(x - ax - vx * t, z - az - vz * t); };
  const MARKS0 = [
    { k: 'arrow', a: [-1.2, -1.9], b: [0.5, -0.6] }, { k: 'arrow', a: [1.1, 1.9], b: [-0.3, 0.9] }, { k: 'circle', c: [0.55, -0.5], r: 0.22 },
    { k: 'cross', c: [-0.45, 1.0], r: 0.12 }, { k: 'dash', a: [-1.3, 0.2], b: [1.3, 0.45] }, { k: 'circle', c: [-1.2, -1.95], r: 0.14 },
    { k: 'arrow', a: [1.35, -2.3], b: [1.35, -1.2] }, { k: 'cross', c: [0.35, 2.25], r: 0.1 }, { k: 'circle', c: [-0.9, 2.2], r: 0.25 },
    { k: 'cross', c: [-1.35, -0.3], r: 0.1 }, { k: 'dash', a: [1.0, -0.2], b: [1.4, 0.9] },
  ];
  // Les marques sont dessinées pour une table en long (x ±1.7, z ±2.7) : on les tourne d'un quart pour la table en travers.
  const MARKS = MARKS0.map((m) => {
    const T = ([x, z]) => [z * (TX / 2.7) * 0.92, -x * (TZ / 1.7) * 0.85];
    return m.k === 'circle' || m.k === 'cross' ? { ...m, c: T(m.c) } : { ...m, a: T(m.a), b: T(m.b) };
  });
  const chalk = (x, z) => {
    let best = 9;
    for (const m of MARKS) {
      let d;
      if (m.k === 'circle') d = Math.abs(Math.hypot(x - m.c[0], z - m.c[1]) - m.r);
      else if (m.k === 'cross') d = Math.min(seg(x, z, m.c[0] - m.r, m.c[1] - m.r, m.c[0] + m.r, m.c[1] + m.r), seg(x, z, m.c[0] - m.r, m.c[1] + m.r, m.c[0] + m.r, m.c[1] - m.r));
      else {
        const [ax, az] = m.a, [bx, bz] = m.b;
        d = seg(x, z, ax, az, bx, bz);
        if (m.k === 'dash') { const vx = bx - ax, vz = bz - az, t = ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz); if (((t * 14) % 1) > 0.55) d = 9; }
        if (m.k === 'arrow') { const vx = bx - ax, vz = bz - az, l = Math.hypot(vx, vz), ux = vx / l, uz = vz / l, hx = bx - ux * 0.16, hz = bz - uz * 0.16; d = Math.min(d, seg(x, z, bx, bz, hx - uz * 0.09, hz + ux * 0.09), seg(x, z, bx, bz, hx + uz * 0.09, hz - ux * 0.09)); }
      }
      if (d < best) best = d;
    }
    if (best > 0.016) return 0;
    return hash(Math.floor(x * 260), Math.floor(z * 260), 5) > 0.3 ? 0.85 : 0.35; // le grain de la craie
  };
  // L'écran tactique (top 'screen') : verre bleu profond, quadrillage, radar et sa trace, unités (amies en cyan, les
  // concurrents en losanges à leurs couleurs), caps en pointillés, ligne de front, blocs de données.
  const SC = { base: I('#0a2656'), deep: I('#061938'), mid: I('#12387a'), grid: I('#17427f'), major: I('#2a64aa'),
    cyan: I('#4fc8f5'), bright: I('#c4f1ff'), amber: I('#ffc24a'), green: I('#5be39a'), red: I('#ff5a5a') };
  const foes = (o.pawns || []).slice(1).map(I);
  const RAD = { x: 1.95, z: 0.9 }, SWEEP = -0.6;
  const UNITS = [
    { k: 'foe', x: 2.3, z: 1.3, f: 0, hx: -0.5, hz: -0.25 }, { k: 'foe', x: 1.45, z: 0.45, f: 1, hx: -0.35, hz: 0.3 },
    { k: 'foe', x: -1.9, z: 1.45, f: 2, hx: 0.45, hz: -0.1 }, { k: 'own', x: 0.6, z: 1.55, hx: 0.5, hz: -0.2 },
    { k: 'own', x: -2.45, z: -0.6, hx: 0.3, hz: 0.45 }, { k: 'neutral', x: 2.55, z: -0.9 }, { k: 'own', x: 2.45, z: 0.1, hx: -0.2, hz: 0.4 },
    { k: 'foe', x: -0.6, z: 1.7, f: 0, hx: -0.3, hz: -0.25 },
  ];
  const screenCol = (x, z, py) => {
    const e = Math.min(TX - Math.abs(x), TZ - Math.abs(z));
    const r0 = Math.hypot(x / TX, z / TZ);
    let c = mixI(SC.mid, SC.base, Math.min(1, r0 * 0.9));
    if (e < 0.3) c = mixI(c, SC.deep, (0.3 - e) / 0.3 * 0.7);
    const gm = (v, st, w) => Math.abs(((v + 50 * st) % st) - st / 2) > st / 2 - w;
    if (gm(x, 1, 0.008) || gm(z, 1, 0.008)) c = mixI(c, SC.major, 0.7); else if (gm(x, 0.25, 0.005) || gm(z, 0.25, 0.005)) c = mixI(c, SC.grid, 0.7);
    // la règle graduée tout autour de l'écran
    if (e < 0.2) {
      const along = Math.abs(TX - Math.abs(x)) < Math.abs(TZ - Math.abs(z)) ? z : x, big = gm(along, 0.5, 0.008), small = gm(along, 0.1, 0.005);
      if ((big && e < 0.2) || (small && e < 0.16)) c = mixI(c, SC.cyan, 0.75);
      if (Math.abs(e - 0.2) < 0.006) c = mixI(c, SC.cyan, 0.5);
    }
    const lay = (col, k = 1) => { c = mixI(c, col, k); };
    // le radar : trois cercles, graduations, la trace qui tourne
    const rx = x - RAD.x, rz = z - RAD.z, rr = Math.hypot(rx, rz), ang = Math.atan2(rz, rx);
    if (rr < 0.95) {
      let da = SWEEP - ang; da = ((da % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      if (da < 1.1) lay(SC.cyan, 0.32 * (1 - da / 1.1));
      if (da < 0.03) lay(SC.bright, 0.8);
    }
    for (const R of [0.3, 0.6, 0.9]) if (Math.abs(rr - R) < 0.011) lay(SC.cyan, 0.85);
    if (Math.abs(rr - 0.9) < 0.05 && rr > 0.9 && Math.abs(((ang / (Math.PI / 12)) % 1 + 1) % 1 - 0.5) > 0.42) lay(SC.cyan, 0.7);
    if ((Math.abs(rx) < 0.007 || Math.abs(rz) < 0.007) && rr < 0.9) lay(SC.cyan, 0.45);
    // la ligne de front, en pointillés ambre, près du bord d'en face, et une zone hachurée
    { const lz = 1.72 - (x + TX) * 0.02; if (Math.abs(z - lz) < 0.012 && ((x + 10) % 0.22) < 0.13) lay(SC.amber, 0.9); }
    if (x < -1.2 && x > -2.7 && z > 0.6 && z < 1.25 && Math.abs(((x - z + 10) % 0.14) - 0.07) < 0.012) lay(SC.red, 0.35);
    if ((x < -1.2 && x > -2.7 && (Math.abs(z - 0.6) < 0.008 || Math.abs(z - 1.25) < 0.008)) || (z > 0.6 && z < 1.25 && (Math.abs(x + 1.2) < 0.008 || Math.abs(x + 2.7) < 0.008))) lay(SC.red, 0.7);
    // les unités
    for (const u of UNITS) {
      const dx = x - u.x, dz = z - u.z;
      if (u.hx !== undefined) { // cap en pointillés
        const L = Math.hypot(u.hx, u.hz), t = (dx * u.hx + dz * u.hz) / (L * L), perp = Math.abs(dx * u.hz - dz * u.hx) / L;
        if (t > 0.18 && t < 1 && perp < 0.008 && ((t * 12) % 1) < 0.6) lay(u.k === 'foe' ? SC.red : SC.cyan, 0.8);
      }
      const col = u.k === 'foe' ? (foes[u.f % Math.max(1, foes.length)] ?? SC.red) : u.k === 'own' ? SC.cyan : SC.green;
      if (u.k === 'foe') { const m = Math.abs(dx) + Math.abs(dz); if (m < 0.1) lay(m > 0.078 ? SC.bright : col, m > 0.078 ? 0.9 : 0.75); }
      else if (u.k === 'own') { const ex = Math.abs(dx), ez = Math.abs(dz); if (ex < 0.11 && ez < 0.07) lay(ex > 0.095 || ez > 0.055 ? SC.bright : col, ex > 0.095 || ez > 0.055 ? 0.9 : 0.35); }
      else { const ex = Math.abs(dx), ez = Math.abs(dz); if (ex < 0.07 && ez < 0.07) lay(ex > 0.055 || ez > 0.055 ? SC.green : SC.green, ex > 0.055 || ez > 0.055 ? 0.9 : 0.3); }
      // le bloc de données : deux lignes de « texte »
      if (dx > 0.15 && dx < 0.5 && Math.abs(dz) < 0.07) {
        const cx = Math.floor((dx - 0.15) / 0.03), row = dz > 0.005 ? 0 : dz < -0.015 ? 1 : -1;
        if (row >= 0 && Math.abs(dz - (row ? -0.04 : 0.035)) < 0.016 && hash(cx, row + Math.round(u.x * 10), 41) > 0.35 && cx < (row ? 8 : 11)) lay(u.k === 'foe' ? SC.amber : SC.bright, 0.7);
      }
    }
    // la cible verrouillée : des crochets autour du premier concurrent
    { const u = UNITS[0], dx = Math.abs(x - u.x), dz = Math.abs(z - u.z);
      if (dx < 0.2 && dz < 0.2 && (dx > 0.185 || dz > 0.185) && (dx > 0.12 && dz > 0.12)) lay(SC.amber, 0.95); }
    if (py & 1) c = mixI(c, SC.deep, 0.12); // balayage de l'écran
    return c;
  };
  // Le plateau
  const topCol = (x, z) => {
    const ex = TX - Math.abs(x), ez = TZ - Math.abs(z), e = Math.min(ex, ez);
    if (o.top === 'screen') { // l'écran : le cadre de bois du niveau, puis un cadre noir ; l'image est peinte à part
      if (e < 0.05) return e < 0.012 ? Wd[4] : Wd[1];
      const S = RP('#1d2228'); return e < 0.065 ? S[3] : e > 0.11 ? I('#4fc8f5') : S[0];
    }
    if (o.top === 'glass') { // table lumineuse : verre dépoli éclairé par-dessous, quadrillage léger, cadre d'acier
      if (e < 0.11) { const S = RP('#3a4048'); return e < 0.02 ? S[3] : e > 0.095 ? S[0] : S[1]; }
      const G = RP('#cfdde0');
      const gx = Math.abs(((x + 10) % 0.3) - 0.15) < 0.005, gz = Math.abs(((z + 10) % 0.3) - 0.15) < 0.005;
      let c = e > 0.35 ? G[2] : e > 0.2 ? mixI(G[2], G[1], 0.35) : mixI(G[2], G[1], 0.7);
      if (gx || gz) c = mixI(c, G[1], 0.5);
      return c;
    }
    if (o.top === 'slate') { // ardoise : les coups dessinés à la craie, à moitié effacés
      if (e < 0.07) return e < 0.015 ? Wd[3] : e > 0.06 ? Wd[0] : Wd[1];
      const S = RP('#2c3236');
      const n = fbm(x * 1.6, z * 1.6, 31), smear = fbm(x * 0.9 + 3, z * 0.9, 77);
      let c = n > 0.7 ? mixI(S[2], S[3], 0.2) : n < 0.26 ? mixI(S[2], S[1], 0.5) : S[2];
      if (smear > 0.62) c = mixI(c, I('#6f797e'), Math.min(0.3, (smear - 0.62) * 1.2)); // craie effacée
      const k = chalk(x, z);
      if (k) c = mixI(c, I('#ece9df'), k);
      return c;
    }
    // bois poli (ou pierre noire au dernier niveau), lames dans la longueur
    if (e < 0.05) return e < 0.012 ? Wd[4] : Wd[1];
    if (Math.abs(e - 0.09) < 0.008) return inlay;
    const pw = 0.42, plank = Math.floor((z + TZ) / pw), off = hash(plank, 3, 9) * 9;
    const g = noise((z + TZ) * 26, (x + off) * 0.7, plank) * 0.7 + noise((z + TZ) * 70, (x + off) * 2, plank + 5) * 0.3, seam = ((z + TZ) % pw) < 0.008;
    if (seam) return Wd[0];
    return g > 0.68 ? mixI(Wd[2], Wd[3], 0.6) : g < 0.3 ? mixI(Wd[2], Wd[1], 0.7) : Wd[2];
  };
  const floorCol = (x, z) => {
    if (L.floor === 'concrete') { const n = fbm(x * 1.5, z * 1.5, 3); return (Math.abs(x % 1.6) < 0.02 || Math.abs(z % 1.6) < 0.02) ? Fl[1] : n > 0.6 ? Fl[1] : n > 0.35 ? Fl[2] : Fl[3]; }
    if (L.floor === 'planks') { const row = Math.floor((x + 10) / 0.16), off = hash(row, 1, 2) * 2, seam = ((x + 10) % 0.16) < 0.012 || ((z + off + 10) % 1.8) < 0.015; const g = noise(row * 3.1, z * 3, 11); return seam ? Fl[1] : g > 0.62 ? Fl[3] : g < 0.3 ? Fl[1] : Fl[2]; }
    if (L.floor === 'herring') { const u = (x + z) / 0.14, v = (x - z) / 0.14, band = Math.floor(u), k = ((band & 1) ? v : -v) + band * 0.5, cell = ((k % 3) + 3) % 3; return cell < 0.08 || (u - band) < 0.06 ? Fl[0] : noise(x * 7, z * 7, band) > 0.6 ? Fl[3] : Fl[2]; }
    if (L.floor === 'carpet') { const dd = Math.abs(((x + 10) % 0.6) - 0.3) + Math.abs(((z + 10) % 0.6) - 0.3); return Math.abs(dd - 0.25) < 0.015 ? mixI(Fl[2], I('#d8a83a'), 0.35) : hash(Math.floor(x * 60), Math.floor(z * 60), 21) > 0.85 ? Fl[3] : Fl[2]; }
    const vein = Math.abs(Math.sin(x * 2 + z * 3.4 + fbm(x, z, 17) * 6)); return vein < 0.05 ? Fl[1] : (Math.abs(x % 1.2) < 0.012 || Math.abs(z % 1.2) < 0.012) ? mixI(Fl[2], Fl[1], 0.5) : Fl[2];
  };
  const CLOCKS = [-2.1, -0.7, 0.7, 2.1], CLK_Y = 1.24, CLK_R = 0.22;
  const wallCol = (u, y, far) => { // u : position le long du mur
    if (y < 0.9) { // lambris
      const P = (((u + 20) % 0.9) / 0.9); const fr = P < 0.06 || P > 0.94 || y < 0.12 || Math.abs(y - 0.8) < 0.04 || Math.abs(y - 0.2) < 0.03;
      return y > 0.86 ? Wd[3] : fr ? Wd[1] : Wd[2];
    }
    if (far) {
      for (const cx of CLOCKS) {
        const dx = (u - cx) * (0.3 / CLK_R), dy = (y - CLK_Y) * (0.3 / CLK_R), r = Math.hypot(dx, dy);
        if (r < 0.3) {
          if (r > 0.26) return I('#b8892e');
          if (r > 0.245) return I('#5c4214');
          const a = Math.atan2(dx, dy), hh = (cx * 3.7 + 7) % 12, ha = (hh / 12) * Math.PI * 2, ma = ((cx * 11 + 5) % 60) / 60 * Math.PI * 2;
          const onHand = (ang, len, w) => { const px = Math.sin(ang), py = Math.cos(ang), proj = dx * px + dy * py, perp = Math.abs(dx * py - dy * px); return proj > -0.02 && proj < len && perp < w; };
          if (onHand(ha, 0.13, 0.014) || onHand(ma, 0.2, 0.009)) return INK;
          const tick = r > 0.205 && r < 0.235 && (Math.round(a / (Math.PI / 6) * 1000) % 1000 < 90 || Math.abs(((a / (Math.PI / 6)) % 1 + 1) % 1 - 0.5) > 0.44);
          return tick ? I('#3a3226') : I('#efe6cf');
        }
        if (Math.abs(dx) < 0.17 && dy < -0.38 && dy > -0.48) return Math.abs(dx) > 0.15 || dy > -0.395 || dy < -0.465 ? I('#5c4214') : I('#b8892e'); // plaque du port
      }
      if (Math.abs(y - 1.95) < 0.02) return Wl[1];
    }
    const st = ((u + 20) % 0.36) / 0.36;
    return st < 0.06 ? Wl[1] : st > 0.5 && st < 0.53 ? mixI(Wl[2], Wl[3], 0.5) : Wl[2];
  };

  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const sx = px - W / 2 + 0.5, sy = H / 2 - py - 0.5;
    const d = nrm([F[0] * foc + R[0] * sx + U[0] * sy, F[1] * foc + R[1] * sx + U[1] * sy, F[2] * foc + R[2] * sx + U[2] * sy]);
    let best = { t: Infinity }, hitB = null;
    // sol et murs
    if (d[1] < 0) { const t = -E[1] / d[1]; if (t < best.t) best = { t, n: [0, 1, 0], k: 'floor' }; }
    if (d[2] > 0) { const t = (RZ - E[2]) / d[2]; if (t < best.t) best = { t, n: [0, 0, -1], k: 'far' }; }
    if (d[0] > 0) { const t = (RW - E[0]) / d[0]; if (t < best.t) best = { t, n: [-1, 0, 0], k: 'side' }; }
    if (d[0] < 0) { const t = (-RW - E[0]) / d[0]; if (t < best.t) best = { t, n: [1, 0, 0], k: 'side' }; }
    for (const bx of B) { const h = hitBox(E, d, bx); if (h && h.t < best.t) { best = { t: h.t, n: h.n, k: bx.m }; hitB = bx; } }
    const P = [E[0] + d[0] * best.t, E[1] + d[1] * best.t, E[2] + d[2] * best.t], N = best.n;
    let c, gloss = 0, emit = 0;
    switch (best.k) {
      case 'floor': c = floorCol(P[0], P[2]); break;
      case 'far': c = wallCol(P[0], P[1], true); break;
      case 'side': c = wallCol(P[2], P[1], false); break;
      case 'table':
        if (N[1] > 0.5) { c = topCol(P[0], P[2]); gloss = glass || o.top === 'slate' || o.top === 'screen' ? 0 : 0.6; emit = glass && Math.min(TX - Math.abs(P[0]), TZ - Math.abs(P[2])) > 0.11 ? 0.45 : 0; }
        else { const v = (TY - P[1]) / SLAB; c = v < 0.18 ? Wd[3] : v > 0.8 ? Wd[0] : Wd[1]; }
        break;
      case 'apron': c = Wd[0]; break;
      case 'arm': c = N[1] > 0.5 ? Wd[3] : Wd[1]; break;
      case 'seat': {
        const e = Math.min(P[0] - hitB.a[0], hitB.b[0] - P[0], P[2] - hitB.a[2], hitB.b[2] - P[2]);
        c = N[1] > 0.5 ? (e < 0.03 ? Ch[1] : (Math.round(P[0] * 14) + Math.round(P[2] * 14)) % 4 === 0 && hash(Math.round(P[0] * 14), Math.round(P[2] * 14), 3) > 0.4 ? Ch[1] : Ch[2]) : Ch[1];
        break;
      }
      case 'back': {
        const inner = hitB.ax === 'x' ? N[0] === -hitB.s : N[2] < 0; // la face tournée vers la table
        if (N[1] > 0.5) c = Wd[3];
        else if (inner) {
          const u = hitB.ax === 'x' ? P[2] - hitB.a[2] : P[0] - hitB.a[0], wu = hitB.ax === 'x' ? hitB.b[2] - hitB.a[2] : hitB.b[0] - hitB.a[0];
          const fr = u < 0.04 || u > wu - 0.04 || P[1] > hitB.b[1] - 0.05 || P[1] < 0.52;
          const tuft = Math.abs(((u * 9) % 1) - 0.5) < 0.12 && Math.abs(((P[1] * 8) % 1) - 0.5) < 0.12;
          c = P[1] < 0.5 ? Wd[0] : fr ? Wd[2] : tuft ? Ch[0] : P[1] > hitB.b[1] - 0.15 ? Ch[3] : Ch[2];
        } else c = Wd[1];
        break;
      }
      default: c = INK;
    }
    // Lumière : trois suspensions au-dessus de la table, le reste de la pièce dans la pénombre.
    let li = 0.16, sp = 0;
    for (const Lp of LIGHTS) {
      const v = sub(Lp, P), dist = Math.hypot(v[0], v[1], v[2]), ld = [v[0] / dist, v[1] / dist, v[2] / dist];
      let df = Math.max(0, dot(N, ld));
      // ombre portée de la table et des sièges sur le sol (au-dessous d'eux)
      if (best.k === 'floor' || best.k === 'side' || best.k === 'far') {
        for (const bx of B) { if (bx.m === 'apron') continue; const h = hitBox(P, ld, bx); if (h && h.t < dist) { df *= 0.25; break; } }
      }
      li += df * (1.25 / (1 + (dist / 2.4) ** 2));
      if (gloss) { const rf = sub(d, N.map((n) => 2 * dot(d, N) * n)); sp += Math.pow(Math.max(0, dot(rf, ld)), 24) * gloss; }
    }
    if (glass && best.k !== 'table') { // la table lumineuse éclaire autour d'elle
      const dx = Math.max(0, Math.abs(P[0]) - TX), dz = Math.max(0, Math.abs(P[2]) - TZ), dd = Math.hypot(dx, dz, Math.max(0, TY - P[1]) * 0.6);
      li += 0.28 / (1 + (dd / 0.7) ** 2);
    }
    li = Math.min(1.35, li + emit);
    const scr = o.top === 'screen' && best.k === 'table' && N[1] > 0.5 && Math.min(TX - Math.abs(P[0]), TZ - Math.abs(P[2])) > 0.115;
    if (scr) { let v = screenCol(P[0], P[2], py); if (o.shadow) v = mixI(v, DEEP, 0.2); buf[py * W + px] = v; continue; }
    if (o.top === 'screen' && best.k !== 'table') { // l'écran baigne la pièce de bleu
      const dx = Math.max(0, Math.abs(P[0]) - TX), dz = Math.max(0, Math.abs(P[2]) - TZ), dd = Math.hypot(dx, dz, Math.max(0, TY - P[1]) * 0.5);
      li += 0.18 / (1 + (dd / 0.8) ** 2);
    }
    const j = bay(px, py) - 0.5;
    const q = Math.round((li + j * 0.12) * 6) / 6; // paliers de lumière, tramés
    let out = q < 1 ? mixI(c, DEEP, (1 - q) * 0.9) : mixI(c, WARM, (q - 1) * 0.35);
    if (glass && best.k !== 'table') out = mixI(out, I('#3d6f86'), Math.min(0.25, 0.28 / (1 + (Math.hypot(Math.max(0, Math.abs(P[0]) - TX), Math.max(0, Math.abs(P[2]) - TZ)) / 0.6) ** 2)));
    if (o.top === 'screen' && best.k !== 'table') out = mixI(out, I('#2a6fd0'), Math.min(0.3, 0.32 / (1 + (Math.hypot(Math.max(0, Math.abs(P[0]) - TX), Math.max(0, Math.abs(P[2]) - TZ), Math.max(0, TY - P[1]) * 0.5) / 0.7) ** 2)));
    if (sp + j * 0.1 > 0.5) out = mixI(out, WARM, 0.22); else if (sp + j * 0.1 > 0.25) out = mixI(out, WARM, 0.1);
    if (o.shadow) out = mixI(out, DEEP, 0.35 + (best.k === 'table' ? 0 : 0.2));
    buf[py * W + px] = out;
  }
  const quad = { nl: project([-TX, TY, -TZ]), nr: project([TX, TY, -TZ]), fl: project([-TX, TY, TZ]), fr: project([TX, TY, TZ]) };
  return { img: new ImageData(new Uint8ClampedArray(buf.buffer), W, H), quad };
}
