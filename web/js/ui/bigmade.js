// La quatrième étoile du gang : trois façons d'être « de la famille » (l'anneau, le serment, l'étoile sur la peau). Brouillons à choisir.
import { R, hash } from './pixel.js';
import { keep, sheet, GW, GH, grad, wire, shine, lite, dark, human, SKINS, smooth, span, oval, bigFilm, frame } from './bigfilm.js';
import { step, arm, eyes, beam, wet, fade, captain, cut, tilted, onto, pop, glints, COAT, MATES } from './bigcast.js';
import { AMBER, boss, BOSS, BOSS_COAT, lids, goon, felt } from './bigmob.js';
import { snowing, lampOf, landOf, parlour, chief, starBadge, FLOOR } from './bigabroad.js';

const ME = SKINS[2], skinOf = (f) => SKINS[{ IR: 4, VE: 1, RU: 2, KP: 5 }[f]], coatOf = (f) => ({ IR: '#d4cab2', VE: '#dcd8cc', RU: '#2c2c34', KP: '#5e625a' })[f], chairOf = (f) => ({ IR: '#2c4a7a', VE: '#9c7430', RU: '#6a1f2a', KP: '#7a3434' })[f];
// S'incliner : les jambes ne bougent pas, le buste bascule de a autour des hanches.
const bowed = (g, x, y, s, a, paint) => { if (Math.abs(a) < 0.02) return void paint(g); const h = y - 8 * s; tilted(g, a, x, h, (q) => { q.save(); q.beginPath(); q.rect(0, -GH, GW, GH + h + s); q.clip(); paint(q); q.restore(); }); g.save(); g.beginPath(); g.rect(x - 20 * s, h, 40 * s, 9 * s); g.clip(); paint(g); g.restore(); };
const veil = (key, x, y, r0, r1, a) => keep(`md-${key}`, () => sheet(GW, GH, (q) => { const r = q.createRadialGradient(x, y, r0, x, y, r1); r.addColorStop(0, 'rgba(6,4,12,0)'); r.addColorStop(1, `rgba(6,4,12,${a})`); q.fillStyle = r; q.fillRect(0, 0, GW, GH); }));
const lights = (g, f) => { R(g, 0, 0, GW, GH, '#120e16'); for (const [x, y, r, c] of [[70, 60, 44, lampOf(f)], [520, 70, 50, lampOf(f)], [566, 250, 32, '#ff6fae'], [34, 214, 28, '#8ac0ff']]) { shine(g, x, y, r * 1.5, r * 1.5, c, 0.3); oval(g, x, y, r * 0.5, r * 0.5, dark(c, 0.35)); } };
const STAR = { from: 3, to: 4 }, starTop = (g, t, at, x = 300, y = 44, r = 34) => starBadge(g, t, x, y, r, t < at ? STAR.from : STAR.to, { new: at });

