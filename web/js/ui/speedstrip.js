// La réglette de vitesse (choix du propriétaire, 2026-12-27) : votre navire sur une bande de mer, dans la place d'une ligne. On
// le tire ; plus il va vite, plus son sillage s'allonge. La bouée rouge marque la vitesse de service. À gauche, là où l'allure
// économique rapporte de la vertu (slowShare, sim/core.js), l'eau est plus verte, assez pour voir où elle s'arrête, et quelques
// cœurs de vertu y montent en bulles (peu à la fois : demande du propriétaire, 2026-12-29), plus nombreux là où il y a plus de vertu
// à gagner. Un vrai curseur reste dessous, pour le clavier et la valeur.
import { h } from './dom.js';
import { slowShare } from '../sim/core.js';
import { hash } from './pixel.js';
import { reducedMotion } from './motion.js';
import { fittedShip } from './livingsea.js';

const PX = 1.5, H = 20, WL = 12; // px de l'interface par pixel du dessin ; hauteur du dessin ; sa ligne d'eau
const HULL = 48, PAD = 26; // longueur du navire ; marge à chaque bout de la course, pour qu'il ne sorte pas
const EVERY = 50; // ms entre deux dessins
const APART = 24; // pixels du dessin par cœur possible : plus grand = moins de cœurs
const SKY = ['#a9d2e6', '#b9dae9', '#cae2ec', '#dceaf0', '#eef6f4'];
const WATER = { usual: ['#4d8cab', '#37738f'], eco: ['#58a48c', '#3f8a70'] }; // surface, fond
const HEARTS = [['11.11', '11111', '.111.', '..1..'], ['.11.11.', '1111111', '1111111', '.11111.', '..111..', '...1...']]; // petit, grand
const HEART = ['#2f9a4c', '#53c46f', '#a9ecb6']; // bord (sous le ciel clair), corps, reflet
const rnd = (a, b = 0) => hash(Math.floor(a), Math.floor(b)) / 4294967296;

const live = new Set(); // les réglettes à l'écran ; une seule boucle pour toutes
let looping = false, last = 0;
function loop(ms) {
  if (ms - last >= EVERY) {
    last = ms;
    for (const s of live) { if (s.canvas.isConnected) { s.seen = true; s.draw(ms / 1000); } else if (s.seen || ms - s.born > 2000) live.delete(s); }
  }
  looping = live.size > 0;
  if (looping) requestAnimationFrame(loop);
}

function heart(g, x, y, big, a) {
  const rows = HEARTS[big ? 1 : 0];
  g.globalAlpha = a;
  rows.forEach((row, j) => [...row].forEach((c, i) => {
    if (c !== '1') return;
    const edge = row[i - 1] !== '1' || row[i + 1] !== '1' || rows[j + 1]?.[i] !== '1';
    g.fillStyle = edge ? HEART[0] : HEART[1];
    g.fillRect(x + i, y + j, 1, 1);
  }));
  g.fillStyle = HEART[2];
  g.fillRect(x + 1, y + 1, 1, 1);
  g.globalAlpha = 1;
}

