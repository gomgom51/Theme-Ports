// L'adieu à un navire vendu dont l'équipage reste (scène « goodbye », image choisie par le propriétaire, 2026-12-30 : « Folding the flag »).
// Le soir, dans le port de la vente : le pavillon de la compagnie descend du mât d'étrave (à l'achat, il y monte : paintBigBought), puis le
// navire s'en va sous la cheminée de son nouvel armateur ; un coup de sirène, son capitaine lui lève sa casquette, deux marins plient le
// pavillon. C'est un adieu, pas une perte : personne n'est assis, personne ne sourit sans raison (la saisie, elle : paintBigSeized).
import { R, puff } from './pixel.js';
import { dark, lite, mine, logoOf, grad, GW, GH, human, bigFilm, vessel, sail, mirror, shine, SKINS, calm, orb, foam, path, frame, flock, bollard, bank, cloth, smooth, span, wire } from './bigfilm.js';
import { arm, beam, quay, captain, eyes, cut, step, HANDS, MATES } from './bigcast.js';
import { isLightColor } from './logos.js';
import { logoMask } from './officepx.js';
import { coast } from './harbourlooks.js';

const OLD = HANDS[3], SKIN = SKINS[2], [RED, ORANGE] = [MATES[0], HANDS[0]];
// Le navire vendu : la cheminée du nouvel armateur, sans notre emblème, et les cales vides.
const sold = (o) => ({ color: '#d8c49a', laden: false, ship: { ...o.ship, logo: null } });
// Les instants (s). La mer (sea) : le second plan, compté depuis T = 0 ; la sirène (horn), la casquette (cap), le pavillon plié en long
// (fold), en deux (half), rendu (pack), la main sur l'épaule (hand), la casquette remise (back).
const A = { down: 0.5, low: 2.3, sea: 2.8 }, B = { fold: 0.7, horn: 1.5, cap: 1.9, half: 2.5, pack: 3.8, hand: 5, back: 6 };
export const GOODBYE = 10.4, HORN = A.sea + B.horn;
const calmEyes = (g, x, y, s, skin, dx, dy = 0) => { eyes(g, x, y, s, dx, dy); for (const e of [-1.7, 0.8]) R(g, x + e * s, y - 22 * s, 1.9 * s, 0.7 * s, skin); }; // les paupières à mi-hauteur
// Le soir sur le port de la vente.
function evening(g, t, port, hz) {
  const PAL = ['#fff4dc', '#f4d0a4', '#c89c94', '#8c7c94'];
  g.drawImage(grad(['#5684b4', '#9cbccc', '#f0d8b4', '#f6bc84'], GW, hz), 0, 0); g.drawImage(bank(711, 420, 66, PAL, { below: true }), Math.round(-62 - t * 3), 16); g.drawImage(bank(713, 330, 46, PAL, { below: true }), Math.round(336 - t * 2.4), 44);
  orb(g, 92, hz - 38, 20, '#fff6d0', '#ffd890'); shine(g, 92, hz - 38, 170, 90, '#ff8a50', 0.35);
  g.drawImage(coast(port, GW + 40, 170, 150, 1.5, 1.75, '#e8c49c', 0.42).a, -20, hz - 170); calm(g, t, hz, GH, ['#e4b888', '#a08c98', '#54688c'], ['#fff0d0', '#d8b8a8'], 130); path(g, t, 92, hz + 1, GH, 12, 60, ['#fff4d0', '#ffd090'], 0.5, 3);
}
// ---------- Le pavillon descend ----------
function lower(g, t, o, port) {
  const C = mine(o), hz = 214, wl = 292; evening(g, t, port, hz);
  const v = vessel(o, 0, 760, { laden: false, fit: false, ship: o.ship }), bx = 470, sw = Math.round(Math.sin(t * 1.1)); sail(g, v, bx, wl + sw); mirror(g, t, wl + 1, GH, { a: 0.35 });
  const mx = bx + v.x(0.965), my = wl + sw + v.deck(0.965), top = my - 150, k = smooth(span(t, A.down, A.low)), fy = top + 3 + k * 76, s = 2.7, x = mx - 24, haul = t > A.down && t < A.low, H = (i) => my - 58 + ((t * 46 + i * 17) % 34);
  R(g, mx, top, 4, 152, '#e8e4d8'); R(g, mx + 3, top, 1, 152, '#a89c90'); R(g, mx - 2, top - 4, 8, 5, '#f2cf4a'); wire(g, mx - 4, top + 3, mx - 7, my - 8, '#d8ccac');
  cloth(g, mx + 5, fy, 92, 56, C, t, { logo: logoOf(o), wind: 1 - k * 0.45 });
  // le marin au bonnet rouge hale la drisse, main après main
  human(g, x, my + 3, { s, ...RED, arms: [null, null] }); calmEyes(g, x, my + 3, s, SKINS[RED.k], 0.7, haul ? -0.8 + k : 0);
  const h = haul ? [H(0), H(1)] : t < A.down ? [my - 50, my - 38] : [my - 34, my - 26]; arm(g, x - 9, my - 39, mx - 7, h[0], 8, dark(RED.coat, 0.8), SKINS[RED.k]); arm(g, x + 11, my - 39, mx - 5, h[1], 8, lite(RED.coat, 0.15), SKINS[RED.k]);
}
// ---------- Elle s'en va, on plie le pavillon ----------
// Tendu entre deux mains (x, y : le coin gauche ; w : l'écart) ; f : le pan du haut rabattu par-dessus ; d : la flèche du milieu.
function held(g, x, y, w, f, d, c, logo) {
  const T = [dark(c, 0.6), dark(c, 0.8), c, lite(c, 0.16), lite(c, 0.32)], m = logoMask(logo, 32), mx = Math.round((w - (m?.[0].length || 0)) / 2), ink = isLightColor(c) ? '#1c1a20' : '#ffffff', H = 61;
  for (let i = 0; i < w; i++) {
    const dy = Math.round(Math.sin(i / w * Math.PI) * d), l = Math.sin(i * 0.17 + 0.8) * 0.7 + Math.sin(i * 0.41) * 0.5, k = Math.max(0, Math.min(3, Math.round(1.6 + l))), h = Math.round(H - f + Math.sin(i * 0.12) * 1.4), top = Math.round(y) + dy, X = Math.round(x) + i;
    R(g, X, top, 1, h, T[k]); R(g, X, top + h - 1, 1, 1, T[0]);
    if (m && i >= mx && i < mx + m[0].length) for (let j = 0; j < m.length; j++) { const yy = Math.round(H / 2 - 16 - f) + j; if (yy >= 0 && m[j][i - mx]) R(g, X, top + yy, 1, 1, ink); }
    if (f > 1) { const n = Math.round(f + Math.sin(i * 0.09 + 1) * 1.4); R(g, X, top - 1, 1, n, T[Math.min(4, k + 1)]); R(g, X, top - 1, 1, 2, T[4]); R(g, X, top + n - 1, 1, 2, T[0]); }
  }
}
// Plié : un paquet serré, l'emblème dessus.
function packet(g, x, y, w, h, c, logo) {
  const m = logoMask(logo, Math.round(h * 0.68)), ink = isLightColor(c) ? '#1c1a20' : '#ffffff'; R(g, x - w / 2 - 1, y - 1, w + 2, h + 2, dark(c, 0.5)); R(g, x - w / 2, y, w, h, c); R(g, x - w / 2, y, w, 2, lite(c, 0.32)); for (const j of [3, 6]) R(g, x - w / 2, y + h - j, w, 1, dark(c, 0.65));
  if (m) { const x0 = Math.round(x - m[0].length / 2), y0 = Math.round(y + h * 0.1); m.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i]) R(g, x0 + i, y0 + j, 1, 1, ink); }); }
}
const capAt = (g, x, y, s) => { R(g, x - 3.5 * s, y - 4 * s, 7 * s, 3 * s, '#f8f4e8'); R(g, x - 3.5 * s, y - s, 7 * s, s, '#1a2440'); }; // sa casquette, de dos ; (x, y) : le milieu du bas
function leave(g, T, o, port) {
  const C = mine(o), t = T + 3, hz = 170, wl = 197; evening(g, t, port, hz);
  const v = vessel({ ...o, logo: null }, 0, 330, sold(o)), bx = 506 + T * 17, sw = Math.round(Math.sin(t * 1.2) * 0.8); sail(g, v, bx, wl + sw); foam(g, t, bx, wl, v.len, '#fff0d8', 0.7);
  const [hx, hy] = v.funnel || [v.x(0.12), v.deck(0.12) - 30]; for (let i = 0; i < 30; i++) { const b = B.horn + i * 0.07, q = (T - b) / 1.5; if (q > 0 && q < 1) puff(g, bx + hx + 4 - q * 22 + Math.sin(i * 2) * 2, wl + hy + 2 - q * 46, 2 + q * 9, '#fffaf0', null, q); } // un long coup de sirène
  mirror(g, t, wl + 1, 254, { a: 0.35 }); flock(g, t, 4, 420, 60, 9, -1, '#6c6070');
  quay(g, 254, 'day'); shine(g, 92, 270, 260, 60, '#ff9a60', 0.25); bollard(g, 562, 280, '#4a4048', 2.2);
  // vous et son capitaine, de dos : il lui lève sa casquette, vous lui posez la main sur l'épaule
  const s = 5.4, y = 326, cx = 142, up = smooth(span(T, B.cap, B.cap + 0.35)), off = smooth(span(T, B.cap + 0.35, B.cap + 0.8)) * (1 - smooth(span(T, B.back, B.back + 0.45))), down = smooth(span(T, B.back + 0.45, B.back + 0.8)), near = up * (1 - down);
  human(g, cx, y, { s, ...OLD, hat: 'bare', hair: '#c8c4bc', back: true, arms: [0.12, near > 0 ? null : 0.12] });
  const X = cx + 3 + off * 44, Y = y - 22 * s + off * 16 - Math.sin(off * Math.PI) * 10, px = cx + 32 + (X + 14 - cx - 32) * near, py = y - 38 + (Y - 1 - y + 38) * near;
  if (near > 0) arm(g, cx + 22, y - 82, px, py, 15, OLD.coat, SKIN); capAt(g, X, Y, s);
  captain(g, 74, y, s, { back: true, arms: [0.12, 0.12 + smooth(span(T, B.hand, B.hand + 0.6)) * 1.22] });
  // les deux marins : le pavillon tendu, plié en long, puis en deux ; l'un le garde contre lui
  const S = 5, Y2 = 328, a = 286, fold = smooth(span(T, B.fold, B.fold + 1.2)), half = smooth(span(T, B.half, B.pack)), pack = smooth(span(T, B.pack, B.pack + 0.5)), out = smooth(span(T, B.pack + 0.4, B.pack + 1.3)), b = 460 - half * 74 + out * 34, fy = Y2 - 13.4 * S, done = T > B.pack + 0.7;
  const walk = (T > B.half && T < B.pack) || (out > 0 && out < 1); human(g, a, Y2, { s: S, ...RED, arms: [null, null] }); human(g, b, Y2, { s: S, ...ORANGE, arms: [null, 0.12], step: step(t, walk, 5) });
  calmEyes(g, a, Y2, S, SKINS[RED.k], 0.9, done ? 0 : 0.5); calmEyes(g, b, Y2, S, SKINS[ORANGE.k], done ? 0.8 : -0.9, done ? 0 : 0.5);
  if (pack <= 0) held(g, a + 27, fy, b - a - 56, fold * 30, 6 + fold * 3 + Math.sin(half * Math.PI * 0.6) * 12, C, logoOf(o));
  const RC = lite(RED.coat, 0.15), RD = dark(RED.coat, 0.8), RS = SKINS[RED.k], sy = Y2 - 14.5 * S;
  if (pack > 0) { // il le garde contre lui, les deux mains dessus
    const x0 = a + 27 + (b - a - 56) / 2, qx = x0 + (a + 2 - x0) * pack, qy = fy + (Y2 - 15 * S - fy) * pack, w = 50 - pack * 8; arm(g, a - 14, sy, qx - w / 2, qy + 18, 13, RD, RS); arm(g, a + 18, sy, qx + w / 2, qy + 18, 13, RC, RS);
    packet(g, qx, qy, w, 32 - pack * 3, C, logoOf(o)); for (const e of [-1, 1]) R(g, qx + e * w / 2 - 5, qy + 13, 10, 11, RS);
  } else { arm(g, a - 14, sy, a - 20, Y2 - 7.5 * S, 13, RD, RS); arm(g, a + 18, sy, a + 32, fy + 4, 13, RC, RS); }
  const give = 1 - out, hxb = b - 18 - give * 12, hyb = fy + 4 + out * 31, ex = b - 18 - give * 4, ey = Y2 - 52 + give * 4; beam(g, b - 14, sy, ex, ey, 13, dark(ORANGE.coat, 0.8)); beam(g, ex, ey, hxb, hyb, 11, dark(ORANGE.coat, 0.8)); R(g, hxb - 5, hyb - 5, 11, 11, SKINS[ORANGE.k]); // il a rendu son bout
}
export const paintBigGoodbye = bigFilm((g, t, o) => {
  const port = o.port || 'new_york'; if (t < A.sea) lower(g, t, o, port); else leave(g, t - A.sea, o, port); cut(g, t, A.sea); frame(g, 0.35);
});
