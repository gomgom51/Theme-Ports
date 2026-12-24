// Les quatre pirates de la fête, de dos, en ombres chinoises (ui/piratescene.js). Chacun rappelle un pirate que tout le monde
// connaît sans en copier aucun (choix du propriétaire, 2026-12-23 : « look like famous pirates without taking any legal risks ») :
// des objets de pirate qui appartiennent à tous, jamais la tenue ni la pose d'un personnage protégé. Le capitaine au crochet suit le
// roman de Barrie (1911, domaine public) : boucles longues, habit de cour, porte-cigares à deux cigares.
import { hash } from './pixel.js';

const SHADOW = '#120b1e', CLOTH = '#24133a', FOLD = '#37193c', SEAM = '#562842', FEATHER = '#6e2a48', GOLD = '#ffd877', GLINT = '#fff1b8', EMBER = '#ff9a3c';
const box = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };

// Un repère : x au milieu des pieds, y au sol, vers le haut en négatif ; s : l'échelle ; lean : de combien la tête penche.
const stand = (x, y, s, lean, tall) => (a, b) => { const k = Math.max(0, -b / tall); return [x + (a + lean * k ** 1.4) * s, y + b * s]; };
// Contour fermé, arrondi entre ses points ([x, y, 1] : un angle vif), rempli ligne par ligne : des bords nets.
function shape(g, at, pts, c = SHADOW) {
  const p = pts.map(([a, b, k]) => [...at(a, b), k]), n = p.length, rows = new Map(), tan = (i) => (p[i][2] ? [0, 0] : [(p[(i + 1) % n][0] - p[(i + n - 1) % n][0]) / 2, (p[(i + 1) % n][1] - p[(i + n - 1) % n][1]) / 2]);
  let [lx, ly] = p[0];
  for (let i = 0; i < n; i++) {
    const A = p[i], B = p[(i + 1) % n], S = tan(i), E = tan((i + 1) % n), m = A[2] && B[2] ? 1 : 8;
    for (let j = 1; j <= m; j++) {
      const u = j / m, u2 = u * u, u3 = u2 * u, a = 2 * u3 - 3 * u2 + 1, b = u3 - 2 * u2 + u, d = 3 * u2 - 2 * u3, e = u3 - u2;
      const nx = a * A[0] + b * S[0] + d * B[0] + e * E[0], ny = a * A[1] + b * S[1] + d * B[1] + e * E[1];
      for (let y = Math.ceil(Math.min(ly, ny) - 0.5); y + 0.5 < Math.max(ly, ny); y++) { if (!rows.has(y)) rows.set(y, []); rows.get(y).push(lx + (nx - lx) * (y + 0.5 - ly) / (ny - ly)); }
      lx = nx; ly = ny;
    }
  }
  g.fillStyle = c;
  for (const [y, xs] of rows) { xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) { const x = Math.round(xs[i]); g.fillRect(x, y, Math.max(1, Math.round(xs[i + 1]) - x), 1); } }
}
// Membre, mèche, plume : une ligne souple de points [x, y, rayon].
function limb(g, at, s, pts, c = SHADOW) {
  g.fillStyle = c;
  for (let i = 0; i + 1 < pts.length || i === 0; i++) {
    const A = pts[i], B = pts[Math.min(i + 1, pts.length - 1)], [ax, ay] = at(A[0], A[1]), [bx, by] = at(B[0], B[1]), n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / Math.max(1, Math.min(A[2], B[2]) * s * 0.75)));
    for (let j = 0; j <= n; j++) {
      const u = j / n, r = Math.max(0.5, (A[2] + (B[2] - A[2]) * u) * s), x = ax + (bx - ax) * u, y = ay + (by - ay) * u;
      for (let d = Math.ceil(-r); d <= r; d++) { const w = Math.sqrt(Math.max(0.2, r * r - d * d)); g.fillRect(Math.round(x - w), Math.round(y + d), Math.max(1, Math.round(w * 2)), 1); }
    }
  }
}
// Une mèche ou un pan de tissu au vent : part de (x, y), n maillons vers (dx, dy) par maillon, ondule de plus en plus.
const wave = (x, y, dx, dy, n, r0, r1, t, ph = 0, amp = 2.4) => Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return [x + dx * i, y + dy * i + Math.sin(t * 5 - i * 0.7 + ph) * amp * k, r0 + (r1 - r0) * k]; });
const glow = (g, at, a, b, w, h, c) => { const [x, y] = at(a, b); box(g, x, y, w, h, c); };

