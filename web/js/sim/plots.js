// Coups bas entre compagnies.
//  - Campagnes contre un concurrent (choix du propriétaire, 2026-12-07 : une seule manœuvre au lieu de neuf coups) :
//    un front (ses navires, par la Mafia ; ses clients ; son image), un cran (avertissement, offensive, guerre
//    ouverte), ou une campagne commune à deux. Prix et effet suivent la valeur nette de la cible ; elle perd environ
//    deux fois ce qui a été payé en deux mois, coup après coup, où que soient ses navires (se pousser n'y change rien).
//  - Débauchage d'un chargeur : de l'argent pour qu'il rompe avec son partenaire fidèle.
//  - Informateurs : qui mène une campagne contre vous, quels navires rivaux cachent un colis (et
//    dénonciation à la douane, avec une prime si la saisie a lieu).
// Règle du jeu (règle n° 1) : la cible apprend aussitôt le front, ce qui l'attend, jusqu'à quand et le prix pour parer ;
// chaque coup est rapporté aux deux camps ; l'informateur dit qui est derrière. Toute campagne peut s'ébruiter :
// scandale, vertu, amende, et la cible sait.
import { PORTS } from '../data/ports.js';
import { CLIENTS } from '../data/clients.js';
import { corruption } from '../data/sanctions.js';
import { HOURS_PER_DAY, formatDate } from './util.js';
import { book, news, changeReputation, changeVirtue, shipLog, shipsOf, portName, rivalsOf, netWorth, assetWorth } from './core.js';
import { mafiaTies } from './mafia.js';
import { VICTORY_KINDS, victoryOn, victoryProgress } from './victory.js';
import { relationOf, clientRel, LOYAL } from './clients.js';
import { piracyZoneAt, piracyNow } from './piracy.js';
import { onHostile, onDealt } from './honours.js';
import { leakK, parryK, pressK } from './perks.js';
import { money, pctOf, numMax1 } from './format.js';
import { familyOn, familyEnd } from './order.js';
import { styleOf, aiMisses, AI_STYLE_NEUTRAL, STYLE_SAFE_CASH } from '../data/aistyles.js';
import { leaderSay } from './leadersay.js';

const D = HOURS_PER_DAY;
export const CORRUPT_MIN = 0.15; // corruption d'un port à partir de laquelle ses fonctionnaires se laissent acheter
export const EXPOSE = { poach: 0.15 }; // débauchage d'un chargeur : risque que l'affaire s'ébruite
export const SCANDAL = { poach: { rep: 6, fine: 0 } };
export const TIP_DETECT = 0.8; // fouille quasi certaine d'un navire dénoncé
export const TIP_REWARD = 0.15; // prime de l'informateur : part de l'amende
export const TIP_DAYS = 60;
// Dénoncer une cargaison noire (choix du propriétaire 2026-12-09 : l'outil d'une compagnie honnête contre l'ombre, « it
// needs to be reasonable ») : × k les chances de fouille, au plus cap (jamais moins que sans tuyau), pendant days jours ;
// prix fixe, vertu gagnée, une fois par an et par rivale, un seul tuyau à la fois sur une compagnie.
export const TIP_DARK = { k: 1.5, cap: 0.6, days: 60, price: 3e6, virtue: 2, every: 365 };

export const intelPrice = (port) => Math.round((60000 + 60000 * (1 - corruption(PORTS[port].flag))) / 10000) * 10000;

export const activePlots = (state) => (state.plots || []).filter((p) => p.until > state.t);
export const plotsAgainst = (state, cid) => activePlots(state).filter((p) => p.target === cid);
// Les campagnes d'une compagnie, commune comprise (son associée en est aussi).
export const payersOf = (p) => (p.partner != null ? [p.by, p.partner] : [p.by]);
export const plotsBy = (state, cid) => activePlots(state).filter((p) => payersOf(p).includes(cid));

// Messages différés : ils partent avec la prochaine journée (la cible peut être en train de jouer, ou ce peut être une IA).
function queue(state, company, kind, text, extra = {}) {
  if (!company?.human) return;
  (state.queuedNotes ??= []).push({ kind, company: company.id, text, ...extra });
}

