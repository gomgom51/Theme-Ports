// Les résumés courts (choix du propriétaire, 2026-12-22 : « Just focusing on the important parts. really good. we need more of
// that in the game », puis « Add all five ») : une ligne par chose qui a compté, le signe, la phrase, le chiffre. Les mêmes
// lignes servent aux lettres (ui/letter.js), au haut des résultats du Bureau (monthRecap) et au haut du journal de bord d'un
// navire (shipRecap). Les faits viennent de sim/letter.js et de sim/periods.js.
import { GOODS } from '../data/goods.js';
import { dateOf } from '../sim/util.js';
import { shipYear } from '../sim/periods.js';
import { defectName } from '../sim/defects.js';
import { roadPct } from '../sim/victory.js';
import { h, money, pct, pctOf, date, plural } from './dom.js';
import { pathName } from './advisors.js';
import { openLogbook } from './logbook.js';

const D = 24;
export const MONTH = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
const COST = {
  rachats: ['🚩', 'Un rachat ou des investisseurs', 'Grosse dépense : un rachat ou des investisseurs'], reparations: ['🔧', 'Réparations, plus que d\'habitude', 'Grosse dépense : les réparations'],
  sinistres: ['⚠️', 'Amendes et dégâts', 'Grosse dépense : les amendes et les dégâts'], interets: ['🏦', 'Les intérêts de la banque pèsent', 'Grosse dépense : les intérêts de la banque'],
  siege: ['💼', 'Les frais de grande flotte pèsent', 'Grosse dépense : les frais de grande flotte'], actionnaires: ['💼', 'La part de vos actionnaires', 'Grosse dépense : la part de vos actionnaires'],
  entrepot: ['📦', 'L\'entrepôt coûte cher', 'Grosse dépense : l\'entrepôt'], ports: ['⚓', 'Ports et canaux, plus que d\'habitude', 'Grosse dépense : les ports et les canaux'],
};
const TRUST_IS = 'La confiance : peut-on compter sur vous ? Elle ouvre les contrats et baisse le prix du crédit.', VIRTUE_IS = 'La vertu : votre nom dans la presse. Certains chargeurs paient mieux un nom propre.';
const signed = (n) => `${n >= 0 ? '+' : '−'}${Math.abs(n)}`;
const tone = (n) => (n > 0 ? 'pos' : n < 0 ? 'neg' : '');
export const letterRow = (icon, text, sub, val, cls, title) => h('div.letter-row', { title: title || null }, [h('span.letter-icon', { 'aria-hidden': 'true' }, icon), h('span.letter-what', [h('b', text), sub ? h('span', sub) : null]), val ? h('b.letter-val', { class: cls || null }, val) : null]);
export const deliveries = (n) => (n === 0 ? 'aucune livraison' : plural(n, '1 livraison', `${n} livraisons`));
// Des morceaux séparés par des virgules, chacun dans son nœud (traduisibles un par un).
const listed = (parts) => parts.filter(Boolean).flatMap((p, i) => (i ? [', ', h('span', p)] : [h('span', p)]));
const note = (f, delta) => [String(f.now), ' ', delta ? h('small', `(${signed(f.delta)})`) : null];
const placed = (now, was) => (was == null ? 'Votre place au classement' : now < was ? 'Vous montez au classement' : now > was ? 'Vous reculez au classement' : 'Vous gardez votre place au classement');

