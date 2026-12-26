// QG stratégique (« War room » en anglais) : six coups contre un concurrent, à la place des campagnes (choix du
// propriétaire 2026-12-20, option A : « real leverage » au lieu de « multiple thorns on the side »). Quatre coups visent
// chacun le levier d'un chemin de victoire, le cinquième son argent :
//  - Contester un record (Compagnie légendaire) : une enquête ; s'il a besoin de ce record, son compte à rebours attend la
//    preuve.
//  - Semer le doute (La plus respectée) : sa confiance (officiel) ou sa vertu (sous la table), une seule des deux.
//  - Barrer ses rachats (Seul maître à bord) : des points de chance en moins à son prochain vote.
//  - Faire tomber un contact (La flotte fantôme) : une étoile de gang de moins, à regagner ; seulement ✮4 dans les quatre
//    pays, une fois par pays.
//  - Frapper ses affaires (tous) : de l'argent perdu sur ses navires, compté contre lui pour une créance.
// Le sixième sert votre propre « Seul maître à bord » : Forcer une vente (2026-12-25), un navire pris à prix fort et des
// actionnaires qui prennent peur ; il a son prix et ses règles à lui (sim/forcedsale.js) : ni voie, ni sortes, ni défense.
// Chacun des cinq autres se paie officiellement (public, votre nom dessus, payé en standing) ou sous la table (une rumeur, qui peut
// s'ébruiter, payée en ombre). Une sorte de ressource de base, et chaque sorte de plus rend le coup plus fort (×1, ×1,5,
// ×2) ; une sorte coûte la même chose en base ou en plus. Les défenses (avocats, service de presse, sûreté) s'achètent
// au bureau pour un an et font descendre d'un cran les coups qu'elles couvrent.
// Règle n° 1 : la cible apprend aussitôt ce qui la frappe, ce qu'elle a à faire et jusqu'à quand (le coup officiel avec
// le nom de l'attaquant ; le coup sous la table en rumeur, l'informateur dit qui). Rien de ce qui est dit ici ne dépend
// d'un tirage caché : les preuves d'une enquête sont nommées à son ouverture.
// Règle des victoires (2026-12-07) : jamais d'attente pour rien. Chaque effet donne au meneur quelque chose à faire
// (refaire une preuve, revenir à 100, regagner une étoile, offrir plus au vote).
import { PORTS, PORT_IDS } from '../data/ports.js';
import { CLIENTS } from '../data/clients.js';
import { SHIP_TYPES } from '../data/ships.js';
import { GOODS, FUTURE_GOODS } from '../data/goods.js';
import { corruption, gangName, EMBARGOED } from '../data/sanctions.js';
import { HOURS_PER_DAY, formatDate } from './util.js';
import { book, news, changeTrust, changeVirtue, sowDoubt, TRUST, standing, shipsOf, shipLog, portName, rivalsOf, netWorth, assetWorth } from './core.js';
import { mafiaTies, starAt, starIn, loseStar, familyIn, DARK_FLAGS, MAFIA } from './mafia.js';
import { darkPorts } from './dark.js';
import { shadowHome } from './home.js';
import { addInfamy, crossesLine, closedPort } from './shadow.js';
import { isEmbargoed } from './shady.js';
import { VICTORY, VICTORY_KINDS, VICTORY_INFO, victoryOn, victoryProgress, dominationRivals, shadowReady, shadowFrozen, legendClear, legendFrozen } from './victory.js';
import { hon, DEEDS, RECORDS, EVIL, LEGAL_GOODS, recordHolder, recordsHeld, legendCount, recordWeight, deedCount, onHostile, onDealt, HONOURS } from './honours.js';
import { leakK, pressK } from './perks.js';
import { moveOrder } from './order.js';
import { outOfTakeovers, TAKEOVER, canTakeover, ownBid } from './takeover.js';
import { forceWhy, FORCED } from './forcedsale.js';
import { damage } from './defects.js';
import { pointsEarned, dropStep } from './crew.js';
import { piracyZoneAt, piracyNow } from './piracy.js';
import { shipDwt } from './tech.js';
import { seaOf } from './regions.js';
import { money, pctOf, tonnes } from './format.js';
import { styleOf, STYLE_SAFE_CASH, aiMisses } from '../data/aistyles.js';
import { leaderSay } from './leadersay.js';
import { setProof } from './closeness.js';

const D = HOURS_PER_DAY;
const round10k = (v) => Math.round(v / 10000) * 10000;

// Réglages (les nombres approuvés par le propriétaire le 2026-12-20, « Yes, build it » ; pas encore mesurés).
export const WAR = {
  share: 0.02, worthFloor: 5e6, // l'argent : 2 % de la valeur nette de la cible, 5 M$ comptés au moins (le prix d'une guerre ouverte d'avant)
  trust: 4, virtue: 6, infamy: 10, // confiance (officiel) ; vertu et infamie au dossier secret (sous la table)
  pawnDays: 180,                // un haut fait, un record ou un méfait mis en gage : son avantage coupé six mois (il compte toujours)
  shipDays: 60,                 // un navire prêté : hors service 60 jours
  loyalty: 3,                   // la fidélité de votre chargeur le plus fidèle
  wear: 15,                     // l'usure d'un navire : points d'état
  mult: [0, 1, 1.5, 2],         // l'effet selon le cran : une, deux ou trois sortes payées, un cran de moins par défense
  every: 180,                   // un même coup d'un même attaquant sur une même cible : une fois tous les six mois
  leverDays: 30,                // un levier pris (un attaquant à la fois) : au moins 30 jours, puis tant que l'effet dure
  leak: 0.3, leakVirtue: 12, leakFine: 0.5, // sous la table : 30 % de fuite ; vertu −12, amende de la moitié de l'argent payé
  defence: 0.01, defenceDays: 365, // une défense : 1 % de votre valeur nette, pour un an
  doubt: [0, 4, 6, 8],          // Semer le doute : points de confiance (officiel) ou de vertu (sous la table), par cran
  bar: [0, 15, 22, 30], barDays: 180, // Barrer ses rachats : points de chance en moins à son prochain vote, dans les six mois
  order: 4,                     // Faire tomber un contact, ×1,5 : l'ordre des mers remonte d'autant
  hit: [0, 2, 3, 4], hitDays: 30, // Frapper ses affaires : il perd 2, 3 ou 4 fois l'argent, en deux coups sous 30 jours
  aiEvery: 90,                  // un ordinateur : un coup par trimestre au plus
};
// Les preuves d'une enquête (Contester un record) : environ un quart du seuil du record, × le cran (arrondi au-dessus).
// Des cibles nommées quand un simple compte serait trop facile (marchandises, ports).
export const PROOF = { ponctuel: 80, glace: 8, villes: 5, coup: 1, coupShare: 0.9, produits: 5, ports: 7, familles: 2, armada: 2, avenir: 0.25 };

