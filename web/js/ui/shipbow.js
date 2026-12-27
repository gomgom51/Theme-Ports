// Le navire vu de l'avant, de trois quarts (choix du propriétaire 2026-12-13) : l'image en tête des onglets Désarmé et
// Chantier. À quai (navire au port), il est amarré au quai d'un terminal dont le poste et le parc suivent le type de navire ; en mer, il
// avance en eau libre. Tout vient de SHIP_ART (futureships.js : générations futures comprises) : une maquette en cubes
// au mètre près (coque aux normales exactes, château, cheminée aux couleurs de la compagnie, cargaison et apparaux aux
// pièces et proportions du profil de pixelship.js), rendue en perspective douce, pixel par pixel, jamais une image tournée.
// La coque s'enfonce sous la ligne de flottaison et l'horizon peint est celui de la caméra : rien ne flotte au-dessus de
// l'eau (demande du propriétaire). Enregistrée auprès de pixelship.js (registerView('bow')) : view: 'bow' sur le dessin.
import { artOf } from './futureships.js';
import { paintAt } from './paints.js';
import { ramp, mix, rng, emblemMask, registerView } from './pixelship.js';
import { mistPhase, drawMist } from './shipmist.js';
import { emblemInk } from './logos.js';
import { BAYER } from './pixel.js';

const INK = '#121b21', GLASS = '#26343c', GLASS_HI = '#4d6470', SOOT = '#1a1f23', RED = '#c4362c';
const WHITE = '#f3efe4', RUST = '#8a4a2a', ORANGE = '#e8742c';
const BOXES = ['#a2482f', '#3b6a8c', '#4a7d5c', '#c27a2e', '#7c878d', '#7b4a68', '#c9a443', '#4f7480', '#ddd6c4', '#8a3a2a', '#2f5f63']; // mêmes boîtes que le profil
const STEEL_R = ['#262d33', '#424c54', '#647078', '#8f9aa0', '#c0c7ca'];
const WIRE_C = '#39424a';
const LIFT_EX = 1.6; // en vol sur ses ailes, la hauteur est exagérée (comme au profil) : les jambes se voient entrer dans l'eau
const SKY = ['#9fd0e8', '#b3dbee', '#cbe6f2', '#e2f0f5'];
const SEA_FINE = ['#5f9aa5', '#4f8d99', '#3f7f8c', '#356f7d', '#2c5f6d', '#244f5c'];
const SEA_CHUNKY = ['#4f8d99', '#356f7d', '#244f5c'];
const bay = (x, y) => BAYER[(y & 3) * 4 + (x & 3)] / 16;

