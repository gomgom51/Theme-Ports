// Pacte des actionnaires (choix du propriétaire 2026-12-19, doc 12 « Shareholders' pact ») : la flotte grandit au
// rythme des promesses faites au conseil, jugées à chaque réunion de fin juin, quand l'exercice (juillet à juin) se clôt.
// - An 1 : la charte, PACT.charter navires et un plafond bancaire de PACT.floor de la flotte. Fin juin de l'an 1, le
//   conseil se présente et demande la première promesse (choix du propriétaire 2026-12-20 : « let's start the first
//   share holder meeting on year 1 »), jugée fin juin de l'an 2. Une partie qui avait déjà vu le conseil se présenter
//   (stage 'intro', avant ce choix) signe son premier pacte fin juin de l'an 2, comme prévu alors.
// - Chaque réunion : le verdict de l'exercice (tenue, à la limite, rompue), puis une promesse pour le suivant (un genre, un
//   palier) ou aucune. Le palier fixe la limite de navires (au-delà, la part des actionnaires sur le bénéfice du mois)
//   et le plafond de la banque. Le prêteur de l'ombre ignore le pacte (sim/core.js bankShare).
// - Navires ou rachats (choix du propriétaire 2026-12-20 : « The right to try a buy out is earned during the share holder
//   meeting… by delivering. The board will give you either boat slots, or buying attempts for next year. Not both ») :
//   la promesse rapporte des navires de plus (dès la signature, comme avant) ou des tentatives de rachat (PACT.buys par
//   palier), accordées seulement à la réunion suivante, si elle est tenue (une de moins si elle est à la limite, aucune si elle
//   est rompue), et valables jusqu'à la réunion d'après. Un rachat ne se défait pas : il ne s'accorde qu'après les
//   résultats. Une tentative : une offre aux actionnaires d'un concurrent, acceptée ou non, ou une créance (sim/takeover.js).
// - Le navire vendu par le conseil (choix du propriétaire 2026-12-23 : « the money is kept by shareholders, and does not
//   deduct from any future payments; This happens because you failed to deliver. it's a shareholder compensation ») :
//   une promesse rompue, pas dédommagée, avec une flotte au-delà de la limite où elle retombe, comptée le jour de la
//   réunion : le conseil vend un navire et garde le prix, pour de bon (saleDue, settle, boardSales). Un seul navire, au
//   choix du joueur (option retenue par le propriétaire sur la carte du 2026-12-23, face à « tous les navires au-delà de
//   la limite ») ; sans choix, le dernier acheté. Les navires encore au-delà paient la part des actionnaires, comme avant.
// La réunion du 30 juin se tient au premier jour de juillet, une fois le mois de juin compté (game.daily).
import { HOURS_PER_DAY, MONTHS, dateOf } from './util.js';
import { assetWorth, ownShips, shipById, removeShip, hasCargo, book, bookTotal, bookNow, changeTrust, news, netCash } from './core.js';
import { salePrice } from './economy.js';
import { money, pctOf, numMax1 } from './format.js';

const D = HOURS_PER_DAY;

// Les réglages du pacte (doc 12, choix du propriétaire 2026-12-19 ; chiffres proposés, non mesurés) :
// charter / floor : la charte de l'an 1 (navires, part de la flotte que prête la banque), plancher du plafond bancaire ;
// tiers : navires de plus et plafond bancaire de chaque palier ; goal : ce que promet chaque genre, par palier
// (bénéfice et dividende en part de la valeur des actifs, points de réputation gagnés, hauts faits ou méfaits gagnés,
// un record comptant double) ; hold : la réputation à tenir pour une compagnie déjà à holdFrom ou plus (à la limite à
// holdShort points près ; de 80, +5 / +10 / +15 tombent sur 85 / 90 / 95 : sans saut, et jamais au-dessus du plafond de 95) ; short : part tenue au moins pour un verdict « à la limite » ; repHigh / repLow / repKept : la
// réputation lue par le conseil (un navire de plus, un de moins, promesse tenue à 90 %) ; missShips : navires de moins
// au pacte suivant après un verdict à la limite ; brokenShips / missBank : navires de moins, selon le palier rompu, et
// points de plafond après une promesse rompue ; brokenTrust : confiance perdue sur une
// promesse rompue ; makeGood : le dédommagement, en multiple de ce qui manque ; cut : la part des actionnaires sur le
// bénéfice du mois pour le premier navire au-delà de la limite, chaque navire de plus en prenant autant de plus que le
// précédent (6 %, puis 12 %, puis 18 %…) ; month : le mois de la réunion (juillet, pour fin juin) ; letters : lettres du
// conseil (mois → mois restants) ; provide : le mois de la lettre « à prévoir » (mars, choix du propriétaire 2026-12-19 :
// ce que coûtera la réunion, dividende ou dédommagement, pour mettre l'argent de côté) ; pickDays : jours pour choisir la
// promesse après la réunion.
// Objectifs relevés (choix du propriétaire 2026-12-22, « it's not balanced at all », carte « Harder goals and both fixes ») :
// bénéfice 10 / 25 / 45 % avant (l'audacieux passait sous une année ordinaire : 55 % dans 8 parties enregistrées), dividende
// 3 / 6 / 10 % ; une promesse rompue coûtait un navire de moins quel que soit le palier (rompre l'audacieux rapportait
// autant que tenir le prudent) ; holdFrom 85 (de 81 à 84, l'audacieux demandait plus que le plafond de 95). Non mesuré.
export const PACT = {
  charter: 4, floor: 0.3, // plafonds relevés (choix du propriétaire 2026-12-20, « the best should still be 60% ») : 30 / 40 / 50 / 60 %, avant 20 / 30 / 45 / 60 %
  tiers: [{ id: 'prudent', ships: 1, bank: 0.4 }, { id: 'ambitieux', ships: 2, bank: 0.5 }, { id: 'audacieux', ships: 3, bank: 0.6 }],
  goal: { profit: [0.2, 0.45, 0.75], respect: [5, 10, 15], dividend: [0.05, 0.1, 0.2], honours: [1, 2, 3] },
  hold: [85, 90, 95], holdFrom: 80, holdShort: 5,
  short: 0.75, repHigh: 70, repLow: 30, repKept: 0.9,
  missShips: 1, brokenShips: [1, 2, 3], missBank: 0.15, brokenTrust: 5, makeGood: 1.5,
  cut: 0.06, month: 6, letters: { 0: 6, 3: 3 }, provide: 2, pickDays: 7,
  buys: [1, 2, 3],      // tentatives de rachat d'une promesse « rachats » tenue, par palier (une de moins si elle est à la limite)
  aiSight: 0.8,         // l'ordinateur sans dirigeant promet des rachats quand un concurrent est à 80 % de la taille requise
};
export const REWARDS = ['ships', 'buys']; // ce qu'une promesse tenue rapporte : des navires de plus, ou des tentatives de rachat
export const PACT_KINDS = ['profit', 'respect', 'dividend', 'honours']; // les quatre promesses
export const KIND_NAMES = { profit: 'bénéfice', respect: 'respect', dividend: 'dividende', honours: 'honneurs' };
export const GRADE_NAMES = { kept: 'tenue', short: 'à la limite', broken: 'rompue' }; // « à la limite », pas « à la limite » (propriétaire 2026-12-21)

