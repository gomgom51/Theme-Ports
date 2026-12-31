// La confiance de la Mafia : quatre étoiles par ville (choix du propriétaire, 2026-12-10).
//  Chaque gang d'un pays sous embargo (sim/dark.js darkPorts) juge votre compagnie à part : ✮1 Coursier, ✮2 Homme de
//  confiance, ✮3 Associé, ✮4 De la famille. On monte d'une étoile en faisant les missions de l'étoile où l'on est :
//    ✮1 → ✮2 : deux colis discrets partis de cette ville ;
//    ✮2 → ✮3 : deux services et un colis ;
//    ✮3 → ✮4 : trois affaires noires, un service et un colis.
//  Votre port de l'ombre vous connaît déjà : ✮2 d'emblée. Pris par la douane, on recule : un colis trouvé efface une mission,
//  une affaire noire, une cargaison sous sanctions ou un passager trouvés font perdre une étoile, sauf ✮3 (MAFIA.keep), où
//  seules les missions vers ✮4 repartent de zéro.
//  « Activer vos contacts » (dès ✮2, navire à quai cales vides dans la ville du gang) : 1 à 6 jours d'attente (moitié chez
//  vous), puis, trois fois sur quatre, une mission de votre étoile, pour vous seul : un service à ✮2, une affaire noire de
//  ✮3 (ou un service tant qu'il en manque un) à ✮3, une affaire de ✮4 une fois sur trois à ✮4.
//  Les services (✮2) : peu payés et peu risqués, sans infamie, sans vertu perdue, sans effet sur l'ordre des mers :
//    « Le prêt » : prêter une part de sa valeur nette, rendue avec un intérêt après 60 jours (souvent en retard, parfois
//      jamais ; jamais rendu, il compte pour deux services) ;
//    « L'enveloppe » : porter de l'argent à un fonctionnaire d'un port corrompu, avec n'importe quelle cargaison, jamais
//      fouillée ; pas remise à temps, il faut rapporter l'argent au gang sous 30 jours, sinon une étoile perdue ;
//    « La planque » : laisser le navire cales vides à quai quelques jours pour les affaires du gang ; la police peut
//      descendre (selon la discrétion du navire) : le navire repart alors à vide vers le port ouvert le plus proche.
//  Chaque étoile donne un avantage, et ils s'ajoutent : ✮2 papiers réécrits moins chers partout (un pas vers l'amitié de
//  la Mafia, mafiaFriend), ✮3 un retard pardonné dans sa ville, ✮4 aucune fouille de vos navires dans sa ville. « Frapper ses affaires » sous la table (sim/warroom.js) frappe plus fort avec vos étoiles.
//  La flotte fantôme (sim/victory.js) demande ✮4 dans chacun des quatre pays.
//  ✮1 : la première prise de la partie est étouffée, contre une mission (sim/cover.js).
//  Le partenariat (PARTNER, plus bas) : le gang d'une ville sous embargo qui voit une compagnie y vendre trop souvent avec
//  bénéfice s'invite dans ses affaires ; le faire jusqu'au bout vaut une étoile, jusqu'à ✮2 seulement.
// Tout est dit avant la décision (règle n° 1) : chances, conséquences, et comment les éviter.
import { PORTS, PORT_IDS } from '../data/ports.js';
import { EMBARGOED, corruption, gangName } from '../data/sanctions.js';
import { book, news, portName, shipLog, shipById, companyOf, netWorth } from './core.js';
import { HOURS_PER_DAY, formatDate, clamp } from './util.js';
import { money, pctOf } from './format.js';
import { shadowHome } from './home.js';
import { closedPort } from './shadow.js';
import { concealFactor, concealLevel, cargoSteps, isEmbargoed } from './shady.js';
import { SHIP_TYPES } from '../data/ships.js';
import { darkPort, darkPorts, entryOf, starAt, HOME_STAR } from './gangstars.js';
import { LOW_RESPECT } from './lowrespect.js';
import { coverReady, coverPaid, coverOpens, coverDaily } from './cover.js';
import { vendettaOf, oneLeg, contactJob, landFor, maybeDarkOffer, grudgeAt, DARK } from './dark.js';
import { isSeasonal, iceOpen } from './ice.js';

const D = HOURS_PER_DAY;
const fail = (msg) => ({ ok: false, msg });

