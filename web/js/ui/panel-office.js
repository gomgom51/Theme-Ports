// Panneau Bureau : la pièce, l'argent (prêts, comptes, assurance), la compagnie (réputation, identité), les chargeurs.
import * as eco from '../sim/economy.js';
import * as act from '../sim/actions.js';
import { clientDemand, clientDown, clientRel, clientState, imageFactor, LOYAL, relationOf, RESERVE_LOYALTY } from '../sim/clients.js';
import {
  assetWorth, BANK, BOOK_LABELS, bookNow, bookTotal, cargoLoans, creditLimit, creditRoom, creditShare, fleetValue, imageValue, interestRate, netWorth,
  portName, repLimit, SHADOW_LENDER, shadowRateAt, shadowStar, shipsOf, standing, trustCap, virtueCap,
} from '../sim/core.js';
import { pctOf } from '../sim/format.js';
import { embargoedPort, greenTaxCut, HOME, homeKind, setLender, taxDateText, taxDue, taxRate } from '../sim/home.js';
import { honoursHeld, IMAGE, recordsHeld } from '../sim/honours.js';
import { fleetPremium, PLAN_IDS, planOf, PLANS } from '../sim/insurance.js';
import { periodOf } from '../sim/periods.js';
import { creditBonus, loanCut, PERKS } from '../sim/perks.js';
import { BLACKLIST } from '../sim/shadow.js';
import { netCash } from '../sim/takeover.js';
import { CLIENTS } from '../data/clients.js';
import { GOODS } from '../data/goods.js';
import { MUSIC_LOW, OFFICE_TIERS, shownTier } from '../data/offices.js';
import { FLAGS } from '../data/ports.js';
import { bar, date, fold, h, money, num, num1, pct, tips } from './dom.js';
import { isOpen, openGate } from './firstgame.js';
import { flagEl } from './flags.js';
import { fleetHint } from './fleetcost.js';
import { artKey } from './futureships.js';
import { homeBonusBox, wonBonusBox } from './homebonus.js';
import { jukeboxDialog } from './jukebox.js';
import { respectSummary } from './lowrespect.js';
import { onOfficeArt } from './officepx.js';
import { officeRoom } from './officeroom.js';
import { pactTab } from './pact.js';
import { badge, kv } from './panel-kit.js';
import { clientLine, loyaltyDots } from './payment.js';
import { partnerInfo } from './plots.js';
import { monthRecap } from './recap.js';
import { repQuote, reputationGuide, trustEffects, trustReportBox, virtueEffects } from './reputation.js';
import { warArt, warEnter, warRoomBackdrop, warRoomTab, warTarget } from './warroom.js';
import { warTridents } from './wartridents.js';

// ---------- Bureau ----------
// Le bureau s'embellit avec la valeur nette ; il est le fond du panneau, derrière tous les onglets
// (officeroom.js). La maquette est celle du plus beau navire.
// Une image d'une pièce vient d'arriver (pièce, emblème, trophées) : on repeint.
const redrawOffice = (app) => onOfficeArt(() => { if (app.ui.panel?.type === 'office') app.refresh(); });
function officeBackdrop(app) {
  const { state } = app;
  const c = app.company();
  const worth = assetWorth(state, c.id); // le bureau suit les actifs (pas l'image)
  const tier = shownTier(c, worth), low = worth < MUSIC_LOW, N = OFFICE_TIERS.length;
  const best = shipsOf(state, c.id).sort((a, b) => eco.shipValue(state, b) - eco.shipValue(state, a))[0];
  const model = best ? { typeId: artKey(best.type, best.gen, best.opts, best.look, best.paint), color: c.color, logo: c.logo, name: best.name } : null; // clé de dessin (futureships.js)
  const next = OFFICE_TIERS[tier + 1];
  const plate = {
    name: OFFICE_TIERS[tier].name,
    level: `Niveau ${low ? 0 : tier + 1}/${N}`,
    fill: low ? worth / MUSIC_LOW : next ? (worth - OFFICE_TIERS[tier].min) / (next.min - OFFICE_TIERS[tier].min) : null,
    title: low ? `Niveau 0/${N} · la compagnie perd de l'argent : retour au cagibi jusqu'à ${money(MUSIC_LOW)} de valeur nette, vous en êtes à ${money(worth)}`
      : next ? `Niveau ${tier + 1}/${N} · prochain bureau à ${money(next.min)} de valeur nette hors distinctions, vous en êtes à ${money(worth)}` : `Niveau ${N}/${N} : le sommet !`,
  };
  redrawOffice(app);
  warArt(tier, !!c.blacklisted, warTridents(state, c.id)); // la pièce du QG, chargée d'avance : le sas s'ouvre dessus sans attendre
  return officeRoom(
    app,
    { tier, shadow: !!c.blacklisted, watch: !!c.pact?.watch, color: c.color, logo: c.logo, model, held: { record: recordsHeld(state, c.id), evil: recordsHeld(state, c.id, 'evil'), deed: Object.keys(c.hon?.deeds || {}) } },
    plate,
    { on: !!app.audio.juke, open: () => jukeboxDialog(app) },
  );
}

