// Les chantiers comme des marques (choix du propriétaire, 2026-12-12 : « pensons marketing ») : chaque chantier porte un
// nom de société inventé qui contient sa ville (le navire y est livré), un sceau à sa couleur (le même que dans sa
// salle, showroompx.js) et un slogan qui dit sa spécialité (sim/actions.js YARDS). Noms vérifiés : aucun n'est celui
// d'un vrai chantier.
import { YARDS } from '../sim/actions.js';
import { HOME } from '../sim/home.js';
import { BUILD_OPTIONS } from '../data/tech.js';
import { portName } from '../sim/core.js';
import { pctOf } from '../sim/format.js';
import { h } from './dom.js';
import { sealColor } from './showroompx.js';

const BRANDS = {
  shanghai: 'Shanghai Yunhai Shipbuilding',
  busan: 'Busan Gorae Heavy Industries',
  yokohama: 'Yokohama Tsuru Zosen',
  singapour: 'Singapore Lion Marine',
  dubai: 'Dubai Dhow & Steel',
  rotterdam: 'Rotterdam Oranjewerf',
  ras_laffan: 'Ras Laffan Gas Yards',
  haifa: 'Haifa Carmel Shipyards',
  gdansk: 'Gdańsk Bursztyn Yard',
};
// Le slogan de l'option offerte (la phrase dit l'option, l'icône la montre).
const FREE_LINE = {
  cales: 'Des cales plus grandes, offertes.',
  eco: 'Le moteur économique, offert.',
  moteur: '+1 nœud offert.',
  tirant: 'Faible tirant d\'eau, offert.',
};

export const yardBrand = (yard) => BRANDS[yard] || portName(yard);

// La spécialité d'un chantier : { icon, line } (null pour un chantier sans spécialité). info = la ligne de yardsFor
// (home : chantier national de la compagnie).
export function yardPerk(yard, info = null) {
  const Y = YARDS[yard];
  if (Y?.free) return { icon: BUILD_OPTIONS[Y.free].icon, line: Y.fullTank ? `${FREE_LINE[Y.free]} Soutes pleines à la livraison.` : FREE_LINE[Y.free] };
  if (Y?.soonerTypes) return { icon: '⏰', line: `Gaziers et géants livrés ${pctOf(Y.sooner)} plus tôt.` };
  if (Y?.wear) return { icon: '🛡', line: `Construit pour durer : ${pctOf(1 - Y.wear)} d'usure en moins, toute sa vie.` };
  if (info?.home) return { icon: '🏗', line: 'Votre chantier national.' };
  return null;
}
const homeLine = () => `Chantier national : livré plus tôt, ${Math.round(HOME.yardWarranty / 365)} ans de garantie.`;

// Bouton d'un chantier dans l'onglet Neuf : l'icône de sa spécialité, la marque, le délai.
export function yardChip(yard, info, days, active, onclick) {
  const perk = yardPerk(yard, info);
  return h('button.chip.yard-chip', { class: active ? 'active' : '', onclick, title: [perk?.line, info.home ? homeLine() : null].filter(Boolean).join(' ') || null },
    [perk ? h('span.yard-chip-ico', perk.icon) : null, h('span', { 'data-no-tr': '' }, yardBrand(yard)), h('span.muted', ` · ${days} j`)]);
}

// La plaque du chantier choisi, au-dessus des navires : sceau, marque, ville et délai, slogan en grand.
export function yardPlaque(yard, info, days) {
  const perk = yardPerk(yard, info);
  return h('div.yard-plaque', { style: `--seal: ${sealColor(yard) || 'var(--teal)'}` }, [
    h('span.yard-seal', perk?.icon || '🏗'),
    h('div.yard-plaque-txt', [
      h('div.yard-brand', { 'data-no-tr': '' }, yardBrand(yard)),
      h('div.yard-where', `Chantier naval de ${portName(yard)} · livraison en ${days} jours`),
      perk ? h('div.yard-slogan', perk.line) : null,
      info.home ? h('div.yard-where', `🏗 ${homeLine()}`) : null,
    ]),
  ]);
}

// L'étiquette du chantier en haut à droite des fenêtres de commande (commande, commande annulée) : marque et spécialité, ou la ligne donnée
// (une commande annulée a son délai et ses options à elle).
export function yardRibbon(yard, info = null, line = null) {
  const perk = line ? { icon: '🏗', line } : yardPerk(yard, info);
  return h('div.yard-ribbon', { style: `--seal: ${sealColor(yard) || 'var(--teal)'}` }, [
    h('b', { 'data-no-tr': '' }, yardBrand(yard)),
    perk ? h('span', [h('span.yard-chip-ico', perk.icon), ' ', perk.line]) : null,
  ]);
}
