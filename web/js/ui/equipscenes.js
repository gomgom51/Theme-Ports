// Un nouvel équipement arrive dans les chantiers (demande du propriétaire 2026-12-13 : « des scènes sur les nouvelles
// technologies quand elles sortent ») : un court film par équipement, sans texte. Trois plans : la pose ou l'éveil,
// l'équipement de près (× 2 ou × 4), le navire équipé en mer. Navires du monde (jamais la couleur du joueur), des modèles
// d'aujourd'hui : ces équipements se posent sur des navires qui naviguent déjà.
import { W, H, hash, clamp01, ease, R, bands, sea, person, line, disc, smoke, vignette, gulls, cloud, DAY } from './pixel.js';
import { sceneShip, bowAt, deckUnder } from './sceneship.js';

const CUT = [2.6, 4.8]; // plan large, gros plan, plan large
const PI = Math.PI;
// Coque des navires du monde : le gris-bleu neutre #2c3e50 (celui des navires d'autrui) ; jamais la couleur d'une compagnie.
const WORLD_HULL = '#2c3e50';
const worldShip = (type, opts = {}) => sceneShip({}, 'box', { type, color: WORLD_HULL, name: '', laden: false, ...opts });
const CYAN = '#5fe0f0', CYAN_D = '#1f7f90';
const SKY = ['#8ab8d8', '#a4c8e0', '#bed8e8', '#d4e4ee'];

