// Le Titanic (œuf de nom, choix du propriétaire 2026-12-12 : « à quoi vous attendiez-vous ? ») : votre navire baptisé
// Titanic heurte un iceberg et sombre, où qu'il soit. Nuit sans lune, mer d'huile, étoiles : un décor qui va sous toutes
// les latitudes, l'iceberg seul n'a rien à faire là. Trois plans : l'iceberg droit devant, le flanc qui racle la glace
// (× 2), le navire qui sombre par l'avant, feux qui s'éteignent, les canots qui s'éloignent (l'équipage est sauf).
// Le vrai navire du joueur (sceneShip), penché en décalant ses colonnes, jamais tourné. Aucun emprunt au film de 1997.
import { H, hash, clamp01, ease, R, bands, sea, stars, line, vignette, NIGHT } from './pixel.js';
import { sceneShip, bowAt } from './sceneship.js';

const CUT = [2.6, 4.8]; // plan large, gros plan (× 2), plan large
const CALM = NIGHT; // la mer de nuit des autres scènes (pixel.js), calme : peu de crêtes
const SKY = ['#070d1a', '#0a1224', '#0e172c', '#121d36'];
const ICE = ['#f4f8fb', '#dceaf2', '#b8d0de', '#8fb0c4']; // neige, glace, ombre, fissure (ICE_C de scenes.js)

// L'iceberg : des facettes taillées colonne par colonne, plus pâles en haut ; sa masse sous l'eau, fantôme.
function berg(g, x, wl, w, h, under = true, seed = 3) {
  if (under) { g.fillStyle = 'rgba(120,160,200,0.07)'; g.beginPath(); g.moveTo(x - w * 0.25, wl); g.lineTo(x + w * 1.25, wl); g.lineTo(x + w * 0.9, wl + h * 1.4); g.lineTo(x + w * 0.1, wl + h * 1.6); g.fill(); }
  for (let i = 0; i < w; i++) {
    const p = i / w, peak = Math.sin(p * Math.PI) ** 0.7, notch = (hash(Math.floor(i / 4), seed) % 4) / 10;
    const top = Math.round(wl - h * Math.max(0.15, peak - notch * peak)), face = p < 0.45 ? 1 : 2;
    R(g, x + i, top, 1, wl - top, ICE[face]); R(g, x + i, top, 1, 1, ICE[0]);
    if (i % 6 === 3) { const y0 = top + 2 + (hash(i, seed + 1) % 4); line(g, x + i, y0, x + i + (i % 12 === 3 ? 2 : -2), Math.min(wl - 1, y0 + 4 + hash(i, seed + 2) % 4), ICE[3]); } // les fissures
  }
}
// Les feux du navire : la passerelle éclairée, le feu de tête de mât ; ils vacillent puis s'éteignent (off 0..1).
function lights(g, sh, bx, wy, slope, off = 0, t = 0) {
  if (!sh.bridge || off >= 1 || (off > 0.4 && (Math.floor(t * 9) % 3 === 0))) return;
  const b = sh.bridge, tn = Math.tan(slope);
  for (let ux = b.x1 + 1; ux < b.x2 - 1; ux += 2) R(g, bx + ux, Math.round(wy + b.top + 2 + tn * ux), 1, 1, '#ffd98a');
  const mx = Math.round((b.x1 + b.x2) / 2); R(g, bx + mx, Math.round(wy + sh.top - 2 + tn * mx), 1, 1, '#ffffff');
}
// Un canot de sauvetage blanc dans l'eau : coque effilée, quatre rescapés en gilet orange, deux avirons qui plongent.
function lifeboat(g, x, y, t, i = 0) {
  x = Math.round(x); y = Math.round(y); // y : la flottaison
  for (let k = 0; k < 4; k++) { const px = x + 3 + k * 3; R(g, px, y - 4, 2, 2, '#f07c1f'); R(g, px, y - 5, 2, 1, ['#c9946a', '#8a5a3a', '#e0b08a'][(k + i) % 3]); } // têtes et gilets
  R(g, x + 1, y - 2, 14, 1, '#ffffff'); R(g, x, y - 1, 16, 1, '#e8ecee'); R(g, x + 1, y, 14, 1, '#b8c0c8'); // la coque, plat-bord clair
  const a = Math.round(Math.sin(t * 5 + i) * 2);
  line(g, x + 3, y - 2, x - 1 + a, y + 2, '#c8a060'); line(g, x + 12, y - 2, x + 16 + a, y + 2, '#c8a060'); // les avirons
  R(g, x - 2 + a, y + 2, 3, 1, 'rgba(200,220,240,0.6)'); R(g, x + 15 + a, y + 2, 3, 1, 'rgba(200,220,240,0.6)'); // les éclaboussures
  R(g, x - 1, y + 1, 18, 1, 'rgba(90,120,160,0.5)'); // la ligne d'eau
}
function night(g, t, horizon = 58) {
  g.drawImage(bands('ti-night', SKY, horizon), 0, 0);
  stars(g, t, 70, horizon - 4);
}

