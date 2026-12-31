// Les étiquettes d'un contrat et de sa cargaison (fiche d'un navire, onglets Contrats et Négoce) : ce qui change son prix, votre
// vertu ou votre lien avec le chargeur, et d'où vient un contrat réservé.
import * as eco from '../sim/economy.js';
import { IMAGE_PAY, imageFactor, RESERVE_BONUS, trustedK, trustedNext } from '../sim/clients.js';
import { VIRTUE_SOURCES, virtueCap } from '../sim/core.js';
import { aidVirtue } from '../sim/dark.js';
import { greenVirtueK, winterPayK } from '../sim/home.js';
import { NAVY, navyDone, navyName, navyOp } from '../sim/navy.js';
import { aidRefund, contractK, farePay, PERKS } from '../sim/perks.js';
import { PROSPECT } from '../sim/prospect.js';
import { reefName } from '../sim/reefs.js';
import { isEmbargoed } from '../sim/shady.js';
import { CLIENTS } from '../data/clients.js';
import { dirtyGood, isCleanGood, OIL_GOODS, USEFUL_GOODS } from '../data/goods.js';
import { TRIDENT } from '../data/trident.js';
import { councilGain } from '../sim/trident/mandate.js';
import { date, h, numMax1, pctOf, tips, tonnes } from './dom.js';
import { sign, signBad } from './tile.js';

export function reservedTip(c) {
  const until = date(c.reservedUntil, true);
  if (c.family) return `Contrat familial : votre port d'attache vous le garde jusqu'au ${until}, sans exigence de confiance.`;
  if (c.prospect) return `Piste de vos commerciaux : gardée pour ce navire jusqu'au ${until}, avec un fret ${Math.round((1 - PROSPECT.pay) * 100)} % moins payé (on est venu le chercher).`;
  return `Votre chargeur fidèle vous le propose en priorité jusqu'au ${until}, avec un fret ${Math.round(RESERVE_BONUS * 100)} % plus élevé.`;
}
// Une cargaison promise à la marine (sim/navy.js) : à quoi elle sert, où en sont les autres.
export function navyTip(state, company) {
  const op = navyOp(state, company.id);
  return op ? `Opération de la marine (${navyName(op)}), cargaisons arrivées : ${navyDone(op)} sur ${op.cargoes.length}. Toutes à livrer avant le ${date(op.until, true)} : ${NAVY.order} points de cap moral à la dernière.` : null;
}

// Un contrat du Conseil maritime (la parole de Grace, sim/trident/mandate.js) : son fret, et ce que l'arrivée à l'heure ajoute.
export const councilTag = (c) => (c.sealed ? null : h('span.tag.good', { title: `Le Conseil maritime vous le garde jusqu'au ${date(c.reservedUntil, true)}, sans exigence de confiance. Un seul à la fois.` }, `payé ${pctOf(TRIDENT.council.pay - 1)} de plus`));
export function councilSigns(company, c) {
  const g = councilGain(company, USEFUL_GOODS.includes(c.good) ? VIRTUE_SOURCES.useful * greenVirtueK(company, c) : 0, c.sealed), up = (v) => `+${numMax1(v)}`;
  return [g.trust >= 0.05 ? sign('🤝', up(g.trust), 'Livré à l\'heure : cette confiance en plus.') : null, g.virtue >= 0.05 ? sign('💚', up(g.virtue), 'Livré à l\'heure : cette vertu en plus.') : null];
}

// Livrée à l'heure, cette cargaison fait monter la vertu (sim/game.js deliverContract).
const usefulCargo = (c) => USEFUL_GOODS.includes(c.good) || (c.golden && isCleanGood(c.good));
// La vertu d'un contrat (ou du pétrole en négoce), en signe : 💚 ▲ elle monte, 💔 ▼ elle baisse (choix du propriétaire, 2026-12-29 ; « a green
// broken heart », 2026-12-23) ; la phrase au survol. null pour les autres cargaisons.
export const virtueSign = (c) => (OIL_GOODS.includes(c.good) ? signBad('💔', '▼', 'Pétrole : votre vertu baisse un peu.', virtueTip(c))
  : usefulCargo(c) ? sign('💚', '▲', 'Marchandise utile : votre vertu monte un peu.', virtueTip(c)) : null);
