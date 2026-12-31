// Fenêtre d'encaissement d'un contrat livré.
import { ASSOCIATIONS, associationId, CLIENTS, STYLE_LABEL, STYLE_SAY, stars } from '../data/clients.js';
import { GOODS } from '../data/goods.js';
import { gangName } from '../data/sanctions.js';
import { loadText } from '../sim/trident/mandate.js';
import { portName } from '../sim/core.js';
import { resolution, collect, paymentBase, arbitrationOdds, foulPlay } from '../sim/payments.js';
import { seesFoulPlay } from '../sim/perks.js';
import { rank, talkMaster } from '../sim/crew.js';
import { oddsWords, crewHint } from './risk.js';
import { h, money, num1, numMax2, date, dialog, dropToasts, chance, tips } from './dom.js';
import { artForShip } from './shipart.js';
import { gradeEl } from './grade.js';
import { logoBadge } from './logos.js';
import { shipperLogo } from './shipperlogo.js';
import { signBad } from './tile.js';
import { clientRel, relationOf, paymentRisk, gratitudeChance, reportClient, LOYAL, RESERVE_LOYALTY, DENOUNCE_HIT, DENOUNCE_REP, denounceK, denouncedLately, GRUDGE_DAYS } from '../sim/clients.js';
import { familyOn, familyEnd } from '../sim/order.js';
import { cashQuip } from './eggs.js';
import { VICTORY_INFO } from '../sim/victory.js';
import { firstGame } from './firstgame.js';

// Fidélité sur l'échelle de cinq crans du jeu (deux points de fidélité par cran).
export function loyaltyDots(loyalty) {
  return gradeEl(loyalty / 2, { cls: 'good', title: `Fidélité ${loyalty}/10` });
}

// Le chargeur : nom, étoiles du moment (et leur chute éventuelle), tempérament, votre fidélité.
export function clientLine(state, company, clientId) {
  const C = CLIENTS[clientId];
  if (!C) return null;
  const R = clientRel(state, clientId), n = stars(R), r = relationOf(company, clientId);
  return h('span.client', [
    shipperLogo(clientId), `${C.name} `,
    h('span.stars', { title: `Fiabilité ${Math.round(R)}/100` }, ['★'.repeat(n), h('span.stars-empty', '★'.repeat(5 - n))]),
    R < C.reliability - 3 ? h('span.neg', { title: `D'habitude ${C.reliability}/100 : sa réputation a pris un coup (redressement judiciaire ou dénonciations). Elle remonte avec le temps.` }, ' ↓') : null,
    h('span.muted', ` · ${STYLE_LABEL[C.style]}`),
    r.loyalty >= LOYAL
      ? h('span.tag.good', { title: r.loyalty >= RESERVE_LOYALTY ? `Fidélité ${r.loyalty}/10 : moins de litiges et de retards de paiement, et priorité sur une partie de ses contrats.` : `Fidélité ${r.loyalty}/10 : moins de litiges et de retards de paiement.` }, 'partenaire fidèle')
      : r.loyalty > 0 ? h('span', [' ', loyaltyDots(r.loyalty)]) : null,
  ]);
}

// Les risques à l'encaissement en une ligne, pour le survol du chargeur.
// ship : le navire qui signerait (ses beaux parleurs au niveau 3 règlent les litiges et raccourcissent les retards).
export function riskSummary(state, company, clientId, ship = null) {
  if (!CLIENTS[clientId]) return null;
  const r = paymentRisk(state, company, clientId);
  if (ship && talkMaster(rank(ship, 'negociation'))) return `À l'encaissement : impayé ${chance(r.bankrupt)} · litige ${chance(r.dispute)}, réglé sur place par vos beaux parleurs · retard de paiement ${chance(r.defer)}, de moitié plus court.`;
  return `À l'encaissement : impayé ${chance(r.bankrupt)} · litige ${chance(r.dispute)} · retard de paiement ${chance(r.defer)}.`;
}
// Haut fait « Lanceur d'alerte » (sim/perks.js) : le mauvais tour que le chargeur prépare pour ce contrat, dit avant la
// signature (sim/payments.js foulPlay : ce que la signature fixerait). Rien à signaler : pas de ligne.
const FOUL_TEXT = {
  faillite: '📣 Vos informateurs : ce chargeur ne réglera qu\'une partie de sa facture',
  contestation: '📣 Vos informateurs : ce chargeur prépare une retenue injustifiée',
  differe: '📣 Vos informateurs : ce chargeur paiera en retard',
};
export function foulLine(state, company, c) {
  const k = seesFoulPlay(company) ? foulPlay(state, company, c) : null;
  return k ? h('div.card-sub.warn-text', { title: 'Haut fait « Lanceur d\'alerte » : vos informateurs savent ce que ce chargeur prépare à l\'encaissement. Sans cette ligne, il paiera sans mauvais tour.' }, FOUL_TEXT[k]) : null;
}

