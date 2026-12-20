// La confiance de la Mafia : quatre étoiles par ville (choix du propriétaire, 2026-12-10).
//  Chaque gang d'un pays sous embargo (sim/dark.js darkPorts) juge votre compagnie à part : ✮1 Coursier, ✮2 Homme de
//  confiance, ✮3 Associé, ✮4 De la famille. On monte d'une étoile en faisant les missions de l'étoile où l'on est :
//    ✮1 → ✮2 : deux colis discrets partis de cette ville ;
//    ✮2 → ✮3 : deux services et un colis ;
//    ✮3 → ✮4 : trois affaires noires, un service et un colis.
//  Votre port de l'ombre vous connaît déjà : ✮2 d'emblée. Pris par la douane, on recule : un colis trouvé efface une mission,
//  une affaire noire, une cargaison sous sanctions ou un passager trouvés font perdre une étoile.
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
// Tout est dit avant la décision (règle n° 1) : chances, conséquences, et comment les éviter.
import { PORTS, PORT_IDS } from '../data/ports.js';
import { EMBARGOED, corruption, gangName } from '../data/sanctions.js';
import { book, news, portName, shipLog, shipById, companyOf, netWorth } from './core.js';
import { HOURS_PER_DAY, formatDate, clamp } from './util.js';
import { money } from './format.js';
import { shadowHome } from './home.js';
import { closedPort } from './shadow.js';
import { concealFactor, concealLevel, cargoSteps } from './shady.js';
import { SHIP_TYPES } from '../data/ships.js';
import { darkPort, darkPorts, vendettaOf, oneLeg, contactJob, landFor, maybeDarkOffer } from './dark.js';
import { isSeasonal, iceOpen } from './ice.js';

const D = HOURS_PER_DAY;
const fail = (msg) => ({ ok: false, msg });

export const MAFIA = {
  // Missions pour passer à l'étoile suivante, depuis l'étoile où l'on est.
  ladder: { 1: { parcel: 2 }, 2: { favour: 2, parcel: 1 }, 3: { dark: 3, favour: 1, parcel: 1 } },
  home: 2,          // port de l'ombre : on vous connaît déjà
  board: 3,         // étoile qui ouvre le tableau du gang et ses propositions à quai (affaires de ✮3)
  contactsFrom: 2,  // étoile qui ouvre « Activer vos contacts »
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
export const STAR_NAMES = ['Inconnu', 'Coursier', 'Homme de confiance', 'Associé', 'De la famille'];
// L'avantage de chaque étoile dans sa ville (cumulés), pour l'écran.
export const STAR_PERKS = {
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
// La fiche d'un gang pour une compagnie ({ lv, p: { parcel, favour, dark } }), créée au premier colis livré.
const entryOf = (company, port) => company?.mafia?.[port] || null;
// L'étoile d'une compagnie auprès du gang de ce port : 0 s'il ne la connaît pas.
export function starAt(company, port) {
  if (!company || !darkPort(port)) return 0;
  return Math.max(entryOf(company, port)?.lv || 0, shadowHome(company, port) ? MAFIA.home : 0);
}
// La meilleure étoile d'une compagnie dans un pays (la Russie compte depuis n'importe laquelle de ses villes).
export const starIn = (company, flag) => Math.max(0, ...darkPorts().filter((p) => PORTS[p].flag === flag).map((p) => starAt(company, p)));
export const DARK_FLAGS = Object.keys(EMBARGOED);
// Pays où la compagnie est « de la famille » (✮4).
export const familyIn = (company) => DARK_FLAGS.filter((f) => starIn(company, f) >= 4);
// Ce qu'il manque pour l'étoile suivante : { lv, need: { sorte: n }, have: { sorte: n } } ; need null à ✮4.
export function ladderOf(company, port) {
  const lv = Math.max(1, starAt(company, port)), e = entryOf(company, port);
  return { lv, need: MAFIA.ladder[lv] || null, have: { parcel: 0, favour: 0, dark: 0, ...(e && e.lv === lv ? e.p : {}) } };
}
function ensure(company, port) {
  const lv = starAt(company, port);
  const e = ((company.mafia ??= {})[port] ??= { lv: Math.max(1, lv), p: {} });
  if (e.lv < lv) { e.lv = lv; e.p = {}; } // port de l'ombre : l'étoile de départ
  return e;
}
// La note d'un changement d'étoile (scène du gang, ou un mot) : pour les joueurs ; une IA passe aux nouvelles à ✮4.
function told(state, company, port, from, to) {
  const flag = PORTS[port].flag, up = to > from;
  if (company.human) {
    const text = up
      ? `À ${portName(port)}, ${gangName(port)} vous voit désormais ✮${to} : ${STAR_NAMES[to]}. ${STAR_PERKS[to]}`
      : `À ${portName(port)}, ${gangName(port)} vous retire sa confiance : retour à ✮${to}, ${STAR_NAMES[to]}.`;
    (state.queuedNotes ??= []).push({ kind: 'gangLevel', company: company.id, port, flag, from, to, text });
  } else if (up && to >= 4) news(state, `${company.name} est désormais « de la famille » pour ${gangName(port)} (${portName(port)}).`, { company: company.id });
}
// Une mission faite pour le gang de ce port : 'parcel', 'favour' ou 'dark'. Compte si l'étoile en cours la demande ;
// l'étoile monte quand toutes ses missions sont faites (compteurs remis à zéro). Rend la nouvelle étoile, ou null.
export function onMission(state, company, port, kind, n = 1) {
  if (!company || !darkPort(port)) return null;
  const e = ensure(company, port), need = MAFIA.ladder[e.lv]?.[kind];
  if (!need) return null;
  e.p[kind] = Math.min(need, (e.p[kind] || 0) + n);
  const all = MAFIA.ladder[e.lv];
  if (!Object.entries(all).every(([k, x]) => (e.p[k] || 0) >= x)) return null;
  const from = e.lv;
  e.lv++; e.p = {};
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
// une étoile perdue (jamais sous ✮1, ni sous ✮2 chez soi), compteurs remis à zéro.
export function loseStar(state, company, port) {
  if (!company || !darkPort(port)) return;
  const from = starAt(company, port), e = ensure(company, port);
  if (from <= 1) { e.p = {}; return; }
  e.lv = Math.max(1, from - 1); e.p = {};
  const to = starAt(company, port);
  if (to < from) told(state, company, port, from, to);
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
  const wantsFavour = L.need?.favour && (L.have.favour || 0) < L.need.favour;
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
// Chaque jour : prêts échus (rendus, en retard ou jamais), enveloppes en retard, missions trouvées échues.
export function mafiaDaily(state, rng, notes) {
  for (const c of state.companies) {
    if (c.bankrupt) continue;
    const say = (text, extra = {}) => { if (c.human) notes.push({ kind: 'favour', company: c.id, text, ...extra }); };
    if (c.favours?.length) c.favours = c.favours.filter((f) => f.until > state.t);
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