// ---------- Campagnes (victoire 🚩 → Concurrents) ----------
// Réglages de départ, à mesurer avec le fil de l'équilibrage (choix du propriétaire : B + campagne commune à 250 %).
export const CAMPAIGN = {
  days: 60,
  // Par cran : part de la valeur nette de la cible payée par chaque commanditaire, vertu perdue à coup sûr par chacun,
  // risque de fuite, nombre de coups portés, vertu perdue et part de son prix payée en amende si l'affaire s'ébruite.
  steps: [
    null,
    { name: 'Avertissement', share: 0.005, virtue: 2, expose: 0.15, hits: 2, scandal: 8 },
    { name: 'Offensive', share: 0.01, virtue: 4, expose: 0.25, hits: 3, scandal: 10 },
    { name: 'Guerre ouverte', share: 0.02, virtue: 6, expose: 0.35, hits: 4, scandal: 12 },
    { name: 'Campagne commune', share: 0.02, virtue: 6, expose: 0.35, hits: 6, scandal: 12, joint: true },
  ],
  impact: [1.4, 2.6], // ce que perd la cible, en fois ce qui a été payé (≈ ×2, tiré à la commande)
  jointBoost: 2.5, // campagne commune : 250 % d'une guerre ouverte (choix du propriétaire, 2026-12-07)
  image: [0, 4, 8, 12, 30], // front de l'image : points de confiance et de vertu perdus, par cran
  worthFloor: 5e6, // valeur nette minimale comptée pour le prix (une compagnie à zéro n'est pas gratuite à frapper)
  fine: 0.5, // fuite : amende = cette part de ce que chacun a payé
  partnerCash: 3, // une IA ne s'associe que si elle a trois fois sa part en caisse
  aiJoint: 0.75, // une IA propose une campagne commune contre la compagnie la plus proche d'une victoire, dès 75 %
  inviteDays: 10, // délai pour répondre à une invitation
  // Front de ses navires : les liens avec la Mafia frappent plus fort, selon les étoiles du commanditaire auprès des gangs
  // (sim/mafia.js MAFIA.ties : +5 % par étoile au-dessus de la première, tous gangs confondus, jusqu'à +80 %, choix du
  // propriétaire 2026-12-10, à la place de l'infamie) ; à deux, chacune apporte ses liens pour sa moitié (2026-12-07).
};
export const FRONTS = {
  ships: { name: 'Ses navires', icon: '🕴', line: 'La Mafia : retenues, pirates, sabotage, là où vont ses navires', ships: true },
  clients: { name: 'Ses clients', icon: '📉', line: 'Fret moins payé, là où chargent ses navires', ships: true },
  image: { name: 'Son image', icon: '📰', line: 'Confiance et vertu en baisse ; ses actionnaires résistent moins à un rachat', ships: false },
};
export const FRONT_IDS = Object.keys(FRONTS);
// Ce que vise une campagne, vu par sa cible (« contre vos navires »).
export const FRONT_YOURS = { ships: 'vos navires', clients: 'vos clients', image: 'votre image' };
const round10k = (v) => Math.round(v / 10000) * 10000;

// Prix payé par chaque commanditaire (une campagne commune : chacun le prix d'une guerre ouverte).
export function campaignPrice(state, target, step) {
  const S = CAMPAIGN.steps[step];
  return Math.max(10000, round10k(S.share * Math.max(CAMPAIGN.worthFloor, assetWorth(state, target))));
}
// Ce qu'on peut annoncer avant de payer : prix, ce que la cible devrait perdre (fourchette), ce que coûte la campagne.
// `by` : les commanditaires (ids), pour leurs liens avec la Mafia.
export function campaignForecast(state, target, step, front, by = []) {
  const S = CAMPAIGN.steps[step];
  const price = campaignPrice(state, target, step);
  const payers = S.joint ? 2 : 1;
  const mafia = front === 'ships' && by.length ? by.reduce((a, id) => a + mafiaTies(state.companies[id]), 0) / by.length : 0;
  const base = (S.joint ? CAMPAIGN.jointBoost * price : price) * (1 + mafia);
  // Méfaits des commanditaires (sim/perks.js) : « Le marionnettiste » s'ébruite moins, parer « Le fossoyeur » coûte plus
  // cher à la cible (counter : ce qu'elle paie pour parer ; sans eux, ce que la campagne a coûté). Fixés au lancement.
  // Contre une compagnie de la liste noire, l'ennemi public (choix du propriétaire 2026-12-09) : une campagne propre, sans
  // vertu perdue ni scandale possible, et qui ne compte pas comme un coup bas.
  const clean = !!state.companies[target]?.blacklisted;
  const out = { price, payers, paid: price * payers, counter: round10k(price * payers * parryK(state, by)), clean, virtue: clean ? 0 : S.virtue, expose: clean ? 0 : S.expose * leakK(state, by), hits: S.hits, days: CAMPAIGN.days };
  // « Grand pavois » de la cible (sim/perks.js) : la presse la touche moitié moins, fixé au lancement comme le reste.
  if (front === 'image') return { ...out, points: Math.round(CAMPAIGN.image[step] * pressK(state.companies[target])) };
  return { ...out, mafia, lo: base * CAMPAIGN.impact[0], hi: base * CAMPAIGN.impact[1], mid: base * (CAMPAIGN.impact[0] + CAMPAIGN.impact[1]) / 2 };
}

// Une compagnie de l'ordinateur accepte-t-elle de s'associer ? (la réponse se voit avant de payer)
export function partnerAnswer(state, partnerId, targetId, byId) {
  const pa = state.companies[partnerId], tg = state.companies[targetId];
  if (!pa || pa.bankrupt || !tg || partnerId === targetId || partnerId === byId) return { ok: false, why: 'Associée impossible.' };
  if (pa.human) return { ok: false, why: 'Un autre joueur ne peut pas encore être invité.' };
  if (pa.ai?.leaning === 'vertueux' && !tg.blacklisted) return { ok: false, why: `${pa.name} refuse : une compagnie vertueuse ne mène pas de campagne, sauf contre la liste noire.` };
  const price = campaignPrice(state, targetId, 4);
  if (pa.cash < price * CAMPAIGN.partnerCash) return { ok: false, why: `${pa.name} refuse : elle n'en a pas les moyens.` };
  if (activePlots(state).some((p) => p.target === targetId && payersOf(p).includes(partnerId))) return { ok: false, why: `${pa.name} mène déjà sa propre campagne contre ${tg.name}.` };
  if (!aheadOf(state, tg, pa)) return { ok: false, why: `${pa.name} refuse : ${tg.name} ne la dépasse pas.` };
  return { ok: true, why: `${pa.name} est partante.` };
}
// La cible la dépasse : plus riche, ou plus proche d'une victoire (60 % et plus).
function aheadOf(state, tg, c) {
  if (netWorth(state, tg.id) > netWorth(state, c.id)) return true;
  return VICTORY_KINDS.some((k) => victoryOn(state, k) && victoryProgress(state, tg, k).frac >= 0.6);
}