// L'impayé, seule grosse perte à l'encaissement, écrit avant d'accepter le contrat dès qu'il atteint 1 % (règle n° 1) ; le litige et le
// retard de paiement au survol du chargeur (choix du propriétaire, 2026-12-29).
const PAY_RISK_SHOWN = 0.01;
export function unpaidSign(state, company, clientId, pay) {
  if (!CLIENTS[clientId]) return null;
  const r = paymentRisk(state, company, clientId);
  if (r.bankrupt < PAY_RISK_SHOWN) return null;
  return signBad('⚠', `impayé ${chance(r.bankrupt)} (perte de ${money(pay * 0.5)} à ${money(pay * 0.8)})`, 'Le chargeur fait faillite : vous ne touchez que 20 à 50 % du fret.');
}
// Le chargeur d'un contrat : son logo (ui/shipperlogo.js), son nom, sur la couleur de son tempérament (« put the name of the companies […] and let us hover on their names
// to know if there's an issue », 2026-12-29). Au survol : ce qu'on sait de lui, sa fiabilité, ses risques chiffrés.
const SHIPPER_TONE = { ponctuel: 'ok', lent: 'wary', pinailleur: 'wary', fragile: 'bad' };
export function shipperChip(state, company, clientId, ship) {
  const C = CLIENTS[clientId];
  if (!C) return null;
  const loyal = relationOf(company, clientId).loyalty >= LOYAL;
  return h('span.shipper', { class: loyal ? 'ok loyal' : SHIPPER_TONE[C.style], title: tips([loyal ? `${C.name}, votre partenaire fidèle` : STYLE_SAY[C.style](C.name), `Fiabilité ${Math.round(clientRel(state, clientId))}/100`, riskSummary(state, company, clientId, ship)]) }, [shipperLogo(clientId), C.name]);
}

// Le chargeur d'une aide d'urgence : son association, à la place des chargeurs d'habitude.
export const associationTip = (name) => (ASSOCIATIONS[associationId(name)]?.reef ? `${name}, association qui soigne les récifs : elle donne les coraux, elle ne paie pas le voyage.` : `${name}, association humanitaire : elle donne l'aide, elle ne paie pas le voyage.`);
export function associationChip(name) {
  const id = associationId(name);
  return id ? h('span.shipper.aid', { title: associationTip(name) }, [shipperLogo(id), name]) : null;
}

// Le chargeur d'un contrat du Conseil maritime (sim/trident/mandate.js) : il paie toujours.
export const councilChip = () => h('span.shipper', { class: 'ok loyal', title: 'Grace s\'est portée garante de vous : le Conseil maritime vous confie ses contrats, et paie toujours.' }, [shipperLogo('conseil'), 'Conseil maritime']);