export const MAFIA = {
  // Missions pour passer à l'étoile suivante, depuis l'étoile où l'on est.
  ladder: { 1: { parcel: 2 }, 2: { favour: 2, parcel: 1 }, 3: { dark: 3, favour: 1, parcel: 1 } },
  // Une étoile prise par un rival (« Faire tomber un contact », sim/warroom.js) revient après ce nombre de missions pour ce
  // gang, de n'importe quelle sorte, au lieu de toute l'échelle (choix du propriétaire 2026-12-26). Perdue par sa faute
  // (douane, enveloppe) ou payée au QG stratégique, elle demande toujours l'échelle entière.
  regain: 2,
  home: HOME_STAR,  // port de l'ombre : on vous connaît déjà (sim/gangstars.js)
  board: 3,         // étoile qui ouvre le tableau du gang et ses propositions à quai (affaires de ✮3)
  contactsFrom: 2,  // étoile qui ouvre « Activer vos contacts »
  keep: 3,          // étoile qu'une prise de la douane ne retire pas (choix du propriétaire 2026-12-24) : ses missions vers ✮4 seulement
  contacts: { days: [1, 6], homeK: 0.5, found: 0.75, top: 1 / 3, favour: 1 / 3, keep: 7 }, // keep : jours qu'une mission trouvée vous attend
  loan: { share: 0.03, min: 5e5, max: 5e6, days: 60, rate: 0.05, late: 0.5, lateDays: 90, never: 0.1 },
  envelope: { pay: [1e5, 2e5], back: 30, near: 6 }, // near : parmi les ports corrompus les plus proches, d'une traite
  hideout: { days: [5, 10], perDay: 20000, raid: [0.25, 0.07] }, // raid : du navire le plus voyant au plus discret
  // Ami de la Mafia (choix du propriétaire 2026-12-18 : « you are a "friend" of mafia if you invest in their services, or if
  // you have more stars in the shadow fleet ports ») : un point par étoile au-dessus de ✮1, tous gangs confondus, et un
  // point par papiers réécrits achetés sur `days` jours. levels : [points, remise sur les papiers, partout] (Client, Ami,
  // Famille : les mots sont à l'écran, ui/shady.js).
  friend: { days: 365, levels: [[1, 0.1], [3, 0.2], [6, 0.3]] },
  ties: 0.05,       // QG stratégique, « Frapper ses affaires » sous la table : pertes en plus par étoile au-dessus de la première, tous gangs confondus…
  tiesMax: 0.8,     // …jusqu'à +80 %
  ai: { contacts: 0.6, loanCash: 4, hideout: 0.7, envelope: 0.9 },
};
export const STAR_NAMES = ['Inconnu', 'Coursier', 'Homme de confiance', 'Associé', 'De la famille']; // ce que vous êtes pour un gang, de zéro à quatre étoiles
// L'avantage de chaque étoile dans sa ville (cumulés), pour l'écran.
export const STAR_PERKS = {
  1: 'Deux colis discrets partis d\'ici, et le gang vous fera confiance.', // ✮1 dite par le partenariat (le premier colis la donne sans un mot)
  2: 'Un pas vers l\'amitié de la Mafia : papiers réécrits moins chers, partout.',
  3: 'Un retard est pardonné ici : pas de rancune.',
  4: 'Personne ne fouille vos navires ici : la Mafia tient la ville.',
};
export const FAVOURS = {
  pret: { name: 'Le prêt', icon: '💰' },
  enveloppe: { name: 'L\'enveloppe', icon: '✉' },
  planque: { name: 'La planque', icon: '🕳' },
};