// ---------- IA de bord : la boîte qui s'éveille sur la passerelle… et qui apprend son métier à l'équipage ----------
// Le clin d'œil reste muet : un réveil inquiétant, puis rien de plus menaçant que deux cases vides de plus pour l'équipage.
// Pas d'œil rond (trop connu au cinéma) : un petit écran où passe une onde, comme une voix, et une rangée de voyants.
function wave(g, x, y, w, amp, t, c) { // l'onde de la voix, centrée sur y
  for (let i = 0; i < w; i++) { const k = Math.sin(i * 0.9 + t * 9) * Math.sin(i * 0.31 + t * 2.3); R(g, x + i, y - Math.round(k * amp), 1, Math.max(1, Math.round(Math.abs(k) * amp * 2)), c); }
}
function aiBox(g, x, y, t, on) { // la boîte (11 × 7) posée sur la console
  R(g, x, y, 11, 7, '#8a949e'); R(g, x, y, 11, 1, '#b4bcc4'); R(g, x + 10, y + 1, 1, 6, '#6a747e');
  R(g, x + 1, y + 6, 9, 1, '#5a646e');
  R(g, x + 1, y + 2, 6, 3, '#20262c');
  if (on > 0) wave(g, x + 1, y + 3, 6, on, t, CYAN);
  for (let i = 0; i < 3; i++) R(g, x + 8, y + 1 + i * 2, 1, 1, on > 0 && (Math.floor(t * 3) + i) % 3 ? CYAN : '#2a3a3e'); // les voyants
}
function paintAI(g, t) {
  if (t >= CUT[0] && t < CUT[1]) { // la boîte de près (× 4) : la ligne plate s'éveille en onde… puis deux cases de spécialité s'ajoutent, vides
    const s = t - CUT[0];
    R(g, 0, 0, W, H, '#11161c');
    g.save(); g.scale(4, 4);
    R(g, 0, 22, 50, 6, '#3a4450'); R(g, 0, 22, 50, 1, '#5a6672'); // la console
    R(g, 3, 3, 44, 20, '#8a949e'); R(g, 3, 3, 44, 1, '#b4bcc4'); R(g, 46, 4, 1, 19, '#6a747e'); R(g, 4, 22, 42, 1, '#5a646e'); // la boîte
    R(g, 6, 6, 34, 14, '#0e1318'); R(g, 6, 6, 34, 1, '#4a5662'); // l'écran
    for (let i = 0; i < 4; i++) R(g, 42, 7 + i * 3, 2, 2, s > 0.3 && (Math.floor(t * 3) + i) % 3 ? CYAN : '#2a3a3e'); // les voyants
    if (s < 1.0) { // la ligne plate… qui frémit, puis s'élance (le suspense)
      const amp = s < 0.35 ? 0 : (s - 0.35) * 6;
      if (amp <= 0) R(g, 8, 12, 30, 1, CYAN_D); else wave(g, 8, 12, 30, Math.min(4, amp), t, CYAN);
    } else { // … et ce n'est que pour aider : aux six points de spécialité de l'équipage, déjà gagnés, s'ajoutent deux cases vides
      // (règle du propriétaire 2026-12-13 : l'IA porte le plafond à 8, elle ne donne aucun point ; l'équipage les gagne en mer)
      for (let k = 0; k < 8; k++) {
        const x = 8 + k * 4, y = 10;
        if (k < 6) { R(g, x, y, 3, 4, '#e3b33b'); R(g, x, y, 3, 1, '#ffe08a'); continue; }
        const show = clamp01((s - 1.3 - (k - 6) * 0.3) / 0.2); // la case qui se dessine, trait par trait
        if (show <= 0) continue;
        const c = Math.floor(t * 3) % 2 ? CYAN : CYAN_D;
        R(g, x, y, 3, 1, c); if (show > 0.4) { R(g, x, y, 1, 4, c); R(g, x + 2, y, 1, 4, c); } if (show >= 1) R(g, x, y + 3, 3, 1, c); // vide, en attente
      }
    }
    g.restore();
    vignette(g, 'rgba(0,0,0,A)', 0.3);
    return;
  }
  if (t >= CUT[1]) { // au matin : le navire file, la passerelle luit d'un bleu calme, l'équipage apprend sur le pont
    const u = t - CUT[1];
    g.drawImage(bands('eq-ai-dawn', ['#e8b48a', '#f0c49c', '#f4d4b0', '#f8e2c6'], 60), 0, 0);
    disc(g, 168, 58, 8, '#fff0d0'); cloud(g, 40 - u * 2, 16, 28, '#fbeee0');
    sea(g, t, { cols: ['#5a7a92', '#4e6e86', '#44627a', '#3a566e'], crest: '#f0d8c0' }, 60);
    const sh = worldShip('feeder'), wy = 92, bx = bowAt(sh, 92 + u * 5, 160);
    sh.draw(g, bx, wy);
    if (sh.bridge) { // les vitres de la passerelle, d'un cyan qui respire
      const b = sh.bridge, a = 0.55 + 0.35 * Math.sin(t * 3);
      g.globalAlpha = a; R(g, bx + b.x1 + 1, wy + b.top + 2, b.x2 - b.x1 - 1, 2, CYAN); g.globalAlpha = 1;
    }
    for (let i = 0; i < 6; i++) R(g, Math.round(bx - sh.len) - 3 - i * 5, wy + (i % 2), 4, 1, 'rgba(255,255,255,0.6)');
    const dx = Math.round(bx + sh.x(0.55)), dy = deckUnder(sh, bx, wy, dx); // deux matelots sur le pont, des étincelles d'or qui montent
    person(g, dx, dy - 7, '#ff8c1a', { hat: '#ffffff' }); person(g, dx + 6, dy - 7, '#ff8c1a', { hat: '#ffffff', step: Math.floor(t * 2) % 2 });
    for (let i = 0; i < 8; i++) { const k = (u * 0.7 + i / 8) % 1, sx = dx - 2 + hash(i, 4) % 12; g.globalAlpha = 1 - k; R(g, sx, dy - 9 - k * 22, 1, 1, '#ffe08a'); g.globalAlpha = 1; }
    gulls(g, u, 2, [150, 30]);
    vignette(g, 'rgba(60,40,30,A)', 0.12);
    return;
  }
  // La passerelle de nuit (× 2) : on pose la boîte ; elle s'éveille, toutes les consoles clignent, l'équipage sursaute.
  g.save(); g.scale(2, 2);
  R(g, 0, 0, 100, 56, '#1a2230');
  for (let i = 0; i < 4; i++) { // les vitres, la nuit et la mer derrière
    const x = 4 + i * 24;
    g.drawImage(bands('eq-ai-night', ['#070d1a', '#0a1224', '#0e172c', '#121d36'], 20), 0, 0, 100, 20, x, 4, 21, 16);
    R(g, x, 16, 21, 4, '#0f1c31'); R(g, x, 16, 21, 1, '#2a4566');
    for (let k = 0; k < 4; k++) if (hash(i * 7 + k, 2) % 3) R(g, x + 2 + hash(i, k) % 17, 5 + hash(k, i) % 9, 1, 1, '#c8d4e8');
    R(g, x, 4, 21, 1, '#2a3446'); R(g, x + 20, 4, 1, 16, '#2a3446');
  }
  R(g, 0, 20, 100, 1, '#2a3446');
  const on = clamp01((t - 0.8) / 0.4), flick = t > 1.25 && t < 1.65, jump = t > 1.3 && t < 1.7;
  R(g, 0, 32, 100, 12, '#3a4450'); R(g, 0, 32, 100, 1, '#5a6672'); // la console
  for (let i = 0; i < 6; i++) { const x = 4 + i * 15; if (i === 4) continue; R(g, x, 34, 10, 6, '#0e1318'); if (!flick) { R(g, x + 1, 35, 8, 4, i % 2 ? '#1f5a3a' : '#3a5a1f'); R(g, x + 2, 36 + (i % 3), 5, 1, '#6adf8a'); } }
  disc(g, 52, 37, 3, '#0e1318'); if (!flick) { disc(g, 52, 37, 2.5, '#123a26'); line(g, 52, 37, 52 + Math.cos(t * 3) * 2.5, 37 + Math.sin(t * 3) * 2.5, '#6adf8a'); } // le radar
  aiBox(g, 64, 25, t, on);
  if (on > 0 && on < 1) { g.globalAlpha = 1 - on; R(g, 64 - on * 6, 25 - on * 4, 11 + on * 12, 7 + on * 8, CYAN); g.globalAlpha = 1; } // l'éveil, un éclair bleu
  if (on > 0) { g.globalAlpha = 0.08; R(g, 0, 0, 100, 56, CYAN); g.globalAlpha = 1; } // la pièce se teinte de bleu
  R(g, 0, 44, 100, 12, '#22262c'); for (let x = 0; x < 100; x += 8) R(g, x, 50, 5, 1, '#2c3038');
  R(g, 24, 44, 3, 6, '#5a4a3a'); disc(g, 25.5, 42, 4, '#8a6a3a'); disc(g, 25.5, 42, 3, '#22262c'); for (let k = 0; k < 4; k++) { const a = k * PI / 2 + 0.4; R(g, 25 + Math.cos(a) * 4.5, 41.5 + Math.sin(a) * 4.5, 1, 1, '#8a6a3a'); } // la barre
  person(g, 30, 45 - (jump ? 2 : 0), '#f4f4f4', { hat: '#1d2f55', legs: '#1d2f55' }); // l'officier de quart
  person(g, 78, 45 - (jump ? 3 : 0), '#ff8c1a', { hat: '#ffffff' }); // le matelot et sa tasse
  if (!jump) R(g, 81, 47, 1, 1, '#f4f4f4'); else R(g, 82, 41, 1, 1, '#f4f4f4');
  if (jump) { R(g, 31, 40, 1, 2, '#ffe08a'); R(g, 79, 39, 1, 2, '#ffe08a'); } // le sursaut
  g.restore();
  vignette(g, 'rgba(0,0,0,A)', 0.3);
}