// Après un mauvais procédé : dénoncer ou rester discret. Les deux issues sont détaillées.
async function incidentDialog(app, company, incident) {
  const C = CLIENTS[incident.client];
  const g = Math.round(gratitudeChance(company, incident.client) * 20) * 5, lately = denouncedLately(app.state, company);
  const what = {
    faillite: `${C.name}, en redressement judiciaire, ne vous a réglé qu'une partie de sa facture : ${money(incident.loss)} perdus.`,
    contestation: incident.talked ? `${C.name} a voulu retenir une part de votre fret sans fondement ; vos beaux parleurs l'en ont dissuadé sur-le-champ.` : `${C.name} a retenu ${money(incident.loss)} sur votre fret, sans fondement.`,
    differe: `${C.name} paiera sa facture en retard.`,
  }[incident.kind];
  const reward = incident.talked ? 'Rien n\'a été perdu : pas de geste à attendre.' : incident.kind === 'differe'
    ? `Environ ${g} % de chances qu'il vous offre un petit geste (2 à 4 % de la facture) dans les semaines à venir.`
    : incident.kind === 'faillite' ? `Environ ${g} % de chances qu'il vous rembourse une partie de la perte (30 à 60 %), une fois sorti du redressement.`
      : `Environ ${g} % de chances qu'il vous rembourse une partie de la perte (30 à 60 %) dans les mois à venir.`;
  const choice = await dialog({
    title: `Que faire de ${C.name} ?`,
    body: h('div', [
      h('p', what),
      h('p', [h('b', 'Dénoncer publiquement : '), `sa fiabilité baisse de ${DENOUNCE_HIT[incident.kind]} points aux yeux de tout le marché (il devra mieux payer ses transporteurs) et vous gagnez ${numMax2(DENOUNCE_REP * denounceK(app.state, company))} point(s) de vertu (votre image dans la presse), mais il ne travaillera plus avec vous pendant ${Math.round(GRUDGE_DAYS / 30)} mois.`]),
      h('p.small.muted', lately ? `Déjà ${lately} dénonciation(s) de votre part cette année : chacune compte moitié moins que la précédente, pour votre vertu et pour le cap moral. Le compte repart à zéro le 1er janvier.`
        : 'Votre première de l\'année : elle compte en entier, la suivante moitié moins, pour votre vertu et pour le cap moral. Le compte repart à zéro le 1er janvier.'),
      h('p', [h('b', 'Rester discret : '), `votre fidélité auprès de lui augmente. ${reward}`]),
      // Loi du silence (sim/family.js) : la dénonciation ne fait plus remonter l'ordre des mers ; le dire avant le choix.
      familyOn(app.state, 'silence') ? h('p.small.warn-text', `Loi du silence jusqu'au ${date(familyEnd(app.state, 'silence'), true)} : une dénonciation ne fait pas remonter le cap moral.`) : null,
    ]),
    buttons: [{ label: 'Dénoncer publiquement', value: 'denoncer', kind: 'ghost' }, { label: 'Rester discret', value: 'discret', kind: 'primary' }],
  });
  const pick = choice === 'denoncer' ? 'denoncer' : 'discret'; // fermer la fenêtre, c'est se taire
  app.withRng((rng) => reportClient(app.state, rng, company, incident, pick));
  app.toast(pick === 'denoncer' ? `Vous avez dénoncé ${C.name}.` : `Vous restez discret envers ${C.name}.`, { timeout: 4000 });
  app.refresh();
}

// Ce que la livraison a fait à la confiance, le jour même (choix du propriétaire, 2026-12-22 : des joueurs finissaient cinq
// parties sans savoir à quoi elle sert). Les trois premières livraisons d'une première partie l'expliquent ; ensuite, une ligne.
function trustBlock(app, co, p) {
  if (p.trust == null || p.charity) return null;
  const late = p.penalty > 0, now = Math.floor(co.confidence), full = firstGame(app) && co.delivered <= 3;
  const said = p.gang ? 'Le Conseil n\'a jamais reçu sa cargaison : la confiance baisse' : late ? 'Livré en retard : la confiance baisse' : p.trust <= -0.05 ? 'Livré à l\'heure, mais abîmé : la confiance baisse' : p.trust < 0.05 ? 'Livré à l\'heure : la confiance tient bon' : 'Livré à l\'heure : la confiance monte';
  const delta = Math.abs(p.trust) >= 0.05 ? h('small', { class: p.trust >= 0 ? 'pos' : 'neg' }, ` (${p.trust >= 0 ? '+' : '−'}${num1(Math.abs(p.trust))})`) : null;
  return h('div.standing-block', { class: full ? 'full' : 'line', title: 'La confiance : peut-on compter sur vous ? Elle ouvre les meilleurs contrats et baisse le prix du crédit.' }, [
    h('span.sb-icon', { 'aria-hidden': 'true' }, '🤝'),
    h('div', [h('b', said), full ? h('div.small', late ? 'Chaque retard éloigne les chargeurs aux meilleures cargaisons. Prenez des contrats avec quelques jours de marge.' : p.trust <= -0.05 ? 'Une cargaison abîmée éloigne les chargeurs aux meilleures cargaisons.' : 'Vous avez tenu parole. Chaque livraison à l\'heure rapproche de vous les chargeurs aux meilleures cargaisons.') : null,
      // Où mènent les notes, dit dès la première livraison (essai de la première heure, 2026-12-22).
      full && co.delivered === 1 ? h('div.small', `C'est aussi une façon de gagner la partie : la victoire « ${VICTORY_INFO.reputation.name} ».`) : null]),
    h('b.sb-val', [String(now), delta]),
  ]);
}