// ---------- Étoiles ----------
export { starAt }; // (sim/gangstars.js)
// La meilleure étoile d'une compagnie dans un pays (la Russie compte depuis n'importe laquelle de ses villes).
export const starIn = (company, flag) => Math.max(0, ...darkPorts().filter((p) => PORTS[p].flag === flag).map((p) => starAt(company, p)));
export const DARK_FLAGS = Object.keys(EMBARGOED);
// Pays où la compagnie est « de la famille » (✮4).
export const familyIn = (company) => DARK_FLAGS.filter((f) => starIn(company, f) >= 4);
// Les missions demandées par l'étoile où en est cette fiche ({ sorte: n }, ou { any: n } quand un rival a pris la suivante :
// chaque mission compte alors, quelle que soit sa sorte) ; null à ✮4.
const needOf = (e, lv = e.lv) => (e?.taken && e.taken === lv ? { any: MAFIA.regain } : MAFIA.ladder[lv] || null);
const sum = (o) => Object.values(o || {}).reduce((a, n) => a + n, 0);
// Combien de missions l'échelle demande depuis cette étoile, toutes sortes confondues.
export const rungs = (lv) => sum(MAFIA.ladder[lv]);
// Ce qu'il manque pour l'étoile suivante : { lv, need: { sorte: n }, have: { sorte: n }, done, size, left } ; need null à ✮4.
// size : le nombre de missions demandées, done : les faites, left : celles qui restent.
export function ladderOf(company, port) {
  const lv = Math.max(1, starAt(company, port)), e = entryOf(company, port), need = needOf(e, lv);
  const have = { parcel: 0, favour: 0, dark: 0, any: 0, ...(e && e.lv === lv ? e.p : {}) };
  const size = sum(need), done = Object.entries(need || {}).reduce((a, [k, n]) => a + Math.min(n, have[k] || 0), 0);
  return { lv, need, have, done, size, left: size - done };
}
// Les missions qui restent pour regagner l'étoile `back` prise par un rival dans ce pays : la ville où il en manque le moins.
export const regainLeft = (company, flag, back) => Math.min(...darkPorts().filter((p) => PORTS[p].flag === flag && starAt(company, p) === back - 1).map((p) => ladderOf(company, p).left));
function ensure(company, port) {
  const lv = starAt(company, port);
  const e = ((company.mafia ??= {})[port] ??= { lv: Math.max(1, lv), p: {}, taken: 0 }); // taken : l'étoile où un rival l'a fait redescendre (loseStar)
  if (e.lv < lv) { e.lv = lv; e.p = {}; } // port de l'ombre : l'étoile de départ
  return e;
}
// La note d'un changement d'étoile (scène du gang, ou un mot) : pour les joueurs ; une IA passe aux nouvelles à ✮4.
function told(state, company, port, from, to, taken = false) {
  const flag = PORTS[port].flag, up = to > from;
  if (company.human) {
    const text = up
      ? `À ${portName(port)}, ${gangName(port)} vous voit désormais ✮${to} : ${STAR_NAMES[to]}. ${STAR_PERKS[to]} Partout ailleurs, ses sociétés-écrans signent vos ventes honnêtes : ${LOW_RESPECT.perStar} points de réputation de plus aux yeux des acheteurs.` // sim/lowrespect.js
      : `À ${portName(port)}, ${gangName(port)} vous retire sa confiance : retour à ✮${to}, ${STAR_NAMES[to]}.${taken ? ` ${regainText()}` : ''}`;
    (state.queuedNotes ??= []).push({ kind: 'gangLevel', company: company.id, port, flag, from, to, text });
  } else if (up && to >= 4) news(state, `${company.name} est désormais « de la famille » pour ${gangName(port)} (${portName(port)}).`, { company: company.id });
}
// La règle d'une étoile prise par un rival, en une phrase (note, carte du gang).
export const regainText = () => `${MAFIA.regain} missions pour ce gang la ramènent : colis, service ou affaire noire.`;
// Une mission faite pour le gang de ce port : 'parcel', 'favour' ou 'dark'. Compte si l'étoile en cours la demande ;
// l'étoile monte quand toutes ses missions sont faites (compteurs remis à zéro). Rend la nouvelle étoile, ou null.
export function onMission(state, company, port, kind, n = 1) {
  if (!company || !darkPort(port)) return null;
  coverPaid(state, company, port); // la mission due pour une prise étouffée (sim/cover.js)
  const covered = coverReady(company), e = ensure(company, port), all = needOf(e), k = all?.any ? 'any' : kind, need = all?.[k];
  if (!covered && coverReady(company)) coverOpens(state, company, port); // sa toute première étoile
  if (!need) return null;
  e.p[k] = Math.min(need, (e.p[k] || 0) + n);
  if (!Object.entries(all).every(([q, x]) => (e.p[q] || 0) >= x)) return null;
  const from = e.lv;
  if (e.taken === from) e.taken = 0; // regagnée : la prochaine fois, l'échelle entière
  e.lv++; e.p = {};
  told(state, company, port, from, e.lv);
  return e.lv;
}
// Une étoile donnée d'un coup par le gang de ce port (la caisse de Viktor vendue, sim/trident/acts.js) : les missions déjà
// faites vers cette étoile sont effacées, la suivante repart de zéro. Rend la nouvelle étoile, ou null (déjà ✮4).
export function grantStar(state, company, port) {
  if (!company || !darkPort(port) || starAt(company, port) >= 4) return null;
  const first = !coverReady(company), from = starAt(company, port), e = ensure(company, port);
  if (e.taken === from) e.taken = 0; // prise par un rival, rendue ici : la prochaine fois, l'échelle entière
  e.lv = from + 1; e.p = {};
  if (first && coverReady(company)) coverOpens(state, company, port);
  told(state, company, port, from, e.lv);
  return e.lv;
}
// Un colis de ce gang trouvé par la douane (ou une affaire livrée en retard) : une mission effacée vers l'étoile suivante.
export function loseMission(company, port, kind) {
  const e = entryOf(company, port);
  if (!e) return;
  const k = (e.p[kind] || 0) > 0 ? kind : Object.keys(e.p).find((x) => e.p[x] > 0);
  if (k) e.p[k]--;
}
// Une affaire noire, une cargaison sous sanctions, un passager, une grosse affaire trouvés, ou une enveloppe pas rapportée :
// une étoile perdue (jamais sous ✮1, ni sous ✮2 chez soi), compteurs remis à zéro. caught : une prise de la douane, qui laisse
// ✮3 en place (MAFIA.keep) : perdue à chaque fouille, elle ramenait sans fin au même barreau une compagnie qui montait vers
// ✮4 dans quatre pays (56 fois en 12 parties d'experts, docs/balance/history.md). taken : un rival l'a prise (« Faire tomber un
// contact ») : MAFIA.regain missions la ramènent.
export function loseStar(state, company, port, { caught = false, taken = false } = {}) {
  if (!company || !darkPort(port)) return;
  const from = starAt(company, port), e = ensure(company, port), flag = PORTS[port].flag, wasFamily = starIn(company, flag) >= 4;
  if (from <= 1) { e.p = {}; return; }
  if (caught && from === MAFIA.keep) {
    const done = Object.values(e.p).some((n) => n > 0);
    e.p = {};
    if (done && company.human) (state.queuedNotes ??= []).push({ kind: 'warn', company: company.id, text: `À ${portName(port)}, ${gangName(port)} vous garde ✮${from}, mais vos missions vers ✮${from + 1} repartent de zéro.` });
    return;
  }
  e.lv = Math.max(1, from - 1); e.p = {};
  if (taken) e.taken = e.lv;
  if (wasFamily && starIn(company, flag) < 4 && company.family) company.family.lost = (company.family.lost || 0) + 1; // ses coups de la famille en cours raccourcissent (sim/family.js familyDaily)
  const to = starAt(company, port);
  if (to < from) told(state, company, port, from, to, taken);
}
// Ami de la Mafia : { pts, k (× le prix des papiers), lv (0 : inconnu, 1 à 3 : MAFIA.friend.levels) } (sim/shady.js papersQuote). Le prix ne
// s'explique pas (choix du propriétaire 2026-12-18 : « believe me my friend, it's the best price you can get »).
export function mafiaFriend(state, company) {
  const F = MAFIA.friend, from = state.t - F.days * D;
  const stars = darkPorts().reduce((a, p) => a + Math.max(0, starAt(company, p) - 1), 0);
  const pts = stars + (company?.papersT || []).filter((t) => t > from).length;
  const lv = F.levels.filter(([n]) => pts >= n).length;
  return { pts, k: lv ? 1 - F.levels[lv - 1][1] : 1, lv };
}
// ✮3 et plus : un retard pardonné dans la ville du gang (sim/dark.js lateGrudge).
export const forgives = (company, port) => starAt(company, port) >= 3;
// ✮4 : personne ne fouille les navires de la compagnie dans cette ville (sim/shady.js customsOdds).
export const untouchable = (company, port) => starAt(company, port) >= 4;
// Liens avec la Mafia pour le QG stratégique (sim/warroom.js) : pertes en plus quand « Frapper ses affaires » passe sous la table.
export const mafiaTies = (company) => Math.min(MAFIA.tiesMax, MAFIA.ties * darkPorts().reduce((a, p) => a + Math.max(0, starAt(company, p) - 1), 0));
// Deux compagnies associées (✮3 ou plus) au même gang : il les fait jouer l'une contre l'autre (sim/dark.js rivalK).
export const associate = (company, port) => starAt(company, port) >= MAFIA.board;