export const ROUTES = { official: 'Officiel', under: 'Sous la table' };
export const MOVES = {
  contester: { name: 'Contester un record', icon: '🏆', path: 'legend', official: ['argent', 'record', 'confiance'], under: ['argent', 'vertu', 'mefait'],
    get line() { return `Une enquête sur un de ses records : s'il lui en reste moins de ${VICTORY.legendRecords} sûrs, son compte à rebours attend qu'il refasse la preuve.`; } },
  doute: { name: 'Semer le doute', icon: '🌟', path: 'reputation', official: ['argent', 'hautfait', 'confiance'], under: ['argent', 'vertu', 'infamie'],
    get line() { return `Sa confiance (officiel) ou sa vertu (sous la table) baisse ; sa tenue à 100 attend son retour. La confiance prise revient en ${TRUST.answer} livraisons à l'heure.`; } },
  barrer: { name: 'Barrer ses rachats', icon: '🚩', path: 'domination', official: ['confiance', 'tentative', 'place'], under: ['argent', 'vertu', 'mefait'],
    line: 'Des points de chance en moins au vote de sa prochaine offre de rachat.' },
  contact: { name: 'Faire tomber un contact', icon: '🗡', path: 'shadow', official: ['argent', 'navire', 'hautfait'], under: ['etoile', 'argent', 'infamie'],
    line: 'Une étoile de gang de moins, une fois par pays, quand il a ✮4 dans les quatre ; son compte à rebours attend qu\'il la regagne.' },
  frapper: { name: 'Frapper ses affaires', icon: '💣', path: null, official: ['argent', 'navire', 'fidelite'], under: ['argent', 'equipage', 'usure'],
    line: 'De l\'argent perdu sur ses navires, compté contre lui pour une créance.' },
  // Pour vous, pas contre un chemin de la cible (serves) ; payé et joué par sim/forcedsale.js, pas par launchWar.
  vente: { name: 'Forcer une vente', icon: '🚢', path: null, serves: 'domination', official: [], under: [],
    get line() { return `Un de ses navires, payé ${FORCED.price} fois sa valeur, surtout à son équipage. Ses actionnaires prennent peur : votre prochaine offre de rachat a plus de chances.`; } },
};
// Le coup qui vise chaque chemin de victoire.
export const MOVE_OF = { legend: 'contester', reputation: 'doute', domination: 'barrer', shadow: 'contact' };
export const RES = {
  argent: { name: 'Argent', icon: '💰' },
  confiance: { name: 'Confiance', icon: '🤝' },
  hautfait: { name: 'Un haut fait en gage', icon: '🎖', pawn: 'deed' },
  record: { name: 'Un record en gage', icon: '🏆', pawn: 'record' },
  tentative: { name: 'Une tentative de rachat', icon: '🚩' },
  place: { name: 'Une place de navire', icon: '⚓' },
  navire: { name: 'Un navire prêté', icon: '🚢' },
  fidelite: { name: 'La fidélité d\'un chargeur', icon: '📦' },
  vertu: { name: 'Vertu', icon: '💚' },
  infamie: { name: 'Infamie', icon: '🕳' },
  mefait: { name: 'Un méfait en gage', icon: '🕴', pawn: 'evil' },
  etoile: { name: 'Une étoile de gang', icon: '✮' },
  usure: { name: 'L\'usure d\'un navire', icon: '🔧' },
  equipage: { name: 'L\'expérience d\'un équipage', icon: '🧔' },
};
// Les défenses (une à la fois par sorte, pour un an) : ce qu'elles couvrent.
export const DEFENCES = {
  avocats: { name: 'Avocats', icon: '⚖', line: 'Les coups officiels contre vous descendent d\'un cran.' },
  presse: { name: 'Service de presse', icon: '📰', line: '« Semer le doute » contre vous descend d\'un cran, officiel ou sous la table.' },
  surete: { name: 'Sûreté', icon: '🛡', line: 'Les coups sous la table contre vous descendent d\'un cran.' },
};
export const DEFENCE_IDS = Object.keys(DEFENCES);

// ---------- Prix ----------
export const warPrice = (state, targetId) => Math.max(10000, round10k(WAR.share * Math.max(WAR.worthFloor, assetWorth(state, targetId))));
export const defencePrice = (state, cid) => Math.max(10000, round10k(WAR.defence * Math.max(WAR.worthFloor, netWorth(state, cid))));

// ---------- État partagé (sauvegardé) ----------
export const warMoves = (state) => state.war || [];
export const openMoves = (state) => warMoves(state).filter((m) => m.open);
export const movesAgainst = (state, cid) => openMoves(state).filter((m) => m.target === cid);
export const payersOf = (m) => (m.partner != null ? [m.by, m.partner] : [m.by]);
export const movesBy = (state, cid) => openMoves(state).filter((m) => payersOf(m).includes(cid));
// Le levier d'une cible pris par un attaquant (un à la fois) : le coup ouvert, ou null.
export const leverOf = (state, targetId, move) => openMoves(state).find((m) => m.target === targetId && m.move === move) || null;
// Prochain jour où cet attaquant peut rejouer ce coup sur cette cible.
export const nextAt = (c, targetId, move) => c?.warT?.[`${targetId}:${move}`] ?? -Infinity;
export const defenceOn = (state, c, id) => (c?.defences?.[id] ?? -Infinity) > state.t;
// Mis en gage (sim/perks.js lit company.pawned : l'avantage est coupé tant que l'entrée existe).
export const pawnedUntil = (c, kind, id) => c?.pawned?.[kind]?.[id] ?? null;

// Messages différés (comme sim/plots.js) : ils partent avec la prochaine journée.
function queue(state, company, kind, text, extra = {}) {
  if (!company?.human) return;
  (state.queuedNotes ??= []).push({ kind, company: company.id, text, ...extra });
}

// ---------- Ressources : ce qu'on a, ce qu'on choisit, ce qu'on paie ----------
const familyOf = (type) => SHIP_TYPES[type].holds[0];
// Un navire qu'on peut prêter : à quai, sans rien à faire (ni cargaison, ni départ, ni livraison, ni affaire louche).
export const freeShips = (state, c) => shipsOf(state, c.id).filter((s) => s.status === 'port' && !s.busyWhat && !s.cargo && !s.plan && !s.pendingDelivery
  && !s.seized && !s.hijacked && !s.contraband && !s.dark && !s.voyage);
const topShipper = (c) => Object.entries(c.clients || {}).filter(([id, r]) => CLIENTS[id] && (r.loyalty || 0) > 0).sort((a, b) => b[1].loyalty - a[1].loyalty)[0] || null;
// Une étoile qu'on peut céder : là où elle peut baisser (jamais sous ✮1, ni sous ✮2 chez soi : sim/mafia.js loseStar).
const starFloor = (c, port) => (shadowHome(c, port) ? MAFIA.home : 1);
const starPorts = (c) => darkPorts().filter((p) => starAt(c, p) > starFloor(c, p)).sort((a, b) => starAt(c, a) - starAt(c, b));
const crewShips = (state, c) => shipsOf(state, c.id).filter((s) => pointsEarned(s) >= 1).sort((a, b) => pointsEarned(a) - pointsEarned(b));
const wearShips = (state, c) => shipsOf(state, c.id).filter((s) => !s.seized && !s.hijacked).sort((a, b) => b.condition - a.condition);
// Honneurs tenus et pas déjà en gage. Un record dont l'avantage ne se perd pas (keeps) n'est pas un gage : il ne coûterait rien.
const heldHonours = (state, c, kind) => (kind === 'deed' ? Object.keys(c.hon?.deeds || {}).filter((id) => DEEDS[id])
  : recordsHeld(state, c.id, kind === 'evil' ? 'evil' : 'record')).filter((id) => pawnedUntil(c, kind, id) == null && !(kind === 'record' && RECORDS[id].keeps));
const honourName = (kind, id) => (kind === 'deed' ? DEEDS : kind === 'evil' ? EVIL : RECORDS)[id]?.name || id;

