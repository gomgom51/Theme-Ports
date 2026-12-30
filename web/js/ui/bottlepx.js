// Navires en bouteille (choix du propriétaire, 2026-12-13 : « pour rester dans le thème », la cave d'Augustin) : sur les
// cartes de l'onglet Occasion du courtier, le navire à vendre est posé dans une bouteille couchée, sur le papier de la
// carte. Verre clair, ciel pâle dedans, mer de mastic au fond, bouchon, deux cales de bois et une ombre douce. Le navire
// est le vrai dessin du modèle (pixelship.js), plus petit. Un décor seulement : la fenêtre d'inspection garde la mer.
// Utilisé par shipMarkup(..., { room: BOTTLE }) (registerBackdrop).
import { ramp, registerBackdrop, toInt, mixInt } from './pixelship.js';
import { shipSprite } from './showroompx.js';
import { bay } from './pixmath.js';

const GLASS = toInt('#2f4a40'), RIM = toInt('#9cc4b0'), SHINE = toInt('#f4fbf6'), FOAM = toInt('#e8f4f4');
const SKY = ['#bfe0ec', '#d4eaf1', '#e6f3f6'].map(toInt);
const SEA = ['#2f5f78', '#3d6f86', '#4f86a0', '#6aa3ba'].map(toInt);
const CORK = ramp('#9a6a3e').map(toInt), WOOD = ramp('#8a5e36').map(toInt);
const SHADOW = ((34 << 24) | (0x2a << 16) | (0x3a << 8) | 0x4a) >>> 0; // ombre translucide sur le papier

// Bouteille couchée, centrée dans un cadre W × H (pixels du dessin) : corps, épaule, goulot (bague au bout), bouchon.
function shape(W, H) {
  const bh = Math.max(14, Math.round(H * 0.7)), by0 = Math.max(1, Math.round(H * 0.06)), by1 = by0 + bh, cy = by0 + bh / 2;
  const nh = Math.max(4, Math.round(bh * 0.32)), shL = Math.round(bh * 0.5), nkL = Math.round(bh * 0.42), ckL = Math.max(3, Math.round(bh * 0.22));
  const total = Math.min(W - 6, Math.round(W * 0.9)), bodyL = total - shL - nkL - ckL;
  const bx0 = Math.round((W - total) / 2), bx1 = bx0 + bodyL, sx1 = bx1 + shL, nx1 = sx1 + nkL, cx1 = nx1 + ckL;
  const r = Math.round(bh * 0.26);
  // demi-hauteur du verre à l'abscisse x (0 hors de la bouteille)
  const half = (x) => {
    if (x < bx0 || x >= nx1) return 0;
    if (x < bx0 + r) { const d = (bx0 + r - x) / r; return bh / 2 - r + r * Math.sqrt(Math.max(0, 1 - d * d)); }
    if (x < bx1) return bh / 2;
    if (x < sx1) { const k = (x - bx1) / shL; return bh / 2 + (nh / 2 - bh / 2) * (1 - Math.cos(Math.PI * k)) / 2; }
    return x >= nx1 - 2 ? nh / 2 + 1 : nh / 2;
  };
  return { bh, by0, by1, cy, nh, bx0, bx1, sx1, nx1, cx1, r, half, bodyL, lw: Math.max(1, Math.round(bh / 55)) };
}

