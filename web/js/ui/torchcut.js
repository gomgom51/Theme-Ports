// Le chalumeau (demande de Clement, 2026-12-31 : « the welding tool should be used as an effect to remove the embargo stamp ») : le
// numéro d'un navire mort est payé (ui/deadship.js deadCard), la caisse sonne, puis le chalumeau fait le tour du tampon Embargo, à côté du
// nom ; la plaque se détache et tombe. Un seul canevas par-dessus le panneau, le temps du geste ; il ne prend aucun clic.
// Pendant la découpe, l'en-tête du navire garde le même tampon (stampBeingCut), même si le panneau se redessine.
import { localRect, pixelRatio } from './scale.js';
import { animationsOn } from './motion.js';
import { nextFrame } from './pace.js';

const AFTER_CASH = 1000; // ms : la caisse d'abord, la conséquence ensuite
// Secondes, calées sur sons/chalumeau.mp3 : ce n'est pas un petit geste, il prend huit secondes, caisse comprise (choix de Clement,
// 2026-12-31). L'arc brûle deux fois (de, à, part du tour finie), la plaque lâche, touche, tout s'efface.
const ARCS = [[0, 4.2, 0.74], [4.6, 5.9, 1]], DROP = 6.15, LAND = 6.45, END = 7.3;
const burning = (t) => ARCS.some(([a, b]) => t >= a && t < b);
// La part du tour découpée à l'instant t, et l'instant où la part k l'a été.
function cutAt(t) { let from = 0; for (const [a, b, to] of ARCS) { if (t < b) return from + (to - from) * clamp((t - a) / (b - a)); from = to; } return 1; }
function whenCut(k) { let from = 0; for (const [a, b, to] of ARCS) { if (k <= to) return a + (b - a) * (k - from) / (to - from); from = to; } return ARCS.at(-1)[1]; }
const PAD = 5, W = 640, H = 460, TILT = -6 * Math.PI / 180; // px : la découpe passe autour du tampon ; le canevas ; le tampon est de travers
let held = null; // { id, el } : le tampon qu'on découpe

export const stampBeingCut = (ship) => (held?.id === ship.id ? held.el : null);

/** Paie (`pay` rend { ok }), puis découpe le tampon affiché à côté du nom. */
export function cutStamp(app, ship, pay) {
  const el = document.querySelector('.panel-title-row .embargo-stamp');
  held = el && animationsOn() ? { id: ship.id, el } : null;
  if (!pay()?.ok) { held = null; return; }
  const mine = held;
  app.audio.expect(AFTER_CASH + 100);
  app.audio.holdSeq(AFTER_CASH / 1000 + LAND + 0.6); // la harpe de la vertu perdue ne joue pas par-dessus l'arc
  setTimeout(() => {
    const heard = [];
    app.audio.play('torch', heard);
    if (mine) play(app, mine, heard);
  }, AFTER_CASH);
}

const hash = (n) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
const clamp = (x) => Math.max(0, Math.min(1, x));

// Le point du tour de la plaque à la fraction k, depuis le coin haut gauche, dans le sens des aiguilles d'une montre.
function around(w, h, k) {
  let d = clamp(k) * 2 * (w + h);
  if (d <= w) return [d - w / 2, -h / 2];
  if ((d -= w) <= h) return [w / 2, d - h / 2];
  if ((d -= h) <= w) return [w / 2 - d, h / 2];
  return [-w / 2, h / 2 - (d - w)];
}
const turned = ([x, y], a = TILT) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