// Les choix d'une ressource (navire, port, honneur), le premier par défaut ; null si elle n'en demande pas.
export function resChoices(state, c, id) {
  const R = RES[id];
  if (R.pawn) return heldHonours(state, c, R.pawn).map((v) => ({ v, label: honourName(R.pawn, v) }));
  if (id === 'navire') return freeShips(state, c).map((s) => ({ v: s.id, label: `${s.name} (${portName(s.port)})` }));
  if (id === 'usure') return wearShips(state, c).map((s) => ({ v: s.id, label: `${s.name} (état ${Math.round(s.condition)})` }));
  if (id === 'equipage') return crewShips(state, c).map((s) => ({ v: s.id, label: `${s.name} (${pointsEarned(s)} points d'équipage)` }));
  if (id === 'etoile') return starPorts(c).map((p) => ({ v: p, label: `${portName(p)} ✮${starAt(c, p)}` }));
  return null;
}
// Pourquoi cette ressource ne se paie pas aujourd'hui (null : elle se paie).
export function resWhy(state, c, id, price) {
  const s = standing(c);
  if (id === 'argent') return c.cash < price ? `Il faut ${money(price)} en caisse.` : null;
  if (id === 'confiance') return s.confidence < WAR.trust ? 'Pas assez de confiance.' : null;
  if (id === 'vertu') return s.virtue < WAR.virtue ? 'Pas assez de vertu.' : null;
  if (id === 'tentative') return !c.pact || (c.pact.buys || 0) < 1 ? 'Aucune tentative de rachat accordée par vos actionnaires.' : null;
  if (id === 'place') return !c.pact || !(c.pact.limit >= 2) ? 'Pas de place de navire à céder.' : null;
  if (id === 'fidelite') return topShipper(c) ? null : 'Aucun chargeur ne vous est fidèle.';
  if (id === 'infamie') return null;
  const ch = resChoices(state, c, id);
  if (ch && !ch.length) {
    return { hautfait: 'Aucun haut fait à mettre en gage.', record: 'Aucun record à mettre en gage.', mefait: 'Aucun méfait à mettre en gage.',
      navire: 'Il faut un navire à quai, sans cargaison ni départ prévu.', usure: 'Aucun navire.', equipage: 'Aucun équipage avec un point gagné.',
      etoile: 'Aucune étoile de gang à céder.' }[id] || 'Indisponible.';
  }
  return null;
}
// Ce que la ressource coûte, en clair (avant de payer).
export function resCost(state, c, id, price, pick = null, bare = false) { // bare : sans le nom de ce qu'on donne (le choix est écrit à côté)
  const ch = resChoices(state, c, id), x = ch?.find((o) => o.v === pick) ?? ch?.[0];
  const R = RES[id];
  const months = Math.round(WAR.pawnDays / 30);
  if (R.pawn) return !x ? R.name : bare ? `son avantage coupé ${months} mois` : `« ${x.label} » en gage : son avantage coupé ${months} mois`;
  switch (id) {
    case 'argent': return money(price);
    case 'confiance': return `confiance −${WAR.trust}`;
    case 'vertu': return `vertu −${WAR.virtue}`;
    case 'infamie': return crossesLine(c, WAR.infamy) ? `infamie +${WAR.infamy} : la liste noire, pour toujours` : `infamie +${WAR.infamy} au dossier secret`;
    case 'tentative': return 'une tentative de rachat de moins';
    case 'place': return `limite de navires ${c.pact?.limit} → ${(c.pact?.limit || 1) - 1} jusqu'à la réunion de fin juin`;
    case 'navire': return !x ? R.name : bare ? `hors service ${WAR.shipDays} jours` : `${x.label} : hors service ${WAR.shipDays} jours`;
    case 'fidelite': { const t = topShipper(c); return t ? `${CLIENTS[t[0]].name} : fidélité −${WAR.loyalty}` : R.name; }
    case 'etoile': return !x ? R.name : bare ? `→ ✮${starAt(c, x.v) - 1}` : `${x.label} → ✮${starAt(c, x.v) - 1}`;
    case 'usure': return !x ? R.name : bare ? `état −${WAR.wear}` : `${x.label} : état −${WAR.wear}`;
    case 'equipage': return !x ? R.name : bare ? 'un point de moins' : `${x.label} : un point de moins`;
    default: return R.name;
  }
}
// Payer : la ressource quitte la compagnie. Rend l'argent payé (0 sinon).
function payRes(state, rng, c, id, pick, price) {
  const ch = resChoices(state, c, id), x = ch?.find((o) => o.v === pick) ?? ch?.[0];
  const R = RES[id];
  if (R.pawn) { if (x) ((c.pawned ??= {})[R.pawn] ??= {})[x.v] = state.t + WAR.pawnDays * D; return 0; }
  const ship = x && typeof x.v === 'number' ? state.ships.find((s) => s.id === x.v) : null;
  switch (id) {
    case 'argent': book(state, c, -price, 'divers'); return price;
    case 'confiance': changeTrust(c, -WAR.trust, 'QG stratégique'); return 0;
    case 'vertu': changeVirtue(c, -WAR.virtue, 'QG stratégique'); return 0;
    case 'infamie': addInfamy(c, WAR.infamy); return 0;
    case 'tentative': c.pact.buys = Math.max(0, (c.pact.buys || 0) - 1); return 0;
    case 'place': c.pact.limit -= 1; c.pact.lent = (c.pact.lent || 0) + 1; return 0; // rendue à la réunion (sim/pact.js outcome)
    case 'navire':
      if (ship) { ship.busyWhat = 'mission'; ship.busyUntil = state.t + WAR.shipDays * D; shipLog(state, ship, `En mission pour le QG stratégique, ${WAR.shipDays} jours`); }
      return 0;
    case 'fidelite': { const t = topShipper(c); if (t) t[1].loyalty = Math.max(0, t[1].loyalty - WAR.loyalty); return 0; }
    case 'etoile': if (x) loseStar(state, c, x.v); return 0;
    case 'usure':
      if (ship) { damage(ship, rng.pick(['coque', 'machines', 'pont']), WAR.wear, rng, state.t); shipLog(state, ship, `Usé pour le QG stratégique : état ${Math.round(ship.condition)}`); }
      return 0;
    case 'equipage': if (ship) { dropStep(ship); shipLog(state, ship, 'L\'équipage perd un point d\'expérience pour le QG stratégique'); } return 0;
    default: return 0;
  }
}

// ---------- Ce que vise chaque coup ----------
// Les records de la cible qu'une enquête peut viser : tenus par elle, jamais contestés tant qu'elle les tient.
export const contestable = (state, tg) => recordsHeld(state, tg.id).filter((id) => PROOF[id] != null && (id !== 'avenir' || FUTURE_GOODS.length) && !tg.contests?.[id]);
// Contester ce record arrêterait-il son compte à rebours ? (il lui resterait moins de cinq places sûres, victory.js legendFrozen)
export const contestStops = (state, tg, id) => legendClear(state, tg) - recordWeight(id) < VICTORY.legendRecords;
// Les pays où la cible peut perdre une étoile (la meilleure étoile du pays baisse : tous ses ports à ce niveau la perdent).
// Seulement une fois ✮4 dans les quatre pays, et une fois par pays (choix du propriétaire 2026-12-24) : la règle des records,
// contestés dès le cinquième et une seule fois. Avant, un coup tombait dès le premier ✮4 : une compagnie de l'ombre qui
// allait mieux perdait 84 étoiles en 12 parties d'essai, presque toujours avant que ses quatre pays soient prêts.
function countryDrop(c, flag) {
  const top = starIn(c, flag);
  if (top < 2) return false;
  const at = darkPorts().filter((p) => PORTS[p].flag === flag && starAt(c, p) === top);
  return at.every((p) => top > starFloor(c, p));
}
export const contactFlags = (tg) => (familyIn(tg).length < DARK_FLAGS.length ? [] : DARK_FLAGS.filter((f) => countryDrop(tg, f) && !tg.contactHit?.[f]));
// Le gang d'un pays, avec son pays (« la Bratva (Russie) »).
const countryName = (flag) => {
  const p = darkPorts().find((x) => PORTS[x].flag === flag);
  const country = EMBARGOED[flag]?.name || flag;
  return p ? `${gangName(p)} (${country})` : `la pègre locale (${country})`;
};

// ---------- Défenses et crans ----------
// La défense de la cible qui couvre ce coup (une seule compte : elles ne s'additionnent pas).
export function shieldOf(state, tg, move, route) {
  if (move === 'doute' && defenceOn(state, tg, 'presse')) return 'presse';
  if (route === 'official' && defenceOn(state, tg, 'avocats')) return 'avocats';
  if (route === 'under' && defenceOn(state, tg, 'surete')) return 'surete';
  return null;
}
// Le cran : une sorte payée 1, deux 2, trois 3 ; une défense en retire un (0 : le coup ne fait rien).
const levelOf = (n, shield) => Math.max(0, Math.min(3, n) - (shield ? 1 : 0));

// ---------- Associée (« tout le monde peut s'allier ») : une compagnie de l'ordinateur paie l'argent ----------
const aheadOf = (state, tg, c) => netWorth(state, tg.id) > netWorth(state, c.id)
  || VICTORY_KINDS.some((k) => victoryOn(state, k) && victoryProgress(state, tg, k).frac >= 0.6);
export function partnerAnswer(state, partnerId, targetId, byId, move) {
  const pa = state.companies[partnerId], tg = state.companies[targetId];
  if (!pa || pa.bankrupt || !tg || partnerId === targetId || partnerId === byId) return { ok: false, why: 'Associée impossible.' };
  if (pa.human) return { ok: false, why: 'Un autre joueur ne peut pas être invité.' };
  if (pa.ai?.leaning === 'vertueux' && !tg.blacklisted) return { ok: false, why: `${pa.name} refuse : une compagnie vertueuse ne s'en prend qu'à la liste noire.` };
  if (pa.cash < warPrice(state, targetId) * 3) return { ok: false, why: `${pa.name} refuse : elle n'en a pas les moyens.` };
  if (nextAt(pa, targetId, move) > state.t) return { ok: false, why: `${pa.name} a déjà joué ce coup contre ${tg.name} ces six derniers mois.` };
  if (!aheadOf(state, tg, pa)) return { ok: false, why: `${pa.name} refuse : ${tg.name} ne la dépasse pas.` };
  return { ok: true, why: `${pa.name} est partante : elle paie l'argent.` };
}