function frame(S, W, H) {
  const img = new ImageData(W, H), px = new Uint32Array(img.data.buffer), G = shape(W, H), { lw } = G;
  const inside = (x, y) => { const hh = G.half(x); return hh > 0 && Math.abs(y + 0.5 - G.cy) < hh; };
  const edge = (x, y) => {
    if (!inside(x, y)) return false;
    for (let k = 1; k <= lw; k++) if (!inside(x - k, y) || !inside(x + k, y) || !inside(x, y - k) || !inside(x, y + k)) return true;
    return false;
  };
  // ombre douce sur le papier, sous les cales
  const foot = Math.min(H - 2, G.by1 + Math.max(2, Math.round(G.bh * 0.12)));
  for (let y = foot - 3; y < H; y++) for (let x = G.bx0; x < G.cx1; x++) {
    const dx = (x - (G.bx0 + G.cx1) / 2) / ((G.cx1 - G.bx0) / 2 + 4), dy = (y - foot) / Math.max(2, G.bh * 0.07);
    if (dx * dx + dy * dy < 1) px[y * W + x] = SHADOW;
  }
  // dedans : un ciel pâle
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (inside(x, y)) {
    const f = ((y - G.by0) / G.bh) * 2.4, i = Math.min(1, Math.floor(f));
    px[y * W + x] = f - i > bay(x, y) ? SKY[i + 1] : SKY[i];
  }
  // mer de mastic au fond du corps, crête claire
  const seaY = G.by1 - G.bh * 0.24, seaTop = (x) => Math.round(seaY + Math.sin(x * 0.18) * 1.2 + Math.sin(x * 0.07 + 1) * 1.1);
  for (let x = G.bx0; x < G.sx1; x++) for (let y = seaTop(x); y < G.by1; y++) if (inside(x, y)) {
    const d = (y - seaTop(x)) / (G.by1 - seaTop(x)), i = d < 0.12 ? 3 : d < 0.4 ? 2 : d < 0.75 ? 1 : 0;
    px[y * W + x] = i === 3 && bay(x, y) < 0.3 ? FOAM : SEA[i];
  }
  // le navire, enfoncé dans le mastic, un peu vers le fond de la bouteille
  const sp = shipSprite(S), wl = Math.round(seaY + 1);
  const sx = Math.round(G.bx0 + G.r * 0.5 + (G.bodyL + (G.sx1 - G.bx1) * 0.4 - G.r * 0.5 - sp.w) / 2);
  for (let y = 0; y < sp.h; y++) for (let x = 0; x < sp.w; x++) {
    const col = sp.d[y * sp.w + x], X = sx + x, Y = wl - sp.h + y;
    if (col && inside(X, Y) && !edge(X, Y)) px[Y * W + X] = mixInt(col, SKY[2], 0.06);
  }
  // verre : contour, liseré clair dedans, reflets en haut et sur le cul de la bouteille
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (edge(x, y)) px[y * W + x] = GLASS;
  for (let y = 0; y < H; y++) for (let x = G.bx0; x < G.sx1; x++) if (inside(x, y) && !edge(x, y) && (edge(x, y - 1) || edge(x, y + 1))) px[y * W + x] = mixInt(px[y * W + x], RIM, 0.45);
  const hiY = Math.round(G.by0 + lw + Math.max(1, G.bh * 0.08)), hiT = Math.max(1, Math.round(G.bh / 45));
  const hiA = G.bx0 + G.r, hiB = G.bx0 + Math.round(G.bodyL * 0.62), hiC = hiB + Math.round(G.bodyL * 0.06), hiD = hiC + Math.round(G.bodyL * 0.1);
  for (let x = hiA; x < hiD; x++) {
    if (x >= hiB && x < hiC) continue;
    for (let k = 0; k < hiT; k++) px[(hiY + k) * W + x] = mixInt(px[(hiY + k) * W + x], SHINE, x < hiA + 3 || x > hiD - 4 ? 0.5 : 0.85);
  }
  for (let k = 0; k < Math.max(2, G.bh * 0.18); k++) for (let j = 0; j < hiT; j++) {
    const x = G.bx0 + lw + 1 + Math.round(G.r * 0.25) + j, y = Math.round(G.cy - G.bh * 0.22 + k);
    if (inside(x, y) && !edge(x, y)) px[y * W + x] = mixInt(px[y * W + x], SHINE, 0.6);
  }
  // bouchon, enfoncé dans le goulot
  for (let x = G.nx1 - lw - 2; x < G.cx1; x++) for (let y = Math.round(G.cy - G.nh / 2 + lw); y < Math.round(G.cy + G.nh / 2 - lw); y++) {
    const d = (y - (G.cy - G.nh / 2)) / G.nh, i = d < 0.2 ? 3 : d < 0.55 ? 2 : d < 0.8 ? 1 : 0;
    px[y * W + x] = x === G.cx1 - 1 ? CORK[0] : bay(x, y) < 0.15 ? CORK[1] : CORK[i];
  }
  // deux cales de bois sous le corps
  const fw = Math.max(3, Math.round(G.bh * 0.16)), top = G.by1 - Math.round(G.bh * 0.06);
  for (const fx of [G.bx0 + Math.round(G.bodyL * 0.2), G.bx0 + Math.round(G.bodyL * 0.84)]) {
    for (let x = fx - fw; x <= fx + fw; x++) for (let y = top; y <= foot; y++) {
      if (inside(x, y)) continue;
      const lip = y === top || (!inside(x, y - 1) && inside(x, y - 2));
      px[y * W + x] = x === fx - fw ? WOOD[3] : x === fx + fw ? WOOD[0] : lip ? WOOD[3] : y === foot ? WOOD[0] : bay(x, y) < 0.12 ? WOOD[1] : WOOD[2];
    }
  }
  return img;
}

// Le décor à passer à shipMarkup (room).
export const BOTTLE = 'bottle';
registerBackdrop(BOTTLE, {
  // le navire tient dans le corps de la bouteille
  ship: (W, H) => { const G = shape(W, H); return { W: Math.round(G.bodyL * 1.02), H: Math.round(G.bh * 1.02) }; },
  frame: (S, t, W, H) => frame(S, W, H),
});
