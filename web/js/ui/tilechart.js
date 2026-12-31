// Tuiles des deux cartes au trait : la carte des saisons (choix du propriétaire, 2026-12-22 : elle remplace la carte
// peinte) et la carte du mode sombre. Le même dessin, de jour et de nuit : profondeurs en aplats nets, lignes d'eau le long
// des côtes, relief fin en lumière douce. De jour, la neige suit le mois de la partie ; de nuit, les villes sont
// allumées (NASA Black Marble). Voir ui/maptiles.js pour ce qu'est une tuile.
import { off, flush, frame, shapes, grain, snowRow, clamp01, HEX } from './tilekit.js';

const DEPTHS = [0.66, 0.5, 0.36, 0.22]; // limites des aplats, du haut-fond au grand large (champ de profondeur, 1 = la côte)
const DAY = {
  sea: ['#dcedec', '#cfe4e8', '#c3dbe3', '#b7d2dd', '#abc9d7'], seaLine: [84, 134, 158, 0.15], // aplats, filet entre deux
  grid: 'rgba(30,58,85,0.07)', equator: 'rgba(30,58,85,0.17)',
  glow: [[26, 'rgba(236,247,246,0.16)'], [14, 'rgba(236,247,246,0.22)']], // liseré clair des côtes, en mer
  shore: [[4, 0.8, 'rgba(38,86,110,0.26)'], [8.5, 0.7, 'rgba(38,86,110,0.13)']], // lignes d'eau : distance, trait, encre
  shadow: 'rgba(30,50,60,0.35)', land: '#f3e9d0', tint: 0.5, relief: 0.8, snow: [250, 251, 250, 238],
  border: 'rgba(122,98,62,0.55)', borderPx: 0.95, coast: '#5c6d6c', grain: 0.5,
};
const DARK = {
  sea: ['#1d4763', '#173a55', '#122f49', '#0e253c', '#0b1c30'], seaLine: [70, 130, 160, 0.25],
  grid: 'rgba(150,200,220,0.055)', equator: 'rgba(150,200,220,0.13)',
  glow: [[34, 'rgba(86,170,196,0.05)'], [24, 'rgba(86,170,196,0.06)'], [15, 'rgba(86,170,196,0.08)'], [8, 'rgba(86,170,196,0.12)']],
  shore: [[9, 0.9, 'rgba(140,205,222,0.20)']],
  land: '#2a3c53', tint: 0.09, relief: 0.6,
  border: 'rgba(190,210,224,0.20)', borderPx: 1.1, coast: 'rgba(150,200,214,0.75)',
};
// Halo des villes : flou (px) et force de chaque passe, puis les lumières elles-mêmes, teintées.
export const CITY = { tint: '#ffd890', halo: [[5, 0.5], [1.6, 0.5]], margin: 16 };

// Profondeur → couleur : aplats nets, bords lissés, un filet entre deux aplats.
function seaRamp(st) {
  const soft = 0.012, stops = st.sea.map(HEX), [lr, lg, lb, la] = st.seaLine, line = [lr, lg, lb];
  return Uint32Array.from({ length: 766 }, (_, i) => {
    const v = i / 765;
    let n = 0;
    while (n < DEPTHS.length && v < DEPTHS[n]) n++;
    let c = stops[n];
    DEPTHS.forEach((cut, j) => {
      const e = (v - cut) / soft;
      if (Math.abs(e) >= 1) return;
      c = c.map((_, h) => { const flat = stops[j + 1][h] + (stops[j][h] - stops[j + 1][h]) * ((e + 1) / 2); return flat + (line[h] - flat) * la * (1 - Math.abs(e)); });
    });
    return ((255 << 24) | (Math.round(c[2]) << 16) | (Math.round(c[1]) << 8) | Math.round(c[0])) >>> 0;
  });
}
const RAMPS = new Map();