// Cargaison polluante : une étiquette, avec la vertu que coûte le pétrole (« polluting » et « your virtue drops a little » = une seule).
export function dirtyTag(c) {
  if (!dirtyGood(c.good)) return null;
  const oil = OIL_GOODS.includes(c.good), spill = 'En cas de naufrage ou d\'échouement, risque de marée noire (coût de nettoyage, couvert par l\'assurance si le navire est en état).';
  return h('span.tag.warn', { title: oil ? tips([spill, virtueTip(c)]) : spill }, oil ? '☣ polluant · 💔 ▼' : '☣ polluant');
}
const imageTip = (c) => (CLIENTS[c.client]?.image ? `${CLIENTS[c.client].name} soigne son image : son fret suit votre vertu, de −${Math.round(IMAGE_PAY.down * 100)} % à vertu 0 à +${Math.round(IMAGE_PAY.up * 100)} % à vertu 100. Compris dans le prix affiché, fixé à la signature.` : null);
// Au survol de cette ligne : pourquoi la marchandise change la vertu, et le chargeur soucieux de son image.
function virtueTip(c) {
  const why = OIL_GOODS.includes(c.good) ? 'Pétrole : chaque départ chargé coûte un peu de vertu (l\'image d\'un transporteur de pétrole).'
    : c.golden && isCleanGood(c.good) ? 'Offre rare sur une marchandise ni fossile ni polluante : livrée à l\'heure, elle rapporte aussi de la vertu.'
      : 'Marchandise utile (céréales, café et cacao, fruits et viandes, bois, vaccins) : livrée à l\'heure, elle rapporte aussi un peu de vertu.';
  return [why, imageTip(c)].filter(Boolean).join(' ');
}
// Chargeur soucieux de son image : son fret suit votre vertu, déjà compris dans le prix. Rien quand la ligne de la vertu le dit
// déjà au survol : une seule marque 💚 par contrat (revue débutants, 2026-11-30).
export function imageTag(company, c) {
  if (!CLIENTS[c.client]?.image || OIL_GOODS.includes(c.good) || usefulCargo(c)) return null;
  const d = Math.round((imageFactor(company, c.client) - 1) * 100);
  return h('span.tag', { class: d > 0 ? 'good' : d < 0 ? 'warn' : '', title: imageTip(c) }, d ? `💚 image ${d > 0 ? '+' : '−'}${Math.abs(d)} %` : '💚 image');
}

// Premier choix (port d'attache) : la marchandise phare achetée chez soi se revend plus cher, partout.
export function gradeTag(G, k) {
  return h('span.tag.home-tag.pk-grade', { title: `Premier choix (${G.name}) : acheté chez vous, le producteur vous garde le meilleur. Revendu ${Math.round(k * 100)} % plus cher, au marché comme aux appels d'offres (compris dans les estimations).` }, `${G.icon} premier choix +${Math.round(k * 100)} %`);
}

// Ville verte (port d'attache) : marchandise utile depuis ou vers chez soi, plus de vertu à la livraison.
export function greenTag(company, c) {
  const k = USEFUL_GOODS.includes(c.good) ? greenVirtueK(company, c) : 1;
  return k > 1 ? h('span.tag.home-tag.pk-green', { title: `Ville verte : une marchandise utile livrée à l'heure depuis ou vers chez vous rapporte ${k} fois plus de vertu.` }, `🌿 vertu × ${k}`) : null;
}