// ---------- Maquette ----------
// Repère du navire en mètres : x de la poupe (0) à l'étrave (L), y vers bâbord (0 au milieu), z au-dessus de la ligne
// de flottaison de la coque (l'eau, sauf pour un navire porté : l'eau est alors à z = -up).
// Cubes de q mètres. Chaque cube : une matière (couleur de base, plate ou non).
function buildModel(key, o) {
  const A = artOf(key), q = o.q, laden = !!o.laden, CL = A.livery;
  const r = rng(key + (o.seed || ''));
  const L = A.L, B = A.B || A.L * 0.15, T = laden ? A.T : A.Tb;
  const F = Math.max(1.5, A.D - T); // franc-bord
  const nx = Math.ceil((L + 4) / q) + 2, half = B / 2 + 2, ny = 2 * Math.ceil(half / q) + 1, cyv = (ny - 1) / 2;
  // Navire électrique porté (futureships.js) : en mer, la coque monte de lift.h mètres sur ses ailes ou son coussin
  // d'air ; à quai, elle se pose (sur sa coque, ou sur sa jupe dégonflée qui touche l'eau).
  const LIFT = A.lift || null, flying = LIFT && !o.docked ? LIFT.kind : ''; // 'foil', 'hover' ou ''
  const up = !LIFT ? 0 : flying ? LIFT.h * (flying === 'foil' ? LIFT_EX : 1) : LIFT.kind === 'hover' ? T + 0.5 : 0;
  const top = up + F + (A.fc || 0) + 8 + (A.house ? A.house.decks * 2.8 + 12 : 0) + (A.box ? A.D : 0) + 40;
  const SINK = Math.max(2, (A.T || 6) * 0.4, LIFT?.kind === 'foil' ? LIFT.depth + 1.5 : 0), Z0 = Math.ceil(SINK / q), S0 = Z0 * q; // la coque continue sous l'eau
  const nz = Math.ceil(top / q) + 2 + Z0;
  const grid = new Uint16Array(nx * ny * nz), mats = [], matId = new Map(), shape = new Uint8Array(nx * ny * nz), shapes = [null];
  const mat = (c, flat = false, R) => { const k = c + (flat ? '!' : '') + (R ? '#' : ''); let i = matId.get(k); if (i == null) { i = mats.length; mats.push({ c, flat, R: R || ramp(c) }); matId.set(k, i); } return i + 1; };
  const matNoHi = (c) => { const i = mat(c); mats[i - 1].noHi = true; return i; };
  // Barre ronde d'un point à un autre (mètres), rayon rad : mâts, flèches, câbles (rad 0 = un cube).
  // cap : épaisseur maximale en cubes de part et d'autre (un cube ≈ un pixel) : mâts et flèches restent fins comme au profil.
  const rod = (x1, y1, z1, x2, y2, z2, rad, m, rad2 = rad, cap = 1) => {
    const len = Math.hypot(x2 - x1, y2 - y1, z2 - z1), n = Math.max(1, Math.ceil(len / (q * 0.5)));
    for (let i = 0; i <= n; i++) {
      const f = i / n, cx = x1 + (x2 - x1) * f, cy = y1 + (y2 - y1) * f, cz = z1 + (z2 - z1) * f, rr = rad + (rad2 - rad) * f;
      const k = Math.min(cap, Math.max(0, Math.round(rr / q)));
      for (let a = -k; a <= k; a++) for (let b = -k; b <= k; b++) for (let c = -k; c <= k; c++) if (a * a + b * b + c * c <= k * k + 0.5) put(xv(cx) + a, yv(cy) + b, zv(cz) + c, m);
    }
  };
  const vi = (X, Y, Z) => X + nx * (Y + ny * Z);
  const xv = (m) => Math.round(m / q), yv = (m) => Math.round(m / q + cyv), zv = (m) => Math.round((m + up) / q) + Z0;
  const zm = (Z) => Z * q - S0 - up; // hauteur d'un cube dans le repère de la coque
  const put = (X, Y, Z, m) => { if (X >= 0 && X < nx && Y >= 0 && Y < ny && Z >= 0 && Z < nz) grid[vi(X, Y, Z)] = m; };
  const get = (X, Y, Z) => (X >= 0 && X < nx && Y >= 0 && Y < ny && Z >= 0 && Z < nz ? grid[vi(X, Y, Z)] : 0);
  // Boîte en mètres : [x1, x2] × [y1, y2] × [z1, z2].
  const box = (x1, x2, y1, y2, z1, z2, m, test) => {
    for (let X = xv(x1); X <= xv(x2); X++) for (let Y = yv(y1); Y <= yv(y2); Y++) for (let Z = zv(z1); Z < Math.max(zv(z1) + 1, zv(z2)); Z++) if (!test || test(X, Y, Z)) put(X, Y, Z, m);
  };

  // Coque : plan en ogive à l'étrave, évasement (sections en V vers l'avant), étrave inclinée, tonture, gaillard.
  const bowFr = A.box ? 0.12 : A.bow === 'straight' ? 0.22 : A.bow === 'clipper' ? 0.26 : 0.18;
  const rake = A.bow === 'straight' ? 0.06 * F : A.bow === 'xbow' ? -0.03 * F : A.bow === 'plumb' ? 0.02 * F : A.bow === 'clipper' ? 0.3 * F : 0.12 * F; // l'étrave avance en montant
  const fcFr = 0.13, poopFr = 0.12;
  const deckAt = (x) => {
    const fr = x / L;
    let d = F + (A.sheer || 0) * (Math.max(0, fr - 0.6) / 0.4) ** 2 + (A.sheer || 0) * 0.5 * (Math.max(0, 0.3 - fr) / 0.3) ** 2;
    if (fr > 1 - fcFr) d += A.fc || 0;
    if (fr < poopFr) d += A.poop || 0;
    if (A.box?.nose && fr > 0.88) d -= A.box.nose * (Math.min(0.12, fr - 0.88) / 0.12) ** 2; // toit arrondi à l'avant (pixelship.js)
    return d;
  };
  const hwAt = (x, z, deck) => {
    const xs = x - rake * Math.max(0, z) / Math.max(1, deck); // étrave inclinée
    const fr = xs / L;
    if (fr > 1 || fr < 0) return -1;
    let w = B / 2;
    if (fr > 1 - bowFr) {
      const t = (fr - (1 - bowFr)) / bowFr;
      w = (B / 2) * Math.sqrt(Math.max(0, 1 - t * t));
      const v = Math.min(1, Math.max(0, z / deck)); // évasement : plus étroit à l'eau qu'au pont
      w *= 0.62 + 0.38 * v ** 0.7 + (1 - t) * 0.0;
      if (A.bow === 'straight') w *= 0.9 + 0.1 * v;
    }
    if (fr < 0.07) { const t = 1 - fr / 0.07; w = Math.min(w, (B / 2) * Math.sqrt(1 - t * t * (A.stern === 'cruiser' ? 0.6 : 0.15))); }
    return w;
  };
  // Normale exacte de la coque (|y| = w(x, z)) : la lumière glisse sur l'étrave sans marches d'escalier.
  shapes.push((x, y, z) => {
    const deck = deckAt(Math.min(L, x)), h = q * 0.7;
    if (A.box?.nose && x > L * 0.88 && z > deck - q * 2.5) return [(2 * A.box.nose * (x / L - 0.88)) / (0.12 * 0.12 * L), y / B, 1]; // le toit arrondi
    const wa = hwAt(x + h, z, deck), wb = hwAt(Math.max(0, x - h), z, deck);
    let dwx = wa < 0 ? -4 : (wa - wb) / (2 * h);
    const dwz = (hwAt(x, z + h, deck) - hwAt(x, Math.max(0, z - h), deck)) / (2 * h);
    if (Math.abs(dwx) > 4) dwx = Math.sign(dwx) * 4;
    return [-dwx, Math.sign(y) || 1, -dwz];
  });
  const wear = o.wear || 0, mRustH = mat('#843f1a', false, ['#3a190a', '#5c2910', '#843f1a', '#a6582a', '#c57944']);
  const hullC = CL.hull, bootC = CL.boot || '#7d2c21';
  const mHull = mat(hullC), mBoot = mat(bootC), mTrim = CL.trim ? mat(CL.trim) : 0, mTrim2 = CL.trim2 ? mat(CL.trim2) : 0;
  const bootTop = Math.max(0.5, A.T - T + 0.6); // œuvres vives visibles à vide
  const fineH = !!o.fine, mGlass0 = mat(GLASS, true), mGlassHi0 = mat(GLASS_HI, true);
  const coBand = A.box?.band === 'company', mBand = A.box ? mat(coBand ? o.color || '#c4372c' : A.box.band || '#203a63') : 0; // électrique : la bande aux couleurs de la compagnie
  // Peinture d'un chantier (paints.js), sur une grille de 300 points de long et 16 de haut, comme un profil moyen. Les motifs des
  // chantiers nationaux sont à la poupe, loin de l'œil : ils prennent leur dessin le plus simple (9 rangées), étiré le long de la
  // coque pour ne pas finir en taches.
  const PT = CL.paint || null, mPt = PT && { low: PT.low && mat(PT.low), mark: PT.mark && mat(PT.mark), mark2: PT.mark2 && mat(PT.mark2) };
  const ptFar = /^(spheres|gables|mount)$/.test(PT?.kind), ptN = ptFar ? 9 : 16, ptU = Math.max(0.3, (F - bootTop) / ptN);
  const ptX = ptFar ? Math.min(ptU * 3, (0.45 * L) / (PT.kind === 'mount' ? 40 : 30)) : L / 300;
  const painted = (x, z, deck) => mPt[paintAt(PT, (deck - z) / ptU, ptN, x / ptX, L / ptX, (F - z) / ptU)] || mHull;
  const mDeck = CL.deck ? mat(CL.deck) : mat('#723526', false, ['#3a1a14', '#55261c', '#723526', '#8c4733', '#a65d45']);
  for (let X = 0; X < nx; X++) {
    const x = X * q, deck = deckAt(Math.min(L, x));
    for (let Z = 0; zm(Z) < deck + q * 0.5; Z++) {
      const z = zm(Z);
      if (up && z < -T) continue; // coque levée : rien sous la quille
      for (let Y = 0; Y < ny; Y++) {
        const y = (Y - cyv) * q, w = hwAt(x, z, deck);
        if (w < 0 || Math.abs(y) > w) continue;
        const edge = Math.abs(y) > w - q * 1.2;
        let m = z < bootTop ? mBoot : PT && edge ? painted(x, z, deck) : mHull;
        if (mTrim && z >= deck - 1.4 * q - 0.6 && z < deck - 0.6) m = mTrim;
        if (mTrim2 && z >= deck - 2.6 && z < deck - 1.6) m = mTrim2;
        if (!edge && z >= deck - q) m = mDeck; // le pont
        if (edge && wear > 0.35 && z > bootTop) { // coulures de rouille sous le pont, plus nombreuses et longues avec l'usure
          const hs = ((X * 73856093) ^ (Math.sign(y) * 19349663)) >>> 0, h1 = (hs % 1000) / 1000, h2 = ((hs >> 10) % 1000) / 1000;
          if (h1 < (wear - 0.3) * 0.45 && deck - z < 0.8 + h2 * F * 0.7 * wear) m = mRustH;
        }
        if (A.box) { // transporteur de voitures : la coque est la boîte ; bande bleue, passerelle vitrée en haut
          m = z < bootTop ? mBoot : PT && edge ? painted(x, z, deck) : mHull;
          if ((!PT || coBand) && z > F * 0.3 && z < F * 0.3 + 2.2) m = mBand;
          if (z > F - 4.6 && z < F - 1.2 && x > L * A.box.bridge) m = (Y + Z) % 9 === 0 && fineH ? mGlassHi0 : mGlass0;
        }
        put(X, Y, Z, m);
        shape[vi(X, Y, Z)] = 1;
      }
    }
  }
  // Pavois sur le gaillard (garde-corps blanc) et ancres dans leurs écubiers.
  const bowX = L + rake;
  const fcStart = L * (1 - fcFr), dF = deckAt(L);
  const mRail = mat(WHITE), mInk = mat(INK, true), mAnchor = mat('#3a4248'), mRust = mat(RUST);
  if (!A.box?.nose) for (let X = xv(fcStart); X < nx; X++) for (let Y = 0; Y < ny; Y++) {
    const x = X * q, y = (Y - cyv) * q, w = hwAt(x, dF, dF);
    if (w < 0) continue;
    if (Math.abs(y) <= w && Math.abs(y) > w - q * 1.1) for (let k = 0; k < Math.max(1, Math.round(1 / q)); k++) put(X, Y, zv(dF) + k, mRail);
  }
  const ax = L * 0.955 - rake * 0.2, az = dF - Math.max(2.2, 0.16 * F);
  for (const sg of [-1, 1]) {
    const w = hwAt(ax, az, dF);
    const Y = yv(sg * (w + q * 0.4));
    const s = Math.max(1, Math.round(1.6 / q));
    for (let i = 0; i < s; i++) for (let k = 0; k < s + 1; k++) put(xv(ax) + i - (s >> 1), Y, zv(az) - k, k === 0 ? mInk : mAnchor);
    if ((o.wear || 0) > 0.35) for (let k = s + 1; k < s + 1 + Math.round((o.wear * 6) / q); k++) put(xv(ax), Y, zv(az) - k, mRust); // coulure de rouille
  }
  // Marques de tirant d'eau sur l'étrave (pixels fins).
  if (o.fine) { const mMark = mat('#f2f0e8', true); for (let z = 1; z < Math.min(bootTop + 3, F * 0.6); z += 1) { const Y = yv(0), X = xv(L + rake * z / F) - 0; if (get(X, Y, zv(z))) put(X, Y, zv(z), mMark); } }

  // ---------- Château ----------
  const mHouse = mat(CL.house || WHITE), mGlass = mat(GLASS, true), mGlassHi = mat(GLASS_HI, true);
  const company = o.color || '#c4372c', mCo = mat(company), mSoot = mat(SOOT, true);
  let funnelTop = null, funnelBox = null;
  const house = (H, bridge) => {
    const x1 = H.x * L, x2 = (H.x + H.w) * L, dh = 2.8, n = H.decks;
    const base = Math.max(deckAt(x1), deckAt(x2));
    const wHalf = Math.max(0.24 * B, Math.min((H.style === 'classic' ? 0.4 : 0.46) * B, hwAt(x2, base, base) - 0.4)); // à l'étrave, pas plus large que la coque
    for (let k = 0; k < n; k++) {
      const z1 = base + k * dh, z2 = z1 + dh, top = k === n - 1;
      const xa = H.style === 'classic' && top ? x1 + (x2 - x1) * 0.3 : x1;
      const wh = top && bridge ? B / 2 + 0.3 : wHalf; // passerelle et ailerons : toute la largeur
      for (let X = xv(xa); X <= xv(x2); X++) for (let Y = yv(-wh); Y <= yv(wh); Y++) for (let Z = zv(z1); Z < zv(z2); Z++) {
        const zz = zm(Z) - z1, outer = X === xv(x2) || X === xv(xa) || Y === yv(-wh) || Y === yv(wh);
        let m = mHouse;
        if (outer && zz > dh * 0.3 && zz < dh * 0.75) {
          if (top && bridge) m = (Y + X) % 7 === 0 && o.fine ? mGlassHi : mGlass; // vitres de la passerelle, d'un bord à l'autre
          else if (Math.floor(((Y + X) * q) / 1.8) % 2 === 0) m = mGlass; // hublots, un sur deux
        }
        put(X, Y, Z, m);
      }
      if (top && bridge) box(xa, x2, -wh, wh, z2, z2 + 0.4, mat('#d9d4c6')); // toit de la passerelle
    }
    const roof = base + n * dh + 0.4;
    if (!H.noFunnel) { // cheminée : couleur de la compagnie, haut noir, derrière la passerelle
      const fw = Math.max(1.6, B * 0.11), fl = Math.max(2, (x2 - x1) * 0.35), fh = Math.max(4, n * 1.3);
      const fx1 = x1 + (x2 - x1) * 0.05;
      box(fx1, fx1 + fl, -fw, fw, roof, roof + fh, mCo);
      box(fx1, fx1 + fl, -fw, fw, roof + fh - 0.5, roof + fh, mat(mix(company, INK, 0.45)));
      box(fx1, fx1 + fl, -fw, fw, roof + fh, roof + fh + Math.max(1, fh * 0.2), mSoot);
      funnelTop = [fx1 + fl / 2, 0, roof + fh * 1.2];
      funnelBox = [fx1, fx1 + fl, fw, roof + 0.3, roof + fh - 0.6];
    } else if (H.band) box(x1, x2, -wHalf, wHalf, roof - dh, roof - dh + 1, mCo);
    // Mât de radar : un poteau et sa vergue.
    const mx = x1 + (x2 - x1) * 0.55, mh = Math.max(3, n * 1.1);
    const mSt = mat('#647078', false, STEEL_R);
    rod(mx, 0, roof, mx, 0, roof + mh, 0.2, mSt, 0.2, 0);
    rod(mx, -B * 0.08, roof + mh * 0.75, mx, B * 0.08, roof + mh * 0.75, 0.1, mSt);
    if (A.lifeboats === 'davit') for (const sg of [-1, 1]) box(x1 + (x2 - x1) * 0.2, x1 + (x2 - x1) * 0.6, sg > 0 ? wHalf : -wHalf - 2.2, sg > 0 ? wHalf + 2.2 : -wHalf, base + dh, base + dh + 2, mat(ORANGE));
  };
  if (A.aftHouse) house(A.aftHouse, false);
  if (A.funnelTower) { // cheminée à part (géants, transporteur de voitures : deux cheminées jumelles sur le toit)
    const t = A.funnelTower, x1 = L * t.x, x2 = L * (t.x + t.w), base = deckAt(x1), fw = Math.max(1.2, B * 0.07);
    for (const yc of A.box ? [-B * 0.25, B * 0.25] : [0]) {
      box(x1, x2, yc - fw, yc + fw, base, base + t.h, mCo);
      if (!A.box) box(x1, x2, yc - fw * 1.6, yc + fw * 1.6, base, base + t.h * 0.5, mHouse); // son bloc clair, comme de profil
      if (!A.box) funnelBox = [x1, x2, fw, base + t.h * 0.45, base + t.h - 0.6];
      box(x1, x2, yc - fw, yc + fw, base + t.h, base + t.h + Math.max(1, t.h * 0.12), mSoot);
    }
    funnelTop = [(x1 + x2) / 2, 0, base + t.h * 1.1];
  }
  if (A.house) house(A.house, true);

  // ---------- Cargaison ----------
  const deckTop = (x) => deckAt(x);
  const fine = !!o.fine;
  const mSteel = mat('#647078', false, STEEL_R), mWire = mat(WIRE_C, true);
  const halfDeck = (x) => Math.max(0, hwAt(x, deckAt(x), deckAt(x)));
  if (A.hatches) { // panneaux de cale relevés, hiloire plus sombre
    const mH = mat(CL.hatch || '#3d5a4a'), mC = mat(mix(CL.hatch || '#3d5a4a', INK, 0.35)), hh = A.hatchH || 1.6;
    for (const [a, b] of A.hatches) {
      const hw = Math.min(B * 0.38, halfDeck(b * L) - 1.5), z0 = deckTop(a * L);
      box(a * L + 1, b * L - 1, -hw, hw, z0, z0 + hh * 0.45, mC);
      box(a * L + 1.4, b * L - 1.4, -hw + 0.4, hw - 0.4, z0 + hh * 0.45, z0 + hh, mH);
    }
  }
  if (A.containers) { // piles de conteneurs : une hauteur par travée (bloc net), les rangées tiennent dans la coque
    const c = A.containers, segs = c.segments || [[c.from, c.to], ...(c.aft ? [c.aft] : [])];
    const rows = Math.floor((B - 1) / 2.5), y0 = -(rows * 2.5) / 2;
    const seam = q < 0.7; // joints seulement quand une boîte fait assez de pixels
    const crate = (x1, x2, y1, y2, z1, z2, col) => {
      const m = matNoHi(col), ms = matNoHi(mix(col, INK, 0.3)), Y1 = yv(y1), Y2 = yv(y2) - 1, Z1 = zv(z1), Z2 = Math.max(Z1 + 1, zv(z2)), X1 = xv(x1), X2 = xv(x2);
      for (let X = X1; X <= X2; X++) for (let Y = Y1; Y <= Y2; Y++) for (let Z = Z1; Z < Z2; Z++) put(X, Y, Z, seam && (Y === Y1 || Z === Z1 || X === X2) ? ms : m);
    };
    for (const [a, b] of segs) for (let x = a * L; x + 12 <= b * L; x += 13.5) {
      const dz = deckTop(x) + 1.2, half = Math.min(halfDeck(x), halfDeck(x + 12.2)) - 0.4;
      const tb = laden ? c.tiers - (r() < 0.22 ? 1 : 0) : (r() < 0.45 ? 1 : 0);
      for (let i = 0; i < rows; i++) {
        const ya = y0 + i * 2.5;
        if (ya < -half || ya + 2.5 > half) continue;
        const outer = (ya - 2.5 < -half || ya + 5 > half) && x > L * 0.8;
        for (let k = 0; k < tb - (outer ? 1 : 0); k++) crate(x, x + 12.2, ya, ya + 2.5, dz + k * 2.6, dz + k * 2.6 + 2.6, BOXES[Math.floor(r() * BOXES.length)]);
      }
    }
    const bx = segs.reduce((m, sg) => Math.max(m, sg[1]), 0) * L + 2; // brise-lames
    const bh = halfDeck(bx) - 0.5;
    box(bx, bx + 0.8, -bh, bh, deckTop(bx), deckTop(bx) + 4, mat(CL.hull));
  }
  const manifold = (mx) => { // collecteur : trois colonnes, robinets rouges, petite grue
    const z0 = deckTop(mx);
    for (const dx of [-2.6, 0, 2.6]) { rod(mx + dx, -B * 0.3, z0, mx + dx, -B * 0.3, z0 + 3, 0.3, mSteel, 0.3, 0); rod(mx + dx, B * 0.3, z0, mx + dx, B * 0.3, z0 + 3, 0.3, mSteel, 0.3, 0); }
    rod(mx - 2.6, -B * 0.42, z0 + 1.6, mx + 2.6, -B * 0.42, z0 + 1.6, 0.4, mat(RED));
    rod(mx - 2.6, B * 0.42, z0 + 1.6, mx + 2.6, B * 0.42, z0 + 1.6, 0.4, mat(RED));
    rod(mx + 5, 0, z0, mx + 5, 0, z0 + 9, 0.45, mat(CL.gear || '#f2efe6'), 0.45, 1);
    rod(mx + 5, 0, z0 + 9, mx - 4, -B * 0.2, z0 + 6, 0.3, mat(CL.gear || '#f2efe6'), 0.3, 0);
  };
  if (A.tanker || A.chem) { // trappes de citernes, faisceau de tuyaux, passavant surélevé, collecteur
    const aft = A.aftHouse || A.house, s1 = L * (aft.x + aft.w) + 2, s2 = L * 0.9;
    const pipeH = (A.tanker && A.tanker.pipeH) || 1.2, cols = A.chem ? ['#c9a443', '#3b6a8c', '#4a7d5c', '#a2482f'] : null;
    const np = A.chem ? 4 : 3;
    for (let k = 0; k < np; k++) { // faisceau
      const y = -1.6 + (3.2 * k) / (np - 1);
      for (let x = s1; x < s2; x += q * 0.5) { const z = deckTop(x) + pipeH; put(xv(x), yv(y), zv(z), cols ? mat(cols[k]) : mSteel); }
    }
    for (let x = s1; x < s2; x += 8) rod(x, 0, deckTop(x), x, 0, deckTop(x) + pipeH, 0.15, mSteel); // supports
    for (let x = s1; x < s2; x += q * 0.5) put(xv(x), yv(3), zv(deckTop(x) + 2.4), mat('#c0c7ca', false, STEEL_R)); // passavant
    for (let x = s1; x < s2; x += 7) rod(x, 3, deckTop(x), x, 3, deckTop(x) + 2.4, 0.1, mSteel);
    const n = Math.max(2, Math.round((s2 - s1) / 16)), mx0 = (A.tanker ? A.tanker.manifold : A.chem.manifold) * L;
    for (let k = 0; k < n; k++) { // trappes
      const cx = s1 + ((s2 - s1) * (k + 0.5)) / n;
      if (Math.abs(cx - mx0) < 7) continue;
      for (const sg of [-1, 1]) box(cx - 1.4, cx + 1.4, sg * B * 0.22 - 1.2, sg * B * 0.22 + 1.2, deckTop(cx), deckTop(cx) + 0.9, mSteel);
    }
    manifold(mx0);
    if (A.tanker && A.tanker.second) manifold(A.tanker.second * L);
  }
  if (A.spheres) { // méthanier : dômes blancs
    const sp = A.spheres, gap = ((sp.to - sp.from) * L) / sp.count, R = Math.min(gap * 0.47, B * 0.47), mS = mat('#ecebe4');
    for (let k = 0; k < sp.count; k++) {
      const cx = (sp.from * L) + gap * (k + 0.5), cz = F - R * 0.35;
      const id = shapes.push((x, y, z) => [x - cx, y, z - cz]) - 1;
      box(cx - R, cx + R, -R, R, F, cz + R, mS, (X, Y, Z) => { const dx = X * q - cx, dy = (Y - cyv) * q, dz = zm(Z) - cz; if (dx * dx + dy * dy + dz * dz > R * R) return false; shape[vi(X, Y, Z)] = id; return true; });
    }
  }
  if (A.cylinders) {
    const cy = A.cylinders, gap = ((cy.to - cy.from) * L) / cy.count, R = Math.min(cy.r * 1.2, B * 0.36), mC = mat('#dfe2dd');
    for (let k = 0; k < cy.count; k++) {
      const a = cy.from * L + gap * k + 1, b = a + gap - 3;
      const id = shapes.push((x, y, z) => [0, y, z - F]) - 1;
      box(a, b, -R, R, F, F + R * 1.4, mC, (X, Y, Z) => { const dy = (Y - cyv) * q, dz = zm(Z) - F; if (dy * dy + dz * dz > R * R * 1.1) return false; shape[vi(X, Y, Z)] = id; return true; });
    }
  }
  // ---------- Apparaux : mêmes pièces et proportions que le profil (pixelship.js) ----------
  const mG = mat(CL.gear || '#f2efe6'), mWhite = mat('#f2efe6');
  const dangerous = laden && (A.tanker || A.spheres || A.cylinders || A.chem);
  const hatchTop = (x) => deckTop(x) + (A.hatchH || 1.5) + 1;
  for (const gr of A.gear || []) {
    const x = gr.x * L, dz = deckTop(x), dir = gr.dir ?? (gr.aft ? -1 : 1);
    if (gr.kind === 'mast') { // mât : poteau blanc, barre de flèche, feu jaune ; pavillon B si matière dangereuse ; guindeau
      const top = dz + gr.h;
      rod(x, 0, dz, x, 0, top, 0.3, mWhite, 0.3, 0);
      rod(x, -2.2, top - 2.2, x, 2.2, top - 2.2, 0.12, mWhite, 0.12, 0);
      put(xv(x), yv(0), zv(top) + 1, mat('#f2c14e', true));
      if (dangerous) box(x - 0.1, x + 0.1, -3.4, -0.6, top - 4, top - 2.4, mat(RED));
      if (gr.x > 0.85) for (const sg of [-1, 1]) box(x - 5.5, x - 2.5, sg * B * 0.18 - 1.6, sg * B * 0.18 + 1.6, dz, dz + 1.1, mSteel);
      continue;
    }
    if (gr.kind === 'dyna') { // voilier à quai : voiles rentrées dans le mât, il reste les vergues cintrées ; le haut du mât à la compagnie
      const mM = mat('#5f6f78'), mY = mat('#c9d3d7');
      rod(x, 0, dz, x, 0, dz + gr.h * 0.86, 0.6, mM, 0.5, 1);
      rod(x, 0, dz + gr.h * 0.86, x, 0, dz + gr.h, 0.5, mCo, 0.4, 1);
      for (const f of [0.42, 0.64, 0.84]) for (const sg of [-1, 1]) rod(x, 0, dz + gr.h * f, x, sg * gr.w * (0.44 - 0.24 * f), dz + gr.h * f, 0, mY); // trois suffisent à cette échelle
      continue;
    }
    if (gr.kind === 'fin') { // sa brigantine et ses focs, roulés sur leur étai ; le beaupré
      if (gr.h) rod(x, 0, dz, x, 0, dz + gr.h, 0.45, mat('#5f6f78'), 0.35, 0);
      if (gr.sprit) rod(x + gr.sprit[0][0], 0, dz + gr.sprit[0][1], x + gr.sprit[1][0], 0, dz + gr.sprit[1][1], 0.6, mat('#5f6f78'), 0.4, 0);
      for (const s of gr.sails) { const [p, q] = s.pts; rod(x + p[0], 0, dz + p[1], x + q[0], 0, dz + q[1], 0, mat('#c9d3d7')); }
      continue;
    }
    if (gr.kind === 'wing') { box(x - (gr.chord || 10) * 0.4, x + (gr.chord || 10) * 0.4, -0.6, 0.6, dz, dz + gr.h, mat('#f4f5f0')); box(x - (gr.chord || 10) * 0.4, x + (gr.chord || 10) * 0.4, -0.6, 0.6, dz + gr.h - 2.5, dz + gr.h, mCo); continue; }
    if (gr.kind === 'duct') { // hélice carénée de l'aéroglisseur : un tambour plein (jante claire, hélice sombre) sur son pied
      const r0 = gr.r || 3, zc = dz + (gr.h || 8) - r0, mRim = mat(CL.house || WHITE), mFan = mat('#2a3036');
      const inDisk = (rr) => (X, Y, Z) => { const dy = (Y - cyv) * q, dz2 = zm(Z) - zc; return dy * dy + dz2 * dz2 <= rr * rr; };
      box(x, x, -r0, r0, zc - r0, zc + r0, mFan, inDisk(r0 - 0.7));
      box(x - 0.9, x + 0.9, -r0, r0, zc - r0, zc + r0, mRim, (X, Y, Z) => { const dy = (Y - cyv) * q, dz2 = zm(Z) - zc, d2 = dy * dy + dz2 * dz2; return d2 <= r0 * r0 && d2 > (r0 - 0.7) ** 2; });
      rod(x, 0, dz, x, 0, zc - r0, 0.5, mRim, 0.5, 1);
      continue;
    }
    if (gr.kind === 'crane') { // fût, cabine vitrée, flèche relevée à 40°, câbles jusqu'à la cale
      const pedTop = dz + gr.h * 0.3, ang = (40 * Math.PI) / 180, len = gr.h * 0.725;
      const piv = [x + 1.4 * dir, pedTop + 1.3], tip = [piv[0] + Math.cos(ang) * len * dir, piv[1] + Math.sin(ang) * len];
      box(x - 1.25, x + 1.25, -1.25, 1.25, dz, pedTop, mG);
      box(Math.min(x - 1.9 * dir, x + 2.8 * dir), Math.max(x - 1.9 * dir, x + 2.8 * dir), -1.8, 1.8, pedTop, pedTop + 3.1, mG);
      box(dir > 0 ? x + 2.6 : x - 1.9, dir > 0 ? x + 2.8 : x - 1.7, -1.4, 1.4, pedTop + 1.6, pedTop + 2.5, mat(GLASS, true));
      rod(x - 0.9 * dir, 0, pedTop + 3.1, x - 0.9 * dir, 0, pedTop + 4.4, 0.25, mG);
      rod(piv[0], 0, piv[1], tip[0], 0, tip[1], 0.8, mG, 0.2, 1);
      rod(x - 0.9 * dir, 0, pedTop + 4.4, tip[0], 0, tip[1], 0, mWire);
      rod(tip[0], 0, tip[1], tip[0], 0, hatchTop(tip[0]) + 2, 0, mWire);
      box(tip[0] - 0.4, tip[0] + 0.4, -0.4, 0.4, hatchTop(tip[0]) + 1.2, hatchTop(tip[0]) + 2, mSteel);
    } else if (gr.kind === 'derrick') { // mât de charge : poteau, barre de flèche, corne relevée vers sa cale
      const top = dz + gr.h, tip = [x + dir * gr.h * 0.75 * (gr.boom || 0.7), dz + gr.h * 0.58];
      rod(x, 0, dz, x, 0, top, 0.45, mG, 0.45, 1);
      rod(x, -2.2, top - 0.6, x, 2.2, top - 0.6, 0.15, mG, 0.15, 0);
      rod(x + 0.3 * dir, 0, dz + 1.8, tip[0], 0, tip[1], 0.25, mG, 0.25, 0);
      rod(x + 0.4 * dir, 0, top - 0.3, tip[0], 0, tip[1], 0, mWire);
      rod(tip[0], 0, tip[1], tip[0], 0, hatchTop(tip[0]) + 0.2, 0, mWire);
    } else if (gr.kind === 'heavy') { // grue lourde : gros fût, cabine, flèche très relevée, moufle
      const ped = dz + gr.h * 0.26, tip = [x + dir * gr.h * 0.42, ped + gr.h * 0.72], hook = dz + 7;
      box(x - 2.1, x + 2.1, -2.1, 2.1, dz, ped, mG);
      box(x - 3, x + 3, -2.4, 2.4, ped, ped + 3, mG);
      rod(x, 0, ped + 1.5, tip[0], 0, tip[1], 1.1, mG, 0.45, 1);
      rod(tip[0], 0, tip[1], tip[0], 0, hook + 1.4, 0, mWire);
      box(tip[0] - 0.9, tip[0] + 0.9, -0.9, 0.9, hook, hook + 1.4, mat('#e3b23c'));
    }
  }
  // ---------- Sous un navire porté : jambes et ailes, ou jupe du coussin d'air (comme au profil) ----------
  // En vol, les jambes d'un ton plein entrent dans l'eau et chaque point d'entrée fait sa gerbe (contacts, dans frame).
  const contacts = [];
  if (LIFT?.kind === 'foil') {
    const mStrut = mat('#8f9aa0', false, STEEL_R), dep = LIFT.depth || 2.6, rs = Math.max(0.5, q * 0.8);
    for (const fr of LIFT.struts) {
      const x = L * fr, half = Math.max(1.5, hwAt(x, 0, deckAt(x)) * 0.85 || B * 0.3);
      for (const sg of [-1, 1]) { rod(x, sg * half, -T + 0.2, x, sg * half, -up - dep, rs, mStrut, rs, 1); contacts.push([x, sg * half]); }
      box(x - L * (LIFT.chord || 0.06) * 0.5, x + L * (LIFT.chord || 0.06) * 0.5, -half, half, -up - dep - 0.4, -up - dep + 0.3, mStrut); // aile portante
    }
  } else if (LIFT) {
    const mRub = mat('#353b40', false, ['#16191c', '#24292d', '#353b40', '#4a5258', '#6d777e']);
    for (let x = L * 0.01; x < L - 1; x += q * 0.5) {
      const w = Math.max(hwAt(x, 0, deckAt(x)), B * 0.32 * Math.min(1, x / (L * 0.035)));
      if (w > 0) box(x, x, -w, w, -up, -T + 0.4, mRub);
      if (flying && w > 0) contacts.push([x, w + 0.3], [x, -w - 0.3]); // la jupe soulève un anneau d'embruns
    }
  }
  // Ombre sur l'eau sous une coque en vol : le contour de la flottaison projeté à la surface.
  const foot = [];
  if (flying) {
    for (let x = 0; x <= L; x += L / 24) foot.push([x, hwAt(x, 0, deckAt(x)) + 0.5]);
    for (let x = L; x >= 0; x -= L / 24) foot.push([x, -hwAt(x, 0, deckAt(x)) - 0.5]);
  }
  // ---------- Port générique : quai, défenses, bollards, amarres, portiques, hangars (primitives en mètres) ----------
  const prims = [];
  const deckW = (x) => deckAt(x) + up; // hauteur du pont au-dessus de l'eau
  if (o.port) {
    const P = (type, a) => prims.push({ type, ...a });
    // Mobilier du port à une échelle qui suit le navire (un caboteur a son petit port, un géant son terminal).
    const k = Math.max(0.5, Math.min(1.3, L / 220)), qe = B / 2 + 2.6, zq = 3.2 * Math.max(0.7, k), x0 = -0.8 * L, x1 = 1.32 * L;
    const mConc = mat('#948e85'), mAsph = mat('#767a7d', true), mAlg = mat('#4e5a4f'), mYel = mat('#e3b23c', true), mDark = mat('#2e383f');
    const mFend = mat('#1f272d'), mRope = mat('#e6dcc0', true), mCrane = mat('#c9622c'), mJib = mat('#cf6a2e', true), mBoom = mat('#e2ddd0'), mRoof = mat('#8a9499');
    // Le quai borde le terre-plein du terminal, qui remplit la droite de l'image jusqu'au lointain et sort du cadre vers
    // la caméra : pas de bout de môle isolé dans l'eau (demande du propriétaire). Dalles et mur en morceaux, pour que la
    // profondeur (brume, ordre d'affichage) reste juste de près comme de loin. L'eau peinte va jusqu'à l'horizon de la
    // caméra : le mur plonge sous l'eau (teinté par la mer), rien ne flotte.
    const XN = 2.3 * L, FAR = qe + 14 * L, YF = qe + Math.max(700, 4 * L); // bout du quai (hors cadre, vers la caméra), fond de la terre (fondue dans la brume), fond du parc
    const NX = 10, xsT = Array.from({ length: NX + 1 }, (_, i) => x0 + ((XN - x0) * i) / NX), ysT = [qe];
    for (let s = 24 * k; ysT[ysT.length - 1] < FAR; s *= 1.45) ysT.push(Math.min(FAR, ysT[ysT.length - 1] + s));
    const Q = (pts, n, m) => P('quad', { pts, n, m });
    const strip = (xa, xb, ya, yb, z, m) => Q([[xa, ya, z], [xb, ya, z], [xb, yb, z], [xa, yb, z]], [0, 0, 1], m);
    // Le bord gauche de la terre file en biais vers le fond, derrière la poupe : la terre monte jusqu'à l'horizon à droite.
    // Des aires de teintes voisines (bitume, béton) et, au-delà du parc, quelques bâtiments que la brume efface.
    const xl = (y) => x0 - 1.6 * (y - qe), xAt = (y, i) => xl(y) + ((XN - xl(y)) * i) / NX, rt = rng('terre' + key);
    const PAVE = [mAsph, mAsph, mat('#83868a', true), mat('#6d7174', true), mat('#8c887f', true)];
    for (let j = 0; j + 1 < ysT.length; j++) for (let i = 0; i < NX; i++) {
      const ya = ysT[j], yb = ysT[j + 1];
      Q([[xAt(ya, i), ya, zq], [xAt(ya, i + 1), ya, zq], [xAt(yb, i + 1), yb, zq], [xAt(yb, i), yb, zq]], [0, 0, 1], j ? PAVE[Math.floor(rt() * PAVE.length)] : mAsph);
    }
    const SKYL = ['#c9c4b8', '#aeb4b6', '#d6d2c8', '#9aa3a6'];
    for (let y = YF; y < qe + 10 * L; y += 130 * k) for (let n = 0; n < 6; n++) {
      const x = xl(y) + rt() * (XN - xl(y)), w = (30 + rt() * 60) * k, h = (8 + rt() * 24) * k;
      P('box', { a: [x, y, zq], b: [x + w, y + w * 0.5, zq + h], m: mat(SKYL[Math.floor(rt() * SKYL.length)]) });
    }
    for (let i = 0; i < NX; i++) {
      const xa = xsT[i], xb = xsT[i + 1];
      Q([[xa, qe, -S0], [xb, qe, -S0], [xb, qe, zq], [xa, qe, zq]], [0, -1, 0], mConc); // mur de quai
      Q([[xa, qe - 0.1, -1], [xb, qe - 0.1, -1], [xb, qe - 0.1, 0.7], [xa, qe - 0.1, 0.7]], [0, -1, 0], mAlg); // algues au pied du mur
      strip(xa, xb, qe + 0.6, qe + 1.1, zq + 0.15, mYel); // ligne de sécurité
    }
    for (let x = 0.04 * L; x < L * 0.98; x += Math.max(14, L / 9)) P('box', { a: [x - 1.3, qe - 1.3, 0.2], b: [x + 1.3, qe, Math.min(zq - 0.4, 2.6)], m: mFend }); // défenses
    const bstep = Math.max(12, 22 * k);
    for (let x = x0 + bstep / 2; x < XN - 2; x += bstep) P('box', { a: [x - 0.45, qe + 1.6, zq], b: [x + 0.45, qe + 2.5, zq + 0.9], m: mDark }); // bollards
    const bol = (x) => [x0 + bstep / 2 + Math.round((x - x0 - bstep / 2) / bstep) * bstep, qe + 2, zq + 0.7];
    const fl = (x) => [x, B / 2 - 0.5, deckW(x) + 0.8];
    for (const [from, to] of [[0.97 * L, L + 0.18 * L], [0.92 * L, L + 0.05 * L], [0.86 * L, 0.7 * L], [0.04 * L, -0.18 * L], [0.08 * L, -0.04 * L], [0.14 * L, 0.3 * L]]) P('line', { a: fl(from), b: bol(to), m: mRope }); // amarres
    const sts = (cx, idle) => { // portique à conteneurs : quatre pieds, poutres, flèche au-dessus du navire, salle des machines
      const yw = qe + 3 * k, yl = qe + 33 * k, top = Math.max(zq + 24 * k, (idle ? F + up : deckW(cx)) + 25 * k), lg = 0.9 * k, hx = 9 * k; // assez haut pour passer au-dessus des piles
      for (const dx of [-hx, hx]) for (const yy of [yw, yl]) P('box', { a: [cx + dx - lg, yy - lg, zq], b: [cx + dx + lg, yy + lg, top], m: mCrane });
      for (const yy of [yw, yl]) P('box', { a: [cx - hx - lg, yy - lg, top - 2.2 * k], b: [cx + hx + lg, yy + lg, top], m: mCrane });
      for (const dx of [-hx, hx]) P('box', { a: [cx + dx - lg, yw, top - 2 * k], b: [cx + dx + lg, yl, top], m: mCrane });
      P('box', { a: [cx - 1.4 * k, -B / 2 - 8 * k, top + 2 * k], b: [cx + 1.4 * k, yl + 16 * k, top + 5 * k], m: mJib });
      P('box', { a: [cx - 3 * k, yl + 2 * k, top + k], b: [cx + 3 * k, yl + 12 * k, top + 7 * k], m: mDark, top: mRoof });
      const ap = [cx, qe + 20 * k, top + 11 * k];
      for (const dx of [-hx * 0.9, hx * 0.9]) { P('line', { a: [cx + dx, yw, top], b: ap, m: mCrane }); P('line', { a: [cx + dx, yl, top], b: ap, m: mCrane }); }
      P('line', { a: ap, b: [cx, -B / 2 - 6 * k, top + 5 * k], m: mDark }); P('line', { a: ap, b: [cx, yl + 15 * k, top + 5 * k], m: mDark });
    };
    const luff = (cx, idle) => { // grue de quai sur portique : pieds sur rails, cabine tournante, flèche relevée vers le navire
      const yw = qe + 2 * k, yl = qe + 12 * k, ph = 9 * k, lg = 0.7 * k;
      for (const dx of [-3.5 * k, 3.5 * k]) for (const yy of [yw, yl]) P('box', { a: [cx + dx - lg, yy - lg, zq], b: [cx + dx + lg, yy + lg, zq + ph], m: mCrane });
      P('box', { a: [cx - 4.5 * k, yw - lg, zq + ph], b: [cx + 4.5 * k, yl + lg, zq + ph + 1.6 * k], m: mCrane });
      const cy = (yw + yl) / 2, cz = zq + ph + 1.6 * k;
      P('box', { a: [cx - 3 * k, cy - 2.6 * k, cz], b: [cx + 3 * k, cy + 3.4 * k, cz + 5 * k], m: mBoom, top: mRoof }); // cabine
      P('box', { a: [cx - 2.9 * k, cy - 2.7 * k, cz + 2.4 * k], b: [cx + 2.9 * k, cy - 2.6 * k, cz + 3.6 * k], m: mat(GLASS, true) });
      const hook = idle ? zq + 6 : deckW(cx + 6 * k) + 5; // au repos, le crochet pend au-dessus du quai
      const tip = [cx + 6 * k, idle ? qe - 4 * k : -B * 0.15, Math.max(cz + 30 * k, hook + 11 * k)]; // flèche relevée bien au-dessus du pont
      P('beam', { a: [cx, cy - 2.6 * k, cz + 1], b: tip, r: 0.9 * k, r2: 0.35 * k, m: mJib }); // flèche
      P('line', { a: [cx, cy + 1, cz + 9 * k], b: tip, m: mDark }); // hauban
      P('beam', { a: [cx, cy + 1, cz + 5 * k], b: [cx, cy + 1, cz + 9 * k], r: 0.5 * k, m: mJib }); // chevalet
      P('line', { a: tip, b: [tip[0], tip[1], hook + 1], m: mDark }); // câble et crochet
      P('box', { a: [tip[0] - 0.5, tip[1] - 0.5, hook], b: [tip[0] + 0.5, tip[1] + 0.5, hook + 1], m: mat('#e3b23c') });
    };
    // Le poste à quai suit le navire : bras de chargement pour les citernes, portique pour les porte-conteneurs,
    // parc à voitures pour le roulier, grues de quai pour le reste. Pas de hangar ni de lampadaires près du navire : il
    // reste lisible ; le terminal derrière (parc, hangars, cuves) se perd dans la brume.
    const berth = /^(petrolier|chimiquier|methanier|gazier)/.test(key) ? 'arms' : /^(pc_|feeder)/.test(key) ? 'gantry' : key === 'porte_voitures' ? 'cars' : 'cranes';
    const rb = rng('quai' + key);
    const boxes = () => { for (let x = 1.02 * L; x < 1.24 * L - 12; x += 12.6) for (let yy = qe + 36 * k; yy < qe + 36 * k + 10; yy += 2.6) { // conteneurs empilés
      const n = 1 + Math.floor(rb() * 3), kc = Math.max(0.6, Math.min(1, k));
      for (let i = 0; i < n; i++) P('box', { a: [x, yy, zq + i * 2.6 * kc], b: [x + 12.2 * kc, yy + 2.45 * kc, zq + (i * 2.6 + 2.55) * kc], m: mat(BOXES[Math.floor(rb() * BOXES.length)]) });
    } };
    if (berth === 'cranes' || berth === 'gantry') for (const yy of [qe + 2 * k, qe + (berth === 'gantry' ? 33 : 12) * k]) for (let i = 0; i < NX; i++) strip(xsT[i], xsT[i + 1], yy - 0.3, yy + 0.3, zq + 0.15, mat('#3e4246', true)); // rails
    if (berth === 'cranes') {
      luff(0.5 * L); luff(0.14 * L);
      if (/^vraquier/.test(key)) { // tas de vrac devant l'étrave
        const hx = 1.12 * L, hy = qe + 30 * k, mH = mat('#8a6a45'), mH2 = mat('#a07c52', true);
        for (let i = 0; i < 4; i++) { const r = (16 - i * 3.6) * k; P('box', { a: [hx - r, hy - r * 0.8, zq + i * 2.2 * k], b: [hx + r, hy + r * 0.8, zq + (i + 1) * 2.2 * k], m: mH, top: mH2 }); }
      } else boxes();
    } else if (berth === 'gantry') {
      sts(0.32 * L);
      boxes();
    } else if (berth === 'arms') {
      const mArm = mat('#d9a83a'), mPipe = mat('#8c949a'), mx = 0.5 * L;
      for (const [yy, zz, mm] of [[qe + 6 * k, zq + 1.2 * k, mPipe], [qe + 7.6 * k, zq + 1.2 * k, mPipe], [qe + 6.8 * k, zq + 2.6 * k, mArm]]) P('box', { a: [x0, yy - 0.5 * k, zz], b: [x1 - 2, yy + 0.5 * k, zz + k], m: mm }); // tuyauterie le long du quai
      for (let x = x0 + 10; x < x1 - 4; x += 18 * k) P('box', { a: [x - 0.4, qe + 5 * k, zq], b: [x + 0.4, qe + 8.6 * k, zq + 1.2 * k], m: mDark });
      for (const dx of [-7 * k, 0, 7 * k]) { // bras de chargement : colonne, bras haut, bras bas jusqu'au collecteur
        const bx = mx + dx, base = [bx, qe + 3.5 * k, zq], top = [bx, qe + 3.5 * k, zq + 11 * k], elbow = [bx, qe - 2 * k, Math.max(zq + 17 * k, deckW(bx) + 9 * k)], man = [bx, B / 2 - 1.5, deckW(bx) + 1.6];
        P('box', { a: [bx - 0.8 * k, qe + 2.7 * k, zq], b: [bx + 0.8 * k, qe + 4.3 * k, top[2]], m: mArm });
        P('beam', { a: top, b: elbow, r: 0.55 * k, m: mArm });
        P('beam', { a: elbow, b: man, r: 0.45 * k, m: mArm });
        P('box', { a: [bx - 0.6, B / 2 - 2, deckW(bx) + 0.6], b: [bx + 0.6, B / 2 - 0.8, deckW(bx) + 2], m: mDark });
      }
    } else { // parc à voitures du terminal roulier
      const CARS = ['#e9e7e0', '#c4c9cb', '#9aa2a6', '#d8d2c2', '#5c646a', '#e9e7e0', '#c4c9cb', '#a83a2c', '#2f5f8a']; // surtout blanc, gris
      for (let x = 1.0 * L; x < 1.28 * L; x += 5.4) for (let yy = qe + 8 * k; yy < qe + 70 * k; yy += 3.2) {
        if (rb() < 0.12) continue;
        P('box', { a: [x, yy, zq], b: [x + 4.6, yy + 1.9, zq + 1.5], m: mat(CARS[Math.floor(rb() * CARS.length)]) });
      }
    }
    // Le terminal derrière le poste : travées en grille ; de loin, des blocs plus simples (sous le pixel, la brume fait
    // le reste). Conteneurs pour les porte-conteneurs et les cargos, hangars en plus pour les cargos, tas et convoyeurs
    // pour les vraquiers, voitures et parking à étages pour le roulier, cuves et racks de tuyaux pour les citernes.
    const pick = (arr) => arr[Math.floor(rb() * arr.length)];
    const near = (y) => y < qe + 240 * k;
    const grid = (y0, dx, dy, fn) => { let r = 0; for (let y = y0; y < YF - dy * 0.6; y += dy, r++) for (let x = x0 + 8 + (r % 2) * dx * 0.3; x < XN - dx * 0.5; x += dx) fn(x, y, r); };
    const YARD = BOXES.map((c) => mix(c, '#7d8588', 0.45)); // couleurs du parc ternies : les piles du navire restent devant
    const stack = (xa, ya, len, rows) => { // travée de conteneurs : rangées de couleurs et de hauteurs variées
      const rw = near(ya) ? 2.5 : 7.5, low = ya < qe + 100 * k; // le premier rang reste bas : il ne cache pas le navire
      for (let r = 0; r < rows; r++) for (let x = xa; x < xa + len - 6;) {
        const seg = Math.min(xa + len - x, 12.2 * (low ? 1 : near(ya) ? 1 + Math.floor(rb() * 3) : 3 + Math.floor(rb() * 3)));
        P('box', { a: [x, ya + r * rw, zq], b: [x + seg - 0.5, ya + r * rw + rw - 0.1, zq + (1 + Math.floor(rb() * (low ? 2 : 4))) * 2.6], m: mat(pick(YARD)) });
        x += seg;
      }
    };
    const blocks = (y0) => grid(y0, 86, 24, (x, y) => stack(x, y, 74, near(y) ? 6 : 2));
    if (berth === 'gantry') {
      blocks(qe + 64 * k);
    } else if (berth === 'cranes' && /^vraquier/.test(key)) {
      luff(1.3 * L, true);
      const ORE = ['#6e4a36', '#8a6a45', '#3d3a38', '#a48a5c', '#7a3f2c'], mBelt = mat('#6f7a80');
      grid(qe + 56 * k, 190 * k, 64 * k, (x, y) => { // tas de vrac en longueur, convoyeur à côté
        const mH = mat(pick(ORE));
        for (let i = 0; i < 4; i++) { const dx = 76 * k - i * 14 * k, dy = 20 * k - i * 4.6 * k; P('box', { a: [x + 80 * k - dx, y + 22 * k - dy, zq + i * 3 * k], b: [x + 80 * k + dx, y + 22 * k + dy, zq + (i + 1) * 3 * k], m: mH }); }
      });
      for (let y = qe + 54 * k; y < Math.min(YF, qe + 500 * k); y += 64 * k) P('box', { a: [x0, y - 1.2 * k, zq + 5 * k], b: [XN, y + 1.2 * k, zq + 6.6 * k], m: mBelt }); // convoyeurs
      for (const [fx, fy] of [[1.3, 360], [1.38, 360], [1.46, 360]]) P('beam', { a: [fx * L, qe + fy * k, zq], b: [fx * L, qe + fy * k, zq + 34 * k], r: 9 * k, m: mat('#d6d2c8') }); // silos
    } else if (berth === 'cranes') {
      luff(1.27 * L, true);
      const WALL = ['#b9b1a0', '#a9a69b', '#c2baa8'], ROOF = ['#7f8a90', '#9b5f45', '#6d7a73'], mDoor = mat('#4a5258', true);
      grid(qe + 52 * k, 150 * k, 60 * k, (x, y, r) => {
        if (r !== 1 && r !== 2) { stack(x, y, 120 * k, near(y) ? 8 : 3); return; }
        P('box', { a: [x, y, zq], b: [x + 120 * k, y + 40 * k, zq + 11 * k], m: mat(pick(WALL)), top: mat(pick(ROOF), true) }); // hangar
        for (let d = x + 8 * k; d < x + 112 * k; d += 16 * k) P('box', { a: [d, y - 0.3, zq], b: [d + 8 * k, y, zq + 7 * k], m: mDoor }); // portes roulantes
      });
    } else if (berth === 'cars') {
      const CARS = ['#d9d7d0', '#bfc4c6', '#a3aaad', '#d4cdbd', '#7c8489']; // de loin, des rangées calmes
      P('box', { a: [1.45 * L, qe + 80 * k, zq], b: [1.85 * L, qe + 130 * k, zq + 3.2 * k], m: mat('#c8c4bb') }); // parking à étages
      for (let f = 1; f <= 4; f++) { P('box', { a: [1.45 * L, qe + 80 * k, zq + (f * 4 - 0.8) * k], b: [1.85 * L, qe + 130 * k, zq + f * 4 * k], m: mat('#c8c4bb') }); if (f < 4) P('box', { a: [1.452 * L, qe + 80.2 * k, zq + f * 4 * k - 3.2 * k], b: [1.848 * L, qe + 129.8 * k, zq + f * 4 * k - 0.8 * k], m: mat('#3a4248') }); }
      grid(qe + 76 * k, 70, 34, (x, y) => {
        if (x > 1.4 * L && x < 1.9 * L && y < qe + 140 * k) return;
        const rows = near(y) ? 9 : 3, rw = near(y) ? 3.4 : 10.2;
        for (let r = 0; r < rows; r++) for (let xx = x; xx < x + 60; xx += 30) P('box', { a: [xx, y + r * rw, zq], b: [xx + 29.4, y + r * rw + rw - 1.2, zq + 1.5], m: mat(pick(CARS)) });
      });
    } else { // citernes : cuves rondes en rangées, racks de tuyaux du poste vers le parc
      const mPipe2 = mat('#8c949a'), TANK = ['#aab0ae', '#b9b6ab', '#a2a9a6', '#c0c2bc']; // gris moyens : une coque blanche reste devant
      for (const yy of [qe + 6 * k, qe + 8 * k]) P('box', { a: [0.48 * L, yy, zq + 1.2 * k], b: [0.52 * L, Math.min(YF, qe + 420 * k), zq + 2.2 * k], m: mPipe2 }); // rack vers les cuves
      const rT = 9 * Math.max(0.8, k), mRoofT = mat('#d6d8d2', true);
      grid(qe + 150 * k, rT * 3.6, rT * 3.6, (x, y) => { // cuve : fût vertical et toit rond plus clair
        const cx = x + rT, cy = y + rT, h = zq + rT * (0.7 + rb() * 0.4);
        P('beam', { a: [cx, cy, zq], b: [cx, cy, h], r: rT, m: mat(pick(TANK)) });
        P('quad', { pts: Array.from({ length: 10 }, (_, i) => [cx + rT * Math.cos((i * Math.PI) / 5), cy + rT * Math.sin((i * Math.PI) / 5), h]), n: [0, 0, 1], m: mRoofT });
      });
    }
  }
  // Repères rendus dans le monde (l'eau à 0) : cheminée pour la fumée et l'emblème.
  if (funnelTop) funnelTop[2] += up;
  if (funnelBox) { funnelBox[3] += up; funnelBox[4] += up; }
  return { grid, mats, shape, shapes, prims, nx, ny, nz, q, cyv, L, B, F, bowX, funnelTop, funnelBox, mCo, z0: Z0, S0, up, flying, contacts, foot };
}