// ---------- Vérifier, annoncer, lancer ----------
// plan : { target, move, route, kinds: [ids], picks: { id: choix }, record (Contester), partner (id ou null) }.
// Pourquoi ce coup ne se joue pas contre cette cible aujourd'hui, quelles que soient les ressources (null : il se joue).
export function moveWhy(state, byId, targetId, move, record = null) {
  const by = state.companies[byId], tg = state.companies[targetId];
  if (!by || !tg || tg.bankrupt || tg.id === byId || !MOVES[move]) return 'Cible invalide.';
  if (move === 'vente') return forceWhy(state, byId, targetId); // ses règles à lui (sim/forcedsale.js)
  if (move === 'contester') {
    const ids = contestable(state, tg);
    if (!recordsHeld(state, tg.id).length) return `${tg.name} ne détient aucun record.`;
    if (!recordsHeld(state, tg.id).some((id) => PROOF[id] != null)) return `Le seul record de ${tg.name}, « ${RECORDS[recordsHeld(state, tg.id)[0]].name} », ne se conteste pas.`;
    if (!ids.length) return `Chacun de ses records a déjà été contesté (une fois tant qu'il le tient).`;
    if (record && !ids.includes(record)) return 'Ce record ne peut plus être contesté.';
  }
  if (move === 'barrer' && outOfTakeovers(tg)) return `Sur la liste noire, ${tg.name} ne rachète personne : rien à barrer.`;
  if (move === 'contact' && familyIn(tg).length < DARK_FLAGS.length) return `${tg.name} n'a pas ✮4 dans les quatre pays : ses contacts ne risquent rien d'ici là.`;
  if (move === 'contact' && !contactFlags(tg).length) return `Chacun des contacts de ${tg.name} est déjà tombé (une fois par pays).`;
  if (move === 'frapper' && !shipsOf(state, tg.id).length) return `${tg.name} n'a aucun navire.`;
  const next = nextAt(by, tg.id, move);
  if (next > state.t) return `Vous avez déjà joué ce coup contre ${tg.name} : de nouveau le ${formatDate(next, true)}.`;
  const lever = leverOf(state, tg.id, move);
  if (lever) return lever.known.includes(byId) || lever.route === 'official'
    ? `${state.companies[lever.by]?.name || '?'} tient déjà ce levier contre ${tg.name} : un attaquant à la fois.`
    : `Quelqu'un tient déjà ce levier contre ${tg.name} : un attaquant à la fois.`;
  return null;
}
export function warCheck(state, byId, plan) {
  const by = state.companies[byId], tg = state.companies[plan.target], M = MOVES[plan.move];
  if (!M || !ROUTES[plan.route]) return 'Cible invalide.';
  const w = moveWhy(state, byId, plan.target, plan.move, plan.record);
  if (w) return w;
  const kinds = plan.kinds || [];
  if (!kinds.length) return 'Choisissez au moins une ressource.';
  if (new Set(kinds).size !== kinds.length || kinds.length > 3 || kinds.some((id) => !M[plan.route].includes(id))) return 'Ressources invalides.';
  const price = warPrice(state, tg.id);
  for (const id of kinds) { const w = resWhy(state, by, id, price); if (w) return w; }
  if (plan.partner != null) {
    if (!M[plan.route].includes('argent') || kinds.includes('argent')) return 'L\'associée paie l\'argent : laissez-le-lui.';
    if (kinds.length >= 3) return 'Trois sortes au plus, celle de l\'associée comprise.';
    const a = partnerAnswer(state, plan.partner, tg.id, byId, plan.move);
    if (!a.ok) return a.why;
  }
  return null;
}
// Ce qui est annoncé avant de payer : prix, cran, défense, effet, fuite.
export function warForecast(state, byId, plan) {
  const by = state.companies[byId], tg = state.companies[plan.target];
  const price = warPrice(state, plan.target);
  const n = (plan.kinds || []).length + (plan.partner != null ? 1 : 0);
  const shield = shieldOf(state, tg, plan.move, plan.route);
  const level = levelOf(n, shield);
  const under = plan.route === 'under', clean = !under || !!tg.blacklisted;
  const payers = plan.partner != null ? [byId, plan.partner] : [byId];
  const leak = under && !tg.blacklisted ? WAR.leak * leakK(state, payers) : 0;
  const cash = (plan.kinds || []).includes('argent') ? price : 0;
  const out = { price, cash, n, raw: Math.min(3, n), level, mult: WAR.mult[level], shield, clean, leak, fine: round10k(cash * WAR.leakFine), payers };
  const mv = plan.move;
  if (mv === 'contester') {
    const id = plan.record || contestable(state, tg)[0];
    return { ...out, record: id, proof: id && level ? proofPreview(state, tg, id, level) : null, stops: !!id && contestStops(state, tg, id) };
  }
  if (mv === 'doute') return { ...out, points: Math.round(WAR.doubt[level] * pressK(tg)), score: under ? 'vertu' : 'confiance', hold: !!tg.repHold };
  if (mv === 'barrer') return { ...out, points: WAR.bar[level], until: state.t + WAR.barDays * D };
  if (mv === 'contact') {
    const flags = contactFlags(tg).slice(0, level >= 3 ? 2 : 1);
    return { ...out, flags: level ? flags : [], order: level === 2 ? WAR.order : 0 };
  }
  const ties = under ? mafiaTies(by) : 0;
  return { ...out, ties, loss: Math.round(price * WAR.hit[level] * (1 + ties)), until: state.t + WAR.hitDays * D };
}
// L'effet en une phrase (écran et notes).
export function effectText(state, f, move, tg) {
  if (!f.n) return 'Rien pour l\'instant : choisissez ce que vous payez.'; // aucune ressource cochée
  if (!f.level) return 'Rien : sa défense l\'arrête.';
  if (move === 'contester') {
    if (!f.record) return 'Aucun record à contester.';
    return f.stops ? `Enquête sur « ${RECORDS[f.record].name} » : ${f.proof}. Son compte à rebours « ${VICTORY_INFO.legend.name} » attend la preuve.`
      : `Enquête sur « ${RECORDS[f.record].name} » : ${f.proof}. Elle n'arrête pas son compte à rebours « ${VICTORY_INFO.legend.name} » : il lui reste ${VICTORY.legendRecords} records sûrs ou plus.`;
  }
  if (move === 'doute') {
    const lost = f.score === 'vertu' ? `Sa vertu −${f.points}` : `Sa confiance −${f.points}, rendue par ses ${TRUST.answer} prochaines livraisons à l'heure`;
    return f.hold ? `${lost} ; son compte à rebours « ${VICTORY_INFO.reputation.name} » attend son retour à 100.` : `${lost}.`;
  }
  if (move === 'barrer') return `−${f.points} points de chance au vote de sa prochaine offre de rachat, d'ici le ${formatDate(f.until, true)}.`;
  if (move === 'contact') {
    const names = f.flags.map(countryName);
    const stars = names.length > 1 ? `une étoile de moins auprès de ${names[0]} et de ${names[1]}` : `une étoile de moins auprès de ${names[0]}`;
    return f.order ? `${stars}, et la boussole morale +${f.order} ; le compte à rebours « ${VICTORY_INFO.shadow.name} » attend qu'il la regagne.` : `${stars} ; le compte à rebours « ${VICTORY_INFO.shadow.name} » attend qu'il la regagne.`;
  }
  return `Il perd ≈ ${money(f.loss)} sur ses navires, en deux coups d'ici le ${formatDate(f.until, true)}.`;
}