// ---------- A. L'anneau : on fait la queue pour baiser la bague ; à vous, il en passe une au doigt. La porte se ferme sur votre équipage ----------
const RI = { lift: 3.5, ring: 7, hall: 9.4, shut: 12.2, star: 13.4, end: 16 };
function court(g, t, f) { // la salle, tamisée ; le grand patron dans son fauteuil, la main tendue
  parlour(g, t, f); g.drawImage(veil('court', 380, 230, 110, 380, 0.86), 0, 0);
  const cx = 452, y = 306, s = 5.2, C = chairOf(f), kiss = (a) => smooth(span(t, a, a + 0.28)) * (1 - smooth(span(t, a + 0.62, a + 0.86)));
  // la file : deux hommes, puis vous. Chacun s'avance, s'incline sur la bague, et va se ranger derrière le fauteuil
  const line = [{ k: 1, at: -0.25, go: 0.65 }, { k: 3, at: 1.35, go: 2.25 }], back = (m) => smooth(span(t, m.go, m.go + 0.8));
  line.forEach((m, i) => { const b = back(m); if (b > 0.5) goon(g, 372 + (b - 0.5) * 2 * (150 + i * 44), 282, 4.4, { k: m.k, step: step(t, b < 1, 8) }); }); boss(g, t, 398, 284, 4.6, { arms: [0.25, 0.25], side: -1 }); lids(g, 398, 284, 4.6, -1, 0.3);
  R(g, cx - 40, y - 122, 82, 92, C); R(g, cx - 40, y - 122, 82, 5, '#d9b45a'); R(g, cx - 34, y - 114, 70, 60, lite(C, 0.08)); for (const e of [-1, 1]) R(g, cx + e * 44 - 8, y - 62, 16, 58, dark(C, 0.8)); R(g, cx - 44, y - 40, 88, 34, dark(C, 0.7));
  R(g, cx - 4 * s, y - 34, 9 * s, 20, '#1b1b1f'); R(g, cx - 4 * s, y - 16, 4 * s, 16, '#141418'); R(g, cx + s, y - 16, 4 * s, 16, '#141418'); R(g, cx - 5 * s, y - 4, 5 * s, 5, '#0a0a0e'); R(g, cx + s, y - 4, 5 * s, 5, '#0a0a0e');
  g.save(); g.beginPath(); g.rect(0, 0, GW, y - 30); g.clip(); chief(g, t, cx, y + 12, s, f, { arms: [null, 0.4], side: -1, look: -1 }); g.restore(); const hx = cx - 58, hy = y - 56; arm(g, cx - 20, y - 66, hx, hy, 16, coatOf(f), skinOf(f)); R(g, hx - 8, hy - 7, 6, 6, '#ffd040'); shine(g, hx - 5, hy - 4, 16, 14, '#ffe070', 0.5);
  line.forEach((m, i) => { const b = back(m), come = i ? smooth(span(t, 0.7, 1.3)) : 1, x = 226 + come * 112 - (i ? 0 : 0) + b * 60; if (b <= 0.5) bowed(g, x, 308 - b * 26, 5, kiss(m.at) * 0.8, (q) => goon(q, x, 308 - b * 26, 5, { k: m.k, arms: [0.2, 0.2], step: step(t, (come > 0 && come < 1) || (b > 0 && b < 1), 8) })); });
  const w = smooth(span(t, 0.7, 1.3)) * 0.42 + smooth(span(t, 2.3, 3)) * 0.58, x = 118 + w * 220, nod = smooth(span(t, 3.05, 3.4)) * 0.55, on = (t > 0.7 && t < 1.3) || (t > 2.3 && t < 3); bowed(g, x, 310, 5, nod, (q) => { captain(q, x, 310, 5, { arms: [0.2, 0.2], step: step(t, on, 8) }); eyes(q, x, 310, 5, 1, 0.4); });
  frame(g, 0.55);
}
function embrace(g, t, f) { // il vous relève, vous embrasse sur les deux joues
  const d = t - RI.lift, up = smooth(span(d, 0.35, 1.05)), a = 0.5 * (1 - up), k1 = smooth(span(d, 1.35, 1.65)) * (1 - smooth(span(d, 1.95, 2.25))), k2 = smooth(span(d, 2.25, 2.55)), s = 12, cx = 236, y = 452, f0 = 396; g.save(); g.scale(1.7, 1.7); g.translate(-150, -60); parlour(g, t, f); g.restore(); fade(g, 0.62, '#08060e'); shine(g, 300, 150, 300, 200, lampOf(f), 0.28);
  boss(g, t, 520, 420, 9, { arms: [0.2, 0.2], side: -1 }); lids(g, 520, 420, 9, -1, 0.2); const bx = f0 - up * 40 - k1 * 52 - k2 * 170, lean = k1 * 6 + k2 * 6, shut = k1 > 0.6 || k2 > 0.6;
  const him = () => { chief(g, t, bx, y + lean, s + 0.6, f, { arms: [null, null], side: -1, look: k2 > 0.4 ? 1 : -1, smile: up > 0.9 }); if (shut) { const S = skinOf(f), z = s + 0.6; for (const e of [-1.7, 0.8]) { R(g, bx + e * z, y + lean - 22 * z, 2 * z, 2 * z, S); R(g, bx + e * z, y + lean - 20.6 * z, 2 * z, 4, dark(S, 0.4)); } } };
  const you = () => bowed(g, cx, y, s, a, (q) => { captain(q, cx, y, s, { arms: [0.2, 0.2] }); eyes(q, cx, y, s, k2 > 0.5 ? -0.6 : 1, a > 0.2 ? 0.8 : 0); });
  if (k2 > 0.02) { him(); you(); arm(g, bx + 40, y - 176, cx + 40, y - 170, 34, coatOf(f), skinOf(f)); } else { you(); him(); arm(g, bx - 40, y - 176, cx + (up < 1 ? 26 : 44), y - 214 + up * 40, 34, coatOf(f), skinOf(f)); }
  if (d > 1.62 && d < 1.95) pop(g, 282, 126, 3); if (d > 2.52 && d < 2.9) pop(g, 192, 126, 3); frame(g, 0.55);
}
function ringShot(g, t, f) { // votre main ; il y passe un anneau à l'étoile d'argent
  const d = t - RI.ring, on = smooth(span(d, 0.35, 1.25)), away = smooth(span(d, 1.45, 1.9)), S = ME, D = dark(S, 0.8), x = 470 - on * 112, H = skinOf(f), hd = dark(H, 0.8); lights(g, f); shine(g, 330, 180, 260, 170, '#ffd890', 0.3);
  for (let i = 0; i < 196; i++) R(g, i - 10, 150 - i * 0.12, 1, 120, COAT); for (const e of [132, 150]) R(g, e, 134, 8, 116, '#f2cf4a'); R(g, 186, 124, 16, 126, '#f4f0e6'); R(g, 202, 124, 116, 122, S); R(g, 202, 234, 116, 12, D); R(g, 226, 238, 70, 26, S); R(g, 226, 256, 70, 8, D); R(g, 284, 244, 44, 22, S); // la manche, la main, le pouce
  for (let i = 0; i < 4; i++) { const y = 124 + i * 31, l = [116, 140, 132, 96][i]; R(g, 316, y, l, 27, S); R(g, 316, y + 22, l, 5, D); R(g, 316, y, l, 3, lite(S, 0.3)); R(g, 316 + l - 20, y + 5, 16, 13, '#fbe6d2'); R(g, 318, y + 27, l, 4, '#1a1218'); for (const q of [38, 84]) if (q < l - 26) R(g, 316 + q, y + 6, 2, 12, D); }
  const Y = 199, ring = () => { R(g, x - 8, Y - 17, 18, 34, '#a8701e'); R(g, x - 8, Y - 17, 14, 31, '#ffd040'); R(g, x - 8, Y - 17, 14, 5, '#fff0a0'); starBadge(g, t, x, Y - 4, 21, 0); if (on >= 1) glints(g, t, x, Y - 4, 34, 5); };
  const px = x + 26 + away * 190, py = Y + away * 60; beam(g, px + 210, py + 120, px + 104, py + 34, 88, coatOf(f)); beam(g, px + 118, py + 40, px + 86, py + 20, 78, '#f4f0e6'); R(g, px + 26, py - 34, 84, 84, H); R(g, px + 26, py + 42, 84, 8, hd); if (away < 1) ring(); beam(g, px + 40, py - 20, px - 4, py - 28, 22, H); beam(g, px + 40, py + 22, px - 4, py + 20, 22, H); R(g, px - 14, py - 18, 34, 3, hd); if (away >= 1) ring(); for (let i = 0; i < 3; i++) R(g, px + 64 + i * 18, py - 30, 3, 60, hd);
  frame(g, 0.55);
}
function threshold(g, t, f) { // du couloir, avec votre équipage : dans la pièce, c'est à vous qu'ils baisent la bague. La porte se ferme.
  const d = t - RI.hall, shut = smooth(span(t, RI.shut, RI.shut + 0.7)), X0 = 186, X1 = 414, Y0 = 62, Y1 = 278, kiss = smooth(span(d, 0.5, 0.95)) * (1 - smooth(span(d, 1.55, 1.9))), two = smooth(span(d, 2, 2.3));
  g.drawImage(keep('md-hall', () => sheet(GW, GH, (q) => { q.drawImage(grad(['#191420', '#221a28', '#19131d'], GW, Y1), 0, 0); for (let x = 0; x < GW; x += 46) { R(q, x, 150, 2, Y1 - 150, '#0e0a12'); R(q, x + 2, 150, 1, Y1 - 150, '#342838'); } R(q, 0, 146, GW, 5, '#0e0a12'); q.drawImage(grad(['#2c2026', '#1a1218', '#0e0a0e'], GW, GH - Y1), 0, Y1); R(q, 0, Y1, GW, 3, '#0a070c'); })), 0, 0);
  g.save(); g.beginPath(); g.rect(X0, Y0, X1 - X0, Y1 - Y0 + 4); g.clip(); g.translate(60, 26); g.scale(0.8, 0.8); parlour(g, t, f); g.restore();
  g.save(); g.beginPath(); g.rect(X0, Y0, X1 - X0, GH); g.clip(); const y = 272, s = 4.5, cx = 268; chief(g, t, 226, y - 12, 4.3, f, { arms: [0.2, 0.2], look: 1, smile: true }); goon(g, 396, y - 10, 4.2, { k: 4 });
  captain(g, cx, y, s, { arms: [0.2, null] }); eyes(g, cx, y, s, 1, kiss > 0.3 ? 0.8 : 0); arm(g, cx + 17, y - 66, cx + 40, y - 58, 14, COAT, ME); R(g, cx + 42, y - 65, 5, 5, '#ffd040'); shine(g, cx + 44, y - 62, 14, 12, '#fff0b0', 0.7);
  const bx = 342 + two * 36, m = two > 0 ? 0 : kiss; bowed(g, bx, y, s + 0.2, -0.78 * m, (q) => { boss(q, t, bx, y, s + 0.2, { arms: [0.2, null], side: -1, smoke: false, bare: true }); lids(q, bx, y, s + 0.2, -1, 0.8); }); const hat = (a, b, w, h, c) => R(g, bx + 14 + (a + 1) * 4.2, y - 34 + (b + 23) * 4.2, w * 4.2, h * 4.2, c); felt(hat, '#1c1c24', AMBER); // le feutre à la main : il ne l'ôte pour personne
  g.restore(); shine(g, 300, 290, 190, 40, lampOf(f), 0.5 * (1 - shut)); shine(g, 300, 170, 170, 150, lampOf(f), 0.25 * (1 - shut));
  // un homme vient, et referme
  if (t > RI.shut - 0.7) { const q = smooth(span(t, RI.shut - 0.7, RI.shut)); g.save(); g.beginPath(); g.rect(X0, Y0, X1 - X0, GH); g.clip(); goon(g, 440 - q * 62, 282, 5, { k: 1, step: step(t, q < 1, 7), arms: [q > 0.8 ? 1.2 : 0.2, 0.2] }); g.restore(); }
  if (shut > 0) { const w = (X1 - X0) * shut, x = X1 - w; R(g, x, Y0, w, Y1 - Y0 + 4, '#3c2418'); R(g, x, Y0, 3, Y1 - Y0 + 4, '#7a5030'); for (const [a, b] of [[14, 78], [106, 96]]) for (const e of [0.12, 0.56]) { R(g, x + w * e, Y0 + a, w * 0.32, b, '#2a180e'); R(g, x + w * e, Y0 + a, w * 0.32, 2, '#5c3a24'); } R(g, x + w * 0.05 + 2, 176, Math.max(2, 8 * shut), 8, '#e0b050'); }
  for (const [x, w] of [[X0 - 14, 14], [X1, 14]]) { R(g, x, Y0 - 14, w, Y1 - Y0 + 18, '#4a3020'); R(g, x, Y0 - 14, 2, Y1 - Y0 + 18, '#7a5234'); } R(g, X0 - 14, Y0 - 14, X1 - X0 + 28, 14, '#4a3020'); R(g, X0 - 14, Y0 - 14, X1 - X0 + 28, 2, '#7a5234'); if (shut >= 1) { R(g, X0, Y1 + 1, X1 - X0, 3, '#ffd890'); shine(g, 300, Y1 + 8, 150, 18, lampOf(f), 0.6); }
  // votre équipage, resté dehors ; quand la porte claque, ils se regardent
  const turn = t > RI.shut + 1.1; [[112, 1, 1], [492, 0, -1]].forEach(([x, k, e], i) => { const M = MATES[k], z = 7, Y = 352, X = x + e * 10 * smooth(span(d, 0.3, 1.2)); human(g, X, Y, { ...M, s: z, back: !turn, arms: [0.2, 0.2], side: e }); if (turn) eyes(g, X, Y, z, e, 0); });
  if (t > RI.star - 0.5) { g.save(); g.globalAlpha = smooth(span(t, RI.star - 0.5, RI.star - 0.2)); starTop(g, t, RI.star, 300, 150, 52); g.restore(); } frame(g, 0.5);
}
export const paintBigRing = bigFilm((g, t, o) => {
  const f = landOf(o.variant); (t < RI.lift ? court : t < RI.ring ? embrace : t < RI.hall ? ringShot : threshold)(g, t, f); cut(g, t, RI.lift, RI.ring, RI.hall);
});