// Peut-on lancer cette campagne ? (raison sinon). `accepted` : l'associée, un joueur, a déjà dit oui (invitation).
export function campaignCheck(state, byId, { target, front, step, partner = null, accepted = false }) {
  const by = state.companies[byId], tg = state.companies[target], S = CAMPAIGN.steps[step], F = FRONTS[front];
  if (!by || !tg || tg.bankrupt || target === byId || !S || !F) return 'Cible invalide.';
  if (F.ships && !shipsOf(state, target).length) return `${tg.name} n'a aucun navire : ce front ne peut rien contre elle.`;
  if (activePlots(state).some((p) => p.target === target && payersOf(p).includes(byId))) return `Vous menez déjà une campagne contre ${tg.name}.`;
  const price = campaignPrice(state, target, step);
  if (S.joint) {
    if (partner == null) return 'Choisissez une associée.';
    const pa = state.companies[partner];
    if (accepted) {
      if (!pa || pa.bankrupt || pa.cash < price) return 'Votre associée ne peut plus payer sa part.';
      if (activePlots(state).some((p) => p.target === target && payersOf(p).includes(partner))) return `${pa.name} mène déjà une campagne contre ${tg.name}.`;
    } else {
      const a = partnerAnswer(state, partner, target, byId);
      if (!a.ok) return a.why;
    }
  }
  if (by.cash < price) return `Il faut ${money(price)} en caisse ; vous avez ${money(Math.max(0, by.cash))}.`;
  return null;
}
// Lancer une campagne (et la campagne commune : l'associée paie sa part en même temps).
export function orderCampaign(state, rng, byId, opts) {
  const { target, front, step, partner = null } = opts;
  const why = campaignCheck(state, byId, opts);
  if (why) return { ok: false, msg: why };
  const S = CAMPAIGN.steps[step], tg = state.companies[target];
  const payers = S.joint ? [byId, partner] : [byId];
  const f = campaignForecast(state, target, step, front, payers);
  for (const id of payers) {
    const c = state.companies[id];
    book(state, c, -f.price, 'divers');
    if (f.virtue) changeVirtue(c, -f.virtue, 'coups bas'); // le milieu jase, même sans preuve
    onHostile(state, c, tg, f.price, f.clean);
  }
  const days = CAMPAIGN.days;
  const plan = Array.from({ length: S.hits }, () => state.t + rng.range(2, days - 1) * D).sort((a, b) => a - b);
  const impact = front === 'image' ? f.points : Math.round((S.joint ? CAMPAIGN.jointBoost * f.price : f.price) * (1 + f.mafia) * rng.range(CAMPAIGN.impact[0], CAMPAIGN.impact[1]));
  const p = {
    id: state.nextId++, kind: 'campaign', front, step, by: byId, partner: S.joint ? partner : null, target,
    start: state.t, until: state.t + days * D, price: f.price, paid: f.paid, counter: f.counter, impact, mafia: f.mafia || 0, dealt: 0, plan, hits: [],
    exposeAt: rng.chance(f.expose) ? state.t + rng.range(3, days - 3) * D : 0, exposed: false, countered: false,
    end: null, known: [...payers], announced: false, aiMissed: null,
  };
  (state.plots ??= []).push(p);
  return { ok: true, plot: p, price: f.price };
}

