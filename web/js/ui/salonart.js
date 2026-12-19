// Les tableaux de la cérémonie du salon naval (ui/salon.js), que peint le fil des scènes d'événements :
//  - paintJury(g, t, o) : le bandeau du jury avant les notes, 200 × JURY_H (56) pixels ; o = { port } ;
//  - paintParade(g, t, o) : les navires du Pavillon d'honneur défilent le long des quais sous les confettis,
//    200 × 112 (la taille des scènes, pixel.js) ; o = { port, ships: jusqu'à trois sceneShipOf(...) } ;
//  - paintStuck(g, t, o) : un brûlot barre la passe, les navires du Pavillon d'honneur restent à quai (sim/boatshow.js),
//    200 × 112 ; o = { port, ships } comme paintParade.
// t : secondes depuis l'ouverture ; animations coupées, une seule image à t = 3.
// En attendant leurs dessins, de simples esquisses faites des pièces existantes (ciel, mer, quai, navires des scènes) :
// les remplacer en gardant les signatures.
import { W, H, R, bands, sea, hash, DAY, smoke, flame } from './pixel.js';
import { sceneShip } from './sceneship.js';

export const JURY_H = 56;
const PENNANTS = ['#c8352e', '#f2c230', '#2a5fa8', '#f7f3ea', '#2f8a57'];

export function paintJury(g, t) {
  g.drawImage(bands('salon-jury', ['#86b9d2', '#d4e9f0'], 34), 0, 0);
  sea(g, t, DAY, 34, 34, 46);
  R(g, 0, 46, W, JURY_H - 46, '#5b6068'); R(g, 0, 46, W, 1, '#8a9099');
  // La tribune du jury : une estrade sous un auvent rayé, et la foule qui s'agite.
  for (let x = 0; x < W; x += 3) R(g, x, 49 + (hash(x, 3) % 2) - (Math.floor(t * 3 + x) % 7 === 0 ? 1 : 0), 2, 3, PENNANTS[hash(x, 5) % PENNANTS.length]);
  R(g, 70, 30, 60, 16, '#e8e1cf'); for (let x = 70; x < 130; x += 8) R(g, x, 24, 4, 6, '#1e3a55');
  R(g, 70, 24, 60, 1, '#1e3a55');
  for (let x = 4; x < W; x += 9) R(g, x, 5 + Math.round(Math.sin(x / 22) * 2), 4, 4, PENNANTS[(x / 9) % PENNANTS.length | 0]);
}

// Les navires de la parade, réduits pour tenir à trois dans le cadre.
function fleet(o) {
  if (o.built) return o.built;
  o.built = (o.ships || []).slice(0, 3).map((s) => {
    const sh = sceneShip({}, 'box', { ship: s });
    return sh.len > 58 ? sceneShip({}, 'box', { ship: s, far: 58 / sh.len }) : sh;
  });
  return o.built;
}
export function paintParade(g, t, o) {
  g.drawImage(bands('salon-parade', ['#7fb3cf', '#d7ecf2'], 70), 0, 0);
  sea(g, t, DAY, 70);
  const ships = fleet(o), wy = 88, gap = 10;
  const line = ships.reduce((a, s) => a + s.len + gap, 0);
  const lead = ((t * 9 + 100) % (W + line + 20)) - 10; // le premier navire entre déjà au milieu
  let x = lead;
  for (const sh of ships) { sh.draw(g, Math.round(x), wy); x -= sh.len + gap; }
  // Le quai et la foule, devant.
  R(g, 0, 98, W, H - 98, '#5b6068'); R(g, 0, 98, W, 1, '#8a9099');
  for (let i = 0; i < W; i += 3) R(g, i, 94 - (Math.floor(t * 4 + i) % 5 === 0 ? 1 : 0), 2, 5, PENNANTS[hash(i, 9) % PENNANTS.length]);
  // Les confettis.
  for (let i = 0; i < 70; i++) {
    const k = hash(i, 17), sp = 10 + (k % 14);
    const y = ((k >>> 4) % H + t * sp) % (H + 4) - 2, x2 = ((k >>> 9) % W + Math.sin(t * 2 + i) * 3 + W) % W;
    R(g, x2, y, 1 + (k % 2), 1, PENNANTS[i % PENNANTS.length]);
  }
}

// Pas de parade : un brûlot barre la passe, les navires du Pavillon d'honneur restent à quai, la fête retombe.
export function paintStuck(g, t, o) {
  g.drawImage(bands('salon-bloque', ['#9fb4c2', '#dfe7ea'], 70), 0, 0);
  sea(g, t, DAY, 70);
  // Les navires des vainqueurs, amarrés, qui ne bougent plus que sur la houle.
  let x = 6;
  for (const [i, sh] of fleet(o).entries()) { sh.draw(g, Math.round(x + sh.len), 88 + (Math.sin(t * 1.3 + i) > 0.6 ? 1 : 0)); x += sh.len + 8; }
  // La passe, entre deux jetées : un petit bateau de bois y brûle, sa fumée grise monte.
  R(g, 140, 80, 34, 4, '#7d7a72'); R(g, 188, 80, W - 188, 4, '#7d7a72'); R(g, 140, 80, 34, 1, '#a19d93'); R(g, 188, 80, W - 188, 1, '#a19d93');
  R(g, 175, 80, 12, 3, '#4a3426'); R(g, 178, 77, 2, 3, '#4a3426');
  for (let i = 0; i < 3; i++) flame(g, 176 + i * 4, 78, t, 3, i);
  smoke(g, 181, 72, t, { n: 18, color: '#8d8f94', alpha: 0.7, rise: 22, drift: -6, size: 4, life: 4 });
  // Le quai, la foule qui attend, quelques confettis tombés.
  R(g, 0, 98, W, H - 98, '#5b6068'); R(g, 0, 98, W, 1, '#8a9099');
  for (let i = 0; i < W; i += 3) R(g, i, 94, 2, 5, PENNANTS[hash(i, 9) % PENNANTS.length]);
  for (let i = 0; i < 40; i++) { const k = hash(i, 23); R(g, k % W, 100 + ((k >>> 8) % (H - 101)), 1, 1, PENNANTS[i % PENNANTS.length]); }
}