// La vertu du trimestre : sa cause, et ce qu'elle a ajouté (ou coûté) au fret des chargeurs qui la regardent (sim/clients.js
// imageFactor), en dollars (choix du propriétaire 2026-12-24 : une note connue en mots, jamais sentie).
const virtueSub = (f) => {
  const pay = Math.abs(f.pay || 0) < 1000 ? null : f.pay > 0 ? `elle vous a rapporté ${money(f.pay)} de fret` : `elle vous a coûté ${money(-f.pay)} de fret`;
  return f.delta || pay ? listed([f.delta ? f.why : null, pay]) : null;
};
// Une ligne par fait (sim/letter.js) ; span : 'month', 'quarter', 'year', ou 'office' (le mois dernier, relu au Bureau).
export function factRow(f, span = 'month') {
  const before = span === 'year' ? (m) => `contre ${m} l'année d'avant` : (m) => `contre ${m} le trimestre d'avant`;
  if (f.k === 'confidence') return letterRow('🤝', f.delta > 0 ? 'La confiance monte' : 'La confiance baisse', f.why, note(f, true), tone(f.delta), TRUST_IS);
  if (f.k === 'virtue') return letterRow('💚', f.delta > 0 ? 'La vertu monte' : 'La vertu baisse', f.why, note(f, true), tone(f.delta), VIRTUE_IS);
  if (f.k === 'trustQ') return letterRow('🤝', f.delta > 0 ? 'La confiance monte' : f.delta < 0 ? 'La confiance baisse' : 'La confiance ne bouge pas', f.late && f.delta <= 0 ? plural(f.late, '1 livraison en retard', `${f.late} livraisons en retard`) : f.onTime && f.delta >= 0 ? plural(f.onTime, '1 livraison à l\'heure', `${f.onTime} livraisons à l'heure`) : null, note(f, f.delta), tone(f.delta), TRUST_IS);
  if (f.k === 'virtueQ') return letterRow('💚', f.delta > 0 ? 'La vertu monte' : f.delta < 0 ? 'La vertu baisse' : 'La vertu ne bouge pas', virtueSub(f), note(f, f.delta), tone(f.delta), VIRTUE_IS);
  if (f.k === 'rank') return letterRow(f.now < f.was ? '📈' : '📉', placed(f.now, f.was), null, `${f.was} → ${f.now}`, f.now < f.was ? 'pos' : 'neg');
  if (f.k === 'place') return letterRow(f.was != null && f.now > f.was ? '📉' : '📈', placed(f.now, f.was), null, f.was != null && f.was !== f.now ? `${f.was} → ${f.now}` : `${f.now} / ${f.of}`, f.was == null ? '' : tone(f.was - f.now), 'Selon la valeur de chaque compagnie.');
  if (f.k === 'due' && span === 'office') return letterRow('💰', 'Livré, pas encore encaissé', 'compté le mois suivant', `+${money(f.amount)}`, 'pos');
  if (f.k === 'due') return letterRow('💰', 'Paiements à encaisser', 'dans Flotte', `+${money(f.amount)}`, 'pos', 'Livré, mais pas encore encaissé : le résultat du mois ne le compte pas.');
  if (f.k === 'owed') return letterRow('⏳', 'Facture encore à venir', `le client paie vers le ${date(f.due, true)}`, `+${money(f.amount)}`, 'pos', 'Livré, mais le client paie plus tard : le résultat ne le compte pas encore.');
  if (f.k === 'bought') return letterRow('📦', 'Marchandises encore à vendre', 'comptées au prix payé', money(f.amount), '', 'Ce que vous avez acheté de plus que vendu, dans vos cales ou à l\'entrepôt. L\'argent est sorti de la caisse, mais ce n\'est pas une perte : le résultat ne bouge qu\'à la vente, de votre marge.');
  if (f.k === 'tax') return letterRow('🏛', 'Impôts du mois', null, `−${money(f.amount)}`, '', f.how);
  if (f.k === 'best') return letterRow('🚢', `Meilleur navire : ${f.name}`, f.goods.length ? listed(f.goods.map((g) => GOODS[g].name)) : f.runs ? plural(f.runs, '1 voyage', `${f.runs} voyages`) : null, money(f.amount, true), 'pos', 'Ce qu\'il a rapporté, toutes ses dépenses payées, la marchandise à bord comptée à son prix d\'achat.');
  if (f.k === 'big') return letterRow(COST[f.book][0], COST[f.book][2], f.ship ? `surtout le ${f.ship}` : f.was ? before(money(f.was)) : null, `−${money(f.amount)}`, 'neg', 'En plus du carburant, des équipages, de l\'entretien et des impôts.');
  if (f.k === 'goal' && f.path === 'riche') return letterRow('🏆', `Votre victoire : ${pathName(f.path)}`, f.was != null && f.was !== f.at ? `place ${f.was} il y a trois mois` : null, `${f.at} / ${f.of}`, f.was == null ? '' : tone(f.was - f.at));
  if (f.k === 'goal') { const now = pct(roadPct(f.at)), was = f.was == null ? null : pct(roadPct(f.was)); return letterRow('🏆', `Votre victoire : ${pathName(f.path)}`, was && was !== now ? `${was} il y a trois mois` : null, now, was && was !== now ? tone(f.at - f.was) : ''); }
  const [icon, text] = COST[f.book];
  return letterRow(icon, text, null, `−${money(f.amount)}`, 'neg');
}