// Un coup porté : sur un vrai navire de la cible, où qu'il soit ; le montant est perdu pour de bon.
function campaignHit(state, rng, p) {
  const tg = state.companies[p.target];
  const left = p.plan.length;
  const rest = p.impact - p.dealt;
  const v = left <= 1 ? rest : rest / left * rng.range(0.75, 1.25);
  p.plan.shift();
  if (p.front === 'image') {
    const pts = Math.max(1, Math.round(v));
    changeReputation(tg, -pts, 'campagnes de presse'); // la presse touche les deux notes
    p.dealt += pts;
    return logHit(state, p, `Campagne de presse : confiance et vertu −${pts}`, pts, { kind: 'press' });
  }
  const ships = shipsOf(state, p.target);
  if (!ships.length) return logHit(state, p, 'Rien à frapper : plus aucun navire', 0);
  const ship = rng.pick(ships);
  const amount = Math.max(1000, Math.round(v / 1000) * 1000);
  const docked = ship.status !== 'sea';
  const at = docked ? ship.port : ship.voyage?.to;
  let text, kind, zone = null;
  if (p.front === 'clients') {
    book(state, tg, -amount, 'fret', ship);
    kind = 'price';
    text = `Guerre des prix à ${portName(at)} : les chargeurs du ${ship.name} paient ${money(amount)} de moins`;
  } else {
    book(state, tg, -amount, 'sinistres', ship);
    zone = !docked && at && PORTS[at] ? piracyZoneAt(PORTS[at].lon, PORTS[at].lat, piracyNow(state)) : null;
    if (docked && corruption(PORTS[at]?.flag) > CORRUPT_MIN) { kind = 'officials'; text = `Fonctionnaires achetés : le ${ship.name} bloqué à ${portName(at)}, libéré contre ${money(amount)} (avocat, surestaries)`; }
    else if (zone) { kind = 'pirates'; text = `Pirates payés : le ${ship.name} pillé (${zone.name}), ${money(amount)} de cargaison et de dégâts`; }
    else if (docked) { kind = 'sabotage'; text = `Sabotage : le ${ship.name} endommagé à ${portName(at)}, réparations d'urgence ${money(amount)}`; }
    else { kind = 'sabotageSea'; text = `Sabotage : le ${ship.name} endommagé en mer, réparations d'urgence ${money(amount)}`; }
  }
  shipLog(state, ship, text);
  p.dealt += amount;
  onDealt(state, payersOf(p), amount); // « Le fossoyeur » (sim/honours.js)
  return logHit(state, p, text, amount, { kind, shipId: ship.id, port: at || null, zone: kind === 'pirates' ? zone.name : null });
}
// Chaque coup est rapporté aux deux camps (la cible, sans le nom de qui est derrière).
// `hit` (genre de coup, navire, port, montant, étape) accompagne la note des commanditaires : de quoi jouer la scène du coup.
function logHit(state, p, text, v, hit = {}) {
  p.hits.push({ t: state.t, text, v });
  const tg = state.companies[p.target];
  if (v) {
    queue(state, tg, 'campaignHit', `Campagne contre ${FRONT_YOURS[p.front]} · ${text}.`, hit.shipId != null ? { shipId: hit.shipId } : {});
    const full = { ...hit, target: tg.id, front: p.front, step: p.step, amount: v, joint: p.partner != null, mafia: p.mafia > 0 };
    for (const id of payersOf(p)) queue(state, state.companies[id], 'campaign', `Campagne contre ${tg.name} · ${text}.`, { hit: full });
    // Un dirigeant de l'ordinateur frappé réagit, une fois par campagne (son premier coup), sans savoir qui le vise.
    if (p.hits.filter((x) => x.v).length === 1) for (const id of payersOf(p)) leaderSay(state, tg, state.companies[id], 'hit');
  }
}
// Total infligé, dans l'unité du front.
export const dealtText = (p) => (p.front === 'image' ? `confiance et vertu −${p.dealt}` : money(p.dealt));
// Fourchette annoncée à la cible (ce qui reste à venir n'est pas dit au franc près).
export function expectText(p) {
  if (p.front === 'image') return `confiance et vertu −${p.impact} en tout`;
  const base = (p.partner != null ? CAMPAIGN.jointBoost * p.price : p.price) * (1 + p.mafia);
  return `≈ ${money(base * CAMPAIGN.impact[0])} à ${money(base * CAMPAIGN.impact[1])}`;
}

// Fin d'une campagne : terminée, parée ou ébruitée. Le rapport part chez les deux camps.
function endCampaign(state, p, end) {
  p.end = end;
  p.until = Math.min(p.until, state.t);
  p.plan = [];
  const tg = state.companies[p.target];
  const n = p.hits.filter((h) => h.v).length, d = dealtText(p), yours = FRONT_YOURS[p.front];
  const mine = { done: `Rapport : votre campagne contre ${tg.name} est terminée. ${n} coup(s) ; bilan pour elle : ${d}.`,
    parried: `Rapport : ${tg.name} a paré votre campagne. ${n} coup(s) ; bilan pour elle : ${d}.`,
    exposed: `Rapport : votre campagne contre ${tg.name} s'arrête sur un scandale. ${n} coup(s) ; bilan pour elle : ${d}.` }[end];
  const theirs = { done: `Rapport : la campagne contre ${yours} est terminée. Bilan : ${d}.`,
    parried: `Rapport : vous avez paré la campagne contre ${yours}. Bilan : ${d}.`,
    exposed: `Rapport : la campagne contre ${yours} s'arrête sur un scandale. Bilan : ${d}.` }[end];
  for (const id of payersOf(p)) queue(state, state.companies[id], 'campaign', mine);
  queue(state, tg, 'campaignHit', theirs);
  if (end === 'parried') for (const id of payersOf(p)) leaderSay(state, tg, state.companies[id], 'parry'); // un dirigeant qui pare le dit
}
// Fuite : scandale, chaque commanditaire paie (vertu, amende), la campagne s'arrête et la cible sait.
function scandal(state, p) {
  const S = CAMPAIGN.steps[p.step], tg = state.companies[p.target];
  p.exposed = true;
  if (!p.known.includes(p.target)) p.known.push(p.target);
  const [a, b] = payersOf(p).map((id) => state.companies[id].name);
  for (const id of payersOf(p)) {
    const c = state.companies[id];
    const fine = round10k(p.price * CAMPAIGN.fine);
    changeVirtue(c, -S.scandal, 'scandales');
    book(state, c, -fine, 'sinistres');
    queue(state, c, 'scandal', `Scandale : votre campagne contre ${tg.name} a été découverte. Vertu −${S.scandal} et amende de ${money(fine)}.`);
  }
  news(state, b ? `Scandale : ${a} et ${b} sont accusées d'avoir mené une campagne contre ${tg.name}.` : `Scandale : ${a} est accusée d'avoir mené une campagne contre ${tg.name}.`, { company: p.by, kind: 'disaster' });
  queue(state, tg, 'info', b ? `On sait désormais qui menait la campagne contre ${FRONT_YOURS[p.front]} : ${a} et ${b}.` : `On sait désormais qui menait la campagne contre ${FRONT_YOURS[p.front]} : ${a}.`);
  for (const id of payersOf(p)) leaderSay(state, state.companies[id], tg, 'exposed'); // démasqué, un dirigeant l'assume
  endCampaign(state, p, 'exposed');
}
// La cible pare : elle paie ce que la campagne a coûté à ses commanditaires ; la suite s'arrête, ce qui a frappé reste.
export function counterPlot(state, cid, plotId) {
  const p = activePlots(state).find((x) => x.id === plotId && x.target === cid);
  if (!p || p.countered) return { ok: false, msg: 'Rien à parer.' };
  const c = state.companies[cid];
  if (c.cash < p.counter) return { ok: false, msg: `Il faut ${money(p.counter)} en caisse ; vous avez ${money(Math.max(0, c.cash))}.` };
  book(state, c, -p.counter, 'divers');
  p.countered = true;
  endCampaign(state, p, 'parried');
  return { ok: true, price: p.counter };
}
// Rumeur chez la cible : le front, ce qui l'attend, jusqu'à quand, le prix pour parer.
export function campaignRumour(state, p) {
  const d = formatDate(p.until, true), x = expectText(p), c = money(p.counter);
  return p.partner != null
    ? `Rumeurs : deux compagnies mènent une campagne contre ${FRONT_YOURS[p.front]} jusqu'au ${d}. Attendu : ${x}. Parer : ${c}, et la suite s'arrête.`
    : `Rumeurs : une campagne vise ${FRONT_YOURS[p.front]} jusqu'au ${d}. Attendu : ${x}. Parer : ${c}, et la suite s'arrête.`;
}