// { min, max, step, service, value, oninput, onchange } : onchange au lâcher, comme un curseur ordinaire.
export function speedStrip(app, ship, { min, max, step, service, value, label, oninput, onchange }) {
  const input = h('input', { type: 'range', min, max, step, value, 'aria-label': label });
  const canvas = h('canvas', { 'aria-hidden': 'true' });
  const el = h('div.speed-strip', [canvas, input]);
  const g = canvas.getContext('2d');
  let sprite = null;

  function draw(t) {
    const W = Math.max(60, Math.round(el.clientWidth / PX));
    if (canvas.width !== W) { canvas.width = W; canvas.height = H; }
    const X = (v) => PAD + ((W - 2 * PAD) * (v - min)) / (max - min), V = (x) => min + ((max - min) * (x - PAD)) / (W - 2 * PAD);
    const v = +input.value, p = (v - min) / (max - min), x = Math.round(X(v));
    for (let y = 0; y < WL; y++) { g.fillStyle = SKY[Math.min(SKY.length - 1, Math.floor((y / WL) * SKY.length))]; g.fillRect(0, y, W, 1); }
    const eco = (q) => slowShare(V(q), service); // la part de vertu à gagner à cet endroit de la course
    for (let q = 0; q < W; q++) {
      const c = eco(q) > 0 ? WATER.eco : WATER.usual, w = Math.round(WL - 1 + 0.7 * Math.sin(q * 0.33 + t * 1.5));
      g.fillStyle = c[0]; g.fillRect(q, w, 1, H);
      g.fillStyle = c[1]; g.fillRect(q, 15, 1, 5);
      if (rnd(q, t * 1.5) > 0.93) { g.fillStyle = '#e9f6fa'; g.fillRect(q, w, 1, 1); }
    }
    // La bouée de la vitesse de service.
    const bx = Math.round(X(service)), by = WL - 2 + Math.round(Math.sin(t * 2) * 0.6);
    for (const [c, dx, dy, w, k] of [['#8a1f19', -2, -1, 5, 4], ['#d8483d', -1, -6, 3, 6], ['#fff', -1, -4, 3, 1], ['#ffd98f', 0, -8, 1, 2]]) { g.fillStyle = c; g.fillRect(bx + dx, by + dy, w, k); }
    // Les cœurs : nés dans l'eau, ils montent en se dandinant et s'effacent dans le ciel.
    for (let i = 0; i * APART < W; i++) {
      const life = 2.2 + rnd(i, 7) * 1.6, n = t / life + rnd(i, 3), turn = Math.floor(n), k = n - turn;
      const hx = Math.round(i * APART + rnd(i, turn + 20) * (APART - 1)), share = eco(hx + 2);
      if (share <= 0 || rnd(i, turn + 90) > 0.25 + share * 0.5) continue;
      const big = rnd(i, turn + 40) < 0.35 + share * 0.3;
      heart(g, hx + Math.round(Math.sin(k * 7 + i) * 1.2), Math.round(16 - k * 17), big, Math.min(1, k * 6, (1 - k) * 4));
    }
    // Le sillage, puis le navire et l'écume de son étrave.
    const trail = 6 + p * 62;
    g.fillStyle = 'rgba(255, 255, 255, 0.95)';
    for (let q = 0; q < trail; q++) if (rnd(q, t * (6 + p * 10)) < (1 - q / trail) * 0.85) g.fillRect(x - 21 - q, WL + Math.round(rnd(q * 3, t * 8) * (1 + p * 2)), 2, 1);
    sprite ??= fittedShip(app.state, ship, HULL, WL);
    g.drawImage(sprite.d.a, Math.round(x - sprite.w / 2), WL + 1 - sprite.h + Math.round(Math.sin(t * 2.2) * 0.5));
    g.fillStyle = '#fff';
    for (let q = 0; q < 2 + p * 4; q++) g.fillRect(Math.round(x + sprite.w / 2 - 4 + rnd(q, t * 9) * 4), WL + 2 - Math.round(rnd(q + 5, t * 9) * p * 4), 1, 1);
  }

  const still = () => { if (reducedMotion() && el.isConnected) draw(2); };
  input.addEventListener('input', () => { oninput(+input.value); still(); });
  input.addEventListener('change', () => onchange(+input.value));
  // On attrape la mer n'importe où : le navire vient sous la souris.
  const steer = (e) => {
    const r = el.getBoundingClientRect(), pad = (PAD * PX * r.width) / el.clientWidth;
    const p = Math.max(0, Math.min(1, (e.clientX - r.left - pad) / (r.width - 2 * pad))), was = input.value;
    input.value = min + p * (max - min);
    if (input.value !== was) input.dispatchEvent(new Event('input', { bubbles: true }));
  };
  let from = null;
  el.addEventListener('pointerdown', (e) => { if (e.button) return; from = input.value; el.setPointerCapture(e.pointerId); input.focus({ preventScroll: true }); steer(e); });
  el.addEventListener('pointermove', (e) => { if (from != null) steer(e); });
  for (const end of ['pointerup', 'pointercancel']) el.addEventListener(end, () => { if (from != null && input.value !== from) input.dispatchEvent(new Event('change', { bubbles: true })); from = null; });

  if (reducedMotion()) requestAnimationFrame(still);
  else {
    live.add({ canvas, draw, born: performance.now(), seen: false });
    if (!looping) { looping = true; requestAnimationFrame(loop); }
  }
  return el;
}