export function launchWar(state, rng, byId, plan) {
  const why = warCheck(state, byId, plan);
  if (why) return { ok: false, msg: why };
  const by = state.companies[byId], tg = state.companies[plan.target], M = MOVES[plan.move];
  const f = warForecast(state, byId, plan);
  const record = plan.move === 'contester' ? f.record : null;
  // La contact : les pays fixés avant que l'étoile de l'attaquant (s'il paie une étoile) ne bouge quoi que ce soit.
  const flags = f.flags || [];
  // Payer : chaque sorte quitte l'attaquant ; l'associée paie l'argent.
  const paid = {};
  const costs = plan.kinds.map((id) => resCost(state, by, id, f.price, plan.picks?.[id]));
  for (const id of plan.kinds) paid[byId] = (paid[byId] || 0) + payRes(state, rng, by, id, plan.picks?.[id], f.price);
  if (plan.partner != null) { const pa = state.companies[plan.partner]; book(state, pa, -f.price, 'divers'); paid[pa.id] = f.price; }
  for (const id of f.payers) {
    (state.companies[id].warT ??= {})[`${tg.id}:${plan.move}`] = state.t + WAR.every * D;
    // Compté contre elle pour une créance (sim/takeover.js spentAgainst) ; « Frapper ses affaires » compte sa valeur en argent.
    onHostile(state, state.companies[id], tg, plan.move === 'frapper' ? f.price : (paid[id] || 0), f.clean);
  }
  const m = {
    id: state.nextId++, move: plan.move, route: plan.route, by: byId, partner: plan.partner ?? null, target: tg.id, t: state.t,
    kinds: [...plan.kinds], costs, level: f.level, raw: f.raw, shield: f.shield, price: f.price, paid,
    known: plan.route === 'official' ? [...f.payers, tg.id] : [...f.payers], open: true, until: state.t + WAR.leverDays * D,
    leakAt: f.leak && rng.chance(f.leak) ? state.t + rng.int(3, 30) * D : 0, leaked: false, hits: [], plan: [], end: null,
  };
  tg.warHit = { t: state.t, route: plan.route, move: plan.move }; // pour qu'une compagnie de l'ordinateur pense à se défendre
  let effect = effectText(state, f, plan.move, tg), todo = '';
  if (f.level) {
    if (plan.move === 'contester') { const k = openContest(state, rng, tg, record, f.level, byId); m.record = record; todo = legendFrozen(state, tg) ? `Pour lever l'enquête : ${proofTodo(state, tg, record, k)}. Le record reste à vous ; seul votre compte à rebours « ${VICTORY_INFO.legend.name} » attend la preuve.` : `Pour lever l'enquête : ${proofTodo(state, tg, record, k)}. Le record reste à vous, et votre compte à rebours « ${VICTORY_INFO.legend.name} » continue : il vous reste ${VICTORY.legendRecords} records sûrs ou plus.`; effect = `Enquête sur votre record « ${RECORDS[record].name} ».`; }
    if (plan.move === 'doute') {
      if (plan.route === 'official') sowDoubt(tg, f.points); else changeVirtue(tg, -f.points, 'doute semé');
      m.points = f.points;
      if (tg.repHold) { tg.doubt = { by: byId, t: state.t }; todo = `Votre compte à rebours « ${VICTORY_INFO.reputation.name} » attend votre retour à 100, sans repartir de zéro.`; }
    }
    if (plan.move === 'barrer') { tg.voteMalus = { pts: f.points, until: f.until, by: byId }; m.until = f.until; todo = `Une offre plus haute d'environ ${pctOf(f.points / 100 / TAKEOVER.odds.offer)} les rattrape.`; }
    if (plan.move === 'contact') {
      for (const flag of flags) {
        const back = starIn(tg, flag);
        for (const p of darkPorts().filter((x) => PORTS[x].flag === flag && starAt(tg, x) === back)) loseStar(state, tg, p);
        (tg.contactDebt ??= []).push({ flag, back, by: byId, t: state.t, id: m.id });
        (tg.contactHit ??= {})[flag] = state.t;
      }
      if (f.order) moveOrder(state, 'contact', byId, f.order);
      m.flags = flags;
      todo = `Regagnez ✮${starIn(tg, flags[0]) + 1} ${flags.length > 1 ? 'dans chacun de ces pays' : 'dans ce pays'} (colis et affaires de ses gangs) : le compte à rebours « ${VICTORY_INFO.shadow.name} » attend jusque-là.`;
    }
    if (plan.move === 'frapper') {
      m.loss = f.loss; m.dealt = 0; m.ties = f.ties || 0; m.until = f.until;
      const a = state.t + rng.int(2, 14) * D, b = state.t + rng.int(15, WAR.hitDays) * D;
      m.plan = [a, b];
      todo = `Deux coups d'ici le ${formatDate(f.until, true)}.`;
    }
  }
  (state.war ??= []).push(m);
  // Règle n° 1 : la cible est prévenue aujourd'hui ; un coup officiel porte le nom de l'attaquant (et passe aux nouvelles).
  const names = f.payers.map((id) => state.companies[id].name);
  if (plan.route === 'official') {
    const more = todo ? ` ${todo}` : '';
    news(state, names.length > 1 ? `${names[0]} et ${names[1]} : « ${M.name} » contre ${tg.name}.` : `${names[0]} : « ${M.name} » contre ${tg.name}.`, { company: byId, kind: 'event' });
    queue(state, tg, 'threat', names.length > 1 ? `QG stratégique : ${names[0]} et ${names[1]} jouent « ${M.name} » contre vous. ${effect}${more}` : `QG stratégique : ${names[0]} joue « ${M.name} » contre vous. ${effect}${more}`, { warId: m.id });
  } else {
    queue(state, tg, 'threat', `Rumeurs : quelqu'un joue « ${M.name} » contre vous. ${effect}${todo ? ` ${todo}` : ''} Un informateur peut dire qui.`, { warId: m.id });
  }
  return { ok: true, move: m, forecast: f };
}

// ---------- Contester un record : l'enquête et ses preuves ----------
const need = (n, level) => Math.ceil(n * WAR.mult[level]);
// Les ports d'une enquête « Toutes les escales » : un par mer (regions.js), puis un deuxième par mer, parmi ceux qui lui
// sont ouverts (ni fermés par la liste noire, ni sous embargo pour une compagnie qui n'y est pas).
function namedPorts(state, rng, tg, n) {
  const open = PORT_IDS.filter((p) => !closedPort(tg, p) && (tg.blacklisted || !isEmbargoed(p)));
  const bySea = {};
  for (const p of open) (bySea[seaOf(p)] ??= []).push(p);
  const seas = Object.keys(bySea).filter((s) => s >= 0);
  const out = [];
  for (let round = 0; out.length < n && round < 4; round++) {
    for (const s of seas) {
      if (out.length >= n) break;
      const left = bySea[s].filter((p) => !out.includes(p));
      if (left.length) out.push(rng.pick(left));
    }
  }
  return out;
}
export function openContest(state, rng, tg, id, level, byId) {
  const H = hon(tg), k = { by: byId, t: state.t, level, done: false };
  if (id === 'ponctuel') Object.assign(k, { need: need(PROOF.ponctuel, level), got: 0 });
  if (id === 'glace') Object.assign(k, { need: need(PROOF.glace, level), got: 0 });
  if (id === 'villes') Object.assign(k, { need: need(PROOF.villes, level), got: 0 });
  if (id === 'coup') Object.assign(k, { need: need(PROOF.coup, level), got: 0, min: Math.round(PROOF.coupShare * (H.bestTrip || 0)) });
  if (id === 'produits') {
    const S = H.solid || {}, carried = LEGAL_GOODS.filter((g) => S.goods?.[g]);
    const order = carried.map((g) => ({ g, n: S.goodsN?.[g] || 0, r: rng.next() })).sort((a, b) => a.n - b.n || a.r - b.r);
    Object.assign(k, { named: order.slice(0, Math.min(carried.length, need(PROOF.produits, level))).map((x) => x.g), got: {} });
  }
  if (id === 'ports') Object.assign(k, { named: namedPorts(state, rng, tg, need(PROOF.ports, level)), got: {} });
  if (id === 'familles') Object.assign(k, { per: need(PROOF.familles, level), got: Object.fromEntries([...new Set(shipsOf(state, tg.id).map((s) => familyOf(s.type)))].map((f) => [f, 0])) });
  if (id === 'armada') Object.assign(k, { per: need(PROOF.armada, level), size: recordHolder(state, 'armada')?.value || HONOURS.armada, got: {} });
  if (id === 'avenir') {
    const S = H.solid?.future || {}, top = FUTURE_GOODS.filter((g) => S[g] > 0).sort((a, b) => S[b] - S[a]).slice(0, HONOURS.future || 6);
    Object.assign(k, { named: top, tons: Math.ceil(PROOF.avenir * WAR.mult[level] * (recordHolder(state, 'avenir')?.value || 0)), got: Object.fromEntries(top.map((g) => [g, 0])) });
  }
  (tg.contests ??= {})[id] = k;
  return k;
}
// Avant de payer : ce que demandera la preuve (les cibles nommées le seront à l'ouverture).
function proofPreview(state, tg, id, level) {
  if (id === 'ponctuel') return `${need(PROOF.ponctuel, level)} contrats livrés à l'heure d'affilée (un retard remet la preuve à zéro)`;
  if (id === 'glace') return `${need(PROOF.glace, level)} vrais voyages depuis ou vers un port arctique`;
  if (id === 'villes') return `${need(PROOF.villes, level)} appels d'offres remportés`;
  if (id === 'coup') return `${need(PROOF.coup, level)} voyage(s) à ${pctOf(PROOF.coupShare)} de son meilleur (${money(PROOF.coupShare * (hon(tg).bestTrip || 0))})`;
  if (id === 'produits') return `les ${need(PROOF.produits, level)} marchandises qu'il a le moins transportées, chacune sur un vrai voyage (nommées à l'ouverture)`;
  if (id === 'ports') return `affaire dans ${need(PROOF.ports, level)} ports nommés, un par mer d'abord, parmi ceux qui lui sont ouverts`;
  if (id === 'familles') return `${need(PROOF.familles, level)} vrais voyages pour chaque famille de navires de sa flotte`;
  if (id === 'armada') return `${need(PROOF.armada, level)} vrais voyages pour chacun de ses navires, sans que sa flotte passe sous la taille du record`;
  if (id === 'avenir') return `chacune de ses marchandises d'avenir de nouveau, ${pctOf(PROOF.avenir * WAR.mult[level])} de son record en tonnes`;
  return '';
}
// Où en est la preuve : { have, need, text }.
export function proofProgress(state, tg, id, k = tg.contests?.[id]) {
  if (!k) return null;
  if (['ponctuel', 'glace', 'villes', 'coup'].includes(id)) {
    const unit = { ponctuel: 'livraisons à l\'heure d\'affilée', glace: 'voyages des glaces', villes: 'appels d\'offres', coup: `voyages à ${money(k.min)} ou plus` }[id];
    return { have: Math.min(k.got, k.need), need: k.need, text: `${Math.min(k.got, k.need)} / ${k.need} ${unit}` };
  }
  if (id === 'produits' || id === 'ports') {
    const have = k.named.filter((x) => k.got[x]).length;
    const left = k.named.filter((x) => !k.got[x]).map((x) => (id === 'ports' ? portName(x) : GOODS[x]?.name || x));
    return { have, need: k.named.length, left, text: left.length ? `${have} / ${k.named.length} · reste : ${left.join(', ')}` : `${have} / ${k.named.length}` };
  }
  if (id === 'familles') {
    const fams = Object.keys(k.got), have = fams.filter((f) => k.got[f] >= k.per).length;
    return { have, need: fams.length, text: `${have} / ${fams.length} familles ont fait ${k.per} vrais voyages` };
  }
  if (id === 'armada') {
    const ships = shipsOf(state, tg.id), have = ships.filter((s) => (k.got[s.id] || 0) >= k.per).length;
    return { have, need: ships.length, text: `${have} / ${ships.length} navires ont fait ${k.per} vrais voyages · flotte de ${k.size} navires au moins` };
  }
  if (id === 'avenir') {
    const have = k.named.filter((g) => (k.got[g] || 0) >= k.tons).length;
    return { have, need: k.named.length, text: `${have} / ${k.named.length} marchandises d'avenir à ${tonnes(k.tons)}` };
  }
  return null;
}
function proofTodo(state, tg, id, k) {
  const p = proofProgress(state, tg, id, k);
  if (id === 'produits') return `transporter sur un vrai voyage ${k.named.map((g) => GOODS[g]?.name || g).join(', ')}`;
  if (id === 'ports') return `faire affaire à ${k.named.map(portName).join(', ')}`;
  if (id === 'avenir') return `transporter de nouveau ${tonnes(k.tons)} de chacune : ${k.named.map((g) => GOODS[g]?.name || g).join(', ')}`;
  if (id === 'coup') return `${k.need} voyage(s) d'au moins ${money(k.min)} de bénéfice`;
  if (id === 'familles') return `${k.per} vrais voyages pour chaque famille de navires (${Object.keys(k.got).length} familles)`;
  if (id === 'armada') return `${k.per} vrais voyages pour chacun de vos navires, sans passer sous ${k.size} navires`;
  return p ? `${k.need} ${{ ponctuel: 'contrats livrés à l\'heure d\'affilée (un retard remet la preuve à zéro)', glace: 'vrais voyages depuis ou vers un port arctique', villes: 'appels d\'offres remportés' }[id]}` : '';
}
const proofDone = (state, tg, id, k) => {
  const p = proofProgress(state, tg, id, k);
  if (!p) return false;
  if (id === 'armada') return shipsOf(state, tg.id).length >= k.size && p.have >= shipsOf(state, tg.id).length;
  return p.have >= p.need;
};

