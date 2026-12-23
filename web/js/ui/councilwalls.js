// La salle du conseil, côté grande table (ui/councilscene.js) : les murs, le sol et ce qui y est accroché. Demande du propriétaire
// (2026-12-23) : plus quatre fois la même carte à plat, mais « multiple world maps about different subjects, or portraits of important
// people that were key to make the sea safe ». À gauche trois cartes (les vents et les cyclones, les glaces du pôle, les phares la
// nuit) ; à droite quatre portraits : Samuel Plimsoll et sa ligne de charge, Grace Darling, John Harrison et sa montre marine,
// Augustin Fresnel et sa lentille de phare. Tout fuit vers le même point que la table.
import { LAND_COARSE } from '../data/world.js';
import { hash, R } from './pixel.js';
import { GW, GH, keep, sheet, shine, oval } from './bigfilm.js';
import { beam } from './bigcast.js';

// ---------- Planisphère (masque des terres, rendu une fois) ----------
export function landMask(w, h, lat0 = 78, lat1 = -58) {
  return keep(`land-${w}-${h}`, () => {
  const c = document.createElement('canvas'); c.width = w * 4; c.height = h * 4;
  const g = c.getContext('2d'); g.fillStyle = '#000';
  const kx = c.width / 360, ky = c.height / (lat0 - lat1);
  g.beginPath();
  for (const ring of LAND_COARSE.split(';')) {
    const v = ring.split(','); let x = 0, y = 0;
    for (let i = 0; i < v.length; i += 2) {
      x += +v[i]; y += +v[i + 1];
      const px = (x / 100 + 180) * kx, py = (lat0 - y / 100) * ky;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath();
  }
  g.fill('evenodd');
  const d = g.getImageData(0, 0, c.width, c.height).data, m = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let n = 0;
    for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) if (d[((j * 4 + b) * c.width + i * 4 + a) * 4 + 3] > 100) n++;
    m[j * w + i] = n >= 6 ? 1 : 0;
  }
  return m;
  });
}
// Les terres vues du dessus du pôle Nord, jusqu'à la latitude south au bord du disque.
function polarMask(r, south) {
  const n = r * 2 + 1, c = sheet(n, n, (g) => {
    g.fillStyle = '#000'; g.beginPath();
    for (const ring of LAND_COARSE.split(';')) {
      const v = ring.split(','), pts = []; let x = 0, y = 0;
      for (let i = 0; i < v.length; i += 2) { x += +v[i]; y += +v[i + 1]; const a = (x / 100 - 100) * Math.PI / 180, d = (90 - y / 100) / (90 - south) * r; pts.push([r + Math.cos(a) * d, r + Math.sin(a) * d, y / 100]); }
      if (pts.every((p) => p[2] < -50)) continue; // l'Antarctique entourerait tout le dessin
      pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath();
    }
    g.fill();
  }), d = c.getContext('2d').getImageData(0, 0, n, n).data;
  return (i, j) => d[(j * n + i) * 4 + 3] > 110;
}