// ---------- Rendu ----------
// Caméra : cap yaw (0 = droit sur l'étrave, positif = on voit le flanc tribord), plongée pitch, perspective douce
// (distance de la caméra en longueurs de navire).
function renderModel(M, cam, fine, o = {}) {
  const { grid, mats, shape, shapes, nx, ny, nz, q, cyv, z0 } = M;
  const ps = Math.sin(cam.pitch), pc = Math.cos(cam.pitch), ys = Math.sin(cam.yaw), yc = Math.cos(cam.yaw);
  const dir = [pc * yc, -pc * ys, ps]; // du navire vers la caméra
  const right = [ys, yc, 0], up = [-ps * yc, ps * ys, pc];
  const cx0 = M.L * 0.5 / q;
  const dist = (cam.dist || 3) * M.L / q; // distance caméra (cubes)
  const light = (() => { const v = [0, 1, 2].map((i) => -right[i] * 0.7 + up[i] * 0.6 + dir[i] * 0.35); const n = Math.hypot(...v); return v.map((a) => a / n); })();
  const has = (X, Y, Z) => X >= 0 && X < nx && Y >= 0 && Y < ny && Z >= 0 && Z < nz && grid[X + nx * (Y + ny * Z)] !== 0;
  const FACES = [[0, 0, 1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]];
  // U, V : cubes depuis le milieu du navire ; Zc : cubes au-dessus de la ligne de flottaison.
  const proj = (U, V, Zc) => {
    const d = U * dir[0] + V * dir[1] + Zc * dir[2]; // profondeur vers la caméra
    const f = dist / (dist - d); // perspective
    return [(U * right[0] + V * right[1]) * f, -(U * up[0] + V * up[1] + Zc * up[2]) * f, d, f];
  };
  const tone = (mt, l, top) => {
    if (mt.flat) return mt.c;
    // Flanc éclairé = la teinte de base de la livrée (comme au profil) ; seuls les plans très exposés s'éclaircissent.
    if (fine) return mt.R[top ? (l > 0.55 ? 4 : 3) : l > 0.88 ? 3 : l > 0.18 ? 2 : l > -0.35 ? 1 : 0];
    return mt.R[top ? 3 : l > 0.88 ? 3 : l > -0.1 ? 2 : 1];
  };
  const buf = new Map();
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  let clip = [-4000, 4000, -4000, 4000]; // le décor ne se trace que dans le cadre (le terminal sort de l'image)
  const plot = (ix, iy, d, c, m, zw, ship) => {
    if (ix < clip[0] || ix > clip[1] || iy < clip[2] || iy > clip[3]) return;
    const kk = ix + 8192 * iy, cur = buf.get(kk);
    if (!cur || d > cur.d) buf.set(kk, { d, c, ix, iy, m, zw, ship });
  };
  let sx0 = Infinity, sx1 = -Infinity, sy0 = Infinity, sy1 = -Infinity; // emprise du navire seul
  for (let Z = 0; Z < nz; Z++) for (let Y = 0; Y < ny; Y++) for (let X = 0; X < nx; X++) {
    const m = grid[X + nx * (Y + ny * Z)];
    if (!m) continue;
    let open = false; // un cube tout entouré (l'intérieur de la coque) ne montre aucune face : on passe vite
    for (const [fx, fy, fz] of FACES) if (fx * dir[0] + fy * dir[1] + fz * dir[2] > 0.01 && !has(X + fx, Y + fy, Z + fz)) { open = true; break; }
    if (!open) continue;
    const U0 = X - cx0, V0 = Y - cyv, Zc = Z - z0;
    // Normale douce : d'où vient le vide autour du cube.
    let gx = 0, gy = 0, gz = 0;
    for (let dz = -1; dz <= 1; dz++) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if ((dx || dy || dz) && !has(X + dx, Y + dy, Z + dz)) { gx += dx; gy += dy; gz += dz; }
    const mt = mats[m - 1], sid = shape[X + nx * (Y + ny * Z)];
    const hn = sid ? shapes[sid](X * q, (Y - cyv) * q, Z * q - M.S0 - M.up) : null;
    for (const [fx, fy, fz] of FACES) {
      if (has(X + fx, Y + fy, Z + fz)) continue;
      const nd = fx * dir[0] + fy * dir[1] + fz * dir[2];
      if (nd <= 0.01) continue;
      let nxx = fx * 0.45 + gx * 0.08, nyy = fy * 0.45 + gy * 0.08, nzz = fz * 0.45 + gz * 0.08;
      if (hn && (!fz || sid > 1)) [nxx, nyy, nzz] = hn;
      const nn = Math.hypot(nxx, nyy, nzz) || 1;
      const c = tone(mt, (nxx * light[0] + nyy * light[1] + nzz * light[2]) / nn, fz);
      const f0 = proj(U0, V0, Zc)[3];
      const N = Math.max(2, Math.ceil(f0 * 2.2));
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const a = -0.5 + (i + 0.5) / N, b = -0.5 + (j + 0.5) / N;
        let U = U0, V = V0, ZZ = Zc;
        if (fz) { U += a; V += b; ZZ += 1; } else if (fx) { U += fx * 0.5; V += a; ZZ += 0.5 + b; } else { V += fy * 0.5; U += a; ZZ += 0.5 + b; }
        const [sx, sy, d] = proj(U, V, ZZ);
        const ix = Math.floor(sx + 0.5), iy = Math.floor(sy + 0.5);
        plot(ix, iy, d, c, m, ZZ, true);
        if (ix < sx0) sx0 = ix; if (ix > sx1) sx1 = ix; if (iy < sy0) sy0 = iy; if (iy > sy1) sy1 = iy;
      }
    }
  }
  // Le cadre est connu dès que le navire est tracé : build() le place d'après son emprise et son étrave.
  if (o.clip) {
    const { W, H, WL, at } = o.clip, st = proj(M.bowX / q - cx0, 0, 0.2 / q), cx = (sx0 + sx1) / 2 - at * W, cy = st[1] - WL;
    clip = [Math.floor(cx) - 3, Math.ceil(cx + W) + 3, Math.floor(cy) - 3, Math.ceil(cy + H) + 3];
  }
  // Décor (quai, grues, hangars) : boîtes et câbles en mètres, tracés en triangles avec leur profondeur.
  const toV = (p) => [p[0] / q - cx0, p[1] / q, p[2] / q];
  const tri = (A, B, C, c, m) => {
    const x0 = Math.floor(Math.min(A[0], B[0], C[0])), x1 = Math.ceil(Math.max(A[0], B[0], C[0]));
    const y0 = Math.floor(Math.min(A[1], B[1], C[1])), y1 = Math.ceil(Math.max(A[1], B[1], C[1]));
    const den = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]);
    if (Math.abs(den) < 1e-9) return;
    for (let y = Math.max(y0, clip[2]); y <= Math.min(y1, clip[3]); y++) for (let x = Math.max(x0, clip[0]); x <= Math.min(x1, clip[1]); x++) {
      const w1 = ((B[1] - C[1]) * (x - C[0]) + (C[0] - B[0]) * (y - C[1])) / den, w2 = ((C[1] - A[1]) * (x - C[0]) + (A[0] - C[0]) * (y - C[1])) / den, w3 = 1 - w1 - w2;
      if (w1 < -1e-6 || w2 < -1e-6 || w3 < -1e-6) continue;
      plot(x, y, w1 * A[2] + w2 * B[2] + w3 * C[2], c, m, w1 * A[3] + w2 * B[3] + w3 * C[3], false);
    }
  };
  const P4 = (p) => { const v = toV(p), r = proj(v[0], v[1], v[2]); return [r[0], r[1], r[2], v[2]]; };
  for (const pr of M.prims || []) {
    if (pr.type === 'beam') { // poutre : un quadrilatère face à la caméra, plus fin vers le bout
      const A = P4(pr.a), Bp = P4(pr.b), dx = Bp[0] - A[0], dy = Bp[1] - A[1], n = Math.hypot(dx, dy) || 1, nx2 = -dy / n, ny2 = dx / n;
      const ra = Math.max(0.6, (pr.r / q) * (dist / (dist - A[2]))), rb2 = Math.max(0.5, ((pr.r2 ?? pr.r) / q) * (dist / (dist - Bp[2])));
      const mt = mats[pr.m - 1], c1 = tone(mt, 0.9, 0), c2 = tone(mt, 0.2, 0);
      const Q = [[A[0] + nx2 * ra, A[1] + ny2 * ra, A[2], A[3]], [Bp[0] + nx2 * rb2, Bp[1] + ny2 * rb2, Bp[2], Bp[3]], [Bp[0] - nx2 * rb2, Bp[1] - ny2 * rb2, Bp[2], Bp[3]], [A[0] - nx2 * ra, A[1] - ny2 * ra, A[2], A[3]]];
      const M2 = [[A[0], A[1], A[2], A[3]], [Bp[0], Bp[1], Bp[2], Bp[3]]];
      tri(Q[0], Q[1], M2[1], c1, pr.m); tri(Q[0], M2[1], M2[0], c1, pr.m); tri(M2[0], M2[1], Q[2], c2, pr.m); tri(M2[0], Q[2], Q[3], c2, pr.m);
      continue;
    }
    if (pr.type === 'quad') { // polygone plat convexe, normale donnée (terre-plein, mur de quai, toit de cuve)
      const n = pr.n;
      if (n[0] * dir[0] + n[1] * dir[1] + n[2] * dir[2] <= 0.01) continue;
      const c = tone(mats[pr.m - 1], n[0] * light[0] + n[1] * light[1] + n[2] * light[2], n[2]), Q = pr.pts.map(P4);
      for (let i = 1; i + 1 < Q.length; i++) tri(Q[0], Q[i], Q[i + 1], c, pr.m);
      continue;
    }
    if (pr.type === 'line') {
      const A = P4(pr.a), Bp = P4(pr.b), n = Math.max(1, Math.ceil(Math.max(Math.abs(Bp[0] - A[0]), Math.abs(Bp[1] - A[1]))));
      for (let i = 0; i <= n; i++) { const f = i / n; plot(Math.round(A[0] + (Bp[0] - A[0]) * f), Math.round(A[1] + (Bp[1] - A[1]) * f), A[2] + (Bp[2] - A[2]) * f + 0.5, mats[pr.m - 1].c, pr.m, A[3] + (Bp[3] - A[3]) * f, false); }
      continue;
    }
    const [ax, ay, az] = pr.a, [bx, by, bz] = pr.b;
    const faces = [
      [[0, 0, 1], [[ax, ay, bz], [bx, ay, bz], [bx, by, bz], [ax, by, bz]]],
      [[1, 0, 0], [[bx, ay, az], [bx, by, az], [bx, by, bz], [bx, ay, bz]]],
      [[-1, 0, 0], [[ax, ay, az], [ax, by, az], [ax, by, bz], [ax, ay, bz]]],
      [[0, 1, 0], [[ax, by, az], [bx, by, az], [bx, by, bz], [ax, by, bz]]],
      [[0, -1, 0], [[ax, ay, az], [bx, ay, az], [bx, ay, bz], [ax, ay, bz]]],
    ];
    for (const [n, pts] of faces) {
      if (n[0] * dir[0] + n[1] * dir[1] + n[2] * dir[2] <= 0.01) continue;
      const m = n[2] && pr.top ? pr.top : pr.m, mt = mats[m - 1];
      const c = tone(mt, n[0] * light[0] + n[1] * light[1] + n[2] * light[2], n[2]);
      const Q = pts.map(P4);
      tri(Q[0], Q[1], Q[2], c, m); tri(Q[0], Q[2], Q[3], c, m);
    }
  }
  for (const e of buf.values()) { if (e.ix < minX) minX = e.ix; if (e.ix > maxX) maxX = e.ix; if (e.iy < minY) minY = e.iy; if (e.iy > maxY) maxY = e.iy; }
  const pad = 2, w = maxX - minX + 1 + pad * 2, h = maxY - minY + 1 + pad * 2;
  const cell = new Array(w * h).fill(null), dep = new Float32Array(w * h).fill(-1e9), mid = new Int32Array(w * h), zw = new Float32Array(w * h), isShip = new Uint8Array(w * h);
  for (const e of buf.values()) { const i = (e.iy - minY + pad) * w + (e.ix - minX + pad); cell[i] = e.c; dep[i] = e.d; mid[i] = e.m; zw[i] = e.zw; isShip[i] = e.ship ? 1 : 0; }
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    if (!cell[i] && cell[i - 1] && cell[i + 1] && cell[i - w] && cell[i + w]) { const j = i - w; cell[i] = cell[j]; dep[i] = dep[j]; mid[i] = mid[j]; zw[i] = zw[j]; isShip[i] = isShip[j]; }
  }
  // Façon pixel à la main : chaque pièce posée devant une autre est cernée d'un trait sombre (sur la pièce de derrière),
  // et le haut d'une pièce prend un liseré clair, comme les boîtes du profil (box3 : toit clair, arêtes sombres).
  {
    const out = cell.slice(), gap = 1.5;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (!cell[i]) continue;
      const m = mid[i];
      let behind = false;
      for (const j of [i - 1, i + 1, i - w, i + w]) if (cell[j] && mid[j] !== m && dep[j] - dep[i] > gap) behind = true;
      if (behind) out[i] = mix(cell[i], INK, fine ? 0.55 : 0.7);
      else if (fine && !mats[m - 1].flat && !mats[m - 1].noHi && (!cell[i - w] || (mid[i - w] !== m && dep[i] - dep[i - w] > gap))) out[i] = mix(cell[i], '#ffffff', 0.22);
    }
    for (let i = 0; i < cell.length; i++) cell[i] = out[i];
  }
  const P = (xm, ym, zm) => { const [sx, sy] = proj(xm / q - cx0, ym / q, zm / q); return [sx - minX + pad, sy - minY + pad]; };
  // Emblème de la compagnie sur la cheminée, sur la face la plus visible, comme sur le profil.
  if (M.funnelBox && o.logo !== null) {
    const [fx1, fx2, fw, fz1, fz2] = M.funnelBox;
    const faces = [[P(fx2, -fw, fz1), P(fx2, fw, fz1), P(fx2, fw, fz2), P(fx2, -fw, fz2)], [P(fx1, -fw, fz1), P(fx2, -fw, fz1), P(fx2, -fw, fz2), P(fx1, -fw, fz2)]];
    const sz = (f) => { const xs = f.map((p) => p[0]), ys2 = f.map((p) => p[1]); return [Math.min(...xs), Math.max(...xs), Math.min(...ys2), Math.max(...ys2)]; };
    const best = faces.map(sz).sort((a, b) => (b[1] - b[0]) * (b[3] - b[2]) - (a[1] - a[0]) * (a[3] - a[2]))[0];
    const wPx = Math.floor(best[1] - best[0]) - 1, hPx = Math.floor(best[3] - best[2]) - 1;
    const Mk = wPx >= 3 && hPx >= 3 ? emblemMask(o.logo || 'ancre', Math.min(wPx, fine ? 11 : 7), Math.min(hPx, fine ? 9 : 6)) : null;
    if (Mk) {
      const ink = emblemInk(o.color || '#3e8ef7');
      const ax = Math.round((best[0] + best[1]) / 2 - Mk[0].length / 2), ay = Math.round((best[2] + best[3]) / 2 - Mk.length / 2);
      Mk.forEach((row, j) => row.forEach((on, i) => { const k = (ay + j) * w + ax + i; if (on && k >= 0 && k < cell.length && mid[k] === M.mCo) cell[k] = ink; }));
    }
  }
  // Contour extérieur, seulement au-dessus de l'eau (sous l'eau, la mer recouvre la coque).
  const fill = cell.slice(), outline = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (fill[i]) continue;
    let n = null, nz2 = 0, sh = 0;
    for (const j of [i + w, i - 1, i + 1, i - w]) if (j >= 0 && j < fill.length && fill[j] && Math.abs((j % w) - x) <= 1) { n = fill[j]; nz2 = zw[j]; sh = isShip[j]; break; }
    if (n && nz2 > 0.5) outline.push([i, fine ? mix(n, INK, 0.75) : INK, nz2, sh]);
  }
  for (const [i, c, z, sh] of outline) { cell[i] = c; zw[i] = z; isShip[i] = sh; } // le trait appartient à sa pièce (navire ou décor)
  return {
    cell, zw, isShip, w, h, dep,
    far: -cx0 * dir[0], // profondeur de la poupe : au-delà, le décor se perd dans la brume
    ship: [sx0 - minX + pad, sx1 - minX + pad, sy0 - minY + pad, sy1 - minY + pad],
    stem: P(M.bowX, 0, 0.2),
    flying: M.flying, contacts: M.contacts.map(([x, y]) => P(x, y, 0)), foot: M.foot.map(([x, y]) => P(x, y, 0)), aft: [P(0, 0, 0), P(M.L, 0, 0)],
    hz: -dist * Math.tan(cam.pitch) - minY + pad, // l'horizon de la caméra : là où file la surface de l'eau
    funnel: M.funnelTop ? P(M.funnelTop[0], 0, M.funnelTop[2]) : null,
  };
}


