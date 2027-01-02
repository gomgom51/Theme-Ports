// Appeler des investisseurs (QG stratégique, « Pour votre propre victoire », sim/owntools.js ; choix du propriétaire 2027-01-01, « Yes
// replace », à la place de « Forcer une vente » de la 0.107, son idée du 2026-12-25). Sa demande : « There's a need for a tool to either
// inflate your value temporarily (to allow you to buy once every X time), or reinforce your likeliness to buy ». Vingt parties relues : la
// taille arrêtait deux rachats sur trois, la trésorerie le reste ; le vote, presque jamais.
//  Prix : OWN.share de la valeur de la compagnie, une fois par an, au niveau des rachats, jamais depuis la liste noire, à partir de la
//    troisième année. Il se compte avec les rachats, hors du bénéfice (l'impôt, la promesse aux actionnaires).
//  Ce qu'ils apportent : une part de votre valeur ce jour-là, qui grandit avec le niveau de la compagnie (INVEST.share, choix du
//    propriétaire 2027-01-02 : « It should be less on the first years, and bigger and bigger for the later years. Probably should
//    scale with the level » ; la moitié à tous les niveaux dans la 0.117), pendant INVEST.days jours. Cet argent compte dans votre taille quand
//    vous visez quelqu'un, et paie ce qui vous manque pour un rachat, un seul (sim/raidmoney.js) ; ni ses frais, ni une créance.
//    Il n'est jamais dans votre caisse : il ne compte ni au classement, ni à la banque, ni pour une promesse, et ne vous protège pas.
//  Le rachat fait, ils repartent le jour même, remboursés avec les liquidités de la cible et ses navires que vous vendez ; ce qui manque
//    va à votre dette (repay). Ils refusent une offre qui la porterait au-dessus de votre limite de crédit (debtAfter ; règle n° 1 : une
//    dette au-dessus de la limite ouvre une créance à un concurrent).
//  Personne de racheté : ils repartent au bout des trois mois, ou après le vote d'une offre déjà faite, et le prix est perdu.
//  Rien ne change au vote ni aux tentatives : sans tentative, ils ne viennent pas.
//  Les autres (règle n° 1) : c'est public, et un joueur que cet argent met à portée l'apprend le jour même ; une offre lui laisse
//    toujours ses TAKEOVER.bidDays jours.
// Nombres approuvés par le propriétaire, pas encore mesurés. L'état : company.investors { money, t, until } | null.
import { HOURS_PER_DAY, dateOf, formatDate } from './util.js';
import { book, netWorth, news, tellPlayer, levelOf } from './core.js';
import { TAKEOVER, NO_BUYS, aiTarget, investorsOf, mayBuy, outOfTakeovers, ownBid, ownBreak, sizeRatio, takeoverOdds } from './takeover.js';
import { ownPrice, ownUsed, ownWhy } from './owntools.js';
import { buysLeft } from './pact.js';
import { money, dec, oddsText, pctOf } from './format.js';

const D = HOURS_PER_DAY, TOOL = 'investisseurs';
export const INVEST = {
  name: 'Appeler des investisseurs',
  share: [0.3, 0.6, 1], // ils mettent cette part de ce que vaut votre compagnie, au niveau des rachats (TAKEOVER.minLevel), au suivant, au dernier…
  days: 90,     // …pendant trois mois
  from: 2,      // à partir de la troisième année (indice 2), comme le trésor de guerre
  aiCash: 2,    // l'ordinateur les appelle s'il a deux fois leur prix en caisse, et un rachat à faire avec eux le jour même
};
// Ce qu'ils mettraient aujourd'hui : compté avant de payer leur prix, le même chiffre avant et après l'appel.
export const investMoney = (state, c) => Math.max(0, Math.round((investShare(c) * netWorth(state, c.id)) / 10000) * 10000);
// La part de sa valeur qu'ils mettent à son niveau (sous le niveau des rachats : celle du premier, pour la feuille d'ordre).
export const investShare = (c) => INVEST.share[Math.max(0, Math.min(INVEST.share.length - 1, levelOf(c) - TAKEOVER.minLevel))];
const yearOf = (t) => dateOf(t).getUTCFullYear() - dateOf(0).getUTCFullYear();