// ---------- Fuite, coups, fins ----------
function leak(state, m) {
  m.leaked = true;
  const tg = state.companies[m.target], M = MOVES[m.move];
  if (!m.known.includes(m.target)) m.known.push(m.target);
  const payers = payersOf(m).map((id) => state.companies[id]).filter(Boolean);
  for (const c of payers) {
    const fine = round10k((m.paid?.[c.id] || 0) * WAR.leakFine);
    changeVirtue(c, -WAR.leakVirtue, 'scandales');
    if (fine) book(state, c, -fine, 'sinistres');
    queue(state, c, 'scandal', fine ? `Scandale : « ${M.name} » contre ${tg.name} s'est ébruité. Vertu −${WAR.leakVirtue} et amende de ${money(fine)}.`
      : `Scandale : « ${M.name} » contre ${tg.name} s'est ébruité. Vertu −${WAR.leakVirtue}.`);
    leaderSay(state, c, tg, 'exposed');
  }
  const who = payers.map((c) => c.name);
  news(state, who.length > 1 ? `Scandale : ${who[0]} et ${who[1]} sont accusées d'avoir joué « ${M.name} » contre ${tg.name}.` : `Scandale : ${who[0]} est accusée d'avoir joué « ${M.name} » contre ${tg.name}.`, { company: m.by, kind: 'disaster' });
  queue(state, tg, 'info', who.length > 1 ? `On sait qui a joué « ${M.name} » contre vous : ${who[0]} et ${who[1]}.` : `On sait qui a joué « ${M.name} » contre vous : ${who[0]}.`);
}
// Un coup de « Frapper ses affaires » : sur un vrai navire de la cible, où qu'il soit ; le montant est perdu pour de bon.
// Officiel : une guerre des prix (son fret) ; sous la table : fonctionnaires achetés, pirates payés, sabotage (comme les
// campagnes d'avant, mêmes scènes).
function warHit(state, rng, m) {
  const tg = state.companies[m.target];
  m.plan.shift();
  const rest = m.loss - m.dealt, v = m.plan.length ? rest * rng.range(0.4, 0.6) : rest;
  const ships = shipsOf(state, m.target);
  if (!ships.length) { m.hits.push({ t: state.t, text: 'Rien à frapper : plus aucun navire', v: 0 }); return; }
  const ship = rng.pick(ships);
  const amount = Math.max(1000, Math.round(v / 1000) * 1000);
  const docked = ship.status !== 'sea', at = docked ? ship.port : ship.voyage?.to;
  let text, kind, zone = null;
  if (m.route === 'official') {
    book(state, tg, -amount, 'fret', ship);
    kind = 'price';
    text = `Guerre des prix à ${portName(at)} : les chargeurs du ${ship.name} paient ${money(amount)} de moins`;
  } else {
    book(state, tg, -amount, 'sinistres', ship);
    zone = !docked && at && PORTS[at] ? piracyZoneAt(PORTS[at].lon, PORTS[at].lat, piracyNow(state)) : null;
    if (docked && corruption(PORTS[at]?.flag) > 0.15) { kind = 'officials'; text = `Fonctionnaires achetés : le ${ship.name} bloqué à ${portName(at)}, libéré contre ${money(amount)} (avocat, surestaries)`; }
    else if (zone) { kind = 'pirates'; text = `Pirates payés : le ${ship.name} pillé (${zone.name}), ${money(amount)} de cargaison et de dégâts`; }
    else if (docked) { kind = 'sabotage'; text = `Sabotage : le ${ship.name} endommagé à ${portName(at)}, réparations d'urgence ${money(amount)}`; }
    else { kind = 'sabotageSea'; text = `Sabotage : le ${ship.name} endommagé en mer, réparations d'urgence ${money(amount)}`; }
  }
  shipLog(state, ship, text);
  m.dealt += amount;
  m.hits.push({ t: state.t, text, v: amount });
  // Un dirigeant de l'ordinateur frappé sous la table le dit au joueur qui paie, une fois, sans savoir qui (data/leaderlines.js hit).
  if (m.route === 'under' && m.hits.filter((x) => x.v).length === 1) for (const id of payersOf(m)) leaderSay(state, tg, state.companies[id], 'hit');
  onDealt(state, payersOf(m), amount); // « Le fossoyeur » (sim/honours.js)
  queue(state, tg, 'campaignHit', `« ${MOVES.frapper.name} » · ${text}.`, { shipId: ship.id });
  const hit = { kind, shipId: ship.id, port: at || null, zone: kind === 'pirates' ? zone.name : null, target: tg.id, amount, mafia: m.ties > 0 };
  for (const id of payersOf(m)) queue(state, state.companies[id], 'campaign', `« ${MOVES.frapper.name} » contre ${tg.name} · ${text}.`, { hit });
}
// Le coup fait encore effet ? (le levier reste pris tant que oui)
function stillOn(state, m) {
  const tg = state.companies[m.target];
  if (!tg || tg.bankrupt) return false;
  if (m.move === 'vente') return !m.done; // jusqu'au départ du navire, ou à la réponse de la cible (sim/forcedsale.js)
  if (m.move === 'frapper') return m.plan.length > 0;
  if (m.move === 'barrer') return !!tg.voteMalus && tg.voteMalus.by === m.by && tg.voteMalus.until > state.t; // jusqu'à son vote, six mois au plus
  if (state.t < m.until) return true;
  if (m.move === 'contester') return !!(m.record && tg.contests?.[m.record] && !tg.contests[m.record].done && tg.contests[m.record].by === m.by && tg.contests[m.record].t === m.t);
  if (m.move === 'doute') return !!tg.doubt && tg.doubt.t === m.t;
  if (m.move === 'contact') return (tg.contactDebt || []).some((d) => d.id === m.id);
  return false;
}