// ---------- Cadrage : taille des cubes et plongée de la caméra ----------
const YAW = 0.36, DIST = 2.4; // l'étrave à 20° environ, perspective douce (choix du propriétaire : « A »)
// Le navire tient dans le cadre (hauteur ~72 %, largeur ~66 %, surface plafonnée : une coque massive comme le roulier ne
// remplit pas tout), et la plongée place l'horizon de la caméra vers 30 % du haut : l'eau peinte va jusqu'à l'horizon
// vrai, donc la poupe et le bout du quai, plus loin, posent toujours sur l'eau. Trois rendus grossiers pour s'y caler.
function frameShip(key, o, W, H, WL) {
  const A = artOf(key);
  const hAir = Math.max(A.D - (o.laden ? A.T : A.Tb), 2) + (A.house ? A.house.decks * 2.8 + 8 : 0) + (A.lift ? A.lift.h * LIFT_EX : 0);
  const want = WL - Math.round(H * 0.3);
  let pitch = 0.12, q = 1;
  for (let i = 0; i < 3; i++) {
    const cam = { yaw: YAW, pitch, dist: DIST };
    const projW = A.B * 1.1 + A.L * Math.sin(YAW), projH = hAir + A.L * Math.sin(pitch) * 0.55;
    // Rendus grossiers à la taille d'un petit cadre (214 px) : les rapports mesurés ne dépendent pas de la finesse.
    const q0 = 2 * Math.max(projH / (H * 0.74), projW / (W * 0.66)) * Math.max(1, W / 214);
    const R0 = renderModel(buildModel(key, { ...o, q: q0, fine: false, port: false }), cam, false);
    const sw0 = R0.ship[1] - R0.ship[0], sh0 = R0.stem[1] - R0.ship[2];
    let a0 = 0;
    for (let j = 0; j < R0.isShip.length; j++) if (R0.isShip[j] && R0.cell[j]) a0++;
    q = q0 * Math.max(sh0 / (H * 0.72), sw0 / (W * 0.66), Math.sqrt(a0 / (W * H * 0.18)));
    if (i === 2) break;
    const gap = ((R0.stem[1] - R0.hz) * q0) / q; // de la ligne d'eau à l'étrave jusqu'à l'horizon, en pixels du cadre
    pitch = Math.min(0.24, Math.max(0.05, pitch * (want / Math.max(1, gap))));
  }
  return { cam: { yaw: YAW, pitch, dist: DIST }, q };
}