// ---------- Le partenariat (choix du propriétaire, 2026-12-21) ----------
// Une ville sous embargo paie cher ce qui lui manque (sim/economy.js embargoFactor), et rien n'y arrêtait une compagnie qui
// revenait vendre la même cargaison tous les dix jours. Son gang s'en mêle, sans finesse : après `free` ventes avec
// bénéfice ici en `window` jours, il prend tout le bénéfice de la suivante et s'invite comme « associé » : les `loads`
// cargaisons suivantes vendues ici lui laissent 1 − keep de leur bénéfice (« votre généreuse part » : `keep`, `homeKeep` dans
// son port d'attache ; tout le monde y passe, quelle que soit son étoile, choix du propriétaire 2026-12-22). Prévenu à
// la vente n° `warn`. Trois sorties (règle n° 2) : faire les cargaisons (une étoile, jusqu'à ✮`starCap`), payer pour en
// finir (pas d'étoile), refuser (sa rancune, `grudgeDays`) ; pas livrées à temps, la même rancune. Repris dans l'année
// (`again`), une cargaison de plus (`more`) à chaque fois. Une cargaison compte si elle vaut au moins `loadMin` de la valeur
// moyenne des ventes que le gang a vues ; le prix pour en finir : le bénéfice moyen de ces ventes, par cargaison due.
// Toutes les compagnies, l'ordinateur aussi ; jamais pendant une rancune du gang (elle tient déjà lieu de réponse).
export const PARTNER = {
  free: 3, warn: 2, window: 90,
  loads: 3, more: 1, again: 365, days: 120,
  keep: 0.02, loadMin: 0.5,
  homeKeep: 0.1,    // dans son port d'attache, la compagnie garde 10 % (« It just makes a better cut with the person from the home port »)
  starCap: 2,       // « I was thinking of this as just a way to become only 1star or 2star tops »
  grudgeDays: 365,
  ai: { payCash: 2 }, // l'ordinateur paie s'il a deux fois la somme en caisse, sinon il refuse
};
const partnerOf = (company, port) => company?.partner?.[port] || null;
// La part du bénéfice laissée à la compagnie sur une cargaison du partenariat : un peu plus chez elle.
export const partnerKeep = (company, port) => (company?.homePort === port ? PARTNER.homeKeep : PARTNER.keep);
// Le gang de ce port surveille-t-il les ventes de cette compagnie ?
export const partnerCity = (state, company, port) => !!company && darkPort(port) && isEmbargoed(port) && !grudgeAt(state, company, port);
const recentDeals = (state, P) => (P?.deals || []).filter((d) => d.t > state.t - PARTNER.window * D);
const owedOf = (state, P) => (P?.owed > 0 && P.until > state.t ? P.owed : 0);
// Les cargaisons qu'il demandera au prochain partenariat : une de plus s'il en a déjà imposé un dans l'année.
const nextLoads = (state, P) => (P?.last != null && state.t - P.last < PARTNER.again * D ? P.n + PARTNER.more : PARTNER.loads);
// Ce que le gang fera de la prochaine vente ici : null (rien), 'racket' (tout le bénéfice, et le partenariat commence) ou
// 'load' (une cargaison du partenariat), avec la part du bénéfice qu'il prend.
export function partnerTake(state, company, port) {
  if (!partnerCity(state, company, port)) return null;
  const P = partnerOf(company, port);
  if (owedOf(state, P)) return { kind: 'load', share: 1 - partnerKeep(company, port) };
  return recentDeals(state, P).length >= PARTNER.free ? { kind: 'racket', share: 1 } : null;
}
// La part du gang sur une vente ici au bénéfice `profit` : { kind, taken, kept } ou null (sim/actions.js quoteSale, écrans).
export function partnerQuote(state, company, port, profit) {
  const g = partnerTake(state, company, port);
  if (!g) return null;
  const taken = Math.round(Math.max(0, profit) * g.share);
  return { kind: g.kind, taken, kept: Math.max(0, profit) - taken };
}
// Pour les estimations (ordinateur, ordres permanents, débouchés à l'écran) : ce que le gang prendrait sur ce bénéfice.
export const partnerCut = (state, company, port, profit) => partnerQuote(state, company, port, profit)?.taken || 0;
// Où en est la compagnie avec ce gang, pour l'écran (null : il ne regarde pas) : ventes vues en `window` jours, date où la
// plus ancienne sort du compte, cargaisons dues, date limite, valeur minimale d'une cargaison, prix pour en finir,
// cargaisons du prochain partenariat.
export function partnerState(state, company, port) {
  if (!partnerCity(state, company, port)) return null;
  const P = partnerOf(company, port), deals = recentDeals(state, P), owed = owedOf(state, P);
  return {
    deals: deals.length, fades: deals.length ? deals[0].t + PARTNER.window * D : null,
    owed, until: owed ? P.until : 0, min: owed ? P.min : 0, cost: owed ? owed * P.unit : 0, next: nextLoads(state, P),
  };
}
// Le partenariat fait monter d'une étoile, jusqu'à ✮starCap.
function partnerStar(state, company, port) {
  const from = starAt(company, port);
  if (from >= PARTNER.starCap) return null;
  const covered = coverReady(company), e = ensure(company, port);
  if (!covered && coverReady(company)) coverOpens(state, company, port);
  e.lv = from + 1; e.p = {};
  told(state, company, port, from, e.lv);
  return e.lv;
}
// Une vente de négoce dans cette ville (sim/actions.js sellCargo, ni reprise sur place ni sortie de l'entrepôt). sale :
// { value (la vente, gang compris), profit (le bénéfice avant le gang), gang (partnerQuote) }.
export function onPartnerSale(state, company, port, sale) {
  if (!partnerCity(state, company, port)) return;
  const P = ((company.partner ??= {})[port] ??= { deals: [], owed: 0, until: 0, min: 0, unit: 0, last: null, n: 0 });
  const G = gangName(port), say = (step, text, extra = {}) => { if (company.human) (state.queuedNotes ??= []).push({ kind: 'partner', step, company: company.id, port, text, ...extra }); };
  if (sale.gang?.kind === 'load') {
    if (sale.value < P.min) {
      say('small', `À ${portName(port)}, ${G} prend sa part, mais une cargaison de moins de ${money(P.min)} ne compte pas pour le partenariat.`);
      return;
    }
    P.owed--;
    if (P.owed > 0) { say('load', `À ${portName(port)}, ${G} garde ${money(sale.gang.taken)} : votre généreuse part, ${money(sale.gang.kept)}. Encore ${P.owed} cargaison${P.owed > 1 ? 's' : ''} avant le ${formatDate(P.until, true)}.`); return; }
    P.owed = 0;
    const star = partnerStar(state, company, port);
    say('done', star ? `À ${portName(port)}, ${G} est satisfaite de son associé : le partenariat est fini.` : `À ${portName(port)}, ${G} est satisfaite de son associé : le partenariat est fini. Pas d'étoile de plus : elle ne fait pas monter au-delà de ✮${PARTNER.starCap} pour si peu.`);
    return;
  }
  if (!(sale.profit > 0)) return;
  P.deals = recentDeals(state, P);
  if (sale.gang?.kind !== 'racket') {
    P.deals.push({ t: state.t, value: Math.round(sale.value), profit: Math.round(sale.profit) });
    if (P.deals.length === PARTNER.warn) say('warn', `Deux belles affaires à ${portName(port)}… On l'a remarqué chez ${G} : elle aime les gens qui réussissent. Et elle compte. Après ${PARTNER.free} ventes avec bénéfice ici en ${PARTNER.window} jours, la suivante sera pour elle : tout son bénéfice, puis ${nextLoads(state, P)} cargaisons vendues ici dont elle gardera ${pctOf(1 - partnerKeep(company, port))} du bénéfice.`);
    return;
  }
  const seen = [...P.deals, { value: sale.value, profit: sale.profit }];
  const avg = (k) => seen.reduce((a, d) => a + d[k], 0) / seen.length;
  P.n = P.owed = nextLoads(state, P);
  P.last = state.t; P.until = state.t + PARTNER.days * D; P.deals = [];
  P.min = Math.round((avg('value') * PARTNER.loadMin) / 10000) * 10000;
  P.unit = Math.round(avg('profit') / 10000) * 10000;
  if (!company.human) { aiPartner(state, company, port); return; }
  say('start', `« Désormais, nous sommes associés. » À ${portName(port)}, ${G} prend les ${money(sale.gang.taken)} de bénéfice de cette vente.`, { taken: sale.gang.taken });
}
// Payer pour en finir : le bénéfice attendu des cargaisons dues, sans étoile.
export function payOffPartner(state, companyId, port) {
  const company = state.companies[companyId], P = partnerOf(company, port), owed = owedOf(state, P);
  if (!owed) return fail('Plus rien à régler avec ce gang.');
  const cost = owed * P.unit;
  if (company.cash < cost) return fail(`Il faut ${money(cost)} en caisse.`);
  book(state, company, -cost, 'discret');
  P.owed = 0;
  return { ok: true, cost };
}
// Refuser : le gang n'oublie pas (sim/dark.js grudgeAt : risque de saisie à chaque escale ici).
export function refusePartner(state, companyId, port) {
  const company = state.companies[companyId], P = partnerOf(company, port);
  if (!owedOf(state, P)) return fail('Plus rien à régler avec ce gang.');
  P.owed = 0;
  const until = (company.grudge ??= {})[port] = Math.max(company.grudge[port] || 0, state.t + PARTNER.grudgeDays * D);
  return { ok: true, until };
}
// L'ordinateur : il paie s'il en a largement les moyens, sinon il refuse (et évite la ville tant que dure la rancune).
function aiPartner(state, company, port) {
  const st = partnerState(state, company, port);
  if (st && company.cash >= st.cost * PARTNER.ai.payCash && payOffPartner(state, company.id, port).ok) return;
  refusePartner(state, company.id, port);
}
// Chaque jour : les cargaisons pas livrées à temps valent la rancune du gang.
function partnerDaily(state, c, notes) {
  for (const [port, P] of Object.entries(c.partner || {})) {
    if (!(P.owed > 0) || P.until > state.t) continue;
    P.owed = 0;
    if (!partnerCity(state, c, port)) continue; // embargo levé, ou déjà une rancune : rien de plus
    const until = (c.grudge ??= {})[port] = state.t + PARTNER.grudgeDays * D;
    if (c.human) notes.push({ kind: 'partner', step: 'late', company: c.id, port, text: `À ${portName(port)}, ${gangName(port)} n'a pas vu venir les cargaisons promises. Elle vous en veut jusqu'au ${formatDate(until, true)} : ${Math.round(DARK.grudgeSeize * 100)} % de risque de saisie à chaque escale ici.` });
  }
}

