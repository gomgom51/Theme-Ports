// Les quatre grandes médailles des pages de victoire (choix du propriétaire, 2027-01-02) : les dessins de la police d'icônes (vic_* dans
// tools/icons/icons.mjs, même grille de 64, mêmes formes, mêmes places), en métal et en émail, éclairés d'en haut à gauche. build.mjs les
// enregistre dans web/img/medals/. Chaque morceau : sd, la distance à son bord (négative dedans) ; z, son relief ; ramp, ses teintes de la
// plus sombre à la plus claire ; v, sa clarté de 0 à 1 ; cast, l'ombre qu'il porte sur ce qui est derrière ; edge, l'épaisseur de son filet.
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], bay = (x, y) => (B[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
const cl = (v) => Math.max(0, Math.min(1, v)), ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (a, b) => { let x = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = ss(0, 1, x - i), v = ss(0, 1, y - j); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2 + 9, y * 2 + 4) * 0.3 + noise(x * 4 + 3, y * 4 + 7) * 0.15;
const P = (a) => a.map(rgb);
const IRON = P(['#0a0c0f', '#15181c', '#23272d', '#383d45', '#565d67', '#87909b', '#d6dee6']);
const GOLD = P(['#3a1f05', '#6b3f0a', '#9c6512', '#cb9022', '#edbb47', '#ffdf8a', '#fffbe2']);
const PATINA = P(['#0f211d', '#203b34', '#355b50', '#4f7f71', '#79a999', '#b2d8c9', '#effff6']);
const BRONZE = P(['#2a1a0c', '#523619', '#85592a', '#b88846', '#e2bb78', '#fde5b4', '#fffbe8']);
const WORN = P(['#1c2416', '#3a4428', '#64693c', '#948d55', '#c2b67c', '#e9dfae', '#fffbe8']);
const SILVER = P(['#1b2127', '#3a444d', '#65717b', '#929fa9', '#c0cbd2', '#e6edf1', '#ffffff']);
const FLAG = P(['#0c1f3a', '#18365e', '#27548a', '#3a78b8', '#62a0da', '#a3cff2', '#e8f7ff']);
const LEAF = P(['#0c2617', '#184427', '#286638', '#3f8f4c', '#6cb766', '#b0df95', '#ecffd2']);
const WOOD = P(['#230d06', '#4a200d', '#783a19', '#a25a2a', '#c98447', '#ecb577', '#ffe2b4']);
const RED = P(['#25060a', '#530e13', '#8a1c1d', '#c03530', '#e6685a', '#ffb0a0']);
const SEA = P(['#0b2747', '#174673', '#2b6ea3', '#4f99c8', '#8cc6e6', '#dbf3ff', '#ffffff']);
const LAND = P(['#14361e', '#25592f', '#3f8644', '#74b45f', '#bfe08f', '#f4ffd0']);
const CLOTH = P(['#3c0908', '#5f1210', '#85201b', '#ab3027', '#c94539', '#e36a58', '#f79d84']);
const MARBLE = P(['#8f8167', '#b6a88c', '#d2c6ae', '#e6dcc9', '#f4eee2', '#fffdf8']);
const DEEP = P(['#08173d', '#0f2860', '#183f8a', '#2359b3', '#3f7dd2', '#7fb2f0', '#d7ebff']);
const DUSK = P(['#0c0618', '#1a0e31', '#2e1a50', '#472b76', '#65449c', '#8a68c2', '#bfa2ea']);
const INK = [20, 24, 32];

// ---------- Distances ----------
const seg = (x, y, x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1, t = cl(((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1)); return Math.hypot(x - x1 - dx * t, y - y1 - dy * t); };
function poly(pts) { return (x, y) => { let d = 1e9, s = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [a, b] = pts[i], [c, e] = pts[j]; d = Math.min(d, seg(x, y, a, b, c, e)); if ((b > y) !== (e > y) && x < ((c - a) * (y - b)) / (e - b) + a) s = !s; } return s ? -d : d; }; }
const box = (x0, y0, w, h, r) => (x, y) => { const qx = Math.abs(x - x0 - w / 2) - w / 2 + r, qy = Math.abs(y - y0 - h / 2) - h / 2 + r; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r; };
const bez = (p, n = 14) => { const o = []; for (let s = 0; s + 2 < p.length; s += 2) for (let i = 0; i <= n; i++) { const t = i / n, [a, b, c] = [p[s], p[s + 1], p[s + 2]]; o.push([0, 1].map((k) => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * b[k] + t * t * c[k])); } return o; };
const line = (pts) => (x, y) => { let d = 1e9; for (let i = 1; i < pts.length; i++) d = Math.min(d, seg(x, y, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1])); return d; };

// ---------- La lumière : elle vient d'en haut à gauche ----------
const L = (() => { const v = [-0.5, -0.66, 0.56], n = Math.hypot(...v); return v.map((a) => a / n); })();
const lam = (n) => cl(n[0] * L[0] + n[1] * L[1] + n[2] * L[2]);
// Un métal poli reflète un ciel clair, un horizon sombre et le sol.
function metal(n, gloss = 1) {
  const rx = 2 * n[2] * n[0], ry = 2 * n[2] * n[1], rz = 2 * n[2] * n[2] - 1, t = -ry * 0.78 - rx * 0.5;
  let v = 0.47 + 0.3 * t;
  v -= 0.3 * gloss * Math.exp(-(((t + 0.3) / 0.2) ** 2));
  v += 0.2 * gloss * Math.exp(-(((t + 0.85) / 0.2) ** 2));
  v += 0.75 * Math.max(0, rx * L[0] + ry * L[1] + rz * L[2]) ** (10 + 10 * gloss);
  return v;
}
const dome = (d, r) => { const k = cl(d / r); return r * Math.sqrt(1 - (1 - k) ** 2); }; // d : distance au bord, vers l'intérieur

// ---------- Ce que les quatre ont en commun : le cercle, ses douze perles, l'émail ----------
function ring(M) {
  const R0 = 24.2, R1 = 31, mid = (R0 + R1) / 2, r = (x, y) => Math.hypot(x - 32, y - 32);
  return [{ // l'anneau : deux bourrelets et une gorge
    sd: (x, y) => Math.max(r(x, y) - R1, R0 - r(x, y)),
    z: (x, y) => { const k = r(x, y), lip = (at, w) => dome(Math.max(0, w - Math.abs(k - at)), w); return 1.15 * lip(R1 - 1.05, 1.05) + 1.05 * lip(R0 + 0.9, 0.95); },
    ramp: M.ring, v: (n, x, y) => { const k = r(x, y), gorge = Math.exp(-(((k - mid) / 1.5) ** 2)), a = Math.atan2(y - 32, x - 32); return (M.tone || 0) + metal(n, M.gloss) * (1 - gorge * 0.25) + 0.2 * Math.cos(a + 2.25) * (1 - gorge * 0.3) + 0.09 * Math.cos(a * 3 + 1.2) + (M.grain || 0) * (fbm(x * 0.9, y * 0.9) - 0.5); },
  }, ...Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2, cx = 32 + Math.cos(a) * mid, cy = 32 + Math.sin(a) * mid, R = 1.35; return {
    sd: (x, y) => Math.hypot(x - cx, y - cy) - R, edge: 0.55, z: (x, y) => dome(R - Math.hypot(x - cx, y - cy), R), ramp: () => M.bead, v: (n) => 0.16 + metal(n, 0.7), cast: 0.5 }; })];
}
function enamel(ramp, tex) {
  const r = (x, y) => Math.hypot(x - 32, y - 32);
  return { sd: (x, y) => r(x, y) - 23.6, z: () => 0, ramp, flat: true, v: (n, x, y) => {
    const k = r(x, y), dx = x - 32, dy = y - 32, lit = Math.exp(-(((x - 26) ** 2 + (y - 23) ** 2) / 330)), up = (-dx * 0.55 - dy * 0.83) / 24;
    let v = tex(x, y) + 0.26 * lit - 0.13;
    v -= 0.42 * ss(18.5, 23.6, k) * cl(0.35 + up); // l'ombre du cercle sur l'émail
    v += 0.3 * Math.exp(-(((k - 21.6) / 1.1) ** 2)) * cl(-up - 0.35) * 1.5; // la lumière prise au fond du verre
    return v; } };
}
const sun = (x, y, n) => Math.cos(Math.atan2(y - 32, x - 32) * n); // rayons gravés sous l'émail