// Records « Réglé comme une horloge », « Le coup de l'année » et « Tout l'avenir à bord » (sim/perks.js) : contrat mieux
// payé (compris dans le prix affiché). Haut fait « Main tendue » : une aide d'urgence payée au prix plein.
export function honourPayTag(state, company, c) {
  const k = contractK(state, company.id, c);
  if (aidRefund(state, company.id, c)) return h('span.tag.good', { title: 'Haut fait « Main tendue » : cette aide d\'urgence vous est payée au prix plein de son voyage. Compris dans le prix affiché, fixé à la signature.' }, '❤️ prix plein');
  if (k === 1) return null;
  return h('span.tag.good', { title: `Avantage de vos records : « Réglé comme une horloge », chaque contrat +${pctOf(PERKS.contracts)} ; « Le coup de l'année », les affaires en or +${pctOf(PERKS.golden)} ; « Tout l'avenir à bord », les contrats d'avenir +${pctOf(PERKS.future)}. Compris dans le prix affiché, fixé à la signature.` }, `🏆 record +${Math.round((k - 1) * 100)} %`);
}
// Une aide d'urgence (sim/dark.js charityContract) : d'où vient la marchandise, qui ne paie pas, et ce qu'on y gagne (« it should be
// explained », le propriétaire, 2026-12-30).
export function aidLine(state, company, c) {
  if (!c.charity) return null;
  const v = numMax1(aidVirtue(state, company, c)), unpaid = !(farePay(state, company.id, c) > 0), cap = virtueCap(company);
  return h('div.card-sub', [
    c.charity.granary ? `❤ ${c.charity.name} : aide d'urgence, payée à prix coûtant partiel. Vertu 💚 +${v} si elle arrive à l'heure.`
      : [h('span', c.charity.reef ? `❤ De jeunes coraux pour replanter un récif (${reefName(c.charity.reef)}), prêts à partir.` : '❤ L\'aide est déjà réunie, prête à partir.'), ' ',
        unpaid ? h('span', 'L\'association ne paie pas le voyage.') : null, ' ',
        h('span', c.charity.reef ? `Vertu 💚 +${v} si le chargement arrive à l'heure.` : `Vertu 💚 +${v} si elle arrive à l'heure.`)],
    cap < 100 ? ` Plafond de votre vertu : ${cap}.` : null,
  ].flat());
}
// L'aide qui part d'un pays sous embargo, ou qui y va : permise, donc ni tampon ni amende (choix du propriétaire, 2026-12-30). Dit sur
// le contrat, puisque la carte montre le pays sous embargo.
export const aidEmbargoSign = (c) => (c.charity && (isEmbargoed(c.from) || isEmbargoed(c.to)) ? sign('⚖', 'embargo : aide permise', 'Pays sous embargo, mais l\'aide d\'urgence y est permise.', 'Ni tampon sur le navire, ni amende.') : null);
// Transporteur de confiance (sim/clients.js) : dès 60 de réputation, chaque chargeur paie un peu plus (compris dans le prix affiché).
export function trustedTag(company, c) {
  const k = trustedK(company, c);
  if (k === 1) return null;
  const next = trustedNext(company.reputation);
  return h('span.tag.good', { title: next ? `Transporteur de confiance : votre réputation vous vaut ${pctOf(k - 1)} de plus chez chaque chargeur, ${pctOf(next[1])} à ${next[0]}. Compris dans le prix affiché, fixé à la signature.`
    : `Transporteur de confiance : votre réputation vous vaut ${pctOf(k - 1)} de plus chez chaque chargeur. Compris dans le prix affiché, fixé à la signature.` }, `🤝 confiance +${Math.round((k - 1) * 100)} %`);
}
// Prime de grand volume (eco.GIANT) : cargaison qu'un seul géant prend d'un coup, déjà comprise dans le prix affiché.
export function giantTag(c) {
  if (!c.giantPay) return null;
  const k = Math.round((eco.GIANT.prime - 1) * 100);
  return h('span.tag.good', { title: `Cargaison géante (plus de ${tonnes(eco.GIANT.cargo)}) : un seul très grand navire la prend d'un coup, et le chargeur paie ${k} % de plus pour ne pas la partager entre deux navires. Compris dans le prix affiché.` }, `grand volume +${k} %`);
}
// Port d'hiver : contrat depuis ou vers un port d'hiver mieux payé (déjà compris dans le prix affiché).
export function winterTag(company, c) {
  const k = winterPayK(company, c);
  if (k === 1) return null;
  return h('span.tag.good', { title: `Avantage d'un port d'hiver : les contrats depuis ou vers un port d'hiver vous paient ${Math.round((winterPayK(company, { ...c, ice: false }) - 1) * 100)} % de plus${c.ice ? ', sans cumul avec la prime de fin de saison (la plus forte des deux)' : ''}. Compris dans le prix affiché, fixé à la signature.` }, `❄ port d'hiver +${Math.round((k - 1) * 100)} %`);
}