// heard : le son qui joue ; il s'arrête avec le geste, si le panneau se ferme avant la fin.
function play(app, mine, heard) {
  const { el } = mine, R = pixelRatio(), canvas = document.createElement('canvas'), g = canvas.getContext('2d'), tool = torch();
  const w = el.offsetWidth + PAD * 2, h = el.offsetHeight + PAD * 2;
  canvas.className = 'torch-cut';
  canvas.width = Math.round(W * R); canvas.height = Math.round(H * R);
  Object.assign(canvas.style, { width: `${W}px`, height: `${H}px` });
  document.body.append(canvas);
  const plate = el.cloneNode(true), look = getComputedStyle(el);
  plate.removeAttribute('title');
  plate.classList.add('cut-plate');
  Object.assign(plate.style, { fontSize: look.fontSize, padding: look.padding, width: `${el.offsetWidth}px`, height: `${el.offsetHeight}px` });
  let t0 = null, at = null, drop = 80;
  const stop = (cut) => { canvas.remove(); plate.remove(); held = null; if (cut) app.audio.cutCues(heard); if (el.isConnected) app.refresh(); };
  const frame = (now) => {
    t0 ??= now;
    const t = (now - t0) / 1000;
    if (t > END || (!el.isConnected && t < DROP)) { stop(t < LAND); return; }
    if (el.isConnected) {
      const r = localRect(el), tabs = document.querySelector('#panel .tabs');
      at = [(r.left + r.right) / 2, (r.top + r.bottom) / 2];
      if (tabs) drop = Math.max(40, localRect(tabs).bottom - at[1] - h / 2 + 2);
    }
    Object.assign(canvas.style, { left: `${at[0] - W / 2}px`, top: `${at[1] - 150}px` });
    draw(g, R, t, w, h, tool);
    if (t >= DROP) {
      el.style.visibility = 'hidden';
      if (!plate.isConnected) document.body.append(plate);
      fall(plate, t, at, drop);
    }
    nextFrame(frame);
  };
  nextFrame(frame);
}

// La plaque : elle bascule, touche le bas de l'en-tête, rebondit une fois et s'efface.
function fall(plate, t, [x, y], drop) {
  const a = clamp((t - DROP) / (LAND - DROP)), b = clamp((t - LAND) / 0.22), dy = t < LAND ? drop * a * a : drop - 14 * 4 * b * (1 - b);
  const turn = -6 + 15 * a + (t < LAND ? 0 : -9 * b);
  Object.assign(plate.style, { left: `${x}px`, top: `${y}px`, opacity: String(1 - clamp((t - LAND - 0.45) / 0.4)), transform: `translate(-50%, -50%) translateY(${dy}px) rotate(${turn}deg)` });
}