// ---------- Les quatre dessins ----------
const into = (s, cx, cy, parts, rot = 0, ox = 0, oy = 0, tx = 0, ty = 0) => parts.map((p) => {
  const c = Math.cos(-rot), q = Math.sin(-rot), f = (x, y) => { let a = (x - 32) / s + cx, b = (y - 32) / s + cy; if (rot) { a -= ox; b -= oy; [a, b] = [a * c - b * q + ox - tx, a * q + b * c + oy - ty]; } return [a, b]; };
  const w = (fn) => fn && ((x, y) => { const [a, b] = f(x, y); return fn(a, b); });
  return { ...p, sd: (x, y) => w(p.sd)(x, y) * s, z: (x, y) => w(p.z)(x, y) * s, ramp: typeof p.ramp === 'function' ? w(p.ramp) : p.ramp, v: (n, x, y) => { const [a, b] = f(x, y); return p.v(n, a, b); } };
});
// Un contour de continents, en longitude et latitude (dessin à main levée, pour un globe de trente points).
const LANDS = [
  [[-17, 15], [-16, 22], [-9, 31], [-5, 36], [10, 37], [20, 32], [32, 31], [35, 27], [43, 12], [51, 12], [41, -2], [40, -15], [33, -26], [27, -34], [18, -34], [13, -18], [9, 0], [8, 5], [-8, 5]],
  [[-9, 37], [-9, 43], [-1, 44], [-4, 48], [3, 51], [8, 54], [9, 57], [12, 55], [20, 55], [24, 60], [22, 66], [12, 64], [6, 59], [6, 62], [18, 70], [40, 67], [60, 70], [95, 76], [95, 40], [60, 38], [48, 40], [36, 36], [27, 37], [23, 37], [19, 42], [14, 45], [16, 39], [9, 44], [3, 43], [-1, 37]],
  [[35, 29], [43, 13], [52, 16], [59, 22], [52, 25], [48, 30], [57, 27], [62, 25], [68, 24], [73, 18], [77, 8], [80, 14], [88, 22], [95, 40], [50, 42], [37, 36]],
  [[44, -25], [50, -15], [47, -25]], [[-5, 50], [1, 52], [-3, 58], [-6, 56]],
  [[-80, 8], [-60, 8], [-50, 0], [-35, -7], [-40, -22], [-55, -34], [-65, -42], [-70, -52], [-75, -45], [-70, -18], [-81, -5]], [[-45, 60], [-22, 70], [-20, 80], [-60, 80], [-55, 68]],
].map(poly);
function globe(cx, cy, R) {
  const at = (x, y) => { const a = (x - cx) / R, b = (y - cy) / R, c = Math.sqrt(Math.max(0, 1 - a * a - b * b)), t = 0.35, y2 = -b * Math.cos(t) + c * Math.sin(t), z2 = c * Math.cos(t) + b * Math.sin(t); return [Math.atan2(a, z2) * 57.3 + 14, Math.asin(Math.max(-1, Math.min(1, y2))) * 57.3]; };
  const land = (x, y) => { const [lo, la] = at(x, y); return Math.min(...LANDS.map((f) => f(lo, la))); };
  return { sd: (x, y) => Math.hypot(x - cx, y - cy) - R, z: (x, y) => dome(R - Math.hypot(x - cx, y - cy), R), ramp: (x, y) => (land(x, y) < 0 ? LAND : SEA), cast: 1,
    v: (n, x, y) => { const d = land(x, y), g = land(x - 0.5, y - 0.6); return 0.06 + 0.74 * lam(n) ** 1.15 + (d < 0 ? 0.03 + (g > 0 ? 0.16 : 0) : 0.02 - (g < 0 ? 0.13 : 0)) + 0.5 * Math.max(0, lam(n)) ** 26 + 0.22 * (1 - n[2]) ** 3 * cl(0.3 + n[0] + n[1]); } };
}
const ball = (cx, cy, R, ramp, k = 0.06) => ({ sd: (x, y) => Math.hypot(x - cx, y - cy) - R, z: (x, y) => dome(R - Math.hypot(x - cx, y - cy), R), ramp, v: (n) => k + metal(n, 0.8), cast: 0.8 });
const tube = (sdl, R, ramp, k = 0.05) => ({ sd: (x, y) => sdl(x, y) - R, z: (x, y) => dome(R - sdl(x, y), R), ramp, v: (n) => k + metal(n, 0.9), cast: 0.8 });