// La pièce du QG stratégique : la matière suit le niveau du bureau, la nuit la liste noire ; sur l'écran de la table, vos
// unités et celles des concurrents à leurs couleurs.
function warBackdrop(app) {
  const { state } = app, c = app.company();
  const tier = shownTier(c, assetWorth(state, c.id)); // comme le bureau
  redrawOffice(app);
  return warRoomBackdrop({ tier, shadow: !!c.blacklisted, tridents: warTridents(state, c.id), state, ctx: app.ctx, me: c.id, target: warTarget(app)?.id });
}

// Formule d'assurance de la compagnie : une vraie décision, prime contre protection (Bureau → Argent). La formule et son
// prix en une ligne ; les trois formules dessous, repliées.
function insuranceSection(app) {
  const { state } = app;
  const c = app.company();
  const ships = shipsOf(state, c.id), now = planOf(c);
  const box = h('div');
  box.append(h('p.hint', `Quelle que soit la formule, l'assureur ne paie rien pour un navire parti avec moins de 40 % d'état. Les primes sont prélevées chaque jour.`));
  for (const id of PLAN_IDS) {
    const P = PLANS[id], cur = (c.insurance || 'complete') === id;
    const prem = fleetPremium(state, c, ships, id);
    box.append(h('div.card', { class: cur ? 'owned' : '' }, [
      h('div.card-main', [
        h('div.card-title', [P.name, cur ? h('span.tag.good', 'votre formule') : null]),
        h('div.card-sub', P.blurb),
        h('div.card-sub.muted', P.rate ? `${String(P.rate * 100).replace('.', ',')} % de la valeur des navires par an : ${money(prem)} par an pour votre flotte actuelle.` : 'Aucune prime.'),
      ]),
      h('div.card-side', cur ? [] : [h('button.btn.small', { onclick: () => { c.insurance = id; app.refresh(); } }, 'Choisir')]),
    ]));
  }
  return h('div.insurance', fold('assurance', [h('span', 'Assurance :'), ' ', h('b', now.name), now.rate ? h('span.fold-sub', ` · ${money(fleetPremium(state, c, ships, c.insurance || 'complete'))} par an`) : null], box));
}

export function officePanel(app, _id, tab) {
  const c = app.company();
  // Première partie : le pacte et le QG stratégique arrivent quand ils servent (ui/firstgame.js) ; un bouton qui y mène
  // (la pastille du pacte, la page 🚩) les ouvre pour de bon.
  if (tab === 'actionnaires') openGate(app, 'pact');
  if (tab === 'concurrents') openGate(app, 'war');
  // Le QG stratégique a sa pièce à lui : la grande table vue d'en haut (ui/warroom.js), les papiers posés dessus.
  const war = tab === 'concurrents';
  const room = war ? warBackdrop(app) : officeBackdrop(app);
  return {
    title: 'Bureau', subtitle: c.name, nameSub: true, color: c.color, badge: [c.logo, c.color],
    top: room.top || null, mount: room.mount, room: true, table: war, enterTab: war ? (...a) => warEnter(app, ...a) : null,
    tabs: [
      ['finances', 'Argent', () => moneyTab(app)],
      // Le pacte des actionnaires (sim/pact.js, choix du propriétaire 2026-12-19) : limites, promesse, réunion de fin juin.
      isOpen(app, 'pact') ? ['actionnaires', 'Actionnaires', () => pactTab(app)] : null,
      ['compagnie', 'Réputation', () => reputationTab(app)],
      // Les coups contre un concurrent (choix du propriétaire, 2026-12-10 ; le nom, 2026-12-20 : « QG stratégique », « War
      // room » en anglais). Racheter ou briser se fait sur la page 🚩.
      isOpen(app, 'war') ? ['concurrents', 'QG stratégique', () => warRoomTab(app)] : null,
    ].filter(Boolean),
    tab,
  };
}