// ---------- 1. Le jeune marin au chapeau de paille : pieds nus, maillot rayé ; le chapeau tourne au bout de son doigt ----------
export function strawHat(g, x, y, t) {
  const s = 1.14, sway = -Math.sin(t * 3) * 3, at = stand(x, y, s, sway, 130), L = (p, c) => limb(g, at, s, p, c), S = (p, c) => shape(g, at, p, c);
  // hanché : le poids sur une jambe, l'autre talon levé ; pantalon roulé à deux hauteurs
  L([[-5, -62, 6.4], [-8, -40, 5.4]]); S([[-15, -42, 1], [-1, -43, 1], [-2, -33, 1], [-14, -32, 1]]); L([[-8, -34, 2.7], [-9, -24, 3.1], [-9, -5, 1.9]]); L([[-9, -1.5, 1.9], [-15, -1, 1.5]]);
  L([[6, -62, 6.4], [14, -38, 5]]); S([[7, -40, 1], [20, -36, 1], [17, -22, 1], [6, -25, 1]]); L([[12, -26, 2.7], [10, -14, 2.7], [9, -6, 1.8]]); L([[9, -5, 1.8], [14, -1, 1.6], [17, -1, 1.3]]);
  L([[-13, -36, 0.6], [-3, -37, 0.6]], FOLD); L([[8, -28, 0.6], [17, -25, 0.6]], FOLD);
  const back = [[-9, -60], [-8, -76], [-11, -95], [-15, -107], [-8, -113], [8, -113], [15, -107], [11, -95], [9, -76], [10, -60]]; S(back, CLOTH);
  for (let i = 0; i < 8; i++) { const b = -105 + i * 5, w = 13.5 - i * 0.8; L([[-w, b, 0.9], [0, b + 1.6, 0.9], [w, b, 0.9]], SHADOW); } // le maillot rayé
  L([[-9, -64, 1.8], [10, -64, 1.8]], SEAM); L(wave(9, -64, 1.7, 2.8, 5, 1.8, 1.2, t, 1), SEAM); L(wave(9, -64, 0.6, 3, 5, 1.6, 1.1, t, 2), SEAM); // une corde pour ceinture
  L([[13, -106, 4.2], [25, -92, 3.2], [12, -78, 2.7]]); // le poing sur la hanche
  L([[0, -110, 3.4], [0, -119, 3.2]]); L([[0, -124, 7.8]]); L([[0, -128, 7.8]]);
  for (let i = 0; i < 12; i++) { const a = -0.45 + i * 0.37, r = 12.5 + hash(i, 3) % 4 + Math.sin(t * 6 + i) * 0.6; L([[Math.cos(a) * 6, -126 - Math.sin(a) * 6, 3], [Math.cos(a + 0.18) * r, -125 - Math.sin(a + 0.18) * r, 0.6]]); } // cheveux en bataille
  // il lance le chapeau et le rattrape du doigt
  const c = t % 4.6, u = c < 1.3 ? c / 1.3 : 0, up = Math.sin(u * Math.PI) * 28, dip = c > 1.24 && c < 1.5 ? Math.sin((c - 1.24) / 0.26 * Math.PI) * 4 : 0;
  L([[-13, -106, 4.2], [-24, -120, 3.3], [-29 + dip * 0.3, -138 + dip, 2.6]]); L([[-29, -141 + dip, 3.1]]); L([[-29, -144 + dip, 1.2], [-29, -152 + dip, 1]]);
  const hx = -29, hy = -155 + dip - up, spin = t * 9, tilt = Math.sin(t * 4.5) * 0.16, hat = (a, b) => at(hx + a - b * tilt, hy + b + a * tilt);
  shape(g, hat, [[-29, 1], [-18, 5], [0, 6.5], [18, 5], [29, 1], [18, -3], [0, -4], [-18, -3]]); shape(g, hat, [[-13, -1, 1], [-12, -9], [-7, -13.5], [0, -14.5], [7, -13.5], [12, -9], [13, -1, 1]]);
  for (let i = 0; i < 9; i++) { const a = spin + i * 0.698, k = Math.sin(a), [ex, ey] = hat(Math.cos(a) * 30, 1 + k * 4.6); if (k > 0) { const [px, py] = hat(Math.cos(a) * 22, k * 3.6); box(g, px, py, 3, 1, i % 3 ? SEAM : GOLD); } if (i % 2) box(g, ex - 1, ey, 3, 1, SHADOW); } // la paille tressée et ses brins défaits
  limb(g, hat, s, [[-12.5, -3.4, 1.5], [0, -2.4, 1.5], [12.5, -3.4, 1.5]], SEAM);
}