// ---------- Invitations à une campagne commune (une IA invite un joueur) ----------
export const openInvites = (state, cid) => (state.campaignInvites || []).filter((i) => i.to === cid && !i.done && i.until > state.t);
function inviteHuman(state, from, to, target, front) {
  const price = campaignPrice(state, target.id, 4);
  const inv = { id: state.nextId++, from: from.id, to: to.id, target: target.id, front, price, until: state.t + CAMPAIGN.inviteDays * D };
  (state.campaignInvites ??= []).push(inv);
  queue(state, to, 'campaignInvite', `${from.name} vous propose une campagne commune contre ${target.name} (${FRONTS[front].name.toLowerCase()}) : ${money(price)} chacune.`, { inviteId: inv.id });
}
// Ce qui empêche le joueur de rejoindre, dit de son côté (campaignCheck parle à l'IA qui a lancé l'invitation).
export function inviteCheck(state, inv) {
  const me = state.companies[inv.to], ai = state.companies[inv.from], tg = state.companies[inv.target];
  const price = campaignPrice(state, inv.target, 4);
  if (!tg || tg.bankrupt) return 'Cette invitation n\'est plus valable.';
  if (activePlots(state).some((p) => p.target === inv.target && payersOf(p).includes(me.id))) return `Vous menez déjà une campagne contre ${tg.name}.`;
  if (me.cash < price) return `Il faut ${money(price)} en caisse ; vous avez ${money(Math.max(0, me.cash))}.`;
  if (!ai || ai.bankrupt || ai.cash < price) return `${ai?.name || '?'} ne peut plus payer sa part.`;
  return null;
}
// Le joueur répond. Rejoindre : la campagne commune part aussitôt (l'IA paie sa part) ; refuser : l'IA part seule.
export function answerInvite(state, rng, inviteId, join) {
  const inv = (state.campaignInvites || []).find((i) => i.id === inviteId && i.until > state.t);
  if (!inv) return { ok: false, msg: 'Cette invitation n\'est plus valable.' };
  if (join) {
    const why = inviteCheck(state, inv);
    if (why) return { ok: false, msg: why };
    const r = orderCampaign(state, rng, inv.from, { target: inv.target, front: inv.front, step: 4, partner: inv.to, accepted: true });
    if (r.ok) { inv.done = true; inv.until = state.t; }
    return r;
  }
  inv.done = true; inv.until = state.t;
  const solo = { target: inv.target, front: inv.front, step: 3 };
  if (!campaignCheck(state, inv.from, solo)) orderCampaign(state, rng, inv.from, solo);
  return { ok: true, declined: true };
}
// Invitations sans réponse à l'échéance : l'IA part seule (une guerre ouverte), comme après un refus.
function expireInvites(state, rng) {
  for (const inv of state.campaignInvites || []) {
    if (inv.done || inv.until > state.t) continue;
    inv.done = true;
    const solo = { target: inv.target, front: inv.front, step: 3 };
    if (rng && !campaignCheck(state, inv.from, solo)) orderCampaign(state, rng, inv.from, solo);
  }
  state.campaignInvites = (state.campaignInvites || []).filter((i) => i.until > state.t - 30 * D);
}