// Les chargeurs, sur la page Réputation : leur note du moment, votre fidélité, leurs exigences, leurs rancunes. Les
// premiers en vue, les autres repliés, comme ceux des concurrents.
const SHIPPERS_SHOWN = 5;
function shippers(app) {
  const { state } = app;
  const c = app.company();
  // D'abord ceux avec qui il s'est passé quelque chose (livraisons, incidents, brouille), puis les autres.
  const known = (r) => (r.deliveries || r.incidents || r.grudgeUntil > state.t ? 1 : 0);
  const rows = Object.keys(CLIENTS).map((id) => ({ id, r: relationOf(c, id), rel: clientRel(state, id) }))
    .sort((a, b) => (known(b.r) - known(a.r)) || (b.r.loyalty - a.r.loyalty) || (b.r.deliveries - a.r.deliveries) || (b.rel - a.rel));
  const row = ({ id, r }) => {
    const C = CLIENTS[id], need = clientDemand(state, id), cs = clientState(state, id);
    const goods = C.goods.map((g) => GOODS[g].icon).join(' ');
    const tags = [
      clientDown(state, id) ? h('span.tag.bad', `en redressement jusqu'au ${date(cs.downUntil, true)}`) : null,
      r.grudgeUntil > state.t ? h('span.tag.bad', `vous boude jusqu'au ${date(r.grudgeUntil, true)}`) : null,
      need && standing(c).confidence < need && r.loyalty < LOYAL ? h('span.tag.warn', `exige une confiance de ${need}`) : null,
      cs.named ? h('span.tag', { title: 'Nombre de fois où une compagnie l\'a dénoncé publiquement.' }, `dénoncé ×${cs.named}`) : null,
      CLIENTS[id].image ? h('span.tag', { class: imageFactor(c, id) > 1 ? 'good' : imageFactor(c, id) < 1 ? 'warn' : '', title: 'Soigne son image : son fret suit votre vertu (−6 % à vertu 0, +12 % à vertu 100).' }, `💚 soigne son image : fret ${imageFactor(c, id) >= 1 ? '+' : '−'}${Math.abs(Math.round((imageFactor(c, id) - 1) * 100))} %`) : null,
    ];
    return h('div.row.client-row', [
      h('span.grow', [clientLine(state, c, id), partnerInfo(app, id), h('div.small.muted', [`${goods} · `, r.deliveries > 1 ? `${r.deliveries} livraisons pour lui` : r.deliveries === 1 ? '1 livraison pour lui' : 'jamais travaillé ensemble', ...tags.filter(Boolean).flatMap((t) => [' ', t])])]),
    ]);
  };
  const mine = rows.filter((x) => known(x.r)), others = [...mine.splice(SHIPPERS_SHOWN), ...rows.filter((x) => !known(x.r))];
  return [
    h('h3.shippers-head', 'Qui vous fait confiance'),
    h('p.hint', { title: `Les livraisons à l'heure et sans avarie rendent un chargeur fidèle : moins de litiges et de retards de paiement, et à partir de ${RESERVE_LOYALTY}/10 il vous propose en priorité une partie de ses contrats. Les meilleurs payeurs exigent une bonne confiance, sauf de leurs partenaires fidèles (${LOYAL}/10). Un chargeur qui vous paie mal, vous pouvez le dénoncer… ou rester discret.` },
      `Livrez à l'heure et sans avarie : un chargeur fidèle paie sans litige et vous réserve des contrats dès ${RESERVE_LOYALTY}/10.`),
    mine.length ? h('div.list.compact', mine.map(row)) : h('p.muted', 'Aucun chargeur servi pour l\'instant.'),
    others.length ? fold('chargeurs-autres', `Les autres chargeurs (${others.length})`, () => h('div.list.compact', others.map(row))) : null,
    rivalShippers(app),
  ].filter(Boolean);
}

