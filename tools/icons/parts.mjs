// Images des trois parties du navire, en tête des colonnes du carnet d'avaries (Coque, Machines, Pont et sécurité) :
// le même navire en pixel fin sur le papier quadrillé du carnet, la partie en couleur, le reste en fantôme, dans un
// cadre de laiton en largeur (choix du propriétaire, 2026-12-19 : « B », plus long pour que le navire ne soit pas
// tassé). Le papier les distingue des images d'équipement (scènes à bord) ; pas d'extincteur (Atelier de bord) ni de
// grue (trait du navire). Grille de 44 × 24, cadre de 2 : 48 × 28 unités, 96 × 56 px d'écran à 2560 × 1440.
// Écrit web/img/parties/{coque,machines,pont}.svg : node tools/icons/parts.mjs
import fs from 'fs';
import path from 'path';
import { Grid, P } from './equipment.mjs';

const W = 44, H = 24;
const PAPIER = ['#f1e7cf', '#e2d5b4'];
const FANT = ['#c3c8c4', '#a5aeab']; // le navire en fantôme : aplat, liseré
const BOUEE = '#e8682a';
const CALE = ['#3d6070', '#6d93a3'];
const MOTEUR = ['#5d7a6a', '#8fb09e'];

// Chaque partie se peint sur son calque, en couleur (on) ou en fantôme.
function coque(o, on) {
  o.poly([[1, 12], [41, 12], [43, 10], [43, 12.5], [40, 20], [4, 20], [1, 15]], on ? P.navy : FANT[0]);
  o.poly([[2.2, 16.5], [41.6, 16.5], [40, 20], [4, 20], [2.2, 17.5]], on ? P.hull : FANT[0]);
  if (!on) return;
  o.rect(1, 12, 40, 1, P.navy3).rect(41, 11, 2, 1, P.navy3);
  [10, 20, 30].forEach((x) => o.rect(x, 13, 1, 3, P.navy2));
  for (let x = 4; x < 40; x += 4) o.px(x, 14, P.navy3);
  o.rect(6, 17, 22, 1, P.hull3).rect(3, 19, 37, 1, P.hull2);
}
function pont(o, on) {
  // Château et passerelle, canot sur ses bossoirs, panneaux de cale, bouée à l'avant.
  o.rect(3, 4, 9, 8, on ? P.white : FANT[0]).rect(2, 4, 11, 1, on ? P.white2 : FANT[0]);
  [4, 6, 8, 10].forEach((x) => o.rect(x, 6, 1, 1, on ? P.win : FANT[1]).rect(x, 9, 1, 1, on ? P.win : FANT[1]));
  o.poly([[13, 6], [18, 6], [17.4, 8.4], [13.6, 8.4]], on ? BOUEE : FANT[0]);
  o.rect(13, 5, 1, 1, on ? P.steel2 : FANT[0]).rect(17, 5, 1, 1, on ? P.steel2 : FANT[0]);
  [15, 21, 27, 33].forEach((x) => o.rect(x, 9, 5, 3, on ? CALE[0] : FANT[0]).rect(x, 9, 5, 1, on ? CALE[1] : FANT[0]));
  o.rect(38, 8, 3, 3, on ? BOUEE : FANT[0]).px(39, 9, on ? PAPIER[0] : FANT[1]);
}
function cheminee(o, on) { o.rect(6, 1, 3, 3, on ? P.red : FANT[0]).rect(6, 1, 3, 1, on ? P.red2 : FANT[0]); }

function navire(lit) {
  const g = new Grid(W, H, 2);
  // Papier quadrillé du carnet.
  g.rect(0, 0, W, H, PAPIER[0]);
  for (let i = 2; i < W; i += 5) g.rect(i, 0, 1, H, PAPIER[1]);
  for (let j = 2; j < H; j += 5) g.rect(0, j, W, 1, PAPIER[1]);
  const fantome = new Grid(W, H);
  coque(fantome, false); pont(fantome, false); cheminee(fantome, false);
  g.put(fantome, FANT[1]);
  const on = new Grid(W, H);
  if (lit === 'coque') coque(on, true);
  if (lit === 'pont') pont(on, true);
  if (lit === 'machines') {
    // Coupe de la salle des machines à l'arrière, sous le château ; la cheminée et l'hélice en couleur.
    cheminee(on, true);
    on.rect(3, 12, 13, 7, '#2b2622').rect(0, 15, 1, 6, P.bronze).rect(1, 17, 2, 1, P.steel2);
  }
  g.put(on);
  if (lit === 'machines') {
    g.rect(5, 14, 8, 4, MOTEUR[0]).rect(5, 14, 8, 1, MOTEUR[1]).rect(11, 14, 2, 4, '#45604f');
    [5, 7, 9, 11].forEach((x) => g.px(x, 13, P.steel3));
    g.px(14, 15, P.amber).px(14, 16, P.amber).px(0, 15, P.bronze3);
    g.px(7, 0, '#7a7a7a').px(9, 0, '#9a9a9a');
  }
  // Ligne d'eau en pointillé.
  for (let x = 0; x < W; x += 3) g.px(x, 21, '#9ab3c2');
  return g;
}

export const PARTS_SVG = { coque: navire('coque').svg(), machines: navire('machines').svg(), pont: navire('pont').svg() };

if (process.argv[1] && path.resolve(process.argv[1]) === new URL(import.meta.url).pathname) {
  const out = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../web/img/parties');
  fs.mkdirSync(out, { recursive: true });
  for (const [k, s] of Object.entries(PARTS_SVG)) fs.writeFileSync(path.join(out, `${k}.svg`), s);
  console.log(`${Object.keys(PARTS_SVG).length} images dans web/img/parties/`);
}