// Débaucher un chargeur : il rompt avec son partenaire le plus fidèle (s'il n'est pas vous).
export function topPartner(state, clientId, exceptId = -1) {
  let best = null;
  for (const c of state.companies) {
    if (c.bankrupt || c.id === exceptId) continue;
    const r = relationOf(c, clientId);
    if (r.loyalty >= LOYAL && (!best || r.loyalty > best.loyalty)) best = { id: c.id, loyalty: r.loyalty };
  }
  return best;
}
// Les partenariats sont publics : les compagnies adorent les annoncer.
export function officialPartners(state, clientId) {
  return state.companies.filter((c) => !c.bankrupt && relationOf(c, clientId).loyalty >= LOYAL)
    .sort((a, b) => relationOf(b, clientId).loyalty - relationOf(a, clientId).loyalty);
}
export function poachPrice(state, clientId, loyalty) {
  return Math.round(((150000 + 60000 * loyalty) * clientRel(state, clientId) / 70) / 10000) * 10000;
}
export function poachClient(state, rng, byId, clientId) {
  const by = state.companies[byId], C = CLIENTS[clientId];
  const tp = topPartner(state, clientId, byId);
  if (!by || !C || !tp) return { ok: false, msg: 'Ce chargeur n\'a pas de partenaire à qui le prendre.' };
  const price = poachPrice(state, clientId, tp.loyalty);
  if (by.cash < price) return { ok: false, msg: `Il faut ${money(price)} en caisse.` };
  const rival = state.companies[tp.id];
  book(state, by, -price, 'divers');
  onHostile(state, by, rival, price);
  rival.clients[clientId].loyalty = 0;
  for (const c of state.contracts) if (c.client === clientId && c.reservedFor === rival.id && c.takenBy === null) { c.reservedFor = null; c.reservedUntil = 0; }
  by.clients ??= {};
  const mine = (by.clients[clientId] ??= { loyalty: 0, deliveries: 0, grudgeUntil: 0, incidents: 0 });
  mine.loyalty = Math.min(10, mine.loyalty + 2);
  const leaked = rng.chance(EXPOSE.poach);
  if (leaked) {
    changeVirtue(by, -SCANDAL.poach.rep, 'scandales');
    news(state, `${by.name} aurait versé des fonds à ${C.name} pour lui faire rompre son partenariat avec ${rival.name}.`, { company: by.id, kind: 'event' });
    queue(state, rival, 'info', `${C.name} rompt son partenariat avec vous : ${by.name} l'a acheté, l'affaire s'est ébruitée.`);
    queue(state, by, 'scandal', `L'affaire avec ${C.name} s'est ébruitée : vertu −${SCANDAL.poach.rep}.`);
  } else {
    queue(state, rival, 'info', `${C.name} rompt son partenariat avec vous : une offre plus généreuse, dit-on.`);
  }
  return { ok: true, price, rival: rival.id, leaked };
}