// Les chargeurs fidèles de chaque concurrent (idée du propriétaire : voir qui a bâti beaucoup de confiance).
function rivalShippers(app) {
  const { state } = app, me = app.ui.activeCompany;
  const rivals = state.companies.filter((x) => x.id !== me && !x.bankrupt && !x.absorbed);
  if (!rivals.length) return null;
  return h('div.rival-shippers', [
    fold('chargeurs-rivaux', 'Les chargeurs fidèles de vos concurrents', () => h('div.list.compact', rivals.map((co) => {
      const loyal = Object.keys(CLIENTS).map((id) => ({ id, l: relationOf(co, id).loyalty })).filter((x) => x.l >= 2).sort((a, b) => b.l - a.l);
      return h('div.row.rival-shippers-row', [
        badge(co, 26),
        h('span.grow', [
          h('b', co.name), h('span.muted.small', loyal.length > 1 ? ` · ${loyal.length} chargeurs fidèles` : loyal.length ? ' · 1 chargeur fidèle' : ' · aucun chargeur fidèle pour l\'instant'),
          loyal.length ? h('div.rs-list', loyal.map(({ id, l }) => h('span.rs-chip', { class: l >= LOYAL ? 'partner' : null }, [h('span', CLIENTS[id].name), loyaltyDots(l)]))) : null,
        ]),
      ]);
    }))),
  ]);
}

// L'impôt du 1er qui vient (sim/home.js taxDue, le calcul même du prélèvement), sur la page Argent. En couleur
// d'alerte s'il dépasse la trésorerie ; la règle au survol.
function taxLine(state, c) {
  const T = taxDue(state, c), when = taxDateText(state);
  const rule = `Le 1er de chaque mois, l'impôt prend ${pctOf(T.rate)} du bénéfice du mois écoulé (les comptes plus bas, sans les rachats de compagnies ; les achats et ventes de navires n'y sont pas). Un mois en perte ne paie rien, et sa perte se déduit des bénéfices suivants. Une marchandise pas encore vendue compte à son prix d'achat : l'impôt ne prend que sur votre marge, le mois de la vente.`;
  const text = T.tax > 0
    ? (T.used ? `Impôts du ${when} : environ ${money(T.tax)}, ${pctOf(T.rate)} du bénéfice de ce mois (${money(T.result)}) moins ${money(T.used)} de pertes reportées.` : `Impôts du ${when} : environ ${money(T.tax)}, ${pctOf(T.rate)} du bénéfice de ce mois (${money(T.result)}).`)
    : T.result > 0 ? `Pas d'impôt le ${when} pour l'instant : ${money(T.used)} de pertes reportées couvrent le bénéfice de ce mois.`
      : T.carryAfter > 0 ? `Pas d'impôt le ${when} pour l'instant : mois en perte. ${money(T.carryAfter)} de pertes à déduire des prochains bénéfices.`
        : `Pas d'impôt le ${when} pour l'instant : pas de bénéfice ce mois-ci.`;
  return h(T.tax > Math.max(0, c.cash) ? 'p.hint.warn-text' : 'p.hint', { title: rule }, [h('span', '🏛'), ' ', h('span', text)]);
}