// ---------- Les tableaux, peints à plat ----------
const MW = 132, MH = 92, PW = 60, PH = 84;
const land = (g, w, h, f) => { const m = landMask(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (m[j * w + i]) { const c = f(i, j, !m[j * w + i - 1] || !m[j * w + i + 1] || !m[(j - 1) * w + i] || !m[(j + 1) * w + i]); if (c) R(g, i, j, 1, 1, c); } };
// Une flèche de courant : une courbe de points, épaisse de deux pixels, et sa pointe.
function flow(g, pts, c) {
  for (let k = 0; k + 1 < pts.length; k++) beam(g, ...pts[k], ...pts[k + 1], 2, c);
  const [x, y] = pts.at(-1), [a, b] = pts.at(-2), d = Math.hypot(x - a, y - b) || 1, ux = (x - a) / d, uy = (y - b) / d; for (const e of [-1, 1]) beam(g, x, y, x - ux * 6 - uy * e * 4, y - uy * 6 + ux * e * 4, 2, c);
}
const winds = (g) => { // les vents, les courants et les cyclones, sur un vieux papier
  R(g, 0, 0, MW, MH, '#e6d6ac'); for (let i = 1; i < 6; i++) R(g, i * 22, 0, 1, MH, '#d2be8c'); for (let j = 1; j < 4; j++) R(g, 0, j * 23, MW, 1, '#d2be8c'); land(g, MW, MH, (i, j, edge) => (edge ? '#7a5a34' : '#b8965c'));
  flow(g, [[34, 34], [44, 27], [54, 23], [62, 19]], '#c03a2a'); flow(g, [[60, 60], [52, 50], [42, 47]], '#c03a2a'); flow(g, [[124, 28], [112, 40], [100, 44]], '#c03a2a'); flow(g, [[34, 82], [52, 80], [72, 81], [92, 79], [114, 82]], '#2c62a0'); flow(g, [[20, 74], [22, 62], [16, 50]], '#2c62a0'); flow(g, [[4, 30], [12, 26], [18, 30], [20, 40]], '#2c62a0');
  for (const [x, y, r] of [[34, 42, 7], [92, 49, 6], [117, 39, 8], [80, 66, 6]]) { oval(g, x, y, r, r, '#e6d6ac'); for (let i = 0; i < 40; i++) { const a = i * 0.32, d = 1.4 + i * (r - 1.4) / 40; R(g, x + Math.cos(a) * d - 0.5, y + Math.sin(a) * d - 0.5, 2, 2, '#8a1f3a'); } R(g, x, y, 1, 1, '#e6d6ac'); }
};
const ice = (g) => { // l'océan Arctique vu du pôle : la banquise, la limite des icebergs
  R(g, 0, 0, MW, MH, '#16304c'); for (let i = 0; i < 26; i++) R(g, hash(i, 1) % MW, hash(i, 2) % MH, 2, 1, '#24486a'); const r = 42, x = 66, y = 46, m = polarMask(r, 38);
  oval(g, x, y, r + 2, r + 2, '#c9a24a'); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j); if (d > r) continue; const a = Math.atan2(j, i), cap = 17 + Math.sin(a * 3 + 1) * 3 + Math.sin(a * 7) * 1.6; R(g, x + i, y + j, 1, 1, m(i + r, j + r) ? (d < cap ? '#e8eef0' : '#c8b070') : d < cap ? (d > cap - 2 ? '#bfe0ee' : '#f6fbff') : (i + j) % 2 && d > r - 8 ? '#3a86a8' : '#4a9aba'); }
  for (let i = 0; i < 44; i += 2) { const a = i / 44 * Math.PI * 2, d = 27 + Math.sin(a * 2 + 2) * 4; R(g, x + Math.cos(a) * d - 1, y + Math.sin(a) * d - 1, 3, 2, '#d0382c'); } for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; beam(g, x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3), x + Math.cos(a) * (r + 2), y + Math.sin(a) * (r + 2), 2, '#f0d88a'); }
  for (const [a, b] of [[10, 18], [120, 70]]) { beam(g, a, b - 9, a, b + 9, 2, '#f0d88a'); beam(g, a - 9, b, a + 9, b, 2, '#c9a24a'); oval(g, a, b, 3, 3, '#f0d88a'); }
};
const lights = (g) => { // la carte des phares : la nuit, un feu à chaque cap
  R(g, 0, 0, MW, MH, '#0c1830'); land(g, MW, MH, (i, j, edge) => (edge ? '#3c6484' : '#223e5a')); const m = landMask(MW, MH);
  for (let j = 6; j < MH - 6; j++) for (let i = 4; i < MW - 4; i++) if (m[j * MW + i] && (!m[j * MW + i - 1] || !m[j * MW + i + 1]) && hash(i * 7, j) % 7 === 0) { R(g, i - 2, j - 1, 5, 3, '#8a7434'); R(g, i - 1, j - 2, 3, 5, '#8a7434'); R(g, i - 1, j - 1, 3, 3, '#ffe28a'); R(g, i, j, 1, 1, '#ffffff'); }
};
// Un buste : le fond, les épaules, le cou, la tête ; le reste est propre à chacun. x : le milieu du visage.
function bust(g, bg, coat, skin, x) {
  R(g, 0, 0, PW, PH, bg[0]); for (let j = 0; j < PH; j += 2) for (let i = (j / 2) % 2 * 2; i < PW; i += 4) if (Math.hypot(i - x, j - 30) < 26) R(g, i, j, 2, 2, bg[1]);
  oval(g, x, 84, 25, 26, coat[0]); R(g, x - 25, 82, 50, 4, coat[0]); oval(g, x - 9, 86, 12, 22, coat[1]); R(g, x - 5, 48, 11, 14, skin[1]); oval(g, x, 35, 11, 15, skin[0]); oval(g, x + 6, 38, 5, 11, skin[1]); oval(g, x + 3, 36, 6, 12, skin[0]);
  for (const e of [-5, 4]) { R(g, x + e - 1, 33, 4, 2, '#ffffff'); R(g, x + e, 33, 2, 2, '#22181a'); } R(g, x - 1, 35, 2, 6, skin[1]); R(g, x - 3, 45, 7, 2, '#9a4a40');
}
const plimsoll = (g) => { // la marque de franc-bord : un disque barré, sur la coque de tous les navires
  bust(g, ['#4a3c28', '#5c4c34'], ['#1e2028', '#2c303c'], ['#ecc09a', '#c8926c'], 26); const W = '#d8d4c8', D = '#aca89c';
  R(g, 21, 58, 10, 12, '#f4f0e4'); oval(g, 26, 52, 13, 13, D); oval(g, 25, 50, 12, 12, W); for (let i = 0; i < 9; i++) R(g, 16 + (hash(i, 3) % 19), 46 + (hash(i, 4) % 15), 2, 3, D); R(g, 20, 42, 12, 3, W); R(g, 22, 45, 8, 2, '#9a4a40'); R(g, 13, 26, 4, 22, W); R(g, 35, 26, 4, 22, D); R(g, 15, 22, 5, 6, W); R(g, 33, 22, 5, 6, D);
  R(g, 19, 29, 6, 2, D); R(g, 28, 29, 6, 2, D); for (const e of [18, 27]) { R(g, e, 31, 8, 1, '#e0b84c'); R(g, e, 37, 8, 1, '#e0b84c'); R(g, e, 31, 1, 7, '#e0b84c'); R(g, e + 7, 31, 1, 7, '#e0b84c'); }
  oval(g, 48, 17, 8, 8, '#f4f0e4'); oval(g, 48, 17, 5, 5, '#4a3c28'); R(g, 37, 16, 23, 3, '#f4f0e4');
};
const darling = (g) => { // la fille du gardien de phare, qui rama dans la tempête vers des naufragés (1838)
  bust(g, ['#3c5a70', '#4a6a80'], ['#8a3a34', '#a04c40'], ['#f2cdb0', '#d49c80'], 30); const H = '#3a2218', S = '#543424';
  R(g, 46, 18, 7, 38, '#f0ece0'); R(g, 46, 24, 7, 6, '#c03a2a'); R(g, 46, 38, 7, 6, '#c03a2a'); R(g, 45, 12, 9, 6, '#ffe28a'); R(g, 46, 9, 7, 3, '#2a2024'); for (let i = 0; i < 5; i++) R(g, 40 + i * 4, 54 + (i % 2) * 2, 6, 3, '#c8dce4'); for (let i = 0; i < 6; i++) R(g, i * 3, 58 + (i % 2) * 3, 5, 3, '#c8dce4');
  oval(g, 30, 84, 24, 25, '#8a3a34'); for (let k = -3; k < 4; k++) beam(g, 30 + k * 7, 62, 30 + k * 9, 84, 2, '#6a2a2a'); R(g, 21, 58, 18, 5, '#f4f0e4'); R(g, 26, 50, 9, 9, '#d49c80');
  oval(g, 30, 22, 13, 9, H); R(g, 29, 14, 2, 11, S); R(g, 17, 22, 4, 20, H); R(g, 39, 22, 4, 20, H); oval(g, 17, 42, 4, 7, H); oval(g, 43, 42, 4, 7, H); R(g, 21, 24, 5, 3, H); R(g, 34, 24, 5, 3, H); oval(g, 30, 13, 6, 4, H); for (const e of [16, 42]) for (let j = 0; j < 3; j++) R(g, e, 37 + j * 4, 3, 1, S); R(g, 28, 45, 5, 2, '#b84a4c');
};
const harrison = (g) => { // l'horloger dont la montre donna la longitude en mer
  bust(g, ['#33302a', '#443f34'], ['#6a4630', '#82583c'], ['#eabf9c', '#c49070'], 27); const W = '#e8e4d8', D = '#bcb6a6';
  R(g, 22, 54, 11, 18, '#f4f0e4'); R(g, 24, 58, 7, 2, D); R(g, 23, 64, 9, 2, D); oval(g, 27, 21, 14, 8, W); for (const e of [-1, 1]) for (let j = 0; j < 4; j++) { oval(g, 27 + e * 14, 27 + j * 7, 4, 4, e < 0 ? W : D); R(g, 27 + e * 14 - 2, 28 + j * 7, 4, 1, D); } R(g, 20, 29, 6, 2, D); R(g, 29, 29, 6, 2, D);
  oval(g, 46, 66, 12, 12, '#8a6a2a'); oval(g, 46, 66, 11, 11, '#e0b84c'); oval(g, 46, 66, 8, 8, '#faf6e8'); R(g, 45, 52, 3, 4, '#e0b84c'); R(g, 45, 60, 2, 7, '#22181a'); R(g, 45, 66, 6, 2, '#22181a'); for (const [a, b] of [[45, 59], [45, 72], [39, 65], [52, 65]]) R(g, a, b, 2, 1, '#22181a');
};
const fresnel = (g) => { // la lentille à échelons, qui porta la lumière des phares jusqu'à l'horizon
  bust(g, ['#20243c', '#2a3050'], ['#26402f', '#34543f'], ['#f0caa8', '#cc9a78'], 34); const H = '#2e1c14', S = '#4c3020';
  for (const [a, b] of [[60, 2], [60, 16], [34, 0], [0, 40], [0, 56]]) beam(g, 10, 14, a, b, 3, '#8c7c3c'); oval(g, 10, 14, 10, 12, '#c9a24a'); oval(g, 10, 14, 8, 10, '#9ad0d8'); oval(g, 10, 14, 5, 7, '#d8f4f0'); oval(g, 10, 14, 2, 3, '#fff6c0'); for (const j of [6, 10, 18, 22]) R(g, 3, j, 15, 1, '#4a8c96');
  oval(g, 34, 84, 24, 25, '#26402f'); oval(g, 25, 86, 12, 22, '#34543f'); R(g, 26, 52, 6, 12, '#f4f0e4'); R(g, 36, 52, 6, 12, '#dcd6c8'); R(g, 28, 58, 13, 6, '#16161c'); R(g, 31, 64, 7, 5, '#16161c'); for (let i = 0; i < 13; i++) oval(g, 22 + i * 2, 21 - Math.sin(i / 12 * Math.PI) * 6 + (i % 2) * 2, 4, 4, i % 3 ? H : S); for (const e of [22, 44]) R(g, e, 24, 4, 18, H); R(g, 27, 29, 6, 2, H); R(g, 37, 29, 6, 2, H);
};