// ---------- Chaque jour ----------
export function warDaily(state, notes, rng) {
  for (const m of warMoves(state)) {
    if (!m.open) continue;
    if (m.leakAt && !m.leaked && m.leakAt <= state.t) leak(state, m);
    while (rng && m.move === 'frapper' && m.plan.length && m.plan[0] <= state.t) warHit(state, rng, m);
    if (!stillOn(state, m)) { m.open = false; m.end = state.t; }
  }
  // Gardés deux mois pour mémoire ; une vente forcée un an : ce qui reste à prendre, et la peur des actionnaires (sim/forcedsale.js).
  state.war = warMoves(state).filter((m) => m.open || state.t - m.end < (m.move === 'vente' ? FORCED.yearDays : 60) * D);
  for (const c of state.companies) {
    if (c.bankrupt) continue;
    // Gages rendus.
    for (const kind of ['deed', 'record', 'evil']) {
      for (const [id, until] of Object.entries(c.pawned?.[kind] || {})) {
        if (until > state.t) continue;
        delete c.pawned[kind][id];
        queue(state, c, 'info', `Gage rendu : l'avantage de « ${honourName(kind, id)} » revient.`);
      }
    }
    // Enquêtes : la preuve faite lève l'enquête ; un record perdu l'emporte avec lui (un nouveau détenteur peut être contesté).
    for (const [id, k] of Object.entries(c.contests || {})) {
      if (recordHolder(state, id)?.holder !== c.id) { delete c.contests[id]; continue; }
      if (k.done) continue;
      if (id === 'armada' && shipsOf(state, c.id).length < k.size && Object.keys(k.got).length) {
        k.got = {};
        queue(state, c, 'warn', `Enquête sur « ${RECORDS.armada.name} » : votre flotte est passée sous ${k.size} navires, la preuve repart de zéro.`);
      }
      if (proofDone(state, c, id, k)) {
        k.done = true; k.doneT = state.t;
        news(state, `${c.name} refait la preuve de son record « ${RECORDS[id].name} » : l'enquête est levée.`, { company: c.id, kind: 'event' });
        queue(state, c, 'info', `Enquête levée : la preuve de « ${RECORDS[id].name} » est faite. Ce record ne peut plus être contesté tant que vous le tenez.`);
        queue(state, state.companies[k.by], 'info', `${c.name} a refait la preuve de « ${RECORDS[id].name} » : votre enquête est levée.`);
      }
    }
    // Le doute ne retient le compte à rebours que pendant la tenue (sim/victory.js).
    if (c.doubt && !c.repHold) c.doubt = null;
    // Étoiles regagnées.
    if (c.contactDebt?.length) {
      const left = c.contactDebt.filter((d) => starIn(c, d.flag) < d.back);
      if (left.length < c.contactDebt.length) queue(state, c, 'info', left.length ? 'Une étoile regagnée : il en reste à regagner.' : 'Étoiles regagnées : le compte à rebours de la flotte fantôme n\'attend plus.');
      c.contactDebt = left;
    }
    if (c.voteMalus && c.voteMalus.until <= state.t) c.voteMalus = null;
    for (const id of DEFENCE_IDS) {
      const u = c.defences?.[id];
      if (u != null && u <= state.t) { delete c.defences[id]; queue(state, c, 'info', `Défense terminée : « ${DEFENCES[id].name} » (un an). Vous pouvez la reprendre au QG stratégique.`); }
    }
  }
}

// ---------- Défenses ----------
export function defenceCheck(state, cid, id) {
  const c = state.companies[cid];
  if (!c || !DEFENCES[id]) return 'Défense inconnue.';
  if (defenceOn(state, c, id)) return `Déjà en place jusqu'au ${formatDate(c.defences[id], true)}.`;
  const price = defencePrice(state, cid);
  if (c.cash < price) return `Il faut ${money(price)} en caisse.`;
  return null;
}
export function buyDefence(state, cid, id) {
  const why = defenceCheck(state, cid, id);
  if (why) return { ok: false, msg: why };
  const c = state.companies[cid], price = defencePrice(state, cid);
  book(state, c, -price, 'divers');
  (c.defences ??= {})[id] = state.t + WAR.defenceDays * D;
  return { ok: true, price, until: c.defences[id] };
}

// ---------- Quand un coup arrête-t-il quelque chose ? ----------
// Choix du propriétaire 2026-12-23 : jouer un coup quand il arrête vraiment quelque chose, d'après ce que la cible tient
// (ses hauts faits, ses records, ses étoiles, ses offres), pas d'après son %. Sur les huit parties du 2026-12-22
// (run-bundle-33b972a), 95 doutes sur 144 tombaient sans compte à rebours en face.
//  - Semer le doute : dès son cinquième haut fait (VICTORY.repDeeds). Avant, sa réputation plafonne sous 100 (core.js trustCap).
//  - Contester un record : dès cinq places de record (VICTORY.legendRecords) ; un record ne se conteste qu'une fois. (Avec plus
//    de cinq places sûres, une enquête n'arrête rien encore : blockBites, pour les conseils donnés au joueur.)
//  - Barrer ses rachats : son offre attend le vote, ou elle peut en faire une aujourd'hui.
//  - Faire tomber un contact : elle est de la famille (✮4) dans les quatre pays, et un pays n'a pas encore été touché.
//  - Frapper ses affaires : toujours.
export function moveBites(state, tg, move) {
  if (move === 'doute') return !!tg.repHold || deedCount(tg) >= VICTORY.repDeeds;
  if (move === 'contester') return !!tg.legendHold || legendCount(state, tg) >= VICTORY.legendRecords;
  if (move === 'barrer') return !!ownBid(state, tg.id) || state.companies.some((r) => r !== tg && canTakeover(state, tg.id, r.id).ok);
  if (move === 'contact') return contactFlags(tg).length > 0;
  return true;
}
// Le même test pour un conseil au joueur : contre une légende qui a des records de trop, l'enquête n'arrête rien aujourd'hui.
export const blockBites = (state, tg, move) => moveBites(state, tg, move) && (move !== 'contester' || contestable(state, tg).some((id) => contestStops(state, tg, id)));
// Les victoires dont il ne reste à cette compagnie que la fin : ce qui attire les coups des compagnies sans dirigeant
// (aiWar) et fait acheter une défense (aiDefence). Les mêmes tests, plus serrés sur deux chemins : « Seul maître à bord »
// demande déjà un concurrent sorti, « La flotte fantôme » la liste noire et ✮4 dans les quatre pays (ou une étoile à regagner).
export function nearWins(state, c) {
  return VICTORY_KINDS.filter((k) => victoryOn(state, k) && (k === 'shadow' ? shadowReady(c) || (!!c.blacklisted && shadowFrozen(c))
    : moveBites(state, c, MOVE_OF[k]) && (k !== 'domination' || dominationRivals(state, c).out > 0)));
}