// ---------- Activer vos contacts ----------
// Déjà fait pendant cette escale ?
const contactedHere = (ship) => ship.contacted?.port === ship.port && ship.contacted.trips === (ship.st?.n ?? 0);
// Pourquoi ce navire ne peut pas activer les contacts ici (null : il peut). Le bouton le dit au survol.
export function contactsWhy(state, ship) {
  const company = companyOf(state, ship), port = ship.port;
  if (!port || !darkPort(port)) return 'Seulement dans une ville d\'un pays sous embargo.';
  if (starAt(company, port) < MAFIA.contactsFrom) return `Il faut ✮${MAFIA.contactsFrom} avec ${gangName(port)} : livrez d'abord des colis discrets partis d'ici.`;
  if (vendettaOf(state, company, port)) return 'La Mafia de ce pays veut votre sang, pas vos services : rien tant que dure la vendetta.';
  if (ship.status !== 'port' || ship.busyWhat || ship.plan || ship.cargo || ship.dark || ship.seized) return 'Le navire doit être à quai, cales vides et sans ordre en cours.';
  if (contactedHere(ship)) return 'Vos contacts ont déjà été activés pendant cette escale.';
  if (!iceOpen(state, port, state.t, ship)) return 'Le port est pris par les glaces.'; // une coque classe glace y reste plus longtemps
  return null;
}
// L'attente annoncée (en jours), chez soi deux fois plus courte.
export const contactsDays = (company, port) => MAFIA.contacts.days.map((d) => d * (shadowHome(company, port) ? MAFIA.contacts.homeK : 1));
export function startContacts(state, rng, ship) {
  const why = contactsWhy(state, ship);
  if (why) return fail(why);
  const [a, b] = contactsDays(companyOf(state, ship), ship.port);
  const hours = Math.round(rng.range(a, b) * D);
  ship.contacted = { port: ship.port, trips: ship.st?.n ?? 0 };
  ship.busyWhat = 'contacts';
  ship.busyUntil = state.t + hours;
  shipLog(state, ship, `Contacts activés à ${portName(ship.port)}`);
  return { ok: true, hours };
}
// Fin de l'attente : du travail (trois fois sur quatre) ou rien. Une mission de l'étoile en cours, pour cette compagnie
// seule : une affaire posée sur son tableau à elle (company.darkBoard, `mine`), ou un service (company.favours).
export function resolveContacts(state, ctx, rng, ship, notes) {
  const company = companyOf(state, ship), port = ship.port;
  const say = (extra) => { if (company.human) notes.push({ kind: 'contacts', company: company.id, shipId: ship.id, port, ...extra }); };
  if (!rng.chance(MAFIA.contacts.found)) {
    say({ found: false, text: `À ${portName(port)}, vos contacts reviennent bredouilles pour le ${ship.name}. Une autre escale, peut-être.` });
    return null;
  }
  const L = ladderOf(company, port), lv = L.lv;
  const wantsFavour = L.need?.any || (L.need?.favour && (L.have.favour || 0) < L.need.favour); // une étoile prise par un rival : un service compte aussi
  let job = null;
  if (lv >= 3 && !(wantsFavour && rng.chance(MAFIA.contacts.favour))) {
    const tier = lv >= 4 && rng.chance(MAFIA.contacts.top) ? 4 : 3;
    job = contactJob(state, ctx, rng, ship, tier) || (tier === 4 ? contactJob(state, ctx, rng, ship, 3) : null);
  }
  if (job) {
    say({ found: true, what: 'job', jobId: job.id, text: `À ${portName(port)}, vos hommes reviennent avec du travail pour le ${ship.name}.` });
    if (!company.human) maybeDarkOffer(state, ctx, rng, ship, port, notes, null); // l'ordinateur décide tout de suite
    return job;
  }
  const f = makeFavour(state, ctx, rng, ship);
  if (!f) {
    say({ found: false, text: `À ${portName(port)}, vos contacts reviennent bredouilles pour le ${ship.name}. Une autre escale, peut-être.` });
    return null;
  }
  (company.favours ??= []).push(f);
  say({ found: true, what: f.kind, favourId: f.id, text: `À ${portName(port)}, vos hommes reviennent : ${gangName(port)} a un service à vous demander.` });
  if (!company.human) aiFavour(state, rng, company, f);
  return f;
}
// Le navire appareille pendant l'attente des contacts ou la planque : elle s'arrête (sim/actions.js depart).
export function dropWait(state, ship) {
  if (ship.busyWhat === 'planque' && ship.hideout) {
    shipLog(state, ship, `Planque abandonnée à ${portName(ship.port)}`);
    ship.hideout = null;
  } else if (ship.busyWhat === 'contacts') shipLog(state, ship, `Contacts laissés à ${portName(ship.port)}`);
  ship.busyWhat = null;
  ship.busyUntil = state.t;
}