// Pays sous embargo : la banque (chère) ou le prêteur de l'ombre, contre quelques colis discrets.
function lenderCard(app, c) {
  const { state } = app;
  if (!embargoedPort(c.homePort)) return null;
  const L = c.lender, bank = FLAGS[c.flag].rate, rate = shadowRateAt(shadowStar(c)); // le taux de l'ombre à votre étoile
  return h('div.card.lender-card', [h('div.card-main', [
    h('div.card-title', L ? '💀 Prêteur de l\'ombre' : '🏦 Banque de votre pays'),
    h('div.card-sub', { title: `Pays sous embargo : la banque prête à ${num1(bank * 100)} % de base. Un prêteur de l'ombre prête de ${num1(shadowRateAt(1) * 100)} % (✮1) à ${num1(shadowRateAt(4) * 100)} % (✮4) selon vos étoiles auprès du gang de votre ville, sans regarder la confiance, tant que vous lui livrez ${SHADOW_LENDER.quota} colis discrets tous les ${Math.round(SHADOW_LENDER.days / 30)} mois ; sinon, le taux de la banque jusqu'à ce que vous rattrapiez le quota.` },
      `Banque à ${num1(bank * 100)} % · prêteur de l'ombre à ${num1(rate * 100)} % contre ${SHADOW_LENDER.quota} colis discrets tous les ${Math.round(SHADOW_LENDER.days / 30)} mois.`),
    L ? h('div.card-sub', [h('span', 'Colis livrés :'), ' ', h('b', `${L.done} / ${SHADOW_LENDER.quota}`), ' ', h('span', `avant le ${date(L.due, true)}`), ' · ', h('span', { class: L.good ? 'pos' : 'neg' }, L.good ? `taux de ${num1(rate * 100)} %` : `quota manqué : taux de la banque, ${num1(bank * 100)} %`)]) : null,
    L ? h('div.card-sub.muted', { title: 'Les colis se trouvent dans les ports louches (onglet Offres discrètes du navire) : la douane peut les trouver, et ils coûtent de la vertu.' }, 'Colis dans les ports louches · risque de douane, coûte de la vertu.') : null,
  ]), h('div.card-side', [h('button.btn.small', { onclick: () => app.act(() => setLender(state, c, !L)) }, L ? 'Revenir à la banque' : 'Passer au prêteur')])]);
}

// Quand la dette serait remboursée au rythme du mois dernier (au survol du taux).
function repayPace(c) {
  const profit = bookTotal(c.lastMonth), months = profit > 0 ? Math.ceil(c.debt / profit) : null;
  return months == null ? 'Au rythme du mois dernier, vos bénéfices ne suffisent pas encore à le rembourser.'
    : months > 120 ? `Au rythme du mois dernier (${money(profit)} de bénéfice), il faudrait plus de dix ans pour le rembourser.`
      : `Au rythme du mois dernier (${money(profit)} de bénéfice), il serait remboursé en ${months} mois environ.`;
}