// ---------- Les compagnies de l'ordinateur ----------
// Ce que chaque chemin ne paie jamais (choix du propriétaire 2026-12-20) : la réputation ni confiance, ni vertu, ni
// infamie ; la légende aucun record ; le seul maître ni tentative de rachat, ni place de navire ; l'ombre aucune étoile.
// La voie préférée : officielle, sauf pour l'ombre (sa vertu ne compte plus).
export const AI_PAYS = {
  reputation: { route: 'official', never: ['confiance', 'vertu', 'infamie'] },
  legend: { route: 'official', never: ['record'] },
  domination: { route: 'official', never: ['tentative', 'place'] },
  shadow: { route: 'under', never: ['etoile'] },
};
// Ce qu'une compagnie sur ce chemin peut payer aujourd'hui sans gêner sa victoire (la carte du conseiller) : les sortes du
// coup, moins celles de AI_PAYS ; pour « Le plus riche », tout sauf l'argent, qui fait son classement.
export function sparePays(state, c, targetId, move, path) {
  const P = AI_PAYS[path] || { route: 'official', never: ['argent'] }, price = warPrice(state, targetId);
  return { route: P.route, kinds: MOVES[move][P.route].filter((id) => !P.never.includes(id) && !resWhy(state, c, id, price)) };
}
// Ce qu'un ordinateur ne paie pas sans marge : une ressource qui le mettrait en danger.
function aiCan(state, c, id) {
  const s = standing(c);
  if (id === 'confiance') return s.confidence >= 60;
  if (id === 'vertu') return s.virtue >= 40;
  if (id === 'infamie') return c.blacklisted || !crossesLine(c, WAR.infamy);
  if (id === 'place') return !!c.pact && shipsOf(state, c.id).length < c.pact.limit - 1;
  if (id === 'usure') return wearShips(state, c).some((x) => x.condition >= 80);
  if (id === 'etoile') return starPorts(c).some((p) => !DARK_FLAGS.some((f) => PORTS[p].flag === f && starIn(c, f) >= 4));
  return true;
}
// Le coup d'un ordinateur : n sortes au plus, dans l'ordre de sa liste, la voie préférée d'abord ; null s'il ne peut pas.
// Une défense en face : une sorte de plus pour la passer, et pas de coup qu'elle arrêterait (choix du propriétaire
// 2026-12-23 ; 109 coups sur 415 ne faisaient rien dans run-bundle-33b972a). « Barrer ses rachats » ne paie pas la sorte de
// plus : 16 offres de rachat sur 20 y étaient déjà refusées.
export function aiPlan(state, cid, targetId, move, { n = 1, never = [], route = 'official', cash = true, record } = {}) { // record : le record à contester (le premier de la liste sinon)
  const c = state.companies[cid], tg = state.companies[targetId], price = warPrice(state, targetId);
  for (const r of [route, route === 'official' ? 'under' : 'official']) {
    const shield = shieldOf(state, tg, move, r) ? 1 : 0;
    const kinds = MOVES[move][r].filter((id) => !never.includes(id) && (cash || id !== 'argent') && !resWhy(state, c, id, price) && aiCan(state, c, id)).slice(0, Math.min(3, n + (move === 'barrer' ? 0 : shield)));
    if (!kinds.length) continue;
    if (kinds.length <= shield) return null;
    const picks = {};
    for (const id of kinds) { const ch = resChoices(state, c, id); if (ch?.length) picks[id] = ch[0].v; }
    const plan = { target: targetId, move, route: r, kinds, picks, partner: null, record: move === 'contester' ? record ?? contestable(state, tg)[0] : null };
    if (!warCheck(state, cid, plan)) return plan;
  }
  return null;
}
// Où en est une compagnie sur un chemin de victoire (0 s'il n'est pas en jeu).
export const pathFrac = (state, c, k) => (victoryOn(state, k) ? victoryProgress(state, c, k).frac : 0);
// Le chemin de victoire le plus avancé d'une compagnie, et où elle en est.
export function bestPath(state, c) {
  let best = { kind: null, f: 0 };
  for (const k of VICTORY_KINDS) {
    if (!victoryOn(state, k)) continue;
    const f = victoryProgress(state, c, k).frac;
    if (f > best.f) best = { kind: k, f };
  }
  return best;
}
// Les compagnies sans dirigeant (sim/game.js, une fois par mois) : un coup par trimestre au plus, avec la même chance par
// mois que les campagnes d'avant (le style la multiplie). Contre la compagnie la plus avancée parmi celles à qui il ne
// reste que la fin (nearWins) le coup de son chemin, sinon « Frapper ses affaires » (un conquérant sur sa proie, ou le plus riche). Une
// compagnie vertueuse ne s'en prend qu'à la liste noire, officiellement ; celle qui a des étoiles chez les gangs passe
// sous la table. L'argent d'abord, une sorte de plus quand elle est riche.
export const AI_WAR = { chance: 0.06, max: 0.33, rich: 8 };
export function aiWar(state, rng, company) {
  if (company.bankrupt || company.cash < 2.5e6) return;
  if (state.t - (company.warLast ?? -Infinity) < WAR.aiEvery * D) return;
  const S = styleOf(company), virtuous = company.ai?.leaning === 'vertueux', bold = company.ai?.leaning === 'conquerant';
  const attack = company.cash > STYLE_SAFE_CASH ? S.attack : Math.min(1, S.attack);
  if (!rng.chance(Math.min(AI_WAR.max, (bold ? AI_WAR.chance * 3 : AI_WAR.chance) * attack))) return;
  const rivals = rivalsOf(state, company.id).filter((c) => !virtuous || c.blacklisted);
  if (!rivals.length) return;
  let aim = null;
  for (const c of rivals) for (const kind of nearWins(state, c)) { const f = pathFrac(state, c, kind); if (!aim || f > aim.f) aim = { c, kind, f }; }
  if (!aim && bold) {
    const prey = rivals.filter((c) => (c.level ?? 0) <= (company.level ?? 0)).sort((a, b) => netWorth(state, a.id) - netWorth(state, b.id))[0];
    if (prey) aim = { c: prey, kind: null, f: 0 };
  }
  if (!aim && !virtuous) {
    const rich = rivals.reduce((a, b) => (netWorth(state, b.id) > netWorth(state, a.id) ? b : a));
    if (netWorth(state, rich.id) >= netWorth(state, company.id) * 0.8) aim = { c: rich, kind: null, f: 0 };
  }
  if (!aim || aiMisses(state, rng)) return;
  const route = virtuous || mafiaTies(company) <= 0 ? 'official' : 'under';
  const price = warPrice(state, aim.c.id), n = company.cash > price * AI_WAR.rich ? 2 : 1;
  const opts = { n, route, never: virtuous ? ['vertu', 'infamie', 'mefait', 'etoile', 'usure', 'equipage'] : [] };
  const plan = (aim.kind && MOVE_OF[aim.kind] && aiPlan(state, company.id, aim.c.id, MOVE_OF[aim.kind], opts)) || aiPlan(state, company.id, aim.c.id, 'frapper', opts);
  if (!plan || (plan.kinds.includes('argent') && company.cash < price * 4)) return;
  if (virtuous && plan.route !== 'official') return;
  if (launchWar(state, rng, company.id, plan).ok) company.warLast = state.t;
}
// Une compagnie de l'ordinateur se défend : quand un coup l'a touchée dans l'année, ou quand il ne lui reste que la fin d'une
// victoire (nearWins). Le service de presse d'abord si c'est la réputation (ou contre un doute), puis la défense qui couvre
// ce qui l'a touchée, sinon les avocats ; une par mois au plus.
export function aiDefence(state, c, { room = Infinity } = {}) {
  if (c.bankrupt) return null;
  const hit = c.warHit && state.t - c.warHit.t < 365 * D ? c.warHit : null;
  const near = nearWins(state, c), wants = [];
  if (hit?.move === 'doute' || near.includes('reputation')) wants.push('presse');
  if (hit && hit.move !== 'doute') wants.push(hit.route === 'under' ? 'surete' : 'avocats');
  if (!hit && near.some((k) => k !== 'reputation')) wants.push('avocats');
  const id = wants.find((d) => !defenceOn(state, c, d)), price = defencePrice(state, c.id);
  if (!id || price > room || defenceCheck(state, c.id, id)) return null;
  const r = buyDefence(state, c.id, id);
  return r.ok ? { id, price } : null;
}

// ---------- Pour l'ordinateur qui joue la légende : ce qu'un voyage fait pour une enquête ouverte sur lui ----------
// En unités de l'échelle « Compagnie légendaire » (comme brains/counter.js recordGain) : son compte à rebours (la moitié de
// l'échelle) attend la preuve ; chaque pas de la preuve en vaut une part.
export function proofGain(state, c, ship, o) {
  const open = Object.entries(c.contests || {}).filter(([, k]) => !k.done);
  if (!open.length) return 0;
  const g = o.kind === 'contract' ? o.c.good : o.good, to = o.to, qty = o.kind === 'contract' ? o.c.qty : o.qty;
  const real = qty >= shipDwt(ship) * HONOURS.solidFill && o.profit > 0; // un vrai voyage (sim/honours.js onTripPaid)
  let gain = 0;
  for (const [id, k] of open) {
    const p = proofProgress(state, c, id, k);
    if (!p || !p.need) continue;
    let u = 0;
    if (id === 'ponctuel') u = o.kind === 'contract' && state.t + (o.days * 1.15 + 2) * D <= o.c.deadline ? 1 : 0;
    else if (id === 'glace') u = real && (PORTS[ship.port]?.ice || PORTS[to]?.ice) ? 1 : 0;
    else if (id === 'coup') u = o.profit >= k.min ? 1 : 0;
    else if (id === 'produits') u = real && k.named.includes(g) && !k.got[g] ? 1 : 0;
    else if (id === 'ports') u = (k.named.includes(ship.port) && !k.got[ship.port] ? 1 : 0) + (k.named.includes(to) && !k.got[to] ? 1 : 0);
    else if (id === 'familles') u = real && (k.got[familyOf(ship.type)] ?? Infinity) < k.per ? 1 : 0;
    else if (id === 'armada') u = real && (k.got[ship.id] || 0) < k.per ? 1 : 0;
    else if (id === 'avenir') u = real && k.named.includes(g) && (k.got[g] || 0) < k.tons ? 1 : 0;
    gain += (u / p.need) / 2;
  }
  return gain;
}
// Les ports d'une enquête « Toutes les escales » encore à faire (repositionnement).
export const proofPorts = (c) => { const k = c.contests?.ports; return k && !k.done ? k.named.filter((p) => !k.got[p]) : []; };

// Le % de la légende (sim/closeness.js) lit où en est la preuve d'un record contesté.
setProof(proofProgress);