// ---------- 2. Le capitaine au crochet : boucles longues, habit de cour, chapeau à plume, deux cigares à la fois ----------
export function hookCaptain(g, x, y, t) {
  const s = 1.1, sway = Math.sin(t * 3 + 1.2) * 2.4, at = stand(x, y, s, sway, 150), L = (p, c) => limb(g, at, s, p, c), S = (p, c) => shape(g, at, p, c), hem = Math.sin(t * 3 + 0.4) * 2;
  for (const [d, k] of [[-1, 9], [1, 12]]) { L([[d * 8, -50, 5], [d * k, -34, 5], [d * k, -26, 4.4], [d * k, -9, 2.6]]); S([[d * k - d * 3, 0, 1], [d * k - d * 4, -8], [d * k + d * 3, -9], [d * k + d * 8, -3.4], [d * k + d * 10, 0, 1], [d * k + d * 2, -1.5, 1], [d * k - d * 1, 0, 1]]); box(g, ...at(d * k - 1, -7), 4, 2, GOLD); } // bas de soie, souliers à boucle et talon
  // l'habit : taille pincée, basques larges, la fente du dos
  S([[-8, -130], [-17, -127], [-20, -118], [-16, -104], [-11, -92], [-17, -76], [-26 + hem, -58], [-30 + hem, -43, 1], [-16 + hem, -39], [-4 + hem, -42, 1], [0, -72, 1], [4 + hem, -42, 1], [16 + hem, -39], [30 + hem, -43, 1], [26 + hem, -58], [17, -76], [11, -92], [16, -104], [20, -118], [17, -127], [8, -130]], CLOTH);
  for (const d of [-1, 1]) { L([[d * 5, -90, 0.7], [d * 9, -72, 0.7], [d * 13 + hem, -44, 0.7]]); L([[d * 9, -88, 0.7], [d * 14, -70, 0.7], [d * 22 + hem, -46, 0.7]]); box(g, ...at(d * 4 - 1, -92), 2, 2, GOLD); } L([[-11, -92, 0.7], [0, -89, 0.7], [11, -92, 0.7]], FOLD); L([[-29 + hem, -45, 0.6], [-16 + hem, -41.5, 0.6], [-5 + hem, -44, 0.6]], SEAM); L([[29 + hem, -45, 0.6], [16 + hem, -41.5, 0.6], [5 + hem, -44, 0.6]], SEAM);
  // le crochet, levé dans le ciel : manche, large revers, dentelle, la coupe de cuir, l'acier
  const up = Math.sin(t * 3 + 1.2) * 3; L([[16, -122, 5], [31, -124, 4.8], [39, -140 - up, 4.4]], CLOTH); S([[31, -140 - up, 1], [47, -143 - up, 1], [48, -155 - up, 1], [32, -152 - up, 1]], CLOTH); L([[32, -142 - up, 0.6], [46, -145 - up, 0.6]], SEAM); for (let i = 0; i < 5; i++) L([[33.5 + i * 3.3, -155 - up - (i % 2) * 2, 2]]); L([[40.5, -157 - up, 3.2], [41, -163 - up, 2.4]]);
  const cx = 47.5, cy = -179 - up, H = [[41, -164 - up, 1.6], [40.6, -171 - up, 1.6]]; for (let i = 0; i <= 14; i++) { const a = Math.PI + 0.1 + i / 14 * 4; H.push([cx + Math.cos(a) * 7.6, cy + Math.sin(a) * 7.6, 1.8 - i * 0.075]); } L(H); L(H.slice(2, 13).map(([a, b]) => [cx + (a - cx) * 1.12, cy + (b - cy) * 1.12, 0.6]), GLINT); const gl = (t * 0.5) % 1; if (gl < 0.12) { const [a, b] = at(cx + 4, cy - 6); box(g, a, b - 5, 1, 11, '#ffffff'); box(g, a - 5, b, 11, 1, '#ffffff'); }
  // l'autre main tient le porte-cigares, deux bouts rouges
  L([[-16, -122, 5], [-32, -113, 4.8], [-33, -125, 4.2]], CLOTH); S([[-41, -121, 1], [-26, -122, 1], [-26, -133, 1], [-41, -132, 1]], CLOTH); L([[-40, -123, 0.6], [-27, -124, 0.6]], SEAM); for (let i = 0; i < 4; i++) L([[-39 + i * 3.6, -133 - (i % 2) * 2, 2]]); L([[-34, -137, 2.8]]); L([[-29, -137, 1], [-42, -141, 1]]); L([[-42, -141, 1.2], [-53, -146, 1.5]]); L([[-42, -141, 1.2], [-54, -139, 1.5]]);
  for (const [a, b, i] of [[-55, -148, 0], [-56, -140, 1]]) { box(g, ...at(a, b), 3, 3, Math.sin(t * 2.4 + i) > 0.2 ? '#ffd070' : EMBER); for (let j = 0; j < 10; j++) { const u = (t * 0.32 + j / 10 + i * 0.05) % 1, [px, py] = at(a - u * 5 + Math.sin(u * 9 + i * 2 + t) * 3, b - 5 - u * 40); g.globalAlpha = 0.5 * (1 - u); box(g, px, py, 1 + u * 3, 2, '#5c2a4c'); } g.globalAlpha = 1; }
  // les boucles, « de longues chandelles noires », qui s'écartent en bas
  L([[0, -126, 4], [0, -134, 4]]); L([[0, -139, 7.6]]); L([[0, -144, 8.4]]);
  for (let i = 0; i < 7; i++) { const k = i - 3, n = 13 + (3 - Math.abs(k)) + i % 2, p = []; for (let j = 0; j <= n; j++) p.push([k * 2.6 + k * j * 0.2 + Math.sin(t * 3 + 1 - j * 0.16) * j * 0.12, -144 + j * 2.7, 1.9 + Math.sin(j * 2.1 + i) * 0.7 - (j > n - 2 ? 0.8 : 0)]); L(p); for (let j = 2; j < n; j += 3) { const [px, py] = at(p[j][0], p[j][1]); box(g, px, py, 2, 1, FOLD); } }
  // le grand chapeau, un bord relevé, et la plume qui retombe derrière
  S([[-33, -147], [-22, -145], [0, -144], [20, -146], [30, -153], [34, -163, 1], [24, -156], [12, -153], [11, -162], [3, -166], [-8, -165], [-12, -154], [-24, -152]]); L([[-12, -154, 1.1], [0, -152, 1.1], [12, -154, 1.1]], SEAM); L([[-24, -147.5, 0.6], [0, -146.5, 0.6], [20, -148.5, 0.6]], FOLD);
  const n = 26, q = (u) => { const a = 0.1 + u * 2.9; return [-8 - u * 5 + Math.cos(a) * 20, -159 - Math.sin(a) * 17 + u * u * 5 + Math.sin(t * 4 - u * 3) * u * 2.4]; };
  for (const [k, c] of [[1, SHADOW], [0.82, FEATHER]]) for (let i = 1; i <= n; i++) { const u = i / n, [a, b] = q(u), [p, o] = q(u - 0.02), d = Math.hypot(a - p, b - o) || 1, fx = (a - p) / d, fy = (b - o) / d, r = k * (2 + 7.5 * Math.sin(Math.min(1, u * 0.6) * Math.PI)); for (const e of [-1, 1]) L([[a, b, 1.5 * k], [a + (-fy * e * 0.75 + fx * 0.7) * r, b + (fx * e * 0.75 + fy * 0.7) * r + Math.sin(t * 7 + i) * 0.5, 1.3 * k]], c); } // les barbes, couchées vers la pointe
  L(Array.from({ length: n }, (_, i) => [...q(i / n), 1 - i * 0.02])); L([[9, -157, 1.8]], GOLD);
}