// Bureau → Argent : le dernier mois en mots, au-dessus des comptes.
export function monthRecap(company) {
  const L = company.lastLetter;
  if (!L?.facts.length) return null;
  return h('div.card.recap', h('div.card-main', [h('div.card-title', `Ce qui a compté en ${MONTH[L.month].toLowerCase()}`), h('div.letter-rows', L.facts.map((f) => factRow(f, 'office')))]));
}

// Onglet Navire : ce qu'il a gagné cette année, ce qui l'a freiné, et les avaries graves à réparer.
const FREE = { days: 15, held: 5, cost: 100000, empty: 0.4, wait: 0.15 }; // trop tôt pour juger ; à partir de quoi un frein se dit
/** La période que raconte la carte (sim/periods.js ; bought : depuis l'achat), ou null quand il est trop tôt. */
export function recapPeriod(state, ship) {
  const Y = shipYear(state, state.companies[ship.owner], ship);
  return Y?.n && (state.t - Y.from) / D >= FREE.days ? Y : null;
}
export function shipRecap(app, ship) {
  const { state } = app, Y = recapPeriod(state, ship);
  if (!Y) return null;
  const days = (state.t - Y.from) / D;
  const miles = Y.laden + Y.empty, held = Math.round(Y.held / 24), wait = Math.round(Y.wait / 24), cost = Y.fix + Y.harm, from = dateOf(Y.from);
  const drag = held >= FREE.held || cost >= FREE.cost ? letterRow('🔧', held >= FREE.held ? `${held} jours immobilisé` : 'Réparations et dégâts', held >= FREE.held ? 'chantier, inspection ou détention' : null, cost >= 1000 ? `−${money(cost)}` : null, 'neg', 'À droite : ce que ses réparations, ses amendes et ses dégâts ont coûté.')
    : miles && Y.empty / miles >= FREE.empty ? letterRow('🌊', `À vide sur ${pctOf(Y.empty / miles)} de ses milles`, 'cherchez-lui un chargement pour le retour')
      : wait >= FREE.wait * days ? letterRow('⏳', `${wait} jours sans ordres`, 'à quai, à vous attendre') : null;
  const grave = (ship.defects || []).filter((e) => e.s === 1);
  return h('div.card.recap', h('div.card-main', [
    h('div.card-title', Y.bought ? 'Depuis l\'achat' : from.getUTCFullYear() === dateOf(state.t).getUTCFullYear() && !from.getUTCMonth() ? 'Cette année' : `Depuis le ${date(Y.from, true)}`),
    h('div.letter-rows', [
      letterRow('💰', Y.r >= 0 ? 'Gagné, toutes dépenses payées' : 'Perdu, toutes dépenses payées', listed([plural(Y.n, '1 voyage', `${Y.n} voyages`), miles ? `chargé sur ${pctOf(Y.laden / miles)} de ses milles` : null]), money(Y.r, true), tone(Y.r), 'La marchandise encore à bord compte à son prix d\'achat.'),
      drag,
    ]),
    grave.length ? h('p.letter-tip', [h('span', `À réparer : ${grave.map(defectName).join(', ')}.`), ' ', h('button.btn.small', { onclick: () => openLogbook(app, ship) }, 'Voir les avaries')]) : null,
  ]));
}