// ---------- Rotors à vent : de grands cylindres qui tournent au vent, posés sur un vieux vraquier ----------
// Un rotor : cylindre blanc ombré, des coutures qui défilent (il tourne), un plateau en haut. (x, y) : le pied.
function rotor(g, x, y, h, w, t, spin) {
  x = Math.round(x); y = Math.round(y);
  for (let c = 0; c < w; c++) { const f = c / Math.max(1, w - 1); R(g, x + c, y - h, 1, h, f < 0.25 ? '#ffffff' : f < 0.7 ? '#e6eaec' : '#b8c0c4'); }
  if (w >= 3) for (let k = 0; k < 3; k++) { // les coutures, qui passent de gauche à droite à la vitesse du rotor
    const p = ((spin + k / 3) % 1 + 1) % 1, c = Math.floor(p * w);
    R(g, x + c, y - h, 1, h, 'rgba(110,120,128,0.45)');
  }
  R(g, x - 1, y - h - 1, w + 2, 1, '#9aa4aa'); R(g, x - 1, y - 1, w + 2, 1, '#6a747a');
}
function windLines(g, t, n, y0, y1, speed = 90) {
  for (let i = 0; i < n; i++) { const L = 8 + hash(i, 3) % 14, x = ((hash(i, 1) % 260) + t * speed) % 260 - 40, y = y0 + hash(i, 2) % (y1 - y0); R(g, x, y, L, 1, 'rgba(255,255,255,0.45)'); }
}
function paintRotors(g, t) {
  if (t >= CUT[0] && t < CUT[1]) { // le rotor de près (× 2) : il se met à tourner, de plus en plus vite, le vent passe
    const s = t - CUT[0];
    g.drawImage(bands('eq-rot-sky', SKY, H), 0, 0);
    cloud(g, 30 - s * 8, 18, 34); cloud(g, 150 - s * 8, 40, 26);
    g.save(); g.scale(2, 2);
    R(g, 0, 46, 100, 3, '#6c7a72'); R(g, 0, 46, 100, 1, '#8a968e'); R(g, 0, 49, 100, 7, WORLD_HULL); R(g, 0, 49, 100, 1, '#e8ecee'); for (let x = 3; x < 100; x += 9) R(g, x, 52, 1, 1, '#1c2a38'); // le pont, la coque et son liston
    R(g, 34, 44, 28, 3, '#7a848a'); // le socle
    const spin = s * s * 1.6;
    rotor(g, 38, 45, 40, 20, t, spin);
    for (let c = 0; c < 20; c++) { // la bande en hélice, qui file à la vitesse du rotor
      const y = 6 + ((c * 1.2 - spin * 36) % 36 + 36) % 36, hh = Math.min(4, 44 - y);
      if (hh > 0) R(g, 38 + c, y, 1, hh, c / 19 < 0.7 ? '#3a6a9a' : '#2a4a6a');
    }
    R(g, 33, 2, 30, 3, '#e6eaec'); R(g, 33, 2, 30, 1, '#ffffff'); R(g, 33, 4, 30, 1, '#9aa4aa'); // le grand plateau du haut
    for (let x = 0; x < 100; x += 6) R(g, x, 42, 1, 4, '#c8ccd0'); R(g, 0, 42, 100, 1, '#e8ecee'); // le garde-corps
    g.restore();
    windLines(g, t, 14, 8, 92, 60 + s * 60);
    gulls(g, s, 1, [180, 20]);
    return;
  }
  if (t >= CUT[1]) { // en mer : trois rotors qui tournent, le vent, la fumée qui s'éclaircit
    const u = t - CUT[1];
    g.drawImage(bands('eq-rot-sea', SKY, 58), 0, 0);
    cloud(g, 150 - u * 4, 14, 30); cloud(g, 60 - u * 4, 30, 22);
    sea(g, t, DAY, 58);
    const sh = worldShip('vraquier_handy'), wy = 92, bx = bowAt(sh, 92 + u * 5, 170);
    if (sh.funnel) smoke(g, bx + sh.funnel[0], wy + sh.funnel[1], t, { n: 8, color: '#5a5e62', alpha: Math.max(0.12, 0.6 - u * 0.25), rise: 4, drift: -6, size: 3 });
    sh.draw(g, bx, wy);
    for (const f of [0.38, 0.6, 0.82]) { const rx = Math.round(bx + sh.x(f)), ry = deckUnder(sh, bx, wy, rx + 2); rotor(g, rx, ry, 20, 5, t, t * 2.4 + f); }
    for (let i = 0; i < 7; i++) R(g, Math.round(bx - sh.len) - 3 - i * 5, wy + (i % 2), 4, 1, 'rgba(255,255,255,0.65)');
    windLines(g, t, 10, 20, 80, 110);
    gulls(g, u, 2, [40, 24], 1);
    return;
  }
  // Au chantier : le vieux vraquier à quai, la grue pose le troisième rotor.
  g.drawImage(bands('eq-rot-yard', SKY, 70), 0, 0);
  cloud(g, 40, 14, 30);
  sea(g, t, DAY, 70, 70, 86);
  const sh = worldShip('vraquier_handy'), wy = 84, bx = bowAt(sh, 92, 170);
  sh.draw(g, bx, wy);
  R(g, 0, 86, W, 26, '#8a8e92'); R(g, 0, 86, W, 1, '#aab0b4'); for (let x = 6; x < W; x += 22) R(g, x, 87, 3, 2, '#3a3e44'); // le quai, ses bollards
  for (const f of [0.6, 0.82]) { const rx = Math.round(bx + sh.x(f)), ry = deckUnder(sh, bx, wy, rx + 2); rotor(g, rx, ry, 20, 5, t, 0); }
  const rx = Math.round(bx + sh.x(0.38)), ry = deckUnder(sh, bx, wy, rx + 2);
  const down = ease(clamp01((t - 0.2) / 1.9)), hy = Math.round(ry - 46 + down * 46); // le rotor qui descend sur son socle
  const tx = Math.min(W - 8, rx + 58); // la grue du quai : le pied en treillis, la cabine, la flèche
  R(g, tx, 7, 5, 80, '#e3b33b'); for (let y = 10; y < 86; y += 5) line(g, tx, y, tx + 4, y + 4, '#b8902a'); R(g, tx - 3, 84, 11, 3, '#8a6a20');
  R(g, tx - 2, 9, 7, 5, '#d8dde0'); R(g, tx - 1, 10, 3, 2, '#2a3344');
  R(g, rx - 30, 4, tx - rx + 36, 3, '#e3b33b'); for (let x = rx - 30; x < tx; x += 6) line(g, x, 4, x + 3, 6, '#b8902a'); // la flèche de la grue
  R(g, rx - 1, 3, 7, 5, '#3a3e44');
  line(g, rx + 2, 8, rx + 2, hy - 23, '#2a2e34'); line(g, rx + 2, hy - 23, rx - 1, hy - 21, '#e07a20'); line(g, rx + 2, hy - 23, rx + 6, hy - 21, '#e07a20');
  rotor(g, rx, hy, 20, 5, t, 0);
  if (down >= 1) for (let i = 0; i < 4; i++) R(g, rx - 2 + i * 3, ry - 1 - (Math.floor(t * 8) + i) % 2, 1, 1, '#ffe08a'); // les étincelles du soudeur
  person(g, rx + 9, ry - 7, '#ff8c1a', { hat: '#ffffff' });
  gulls(g, t, 2, [170, 30]);
}