// ---------- La perspective : un mur de côté file vers (300, 130), la hauteur de nos yeux ----------
const EYE = 130, deep = (x) => 1 / (300 - x); // x : la distance au milieu, à gauche ; le mur de droite est son reflet
const at = (x, h) => EYE + h * (300 - x) / 120; // h : la hauteur par rapport à nos yeux, telle qu'on la voit au fond de la salle (x = 180)
const TOP = -47, LOW = -9, FRAME = 6;
// Un tableau w × h dans son cadre, accroché de x0 (près de nous) à x1 : colonne par colonne, chacune à sa taille.
function hang(g, x0, x1, side, w, h, paint, wood) {
  const W = w + FRAME * 2, H = h + FRAME * 2, pic = sheet(W, H, (q) => { R(q, 0, 0, W, H, wood[0]); R(q, 0, 0, W, 2, wood[1]); R(q, 0, 0, 2, H, wood[1]); R(q, FRAME - 2, FRAME - 2, w + 4, h + 4, wood[2]); q.drawImage(sheet(w, h, paint), FRAME, FRAME); });
  const a = deep(x0), b = deep(x1 + 1), lay = (f) => { for (let x = x0; x <= x1; x++) f(x, side < 0 ? x : GW - 1 - x); };
  shine(g, side < 0 ? (x0 + x1) / 2 : GW - (x0 + x1) / 2, at((x0 + x1) / 2, -30), (x1 - x0) * 0.95, at(x0, LOW) - at(x0, TOP) - 14, '#ffd890', 0.2); // la petite lampe de laiton au-dessus, et sa lumière sur le mur
  lay((x, X) => { R(g, X, at(x, LOW), 1, Math.max(2, (300 - x) / 60), '#1a2c3c'); });
  lay((x, X) => { let u = (deep(x + 0.5) - a) / (b - a); if (side > 0) u = 1 - u; const y0 = Math.round(at(x, TOP)), y1 = Math.round(at(x, LOW)); g.drawImage(pic, Math.min(W - 1, Math.floor(u * W)), 0, 1, H, X, y0, 1, y1 - y0); });
  const m0 = Math.round(x0 + (x1 - x0) * 0.3), m1 = Math.round(x0 + (x1 - x0) * 0.74); for (let x = m0; x <= m1; x++) R(g, side < 0 ? x : GW - 1 - x, at(x, TOP - 3.4), 1, Math.max(2, (300 - x) / 64), '#e8c868');
}
const GILT = ['#b88c38', '#f0d88a', '#6a4c1c'], WALNUT = ['#6c4028', '#a06a44', '#c9a24a'];