// Le bilan de l'exercice en cours, pris au début : date, valeur des actifs (sans l'image), réputation, honneurs gagnés.
const snap = (state, c) => ({ t: state.t, worth: Math.max(1e6, assetWorth(state, c.id) || 0), rep: c.reputation, won: c.hon?.won ?? 0 });
const empty = () => ({ profit: 0, paid: 0, hold: false, wrote: {}, open: null }); // un exercice qui s'ouvre
// Mois comptés depuis le début de l'exercice (P.profit en a reçu un chaque 1er du mois) : 12 à la réunion d'un exercice
// entier, 6 à la première (an 1, de janvier à juin).
const monthsIn = (state, P) => {
  const a = dateOf(P.start.t), b = dateOf(state.t);
  return (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth();
};
export function newPact(state, c) {
  const start = snap(state, c);
  return {
    stage: 'charter', limit: PACT.charter, prevLimit: PACT.charter, bank: PACT.floor, kind: null, tier: null,
    deal: null, // les termes signés de la promesse en cours (termsOf) : un réglage changé depuis ne la touche pas
    reward: 'ships', buys: 0, // ce que rapporte la promesse en cours ; tentatives de rachat accordées, gardées tant qu'elles ne servent pas
    start, last: null, chain: null, watch: false, pen: { ships: 0, bank: 0 }, ...empty(),
    over: 0, days: 0, lastCut: null, // navires-jours au-delà de la limite ce mois-ci, et la part prise le mois dernier
    sale: null, // le navire que le conseil vend dès qu'il est libre ({ id, name, t }), après une promesse rompue (boardSales)
    ceilings: 2, // la table des plafonds bancaires du pacte (2 : 30 / 40 / 50 / 60 %, 2026-12-20 ; sim/migrations.js relève les anciens)
  };
}
// Partie d'avant le pacte : la flotte qu'elle a, au plafond bancaire d'avant (bankShare, sim/core.js), jusqu'à sa
// première réunion de fin juin, qui ouvre son premier pacte.
export function legacyPact(state, c) {
  const n = Math.max(PACT.charter, ownShips(state, c.id).length);
  return { ...newPact(state, c), stage: 'legacy', limit: n, prevLimit: n, bank: null };
}

// Navires que la compagnie peut avoir sans payer la part des actionnaires (ai.js, brains/base.js, l'écran).
// Les navires que compte le pacte : ceux gagnés au Trident (ship.gift, sim/trident/prizes.js) n'y sont pas, un prix ne coûte rien ;
// ni celui qu'on lui prête.
export const pactShips = (state, cid) => ownShips(state, cid).filter((s) => !s.gift);
export const pactRoom = (c) => c.pact?.limit ?? Infinity;
// Tentatives de rachat qu'il reste à la compagnie (sans pacte : aucune limite).
export const buysLeft = (c) => (c.pact ? c.pact.buys || 0 : Infinity);
// L'année de la prochaine réunion (fin juin) : celle-ci avant juillet, la suivante après.
export const meetingYear = (state) => { const d = dateOf(state.t); return d.getUTCFullYear() + (d.getUTCMonth() >= PACT.month ? 1 : 0); };
// Une promesse « rachats » est signée : ses tentatives viendront à la réunion qui la juge, si elle est tenue.
export const buysPledged = (c) => c.pact?.kind != null && c.pact.reward === 'buys';
// Quand une première offre sera possible, au plus tôt, pour qui n'a plus de tentative (« juillet 2029 ») : à la prochaine réunion si
// des rachats sont promis, sinon un an après celle où on les promettra. later : des navires promis d'abord, donc un an de plus.
// Une réunion ouverte (PACT.pickDays jours) est encore celle où l'on choisit.
export const buysFrom = (state, c, later = 0) => `${MONTHS[PACT.month]} ${meetingYear(state) - (c.pact?.open ? 1 : 0) + (buysPledged(c) ? 0 : 1) + later}`;
// Tentatives qu'accorde, à la réunion, une promesse « rachats » d'un palier selon son verdict final (outcome).
export const buysFor = (grade, tier) => (grade === 'kept' ? PACT.buys[tier] : grade === 'short' ? Math.max(0, PACT.buys[tier] - 1) : 0);
// Tentatives gagnées par la promesse jugée, qui attendent la signature de la prochaine (settle les remet alors).
export const grantedNext = (c) => { const v = c.pact?.open?.verdict; return v?.reward === 'buys' ? buysFor(outcome(c, v).grade, v.tier) : 0; };
// Part du bénéfice du mois prise pour k navires au-delà de la limite (k peut être une moyenne du mois) : jamais plus que
// le bénéfice entier.
export const cutShare = (k) => (k > 0 ? Math.min(1, PACT.cut * k * (k + 1) / 2) : 0);
// Résultat d'un mois (le même que l'impôt, sim/home.js taxDue : sans les rachats) ; base de la part des actionnaires :
// le bénéfice avant impôt et avant ce qui va déjà aux actionnaires.
const monthResult = (b) => bookTotal(b) - (b.rachats || 0) - (b.trident || 0); // ni rachats, ni prix du Trident
const cutBase = (b) => Math.max(0, monthResult(b) - (b.impots || 0) - (b.actionnaires || 0));
// Le bénéfice de l'exercice que lit le conseil (la promesse, la lettre de mars, la grille de la réunion ; choix du
// propriétaire 2026-12-21 : « make the benefit estimate, taking into account the value of traded goods », au prix payé) :
// les mois comptés, où la marchandise pas encore vendue vaut son prix d'achat comme dans tous les comptes (core.closeStock).
// Un achat n'est donc pas une perte avant la vente, et une cargaison achetée en juin, vendue en juillet, ne met que sa marge
// sur le nouvel exercice. live : avec le mois en cours, entamé.
const promiseProfit = (state, c, live) => c.pact.profit + (live ? monthResult(bookNow(state, c)) : 0);
// Réputation lue par le conseil : un navire de plus à repHigh, un de moins sous repLow (jamais sous +0).
const repShips = (c) => (c.reputation >= PACT.repHigh ? 1 : c.reputation < PACT.repLow ? -1 : 0);

// Le verdict appliqué, sans rien changer (la réunion le montre, settle le signe) : le verdict final (dédommagé, il
// devient « à la limite » ; deux « à la limite » de suite comptent comme une promesse rompue), la limite d'où part le pacte suivant,
// sa sanction, la mise sous surveillance.
export function outcome(c, verdict, makeGood = false) {
  const P = c.pact;
  // Une place de navire cédée au QG stratégique (sim/warroom.js, P.lent) revient à la réunion.
  let grade = verdict?.grade ?? null, base = P.limit + (P.lent || 0), pen = P.pen, watch = P.watch;
  if (grade === 'broken' && makeGood && verdict.makeGood != null) grade = 'short';
  if (grade === 'short' && P.chain === 'short') grade = 'broken';
  if (grade === 'short') pen = { ships: PACT.missShips, bank: 0 };
  if (grade === 'broken') { base = P.prevLimit; pen = { ships: P.deal?.miss ?? PACT.missShips, bank: PACT.missBank }; watch = watch || P.chain === 'broken'; }
  if (grade === 'kept') { pen = { ships: 0, bank: 0 }; watch = false; }
  return { grade, base, pen, watch };
}
// Ce qu'un palier donnerait (navires de plus, plafond), d'après un verdict appliqué (outcome) : sanction et mise sous
// surveillance comprises, réputation lue aujourd'hui.
// reward 'buys' : pas de navire de plus ; les tentatives viendront à la réunion suivante, si la promesse est tenue.
export function tierGives(c, tier, o, reward = 'ships') {
  const T = PACT.tiers[tier];
  const ships = reward === 'buys' || o.watch ? 0 : Math.max(0, T.ships - o.pen.ships + repShips(c));
  return { ships, bank: Math.max(PACT.floor, T.bank - o.pen.bank), buys: reward === 'buys' ? PACT.buys[tier] : 0 };
}

// ---------- Le navire vendu par le conseil ----------
// Une promesse rompue (o : le verdict appliqué, outcome, donc pas dédommagée) avec plus de navires que la limite où elle
// retombe (o.base), comptés le jour de la réunion (P.open.ships) : vendre un navire pendant les PACT.pickDays jours du
// choix n'y change rien ; revenir à cette limite avant la réunion l'évite, et le prix de ce navire-là reste au joueur.
export const saleDue = (o, ships) => o?.grade === 'broken' && ships > o.base;
// Les navires de la compagnie comptés à la réunion (une réunion ouverte avant cette règle : ceux d'aujourd'hui).
export const meetingShips = (state, c) => c.pact?.open?.ships ?? pactShips(state, c.id).length;
// Le navire que prend le conseil faute de choix : le dernier acheté.
export const boardPick = (state, c) => pactShips(state, c.id).sort((a, b) => (b.boughtT ?? 0) - (a.boughtT ?? 0) || b.id - a.id)[0] || null;
// Le navire que le conseil a mis en vente et pas encore vendu (il finit ce qu'il transporte, sans rien prendre de plus).
export const boardHeld = (state, ship) => !!ship && state.companies[ship.owner]?.pact?.sale?.id === ship.id;
const HELD_WHY = 'Le conseil a mis ce navire en vente : il ne prend plus rien et part dès que ses cales sont vides.';
// La vente forcée en cours sur ce navire (QG stratégique, sim/forcedsale.js ; state.war lu tel quel, sans importer le module), ou null.
export const forcedOn = (state, ship) => (ship && (state.war || []).find((m) => m.move === 'vente' && m.open && m.ship === ship.id)) || null;
// Pourquoi ce navire ne prend plus rien (null : il travaille comme les autres) : vendu par le conseil, ou parti de force, son
// préavis passé.
export const heldWhy = (state, ship) => (boardHeld(state, ship) ? HELD_WHY
  : ship?.lent && state.t >= ship.lent.until ? 'Prêté pour l\'été : il repart chez son propriétaire dès que ses cales sont vides.'
  : forcedOn(state, ship)?.leaving ? 'Vendu de force : ce navire ne prend plus rien et change de compagnie dès que ses cales sont vides.' : null);
// Libre d'être vendu : au port ou désarmé, sans travail en cours, cales vides (comme une vente, actions.sellShip).
export const saleFree = (ship) => (ship.status === 'port' || ship.status === 'laidup') && !ship.busyWhat && !hasCargo(ship) && !ship.seized && !ship.hijacked;
// La vente : le navire quitte la flotte, le prix va aux actionnaires (rien aux comptes de la compagnie, rien de rendu).
function boardSell(state, ctx, c, ship, notes = null) {
  const price = salePrice(state, ship);
  c.pact.sale = null;
  removeShip(state, ctx, ship, 'vendu par le conseil', 0);
  news(state, `Les actionnaires de ${c.name} vendent le ${ship.name} pour ${money(price)} et gardent le prix : promesse rompue.`, { company: c.id, kind: 'fleet' });
  if (c.human && notes) notes.push({ kind: 'pactSale', company: c.id, text: `Promesse rompue : le conseil a vendu le ${ship.name} pour ${money(price)} et garde le prix.` });
  return price;
}
// Chaque heure (game.stepHour, entre les navires et leurs ordres) : le navire mis en vente part dès qu'il est libre.
// Disparu entre-temps (naufrage, saisie, rachat de la compagnie) : le conseil n'en prend pas d'autre.
export function boardSales(state, ctx, notes) {
  for (const c of state.companies) {
    const S = c.pact?.sale;
    if (!S) continue;
    const ship = shipById(state, S.id);
    if (c.bankrupt || !ship || ship.owner !== c.id) { c.pact.sale = null; continue; }
    if (saleFree(ship)) boardSell(state, ctx, c, ship, notes);
  }
}

// La promesse d'un genre et d'un palier, chiffrée pour cette compagnie (worth : valeur des actifs au départ ; ask : ce
// qu'elle demande, celui des réglages, ou celui qui a été signé, goalNow).
const askOf = (kind, tier, hold) => (kind === 'respect' && hold ? PACT.hold : PACT.goal[kind])[tier];
export function goalOf(kind, tier, worth, hold, g = askOf(kind, tier, hold)) {
  if (kind === 'respect' && hold) return { need: g, hold: true };
  return kind === 'profit' || kind === 'dividend' ? { need: g * worth, money: true } : { need: g };
}

// Les termes d'une promesse à la signature (P.deal) : ce qu'elle demande, et les navires de moins au pacte suivant si elle
// est rompue. C'est eux que la réunion juge (sim/migrations.js pose ceux d'avant 2026-12-22 sur une promesse déjà signée).
const termsOf = (kind, tier, hold) => ({ ask: askOf(kind, tier, hold), miss: PACT.brokenShips[tier] });
const goalNow = (P) => goalOf(P.kind, P.tier, P.start.worth, P.hold, P.deal?.ask);
// Navires de moins, en mots.
export const attempts = (n) => (n > 1 ? `${n} tentatives de rachat` : `${n} tentative de rachat`);
export const fewer = (n) => (n > 1 ? `${n} navires de moins` : 'un navire de moins');

// Où en est la promesse de l'exercice (l'écran, les lettres, le verdict). final : à la réunion, le mois de juin déjà
// compté (le mois en cours, tout neuf, n'entre pas).
export function progress(state, c, final = false) {
  const P = c.pact;
  if (!P?.kind) return null;
  const G = goalNow(P);
  let have;
  if (P.kind === 'profit') have = promiseProfit(state, c, !final);
  else if (P.kind === 'dividend') have = final ? P.paid : Math.max(0, c.cash); // en cours d'exercice : ce que la trésorerie paierait aujourd'hui
  else if (P.kind === 'respect') have = G.hold ? c.reputation : c.reputation - P.start.rep;
  else have = (c.hon?.won ?? 0) - P.start.won;
  const ratio = have / Math.max(1e-9, G.need);
  const elapsed = Math.max(0, Math.min(1, (state.t - P.start.t) / (365 * D)));
  // En retard : sous le rythme (bénéfice, points, honneurs), sous le niveau à tenir (ou, parti de plus bas, sous le chemin
  // qui y mène : from, le niveau du départ), ou pas de quoi payer le dividende.
  const from = G.hold ? Math.min(G.need, P.start.rep) : 0;
  const behind = G.hold ? have < from + (G.need - from) * elapsed : P.kind === 'dividend' ? have < G.need : have < G.need * elapsed;
  return { ...G, have, ratio, elapsed, behind, from, kind: P.kind, tier: P.tier };
}
// La promesse en cours, à suivre toute l'année (l'onglet Bureau → Actionnaires, les notifications importantes ; choix
// du propriétaire 2026-12-21, « How can i follow up on this promise all year round? ») : ce qui s'annonce (tone : kept
// en bonne voie, short à la limite, broken en retard), ce qu'il reste à faire et les mois qui restent avant la réunion.
// Au rythme de l'exercice pour le bénéfice, la réputation et les honneurs ; la trésorerie d'aujourd'hui pour le dividende
// (ambre tant qu'il reste du temps, jugé sur la part qu'elle couvre à partir de mars, la lettre « à prévoir »).
export function track(state, c) {
  const P = c.pact, p = progress(state, c);
  if (!p) return null;
  const left = Math.max(0, p.need - p.have), months = Math.max(1, Math.round((1 - p.elapsed) * 12));
  const share = (r) => (r >= 1 ? 'kept' : r >= PACT.short ? 'short' : 'broken');
  let tone;
  if (p.hold) {
    const end = p.from < p.need ? p.from + (p.have - p.from) / Math.max(0.05, p.elapsed) : p.have; // au même rythme, ou le niveau d'aujourd'hui
    tone = !p.behind ? 'kept' : end >= p.need - PACT.holdShort ? 'short' : 'broken';
  } else if (p.kind === 'dividend') tone = p.have >= p.need ? 'kept' : dateOf(state.t).getUTCMonth() < PACT.provide || dateOf(state.t).getUTCMonth() >= PACT.month ? 'short' : share(p.have / p.need);
  else if (!p.behind) tone = 'kept';
  else {
    const end = p.have / Math.max(0.05, p.elapsed); // au même rythme, à la fin de l'exercice
    tone = p.kind === 'honours' ? (end >= p.need - 1 ? 'short' : 'broken') : share(end / p.need) === 'kept' ? 'short' : share(end / p.need);
  }
  if (tone === 'short' && P.chain === 'short') tone = 'broken'; // une deuxième « à la limite » de suite compterait comme rompu
  return { ...p, left, months, tone };
}
// Le verdict d'une promesse (sans la règle « deux à la limite de suite », appliquée par settle).
function gradeOf(c, p) {
  if (p.hold) return p.have >= p.need ? 'kept' : p.have >= p.need - PACT.holdShort ? 'short' : 'broken';
  if (p.kind === 'honours') return p.have >= p.need ? 'kept' : p.have >= p.need - 1 ? 'short' : 'broken';
  if (p.ratio >= 1 || (c.reputation >= PACT.repHigh && p.ratio >= PACT.repKept)) return 'kept';
  return p.ratio >= PACT.short ? 'short' : 'broken';
}
// Le dédommagement (bénéfice et dividende seulement : le respect et les honneurs ne s'achètent pas) : ce qui manque,
// fois PACT.makeGood. Rien après un « à la limite » : le second de suite compterait comme rompu de toute façon.
function makeGoodPrice(P, p, grade) {
  if (grade !== 'broken' || !p.money || P.chain === 'short') return null;
  return Math.round(Math.max(0, p.need - p.have) * PACT.makeGood);
}
// Ce que coûtera la réunion de fin juin (lettre de mars, notifications, onglet) : pour une promesse d'argent seulement,
// le dividende promis face à la trésorerie d'aujourd'hui, ou le bénéfice de l'exercice porté à douze mois au même rythme
// (mois comptés seulement). grade : le verdict qui s'annonce, règle des deux « à la limite » comprise ; save : le dédommagement
// d'une promesse qui finirait rompue (null si rien ne la rachèterait) ; pay : ce qu'il faut mettre de côté pour la
// réunion (le dividende entier, moins cher que de le rattraper ; ou, pour le bénéfice, le dédommagement).
export function provision(state, c) {
  const P = c.pact;
  if (!P?.kind || P.open || (P.kind !== 'profit' && P.kind !== 'dividend')) return null;
  const { need } = goalNow(P);
  let have;
  if (P.kind === 'dividend') have = Math.max(0, c.cash);
  else {
    const months = monthsIn(state, P);
    if (months < 1) return null; // pas encore un mois compté : pas d'estimation
    have = (promiseProfit(state, c, false) / months) * 12;
  }
  const ratio = have / Math.max(1e-9, need);
  let grade = ratio >= 1 || (c.reputation >= PACT.repHigh && ratio >= PACT.repKept) ? 'kept' : ratio >= PACT.short ? 'short' : 'broken';
  const second = grade === 'short' && P.chain === 'short'; // une deuxième « à la limite » de suite : rompue, sans rachat
  if (second) grade = 'broken';
  const lack = Math.max(0, need - have);
  const save = grade === 'broken' && P.chain !== 'short' ? Math.round(lack * PACT.makeGood) : null;
  const pay = P.kind === 'dividend' ? need : save ?? 0;
  return { kind: P.kind, need, have, lack, grade, second, save, pay, cash: Math.max(0, c.cash) };
}
// Le verdict qui s'annonce, en une phrase (lettre de mars).
function provisionSay(v) {
  if (v.second) return 'Ce serait une deuxième promesse à la limite de suite : une promesse rompue, que le conseil ne laisse pas racheter.';
  if (v.grade === 'kept') return 'Promesse tenue : rien à prévoir pour la réunion.';
  if (v.grade === 'short') return 'Promesse à la limite : rien à payer, mais le prochain pacte donnera un navire de moins à chaque palier.';
  if (v.save == null) return 'Promesse rompue, et après une promesse à la limite le conseil ne la laisse pas racheter.';
  if (v.kind === 'dividend') return `Promesse rompue : la sauver à la réunion coûterait ensuite ${money(v.save)} de plus (ce qui manquerait, ${money(v.lack)}, fois ${numMax1(PACT.makeGood)}).`;
  return `Promesse rompue : pour la sauver à la réunion, prévoyez environ ${money(v.save)} (ce qui manquera, ${money(v.lack)}, fois ${numMax1(PACT.makeGood)}).`;
}
// La lettre de mars : ce que coûtera la réunion.
function provisionLetter(v, left) {
  const body = v.kind === 'dividend'
    ? (v.lack <= 0
      ? `le 1er juillet, nous prélevons le dividende promis, ${money(v.need)}. Votre trésorerie aujourd'hui : ${money(v.cash)}. Gardez cette somme de côté.`
      : `le 1er juillet, nous prélevons le dividende promis, ${money(v.need)}. Votre trésorerie aujourd'hui : ${money(v.cash)}, il manque ${money(v.lack)}. ${provisionSay(v)}`)
    : `à ce rythme, votre bénéfice finira l'exercice vers ${money(v.have)} sur les ${money(v.need)} promis. ${provisionSay(v)}`;
  return `Lettre du conseil, ${left} mois avant la réunion : ${body}`;
}
// Ce que risque la flotte d'aujourd'hui si la promesse en cours finit rompue (saleDue) : rien, ou la phrase qui le dit
// (lettre de mars, notifications importantes), avec la façon de l'éviter (règle n° 1).
export function saleWarn(state, c) {
  const P = c.pact, n = pactShips(state, c.id).length;
  return P?.kind && !P.sale && n > P.prevLimit
    ? `Rompue, elle coûterait aussi un navire : avec ${n} navires pour une limite revenue à ${P.prevLimit}, le conseil en vendrait un, celui que vous désignerez, et garderait le prix. Revenir à ${P.prevLimit} navires avant la réunion l'évite.`
    : '';
}

// Jugement de fin d'exercice : le dividende promis est versé (ce que la trésorerie permet), puis le verdict.
function judge(state, c) {
  const P = c.pact;
  if (P.kind === 'dividend') {
    const { need } = goalNow(P), pay = Math.min(need, Math.max(0, c.cash));
    c.cash -= pay; // une distribution, pas une dépense : hors des comptes (comme un remboursement d'emprunt)
    P.paid = pay;
  }
  const p = progress(state, c, true), grade = gradeOf(c, p);
  return { grade, kind: P.kind, tier: P.tier, reward: P.reward || 'ships', have: p.have, need: p.need, ratio: p.ratio, hold: !!p.hold, money: !!p.money, makeGood: makeGoodPrice(P, p, grade) };
}
// Ce que la compagnie a fait de l'exercice clos, pour chaque genre de promesse : ce que montre la réunion (« l'an
// dernier »), et ce que lit l'ordinateur pour choisir. Bénéfice et trésorerie en part des actifs d'aujourd'hui, la base
// de la promesse qui s'ouvre : rapporté aux actifs du début de l'exercice clos, plus petits pour une compagnie qui a
// grandi, le bénéfice disait « sûre » une promesse qui ne l'était pas. Un exercice plus court qu'un an (la première
// réunion, de janvier à juin ; l'écran en cours d'exercice) est porté à douze mois au même rythme (bénéfice, points de
// réputation gagnés, honneurs) : sans cela, toute promesse aurait l'air « risquée » à la première réunion. Le bénéfice
// est celui que lit le conseil (promiseProfit : la marchandise pas encore vendue comptée au prix payé).
export function yearStats(state, c, live = false) {
  const P = c.pact, S = P.start, worth = Math.max(1e6, assetWorth(state, c.id) || 0);
  const months = monthsIn(state, P), k = months >= 1 && months < 12 ? 12 / months : 1;
  const profit = promiseProfit(state, c, live && months < 1); // le mois en cours, entamé, ne se porte pas à l'année
  return {
    profit: (profit * k) / worth, repGain: (c.reputation - S.rep) * k, rep: c.reputation, won: ((c.hon?.won ?? 0) - S.won) * k,
    cash: Math.max(0, netCash(state, c)) / worth,
  };
}
// Ce qu'aurait reçu l'exercice clos pour une promesse (la couleur de chaque case de la grille, ui/pact.js) : le verdict,
// aux seuils de gradeOf (« à la limite » à PACT.short, à une distinction ou à PACT.holdShort points près ; 90 % suffisent à
// PACT.repHigh de réputation), et où il en était (have sur need, dans l'unité de la promesse ; le dividende lit le
// meilleur du bénéfice et de la trésorerie nette, comme risky).
export function lastYear(kind, tier, stats) {
  if (kind === 'respect' && stats.rep >= PACT.holdFrom) {
    // Pas encore au premier niveau (80 à 84) : là où mènerait une année comme celle-ci.
    const need = PACT.hold[tier], have = stats.rep >= PACT.hold[0] ? stats.rep : Math.min(100, stats.rep + Math.max(0, stats.repGain));
    return { have, need, ratio: have / need, hold: true, grade: have >= need ? 'kept' : have >= need - PACT.holdShort ? 'short' : 'broken' };
  }
  const need = PACT.goal[kind][tier];
  const have = kind === 'profit' ? stats.profit : kind === 'dividend' ? Math.max(stats.profit, stats.cash) : kind === 'respect' ? stats.repGain : stats.won;
  const ratio = have / need, cash = kind === 'dividend' ? stats.cash : null;
  const grade = kind === 'honours' ? (have >= need ? 'kept' : have >= need - 1 ? 'short' : 'broken')
    : ratio >= 1 || (stats.rep >= PACT.repHigh && ratio >= PACT.repKept) ? 'kept' : ratio >= PACT.short ? 'short' : 'broken';
  return { have, need, ratio, grade, cash };
}
// Une promesse que l'exercice clos n'aurait pas tenue : « risqué » à la réunion.
export function risky(kind, tier, stats) {
  const g = PACT.goal[kind][tier];
  if (kind === 'profit') return stats.profit < g;
  if (kind === 'dividend') return Math.max(stats.profit, stats.cash) < g;
  if (kind === 'respect') return stats.rep >= PACT.holdFrom ? lastYear(kind, tier, stats).grade !== 'kept' : stats.repGain < g;
  return stats.won < g;
}

// ---------- Réunion de fin juin ----------
function meeting(state, c, notes) {
  const P = c.pact, first = P.stage === 'charter'; // an 1 : le conseil se présente et demande la première promesse
  const verdict = P.kind ? judge(state, c) : null, stats = yearStats(state, c), start = snap(state, c);
  // Un joueur, et un dirigeant de l'ordinateur (son cerveau choisit comme un joueur, sim/brains/base.js pact) : la réunion
  // reste ouverte PACT.pickDays jours.
  if (c.human || c.ai?.leader) {
    P.open = { until: state.t + PACT.pickDays * D, verdict, stats, start, ships: pactShips(state, c.id).length }; // ships : la flotte comptée ce jour (saleDue)
    if (c.human) {
      notes.push({ kind: 'pactMeeting', company: c.id, first, text: first ? 'Réunion des actionnaires : le conseil se présente et vous demande votre première promesse.'
        : verdict ? `Réunion des actionnaires : promesse ${GRADE_NAMES[verdict.grade]}. Choisissez celle de l'exercice qui s'ouvre.` : 'Réunion des actionnaires : choisissez votre promesse pour l\'exercice qui s\'ouvre.' });
    }
    return;
  }
  // L'ordinateur : il dédommage s'il en a largement les moyens, puis choisit d'après son exercice clos.
  // Si le conseil vend un navire (saleDue), il lui désigne le moins cher, comme le ferait un joueur qui limite sa perte.
  const pay = verdict?.makeGood != null && netCash(state, c) >= verdict.makeGood * 2 && c.cash >= verdict.makeGood;
  const cheap = ownShips(state, c.id).map((s) => ({ s, p: salePrice(state, s) })).sort((a, b) => a.p - b.p)[0]?.s;
  settle(state, c, { verdict, start, makeGood: pay, ship: cheap?.id ?? null, ...aiPick(state, c, stats) });
}
// Choix de l'ordinateur sans dirigeant (lu de son propre exercice, sans bascule à date fixe) : le palier le plus haut
// qu'il aurait tenu, dans le genre qui lui ressemble à palier égal ; aucune promesse s'il n'aurait rien tenu. Une
// conquérante promet des rachats quand un concurrent est en vue (PACT.aiSight de la taille requise : sizeOk). Les
// dirigeants et les joueurs experts choisissent avec leur armateur (sim/brains/base.js pact, doc 16).
const TASTE = { conquerant: 'profit', vertueux: 'respect', ombre: 'honours', batisseur: 'honours' };
let sizeOk = () => false; // posé par sim/takeover.js (pas d'import dans ce sens : takeover.js lit le pacte)
export const setBuySight = (fn) => { sizeOk = fn; };
function aiPick(state, c, stats) {
  const first = TASTE[c.ai?.leaning], order = [first, ...PACT_KINDS.filter((k) => k !== first)].filter(Boolean);
  const reward = c.ai?.leaning === 'conquerant' && sizeOk(state, c, PACT.aiSight) ? 'buys' : 'ships';
  for (let tier = c.pact.watch ? 0 : 2; tier >= 0; tier--) {
    const kind = order.find((k) => !risky(k, tier, stats));
    if (kind) return { kind, tier, reward };
  }
  return { kind: null, tier: null };
}
// La réunion se clôt : dédommagement éventuel, verdict appliqué, nouveau pacte signé (ou aucune promesse).
// ship : le navire cédé au conseil si la promesse est rompue avec une flotte au-delà de la limite (saleDue) ; sans lui,
// ou s'il n'est pas à la compagnie, le dernier acheté (boardPick). Une vente d'avant qui attend encore : pas de seconde.
function settle(state, c, { verdict, start, makeGood = false, kind = null, tier = null, reward = 'ships', ship = null }) {
  const P = c.pact, pay = !!makeGood && verdict?.makeGood != null && verdict.grade === 'broken' && c.cash >= verdict.makeGood;
  const o = outcome(c, verdict, pay);
  const sold = !P.sale && saleDue(o, meetingShips(state, c)) ? ownShips(state, c.id).find((s) => s.id === ship) || boardPick(state, c) : null;
  // Les tentatives de rachat : une promesse « rachats » jugée en accorde selon son verdict, en plus de celles qui restent
  // (choix du propriétaire 2026-12-24 ; elles expiraient en juin, et 108 sur 131 n'avaient jamais servi).
  const buys = verdict?.reward === 'buys' ? buysFor(o.grade, verdict.tier) : 0;
  P.buys = (P.buys || 0) + buys;
  if (pay) book(state, c, -verdict.makeGood, 'actionnaires');
  if (o.grade === 'broken') {
    changeTrust(c, -PACT.brokenTrust, 'promesse rompue');
    news(state, `${c.name} manque la promesse faite à ses actionnaires : ses limites baissent.`, { company: c.id, kind: 'event' });
  }
  P.chain = o.grade;
  if (o.grade) P.last = { grade: o.grade, kind: verdict.kind, tier: verdict.tier, reward: verdict.reward, buys, have: verdict.have, need: verdict.need, hold: verdict.hold, money: verdict.money, paid: pay ? verdict.makeGood : 0, sold: sold?.name ?? null, year: dateOf(state.t).getUTCFullYear() };
  P.pen = o.pen; P.watch = o.watch;
  if (o.watch && tier != null) tier = 0; // sous surveillance : le palier prudent seulement
  P.stage = 'pact';
  P.lent = 0;
  P.prevLimit = o.base;
  if (kind == null) Object.assign(P, { kind: null, tier: null, deal: null, reward: 'ships', limit: o.base, bank: PACT.floor }); // la sanction attend la prochaine promesse
  else {
    const G = tierGives(c, tier, o, reward);
    // Une promesse « rachats » laisse la sanction d'un verdict à la limite ou rompu (navires de moins) au prochain pacte à navires.
    Object.assign(P, { kind, tier, reward, limit: o.base + G.ships, bank: G.bank, pen: reward === 'buys' ? { ships: o.pen.ships, bank: 0 } : { ships: 0, bank: 0 } });
  }
  Object.assign(P, empty(), { start: start || snap(state, c) });
  P.hold = kind === 'respect' && P.start.rep >= PACT.holdFrom;
  if (kind != null) P.deal = termsOf(kind, tier, P.hold);
  if (sold) P.sale = { id: sold.id, name: sold.name, t: state.t }; // vendu dès qu'il est libre (boardSales, à l'heure qui suit au plus tôt)
  return o.grade;
}
// Le choix du joueur, à la réunion (ui/pact.js) : verdict appliqué, promesse signée pour l'exercice.
export function pickPact(state, cid, { kind = null, tier = null, makeGood = false, reward = 'ships', ship = null } = {}) {
  const c = state.companies[cid], P = c?.pact;
  if (!P?.open) return { ok: false, msg: 'Pas de réunion en cours.' };
  if (kind != null && (!PACT_KINDS.includes(kind) || !PACT.tiers[tier] || !REWARDS.includes(reward))) return { ok: false, msg: 'Promesse inconnue.' };
  if (makeGood && P.open.verdict?.makeGood != null && c.cash < P.open.verdict.makeGood) return { ok: false, msg: 'Pas assez de trésorerie pour dédommager.' };
  const { verdict, start } = P.open;
  settle(state, c, { verdict, start, makeGood, kind, tier, reward, ship });
  return { ok: true, buys: P.buys, sold: P.sale?.t === state.t ? P.sale : null };
}

// ---------- Chaque jour ----------
// Le 1er du mois (après game.monthly, qui a clos le mois) : le bénéfice de l'exercice, la part des actionnaires sur les
// navires au-delà de la limite (en moyenne sur le mois), la réunion de fin juin, les lettres du conseil. Chaque jour :
// les navires au-delà de la limite, et la fin du délai de choix d'un joueur.
export function pactDaily(state, notes) {
  const d = dateOf(state.t);
  for (const c of state.companies) {
    const P = c.pact;
    if (c.bankrupt || !P) continue;
    if (d.getUTCDate() === 1 && state.t > 0) {
      const L = c.lastMonth || {};
      P.profit += monthResult(L);
      const k = P.days ? P.over / P.days : 0, cut = Math.round(cutBase(L) * cutShare(k));
      P.over = 0; P.days = 0;
      if (cut > 0) book(state, c, -cut, 'actionnaires');
      P.lastCut = { k, share: cutShare(k), amount: cut };
      const m = d.getUTCMonth();
      if (m === PACT.month) meeting(state, c, notes);
      else if (m === PACT.provide && c.human && !P.wrote[m]) { // mars : ce que coûtera la réunion, quel que soit le rythme
        const v = provision(state, c);
        const sale = v?.grade === 'broken' ? saleWarn(state, c) : '';
        if (v) { P.wrote[m] = true; notes.push({ kind: 'pactLetter', company: c.id, text: sale ? `${provisionLetter(v, (PACT.month - m + 12) % 12)} ${sale}` : provisionLetter(v, (PACT.month - m + 12) % 12) }); }
      } else if (PACT.letters[m] && c.human && P.kind && !P.wrote[m]) {
        const p = progress(state, c);
        if (p.behind) { P.wrote[m] = true; notes.push({ kind: 'pactLetter', company: c.id, text: letterText(state, c, p, PACT.letters[m]) }); }
      }
    }
    P.over += Math.max(0, pactShips(state, c.id).length - P.limit);
    P.days += 1;
    if (P.open && state.t >= P.open.until) { // faute de choix : aucune promesse cette année
      const grade = settle(state, c, { verdict: P.open.verdict, start: P.open.start });
      const sold = P.sale?.t === state.t ? P.sale.name : null; // sans choix : le dernier navire acheté (boardPick)
      if (c.human) notes.push({ kind: 'pactAuto', company: c.id, text: sold
        ? `Faute de réponse au conseil, aucune promesse cette année. Promesse de l'an dernier rompue : votre limite revient à ${P.limit} navires, la banque prête ${pctOf(P.bank)} de la flotte. Le conseil vend le ${sold}, votre dernier navire acheté, dès qu'il est libre, et garde le prix.`
        : grade === 'broken'
          ? `Faute de réponse au conseil, aucune promesse cette année. Promesse de l'an dernier rompue : votre limite revient à ${P.limit} navires, la banque prête ${pctOf(P.bank)} de la flotte.`
          : `Faute de réponse au conseil, aucune promesse cette année : votre limite reste à ${P.limit} navires, la banque prête ${pctOf(P.bank)} de la flotte.` });
    }
  }
}

// Ce que coûterait de manquer la promesse (lettres, écran).
// Avec le navire que vendrait le conseil (saleDue) : chiffré sur la flotte d'aujourd'hui quand elle dépasse la limite où
// la promesse retomberait, sinon la règle en une phrase.
export function missText(state, c) {
  const P = c.pact, n = pactShips(state, c.id).length;
  const fall = P.prevLimit < P.limit ? `votre limite reviendrait à ${P.prevLimit} navires` : `votre limite resterait à ${P.limit} navires`;
  const sale = n > P.prevLimit
    ? `Avec ${n} navires le jour de la réunion, le conseil en vendrait un, celui que vous désignerez, et garderait le prix.`
    : `Avec plus de ${P.prevLimit} navires le jour de la réunion, le conseil en vendrait un et garderait le prix.`;
  return `Promesse rompue : ${fall}, le pacte suivant donnerait ${fewer(P.deal?.miss ?? PACT.missShips)} à chaque palier et ${Math.round(PACT.missBank * 100)} points de moins de plafond bancaire, confiance −${PACT.brokenTrust}. ${sale}`;
}
// Ce qui manque, en mots (lettres, écran).
export function gapText(p) {
  if (p.money) return `${money(Math.max(0, p.need - p.have))} manquent sur ${money(p.need)}`;
  if (p.hold) return `réputation ${Math.floor(p.have)}, il faut tenir ${p.need}`;
  if (p.kind === 'respect') { const n = Math.max(0, Math.floor(p.have)); return n > 1 ? `${n} points gagnés sur ${p.need}` : `${n} point gagné sur ${p.need}`; }
  const n = Math.max(0, p.have);
  return n > 1 ? `${n} distinctions gagnées sur ${p.need}` : `${n} distinction gagnée sur ${p.need}`;
}
function letterText(state, c, p, left) {
  return `Lettre du conseil, ${left} mois avant la réunion : votre promesse (${KIND_NAMES[p.kind]}, ${PACT.tiers[p.tier].id}) prend du retard : ${gapText(p)}. ${missText(state, c)} Le conseil n'entend pas d'excuses.`;
}
// La part des actionnaires d'un navire de plus (rang : la place qu'il aurait dans la flotte), pour l'écran.
export function cutAt(c, rank) {
  const k = Math.max(0, rank - pactRoom(c));
  return { k, share: cutShare(k), more: cutShare(k) - cutShare(k - 1) };
}