// Bureau → Argent (choix du propriétaire, 2026-12-22 : Finances et Résultats en une page) : ce qui a compté le mois dernier,
// quatre chiffres (le reste au survol), l'impôt qui vient, emprunter, rembourser, l'assurance en une ligne, puis les comptes.
// Les paiements à encaisser sont dans la Flotte ; ce que rapporte chaque navire aussi (Gains et revente).
function moneyTab(app) {
  const { state } = app;
  const c = app.company();
  const limit = creditLimit(state, c), room = creditRoom(state, c), rate = interestRate(c);
  const loans = cargoLoans(state, c.id), net = netCash(state, c), n = honoursHeld(state, c);
  // La part de la flotte que prête la banque : celle du pacte des actionnaires, du prêteur de l'ombre ou de la banque de
  // l'ombre de la liste noire (sim/core.js creditShare).
  const share = pctOf(creditShare(state, c)), who = c.blacklisted ? 'la banque de l\'ombre de la liste noire, qui ignore le pacte des actionnaires' : c.lender ? 'le prêteur de l\'ombre, qui ignore le pacte des actionnaires' : c.pact?.bank != null ? 'votre pacte des actionnaires (Bureau → Actionnaires)' : 'la règle d\'avant le pacte, jusqu\'à la réunion de fin juin';
  const tile = (label, value, sub, tip) => h('div.stat', { title: tip }, [h('div.stat-label', label), h('div.stat-value', value), sub ? h('div.stat-sub', sub) : null]);
  const box = h('div.money-page', [
    monthRecap(c),
    h('div.ship-stats', [
      tile('Trésorerie', h('span', { class: c.cash < 0 ? 'neg' : '' }, money(c.cash)), Math.abs(net - c.cash) >= 1 ? h('span', { class: net < 0 ? 'neg' : '' }, `nette : ${money(net)}`) : null,
        tips([`Trésorerie nette : ${money(net)}. Liquidités moins dette bancaire et prêts sur cargaison (${money(loans)}) : ce qui paie un rachat, comptant.`,
          `Un découvert coûte 20 %/an ; trop profond, la banque tire sur votre crédit libre, puis vous laisse ${BANK.noticeDays} jours avant de saisir un navire.`])),
      tile('Dette bancaire', money(c.debt), loans ? `+ ${money(loans)} sur cargaisons · plafond ${money(limit)}` : `plafond ${money(limit)}`,
        tips([`La banque prête jusqu'à ${share} de la valeur de votre flotte (${who}), plus une part selon votre confiance.`,
          'Un seul plafond pour la banque et les prêts sur cargaison : ce que vous devez sur des marchandises ne s\'emprunte plus pour un navire, et l\'inverse.',
          creditBonus(c) ? `✨ Haut fait « Sans tache » : la banque vous prête ${pctOf(PERKS.credit)} de votre flotte en plus, compris dans ce crédit.` : null])),
      tile('Valeur nette', money(netWorth(state, c.id)), `flotte ${money(fleetValue(state, c.id))}`,
        tips([`Dont image : ${money(imageValue(state, c))}, pour ${n} distinction${n > 1 ? 's' : ''}.`,
          `Image : chaque haut fait, record ou méfait tenu ajoute ${pctOf(IMAGE.k)} × n² de vos actifs à votre valeur (1 : ${pctOf(IMAGE.k)}, 3 : ${pctOf(IMAGE.k * 9)}, au plus ${pctOf(IMAGE.cap)}). Elle compte pour le classement et les rachats, pas pour la banque ni le bureau.`,
          'En fin de partie, la dette restante est déduite de votre valeur nette.'])),
      tile('Taux d\'intérêt', `${num1(rate * 100)} %/an`, c.debt ? `≈ ${money(c.debt * rate / 12)} par mois` : null,
        tips(['Prêt « intérêts seuls » : le capital est remboursable quand vous voulez.', c.debt ? repayPace(c) : `Environ ${money(1e6 * rate / 12)} par mois pour 1 M$ emprunté.`,
          loanCut(c) ? `⚖️ Haut fait « Le Juste » : ${num(PERKS.loan * 100)} points de moins sur votre taux, compris.` : null])),
    ]),
    taxLine(state, c), fleetHint(state, c.id), lenderCard(app, c),
  ]);
  box.append(h('h3', 'Emprunter'));
  const borrowAmounts = [1e6, 5e6, 20e6].filter((a) => a <= room);
  box.append(room >= 10000 ? h('div.chips', [
    ...borrowAmounts.map((a) => h('button.btn.small', { title: `Emprunter ${money(a)}`, onclick: () => app.act(() => act.borrow(state, c.id, a)) }, `+ ${money(a)}`)),
    h('button.btn.small', { title: `Emprunter ${money(room)}, tout votre crédit libre`, onclick: () => app.act(() => act.borrow(state, c.id, room)) }, `Maximum · ${money(room)}`),
  ]) : h('p.muted', loans ? 'Plafond atteint, prêts sur cargaison compris.' : 'Plafond atteint.'));
  box.append(h('h3', 'Rembourser'));
  const repayable = Math.min(c.debt, Math.max(0, c.cash));
  box.append(repayable >= 10000 ? h('div.chips', [
    ...[1e6, 5e6].filter((a) => a <= repayable).map((a) => h('button.btn.small', { title: `Rembourser ${money(a)}`, onclick: () => app.act(() => act.repay(state, c.id, a)) }, `− ${money(a)}`)),
    h('button.btn.small', { title: `Rembourser ${money(repayable)}`, onclick: () => app.act(() => act.repay(state, c.id, repayable)) }, `Tout · ${money(repayable)}`),
  ]) : h('p.muted', c.debt ? 'Pas assez de trésorerie.' : 'Aucune dette.'));
  box.append(insuranceSection(app), ...accounts(app, c));
  return box;
}