// Le joueur arrête l'attente (bouton de la carte des contacts) : rien de trouvé, rien de perdu ; une planque laissée ne
// compte pas.
export function stopWait(state, shipId) {
  const ship = shipById(state, shipId);
  if (!ship || (ship.busyWhat !== 'contacts' && ship.busyWhat !== 'planque')) return fail('Rien à arrêter.');
  dropWait(state, ship);
  return { ok: true };
}

// ---------- Les services (✮2) ----------
// Le montant d'un prêt pour cette compagnie aujourd'hui.
export const loanAmount = (state, company) => Math.round(clamp(netWorth(state, company.id) * MAFIA.loan.share, MAFIA.loan.min, MAFIA.loan.max) / 10000) * 10000;
// Les chances de descente de police pendant une planque, selon la discrétion du navire (1 voyant … 5 insoupçonnable).
export function hideoutOdds(state, ship) {
  if (untouchable(companyOf(state, ship), ship.port)) return 0; // ✮4 : la Mafia tient la ville, la police ne descend pas
  const lv = concealLevel(concealFactor(ship, cargoSteps(state, ship)));
  const [hi, lo] = MAFIA.hideout.raid;
  return hi - ((lv - 1) / 4) * (hi - lo);
}
// Un port corrompu où porter l'enveloppe, d'une traite pour ce navire (ni fermé, ni pris par les glaces).
function envelopeTo(state, ctx, rng, ship) {
  const company = companyOf(state, ship), from = ship.port;
  const near = PORT_IDS.filter((p) => p !== from && corruption(PORTS[p].flag) > 0.15 && !closedPort(company, p) && !isSeasonal(p) && !darkPort(p))
    .map((p) => ({ p, leg: oneLeg(state, ctx, ship, from, p) })).filter((x) => x.leg)
    .sort((a, b) => a.leg.nm - b.leg.nm).slice(0, MAFIA.envelope.near);
  return near.length ? rng.pick(near) : null;
}
function makeFavour(state, ctx, rng, ship) {
  const company = companyOf(state, ship), port = ship.port;
  const env = envelopeTo(state, ctx, rng, ship);
  const kinds = ['pret', 'planque', ...(env ? ['enveloppe'] : [])];
  const kind = rng.pick(kinds), until = state.t + MAFIA.contacts.keep * D;
  const base = { id: state.nextId++, kind, port, shipId: ship.id, until };
  if (kind === 'pret') return { ...base, amount: loanAmount(state, company) };
  if (kind === 'planque') {
    const days = rng.int(...MAFIA.hideout.days);
    return { ...base, days, pay: days * MAFIA.hideout.perDay };
  }
  const nm = Math.round(env.leg.nm);
  return { ...base, to: env.p, nm, pay: Math.round(rng.range(...MAFIA.envelope.pay) / 10000) * 10000, days: Math.round((nm / (24 * 13)) * 1.5 + 8) };
}
// Ce service peut-il être rendu, maintenant, par ce navire ? { ok, why }
export function favourFor(state, f) {
  const company = state.companies.find((c) => (c.favours || []).includes(f));
  const ship = shipById(state, f.shipId);
  if (!company || f.until <= state.t) return { ok: false, why: 'Ce service n\'est plus proposé.' };
  if (vendettaOf(state, company, f.port)) return { ok: false, why: 'La Mafia de ce pays veut votre sang, pas vos services.' };
  if (f.kind === 'pret') return company.cash >= f.amount ? { ok: true } : { ok: false, why: `Il faut ${money(f.amount)} en caisse.` };
  if (!ship || ship.owner !== company.id) return { ok: false, why: 'Le navire n\'est plus là.' };
  if (ship.status !== 'port' || ship.port !== f.port) return { ok: false, why: `Le navire doit être à quai à ${portName(f.port)}.` };
  if (ship.seized || ship.hijacked) return { ok: false, why: 'Le navire est retenu.' };
  if (f.kind === 'enveloppe') return ship.envelope ? { ok: false, why: 'Une enveloppe est déjà à bord.' } : { ok: true };
  if (ship.busyWhat || ship.plan || ship.cargo || ship.dark) return { ok: false, why: 'Le navire doit rester à quai, cales vides et sans ordre en cours.' };
  return { ok: true };
}
export function acceptFavour(state, companyId, favourId) {
  const company = state.companies[companyId], f = (company?.favours || []).find((x) => x.id === favourId);
  if (!f) return fail('Ce service n\'est plus proposé.');
  const q = favourFor(state, f);
  if (!q.ok) return fail(q.why);
  company.favours = company.favours.filter((x) => x !== f);
  if (f.kind === 'pret') {
    company.cash -= f.amount; // un prêt, pas une dépense : il reste à l'actif tant qu'il est dû (core.js lentOut)
    (company.mafiaLoans ??= []).push({ id: f.id, port: f.port, amount: f.amount, back: Math.round(f.amount * (1 + MAFIA.loan.rate)), due: state.t + MAFIA.loan.days * D, late: false });
    onMission(state, company, f.port, 'favour');
    return { ok: true, kind: f.kind };
  }
  const ship = shipById(state, f.shipId);
  if (f.kind === 'enveloppe') {
    ship.envelope = { id: f.id, from: f.port, to: f.to, pay: f.pay, deadline: state.t + f.days * D, back: null };
    shipLog(state, ship, `Enveloppe à remettre à ${portName(f.to)}`);
    return { ok: true, kind: f.kind };
  }
  ship.hideout = { id: f.id, port: f.port, pay: f.pay, odds: hideoutOdds(state, ship) };
  ship.busyWhat = 'planque';
  ship.busyUntil = state.t + f.days * D;
  shipLog(state, ship, `Planque pour ${gangName(f.port)} à ${portName(f.port)}`);
  return { ok: true, kind: f.kind };
}
// Refuser ne coûte rien.
export function declineFavour(state, companyId, favourId) {
  const company = state.companies[companyId];
  if (company) company.favours = (company.favours || []).filter((x) => x.id !== favourId);
  return { ok: true };
}
// Fin de la planque : la paie et un service, ou la descente de police (pas d'amende, pas de service, le navire repart à vide
// vers le port ouvert le plus proche).
export function endHideout(state, ctx, rng, ship, notes) {
  const H = ship.hideout, company = companyOf(state, ship);
  ship.hideout = null;
  if (!H) return;
  const say = (text, extra = {}) => { if (company.human) notes.push({ kind: 'favour', company: company.id, shipId: ship.id, port: H.port, text, ...extra }); };
  if (rng.chance(H.odds)) {
    const to = landFor(ctx, company, ship.port, ship);
    shipLog(state, ship, `Descente de police pendant la planque à ${portName(ship.port)}`);
    if (to) ship.plan = { to, speed: SHIP_TYPES[ship.type].speed, autoRefuel: true };
    say(to ? `Descente de police à ${portName(H.port)} pendant la planque : rien n'est trouvé à votre nom, mais le ${ship.name} doit partir. Il appareille à vide pour ${portName(to)}. Le service ne compte pas.` : `Descente de police à ${portName(H.port)} pendant la planque : le service ne compte pas.`, { raid: true });
    return;
  }
  book(state, company, H.pay, 'discret', ship);
  shipLog(state, ship, `Planque terminée à ${portName(H.port)} (${money(H.pay)})`);
  onMission(state, company, H.port, 'favour');
  say(`La planque du ${ship.name} à ${portName(H.port)} est finie : ${money(H.pay)} en liquide, et ${gangName(H.port)} s'en souviendra.`, { amount: H.pay });
}
// À chaque escale : l'enveloppe remise (avant la date) ou rapportée au gang (après).
export function envelopeOnArrival(state, ship, port, notes) {
  const E = ship.envelope, company = companyOf(state, ship);
  if (!E) return;
  const say = (text, extra = {}) => { if (company.human) notes.push({ kind: 'favour', company: company.id, shipId: ship.id, port, text, ...extra }); };
  if (port === E.to && state.t <= E.deadline) {
    ship.envelope = null;
    book(state, company, E.pay, 'discret', ship);
    shipLog(state, ship, `Enveloppe remise à ${portName(port)}`);
    onMission(state, company, E.from, 'favour');
    say(`À ${portName(port)}, l'enveloppe du ${ship.name} change de main : ${money(E.pay)} pour la course, et ${gangName(E.from)} s'en souviendra.`, { amount: E.pay });
  } else if (E.back && port === E.from) {
    ship.envelope = null;
    shipLog(state, ship, `Enveloppe rapportée à ${portName(port)}`);
    say(`Le ${ship.name} rapporte l'enveloppe à ${gangName(E.from)} : rien de perdu, rien de gagné.`);
  }
}
// Chaque jour : prêts échus (rendus, en retard ou jamais), enveloppes en retard, missions trouvées échues, partenariats échus,
// mission due pour une prise étouffée (sim/cover.js).
export function mafiaDaily(state, rng, notes) {
  for (const c of state.companies) {
    if (c.bankrupt) continue;
    const say = (text, extra = {}) => { if (c.human) notes.push({ kind: 'favour', company: c.id, text, ...extra }); };
    if (c.favours?.length) c.favours = c.favours.filter((f) => f.until > state.t);
    partnerDaily(state, c, notes);
    coverDaily(state, c);
    for (const L of [...(c.mafiaLoans || [])]) {
      if (L.due > state.t) continue;
      const r = rng.next();
      if (!L.late && r < MAFIA.loan.never) {
        c.mafiaLoans = c.mafiaLoans.filter((x) => x !== L);
        c.cash += L.amount; book(state, c, -L.amount, 'sinistres'); // le prêt sort de l'actif : une perte
        onMission(state, c, L.port, 'favour'); // jamais rendu : il compte pour deux services
        say(`À ${portName(L.port)}, ${gangName(L.port)} ne vous rendra jamais les ${money(L.amount)} prêtés. Mais on vous doit beaucoup, maintenant : ce prêt compte pour deux services.`);
      } else if (!L.late && r < MAFIA.loan.never + MAFIA.loan.late) {
        L.late = true; L.due = state.t + MAFIA.loan.lateDays * D;
        say(`À ${portName(L.port)}, ${gangName(L.port)} vous fait dire que le remboursement de ${money(L.amount)} attendra le ${formatDate(L.due, true)}.`);
      } else {
        c.mafiaLoans = c.mafiaLoans.filter((x) => x !== L);
        c.cash += L.amount; book(state, c, L.back - L.amount, 'discret');
        say(`À ${portName(L.port)}, ${gangName(L.port)} vous rend les ${money(L.amount)} prêtés, avec ${money(L.back - L.amount)} d'intérêts.`, { amount: L.back });
      }
    }
  }
  for (const ship of state.ships) {
    const E = ship.envelope, c = companyOf(state, ship);
    if (!E || !c) continue;
    if (!E.back && state.t > E.deadline) {
      E.back = state.t + MAFIA.envelope.back * D;
      if (c.human) notes.push({ kind: 'favour', company: c.id, shipId: ship.id, port: E.from, warn: true, text: `Trop tard pour l'enveloppe du ${ship.name} : rapportez-la à ${portName(E.from)} avant le ${formatDate(E.back, true)}, ou ${gangName(E.from)} vous retirera une étoile.` });
    } else if (E.back && state.t > E.back) {
      ship.envelope = null;
      loseStar(state, c, E.from);
    }
  }
}