function draw(g, R, t, w, h, tool) {
  g.setTransform(R, 0, 0, R, 0, 0);
  g.clearRect(0, 0, W, H);
  g.translate(W / 2, 150);
  const on = burning(t), last = ARCS.at(-1)[1], flick = 0.65 + 0.35 * hash(Math.floor(t * 30)), [px, py] = turned(around(w, h, cutAt(t)));
  // Le masque du soudeur : tout s'assombrit un peu autour, l'arc éclaire.
  const lull = t < last ? clamp(Math.min(...ARCS.slice(1).map(([a], i) => Math.max((ARCS[i][1] - t) / 0.12, (t - a) / 0.08)))) : 1; // entre deux arcs, il fait plus clair
  const dim = 0.5 * clamp(t / 0.15) * (0.55 + 0.45 * lull) * (1 - clamp((t - last) / 0.4));
  if (dim > 0) soft(g, 0, 10, 250, [[0, `rgba(10,16,30,${dim})`], [0.55, `rgba(10,16,30,${dim * 0.75})`], [1, 'rgba(10,16,30,0)']], 0.55);
  // Le trou, une fois la plaque partie : l'acier dessous, qui se referme.
  if (t >= DROP) {
    const a = 1 - clamp((t - DROP - 0.45) / 0.6);
    g.save(); g.rotate(TILT); g.globalAlpha = a; g.fillStyle = '#1a2430'; g.fillRect(-w / 2, -h / 2, w, h); g.restore();
  }
  seam(g, t, w, h);
  if (on) {
    soft(g, px, py, 74 * flick, [[0, `rgba(190,222,255,${0.95 * flick})`], [0.25, `rgba(120,184,255,${0.6 * flick})`], [1, 'rgba(90,150,255,0)']]);
    soft(g, px, py, 12, [[0, '#ffffff'], [0.45, 'rgba(255,255,255,0.95)'], [1, 'rgba(190,225,255,0)']]);
  }
  smoke(g, t, w, h);
  sparks(g, t, w, h);
  // Le chalumeau suit la coupe, puis se retire.
  const away = clamp((t - last) / 0.35), rest = 1 - lull, s = Math.max(1, Math.round(1.7 * R)) / R, snap = (v) => Math.round(v * R) / R;
  g.globalAlpha = Math.min(1, t / 0.1) * (1 - away); g.imageSmoothingEnabled = false;
  g.drawImage(tool.img, snap(px + 60 * away + 9 * rest + (on ? hash(Math.floor(t * 24)) - 0.5 : 0)) - tool.x * s, snap(py + 40 * away + 7 * rest) - tool.y * s, tool.img.width * s, tool.img.height * s);
  g.globalAlpha = 1;
}
function soft(g, x, y, r, stops, flat = 1) {
  g.save(); g.translate(x, y); g.scale(1, flat);
  const c = g.createRadialGradient(0, 0, 0, 0, 0, r);
  for (const [o, color] of stops) c.addColorStop(o, color);
  g.fillStyle = c; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore();
}
// Le trait de coupe : blanc derrière l'arc, puis orange, puis rouge sombre, puis noirci.
const HEAT = [[0.12, '#fff7d8', 4.6], [0.35, '#ffc24a', 4.2], [0.8, '#ff7a1e', 3.8], [1.4, '#c23c10', 3.2], [9, '#3a1a10', 2.6]];
function seam(g, t, w, h) {
  const gone = clamp((t - DROP - 0.55) / 0.5), n = 90, end = cutAt(t);
  if (gone >= 1) return;
  g.save(); g.rotate(TILT); g.globalAlpha = 1 - gone; g.lineCap = 'round';
  for (let i = 0; i < n * end; i++) {
    const a = i / n, age = t - whenCut(a), [, color, size] = HEAT.find(([to]) => age < to), p = around(w, h, a), q = around(w, h, Math.min(end, a + 1 / n));
    g.strokeStyle = color; g.lineWidth = size; g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke();
  }
  g.restore();
}
const RATE = 170; // étincelles par seconde
// Les étincelles naissent à l'arc et retombent ; un trait sombre dessous pour qu'elles se lisent sur le papier.
function sparks(g, t, w, h) {
  g.lineCap = 'round';
  for (let i = Math.max(0, Math.floor((t - 0.9) * RATE)); i < t * RATE; i++) {
    const born = i / RATE;
    if (!burning(born)) continue;
    const life = 0.35 + 0.5 * hash(i * 3.3), a = (t - born) / life;
    if (a < 0 || a >= 1) continue;
    const [x0, y0] = turned(around(w, h, cutAt(born))), dir = -Math.PI / 2 + (hash(i * 7.7) - 0.5) * 4.4, v = 60 + 190 * hash(i * 5.1);
    const pos = (s) => [x0 + Math.cos(dir) * v * s, y0 + Math.sin(dir) * v * s + 430 * s * s], p = pos(a * life), q = pos(Math.max(0, a * life - 0.035));
    for (const [color, size] of [[`rgba(110,36,8,${0.55 * (1 - a)})`, 3.8 - 1.6 * a], [a < 0.3 ? '#fff6d0' : a < 0.65 ? '#ffb93c' : `rgba(240,104,30,${(1 - a) / 0.35})`, 2.4 - 1.1 * a]]) {
      g.strokeStyle = color; g.lineWidth = size; g.beginPath(); g.moveTo(...q); g.lineTo(...p); g.stroke();
    }
  }
}