// La maquette rendue une fois (100 à 300 ms) ; chaque image ne repeint que le décor qui bouge.
function build(key, o) {
  const { W, H } = o, fine = o.style !== 'chunky', docked = !!o.docked;
  const WL = H - Math.max(3, Math.round(H * 0.12));
  const { cam, q } = frameShip(key, o, W, H, WL);
  // À quai, le navire un peu à gauche (le quai occupe la droite) ; en mer, au milieu. L'étrave sur la ligne d'eau.
  const at = docked ? 0.42 : 0.5;
  const R = renderModel(buildModel(key, { ...o, q, fine, port: docked }), cam, fine, { ...o, clip: { W, H, WL, at } });
  const ox = Math.round(W * at - (R.ship[0] + R.ship[1]) / 2), oy = WL - Math.round(R.stem[1]);
  const horizon = Math.max(3, Math.min(WL - 4, oy + Math.round(R.hz)));
  return { W, H, fine, docked, R, ox, oy, horizon, dark: (o.wear || 0) > 0.45, span: artOf(key).L / q };
}

const HAZE = '#b3cfd6'; // la brume du lointain, couleur de la côte
const ints = new Map(); // '#rrggbb' → pixel de l'ImageData
const toInt = (h) => {
  let v = ints.get(h);
  if (v === undefined) { const n = parseInt(h.slice(1), 16); v = (0xff000000 | ((n & 0xff) << 16) | (n & 0xff00) | ((n >> 16) & 0xff)) >>> 0; ints.set(h, v); }
  return v;
};