const DRAW = {
  domination() {
    const wave = (x) => 0.9 * Math.sin((x - 33) * 0.42) * ss(33, 38, x), flag = poly([[33, 14.6], [49.6, 14.6], [45, 20.5], [49.6, 26.4], [33, 26.4]]);
    return [enamel(CLOTH, (x, y) => { const p = x * 0.3 + y * 0.07 + 0.9 * Math.sin(y * 0.09); return 0.42 + 0.17 * Math.sin(p) + 0.06 * Math.sin(p * 2 + 1) + 0.035 * sun(x, y, 48); }),
      ...ring({ ring: IRON, bead: SILVER.slice(0, 6), gloss: 0.8, grain: 0.2, tone: -0.02 }),
      ...into(1.06, 32, 32.5, [globe(32, 44, 10.8),
        tube((x, y) => seg(x, y, 32, 43.5, 32, 14), 1.25, GOLD, 0.1),
        { sd: (x, y) => flag(x, y - wave(x)), z: () => 0, ramp: FLAG, flat: true, cast: 1.1, v: (n, x, y) => { const c = Math.cos((x - 33) * 0.42) * ss(33, 37, x), yy = y - wave(x); return 0.47 - 0.2 * c + (yy < 16.6 ? 0.2 : yy > 23 ? -0.1 : 0) - 0.16 * (1 - ss(33, 35, x)) + 0.05 * Math.sin(x * 0.84 + 0.6); } },
        ball(32, 12.9, 2.5, GOLD)])];
  },
  reputation() {
    const C = [32, 29.4], pts = [[32, 12.4], [36.7, 23.2], [48.4, 24.3], [39.6, 32], [42.2, 43.6], [32, 37.5], [21.8, 43.6], [24.4, 32], [15.6, 24.3], [27.3, 23.2]], star = poly(pts);
    // Dix facettes autour du centre, qui est le point le plus haut : laquelle est sous ce point, et vers où elle regarde.
    const turn = (a, from) => (((a - from) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI), dir = (p) => Math.atan2(p[1] - C[1], p[0] - C[0]), next = (i) => pts[(i + 1) % 10];
    const facet = (x, y) => Math.max(0, pts.findIndex((p, i) => turn(dir([x, y]), dir(p)) <= turn(dir(next(i)), dir(p))));
    const face = pts.map((p, i) => { const q = next(i), u = [p[0] - C[0], p[1] - C[1], -5], w = [q[0] - C[0], q[1] - C[1], -5], n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n); return n.map((a) => a / l); });
    const leaf = (cx, cy, rot, m) => { const c = Math.cos(rot), s = Math.sin(rot), loc = (x, y) => [(x - cx) * c + (y - cy) * s, -(x - cx) * s + (y - cy) * c], half = (b) => 2.75 * Math.sqrt(Math.max(0, 1 - Math.abs(b / 5.2) ** 1.75)); return {
      sd: (x, y) => { const [a, b] = loc(x, y); return Math.max(Math.abs(a) - half(b), Math.abs(b) - 5.2); }, z: (x, y) => { const [a, b] = loc(x, y); return 1.3 * (1 - Math.abs(a) / 3); }, ramp: LEAF, cast: 0.7, edge: 0.7,
      v: (n, x, y) => { const [a, b] = loc(x, y); return 0.1 + 0.55 * lam(n) + (Math.abs(a) < 0.42 ? 0.24 : 0) + 0.07 * Math.cos((b - Math.abs(a) * 0.9) * 3.2) - b * 0.012 * m; } }; };
    const gilt = (x, y) => { const n = fbm(x * 0.09 + 3, y * 0.09); return Math.abs(Math.sin(x * 0.085 + y * 0.12 + n * 5.2)); };
    return [enamel((x, y) => (gilt(x, y) < 0.05 ? GOLD : MARBLE), (x, y) => { const g = gilt(x, y), q = fbm(x * 0.07 + 11, y * 0.07 + 5), v2 = Math.abs(Math.sin(x * 0.16 - y * 0.1 + q * 6)); return g < 0.05 ? 0.52 : 0.82 - 0.3 * (1 - v2) ** 9 - 0.12 * (1 - q) + 0.012 * sun(x, y, 48); }),
      ...ring({ ring: GOLD, bead: GOLD, gloss: 1, tone: 0.03 }),
      ...into(1.05, 32, 32, [
        ...[0, 1, 2, 3].flatMap((i) => [leaf(17 - i * 0.6, 44 - i * 8, ((-30 + i * 14) * Math.PI) / 180, 1), leaf(47 + i * 0.6, 44 - i * 8, ((30 - i * 14) * Math.PI) / 180, 1)]),
        { sd: star, z: () => 0, ramp: GOLD, flat: true, cast: 1.3, v: (n, x, y) => { const f = facet(x, y), k = Math.hypot(x - C[0], y - C[1]) / 17, e = -star(x, y); return 0.1 + 0.72 * lam(face[f]) + 0.14 * (0.5 - k) + (e < 0.9 ? (face[f][0] + face[f][1] < 0 ? 0.2 : -0.06) : 0) + 0.2 * Math.exp(-(((x - y * 0.55 - 12.5) / 1.5) ** 2)); } }])];
  },
  legend() {
    const wid = (y) => (y < 18 ? 12.7 : y < 24 ? 12 : 12 * Math.sqrt(Math.max(0, 1 - ((y - 24) / 14.2) ** 2.3))), cup = (x, y) => Math.max(Math.abs(x - 32) - wid(y), 15.4 - y, y - 38);
    const turn = (x, w) => { const a = Math.max(-0.97, Math.min(0.97, (x - 32) / Math.max(w, 0.5))); return [a, Math.sqrt(1 - a * a)]; };
    // Un vase poli, vu de face : bandes verticales, claires à gauche, sombres au bord.
    const vase = (a) => 0.5 + 0.34 * Math.exp(-(((a + 0.5) / 0.17) ** 2)) + 0.16 * Math.exp(-(((a + 0.12) / 0.2) ** 2)) - 0.25 * Math.exp(-(((a - 0.42) / 0.26) ** 2)) + 0.17 * Math.exp(-(((a - 0.84) / 0.1) ** 2)) - 0.3 * ss(0.72, 1, -a) - 0.22 * ss(0.9, 1, a);
    const hl = line(bez([[20.6, 19], [13, 18.6], [13, 25], [13, 30.4], [21.6, 31.2]])), hr = line(bez([[43.4, 19], [51, 18.6], [51, 25], [51, 30.4], [42.4, 31.2]])), foot = (y) => (y < 39.5 ? 2.1 + (39.5 - y) * 0.7 : 2.1 + (y - 39.5) * 0.9), plinth = box(22.6, 43, 18.8, 6.4, 0.8);
    return [enamel(DEEP, (x, y) => { let v = 0.2 + (64 - y) * 0.0035; for (let i = 0; i < 7; i++) { const yy = 15 + i * 6.3 + 1.5 * Math.sin(x * 0.42 + i * 1.9), d = y - yy; if (d > -0.5) v = 0.27 + 0.02 * i + (d < 0.75 ? 0.36 : 0.2 * Math.exp(-d / 2.1)); } return v + 0.02 * sun(x, y, 40); }),
      ...ring({ ring: (x, y) => { const k = Math.hypot(x - 32, y - 32); return fbm(x * 0.5, y * 0.5) + (Math.abs(k - 29.95) < 0.6 || Math.abs(k - 25.1) < 0.5 ? 0.14 : -0.12) > 0.7 ? WORN : PATINA; }, bead: PATINA, gloss: 0.6, grain: 0.34, tone: 0.06 }),
      ...into(1.14, 32, 32, [
        { ...tube(hl, 1.55, GOLD, 0.06) }, { ...tube(hr, 1.55, GOLD, 0) },
        { sd: (x, y) => Math.max(Math.abs(x - 32) - foot(y), 37 - y, y - 43.4), z: () => 0, flat: true, ramp: GOLD, cast: 0.8, v: (n, x, y) => vase(turn(x, foot(y))[0]) - (y < 38.6 ? 0.2 : 0) + (y > 42.4 ? 0.12 : 0) },
        { sd: cup, z: () => 0, flat: true, ramp: GOLD, cast: 1.2, v: (n, x, y) => { const [a] = turn(x, wid(y)); let v = vase(a) - 0.2 * ss(28, 38, y); if (y < 18) v += y < 16.5 ? 0.22 : y > 17.3 ? -0.3 : 0.06; const w = 22.3 + 0.55 * Math.sin(a * 13); if (Math.abs(y - 20.2) < 0.35 || Math.abs(y - 24.6) < 0.35) v -= 0.17; else if (Math.abs(y - w) < 0.45) v += 0.2; else if (y > 20.2 && y < 24.6) v -= 0.07; return v; } },
        { sd: plinth, z: (x, y) => Math.min(0.8, -plinth(x, y)), ramp: WOOD, cast: 1, v: (n, x, y) => 0.14 + 0.5 * lam(n) + 0.16 * Math.sin(y * 3.1 + 1.6 * fbm(x * 0.35, y * 1.4) * 5) * 0.6 - (x - 32) * 0.012 + (y < 44.3 ? 0.18 : 0) }])];
  },
  shadow() {
    const blade = poly([[29.3, 25], [34.7, 25], [34.5, 44], [32, 48.6], [29.5, 44]]), guard = box(23.6, 21, 16.8, 4.4, 2.2), grip = box(29.3, 12.5, 5.4, 9.4, 1), plank = poly([[10.4, 44], [53.6, 44], [51.4, 52.2], [12.6, 52.2]]);
    const rot = (9 * Math.PI) / 180, knife = (p) => into(1.14, 32, 32, p, rot, 32, 46, 0, 1.5);
    return [enamel(DUSK, (x, y) => { const d = x * 0.72 + y * 0.69, b = (a, w) => Math.exp(-(((d - a) / w) ** 2)); return 0.33 + 0.16 * fbm(x * 0.1, y * 0.1) - 0.22 * b(50, 3.4) - 0.22 * b(63, 3.2) + 0.1 * b(56.5, 2) + 0.03 * sun(x, y, 48) + 0.05; }),
      ...ring({ ring: SILVER, bead: SILVER, gloss: 1, tone: 0 }),
      ...knife([
        { sd: blade, z: () => 0, flat: true, ramp: SILVER, cast: 1.4, v: (n, x, y) => { const a = x - 32; return Math.abs(a) < 0.5 && y < 41 ? 0.2 : (a < 0 ? 0.78 : 0.4) + (a < -1.8 ? 0.2 : a > 1.9 ? 0.2 : 0) + 0.24 * Math.exp(-(((y + a * 1.2 - 32.5) / 1.3) ** 2)) - 0.16 * ss(38, 45, y) - 0.25 * (1 - ss(25, 27.5, y)); } },
        { sd: guard, z: (x, y) => dome(-guard(x, y), 2.2), ramp: GOLD, cast: 1, v: (n, x) => 0.06 + metal(n, 0.9) - (x - 32) * 0.014 },
        { sd: grip, z: (x, y) => 0.9 * Math.sqrt(Math.max(0, 1 - ((x - 32) / 2.75) ** 2)) * 2.7, ramp: (x, y) => ((((y - 0.35 * (x - 32)) % 2.6) + 2.6) % 2.6 < 0.75 ? GOLD.slice(0, 5) : RED), cast: 0.8, v: (n) => 0.1 + 0.75 * lam(n) + 0.3 * lam(n) ** 14 },
        ball(32, 11.3, 2.9, GOLD)]),
      ...into(1.14, 32, 32, [
        { sd: plank, z: (x, y) => 0, flat: true, ramp: WOOD, cast: 1.3, v: (n, x, y) => { const g = fbm(x * 0.16, y * 1.25 + 3), k = Math.hypot((x - 44) / 2.6, (y - 47.6) / 1.15), ring2 = Math.sin(Math.min(k, 3) * 4.4); let v = 0.44 + 0.34 * (g - 0.5) + (k < 2.2 ? 0.1 * ring2 : 0.09 * Math.sin(y * 4.4 + g * 7)) - (x - 32) * 0.006; if (y < 45.2) v += 0.24; if (y > 50.2) v -= 0.24; const hole = Math.hypot((x - 32.2) / 4.6, (y - 44.6) / 1.1); if (hole < 1) v -= 0.5; if (Math.abs(x - 33 - (y - 45) * 0.5) < 0.35 && y < 50) v -= 0.34; if (Math.abs(x - 21 + (y - 48) * 0.8) < 0.4 && y > 47) v -= 0.3; return v; } }])];
  },
};
const STARS = { domination: [[11, 12, 3.3], [15.5, 41, 2.1]], reputation: [[12.2, 13.2, 2.7], [43.5, 51, 1.9, GOLD]], legend: [[10.3, 10.3, 3.6], [52.5, 38.8, 2.7]], shadow: [[14.9, 19.5, 3]] };