// Informateur (il faut un navire dans ce port) : complots contre vous et navires rivaux qui cachent un colis.
export function buyIntel(state, cid, port) {
  const company = state.companies[cid];
  if (!shipsOf(state, cid).some((s) => s.status === 'port' && s.port === port)) return { ok: false, msg: 'Il faut un navire à quai dans ce port.' };
  const price = intelPrice(port);
  if (company.cash < price) return { ok: false, msg: `Il faut ${money(price)} en caisse.` };
  book(state, company, -price, 'divers');
  const plots = plotsAgainst(state, cid);
  for (const p of plots) if (!p.known.includes(cid)) p.known.push(cid);
  const traffickers = state.ships.filter((s) => s.owner !== cid && (s.contraband || s.dark) && !state.companies[s.owner].bankrupt)
    .map((s) => ({ shipId: s.id, name: s.name, company: s.owner, dark: !s.contraband, to: (s.contraband || s.dark).to, next: s.voyage?.to || s.port, tipped: !!(s.tip && s.tip.until > state.t) }));
  company.intel = { t: state.t, port, plots: plots.map((p) => p.id), traffickers };
  return { ok: true, price, plots, traffickers };
}
// Dénoncer un navire rival à la douane : fouille quasi certaine à ses prochaines escales.
export function tipOff(state, cid, shipId) {
  const ship = state.ships.find((s) => s.id === shipId);
  if (!ship?.contraband || ship.owner === cid) return { ok: false, msg: 'Ce navire ne transporte plus rien de suspect.' };
  ship.tip = { by: cid, until: state.t + TIP_DAYS * D };
  queue(state, state.companies[ship.owner], 'threat', `Rumeurs : quelqu'un aurait parlé à la douane du colis caché à bord du ${ship.name}. Il sera presque sûrement fouillé à sa prochaine escale (environ ${Math.round(TIP_DETECT * 100)} %). Vous pouvez jeter le colis par-dessus bord.`, { shipId: ship.id });
  return { ok: true };
}
export const tipped = (state, ship) => !!(ship.tip && !ship.tip.dark && ship.tip.until > state.t);
export const tippedDark = (state, ship) => !!(ship?.tip?.dark && ship.tip.until > state.t);
// Chances de fouille d'une cargaison noire, tuyau compris (l'écran et le tirage lisent la même chose).
export const tipK = (state, ship, p) => (tippedDark(state, ship) && p < TIP_DARK.cap ? Math.min(TIP_DARK.cap, p * TIP_DARK.k) : p);
// Peut-on dénoncer la cargaison noire de ce navire ? (raison sinon)
export function tipDarkCheck(state, cid, ship) {
  const by = state.companies[cid];
  if (!ship?.dark || ship.owner === cid) return 'Ce navire ne transporte plus rien de suspect.';
  const rival = state.companies[ship.owner];
  if (shipsOf(state, rival.id).some((s) => tippedDark(state, s))) return `La douane surveille déjà un navire de ${rival.name}.`;
  // Douane à la solde (sim/family.js) : le tuyau ne servirait à rien, il ne se vend pas.
  if (familyOn(state, 'douane', rival.id)) return `La douane est à la solde de ${rival.name} jusqu'au ${formatDate(familyEnd(state, 'douane', rival.id))} : la prévenir ne servirait à rien.`;
  const next = by.tipT?.[rival.id] ?? -Infinity;
  if (state.t < next) return `Vous avez déjà dénoncé ${rival.name} cette année (de nouveau le ${formatDate(next)}).`;
  if (by.cash < TIP_DARK.price) return `Il faut ${money(TIP_DARK.price)} en caisse.`;
  return null;
}
export function tipDark(state, cid, shipId) {
  const ship = state.ships.find((s) => s.id === shipId), by = state.companies[cid];
  const why = tipDarkCheck(state, cid, ship);
  if (why) return { ok: false, msg: why };
  book(state, by, -TIP_DARK.price, 'divers');
  changeVirtue(by, TIP_DARK.virtue, 'dénonciations');
  onHostile(state, by, state.companies[ship.owner], TIP_DARK.price, true); // dépensé contre elle (créance, sim/takeover.js), sans être un coup bas
  (by.tipT ??= {})[ship.owner] = state.t + TIP_DARK.every * D;
  ship.tip = { by: cid, until: state.t + TIP_DARK.days * D, dark: true };
  queue(state, state.companies[ship.owner], 'threat', `Rumeurs : quelqu'un aurait parlé à la douane de la cargaison du ${ship.name}. Jusqu'au ${formatDate(ship.tip.until)}, ses chances d'être fouillé sont multipliées par ${numMax1(TIP_DARK.k)} (au plus ${pctOf(TIP_DARK.cap)}) : regardez-les avant chaque escale.`);
  return { ok: true };
}
// Saisie d'un navire dénoncé : la prime revient à l'informateur.
export function tipReward(state, ship, fine) {
  if (!tipped(state, ship)) return;
  const by = state.companies[ship.tip.by];
  ship.tip = null;
  if (!by || by.bankrupt) return;
  const reward = Math.round(fine * TIP_REWARD / 1000) * 1000;
  book(state, by, reward, 'divers');
  queue(state, by, 'paid', `Votre tuyau a payé : la douane a saisi le colis du ${ship.name}. Prime d'informateur : ${money(reward)}.`, { amount: reward });
  leaderSay(state, state.companies[ship.owner], by, 'seized', { ship: ship.name }); // un dirigeant saisi réagit, sans savoir qui
}
export function jettison(state, shipId) {
  const ship = state.ships.find((s) => s.id === shipId);
  if (!ship?.contraband) return { ok: false, msg: 'Pas de colis à bord.' };
  ship.contraband = null;
  ship.tip = null;
  shipLog(state, ship, 'Colis jeté par-dessus bord');
  return { ok: true };
}


// Chaque jour : rumeurs des nouvelles campagnes, coups portés, fuites, fins ; messages différés.
export function plotsDaily(state, notes, rng = null) {
  for (const p of state.plots || []) {
    if (p.kind !== 'campaign' || p.end) continue;
    const tg = state.companies[p.target];
    if (!tg || tg.bankrupt) { p.end = 'done'; p.until = Math.min(p.until, state.t); p.plan = []; continue; } // cible ruinée ou rachetée
    if (!p.announced) {
      p.announced = true;
      if (tg.human) notes.push({ kind: 'threat', company: tg.id, plotId: p.id, text: campaignRumour(state, p) });
    }
    if (p.exposeAt && p.exposeAt <= state.t) { scandal(state, p); continue; }
    while (rng && p.plan.length && p.plan[0] <= state.t) campaignHit(state, rng, p);
    if (p.until <= state.t) endCampaign(state, p, 'done');
  }
  expireInvites(state, rng);
  state.plots = (state.plots || []).filter((p) => p.until > state.t - 30 * D); // gardées un mois pour mémoire (rapport)
  if (state.queuedNotes?.length) { notes.push(...state.queuedNotes); state.queuedNotes = []; }
}