export function paintTitanic(g, t, o) {
  const sh = sceneShip(o);
  if (t >= CUT[0] && t < CUT[1]) { // le flanc racle la glace : la paroi passe, les blocs tombent, la tôle s'ouvre, l'eau entre
    const s = t - CUT[0];
    g.save(); g.scale(2, 2);
    g.drawImage(bands('ti-night-close', SKY, 30), 0, 0); stars(g, t, 24, 26);
    R(g, 0, 30, 100, 26, CALM.cols[1]); for (let i = 0; i < 10; i++) R(g, (hash(i, 1) % 110 + t * 4) % 110 - 5, 32 + hash(i, 2) % 22, 3, 1, CALM.crest);
    const bx = 74 + Math.round(s * 4), wy = 40;
    sh.draw(g, bx, wy);
    lights(g, sh, bx, wy, 0, 0, t);
    const gx = 96 - s * 24; // la paroi de glace, au premier plan, défile vers la poupe
    for (let i = 0; i < 44; i++) { // la paroi : un bord déchiqueté qui dépasse le cadre, des facettes, des fissures
      const x = Math.round(gx + i), top = i < 8 ? Math.round(10 - i * 1.2 + (hash(i, 5) % 2)) : (hash(i >> 1, 5) % 3);
      for (let y = top; y < 56; y += 4) { const f = hash((i >> 2) + (y >> 3) * 7, 11) % 5; R(g, x, y, 1, 4, i < 3 ? ICE[2] : f === 0 ? ICE[2] : f === 1 ? ICE[0] : ICE[1]); }
      R(g, x, top, 1, 1, ICE[0]);
    }
    for (let k = 0; k < 5; k++) { let x = gx + 8 + k * 8, y = 4 + (hash(k, 12) % 10); for (let j = 0; j < 5; j++) { const nx = x + (hash(k * 9 + j, 13) % 5) - 2, ny = y + 4 + (hash(k * 9 + j, 14) % 4); line(g, x, y, nx, ny, ICE[3]); x = nx; y = ny; } } // les fissures
    const crack = Math.max(0, Math.round(bx - gx)), cy = wy - 1; // la déchirure, sous la flottaison et juste au-dessus
    for (let i = 0; i < crack && i < 70; i++) { const x = Math.round(gx) - i; R(g, x, cy + (hash(i, 7) % 3) - 1, 1, 1, '#0a0e14'); if (i % 7 === 3) { const k = (t * 3 + i) % 1; R(g, x, cy + 1 + k * 3, 1, 1, 'rgba(200,230,255,0.8)'); } }
    for (let i = 0; i < 9; i++) { const k = ((s * 0.9 + i / 9) % 1), x = gx + 2 + (hash(i, 8) % 10) - k * 6, y = 12 + k * k * 34; R(g, x, y, 2 + (i % 2), 2, i % 3 ? ICE[0] : ICE[1]); } // les blocs qui tombent
    for (let i = 0; i < 6; i++) { const k = (t * 1.3 + i / 6) % 1; R(g, gx - 2 + (hash(i, 9) % 4), 38 - k * 5, 1, 1, `rgba(220,235,250,${(0.8 * (1 - k)).toFixed(2)})`); } // les gerbes
    g.restore();
    vignette(g, 'rgba(0,0,0,A)', 0.4);
    return;
  }
  night(g, t);
  if (t < CUT[0]) { // droit devant, dans le noir, une masse pâle : l'iceberg ; le navire file sur une mer d'huile
    sea(g, t, CALM, 58, 58, H, 0.6);
    berg(g, 164, 84, 34, 30, true, 3);
    const bx = Math.round(112 + t * 18), wy = 84; // l'étrave arrive sur la glace à la coupe
    sh.draw(g, bx, wy);
    lights(g, sh, bx, wy, 0, 0, t);
    for (let i = 0; i < 6; i++) R(g, Math.round(bx - sh.len) - 3 - i * 5, wy + (i % 2), 4, 1, 'rgba(140,170,200,0.5)');
    vignette(g, 'rgba(0,0,0,A)', 0.45);
    return;
  }
  // Il sombre par l'avant, la poupe se lève, les feux vacillent puis meurent ; les canots s'éloignent ; l'iceberg dérive.
  const u = t - CUT[1], p = clamp01((u - 0.3) / 5.4);
  sea(g, t, CALM, 58, 58, 81, 0.6);
  berg(g, 166, 81, 24, 22, false, 3);
  const bx = bowAt(sh, 104, 150), wy = 80 + 84 * p ** 2.2;
  const slope = Math.atan(Math.min(0.4, 36 / sh.len) * ease(clamp01(p * 1.8)));
  sh.draw(g, bx, wy, { slope });
  lights(g, sh, bx, wy, slope, clamp01((p - 0.35) / 0.35), t);
  sea(g, t, CALM, 58, 81, H, 0.6); // l'eau recouvre ce qui a sombré
  for (let i = 0; i < 8; i++) R(g, bx - 30 + (hash(i, 2) % 60) - p * 20, 80 + (hash(i, 3) % 3), 3, 1, `rgba(160,190,220,${(0.5 * Math.sin(p * Math.PI)).toFixed(2)})`); // les remous
  if (p > 0.85) for (let i = 0; i < 8; i++) { const k = (t * 0.8 + i / 8) % 1; R(g, bx - 40 + (hash(i, 4) % 50), 82 - k * 3, 1, 1, `rgba(190,215,240,${(0.7 * (1 - k)).toFixed(2)})`); } // les bulles
  for (let i = 0; i < 3; i++) lifeboat(g, 60 - i * 26 - u * 3, 98 + (i % 2) * 6, t, i);
  vignette(g, 'rgba(0,0,0,A)', 0.45);
}
