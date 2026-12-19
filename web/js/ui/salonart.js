// Les deux tableaux de la cérémonie du salon naval (ui/salon.js), que peint le fil des scènes d'événements :
//  - paintJury(g, t, o) : le bandeau du jury avant les notes, 200 × JURY_H (56) pixels ; o = { port } ;
//  - paintParade(g, t, o) : les navires du Pavillon d'honneur défilent le long des quais sous les confettis,
//    200 × 112 (la taille des scènes, pixel.js) ; o = { port, ships: jusqu'à trois sceneShipOf(...) } ;
//  - paintFireship(g, t, o) : un brûlot en flammes dans la rade, le défilé annulé (sim/boatshow.js), 200 × 112 ; o = { port }.
// t : secondes depuis l'ouverture ; animations coupées, une seule image à t = 3.
// En attendant leurs dessins, de simples esquisses faites des pièces existantes (ciel, mer, quai, navires des scènes) :
// les remplacer en gardant les signatures.
import { W, H, R, bands, sea, hash, DAY, NIGHT, smoke, flame } from './pixel.js';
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

export function paintFireship(g, t) {
  g.drawImage(bands('salon-brulot', ['#2a2238', '#7a3b3a', '#d0774a'], 72), 0, 0);
  sea(g, t, NIGHT, 72);
  // Une vieille coque en flammes au milieu de la rade, sa fumée noire couvre le ciel de fête.
  R(g, 78, 78, 46, 6, '#1c1a1e'); R(g, 82, 72, 12, 6, '#1c1a1e'); R(g, 104, 70, 4, 8, '#1c1a1e');
  for (let i = 0; i < 5; i++) flame(g, 84 + i * 9, 74, t, 4 + (i % 2), i);
  smoke(g, 100, 64, t, { n: 26, color: '#1e1c22', alpha: 0.75, rise: 18, drift: 8, size: 5, life: 4 });
  R(g, 0, 98, W, H - 98, '#4a4e55'); R(g, 0, 98, W, 1, '#6f757d');
  for (let i = 0; i < W; i += 3) R(g, i, 95, 2, 4, '#2c2a30');
  for (let x = 4; x < W; x += 9) R(g, x, 90 + (hash(x, 4) % 2), 4, 3, '#5a5560'); // les fanions tombés
}