export async function openPayment(app, paymentId) {
  const { state } = app;
  const p = state.payments.find((x) => x.id === paymentId);
  if (!p) return;
  const res = app.withRng((rng) => resolution(state, rng, p));
  const C = CLIENTS[p.client];
  const ev = res.event;
  // La contestation est toujours de mauvaise foi : l'étiquette le dit (ligne marquée `abusive` ; sur un reçu tiré
  // avant cette marque, c'était la dernière ligne).
  const flagged = res.lines.findIndex((l) => l.abusive);
  const abusive = flagged >= 0 ? flagged : ev?.kind === 'contestation' ? res.lines.length - 1 : -1;
  const lines = h('div.pay-lines', res.lines.map((l, i) => h('div.pay-line', {
    class: l.kind === 'base' ? '' : l.kind, style: { animationDelay: `${0.15 + i * 0.45}s` },
  }, [
    h('span', i === abusive ? [h('span', l.label), ' ', h('span.tag.bad', { title: 'Réclamation sans fondement : les vraies avaries sont déjà déduites dans les réserves.' }, 'abusif')] : l.label),
    h('b', l.amount ? money(l.amount, l.kind !== 'base') : '—'),
  ])));
  const finalAmount = ev?.kind === 'contestation' ? res.total - ev.withheld : res.total;
  const total = h('div.pay-total', { style: { animation: 'pay-in .35s ease-out both', animationDelay: `${0.15 + res.lines.length * 0.45}s` } }, [
    h('span', ev?.kind === 'differe' ? 'À recevoir plus tard' : 'À encaisser'), h('span', money(finalAmount)),
  ]);
  const co = state.companies[p.company];
  const shipNow = state.ships.find((s) => s.owner === p.company && s.name === p.shipName);
  const several = state.companies.filter((x) => x.human).length > 1;
  const body = h('div', [
    // Parties à plusieurs sur le même écran : à qui revient l'argent.
    !several ? null : h('div.pay-who', { style: { borderLeftColor: co.color } }, [
      h('span.badge-wrap', { html: logoBadge(co.logo, co.color, 40) }),
      h('b', { 'data-no-tr': '' }, co.captain ? `${co.captain} — ${co.name}` : co.name),
    ]),
    // Le navire qui a livré, bien en vue (son portrait s'il est toujours dans la flotte).
    h('div.pay-ship', [
      shipNow ? h('span.pay-ship-art', { html: artForShip(state, shipNow, { sky: false, slot: 'thumb' }) }) : null,
      h('div', [h('div.pay-ship-name', { 'data-no-tr': '' }, p.shipName), h('div.pay-ship-sub', [h('span', `vient de livrer à ${portName(p.to)}`), ` · ${GOODS[p.good].icon} `, h('span', GOODS[p.good].name), ` · ${loadText(p)}`])]),
    ]),
    C ? h('p', ['Chargeur : ', clientLine(state, co, p.client)]) : p.council ? h('p', ['Chargeur : ', councilChip()]) : p.gang ? h('p', ['Payé par ', h('b', gangName(p.gang))]) : null, // la cargaison du Conseil portée ailleurs (ui/elsewhere.js)
    lines, total,
    trustBlock(app, co, p),
    ev?.kind === 'contestation' ? h('p.hint', [
      h('span', 'Contester lance un arbitrage d\'environ un mois, et rien n\'est payé d\'ici là : votre confiance compte, et les frais d\'avocat sont de 3 %.'), ' ',
      h('span', 'Chances de gagner :'), ' ', h('b', oddsWords(arbitrationOdds(state, co, p.client), p.crew ?? shipNow?.crew ?? 0)), '.',
      crewHint(p.crew ?? shipNow?.crew ?? 0, ' Un équipage mieux formé saurait les chiffrer.'),
    ]) : null,
  ]);
  let buttons;
  if (ev?.kind === 'contestation') {
    buttons = [{ label: `Contester`, value: 'contester', kind: 'ghost' }, { label: `Accepter · ${money(finalAmount)}`, value: 'accepter', kind: 'primary', attrs: { 'data-guide': 'collect' } }];
  } else if (ev?.kind === 'differe') {
    buttons = [{ label: 'D\'accord', value: 'accepter', kind: 'primary', attrs: { 'data-guide': 'collect' } }];
  } else {
    buttons = [{ label: 'Plus tard', value: null, kind: 'ghost' }, { label: `Encaisser · ${money(finalAmount)}`, value: 'accepter', kind: 'primary', attrs: { 'data-guide': 'collect' } }];
  }
  const choice = await dialog({ title: firstGame(app) && co.delivered === 1 ? 'Votre première livraison' : 'Encaissement', body, buttons, shake: false }); // revient à chaque livraison : tampon et bruit, sans secousse
  if (!choice) return;
  const r = app.withRng((rng) => collect(state, rng, p.id, choice));
  dropToasts(`pay-${p.id}`);
  // Un paiement reporté porte aussi son montant (r.amount) : le dire d'abord, rien n'est encore encaissé.
  if (r.deferred) app.toast(`Rien d'encaissé aujourd'hui : ${money(r.amount)} attendus dans ${r.deferred} jours.`, { timeout: 6000 });
  else if (r.contested) app.toast('Arbitrage lancé. Résultat dans un mois environ.', { timeout: 4000 });
  else if (r.amount) {
    app.audio.play('cash');
    app.toast(`${money(r.amount)} encaissés.`, { kind: 'money', timeout: 4000 });
    cashQuip(app, shipNow); // œuf de Pâques : le perroquet du capitaine (ui/eggs.js)
  }
  app.refresh();
  if (r.incident) await incidentDialog(app, co, r.incident);
}

