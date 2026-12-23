// Encres de la carte, de jour et en mode sombre (carte de nuit) : tout ce qui est écrit ou tracé par-dessus le fond (ports,
// noms, zones, prévisions, contrats du navire à quai). mapInk() rend le jeu du moment ; le fond des styles peints a ses
// couleurs dans ui/tilechart.js, ui/tilepixel.js et ui/maptiles.js.
import { darkMode } from './darkmode.js';

const DAY = {
  // fond classique (et secours sous les tuiles pas encore peintes)
  seaTop: '#c2d9e4', seaBottom: '#b5cfdc', land: '#efe5c9', coast: '#7c8986', border: '#b29c74',
  grid: 'rgba(30,58,85,0.08)', equator: 'rgba(30,58,85,0.18)',
  near: 'rgba(255,255,255,0.3)', limit: 'rgba(44,92,120,0.34)', // eaux nationales et leur limite
  ocean: 'rgba(30,58,85,0.5)', // noms des mers de la carte classique
  // ports : pastille, anneau, nom et son liseré, port choisi
  dot: '#fbf8f1', ring: '#1c2a33', ink: '#1c2a33', halo: 'rgba(251,248,241,0.92)', portHl: '#0f6f76',
  zoneName: '#ffe3d6', zoneNameHalo: 'rgba(30,8,16,0.85)', // piraterie : le nom de la zone, clair sur l'eau noire
  // L'eau noire (ui/mapzones.js) : le cœur, la limite (et pendant une vague de piraterie) et la fin du fondu (r, g, b), opacité ;
  // crêtes et creux de la houle.
  pirates: { deep: [40, 15, 27], edge: [98, 17, 27], surge: [142, 12, 24], far: [58, 24, 48], a: 0.86, crest: '#e8705a', crestA: 0.8, trough: '#06030a', troughA: 0.75 },
  // récifs (ui/mapreefs.js) : l'eau du lagon, le filet de lumière, les coraux ; grey et dead : l'eau et les coraux d'un récif blanchi
  reefs: { far: [150, 222, 214], sand: [206, 240, 220], mid: [82, 205, 200], deep: [30, 160, 178], a: 0.93, net: '#f4fff6', netA: 0.5, shade: [10, 88, 104], glow: false,
    corals: [[255, 111, 107], [255, 154, 69], [176, 111, 220], [255, 210, 87], [240, 87, 155], [88, 201, 138]], surf: [255, 255, 255], beach: [246, 228, 178], palm: [[70, 140, 82], [128, 188, 96]], grey: [146, 157, 162], dead: [186, 189, 186], name: '#f2fffb', halo: 'rgba(5,66,78,0.88)' },
  oil: '25,25,28', oilRim: null, // marée noire
  track: '28,42,51', trackHalo: '251,248,241', // trajet prévu d'une tempête
  preview: 'rgba(15,111,118,0.95)', wreck: 'rgba(70,52,38,0.75)', // route survolée (Appareiller) ; épave
  veil: 'rgba(226,236,238,0.55)', offer: '#5d6c76', offerBest: '#14243a', offerHalo: 'rgba(251,248,241,0.8)', // contrats du navire à quai
  wave: '30,70,100', crest: 0.7, pen: '30,70,100', shipGlow: null, // petites vagues ; vagues à la plume (ui/mappen.js)
};
const NIGHT = {
  seaTop: '#123049', seaBottom: '#0d2135', land: '#2a3c53', coast: 'rgba(150,200,214,0.75)', border: 'rgba(190,210,224,0.2)',
  grid: 'rgba(150,200,220,0.055)', equator: 'rgba(150,200,220,0.13)', near: 'rgba(86,170,196,0.07)', limit: 'rgba(140,205,222,0.2)', ocean: 'rgba(150,200,218,0.62)',
  dot: '#fff4d8', ring: '#14243a', ink: '#f7f1e2', halo: 'rgba(9,18,32,0.88)', portHl: '#7fe0dc',
  zoneName: '#ffe3d6', zoneNameHalo: 'rgba(30,8,16,0.85)',
  pirates: { deep: [58, 10, 20], edge: [176, 36, 38], surge: [226, 40, 38], far: [120, 24, 40], a: 0.84, crest: '#ff7d66', crestA: 0.7, trough: '#06030a', troughA: 0.7 },
  reefs: { far: [16, 86, 104], sand: [44, 168, 166], mid: [18, 122, 136], deep: [9, 74, 100], a: 0.9, net: '#8ff5e4', netA: 0.42, shade: [2, 24, 40], glow: true,
    corals: [[255, 111, 125], [255, 157, 82], [185, 139, 255], [255, 224, 122], [255, 107, 181], [93, 240, 180]], surf: [190, 236, 236], beach: [196, 182, 146], palm: [[34, 92, 74], [74, 146, 98]], grey: [70, 80, 88], dead: [128, 134, 136], name: '#d9fff6', halo: 'rgba(2,22,32,0.9)' },
  oil: '4,5,8', oilRim: 'rgba(176,160,206,0.5)',
  track: '236,240,244', trackHalo: '6,14,26', preview: 'rgba(110,226,218,0.95)', wreck: 'rgba(214,190,160,0.8)',
  veil: 'rgba(6,14,26,0.55)', offer: '#8fa6b8', offerBest: '#f3ead2', offerHalo: 'rgba(6,16,30,0.75)',
  wave: '4,10,20', crest: 0.3, pen: '150,205,225', shipGlow: '150,214,240',
};
export const mapInk = () => (darkMode() ? NIGHT : DAY);
export const nightInk = NIGHT; // même en plein jour : ce qui passe sur l'eau noire des pirates, et ce qui se dessine dans la nuit à l'heure réelle