// Les comptes de la compagnie, par mois ou par an : les mêmes trois colonnes, un seul des deux à la fois.
function accounts(app, c) {
  const byYear = app.form.resultsBy === 'an' && !!c.marks, Y = byYear ? periodOf(app.state, c, c.marks.y).book : null, all = bookNow(app.state, c, 'total');
  const cols = byYear ? [['Cette année', Y], ['L\'an dernier', c.marks.y.prev?.book || {}], ['Depuis le début', all]] : [['Ce mois', bookNow(app.state, c)], ['Mois dernier', c.lastMonth], ['Depuis le début', all]];
  const rows = Object.entries(BOOK_LABELS).filter(([k]) => cols.some(([, b]) => b[k]));
  const cell = (v) => h('td', { class: v > 0 ? 'pos' : v < 0 ? 'neg' : 'muted' }, v ? money(v, true) : '—');
  return [
    h('h3.accounts-head', 'Comptes'),
    c.marks ? h('div.chips', [['mois', 'Par mois'], ['an', 'Par année']].map(([k, label]) => h('button.chip', { class: (k === 'an') === byYear ? 'active' : '', onclick: () => { app.form.resultsBy = k; app.refresh(); } }, label))) : null,
    h('table.table', [
      h('thead', h('tr', [h('th', ''), ...cols.map(([t]) => h('th', t))])),
      h('tbody', [
        ...rows.map(([k, label]) => h('tr', [h('td', label), ...cols.map(([, b]) => cell(b[k]))])),
        h('tr.total', [h('td', 'Résultat'), ...cols.map(([, b]) => cell(bookTotal(b)))]),
      ]),
    ]),
    h('p.hint', 'Une marchandise achetée et pas encore vendue compte à son prix d\'achat : seule la vente change le résultat, de votre marge. Les achats et ventes de navires n\'apparaissent pas ici : ils changent la valeur de la flotte.'),
  ].filter(Boolean);
}