/** La médaille dans un carré de N points : couleurs et transparence. */
export function medal(kind, N) {
  const parts = DRAW[kind](), out = new Uint8ClampedArray(N * N * 4), u = 64 / N, E = 0.35, line1 = Math.max(0.85, u);
  const put = (x, y, c, a = 255) => { if (x < 0 || y < 0 || x >= N || y >= N) return; const o = (y * N + x) * 4; out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2]; out[o + 3] = a; };
  const sub = [-0.33, 0, 0.33];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i + 0.5) * u, y = (j + 0.5) * u; let hit = null, ink = null, k = parts.length - 1;
    for (; k >= 0; k--) { const d = parts[k].sd(x, y), w = (parts[k].edge ?? 1) * line1; if (d < 0) { hit = parts[k]; break; } if (d < w && k > 0) { ink = parts[k]; break; } }
    if (!hit && !ink) { const r = Math.hypot(x - 32, y - 32); if (r < 32) put(i, j, INK); continue; }
    if (ink) { // un filet sombre, teinté par ce qu'il borde
      const c = (typeof ink.ramp === 'function' ? ink.ramp(x, y) : ink.ramp)[0]; put(i, j, c.map((v, q) => v * 0.45 + INK[q] * 0.45)); continue;
    }
    const R = typeof hit.ramp === 'function' ? hit.ramp(x, y) : hit.ramp;
    let v = 0, c = 0;
    for (const a of sub) for (const b of sub) {
      const X = x + a * u, Y = y + b * u; if (hit.sd(X, Y) > 0) continue;
      let n = [0, 0, 1];
      if (!hit.flat) { const gx = (hit.z(X + E, Y) - hit.z(X - E, Y)) / (2 * E), gy = (hit.z(X, Y + E) - hit.z(X, Y - E)) / (2 * E), l = Math.hypot(gx, gy, 1); n = [-gx / l, -gy / l, 1 / l]; }
      v += hit.v(n, X, Y); c++;
    }
    v /= c || 1;
    let shade = 0; // l'ombre portée par ce qui est devant
    for (let q = k + 1; q < parts.length; q++) { const h = parts[q].cast; if (!h) continue; const d = parts[q].sd(x - h * 1.1, y - h * 1.5); if (d < 0.6) shade = Math.max(shade, 0.26 * ss(0.6, -0.8, d)); }
    v = cl(v - shade) * (R.length - 1);
    const f = Math.floor(v), t = v - f, pick = f + (t > 0.3 + bay(i, j) * 0.4 ? 1 : 0);
    put(i, j, R[Math.min(R.length - 1, pick)]);
  }
  for (const [sx, sy, r, warm] of STARS[kind]) { // un éclat : une croix de lumière
    const cx = Math.round(sx / u - 0.5), cy = Math.round(sy / u - 0.5), n = Math.round((r * 1.9) / u);
    for (let a = -n; a <= n; a++) { const w = Math.max(0, Math.round((1 - Math.abs(a) / n) ** 2.2 * (n * 0.34))); const c = warm ? warm[Math.abs(a) < n * 0.3 ? 6 : 4] : [255, 253, 236]; for (let b = -w; b <= w; b++) { put(cx + a, cy + b, c); put(cx + b, cy + a, c); } }
  }
  return out;
}