// ---------- 3. Le forban qui tangue : tricorne de travers sur son foulard, longues mèches, veste fendue, poignets mous, bouteille ----------
// Plus proche du forban de cinéma, à la demande du propriétaire (2026-12-23 : « a bit sparrowy safely ») : par la démarche et les mains
// surtout. Ne pas ajouter ce qui n'appartient qu'à lui : bandana rouge, perles et breloques dans les cheveux, barbiche à deux tresses, boussole, hirondelle, nom.
export function scarfRover(g, x, y, t) {
  const s = 1.12, roll = Math.sin(t * 1.5 + 2.4), swing = Math.cos(t * 1.5 + 2.1), c = (t + 2.2) % 6.2, trip = c < 1.7 ? Math.sin(c / 1.7 * Math.PI) ** 2 : 0; // toutes les six secondes, il perd l'équilibre et se rattrape
  const flap = trip * Math.sin(t * 15), sway = roll * 5 - 7 - trip * 15, hip = 6 + trip * 5 - roll * 1.5, base = stand(x, y, s, sway, 140), at = (a, b) => base(a + hip * Math.sin(Math.min(1, Math.max(0, -b / 128)) * Math.PI), b), L = (p, k) => limb(g, at, s, p, k), S = (p, k) => shape(g, at, p, k);
  // une jambe porte tout, l'autre traîne, genou ouvert ; elle se lève quand il trébuche ; bottes à revers
  const lift = trip * 13, out = trip * 9;
  L([[-5, -68, 7], [-9, -34, 5.4]]); S([[-19, -34], [-9, -32], [1, -34], [-1, -26], [-4, -21], [-5, -8], [-4, 0, 1], [-14, 0, 1], [-13, -8], [-14, -21], [-17, -26]]); L([[-9, -2.5, 2.6], [-20, -2, 2.1]]); L([[-17.5, -32, 0.7], [-9, -30, 0.7], [-0.5, -32, 0.7]], SEAM);
  const kx = 21 + out * 0.6, ky = -37 - lift * 0.7, fx = 16 + out, fy = -1 - lift; L([[6, -68, 7], [kx, ky - 3, 5.6]]); S([[kx - 10, ky - 1], [kx, ky + 3], [kx + 10, ky + 2], [kx + 7, ky + 10], [kx + 4, ky + 15], [fx + 5, fy - 9], [fx + 5, fy, 1], [fx - 5, fy, 1], [fx - 4, fy - 9], [kx - 6, ky + 14], [kx - 9, ky + 8]]); L([[fx, fy - 2, 2.6], [fx + 11, fy - 2.4 - lift * 0.35, 2]]); L([[kx - 8.5, ky + 1.5, 0.7], [kx, ky + 5, 0.7], [kx + 8.5, ky + 4, 0.7]], SEAM);
  // le sabre qui bat la cuisse
  L(Array.from({ length: 11 }, (_, i) => [-13 - i * 3 - swing * i * 0.35 - trip * i * 0.8, -76 + i * 3.7 - i * i * 0.15, 2.2 - i * 0.08])); L([[-12, -84, 1.2], [-5, -76, 1.2], [0, -80, 1.2], [-1, -87, 1.2]], SEAM);
  // la veste : taille prise, deux pans fendus qui balancent en retard
  const h = -swing * 4 + trip * 9;
  S([[-9, -117], [-17, -111], [-15, -96], [-11, -82], [-15, -68], [-20 + h * 0.6, -56], [-26 + h, -43, 1], [-15 + h, -41], [-4 + h * 0.8, -45, 1], [0, -66, 1], [5 + h * 0.8, -44, 1], [16 + h, -39], [29 + h, -43, 1], [22 + h * 0.6, -56], [15, -68], [11, -82], [15, -96], [17, -111], [9, -117]], CLOTH);
  for (const d of [-1, 1]) L([[d * 6, -72, 0.7], [d * 10 + h * 0.4, -58, 0.7], [d * 15 + h * 0.9, -44, 0.7]]); L([[-25 + h, -45, 0.6], [-15 + h, -43, 0.6], [-5 + h * 0.8, -47, 0.6]], SEAM); L([[28 + h, -45, 0.6], [16 + h, -41, 0.6], [6 + h * 0.8, -46, 0.6]], SEAM);
  S([[-12, -84, 1], [0, -81], [12, -84, 1], [13, -74, 1], [0, -71], [-13, -74, 1]], FOLD); L([[-12, -79, 0.6], [0, -76, 0.6], [12, -79, 0.6]], SEAM); for (const [i, dx] of [[0, 0.7], [1, 1.9]]) L(wave(11, -76, dx, 3.2, 8, 2.4, 1.5, t, i * 2, 3), i ? SHADOW : FOLD); // l'écharpe de taille
  // le bras gauche s'écarte pour garder l'équilibre, le poignet mou, la main qui pend ; l'autre oublie la bouteille
  const ex = -32 + trip * 3, ey = -87 - trip * 9 + roll, wx = -48 + trip * 8, wy = -99 + roll * 2.5 - trip * 6 + flap * 3; L([[-14, -109, 5], [-23, -101, 5.2], [ex + 1, ey - 4, 5.4], [ex - 4, ey - 2, 5.2], [wx + 7, wy + 4.5, 5]], CLOTH); L([[wx + 2.5, wy + 0.5, 1.1], [wx + 4.5, wy + 4.5, 1.2], [wx + 7.5, wy + 8.5, 1.1]], FOLD);
  const droop = Math.PI - 0.95 - Math.sin(t * 1.5 + 1.6) * 0.22 + trip * 0.5 + flap * 0.3, HC = Math.cos(droop), HS = Math.sin(droop), ha = (u, v) => at(wx + (u * HC + v * HS) * 1.12, wy + (u * HS - v * HC) * 1.12); L([[wx + 5, wy + 3.5, 2.4], [wx + 1, wy + 0.5, 2.6]]); // u : le long de la main ; v : vers la paume
  shape(g, ha, [[-1, -2.2], [4, -3.6], [8, -3.4], [12, -2], [15.6, 1], [15, 2.4], [11.8, 1.6], [13, 4.2], [11.4, 5.4], [8.4, 4.4], [4, 3.8], [-1, 2.2]]); limb(g, ha, s, [[1, 2, 1.5], [3.6, 6, 1.2], [6.4, 7.8, 0.9]]);
  const by = -116 - roll * 3 - trip * 8 - flap * 2, bx = 38 + trip * 3; L([[15, -109, 4.6], [27, -95, 5.8], [bx - 4, by + 9, 4.8]], CLOTH); L([[bx - 7, by + 8, 1.4], [bx, by + 11, 1.4]], FOLD); L([[bx - 3, by + 7, 2.6], [bx, by, 2.8]]);
  const tip = 0.28 + roll * 0.3 + trip * 0.75, C = Math.cos(tip), Z = Math.sin(tip), bo = (a, b) => at(bx + a * C - b * Z, by + a * Z + b * C); shape(g, bo, [[-5, 9, 1], [-5, -5], [-2, -10], [-2, -18, 1], [2, -18, 1], [2, -10], [5, -5], [5, 9, 1]]); limb(g, bo, s, [[3, -4, 0.6], [3, 6, 0.6]], EMBER); L([[bx + 2, by + 1, 1.2], [bx + 9, by - 3, 0.8]]);
  if (trip > 0.35) for (let i = 0; i < 6; i++) { const u = (t * 1.7 + i / 6) % 1, [px, py] = bo(0, -20); box(g, px + 2 + u * 12 + (i % 3) * 2, py + u * u * 44, 2, 2, '#f6aa4c'); }
  // la tête penche à l'inverse du corps ; les mèches en retard, de longueurs inégales
  const nod = -roll * 0.1 + 0.13 + trip * 0.2, hd = (a, b) => at(a - (b + 122) * nod, b + a * nod), H = (p, k) => limb(g, hd, s, p, k), K = (p, k) => shape(g, hd, p, k);
  L([[0, -113, 3.6], [0, -122, 3.6]]); H([[0, -129, 8]]); H([[0, -133, 8]]);
  for (let i = 0; i < 11; i++) { const k = i - 5, n = 8 + (i * 7) % 5, p = Array.from({ length: n + 1 }, (_, j) => [k * 1.7 + k * j * 0.3 + Math.sin(i * 2.3 + j * 0.9) * 0.8 + (trip * 0.13 - swing * 0.07) * j * j, -130 + j * 3.3 - Math.abs(k) * j * 0.12, 1.9 - j * 0.09]); H(p); }
  K([[-9.5, -128], [-10, -139], [10, -139], [9.5, -128], [0, -125]], CLOTH); for (const d of [0, 3.4, 6.8]) H([[-9.5, -136.5 + d, 0.6], [-1, -133.5 + d * 0.75, 0.6], [7, -130.5 + d * 0.3, 0.6]], d ? FOLD : SEAM); // le foulard sous le chapeau, ses plis tirés vers le nœud
  H([[7, -129, 2.6]], CLOTH); H(wave(9, -130, 2.4, -0.4, 8, 2.4, 1.2, t, 0, 4), CLOTH); H(wave(9, -127, 2.1, 1.1, 6, 2, 1.1, t, 1.6, 3), CLOTH);
  // le tricorne de cuir fatigué, vu de dos : deux cornes basses, le bord relevé, la calotte derrière
  K([[-9, -142], [-9, -152], [-4, -156.5], [4, -156.5], [9, -152], [9, -142]]); K([[-25, -134.5, 1], [-19, -143], [-11, -149], [-3, -147.5], [5, -149], [13, -149.5], [20, -143.5], [25, -136, 1], [13, -137.5], [0, -136], [-13, -136.5]]); H([[-22, -138, 0.7], [-11, -147, 0.7], [-3, -145.5, 0.7], [12, -147.5, 0.7], [22, -138.5, 0.7]], SEAM); H([[-10, -139.5, 0.6], [0, -138.5, 0.6], [11, -140, 0.6]], FOLD);
  for (const d of [-1, 1]) { const o = -swing * 1.2 + trip * 3, a = d * 10; glow(g, hd, a - 0.5, -127, 1, 3, GOLD); glow(g, hd, a - 1.4 + o, -123.5, 3, 4, GOLD); if (Math.floor(t * 2 + d) % 3 === 0) glow(g, hd, a - 0.8 + o, -122.5, 2, 2, '#ffffff'); } // pendants d'or
}