// ---------- Une image : ciel, côte, mer ou bassin, fumée, navire et quai, reflet, écume, mouettes ----------
function frame(S, t) {
  const { W, H, fine, docked, R, ox, oy, horizon } = S;
  const u = Math.max(1, H / 59); // écume et embruns à l'échelle du cadre (dessiné autrefois à 214 × 59, pixels fins depuis)
  const px = new Array(W * H).fill(null);
  const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) px[y * W + x] = c; };
  const sea = fine ? SEA_FINE : SEA_CHUNKY;
  // Ciel et nuages, comme compose() dans pixelship.js (même palette, même trame).
  for (let y = 0; y < horizon; y++) {
    const f = (y / Math.max(1, horizon - 1)) * (SKY.length - 1), i = Math.min(SKY.length - 2, Math.floor(f)), fr = f - i;
    for (let x = 0; x < W; x++) px[y * W + x] = fr > bay(x, y) ? SKY[i + 1] : SKY[i];
  }
  const cloud = (cx, cy, w) => {
    const hh = Math.max(2, Math.round(w / 4.5));
    for (let y = -hh; y <= 1; y++) for (let x = -w; x <= w; x++) {
      const bump = Math.sin(x * (fine ? 0.45 : 0.7)) * 0.18 + Math.sin(x * 0.21 + 1) * 0.12;
      const k = (x * x) / (w * w) + ((y + bump * hh) * (y + bump * hh)) / (hh * hh);
      const X = cx + x, Y = cy + y;
      if (k < 1 && X >= 0 && X < W && Y >= 0 && Y < horizon) px[Y * W + X] = y >= 0 ? '#d7e7ee' : k > 0.7 && y < -hh * 0.4 ? '#eef6f8' : '#fbfdfc';
    }
  };
  const dr = t * (fine ? 1.4 : 0.9), cw = Math.max(6, Math.round(W * 0.06));
  cloud(Math.round(W * 0.2 + dr) % (W + 50) - 25, Math.round(horizon * 0.35), cw);
  cloud(Math.round(W * 0.78 + dr * 0.7) % (W + 50) - 25, Math.round(horizon * 0.62), Math.round(cw * 0.65));
  // Côte lointaine : collines pâles (toute la largeur au port, à droite seulement en mer) et, au port, portiques pâles.
  for (let x = docked ? 0 : Math.round(W * 0.58); x < W; x++) {
    const hh = Math.max(0, Math.round((Math.sin(x * 0.045 + 1.3) * 0.5 + Math.sin(x * 0.11) * 0.25 + 0.4) * (fine ? 5 : 3)));
    for (let y = horizon - hh; y < horizon; y++) if (y >= 0) px[y * W + x] = bay(x, y) < 0.5 ? '#b3cfd6' : '#bdd6dc';
  }
  if (docked) for (const [cx, hh] of [[0.72, 0.5], [0.8, 0.42], [0.93, 0.55]]) {
    const X = Math.round(W * cx), Hh = Math.round(Math.min(horizon * hh * 0.5, H * 0.14)), c = '#a9c6ce';
    for (let y = Math.max(0, horizon - Hh); y < horizon; y++) { set(X - 3, y, c); set(X + 3, y, c); }
    for (let x = X - 9; x <= X + 6; x++) set(x, horizon - Hh, c);
    for (let i = 0; i < 4; i++) set(X - i, horizon - Hh - 1 - i, c);
  }
  // Mer jusqu'à l'horizon de la caméra ; le bassin du port est plus calme (moins de crêtes).
  const seaAt = (y) => { const d = (y - horizon) / Math.max(1, H - horizon); return sea[Math.min(sea.length - 1, Math.floor(Math.max(0, d) ** 0.9 * sea.length))]; };
  for (let y = horizon; y < H; y++) {
    const d = (y - horizon) / Math.max(1, H - horizon), f = d ** 0.9 * sea.length, i = Math.min(sea.length - 1, Math.floor(f));
    const nxt = sea[Math.min(sea.length - 1, i + 1)], fr = f - i;
    for (let x = 0; x < W; x++) px[y * W + x] = fr > 0.75 && bay(x, y) < (fr - 0.75) * 3 ? nxt : sea[i];
    for (let j = 0; j < (docked ? 1 : fine ? 3 : 2); j++) {
      if (docked && !(y % 2)) continue;
      const len = Math.round((2 + Math.floor(d * (docked ? (fine ? 6 : 4) : fine ? 8 : 5))) * u), seed = (y * 7919 + j * 104729 + (docked ? 104729 : 0)) % 9973;
      const v = docked ? 2 + d * 4 : 5 + d * 9;
      const xx = Math.floor((((seed * 13.37 + t * v * (y % 2 ? 1 : -0.7)) % (W + 20)) + W + 20) % (W + 20)) - 10;
      for (let k = 0; k < len; k++) if (xx + k >= 0 && xx + k < W) px[y * W + xx + k] = d < 0.35 ? '#a9d3d6' : sea[Math.max(0, i - (docked ? 1 : 2))];
    }
  }
  for (let x = 0; x < W; x++) px[horizon * W + x] = '#93bfca';
  const inL = (x, y) => x - ox >= 0 && y - oy >= 0 && x - ox < R.w && y - oy < R.h;
  const L = (x, y) => (y - oy) * R.w + (x - ox);
  if (R.flying && R.foot.length > 2) { // l'ombre de la coque en vol sur l'eau
    const F = R.foot.map(([x, y]) => [x + ox, y + oy]);
    const y0 = Math.max(horizon, Math.floor(Math.min(...F.map((p) => p[1])))), y1 = Math.min(H - 1, Math.ceil(Math.max(...F.map((p) => p[1]))));
    for (let y = y0; y <= y1; y++) {
      const xs = [];
      for (let i = 0; i < F.length; i++) {
        const [ax, ay] = F[i], [bx, by] = F[(i + 1) % F.length];
        if ((ay <= y + 0.5) !== (by <= y + 0.5)) xs.push(ax + ((y + 0.5 - ay) * (bx - ax)) / (by - ay));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(0, Math.round(xs[k])); x <= Math.min(W - 1, Math.round(xs[k + 1])); x++) px[y * W + x] = mix(px[y * W + x], '#0f2a33', 0.55);
    }
  }
  // Fumée derrière la cheminée : panaches qui grossissent vers l'arrière, légers au port, noirs sur un vieux moteur.
  if (R.funnel) {
    const [fx, fy] = [R.funnel[0] + ox, R.funnel[1] + oy], n = docked ? (fine ? 6 : 4) : fine ? 8 : 6, dark = S.dark;
    const sc = Math.max(0.6, Math.min(1.6, H / 96)) * (docked ? (fine ? 0.8 : 0.6) : fine ? 1 : 0.7);
    for (let k = 0; k < n; k++) {
      const ph = (t * (docked ? 0.22 : 0.32) + k / n) % 1, cx = fx - 1 - ph * (docked ? 26 : 40) * sc, cy = fy - 2 - ph * (docked ? 22 : 20) * sc + Math.sin(ph * 6 + k) * 1.2;
      const rr = (docked ? 2 + ph * 5 : 2.4 + ph * 6) * sc;
      for (let y = Math.floor(cy - rr); y <= cy + rr; y++) for (let x = Math.floor(cx - rr); x <= cx + rr; x++) {
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const dd = ((x - cx) ** 2 + (y - cy) ** 2) / (rr * rr);
        if (dd > 1 || bay(x, y) > (1 - ph) * (dark ? (docked ? 0.9 : 0.95) : docked ? 0.5 : 0.65) * (1.2 - dd * 0.4)) continue;
        px[y * W + x] = dd < 0.45 && (dark || y < cy) ? (dark ? '#2c2f31' : '#f6f6f1') : dark ? '#45494b' : '#d0d8db';
      }
    }
  }
  // Navire et quai : ce qui est sous la ligne d'eau prend la teinte de la mer (la coque s'enfonce, rien ne flotte).
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!inL(x, y)) continue;
    const i = L(x, y), c = R.cell[i];
    if (!c) continue;
    // Le quai qui file derrière la poupe se perd dans la brume, jusqu'à la côte pâle de l'horizon.
    const haze = R.isShip[i] ? 0 : Math.min(1, Math.max(0, (R.far - R.dep[i] - S.span * 0.3) / (S.span * 2.5)));
    const cc = haze > 0.02 ? mix(c, HAZE, Math.min(0.75, haze)) : c;
    px[y * W + x] = R.zw[i] >= 0 ? cc : mix(cc, seaAt(Math.max(y, horizon)), 0.82);
  }
  // Reflet : sous chaque point de contact avec l'eau, l'image renversée de ce qui est au-dessus, qui ondule.
  for (let x = 0; x < W; x++) {
    if (x - ox < 0 || x - ox >= R.w) continue;
    for (let y = H - 1; y > horizon; y--) {
      if (!inL(x, y) || !R.cell[L(x, y)] || R.zw[L(x, y)] < 0) continue;
      if (inL(x, y + 1) && R.cell[L(x, y + 1)] && R.zw[L(x, y + 1)] >= 0) continue;
      if (R.flying && R.isShip[L(x, y)]) break; // coque en vol : pas de reflet collé dessous, l'ombre et les gerbes le disent
      for (let k = 1; y + k < H; k++) { // y = dernier pixel émergé de cette colonne : on renverse vers le bas
        const ty = y + k, sy = y - k + 1;
        if (inL(x, ty) && R.cell[L(x, ty)] && R.zw[L(x, ty)] >= 0) break; // un autre objet émergé
        if (k % 3 === 2 && k > 1) continue;
        const sx = x + Math.round(Math.sin(k * 0.8 + t * 1.6) * (0.5 + k * 0.08));
        if (!inL(sx, sy)) break;
        const c = R.cell[L(sx, sy)];
        if (!c || R.zw[L(sx, sy)] < 0) break;
        px[ty * W + x] = mix(c, seaAt(ty), Math.min(0.85, 0.42 + k * 0.035));
      }
      if (R.isShip[L(x, y)] && y + 1 < H && bay(x + Math.floor(t * 4), y) < 0.6) px[(y + 1) * W + x] = mix(px[(y + 1) * W + x], '#e8f2f4', 0.55); // ligne d'eau claire
      break;
    }
  }
  // En mer, la moustache d'étrave : l'eau monte contre l'étrave et s'ouvre des deux côtés, en écume blanche.
  if (!docked && !R.flying) {
    const bx = Math.round(R.stem[0] + ox), by = Math.round(R.stem[1] + oy);
    const shipAt = (x, y) => inL(x, y) && !!R.cell[L(x, y)];
    let x1 = bx, x2 = bx;
    while (x1 > 0 && shipAt(x1 - 1, by - 1)) x1--;
    while (x2 < W - 1 && shipAt(x2 + 1, by - 1)) x2++;
    const span = Math.min(Math.max(3, (x2 - x1) / 2), W * 0.08), FOAM = '#f6f6f0', FOAM2 = '#cfe3ea';
    for (let x = Math.floor(bx - span * 1.6); x <= bx + span * 1.6; x++) {
      const d = Math.abs(x - bx) / span, wob = Math.sin(x * 0.7 + t * 6) * 0.6;
      if (d <= 1.05) {
        const hgt = Math.round(((fine ? 2.5 : 1.5) * (1 - d) ** 1.5 + 1 + wob * 0.5) * u);
        for (let k = 0; k < hgt; k++) if (bay(x, by - k) < 0.85 - (k / u) * 0.15) set(x, by - k, k >= u ? FOAM : FOAM2);
        for (let k = 1; k <= u; k++) set(x, by + k, FOAM2);
      } else {
        const e = d - 1, yy = by + Math.round((e * (fine ? 5 : 3) + wob) * u), ph = (e * 3 - t * 1.4) % 1;
        if (((ph + 1) % 1) < 0.55 && bay(x, yy) < 0.9 - e * 0.9) for (let k = 0; k < u; k++) set(x, yy + k, e < 0.3 ? FOAM : FOAM2);
      }
    }
  }
  if (R.flying) { // gerbes blanches où les jambes (ou la jupe) coupent l'eau, traînée vers l'arrière
    const FOAM = '#f6f6f0', FOAM2 = '#cfe3ea';
    const [[sx, sy], [bx, by]] = R.aft, n = Math.hypot(sx - bx, sy - by) || 1, ax = (sx - bx) / n, ay = (sy - by) / n;
    const ring = R.flying === 'hover';
    for (const [cx0, cy0] of R.contacts) {
      const cx = Math.round(cx0 + ox), cy = Math.round(cy0 + oy);
      const U = Math.round(u);
      if (ring) { for (let dx = 0; dx < U; dx++) { if (bay(cx + dx + Math.floor(t * 6), cy) < 0.7) set(cx + dx, cy, FOAM); if (bay(cx + dx, cy - 1 + Math.floor(t * 3)) < 0.35) set(cx + dx, cy - 1, FOAM2); } continue; }
      for (let dx = -2 * U; dx <= 2 * U; dx++) for (let k = 0; k < U; k++) set(cx + dx, cy + k, Math.abs(dx) < 2 * U ? FOAM : FOAM2);
      for (let dx = -U; dx <= U; dx++) for (let k = 1; k <= U; k++) if (bay(cx + dx, cy - k + Math.floor(t * 4)) < 0.75) set(cx + dx, cy - k, FOAM);
      if (fine) for (let k = U + 1; k <= 2 * U; k++) if (bay(cx, cy - k + Math.floor(t * 4)) < 0.5) set(cx, cy - k, FOAM2);
      for (let k = 3 * U; k < (fine ? 12 : 8) * U; k++) { // traînée
        const x = Math.round(cx + ax * k), y = Math.round(cy + ay * k + (k % 2));
        if (bay(x + Math.floor(t * 5), y) < 0.8 - k * 0.06) set(x, y, k < 6 ? FOAM : FOAM2);
      }
    }
  }
  { // deux mouettes, comme sur le profil
    const gy = Math.round(Math.min(H * 0.2, horizon * 0.5)), gx = Math.round((W * 0.6 + t * 5) % (W + 20)) - 10, flap = Math.floor(t * 3) % 2, gc = '#3a464e';
    // Aux pixels fins, une mouette en « M » : ailes en pente, bouts qui battent (sinon deux tirets).
    const GULL = [[-4, -1, 1], [-3, -2, 1], [-2, -2, 0], [-1, -1, 0], [0, 0, 0], [1, -1, 0], [2, -2, 0], [3, -2, 1], [4, -1, 1]];
    const gull = (x, y) => {
      if (u >= 1.5) { for (const [dx, dy, tip] of GULL) set(x + dx, y + dy - (tip ? flap : 0), gc); return; }
      set(x - 1, y - flap, gc); set(x, y, gc); set(x + 1, y - flap, gc); if (fine) { set(x - 2, y - flap, gc); set(x + 2, y - flap, gc); }
    };
    gull(gx, gy); gull(gx + Math.round((fine ? 10 : 6) * u), gy + Math.round(3 * u));
  }
  const img = new ImageData(W, H), out = new Uint32Array(img.data.buffer);
  for (let i = 0; i < px.length; i++) out[i] = toInt(px[i] || SKY[0]);
  return img;
}

// Une image fixe entière (la maquette puis son image) : ce que calcule le travailleur (shipbow-worker.js).
export const bowImage = (key, o, t) => frame(build(key, o), t);

// Dans pixelship.js : pixelShipMarkup(…, { view: 'bow', docked }). Pixels fins (choix du propriétaire 2026-12-14) : un
// pixel d'écran par pixel du dessin, plafonné à 480 de large (le grand cadre fait environ 428 × 118 à 2560 × 1440) ; au-delà
// les pixels grossissent, la maquette reste rapide. En style gros pixels, plafond à moitié (240), comme avant.
// Les images fixes se dessinent hors de la page (worker) : la page ne se fige plus à l'ouverture des onglets Désarmé et
// Chantier ; en attendant, le profil, et la brume du port passe de l'un à l'autre (veil, shipmist.js).
registerView('bow', { maxW: 480, build, frame, worker: new URL('./shipbow-worker.js', import.meta.url), veil: { phase: mistPhase, draw: drawMist } });