// La salle entière, moins le port qu'on voit par la baie (de 178 à 422) : murs, sol, tableaux.
export function room(g) {
  for (let x = 0; x < 180; x += 2) for (const X of [x, GW - 2 - x]) {
    const floor = at(x, 46), rail = at(x, 21), left = X < 300; R(g, X, 0, 2, floor, left ? '#2c4a60' : '#284458'); R(g, X, rail, 2, floor - rail, left ? '#243e52' : '#20384a'); R(g, X, rail, 2, 2, '#3f6078'); R(g, X, rail + 2, 2, 1, '#16242f');
  }
  for (const d of [0, 1]) for (let k = 0; k < 9; k++) { const x = 300 - 1 / (deep(0) + k * (deep(180) - deep(0)) / 9), X = Math.round(d ? GW - x : x); R(g, X, at(x, 24), 1, at(x, 43) - at(x, 24), '#16242f'); R(g, X + (d ? -1 : 1), at(x, 24), 1, at(x, 43) - at(x, 24), '#35556c'); } // les panneaux du soubassement, de plus en plus serrés
  R(g, 178, 0, 244, 32, '#24394c'); R(g, 178, 160, 244, 20, '#24394c'); R(g, 178, 30, 244, 3, '#c9a24a'); R(g, 178, 160, 244, 3, '#c9a24a'); for (const x of [178, 238, 299, 360, 419]) R(g, x, 32, 3, 130, '#1a2a38'); R(g, 178, 74, 244, 2, '#1a2a38');
  g.drawImage(sheet(GW, GH, (q) => { // le parquet : ses lames filent vers le même point, le mur les arrête
    for (let k = 0; k < 4; k++) R(q, 0, [176, 206, 244, 288][k], GW, 60, ['#4c3424', '#42301f', '#382818', '#2e2014'][k]); for (let y = 176; y < GH; y++) for (let i = -12; i <= 12; i++) { const w = Math.max(1, Math.abs(i) * 13 / 46); R(q, 300 + i * 13 * (y - EYE) / 46 - w / 2, y, w + 0.5, 1, '#241810'); }
    for (let x = 0; x < 180; x += 2) for (const X of [x, GW - 2 - x]) { q.clearRect(X, 0, 2, Math.round(at(x, 46))); R(q, X, at(x, 46), 2, Math.max(2, (300 - x) / 75), '#c9a24a'); }
    R(q, 180, 174, 240, 5, '#24394c'); R(q, 180, 177, 240, 2, '#c9a24a');
  }), 0, 0);
  hang(g, 14, 84, -1, MW, MH, winds, WALNUT); hang(g, 97, 138, -1, MW, MH, ice, WALNUT); hang(g, 147, 172, -1, MW, MH, lights, WALNUT);
  hang(g, 12, 62, 1, PW, PH, plimsoll, GILT); hang(g, 75, 107, 1, PW, PH, darling, GILT); hang(g, 116, 138, 1, PW, PH, harrison, GILT); hang(g, 145, 160, 1, PW, PH, fresnel, GILT);
}
