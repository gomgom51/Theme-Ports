// Fin « Au soleil couchant » (date limite : la plus riche), en grand écran.
import { R } from './pixel.js';
import { GW, grad, shine, orb, starry, bank, swell, path, vessel, tint, rim, sail, foam, human, handFlag, flock, steam, frame, mine } from './bigfilm.js';
import { CUT, timQuay, timRing, timChest, timNod } from './sunsetquay.js';
import { JIG, timNight, timLine, timMorning } from './sunsetparty.js';

// ---------- 5. Date limite : « Au soleil couchant » ----------
function timHome(g, t, o) { // la flotte rentre dans le soleil couchant ; au bout de la jetée, on l'attend
  const sy = 150 + t * 1.4, sx = 340;
  g.drawImage(grad(['#2a1e4e', '#5a2c62', '#a03c5e', '#e05c44', '#f89244', '#ffc868'], GW, 212), 0, 0); starry(g, t, 26, GW, 50);
  const C = ['#ffd890', '#f08a50', '#a84a5e', '#5c2e58']; g.drawImage(bank(111, 460, 74, C, { below: true }), Math.round(-80 + t * 3), 22); g.drawImage(bank(113, 380, 60, C, { below: true }), Math.round(290 + t * 2), 6); g.drawImage(bank(117, 300, 44, C, { below: true }), Math.round(380 + t * 4), 72); g.drawImage(bank(119, 260, 40, C, { below: true }), Math.round(20 + t * 5), 92);
  shine(g, sx, sy, 300, 180, '#ff9a40', 0.6); orb(g, sx, Math.round(sy), 54, '#fff0b8', '#ffd878'); for (const [y, h] of [[8, 2], [20, 3], [32, 4], [43, 6]]) R(g, sx - 56, sy + y, 112, h, h > 3 ? '#fba050' : '#fcb860'); // les bandes de brume devant le disque
  R(g, 0, 206, GW, 6, '#c0504e'); for (let x = 0; x < 170; x++) { const h = 6 + Math.sin(x / 31) * 5 + Math.sin(x / 13) * 2 + (1 - x / 170) * 8; R(g, x, 208 - h, 1, h, '#6a2e56'); }
  g.drawImage(grad(['#f08a4c', '#c25450', '#8a3a56', '#54264c', '#301a3a'], GW, 126), 0, 210); path(g, t, sx, 210, 336, 52, 120, ['#fff4c0', '#ffd070', '#ff9a4c'], 0.95, 1);
  const sil = (i, len, bx, wl, a, c) => { const v = vessel(o, i, len, { name: false }), im = rim(tint(tint(v.img, v.key, '#7a3458', 0.8), `${v.key}t`, c, a, 'source-atop'), `${v.key}t${i}`, '#ffb060', sx > bx - v.len / 2 ? 1 : -1); const y = wl + Math.sin(t * 0.9 + i) * 1.2; sail(g, v, bx, y, { img: im }); if (v.funnel) steam(g, t, bx + v.funnel[0], y + v.funnel[1], { n: 9, c: '#8a4058', rise: 9, drift: -12, life: 2.6, r1: 7, k: 0.7 }); for (let k = 0; k < 16; k++) { const q = (t * 0.6 + k / 16) % 1; R(g, bx + 3 - q * 50, y + 1 + q * 4, 5 - q * 3, 1, '#ffd890'); } if (t > 5 + i * 1.6 && v.bridge) { R(g, bx + v.bridge.x1 + 2, y + v.bridge.y + 4, v.bridge.x2 - v.bridge.x1 - 4, 1, '#ffe9a0'); shine(g, bx + v.bridge.x, y + v.bridge.y + 3, 22, 16, '#ffd070', 0.6); } };
  const sw = { crest: '#ffd890', light: { x: sx, reach: 230, k: 0.9, c: '#ff9a4c', hot: '#fff0b8' }, foam: 0.25 };
  sil(2, 170, 440 + t * 3, 222, 0.5, '#8a3a54'); swell(g, t, 228, { ...sw, amp: 3, len: 46, seed: 1, body: '#a04652', top: '#d86a50', deep: 24 });
  sil(1, 250, 300 + t * 5, 240, 0.52, '#5a2648'); swell(g, t, 248, { ...sw, amp: 5, len: 62, seed: 2, body: '#7a3450', top: '#b85050', deep: 30 });
  sil(0, 350, 130 + t * 9, 268, 0.56, '#34183a'); swell(g, t, 276, { ...sw, amp: 7, len: 84, seed: 3, body: '#582848', top: '#94424e', deep: 40 }); swell(g, t, 304, { ...sw, amp: 9, len: 110, seed: 4, body: '#3a1c3c', top: '#74344a', deep: 50 });
  // la jetée de bois, ceux qui attendent
  for (let i = 0; i < 6; i++) { const x = 432 + i * 34; R(g, x, 292, 6, 50, '#1c0e24'); R(g, x, 292, 1, 50, '#a04a48'); } R(g, 420, 286, 190, 8, '#221028'); R(g, 420, 286, 190, 2, '#f09850'); for (let x = 424; x < GW; x += 11) R(g, x, 288, 1, 6, '#0e0716');
  const wv = 2.6 + Math.sin(t * 5) * 0.4, wl2 = t > 3 ? wv : 2.2; human(g, 470, 287, { s: 2.5, k: 2, back: true, flat: '#1a0c22', hat: 'bare', skirt: true, arms: [wl2, 0.5], hold: [handFlag(mine(o), t, 1), null], rimC: '#ffb060', side: -1 }); human(g, 496, 287, { s: 1.6, k: 1, back: true, flat: '#1a0c22', hat: 'cap', arms: [2.7 - Math.sin(t * 7) * 0.35, 2.7 + Math.sin(t * 7) * 0.35], rimC: '#ffb060', side: -1 }); // elle agite vos couleurs, le petit saute
  { const D = '#1a0c22', x = 520, y = 287, w = Math.round(Math.sin(t * 11) * 3), h = Math.sin(t * 3.4) > 0 ? 1 : 0; R(g, x + 6, y - 13, 10, 9, D); R(g, x + 9, y - 9, 11, 9, D); R(g, x + 4, y - 11, 3, 11, D); R(g, x + 8, y - 6, 3, 6, D); R(g, x + 2, y - 4 + 2, 6, 2, D); R(g, x + 1, y - 22 - h, 10, 8, D); R(g, x - 3, y - 19 - h, 5, 4, D); R(g, x + 8, y - 24 - h, 3, 5, D); R(g, x + 5, y - 15, 5, 5, D); for (let i = 0; i < 6; i++) R(g, x + 19 + i, y - 3 - i - (i > 2 ? w : 0), 2, 2, D); R(g, x + 1, y - 23 - h, 8, 1, '#ffb060'); R(g, x - 3, y - 20 - h, 3, 1, '#ffb060'); R(g, x + 3, y - 11, 1, 9, '#ffb060'); } // le chien, assis, qui guette aussi
  R(g, 566, 218, 3, 68, '#1a0c22'); R(g, 566, 218, 1, 68, '#f09850'); R(g, 556, 214, 14, 3, '#1a0c22'); R(g, 554, 217, 8, 9, '#ffe9a0'); shine(g, 558, 222, 44, 40, '#ffc060', 0.6);
  flock(g, t, 9, 250, 110, 11, -2, '#3a1a3c');
  frame(g, 0.5);
}
export const TIME = [[0, CUT.quai, timHome], [CUT.quai, CUT.ronde, timQuay], [CUT.ronde, CUT.coffre, timRing], [CUT.coffre, CUT.signe, timChest, 0], [CUT.signe, CUT.fete, timNod, 0], [CUT.fete, JIG, timNight, 0], [JIG, CUT.aube, timLine, 0], [CUT.aube, CUT.fin, timMorning]];