// Un peu de fumée monte de la coupe.
function smoke(g, t, w, h) {
  for (let i = Math.max(0, Math.floor((t - 1.5) * 9)); i < t * 9; i++) {
    const born = i / 9, a = (t - born) / 1.4;
    if (!burning(born) || a < 0 || a >= 1) continue;
    const [x, y] = turned(around(w, h, cutAt(born)));
    soft(g, x + 16 * Math.sin(i * 2.1 + a * 2.4) * a, y - 58 * a, 6 + 17 * a, [[0, `rgba(196,202,212,${0.34 * (1 - a) * Math.min(1, a * 5)})`], [1, 'rgba(196,202,212,0)']]);
  }
}

// Le chalumeau en pixels, dessiné une fois : la buse de cuivre, la tête, les deux tubes, la poignée et sa gâchette, les deux tuyaux.
let sprite = null;
function torch() {
  if (sprite) return sprite;
  const w = 74, h = 56, x0 = 2, y0 = 2, img = document.createElement('canvas'), g = img.getContext('2d'), px = Array(w * h).fill(null);
  img.width = w; img.height = h;
  const A = [0.5, 0.866], E = [A[0] * 10, A[1] * 10], B = [0.94, 0.342]; // la buse, le coude, le corps
  const shade = (v, hw, [light, mid, dark]) => (v < -hw * 0.35 ? light : v < hw * 0.45 ? mid : dark);
  const COPPER = ['#f0a86a', '#c4703a', '#7c3d1c'], BRASS = ['#ffe08a', '#d6a03a', '#8c6220'], STEEL = ['#e6ecf2', '#9aa7b4', '#5a6675'], GRIP = ['#b85a3a', '#8a3a24', '#5a2214'];
  const body = (x, y) => {
    const u1 = x * A[0] + y * A[1], v1 = y * A[0] - x * A[1];
    if (u1 >= 0 && u1 < 11 && Math.abs(v1) <= 0.9 + u1 * 0.16) return u1 < 6 ? shade(v1, 1.6, COPPER) : shade(v1, 2.4, BRASS);
    const u = (x - E[0]) * B[0] + (y - E[1]) * B[1], v = (y - E[1]) * B[0] - (x - E[0]) * B[1], in_ = (a, b, hw) => u >= a && u < b && Math.abs(v) <= hw;
    if (in_(-2.5, 4, 3)) return shade(v, 3, BRASS);
    if (in_(4, 19, 2.6)) return Math.abs(v) < 0.6 ? '#2a3340' : shade(v < 0 ? v + 1.6 : v - 1.6, 1, STEEL);
    if (in_(19, 21.5, 3.6)) return shade(v, 3.6, BRASS);
    if (in_(21.5, 40, 3.3)) return Math.floor(u) % 4 === 0 ? '#4a1a10' : shade(v, 3.3, GRIP);
    if (in_(40, 43, 3)) return shade(v, 3, BRASS);
    if (u >= 20 && u < 36 && v >= -7.2 + (u - 20) * 0.1 && v < -5.4 + (u - 20) * 0.1) return STEEL[v < -6 ? 0 : 1];
    return null;
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px[y * w + x] = body(x - x0, y - y0);
  const S = [x0 + E[0] + B[0] * 43, y0 + E[1] + B[1] * 43];
  for (const [off, side, light, dark] of [[-1.4, 1, '#e0523a', '#8e2416'], [1.4, 0.55, '#3f9aa8', '#1c5a66']]) for (let s = 0; s < 30; s += 0.25) {
    const x = Math.round(S[0] + s * 0.55 * side + 1), y = Math.round(S[1] + off + s * 0.2 + s * s * 0.03);
    for (const [dx, c] of [[0, light], [1, dark]]) if (x + dx < w && y < h && y >= 0) px[y * w + x + dx] ??= c;
  }
  const dark = (x, y) => x >= 0 && y >= 0 && x < w && y < h && px[y * w + x];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = px[y * w + x] || (dark(x - 1, y) || dark(x + 1, y) || dark(x, y - 1) || dark(x, y + 1) ? '#121a26' : null);
    if (c) { g.globalAlpha = clamp((h - y) / 9); g.fillStyle = c; g.fillRect(x, y, 1, 1); }
  }
  return (sprite = { img, x: x0, y: y0 });
}