// Liste des paiements en attente (pour la flotte et le bureau).
export function pendingList(app) {
  const { state } = app;
  const cid = app.ui.activeCompany;
  const pays = state.payments.filter((p) => p.company === cid);
  const recs = state.receivables.filter((r) => r.company === cid);
  if (!pays.length && !recs.length) return null;
  return h('div', [
    pays.length ? h('h3', `Paiements à encaisser (${pays.length})`) : null,
    pays.length ? h('div.list.compact', pays.map((p) => h('div.row', [
      h('span.grow', [h('b', `${GOODS[p.good].icon} ${p.shipName}`), h('div.small.muted', [`${loadText(p)} livrées à ${portName(p.to)} · `, CLIENTS[p.client]?.name || (p.council ? 'Conseil maritime' : p.gang ? gangName(p.gang) : p.charity || 'chargeur')])]),
      h('b', money(paymentBase(p))),
      h('button.btn.primary.small', { onclick: () => openPayment(app, p.id) }, 'Encaisser'),
    ]))) : null,
    recs.length ? h('h3', `À recevoir (${recs.length})`) : null,
    recs.length ? h('div.list.compact', recs.map((r) => h('div.row', [
      h('span.grow.small', r.rep ? 'Arbitrage en cours contre un chargeur' : r.label), h('span.muted.small', `attendu vers le ${date(r.due, true)}`), h('b', r.rep ? '?' : money(r.amount)), // le verdict ne se lit pas avant le jour dit
    ]))) : null,
  ]);
}