// ---------- 4. Le grand capitaine : jambes interminables, taille fine, cape au vent, col relevé, cheveux longs ; il lève sa coupe ----------
export function tallCaptain(g, x, y, t) {
  const s = 1.04, sway = Math.sin(t * 1.5 + 3.6) * 2, at = stand(x, y, s, sway, 215), L = (p, c) => limb(g, at, s, p, c), S = (p, c) => shape(g, at, p, c), w = (k, a = 4) => Math.sin(t * 2.6 - k) * a;
  // la cape, accrochée aux épaules, emportée sur le côté, bas en dents
  S([[-16, -181], [-6, -160], [2, -136], [10, -108], [17 + w(0.6, 1.5), -84], [21 + w(1, 2), -62, 1], [30 + w(1.4, 3), -76], [39 + w(1.8, 3), -58 + w(2, 3), 1], [47 + w(2.2, 3), -78], [59 + w(2.6, 4), -66 + w(2.6, 4), 1], [63 + w(2.8, 4), -88], [78 + w(3.2, 5), -86 + w(3.2, 5), 1], [66 + w(2.6, 5), -112], [50 + w(1.8, 4), -138], [34 + w(1, 2), -162], [22, -181], [0, -186]], CLOTH);
  for (const [a, b, c, d] of [[2, 12, 24, 30], [8, 25, 41, 48], [14, 38, 57, 66]]) L([[a, -178, 0.8], [b, -146, 0.8], [c + w(1.4, 2), -108, 0.8], [d + w(2.2, 4), -78, 0.8]], SHADOW);
  L([[-5, -118, 5.4], [-7, -96, 4.8], [-8, -74, 4.2]]); L([[4, -118, 5.4], [12, -96, 4.8], [16, -74, 4.2]]); for (const [a, b] of [[-8, -10], [16, 21]]) { S([[a - 7.5, -79, 1], [a + 6.5, -81, 1], [a + 5, -64], [b + 4.4, -36], [b + 2.8, -8], [b + 4, 0, 1], [b - 4.4, 0, 1], [b - 2.8, -8], [b - 4.4, -36], [a - 5, -64]]); L([[a - 6.5, -75, 0.7], [a + 5.5, -76.5, 0.7]], SEAM); } L([[-10, -2, 2], [-18, -1.6, 1.6]]); L([[21, -2, 2], [29, -1.6, 1.6]]); // cuissardes
  S([[-22, -178], [-18, -160], [-10, -138], [-10, -116, 1], [9, -116, 1], [7, -138], [6, -160], [-6, -180]]); L([[-11, -126, 1.5], [0, -121, 1.5], [10, -118, 1.5]], SEAM); // buste en V, ceinture qui tombe
  L([[-8, -124, 1.4], [-20, -94, 1.2], [-32, -62, 0.8]]); L([[-14, -126, 1.1], [-9, -131, 2.4], [-3, -128, 1.1]]); L([[-8, -130, 1.1], [-5, -139, 1.5]]); // la rapière
  // le bras levé, gantelet, et la coupe
  const up = Math.sin(t * 1.5 + 3.6) * 3; L([[-19, -175, 5], [-34, -181, 3.9], [-41, -199 - up, 3.3]]); S([[-48, -195 - up, 1], [-35, -193 - up, 1], [-38, -205 - up, 1], [-45, -205 - up, 1]]); L([[-42, -208 - up, 2.9]]); const c = (a, b) => at(-42 + a, -212 - up + b); shape(g, c, [[-5, 1, 1], [5, 1, 1], [1.2, -2, 1], [1.2, -9, 1], [6, -13], [8, -20], [7.5, -26, 1], [-7.5, -26, 1], [-8, -20], [-6, -13], [-1.2, -9, 1], [-1.2, -2, 1]]); limb(g, c, s, [[5, -23, 0.7], [5, -16, 0.7]], GOLD); limb(g, c, s, [[-6, -26, 0.6], [6, -26, 0.6]], '#c8485c');
  // la tête au milieu du col relevé, les longues mèches dans le vent
  L([[0, -186, 4], [0, -205, 4]]); L([[0, -211, 7.2]]); L([[0, -215, 7.4]]);
  S([[-8, -219], [-10, -210], [-11, -199], [-9, -190], [0, -188], [11, -191], [20 + w(1, 1), -197], [29 + w(1.6, 2), -199 + w(1.8, 2), 1], [23 + w(1.4, 1), -207], [15, -215], [7, -222], [0, -224]]);
  for (let i = 0; i < 7; i++) L(wave(4 + i * 1.2, -219 + i * 3.6, 3.1 - i * 0.12, 1 + i * 0.12, 9 + (i * 3) % 4, 2.6, 0.7, t * 0.8, i * 0.6, 3.4));
  S([[-22, -178, 1], [-19, -190], [-21, -202, 1], [-12, -196], [0, -193], [12, -196], [21, -202, 1], [19, -190], [23, -178, 1], [0, -173]], CLOTH); L([[-18, -198, 0.7], [-16, -188, 0.7], [-18, -179, 0.7]], FOLD); L([[18, -198, 0.7], [16, -188, 0.7], [19, -179, 0.7]], FOLD); L([[-20, -178, 0.8], [0, -173.5, 0.8], [21, -178, 0.8]], SHADOW);
}
