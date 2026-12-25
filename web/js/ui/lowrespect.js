// La mauvaise réputation au négoce, à l'écran (sim/lowrespect.js, choix du propriétaire 2026-12-24) : ce que les acheteurs
// honnêtes paient en moins, dit sur la tuile d'achat, dans la fenêtre d'achat, sur la carte de la cargaison et au Bureau
// (règle n° 1), avec les deux sorties : remonter sa réputation, ou gagner des étoiles d'argent chez les gangs, dont les
// sociétés-écrans signent alors les papiers (l'explication voulue par le propriétaire).
import { h, money, num, numMax1 } from './dom.js';
import { risk } from './tile.js';
import { LOW_RESPECT, honestTrade, lowRespect, respectCut } from '../sim/lowrespect.js';

const cutPct = (k) => `${numMax1(k * 100)} %`;
export const RESPECT_TIP = `Négoce : sous ${LOW_RESPECT.from} de réputation ★, les acheteurs honnêtes paient ${numMax1(LOW_RESPECT.perPoint * 1000)} % de moins par tranche de 10 points manquants. Rien à perdre sur les contrats, ni quand on achète ou vend dans un port sous embargo. Dans l'ombre, les gangs prêtent leurs sociétés-écrans : elles signent les papiers, et l'acheteur lit un autre nom que le vôtre. Chaque étoile d'argent compte ainsi pour ${LOW_RESPECT.perStar} points de réputation, dans tous les ports.`;

// En une raison, sur la tuile d'achat.
export function respectReason(company, from, to) {
  const k = respectCut(company, from, to);
  return k ? risk('★', `Réputation ${num(lowRespect(company).rep)} : vos acheteurs paient ${cutPct(k)} de moins`, RESPECT_TIP) : null;
}
// Ce que valent déjà les étoiles d'argent ; sans étoile, la réputation à retrouver.
const starsText = (L) => (L.stars > 1 ? `Les sociétés-écrans des gangs signent pour vous : ${L.stars} étoiles d'argent, ${L.worth} points de réputation de plus.`
  : L.stars ? `La société-écran d'un gang signe pour vous : 1 étoile d'argent, ${L.worth} points de réputation de plus.`
    : `À partir de ${LOW_RESPECT.from}, plus rien à perdre.`);
// Sur la fiche d'un gang : ce que ses sociétés-écrans valent partout ailleurs.
export const frontsText = (lv) => `Ses sociétés-écrans signent vos ventes honnêtes, dans tous les ports : ${lv * LOW_RESPECT.perStar} points de réputation de plus.`;
// En une ligne : fenêtre d'achat, carte de la cargaison, en mer, bilan du négoce. to null : n'importe quel port honnête ; lost :
// la somme, si elle est connue ; counted : les prix affichés à côté en tiennent déjà compte.
export function respectLine(company, from, to, { lost = 0, counted = true } = {}) {
  const L = honestTrade(from, to) ? lowRespect(company) : null, k = L?.k;
  if (!L) return null;
  if (!k) return h('div.card-sub.respect-line', { title: RESPECT_TIP }, [h('span.tag.good', `★ réputation ${num(L.rep)}`), ' ', h('span', 'Les sociétés-écrans des gangs signent pour vous : vos acheteurs paient le plein prix.')]);
  return h('div.card-sub.respect-line', { title: RESPECT_TIP }, [h('span.tag.warn', `★ réputation ${num(L.rep)}`), ' ',
    h('span', lost ? `Vos acheteurs paient ${cutPct(k)} de moins (${money(-lost)}).` : `Vos acheteurs paient ${cutPct(k)} de moins.`),
    ...(counted ? [' ', h('span', 'Déjà compté.')] : []), ' ', h('span', starsText(L))]);
}
// Au Bureau (note ★), sous LOW_RESPECT.from : la perte du jour, ou les étoiles d'argent qui l'effacent.
export function respectSummary(company) {
  const L = lowRespect(company);
  if (!L) return null;
  return h('p.small', { class: L.k ? 'warn-text' : '', title: RESPECT_TIP }, [
    h('span', L.k ? `Négoce honnête : vos acheteurs paient ${cutPct(L.k)} de moins.` : 'Négoce honnête : votre réputation ne vous coûte rien.'), ' ', h('span', starsText(L))]);
}
// La perte du jour en deux mots (« Comprendre les trois notes »).
export const respectNow = (company) => { const L = lowRespect(company); return L?.k ? `Pour vous : −${cutPct(L.k)}.` : 'Pour vous : rien à perdre.'; };
// Sur la page de la flotte fantôme : à quoi servent aussi les étoiles d'argent.
export function starsLine(company) {
  const L = lowRespect(company);
  return h('p.small', { title: RESPECT_TIP }, [
    h('span', `Dans tous les ports : les sociétés-écrans des gangs signent vos ventes honnêtes, et chaque étoile d'argent compte pour ${LOW_RESPECT.perStar} points de réputation aux yeux de vos acheteurs.`),
    ...(L ? [' ', h('span', L.k ? `Ils vous paient encore ${cutPct(L.k)} de moins (réputation ${num(L.rep)}, étoiles ${L.stars}).` : `Vos ${L.stars} étoiles suffisent : ils vous paient le plein prix.`)] : [])]);
}