// ---------- Nanomachines : un essaim d'argent qui referme la coque d'un vieux navire, en mer ----------
function swarm(g, x, y, t, n, spread, seed = 0) { // une masse serrée de grains d'argent sombre qui grouille, quelques éclats
  for (let i = 0; i < n; i++) {
    const a = hash(i, seed) % 628 / 100 + t * (2 + (i % 3)), r = ((hash(i, seed + 1) % 100) / 100) ** 1.6 * spread;
    const c = (Math.floor(t * 8) + i) % 9 === 0 ? '#e8f4f8' : ['#5a646e', '#8a949e', '#aab4bc'][i % 3];
    R(g, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7, 1, 1, c);
  }
}
function paintNanos(g, t) {
  if (t >= CUT[0] && t < CUT[1]) { // la tôle de près (× 2) : la fissure et la rouille, l'essaim passe, la tôle ressort neuve
    const s = t - CUT[0], front = -10 + clamp01((s - 0.3) / 1.8) * 125;
    g.save(); g.scale(2, 2);
    for (let x = 0; x < 100; x++) {
      const fresh = x < front;
      R(g, x, 0, 1, 56, fresh ? '#34495e' : '#2c3e50');
      if (x % 24 === 0) R(g, x, 0, 1, 56, fresh ? '#2a3a4c' : '#1c2a38'); // les joints des tôles
      if (!fresh && hash(x, 7) % 5 === 0) R(g, x, 18 + hash(x, 2) % 8, 1, 10 + hash(x, 3) % 20, 'rgba(150,75,35,0.7)'); // les coulures de rouille
      if (fresh && x % 6 === 0) R(g, x, 6, 1, 1, '#5a7088');
    }
    for (let y = 12; y < 56; y += 14) for (let x = 2; x < 100; x += 4) R(g, x, y, 1, 1, x < front ? '#4a6078' : '#1a2632'); // les rivets
    R(g, 0, 44, 100, 12, '#1f4a5c'); sea(g, t, DAY, 44, 44, 56); // la mer qui lèche le bas
    const crack = []; let cy = 10; // la fissure, en zigzag, de gauche à droite (effacée derrière l'essaim)
    for (let x = 0; x < 100; x++) { if (x >= 10) { cy += (hash(x, 11) % 3) - 1; cy = Math.max(8, Math.min(34, cy)); } crack[x] = cy + 14; }
    for (let x = 10; x < 90; x++) {
      if (x >= front) { R(g, x, crack[x], 1, 2, '#0a1016'); if (hash(x, 13) % 4 === 0) R(g, x, crack[x] + 2, 1, 3 + hash(x, 5) % 4, 'rgba(160,80,30,0.8)'); }
      else if (x > front - 5) R(g, x, crack[x], 1, 2, '#8a949e'); // la couture d'argent, encore fraîche
    }
    const fx = Math.max(0, Math.min(99, Math.round(front))); // l'essaim rampe le long de la fissure : une masse serrée au front, une traîne derrière
    swarm(g, front, crack[fx], t, 140, 5, 1);
    for (let k = 1; k < 4; k++) { const xx = Math.max(0, Math.min(99, fx - k * 5)); swarm(g, xx, crack[xx], t, 12 - k * 3, 3, k + 3); }
    g.restore();
    vignette(g, 'rgba(0,0,0,A)', 0.2);
    return;
  }
  const worn = worldShip('cargo_ancien', { wear: 0.9, dmg: 0.4 });
  if (t >= CUT[1]) { // en mer : une onde scintillante court de la poupe à l'étrave, la coque redevient neuve
    const u = t - CUT[1];
    g.drawImage(bands('eq-nano-sky', SKY, 58), 0, 0);
    cloud(g, 150 - u * 3, 16, 28);
    sea(g, t, DAY, 58);
    const fresh = worldShip('cargo_ancien', { wear: 0, dmg: 0 }), wy = 92, bx = bowAt(fresh, 98 + u * 4, 170);
    const front = Math.round(bx - fresh.len - 4 + clamp01(u / 2.4) * (fresh.len + 8));
    g.save(); g.beginPath(); g.rect(0, 0, front, H); g.clip(); fresh.draw(g, bx, wy); g.restore();
    g.save(); g.beginPath(); g.rect(front, 0, W - front, H); g.clip(); worn.draw(g, bx, wy); g.restore();
    if (front < bx) for (let k = 0; k < 3; k++) swarm(g, front, wy - 3 - k * 3, t, 24, 2, k);
    for (let i = 0; i < 6; i++) R(g, Math.round(bx - fresh.len) - 3 - i * 5, wy + (i % 2), 4, 1, 'rgba(255,255,255,0.6)');
    gulls(g, u, 2, [40, 26], 1);
    return;
  }
  // En mer, gris : le vieux cargo rouillé, un matelot ouvre le bidon d'argent, l'essaim coule le long de la coque.
  g.drawImage(bands('eq-nano-grey', ['#8a98a4', '#9aa6b0', '#aab4bc', '#bac2c8'], 58), 0, 0);
  cloud(g, 50 - t * 3, 18, 34, '#c8ced4'); cloud(g, 160 - t * 3, 28, 26, '#c8ced4');
  sea(g, t, { cols: ['#4a6a7a', '#40606f', '#365464', '#2c4858'], crest: '#b8c8d0' }, 58);
  const wy = 90, bx = bowAt(worn, 104, 176);
  worn.draw(g, bx, wy);
  const cx = Math.round(bx + worn.x(0.74)), cyd = deckUnder(worn, bx, wy, cx);
  const open = clamp01((t - 0.6) / 0.3);
  R(g, cx, cyd - 6, 5, 6, '#c8d0d8'); R(g, cx, cyd - 6, 5, 1, '#ffffff'); R(g, cx + 1, cyd - 4, 3, 1, CYAN_D); // le bidon d'argent
  R(g, cx - 1 + Math.round(open * 4), cyd - 7 - Math.round(open * 2), 5, 1, '#9aa4aa'); // son couvercle
  person(g, cx - 6, cyd - 7, '#ff8c1a', { hat: '#ffffff' });
  if (open > 0) { // l'essaim sort, passe par-dessus le bord et se répand sur la coque
    const p = clamp01((t - 0.9) / 1.6);
    swarm(g, cx + 2, cyd - 8, t, 18, 3, 1);
    for (let k = 0; k < 7; k++) { const sx = Math.min(bx - 6, cx + 2 + (k - 3) * p * 16), sy = deckUnder(worn, bx, wy, Math.round(sx)) + 2 + Math.round(p * 2); if (p > Math.abs(k - 3) * 0.1) swarm(g, sx, sy, t, 24, 2, k + 2); } // il rampe sur le bordé, de part et d'autre
  }
  gulls(g, t, 1, [170, 28]);
  vignette(g, 'rgba(40,50,60,A)', 0.15);
}

// variant : l'identifiant de l'équipement (sim : note 'newgear').
const FILMS = { ia: paintAI, rotors: paintRotors, nanos: paintNanos };
export function paintNewGear(g, t, o) {
  (FILMS[o.variant] || paintRotors)(g, t);
}