export function chartTile({ st, kL, S, tx, ty, dpr, ui, detailed, mo }, tex) {
  const night = st === 'dark', C = night ? DARK : DAY, u = ui * dpr, M = 2 * Math.ceil((CITY.margin * u) / 2);
  const F = frame(kL, S, tx, ty, M), W = F.W, [c, g] = off(W, W), [lc, lg] = off(W, W), sh = shapes(detailed);
  const near = (px) => (px * u + 2) / kL; // une largeur d'écran, en degrés
  const rings = F.path(sh.rings, near(16), true), coast = F.path(sh.coast, near(20), false), borders = F.path(sh.borders, near(1), false);
  g.lineJoin = 'round'; lg.lineJoin = 'round';

  // Mer : les aplats de profondeur (la somme des trois canaux de la texture : 766 niveaux, des bords sans marches).
  const sea = F.read((r) => F.put(r, tex.depth)), px = sea.data, out = new Uint32Array(px.buffer);
  if (!RAMPS.has(st)) RAMPS.set(st, seaRamp(C));
  const ramp = RAMPS.get(st);
  for (let i = 0, o = 0; i < W * W; i++, o += 4) out[i] = ramp[px[o + 3] ? px[o] + px[o + 1] + px[o + 2] : 0];
  g.putImageData(sea, 0, 0);
  // Graticule tous les 30°, équateur en tirets.
  g.lineWidth = dpr; g.strokeStyle = C.grid; g.beginPath();
  for (let lon = Math.ceil(F.lon0 / 30) * 30; lon <= F.lon1; lon += 30) { const x = Math.round(lon * kL) - F.ox + 0.5; g.moveTo(x, 0); g.lineTo(x, W); }
  for (let lat = -60; lat <= 60; lat += 30) { const y = Math.round(-lat * kL) - F.oy + 0.5; if (lat && y > -1 && y < W + 1) { g.moveTo(0, y); g.lineTo(W, y); } }
  g.stroke();
  const ye = 0.5 - F.oy, dash = 8 * dpr; // tirets calés sur la tuile (512 px), pour se suivre de l'une à l'autre
  if (ye > -1 && ye < W + 1) { g.strokeStyle = C.equator; g.setLineDash([dash, dash]); g.lineDashOffset = -M; g.beginPath(); g.moveTo(0, ye); g.lineTo(W, ye); g.stroke(); g.setLineDash([]); g.lineDashOffset = 0; }
  // Le long des côtes : un liseré, puis les lignes d'eau, tracées à distance du rivage.
  for (const [w, color] of C.glow) { g.lineWidth = w * u; g.strokeStyle = color; g.stroke(coast); }
  for (const [D, w, color] of C.shore) {
    flush(lg); lg.clearRect(0, 0, W, W);
    lg.strokeStyle = color; lg.lineWidth = (2 * D + w) * u; lg.stroke(coast);
    lg.globalCompositeOperation = 'destination-out'; lg.lineWidth = (2 * D - w) * u; lg.stroke(coast);
    g.drawImage(lc, 0, 0);
  }
  // Ombre portée de la terre sur la mer.
  if (C.shadow) { g.save(); Object.assign(g, { shadowColor: C.shadow, shadowBlur: 7 * u, shadowOffsetX: 2 * u, shadowOffsetY: 3 * u, fillStyle: C.land }); g.fill(rings); g.restore(); }
  // Terre : le papier, la teinte des milieux naturels, la neige du mois, le relief en lumière douce.
  flush(lg); lg.clearRect(0, 0, W, W);
  lg.fillStyle = C.land; lg.fill(rings);
  lg.globalCompositeOperation = 'source-atop'; lg.globalAlpha = C.tint; F.put(lg, tex.land); lg.globalAlpha = 1;
  if (C.snow) lg.drawImage(snowLayer(kL, S, tx, ty, M, mo, tex, C.snow), 0, 0, W, W);
  const [rc, rg] = off(W, W);
  rg.fill(rings); rg.globalCompositeOperation = 'source-in'; F.put(rg, tex.relief);
  lg.globalCompositeOperation = 'soft-light'; lg.globalAlpha = C.relief; lg.drawImage(rc, 0, 0);
  g.drawImage(lc, 0, 0);
  g.lineWidth = C.borderPx * dpr; g.setLineDash([3 * dpr, 2.8 * dpr]); g.strokeStyle = C.border; g.stroke(borders); g.setLineDash([]);
  g.lineWidth = 1.3 * dpr; g.strokeStyle = C.coast; g.stroke(coast);
  if (night) {
    const [city, cg] = off(W, W);
    cg.fillStyle = '#000'; cg.fillRect(0, 0, W, W); F.put(cg, tex.lights);
    lightUp(g, city, cg, dpr);
  }
  if (C.grain) { g.globalCompositeOperation = 'multiply'; g.globalAlpha = C.grain; g.fillStyle = g.createPattern(grain(), 'repeat'); g.fillRect(0, 0, W, W); }
  const [t, tg] = off(S, S);
  tg.drawImage(c, -M, -M);
  return t;
}

// Les lumières des villes (city, sa toile et son pinceau cg), teintées puis ajoutées à g avec leur halo.
export function lightUp(g, city, cg, dpr) {
  flush(cg); cg.globalCompositeOperation = 'multiply'; cg.fillStyle = CITY.tint; cg.fillRect(0, 0, city.width, city.height);
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const [blur, a] of CITY.halo) { g.filter = `blur(${blur * dpr}px)`; g.globalAlpha = a; g.drawImage(city, 0, 0); }
  g.filter = 'none'; g.globalAlpha = 1; g.drawImage(city, 0, 0);
  g.restore();
}

// Un morceau du monde la nuit (ui/citylights.js) : les villes et leur halo sur fond noir, w × h pixels, son coin à (x, y) pixels du
// point (0°, 0°), à k pixels par degré. photo : la photo de la NASA, le monde entier. Long : près d'une seconde pour un grand écran.
export function cityGlow(photo, { k, x, y, w, h, dpr }) {
  const [city, cg] = off(w, h), [c, g] = off(w, h);
  cg.fillStyle = '#000'; cg.fillRect(0, 0, w, h);
  for (let o = -720; o <= 720; o += 360) if ((o + 180) * k > x && (o - 180) * k < x + w) cg.drawImage(photo, (o - 180) * k - x, -90 * k - y, 360 * k, 180 * k);
  lightUp(g, city, cg, dpr);
  return c;
}

// La neige du mois sous une tuile, calculée un point sur deux puis lissée.
function snowLayer(kL, S, tx, ty, M, mo, tex, [r, gg, b, alpha]) {
  const H = frame(kL / 2, S / 2, tx, ty, M / 2), n = H.W, alt = H.grab(tex.alt), [c, g] = off(n, n);
  const mil = H.read((q) => H.put(q, tex.milieux)), d = mil.data;
  for (let y = 0, o = 0; y < n; y++) {
    const snow = snowRow(-(H.oy + y + 0.5) / H.k, mo);
    for (let x = 0; x < n; x++, o += 4) {
      const s = d[o + 2] > 115 ? 1 : snow((H.ox + x + 0.5) / H.k, alt[o], d[o + 1]); // glaciers et calottes : toujours blancs
      d[o] = r; d[o + 1] = gg; d[o + 2] = b; d[o + 3] = clamp01(s) * alpha;
    }
  }
  g.putImageData(mil, 0, 0);
  return c;
}