// ---------- IA ----------
// Une fois par mois : parer ce qui la vise, débaucher un chargeur, ou lancer une campagne (et, contre la compagnie la
// plus proche d'une victoire, la proposer à une associée : choix du propriétaire, « tout le monde peut s'allier »).
export const AI_POACH_CHANCE = 0.04, AI_ATTACK_CHANCE = 0.06, AI_ATTACK_MAX = 0.33;
// Le concurrent à abattre : celui qui approche d'une victoire, sinon le plus riche.
function aiTarget(state, company, rivals) {
  if (company.ai?.leaning === 'conquerant') {
    const prey = rivals.filter((c) => (c.level ?? 0) <= (company.level ?? 0)).sort((a, b) => netWorth(state, a.id) * (1 + (a.confidence ?? a.reputation) / 50) - netWorth(state, b.id) * (1 + (b.confidence ?? b.reputation) / 50))[0];
    if (prey) return { c: prey, f: bestFrac(state, prey) };
  }
  let lead = null;
  for (const c of rivals) {
    const f = bestFrac(state, c);
    if (f >= 0.6 && (!lead || f > lead.f)) lead = { c, f };
  }
  if (lead) return lead;
  const rich = rivals.reduce((a, b) => (netWorth(state, b.id) > netWorth(state, a.id) ? b : a));
  return netWorth(state, rich.id) >= netWorth(state, company.id) * 0.8 ? { c: rich, f: bestFrac(state, rich) } : null; // on ne s'attaque pas aux petits
}
export const bestFrac = (state, c) => Math.max(0, ...VICTORY_KINDS.filter((k) => victoryOn(state, k)).map((k) => victoryProgress(state, c, k).frac));
const closest = (state, list) => list.reduce((a, b) => (bestFrac(state, b) > bestFrac(state, a) ? b : a));
// Une associée pour une campagne commune : une IA partante, ou un joueur qui a de quoi payer sa part (invité).
function aiPartner(state, rng, company, target) {
  const price = campaignPrice(state, target.id, 4);
  const ais = rivalsOf(state, company.id).filter((c) => c.id !== target.id && !c.human && partnerAnswer(state, c.id, target.id, company.id).ok);
  const humans = rivalsOf(state, company.id).filter((c) => c.id !== target.id && c.human && c.cash >= price
    && !activePlots(state).some((p) => p.target === target.id && payersOf(p).includes(c.id)) && !openInvites(state, c.id).length);
  if (humans.length && (!ais.length || rng.chance(0.5))) return rng.pick(humans);
  return ais.length ? rng.pick(ais) : null;
}
export function aiPlots(state, rng, company) {
  if (company.bankrupt) return;
  // Parer ce qui la vise, quand elle en a largement les moyens (une vieille maison pare presque tout, un flambeur peu).
  const S = styleOf(company);
  for (const p of plotsAgainst(state, company.id)) {
    if (p.countered || p.end || company.cash <= p.counter * S.parry || !rng.chance(S.parry <= AI_STYLE_NEUTRAL.parry / 2 ? 0.95 : 0.6)) continue;
    if (p.aiMissed == null) p.aiMissed = aiMisses(state, rng); // raté (difficulté) : cette campagne-là passe, une fois pour toutes
    if (!p.aiMissed) counterPlot(state, company.id, p.id);
  }
  if (company.ai?.leaning === 'vertueux' && company.cash > TIP_DARK.price * 3) {
    const ship = state.ships.find((s) => s.dark && s.owner !== company.id && state.companies[s.owner].blacklisted && bestFrac(state, state.companies[s.owner]) >= 0.5
      && !tipDarkCheck(state, company.id, s));
    if (ship && !aiMisses(state, rng)) tipDark(state, company.id, ship.id);
  }
  if (company.cash < 2.5e6) return;
  // Un vertueux pare, mais n'attaque que la liste noire : la compagnie de l'ombre la plus avancée, dès mi-chemin.
  const virtuous = company.ai?.leaning === 'vertueux';
  const rivals = rivalsOf(state, company.id).filter((c) => !virtuous || c.blacklisted);
  if (!rivals.length) return;
  const aim = virtuous ? (() => { const c = closest(state, rivals), f = bestFrac(state, c); return f >= 0.5 ? { c, f } : null; })() : aiTarget(state, company, rivals);
  if (!aim) return;
  const target = aim.c;
  const attack = company.cash > STYLE_SAFE_CASH ? S.attack : Math.min(1, S.attack); // un requin fragile ne se ruine pas en coups
  if (rng.chance(AI_POACH_CHANCE * attack)) {
    const ids = Object.keys(CLIENTS).filter((id) => { const tp = topPartner(state, id, company.id); return tp && tp.id === target.id && tp.loyalty >= 6; });
    if (ids.length) poachClient(state, rng, company.id, rng.pick(ids));
  }
  // Une campagne au plus par mois (le style multiplie la chance : un requin attaque souvent, une vieille maison rarement).
  const bold = company.ai?.leaning === 'conquerant';
  if (!rng.chance(Math.min(AI_ATTACK_MAX, (bold ? AI_ATTACK_CHANCE * 3 : AI_ATTACK_CHANCE) * attack))) return;
  // Avec des étoiles chez les gangs, ses navires (ses liens avec la Mafia y frappent plus fort).
  const front = !shipsOf(state, target.id).length ? 'image' : mafiaTies(company) > 0 || virtuous ? 'ships'
    : (target.confidence ?? target.reputation) >= 60 && rng.chance(1 / 3) ? 'image' : rng.pick(['ships', 'clients']);
  const step = [3, 2, 1].find((s) => company.cash > campaignPrice(state, target.id, s) * 4);
  if (!step || campaignCheck(state, company.id, { target: target.id, front, step })) return;
  // Contre la compagnie la plus proche d'une victoire (75 % et plus, tout le monde est prévenu), une guerre ouverte se
  // propose d'abord à une associée : une IA partante dit oui aussitôt ; un joueur reçoit l'invitation.
  if (step === 3 && aim.f >= CAMPAIGN.aiJoint && closest(state, rivals) === target) {
    const pa = aiPartner(state, rng, company, target);
    if (pa?.human) { inviteHuman(state, company, pa, target, front); return; }
    if (pa && orderCampaign(state, rng, company.id, { target: target.id, front, step: 4, partner: pa.id }).ok) return;
  }
  orderCampaign(state, rng, company.id, { target: target.id, front, step });
}
