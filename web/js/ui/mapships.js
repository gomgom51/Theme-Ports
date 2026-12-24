// Navires de la carte : ce qui vaut pour les trois vues (de profil, trois quarts, du dessus), à part leur dessin : leur taille,
// leur grossissement avec le zoom, leur allure (paceOf) et leur fumée (sootOf, smokePlan). Les dessins : ui/mapheading.js. À quai,
// plus de navire : une étiquette au bout du nom du port (map.js, drawTag).
import { SHIP_TYPES } from '../data/ships.js';
import { slowShare } from '../sim/core.js';
import { ageYears } from '../sim/economy.js';
import { inspectionThreshold } from '../sim/incidents.js';
import { lostKnots } from '../sim/defects.js';
import { uiScale } from './scale.js';

export const INK = '#1c2a33'; // l'encre des contours

// Taille des navires et des noms de ports sur la carte pour un écran de 1920 × 1080 (×1,5 et
// 13 px, choix du propriétaire) ; sur un écran plus grand, tout grandit avec l'interface (uiScale :
// ×1,33 en 2560 × 1440, réglable dans le menu ☰). ui : facteur des autres textes de la carte.
const MAP_SHIPS = 1.5, CITY_PX = 13;
export function mapSize() {
  const ui = uiScale();
  return { ship: MAP_SHIPS * ui, city: Math.round(CITY_PX * ui), ui };
}

// Les navires grandissent quand on zoome (choix du propriétaire, 2026-11-30) : ×1, ×2 puis ×3, repeints
// à chaque pas avec plus de détails (les points gardent leur taille), moins vite que la carte (la racine du zoom arrondie) :
// ×1 jusqu'à 2,25 fois le zoom de la vue du monde, ×2 jusqu'à 6,25 fois, ×SHIP_ZOOM_MAX au-delà.
const SHIP_ZOOM_MAX = 3;
export function shipZoom(scale, minScale) {
  const r = Math.max(1, scale / (minScale || scale));
  return Math.min(SHIP_ZOOM_MAX, Math.round(Math.sqrt(r)));
}

// Allure d'un navire en mer, pour son sillage : 'eco' dès que l'allure économique rapporte de la vertu (slowShare, le
// bonus montré sous le curseur), 'full' au haut du curseur (sa vitesse maximale, arrondie au demi-nœud), 'service' entre
// les deux. Relative au navire : un porte-conteneurs en vitesse économique ne paraît pas plus pressé qu'un caboteur à
// plein régime.
export function paceOf(typeId, speed) {
  const T = SHIP_TYPES[typeId];
  if (!T || !speed) return 'service';
  return speed >= T.maxSpeed - 0.3 ? 'full' : slowShare(speed, T.speed) > 0 ? 'eco' : 'service';
}

// Suie d'un navire (choix du propriétaire, 2026-12-04 : « les vieux navires et les navires abîmés doivent se sentir ») :
// 0 net ; 1 vieux (l'âge où les inspecteurs deviennent plus exigeants) ou usé (sous le seuil d'inspection) ; 2 avarié
// (les avaries des machines lui coûtent au moins SOOT_KNOTS nœuds : carnet d'avaries, sim/defects.js). La fumée noire
// prévient.
const SOOT_KNOTS = 1;
export function sootOf(state, ship) {
  const age = ageYears(state, ship) || 0, c = ship.condition ?? 100;
  if (lostKnots(ship) >= SOOT_KNOTS) return 2;
  return inspectionThreshold(age) > inspectionThreshold(0) || c < inspectionThreshold(age) ? 1 : 0;
}

// Fumée d'un navire en mer : noire et visible à toute distance s'il est vieux ou usé (la fumée noire dit l'âge, guide
// de style), grise et fournie à plein régime, grise et légère de près en allure de service, aucune en allure
// économique. n bouffées, teinte rgb, opacité a, taille big, portée reach (pixels de base) ; null : pas de fumée.
export function smokePlan(pace, soot, near) {
  if (soot) return { n: (pace === 'full' ? 7 : 6) + (soot > 1 ? 1 : 0), rgb: soot > 1 ? '20,21,24' : '44,47,51', a: soot > 1 ? 1 : 0.9, big: soot > 1 ? 2.4 : 1.9, reach: pace === 'full' ? 15 : 13 };
  if (pace === 'full') return { n: 5, rgb: '150,160,165', a: 0.85, big: 1.45, reach: 10 };
  if (pace === 'service' && near) return { n: 3, rgb: '150,160,165', a: 0.7, big: 1, reach: 7 };
  return null;
}

// Gros pixels : la taille d'un bloc, de 2 à 3 pixels d'écran selon la taille des navires (size), pas au-delà.
export const chunkPx = (size) => (size >= 1.25 ? 3 : 2);