// Pourquoi cette compagnie ne peut pas les appeler aujourd'hui (null : elle peut).
export function investWhy(state, cid) {
  const c = state.companies[cid];
  if (investorsOf(c)) return `Vos investisseurs sont déjà là, jusqu'au ${formatDate(c.investors.until, true)}.`;
  if (!outOfTakeovers(c)) {
    if (!mayBuy(c)) return 'Cette compagnie ne rachète pas ses concurrents.';
    if (yearOf(state.t) < INVEST.from) return `Ils ne viennent qu'à partir de janvier ${dateOf(0).getUTCFullYear() + INVEST.from}.`;
    if (levelOf(c) >= TAKEOVER.minLevel && buysLeft(c) <= 0) return NO_BUYS;
    const bid = ownBid(state, cid);
    if (bid) return `Votre offre sur ${state.companies[bid.target].name} attend le vote de ses actionnaires, le ${formatDate(bid.until, true)}.`;
  }
  return ownWhy(state, c, TOOL);
}

export function callInvestors(state, cid, notes = null) {
  const why = investWhy(state, cid);
  if (why) return { ok: false, msg: why };
  const c = state.companies[cid], price = ownPrice(state, c), sum = investMoney(state, c);
  book(state, c, -price, 'rachats');
  ownUsed(state, c, TOOL);
  const I = c.investors = { money: sum, t: state.t, until: state.t + INVEST.days * D };
  news(state, `${c.name} appelle des investisseurs : ${money(I.money)} de plus pour racheter un concurrent, jusqu'au ${formatDate(I.until, true)}.`, { company: cid, kind: 'event' });
  for (const o of state.companies) {
    if (o === c || !o.human || o.bankrupt || sizeRatio(state, c, o) < TAKEOVER.size) continue;
    tellPlayer(state, o, 'takeoverRisk', `${c.name} appelle des investisseurs jusqu'au ${formatDate(I.until, true)} : avec eux, elle pèse ${dec(sizeRatio(state, c, o), 1)} fois votre compagnie et peut faire une offre à vos actionnaires. À ${pctOf(TAKEOVER.offerMax)} au-dessus de votre valeur nette, ils vendraient avec ${oddsText(takeoverOdds(state, c, o, TAKEOVER.offerMax).p)} de chances. Si l'offre arrive, vous aurez ${TAKEOVER.bidDays} jours, et pourrez leur demander six mois.`, notes, { other: cid });
    (o.riskWarned ??= {})[cid] = state.t; // dit aujourd'hui : takeoverDaily ne le répète pas
    if (!(o.sizeWarned ??= []).includes(cid)) o.sizeWarned.push(cid);
  }
  return { ok: true, price, money: I.money, until: I.until };
}

/** Chaque jour, après les votes (sim/game.js) : au bout des trois mois, sans offre en attente, ils repartent. */
export function investorsDaily(state, notes) {
  for (const c of state.companies) {
    if (!c.investors) continue;
    if (c.bankrupt) { c.investors = null; continue; }
    if (!outOfTakeovers(c) && (c.investors.until > state.t || ownBid(state, c.id))) continue;
    c.investors = null;
    news(state, `Les investisseurs de ${c.name} repartent : elle n'a racheté personne.`, { company: c.id, kind: 'event' });
    tellPlayer(state, c, 'info', outOfTakeovers(c) ? 'Votre compagnie est sur la liste noire : vos investisseurs repartent.' : 'Vos investisseurs repartent : vous n\'avez racheté personne.', notes);
  }
}

// ---------- L'ordinateur ----------
// Ce que ce rachat-là donnerait si les investisseurs étaient là (fn), sans rien changer : leur prix payé, leur argent compté.
export function withInvestors(state, cid, fn) {
  const c = state.companies[cid], was = c.investors, cash = c.cash;
  if (was) return fn();
  c.investors = { money: investMoney(state, c), t: state.t, until: state.t + INVEST.days * D };
  c.cash -= ownPrice(state, c);
  try { return fn(); } finally { c.investors = was; c.cash = cash; }
}
// Une conquérante et les cerveaux de « Seul maître à bord » (et le conseil de Max, sim/advisors.js) : quand rien ne se rachète sans eux, et que leur argent ouvre un rachat le
// jour même (sim/takeover.js aiTarget : une offre payable, avec sa marge et au moins TAKEOVER.aiOddsMin de chances). La cible, ou null.
export function aiInvest(state, cid) {
  const c = state.companies[cid];
  if (investWhy(state, cid) || ownBreak(state, cid) || c.cash < INVEST.aiCash * ownPrice(state, c) || aiTarget(state, c)) return null;
  return withInvestors(state, cid, () => aiTarget(state, c));
}
// Une compagnie sans cerveau, le jour de ses offres de rachat (game.js, avant aiTakeover).
export function aiCallInvestors(state, company, notes = null) {
  if (!company.human && aiInvest(state, company.id)) callInvestors(state, company.id, notes);
}