// Bureau → Réputation (choix du propriétaire, 2026-12-22 : Compagnie, Chargeurs et l'onglet Réputation du guide en une
// page) : la note et ses deux moitiés (confiance et vertu, toujours séparées), qui vous fait confiance ; repliés, les
// chargeurs fidèles des concurrents, comment marchent les deux notes avec vos points, le rapport du trimestre, et tout en
// bas votre pavillon et votre port d'attache, qui ne changent pas.
const KIND_CHIP = { ombre: '💀 Port de l\'ombre', place: '$ Place financière', hiver: '❄ Port d\'hiver', famille: '♥ Famille d\'abord', mafia: '🕴 La Mafia', marins: '👨 Nation de marins', oreille: '📣 L\'oreille des villes', chantier: '🏗 Chantier national', verte: '🌿 Ville verte' };
const kindChip = (p) => (homeKind(p) === 'choix' ? `${HOME.grade[p].map((g) => GOODS[g].icon).join('')} Premier choix` : KIND_CHIP[homeKind(p)]);
// Votre pavillon et votre port d'attache : la carte d'identité, et l'avantage du port s'il y en a un.
function identity(c) {
  const F = FLAGS[c.flag];
  const kind = homeKind(c.homePort);
  const box = h('div');
  // Carte d'identité : nom, port, pavillon ; puis le pavillon et l'activité, alignés en deux colonnes.
  const onTime = c.delivered ? Math.round(((c.delivered - c.late) / c.delivered) * 100) : null;
  box.append(h('div.co-card', [
    h('div.co-head', [
      badge(c, 44),
      h('div.grow', [
        h('div.co-name', c.name),
        h('div.co-where', [flagEl(c.flag, F.name), ' ', h('span', `${portName(c.homePort)} · pavillon ${F.name}`)]),
      ]),
      kind ? h('span.tag.co-kind', kindChip(c.homePort)) : null,
    ]),
    h('div.co-cols', [
      h('div.co-col', [
        h('div.co-col-title', 'Pavillon'),
        kv('Impôt sur les bénéfices', greenTaxCut(c) > 0 ? `${pct(taxRate(c) * 100)} (ville verte : ${pctOf(greenTaxCut(c))} de moins grâce à votre vertu)` : pct(F.tax * 100)),
        kv('Coût des équipages', `× ${num1(F.crew)}`),
        kv('Aide aux navires neufs', F.subsidy ? pct(F.subsidy * 100) : 'aucune'),
        kv('Qualité du registre', `${F.rating}/100`),
      ]),
      h('div.co-col', [
        h('div.co-col-title', 'Activité'),
        kv('Livraisons', num(c.delivered)),
        kv('À l\'heure', onTime == null ? '—' : pct(onTime)),
        kv('Ports desservis', num(c.portsServed.length)),
      ]),
    ]),
  ]));
  if (kind) box.append(homeBonusBox(c.homePort, c)); // l'avantage du port d'attache, s'il y en a un
  for (const p of c.harbours) if (p !== c.homePort) box.append(wonBonusBox(p, c) || ''); // et ceux des ports gagnés la nuit du Trident
  return box;
}
function reputationTab(app) {
  const { state } = app;
  const c = app.company();
  const box = h('div.company-tab');
  // Réputation : la note, ce qu'elle veut dire dans le milieu, puis les deux notes et leurs effets du jour.
  standing(c);
  const lim = repLimit(c);
  const q = repQuote(c);
  const R = Math.min(c.confidence, c.virtue); // = c.reputation
  // Notes arrondies vers le bas, comme partout ailleurs (barre du haut, classement, victoires) : 99,6 n'affiche pas 100.
  const scoreCol = (icon, label, v, cap, low, effects) => h('div.rep-col', { class: low ? 'low' : '' }, [
    h('div.rep-col-head', [h('span', icon), ' ', h('b', label), h('b.rep-col-val', `${num(Math.floor(v))}`), h('span.muted.small', cap > 100 ? `/${num(cap)}` : '/100')]), // « Mers propres » : vertu sur 110
    icon === '🤝' ? h('div.bar-trust', bar(v / 100)) : bar(v / 100, { good: 0.6, warn: 0.35 }),
    h('div.rep-col-tags', [low ? h('span.tag.warn', 'retient votre réputation') : null, cap < 100 ? h('span.muted.small', `plafond ${num(cap)}`) : null]),
    h('div.rep-effects', effects.map(([l, val, sub]) => kv(l, val, sub))),
  ]);
  box.append(h('div.rep-summary', [
    h('div.rep-summary-head', [
      h('span.star.rep-star', '★'),
      h('div.grow', [h('div.rep-summary-title', 'Réputation'), h('div.rep-summary-val', [h('b', num(Math.floor(R))), h('span.muted', ' /100')])]),
    ]),
    h('div.bar-star', bar(R / 100)),
    h('p.rep-quote', q.main),
    q.gap ? h('p.rep-gap', q.gap) : null,
    respectSummary(c), // sous LOW_RESPECT.from : ce qu'elle coûte au négoce (ui/lowrespect.js)
    h('div.rep-cols', [
      scoreCol('🤝', 'Confiance', c.confidence, trustCap(c), lim === 'trust', trustEffects(c, state)),
      scoreCol('💚', 'Vertu', c.virtue, virtueCap(c), lim === 'virtue', virtueEffects(c)),
    ]),
    c.infamy ? h('p.warn-text.small', `☠ Infamie ${num(c.infamy)} : vos deux notes ne pourront plus dépasser ${100 - Math.min(80, c.infamy)}, pour toujours.`) : null,
    c.secretInfamy ? h('p.warn-text.small', `☠ Dossier secret : infamie ${num(c.secretInfamy)}. Personne ne sait encore : il sort si la douane trouve une cargaison noire, ou de lui-même à ${BLACKLIST.infamy}.`) : null,
  ]));
  box.append(...shippers(app),
    fold('comprendre-notes', 'Comment marchent la confiance et la vertu, avec vos points', () => reputationGuide(app)),
    trustReportBox(app), // rapport du trimestre (confiance et vertu)
    fold('pavillon', [h('span', 'Votre pavillon et votre port d\'attache :'), ' ', h('b', portName(c.homePort))], () => identity(c)));
  return box;
}