// ---------- L'ordinateur ----------
// Un navire libre et vide d'une IA de l'ombre dans la ville d'un gang qui lui ouvre ses contacts : elle les active parfois.
export function aiContacts(state, rng, ship) {
  const company = companyOf(state, ship);
  if (company.ai?.leaning !== 'ombre' || contactsWhy(state, ship) || !rng.chance(MAFIA.ai.contacts)) return false;
  return startContacts(state, rng, ship).ok;
}
// Ce qu'une IA fait d'un service trouvé : le prêt si sa caisse en a plusieurs fois le montant, la planque avec un navire
// discret, l'enveloppe presque toujours.
export function aiFavour(state, rng, company, f) {
  const ship = shipById(state, f.shipId);
  const yes = f.kind === 'pret' ? company.cash >= f.amount * MAFIA.ai.loanCash
    : f.kind === 'planque' ? ship && hideoutOdds(state, ship) < 0.15 && rng.chance(MAFIA.ai.hideout)
      : rng.chance(MAFIA.ai.envelope);
  if (yes && acceptFavour(state, company.id, f.id).ok) return true;
  declineFavour(state, company.id, f.id);
  return false;
}
// Les étoiles d'une partie d'avant cette version (sim/migrations.js) : un gang qui vous faisait confiance passe à ✮2 ; un
// pays où vous avez livré une affaire noire met son gang le plus confiant à ✮3.
export function mafiaFromTrust(company, darkFrom) {
  if (company.mafia) return;
  const M = (company.mafia = {});
  for (const [p, t] of Object.entries(company.trust || {})) {
    if (!darkPort(p) || !t) continue;
    M[p] = t >= 2 ? { lv: 2, p: {} } : { lv: 1, p: { parcel: Math.min(1, t) } };
  }
  for (const f of DARK_FLAGS) {
    if (!darkFrom?.[f]) continue;
    const best = darkPorts().filter((p) => PORTS[p].flag === f).sort((a, b) => (company.trust?.[b] || 0) - (company.trust?.[a] || 0))[0];
    if (best) M[best] = { lv: Math.max(3, M[best]?.lv || 0), p: {} };
  }
}
