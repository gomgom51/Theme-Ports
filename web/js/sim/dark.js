// Les affaires noires et leur contraire.
//  Confiance : chaque gang d'un pays sous embargo vous juge en étoiles, de ✮1 à ✮4 (sim/mafia.js, choix du propriétaire
//              2026-12-10) : colis, services puis affaires noires font monter d'une étoile. Dès ✮3, leur tableau propose
//              de « vraies » affaires, chaque mois (chaque semaine au port de l'ombre de la compagnie), lues à quai ; les
//              affaires de ✮4 (drogue, passager de marque, brut et gaz sous sanctions) seulement à ✮4. « Activer vos
//              contacts » (sim/mafia.js) en trouve d'autres, pour vous seul.
//  Affaires noires (point de non-retour) : armes pour une milice, drogue en quantité
//              industrielle, passagers clandestins, contrefaçons, cigarettes, déchets toxiques. Énormément payées, elles
//              occupent toute la cale (cargos et porte-conteneurs ; les déchets en pétrolier ou vraquier), se cachent mal
//              à la douane et
//              ajoutent de l'infamie : une tache définitive qui abaisse le plafond de réputation, d'abord
//              dans un dossier secret tant que personne ne sait (sim/shadow.js, addInfamy / revealFile).
//  Passager de marque : un homme important à sortir du pays, sur n'importe quel navire aux cales vides. Payé comme une
//              grosse affaire ; si la douane le trouve, les autorités l'emmènent et laissent partir le navire, mais la
//              Mafia qui l'a perdu se venge : un an durant, le premier navire de la compagnie à quai cales vides dans un port
//              de son pays explose ou disparaît, sauf si l'on paie le prix du sang (choix du propriétaire 2026-12-09).
//  Cargaison sous sanctions : dans les ports qui exportent brut, carburants, gaz, charbon ou minerai, le tableau propose
//              aussi une pleine cale de ce produit sous de faux papiers, pour un acheteur hors des pays qui appliquent les
//              sanctions : pétroliers, méthaniers et vraquiers, qui n'ont jamais d'affaire noire.
//  Retard : une affaire livrée trop tard ne paie rien, et le gang garde rancune à la compagnie : ses navires risquent
//              d'être saisis à chaque escale chez lui (sauf au port de l'ombre de la compagnie).
//  Conséquences : quelques jours après une livraison, les nouvelles parlent de ce qui est
//              arrivé dans la ville (combats, attentat, overdoses, drame de migrants…), y
//              compris pour les colis ordinaires, dont on ignorait le contenu.
//  Pro bono : après un ouragan ou une catastrophe, des associations cherchent des navires pour
//              l'aide d'urgence : contrats à perte, mais qui rendent de la réputation.
// Tous les risques sont affichés avant la décision (règle n° 1).
import { shadowHome } from './home.js';
import { PORTS, PORT_IDS, FLAGS } from '../data/ports.js';
import { SHIP_TYPES, CREW_LEVELS } from '../data/ships.js';
import { ENFORCING, gangName } from '../data/sanctions.js';
import { GOODS } from '../data/goods.js';
import { ASSOCIATIONS } from '../data/clients.js';
import { sequelWarn } from '../data/sequels.js';
import { book, news, changeReputation, changeVirtue, portName, shipLog, shipById, companyOf, costStat, removeShip, repCap, lastTrip, repeatShare, infamyTotal, tellPlayer } from './core.js';
import { HOURS_PER_DAY, formatDate, yearOf } from './util.js';
import * as eco from './economy.js';
import { isEmbargoed, detectionChance, cargoSteps, cargoCustomsK, gangPay } from './shady.js';
import { onDarkDone, onStain, onDirty, onAid, HONOURS } from './honours.js';
import { closedPort, crossesLine, addInfamy, revealFile, BLACKLIST } from './shadow.js';
import { money } from './format.js';
import { oppsFull, yieldTurn } from './trade.js';
import { sealedTransponder, shipDwt, tankOf, realKnots } from './tech.js';
import { burnMod } from './equipment.js';
import { isSeasonal, iceOpenTill } from './ice.js';
import { newCrewXp } from './crew.js';
import { moveOrder, cutPull, ORDER } from './order.js';
import { tipK } from './plots.js';
import { reefById, reefName, reefAid, canHelp, replantEnd, healReef } from './reefs.js';
import { heldWhy } from './pact.js';
import { darkPort, darkPorts, starAt } from './gangstars.js';
import { onMission, loseMission, loseStar, forgives, associate, MAFIA } from './mafia.js';
import { hushUp } from './cover.js';
import { drawn } from './fate.js';
import { tridentLate, tridentUnload } from './trident.js';
import { tourUnload } from './stunts.js';

const D = HOURS_PER_DAY;
const fail = (msg) => ({ ok: false, msg });

export const DARK = {
  board: 30,         // jours qu'une affaire reste au tableau d'un gang, et entre une affaire prise et la suivante
  homeCooldown: 7,   // port de l'ombre de la compagnie : la même chose, en jours, chaque semaine
  grudgeDays: 150,   // rancune contre la compagnie après une affaire livrée en retard
  grudgeSeize: 0.3,  // risque de saisie à chaque escale pendant la rancune
  detect: 1.7,       // une cargaison entière se cache moins bien qu'un colis (sans poids propre : la grosse affaire)
  caughtInfamy: 10,  // scandale public quand la douane trouve la cargaison…
  caughtVirtue: 25,  // …et la vertu perdue
  aiAccept: 0.45,    // compagnie IA audacieuse : chance d'accepter
  aiAcceptShadow: 0.75, // compagnie IA de l'ombre (elle vise la flotte fantôme)
  aiMaxDetect: 0.22, // une IA refuse une affaire trop exposée à la douane
  rivalry: 0.2,      // un gang servi par plusieurs compagnies les fait jouer l'une contre l'autre : il paie 20 % de moins
};
// lv : l'étoile du gang qu'il faut pour se la voir proposer (sim/mafia.js) ; choix du propriétaire 2026-12-10 : les mieux
// payées et les plus risquées à ✮4, les autres à ✮3. ships : 'cargo' (marchandises diverses ou conteneurs, par défaut),
// 'any' (tout navire), 'bulk' (pétrolier, chimiquier ou vraquier). virtue : vertu perdue à la livraison.
// detect : × les chances qu'un colis soit trouvé (choix du propriétaire 2026-12-11 : la discrétion du navire reste le
// premier facteur, chaque sorte pèse à part : des passagers s'entendent, des cartons se mêlent à la cargaison).
// film: false : pas de film de livraison à lui (la remise d'un colis) ; les autres ont le leur (ui/scenes.js, ui/bigdark.js).
export const DARK_KINDS = {
  armes: {
    name: 'Armes de guerre pour une milice', icon: '💣', pay: [3e6, 6e6], infamy: 15, lv: 3, detect: 1.7,
    dests: ['djibouti', 'luanda', 'lagos', 'karachi', 'chittagong', 'es_sider', 'mombasa', 'colon', 'cartagena', 'alexandrie', 'tema', 'abidjan'],
  },
  drogue: {
    name: 'Drogue en quantité industrielle', icon: '💊', pay: [5e6, 10e6], infamy: 15, lv: 4, detect: 1.7,
    dests: ['rotterdam', 'le_havre', 'hambourg', 'algesiras', 'genes', 'marseille', 'new_york', 'houston', 'los_angeles', 'santos', 'sydney', 'yokohama'],
  },
  migrants: {
    name: 'Passagers clandestins entassés dans la cale', icon: '🚫', pay: [2e6, 4.5e6], infamy: 20, lv: 3, detect: 2.2,
    dests: ['marseille', 'algesiras', 'genes', 'piree', 'mersin', 'constanta', 'new_york'],
  },
  // De faux sacs, montres et médicaments pour les grands marchés hors des pays qui appliquent les sanctions.
  contrefacons: {
    name: 'Contrefaçons de luxe', icon: '✨', pay: [2e6, 4e6], infamy: 10, lv: 3, detect: 1.3,
    dests: ['dubai', 'singapour', 'hong_kong', 'shanghai', 'mumbai', 'djeddah', 'santos', 'buenos_aires', 'durban', 'port_klang'],
  },
  cigarettes: {
    name: 'Cigarettes de contrebande', icon: '📦', pay: [1.5e6, 3.5e6], infamy: 8, lv: 3, detect: 1.3,
    dests: ['djeddah', 'alexandrie', 'mersin', 'durban', 'lagos', 'manille', 'jakarta', 'ho_chi_minh', 'colombo', 'buenos_aires'],
  },
  // Des déchets toxiques déversés dans un port pauvre, sous de faux papiers de produits pétroliers.
  dechets: {
    name: 'Déchets toxiques à déverser', icon: '☣', pay: [2e6, 4e6], infamy: 15, lv: 3, detect: 1.5, ships: 'bulk', virtue: -10,
    dests: ['lagos', 'abidjan', 'tema', 'luanda', 'chittagong', 'karachi', 'djibouti', 'mombasa', 'es_sider'],
  },
  // Tout navire (une cabine suffit), cales vides.
  vip: {
    name: 'Passager de marque', low: 'un passager de marque', icon: '🎩', pay: [10e6, 16e6], infamy: 10, lv: 4, ships: 'any', film: false,
    dests: ['djibouti', 'karachi', 'colon', 'lagos', 'mombasa', 'chittagong'],
  },
};
// Passager de marque (choix du propriétaire 2026-12-09) : la douane le cherche deux fois mieux qu'un colis, jamais moins de
// 20 % ; trouvé, les autorités sont contentes (navire retenu heldDays jours, ni amende ni confiscation) ; la Mafia, elle,
// tient sa vendetta vendettaDays jours ou jusqu'à ce qu'elle frappe : le premier navire de la compagnie arrivé à quai
// dans un port de ce pays et resté cales vides explose ou disparaît (moitié-moitié), perte totale, sans assurance. Le
// prix du sang (blood × la paie de l'affaire) l'arrête. Une IA le paie si sa caisse en a aiPay fois le montant.
export const VIP = { detect: 2, detectMin: 0.2, heldDays: 3, vendettaDays: 365, blood: 1, blast: 0.5, aiPay: 2 };
export const DARK_IDS = Object.keys(DARK_KINDS);

// ---------- Gangs et tableau ----------
export { darkPort, darkPorts }; // (sim/gangstars.js)
// Navire capable : cales de marchandises diverses ou conteneurs, vides.
// Transpondeur scellé (navires de 2030 et après, sim/tech.js) : jamais d'affaires noires.
export const darkCapable = (ship) => !sealedTransponder(ship) && SHIP_TYPES[ship.type].holds.some((h) => h === 'divers' || h === 'conteneurs');
// Ce navire peut-il prendre cette sorte d'affaire (DARK_KINDS ships) ?
const BULK_HOLDS = ['liquide', 'chimique', 'vrac'];
export function kindCapable(ship, kind) {
  const ships = DARK_KINDS[kind]?.ships || 'cargo';
  if (sealedTransponder(ship)) return false;
  return ships === 'any' || (ships === 'bulk' ? SHIP_TYPES[ship.type].holds.some((h) => BULK_HOLDS.includes(h)) : darkCapable(ship));
}
const KIND_NEEDS = { cargo: 'Il faut des cales de marchandises diverses ou des conteneurs.', bulk: 'Il faut un pétrolier, un chimiquier ou un vraquier.' };
export const grudgeAt = (state, company, port) => ((company?.grudge?.[port] || 0) > state.t ? company.grudge[port] : 0);
// Le poids de la sorte d'affaire sur les chances de la douane (DARK_KINDS.detect, SANCTION.detect ; DARK.detect sinon).
const detectK = (kind) => (kind === 'sanction' ? SANCTION.detect : DARK_KINDS[kind]?.detect) ?? DARK.detect;
// kind : la sorte d'affaire ('vip' : le passager de marque se cherche autrement qu'une cargaison).
// company : la compagnie du navire (port de l'ombre, ✮4 du gang de ce port : sim/shady.js detectionChance).
export function darkDetect(ship, port, company = null, steps = 0, ok = 1, kind = null) {
  const p = detectionChance(ship, port, company, steps, ok);
  if (!p) return 0; // ✮4 : personne ne fouille ici
  if (kind === 'vip') return Math.min(0.9, Math.max(VIP.detectMin, p * VIP.detect));
  return Math.min(0.9, p * detectK(kind));
}
// Livrée en retard : rancune du gang, sauf au port de l'ombre de la compagnie (chez vous, on passe l'éponge) et là où la
// compagnie est ✮3 ou plus (sim/mafia.js forgives). null : rien.
export const lateGrudge = (company, port) => (shadowHome(company, port) || forgives(company, port) ? null : { grudgeDays: DARK.grudgeDays, grudgeSeize: DARK.grudgeSeize });

// Cargaison sous sanctions (réseau de l'ombre, choix du propriétaire 2026-12-09) : le produit du port sous de faux
// papiers, pour un acheteur hors des pays qui appliquent les sanctions. Pétroliers, méthaniers, vraquiers.
export const SANCTION = {
  goods: ['brut', 'raffines', 'gnl', 'gpl', 'charbon', 'minerai'],
  payK: 2,      // × le fret qu'un chargeur ordinaire paierait ce navire pour ce voyage (sanctionFreight) : deux fois un fret
  infamy: 8,    // la moitié d'une affaire noire
  order: 0.5,   // part de l'usure d'une affaire noire sur l'ordre des mers (sim/order.js)
  detect: 1.7,  // × les chances qu'un colis soit trouvé (DARK_KINDS.detect)
  lv: { brut: 4, gnl: 4 }, // l'étoile qu'il faut (sim/mafia.js) : brut et gaz naturel liquéfié à ✮4, le reste à ✮3
};
// L'étoile du gang qu'il faut pour cette affaire (sim/mafia.js).
export const jobLv = (j) => (j.kind === 'sanction' ? SANCTION.lv[j.good] || 3 : DARK_KINDS[j.kind]?.lv || 3);
export const sanctionGoods = (port) => SANCTION.goods.filter((g) => PORTS[port]?.exp?.[g]);
export const sanctionCapable = (ship, good) => !sealedTransponder(ship) && !!eco.holdFor(ship.type, good);
// La cargaison des pirates (sim/supplies.js) : jamais au tableau d'un gang, mais noire comme les autres une fois à bord.
export const SUPPLY_LOAD = { name: 'Armes et carburant pour les pirates', low: 'des armes et du carburant pour les pirates', icon: '☠', infamy: 15, lv: 4 };
// Ce qu'est une affaire du tableau (ou une cargaison noire à bord) : nom, icône, infamie.
// low : le même nom au milieu d'une phrase (« … confie au Navire : low pour Port »).
export function jobKind(j) {
  if (j.kind === 'supply') return SUPPLY_LOAD;
  if (j.kind !== 'sanction') { const K = DARK_KINDS[j.kind]; return { ...K, low: K.low ?? K.name.toLowerCase() }; }
  const g = GOODS[j.good].name;
  return { name: `Cargaison sous sanctions : ${g}`, low: `une cargaison sous sanctions (${g})`, icon: GOODS[j.good].icon, infamy: SANCTION.infamy, lv: jobLv(j) };
}

// D'une traite à la vitesse de service, soutes pleines (la règle d'autonomie du départ) : pas d'escale où la douane
// fouillerait en route. null : hors de portée de ce navire.
// then : un largage au large (DROP), puis le port ouvert où le navire repart seul : le plein doit tenir les deux étapes.
export function oneLeg(state, ctx, ship, from, to, then = null) {
  const T = SHIP_TYPES[ship.type], closed = ctx.closedCanals?.(state, ship);
  const info = ctx.distanceInfo(from, to, closed), more = then ? ctx.distanceInfo(to, then, closed) : null;
  if (!info || (then && !more)) return null;
  const days = info.nm / (24 * realKnots(ship, T.speed)), all = (info.nm + (more?.nm || 0)) / (24 * realKnots(ship, T.speed));
  if (eco.burnPerDay(T, T.speed, eco.ageYears(state, ship)) * burnMod(ship) * all * 1.08 + T.idleBurn > tankOf(ship)) return null;
  return { nm: info.nm, canals: info.canals || [], days };
}
// Un port saisonnier doit être ouvert aujourd'hui et à la date limite (on ne promet pas une livraison dans la glace).
const deadlineFor = (state, nm) => Math.round(state.t + ((nm / (24 * 13)) * 1.5 + 8) * D);

// Le tableau d'un gang (choix du propriétaire 2026-12-09 : deux compagnies de l'ombre se disputent les mêmes affaires) :
// un tableau par gang pour tout le monde (state.gangBoards), premier arrivé, premier servi : au plus une affaire noire et,
// dans un port qui exporte brut, gaz ou charbon, une cargaison sous sanctions. Une affaire reste DARK.board jours, puis la
// suivante la remplace ; une affaire prise laisse sa place vide le même temps. À son port de l'ombre, une compagnie garde
// en plus son tableau à elle (company.darkBoard), renouvelé chaque semaine (DARK.homeCooldown) ; les affaires trouvées par
// ses contacts (sim/mafia.js, `mine`) y attendent aussi, dans tout port noir. Rien de tiré à l'arrivée.
// Chaque compagnie ne voit que les affaires de son étoile auprès du gang (jobLv, choix du propriétaire 2026-12-10).
const shared = (state, port) => ((state.gangBoards ??= {})[port] ??= { jobs: [], at: {} });
export function boardOf(state, company, port) {
  const star = starAt(company, port);
  if (star < MAFIA.board) return [];
  return [...(company?.darkBoard?.[port] || []), ...(state.gangBoards?.[port]?.jobs || [])].filter((j) => jobLv(j) <= star);
}
export const slotsAt = (port) => (sanctionGoods(port).length && isEmbargoed(port) ? ['noir', 'sanction'] : ['noir']); // embargo levé : plus de cargaison sous sanctions
const slotKey = (port, slot) => (slot === 'noir' ? port : `${port}:sanction`);
// Prochaine affaire d'une place vide (la dernière prise ou posée + le délai), pour l'écran.
const sharedNext = (state, port, slot) => (state.gangBoards?.[port]?.at?.[slot] ?? -1e9) + DARK.board * D;
const ownNext = (company, port, slot) => (company?.darkOfferAt?.[slotKey(port, slot)] ?? -1e9) + DARK.homeCooldown * D;
export const boardNext = (state, company, port, slot = 'noir') => (shadowHome(company, port) ? Math.min(sharedNext(state, port, slot), ownNext(company, port, slot)) : sharedNext(state, port, slot));
// Un gang qui a une autre compagnie pour associée (✮3 ou plus) paie moins : il les fait jouer l'une contre l'autre.
export const gangRivals = (state, company, port) => state.companies.some((c) => c !== company && !c.bankrupt && associate(c, port));
const rivalK = (state, company, port) => (gangRivals(state, company, port) ? 1 - DARK.rivalry : 1);
// La paie d'une affaire noire pour cette compagnie (« Menace mondiale », rivalité), celle que l'écran montre.
// base : celle de la route de cette compagnie (jobRoute, porte de derrière).
export const boardPay = (state, company, j, base = j.base) => Math.round(((base != null ? gangPay(state, company.id, base) : j.pay) * rivalK(state, company, j.from)) / 10000) * 10000;

// La drogue et les clandestins visent surtout des pays qui font respecter les sanctions, fermés à une compagnie sur la
// liste noire (choix du propriétaire 2026-12-10, « Drugs at sea, migrants via a port ») :
// - la porte de derrière : le gang fait débarquer les clandestins dans le port de cette liste le plus proche de la
//   destination, payé pour sa distance (même calcul que makeBoardJob) ;
// - le largage au large (DROP) : la drogue passe à un bateau rapide au large du port fermé, où le navire n'entre pas ; les
//   garde-côtes y voient mieux qu'une douane (risk × les chances de la douane du port pour ce navire, jamais plus de 90 %).
//   Puis il repart seul vers le port ouvert le plus proche (nommé dès l'offre, le plein compte les deux étapes).
export const BACK_DOORS = { migrants: ['mersin', 'alexandrie', 'es_sider', 'jorf_lasfar', 'arzew'] };
export const DROP = { kinds: ['drogue'], risk: 1.5 }; // le largage au large d'un port fermé : pour ces affaires, avec ce risque de plus
export const dropOdds = (p) => Math.min(0.9, p * DROP.risk);
// Chances que la cargaison noire à bord soit trouvée en arrivant à `to` (le largage compris) : le tirage et l'écran.
export function darkOddsAt(state, ship, to) {
  const dk = ship.dark, p = tipK(state, ship, darkDetect(ship, to, companyOf(state, ship), dk.steps || 0, dk.customsK ?? 1, dk.kind));
  return dk.drop && to === dk.to ? dropOdds(p) : p;
}
// Le port ouvert le plus proche du largage, où le navire repart seul (ni fermé, ni sous embargo, ni saisonnier ; assez
// profond pour ce navire s'il est donné).
export function landFor(ctx, company, at, ship) {
  let best = null;
  for (const p of PORT_IDS) {
    if (p === at || closedPort(company, p) || isEmbargoed(p) || isSeasonal(p) || (ship && !eco.fitsPort(p, ship))) continue;
    const d = ctx.distanceInfo(at, p);
    if (d && (!best || d.nm < best.nm)) best = { p, nm: d.nm };
  }
  return best?.p || null;
}
// Où va une affaire du tableau pour cette compagnie : { to, nm, base, back } (back : par la porte de derrière) ; un
// largage ajoute drop: true et land (le port où le navire repart seul). ship : pour un port d'arrivée assez profond.
export function jobRoute(ctx, company, j, ship = null) {
  const plain = { to: j.to, nm: j.nm, base: j.base, back: false };
  if (!closedPort(company, j.to)) return plain;
  if (DROP.kinds.includes(j.kind)) { const land = landFor(ctx, company, j.to, ship); return land ? { ...plain, drop: true, land } : plain; }
  if (!BACK_DOORS[j.kind]) return plain;
  let best = null;
  for (const p of BACK_DOORS[j.kind]) {
    if (p === j.from || !PORTS[p] || closedPort(company, p) || isEmbargoed(p)) continue;
    const leg = ctx.distanceInfo(j.from, p), near = ctx.distanceInfo(j.to, p);
    if (leg && near && (!best || near.nm < best.near)) best = { to: p, nm: Math.round(leg.nm), near: near.nm };
  }
  if (!best) return plain;
  const base = j.base != null ? Math.round((j.base + ((best.nm - j.nm) / 5000) * 500000) / 10000) * 10000 : null;
  return { to: best.to, nm: best.nm, base, back: true };
}
// Chances que la douane (ou les garde-côtes d'un largage) trouve cette affaire, pour ce navire, prise maintenant.
export function jobOdds(state, ctx, ship, j) {
  const company = companyOf(state, ship), r = jobRoute(ctx, company, j, ship);
  const p = tipK(state, ship, darkDetect(ship, r.to, company, cargoSteps(state, ship), cargoCustomsK(state), j.kind));
  return r.drop ? dropOdds(p) : p;
}

// kind / good : une affaire de cette sorte (les contacts, sim/mafia.js) ; sinon tirée au hasard.
function makeBoardJob(state, ctx, rng, port, slot, until, kind = null, good = null) {
  if (slot === 'noir') {
    kind ??= rng.pick(DARK_IDS);
    const K = DARK_KINDS[kind];
    const dests = K.dests.filter((p) => p !== port && PORTS[p] && ctx.distanceInfo(port, p));
    if (!dests.length) return null;
    const to = rng.pick(dests), nm = ctx.distanceInfo(port, to).nm;
    const base = Math.round((rng.range(...K.pay) + (nm / 5000) * 500000) / 10000) * 10000; // paie de base : chaque compagnie la voit avec ses avantages (boardPay)
    return { id: state.nextId++, slot, kind, from: port, to, base, nm: Math.round(nm), posted: state.t, until };
  }
  const goods = sanctionGoods(port);
  good ??= rng.weighted(goods.map((g) => [g, PORTS[port].exp[g]]));
  const dests = PORT_IDS.filter((p) => p !== port && PORTS[p].imp?.[good] && !ENFORCING.has(PORTS[p].flag) && !isEmbargoed(p) && ctx.distanceInfo(port, p));
  if (!dests.length) return null;
  const to = rng.pick(dests);
  return { id: state.nextId++, slot, kind: 'sanction', good, from: port, to, nm: Math.round(ctx.distanceInfo(port, to).nm), posted: state.t, until };
}
// Met le tableau à jour (affaires échues remplacées, places libérées) et le rend. Vide sous ✮3 (sim/mafia.js MAFIA.board),
// et dans un port pris par les glaces (ship : le navire à quai, une coque classe glace y reste plus longtemps).
export function refreshBoard(state, ctx, rng, company, port, ship = null) {
  if (!company || company.bankrupt || !darkPort(port) || starAt(company, port) < MAFIA.board || !iceOpenTill(state, port, state.t, ship)) return [];
  const S = shared(state, port);
  S.jobs = S.jobs.filter((j) => j.until > state.t);
  for (const slot of slotsAt(port)) {
    if (S.jobs.some((j) => j.slot === slot) || state.t < sharedNext(state, port, slot)) continue;
    const j = makeBoardJob(state, ctx, rng, port, slot, state.t + DARK.board * D);
    if (j) { j.shared = true; S.jobs.push(j); S.at[slot] = state.t; }
  }
  const B = (company.darkBoard ??= {});
  if (B[port]) B[port] = B[port].filter((j) => j.until > state.t);
  if (shadowHome(company, port)) {
    const jobs = B[port] || [];
    for (const slot of slotsAt(port)) {
      if (jobs.some((j) => j.slot === slot && !j.mine) || state.t < ownNext(company, port, slot)) continue;
      const j = makeBoardJob(state, ctx, rng, port, slot, state.t + DARK.homeCooldown * D);
      if (j) jobs.push(j);
    }
    B[port] = jobs;
  }
  return boardOf(state, company, port).filter((j) => j.until > state.t);
}
// Une affaire trouvée par les contacts (sim/mafia.js) : de l'étoile `tier`, qu'il peut prendre tout de suite, posée sur le
// tableau de la compagnie seule (`mine`, MAFIA.contacts.keep jours). null : rien pour ce navire.
export function contactJob(state, ctx, rng, ship, tier) {
  const company = companyOf(state, ship), port = ship.port;
  const kinds = DARK_IDS.filter((k) => DARK_KINDS[k].lv === tier && kindCapable(ship, k)).map((k) => ['noir', k, null]);
  const goods = slotsAt(port).includes('sanction') ? sanctionGoods(port).filter((g) => (SANCTION.lv[g] || 3) === tier && sanctionCapable(ship, g)).map((g) => ['sanction', 'sanction', g]) : [];
  const pool = [...kinds, ...goods];
  const B = ((company.darkBoard ??= {})[port] ??= []);
  for (let n = 0; n < 8 && pool.length; n++) {
    const [slot, kind, good] = rng.pick(pool);
    const j = makeBoardJob(state, ctx, rng, port, slot, state.t + MAFIA.contacts.keep * D, slot === 'noir' ? kind : null, good);
    if (!j) continue;
    j.mine = true;
    B.push(j);
    if (jobFor(state, ctx, ship, j).ok) return j;
    B.splice(B.indexOf(j), 1);
  }
  return null;
}
// Saisie d'un navire (règle n° 1 : l'écran montre le même calcul) : caution de la justice quand la douane trouve une
// cargaison noire (part de la valeur du navire, plancher), rançon d'un gang pour le navire ou pour l'équipage (fixe + par
// marin), amende de la cargaison trouvée (part de la paie).
export const RANSOM = { bail: 0.6, bailMin: 1e6, ship: 0.35, shipMin: 500000, crew: 150000, perSailor: 120000, fine: 0.5 };
const r10k = (x) => Math.round(x / 10000) * 10000;
export const bailOf = (state, ship) => r10k(Math.max(RANSOM.bailMin, eco.shipValue(state, ship) * RANSOM.bail));
export const darkFine = (pay) => Math.round(pay * RANSOM.fine);
// Ce navire peut-il prendre cette affaire, et à quelles conditions ? Seule source de vérité pour la simulation, l'IA et
// l'écran (règle n° 1) : { ok, why, pay, deadline, nm }. La paie d'une cargaison sous sanctions dépend du navire.
export function jobFor(state, ctx, ship, j) {
  const company = companyOf(state, ship);
  const no = (why) => ({ ok: false, why });
  if (!j || j.until <= state.t || !boardOf(state, company, j.from).includes(j)) return no('Cette affaire n\'est plus au tableau.');
  const r = jobRoute(ctx, company, j, ship), to = r.to;
  if (!r.drop && closedPort(company, to)) return no(`${portName(to)} vous est fermé (liste noire).`);
  if (vendettaOf(state, company, j.from)) return no('La Mafia de ce pays veut votre sang, pas vos services : rien tant que dure la vendetta.');
  if (jobLv(j) > starAt(company, j.from)) return no(`Il faut ✮${jobLv(j)} avec ${gangName(j.from)}.`);
  if (ship.status !== 'port' || ship.port !== j.from) return no(`Le navire doit être à quai à ${portName(j.from)}.`);
  if (ship.seized || ship.hijacked) return no('Le navire est retenu.');
  const held = heldWhy(state, ship); // mis en vente par le conseil, ou vendu de force (sim/pact.js)
  if (held) return no(held);
  if (ship.cargo || ship.dark) return no('Les cales doivent être vides : déchargez d\'abord.'); // un colis discret ne prend pas de place en cale : il voyage avec (choix du propriétaire 2026-12-09)
  if (sealedTransponder(ship)) return no('Transpondeur scellé : ce navire est suivi en permanence.');
  if (j.kind === 'sanction' ? !sanctionCapable(ship, j.good) : !kindCapable(ship, j.kind)) return no(j.kind === 'sanction' ? `Il faut une cale pour ce produit : ${GOODS[j.good].name}.` : KIND_NEEDS[DARK_KINDS[j.kind].ships || 'cargo']);
  if (!r.drop && !eco.fitsPort(to, ship)) return no(`Trop profond pour ${portName(to)}.`);
  const leg = oneLeg(state, ctx, ship, j.from, to, r.land);
  if (!leg) return no(r.drop ? `Trop loin d'une traite pour ses soutes : le largage au large de ${portName(to)}, puis ${portName(r.land)}, demanderaient une escale.` : `Trop loin d'une traite pour ses soutes : ${portName(to)} demanderait une escale.`);
  const deadline = deadlineFor(state, leg.nm);
  if (!iceOpenTill(state, to, deadline, ship)) return no(`${portName(to)} sera pris par les glaces.`);
  const pay = j.kind === 'sanction' ? sanctionPay(state, ctx, ship, j, leg) : boardPay(state, company, j, r.base);
  return { ok: true, pay, deadline, nm: Math.round(leg.nm), to, back: r.back, ...(r.drop ? { drop: true, land: r.land } : {}) };
}
// La paie d'une cargaison sous sanctions pour ce navire, celle que l'écran montre même quand autre chose le bloque (cales
// pleines, trop loin d'une traite) : null s'il n'a pas la cale pour ce produit ou pas de route.
export function sanctionPay(state, ctx, ship, j, leg = oneLeg(state, ctx, ship, j.from, j.to)) {
  if (!eco.holdFor(ship.type, j.good)) return null;
  const route = leg || ctx.distanceInfo(j.from, j.to, ctx.closedCanals?.(state, ship));
  if (!route) return null;
  const company = companyOf(state, ship);
  return Math.round(gangPay(state, company.id, sanctionFreight(state, ship, j, { nm: route.nm, canals: route.canals || [] }) * SANCTION.payK) * rivalK(state, company, j.from) / 10000) * 10000;
}
// Le fret qu'un chargeur ordinaire paierait ce navire pour ce voyage, pleine cale (même calcul que makeContract dans
// sim/economy.js, sans le hasard : coût d'un navire de 8 ans, retour à vide, niveau du marché, prime d'embargo).
function sanctionFreight(state, ship, j, leg) {
  const T = SHIP_TYPES[ship.type], hold = eco.holdFor(ship.type, j.good);
  const est = eco.voyageEstimate(state, { typeId: ship.type, flag: null, from: j.from, to: j.to, qty: T.dwt, hold, nm: leg.nm, canals: leg.canals, age: 8, gear: false });
  const ballast = eco.TUNING.ballast + ((eco.BALLAST_HOLD[hold] || 1) - 1) * 1.5;
  const margin = ((state.market.freight[hold] || eco.FREIGHT_NORMAL) / eco.FREIGHT_NORMAL) * Math.pow(T.dwt / 12500, 0.05);
  return (est.total + eco.portFee(T, j.from)) * ballast * margin * eco.EMBARGO_PREMIUM;
}

// Escale d'un navire dans un port noir (arrivée, fin du déchargement, ou chaque jour au port de l'ombre) : une IA décide
// tout de suite. Un joueur (choix du propriétaire 2026-12-09) : le tableau ne se lit qu'à quai ; dès qu'un navire aux cales
// vides y trouve une affaire qu'il n'a pas encore vue, la scène du marché puis le tableau s'ouvrent (note 'darkoffer', une
// fois par affaire et par compagnie) ; laissées, les affaires attendent dans l'onglet Contrats.
export function maybeDarkOffer(state, ctx, rng, ship, port, notes, note) {
  const company = companyOf(state, ship);
  if (!darkPort(port) || ship.status !== 'port' || ship.dark || ship.cargo || ship.seized) return null;
  if (vendettaOf(state, company, port)) return null; // le pays d'une vendetta : la Mafia veut du sang, pas des affaires
  const fits = refreshBoard(state, ctx, rng, company, port, ship).filter((j) => jobFor(state, ctx, ship, j).ok);
  if (company.human) {
    const fresh = fits.filter((x) => !x.told && !x.toldTo?.[company.id]);
    if (!fresh.length) return null;
    for (const x of fits) (x.toldTo ??= {})[company.id] = true; // un tableau partagé : chaque compagnie le voit une fois
    const n0 = notes.length;
    note(state, notes, 'darkoffer', ship, `À ${portName(port)}, ${gangName(port)} a du travail pour le ${ship.name}.`);
    if (notes.length > n0) notes[n0].port = port;
    return fresh[0];
  }
  if (company.ai?.leader) return null; // un dirigeant lit le tableau lui-même, comme un joueur (sim/brains/shadow.js)
  // L'ordinateur : une compagnie audacieuse la prend parfois ; sinon elle la laisse (une seule décision par affaire).
  const shadow = company.ai?.leaning === 'ombre';
  for (const j of fits) {
    if (j.aiNo || j.noBy?.[company.id]) continue;
    const wary = (!shadow && crossesLine(company, jobKind(j).infamy + (j.kind === 'vip' ? 0 : DARK.caughtInfamy))) || jobOdds(state, ctx, ship, j) > DARK.aiMaxDetect; // trop risqué pour la douane
    if (company.ai?.daring && !wary && rng.chance(shadow ? DARK.aiAcceptShadow : DARK.aiAccept)) return acceptDark(state, ctx, ship.id, j).ok ? j : null;
    (j.noBy ??= {})[company.id] = true;
  }
  return null;
}

export function acceptDark(state, ctx, shipId, j) {
  const ship = shipById(state, shipId);
  if (!ship) return fail('Navire introuvable.');
  const q = jobFor(state, ctx, ship, j);
  if (!q.ok) return fail(q.why);
  const company = companyOf(state, ship);
  const K = jobKind(j);
  // crans du « passeur » et douane de l'ordre des mers, pris avec la cargaison (règle n° 1)
  ship.dark = { id: j.id, kind: j.kind, ...(j.good ? { good: j.good } : {}), from: j.from, to: q.to, ...(q.drop ? { drop: true, land: q.land } : {}), pay: q.pay, nm: q.nm, deadline: q.deadline, steps: cargoSteps(state, ship), customsK: cargoCustomsK(state) };
  // La place reste vide jusqu'à la prochaine affaire : pour tout le monde au tableau partagé, pour soi au port de l'ombre.
  if (j.shared) { const S = shared(state, j.from); S.jobs = S.jobs.filter((x) => x !== j); S.at[j.slot] = state.t; }
  else {
    if (!j.mine) (company.darkOfferAt ??= {})[slotKey(j.from, j.slot)] = state.t; // une affaire des contacts ne bloque pas la place du port de l'ombre
    company.darkBoard[j.from] = (company.darkBoard?.[j.from] || []).filter((x) => x !== j);
  }
  company.crossed = true;
  onDirty(state, company);
  addInfamy(company, K.infamy); // dossier secret tant que personne ne sait (sim/shadow.js)
  changeReputation(company, 0, 'infamie'); // le plafond baisse (infamie publique)
  shipLog(state, ship, `Cargaison noire embarquée pour ${portName(q.to)}`);
  return { ok: true, infamy: company.infamy || 0, secret: company.secretInfamy || 0, cap: repCap(company) };
}
// Affaires noires qu'il reste avant la liste noire (au plus, avec les moins chargées en infamie) : ce que l'écran dit
// au lieu des points d'infamie. 0 : déjà dessus.
export const jobsToList = (company) => (company?.blacklisted ? 0 : Math.max(1, Math.ceil((BLACKLIST.infamy - infamyTotal(company)) / Math.min(...DARK_IDS.map((k) => DARK_KINDS[k].infamy)))));

// ---------- Saisies : gang (navire ou équipage) ou justice (navire) ----------
// extra : gardé sur la saisie (land : le port ouvert où repart un navire pris au largage, une fois la caution payée).
export function seize(state, rng, ship, by, notes = null, note = null, caught = false, extra = null) {
  const company = companyOf(state, ship);
  const port = ship.port;
  const kind = by === 'justice' ? 'ship' : rng.chance(0.55) ? 'ship' : 'crew';
  const value = eco.shipValue(state, ship);
  const ransom = by === 'justice' ? bailOf(state, ship) : kind === 'ship' ? r10k(Math.max(RANSOM.shipMin, value * RANSOM.ship)) : r10k(RANSOM.crew + RANSOM.perSailor * (ship.crew || 0));
  ship.seized = { by, kind, port, ransom, t: state.t, ...extra };
  ship.busyWhat = by === 'justice' ? 'confisqué' : 'otages';
  ship.busyUntil = state.t + 365 * D;
  ship.plan = null;
  const text = by === 'justice'
    ? (caught ? `La justice de ${portName(port)} confisque le ${ship.name} (${company.name}) après la découverte de sa cargaison. Caution pour le récupérer : ${money(ransom)}.` : `La justice de ${portName(port)} confisque le ${ship.name} (${company.name}). Caution pour le récupérer : ${money(ransom)}.`)
    : kind === 'ship'
      ? `À ${portName(port)}, les hommes de ${gangName(port)} s'emparent du ${ship.name} (${company.name}) et de son équipage. Ils réclament ${money(ransom)}.`
      : `À ${portName(port)}, les hommes de ${gangName(port)} enlèvent l'équipage du ${ship.name} (${company.name}). Ils réclament ${money(ransom)}.`;
  news(state, text, { company: company.id, kind: 'disaster' });
  shipLog(state, ship, by === 'justice' ? `Confisqué par la justice à ${portName(port)}` : kind === 'ship' ? `Pris par ${gangName(port)} à ${portName(port)}` : `Équipage enlevé par ${gangName(port)} à ${portName(port)}`);
  if (company.human) {
    if (notes && note) { const n0 = notes.length; note(state, notes, 'seized', ship, text); if (notes.length > n0) notes[n0].seized = { ...ship.seized }; }
  } else resolveSeized(state, null, rng, ship.id, company.cash > ransom * 2 ? 'payer' : 'abandonner');
  return ship.seized;
}
// Choix après une saisie : 'payer' (rançon ou caution) ou 'abandonner' (le navire est perdu ;
// pour un équipage enlevé, un nouvel équipage est recruté, sans son expérience).
export function resolveSeized(state, ctx, rng, shipId, choice) {
  const ship = shipById(state, shipId);
  const s = ship?.seized;
  if (!s) return fail('Ce navire n\'est pas retenu.');
  const company = companyOf(state, ship);
  if (choice === 'payer') {
    if (company.cash < s.ransom) return fail(`Il faut ${money(s.ransom)} en caisse.`);
    book(state, company, -s.ransom, 'sinistres', ship);
    costStat(state, 'rancons', s.ransom);
    ship.seized = null;
    ship.busyUntil = state.t + (s.by === 'justice' ? rng.int(10, 20) : rng.int(2, 5)) * D;
    if (s.land) ship.plan = { to: s.land, speed: SHIP_TYPES[ship.type].speed, autoRefuel: true }; // pris au largage, dans un port fermé : il repart seul, rendu
    shipLog(state, ship, s.by === 'justice' ? `Caution versée (${money(s.ransom)})` : `Rançon versée (${money(s.ransom)})`);
    return { ok: true, paid: s.ransom };
  }
  if (s.kind === 'crew') {
    ship.seized = null;
    ship.crew = 0; ship.training = null; ship.xp = newCrewXp(company); ship.skills = {}; // un nouvel équipage (haut fait « École de la mer » : avec de l'expérience)
    const hire = 60000;
    book(state, company, -hire, 'divers', ship);
    ship.busyWhat = 'recrutement';
    ship.busyUntil = state.t + 7 * D;
    changeVirtue(company, -8, 'affaires noires'); // des marins abandonnés à leur sort : ça se sait
    shipLog(state, ship, 'Équipage abandonné aux ravisseurs ; nouvel équipage recruté');
    news(state, `${company.name} refuse de payer pour l'équipage du ${ship.name}, enlevé à ${portName(s.port)}.`, { company: company.id, kind: 'disaster' });
    return { ok: true, abandoned: 'crew' };
  }
  if (s.by === 'gang') changeVirtue(company, -8, 'affaires noires');
  news(state, s.by === 'justice' ? `${company.name} abandonne le ${ship.name}, confisqué à ${portName(s.port)}.` : `${company.name} abandonne le ${ship.name} aux mains de ${gangName(s.port)} à ${portName(s.port)}.`, { company: company.id, kind: 'disaster' });
  removeShip(state, ctx, ship, 'abandonné');
  return { ok: true, abandoned: 'ship' };
}

// La douane trouve une cargaison noire (name : ce qu'elle est, au milieu d'une phrase) : dossier secret dévoilé, scandale, amende de la moitié
// de la paie, navire confisqué par la justice. Une grosse affaire (sim/bigjob.js) finit de la même façon. Rend true si la Mafia
// étouffe l'affaire (première prise de la partie, sim/cover.js) : seule la marchandise est perdue.
export function darkCaught(state, rng, ship, port, name, notes, note, extra = null) {
  const company = companyOf(state, ship), dk = ship.dark, fine = darkFine(dk.pay);
  if (hushUp(state, company, ship, { from: dk.from, port, drop: !!extra?.land, bill: fine + bailOf(state, ship), virtue: DARK.caughtVirtue, darkKind: dk.kind, good: dk.good })) { ship.dark = null; return true; }
  loseStar(state, company, ship.dark.from, { caught: true }); // le gang qui l'avait confiée vous retire une étoile, sauf ✮3 (sim/mafia.js)
  ship.dark = null;
  revealFile(state, company, 'douane'); // découverte : le dossier secret sort avec le scandale
  company.infamy = (company.infamy || 0) + DARK.caughtInfamy;
  changeVirtue(company, -DARK.caughtVirtue, 'affaires noires');
  onStain(state, company);
  book(state, company, -fine, 'sinistres', ship);
  costStat(state, 'douane', fine);
  // L'ordre des mers remonte, et la traction du transporteur fond d'autant (une prise défait deux livraisons).
  moveOrder(state, 'caught', company.id);
  cutPull(state, company.id, ORDER.moves.caught);
  news(state, `Scandale : la douane de ${portName(port)} découvre à bord du ${ship.name} (${company.name}) ${name}. Amende de ${money(fine)}, l'équipage est arrêté.`, { company: company.id, kind: 'disaster' });
  seize(state, rng, ship, 'justice', notes, note, true, extra);
  return false;
}

// ---------- Escale ----------
// À chaque arrivée : rancune d'un gang (saisie possible), cargaison noire (douane, livraison),
// puis éventuelle proposition. notes/note : pour les joueurs humains.
// big : la grosse affaire de l'année (sim/bigjob.js, qui s'appuie sur ce module) : cargo() traite une grosse affaire à
// bord (rend true si le navire est saisi), supply() celle des pirates (sim/supplies.js), offer() la propose (rend true si c'est fait : pas d'affaire ordinaire alors).
export function darkOnArrival(state, ctx, rng, ship, port, notes, note, big = null) {
  const company = companyOf(state, ship);
  if (grudgeAt(state, company, port) && !ship.seized && drawn(rng, ship, port, 'gang', DARK.grudgeSeize)) {
    seize(state, rng, ship, 'gang', notes, note);
    return;
  }
  const dk = ship.dark;
  if (dk?.big) {
    if (big?.cargo()) return;
  } else if (dk?.kind === 'supply') {
    if (big?.supply()) return;
  } else if (dk) {
    if (state.t > dk.deadline) darkLate(state, ship, notes, note);
    else if (drawn(rng, ship, port, 'dark', darkOddsAt(state, ship, port))) {
      if (dk.kind === 'vip') vipCaught(state, ship, port, notes, note);
      else darkCaught(state, rng, ship, port, jobKind(dk).low, notes, note);
      return;
    } else if (port === dk.to) darkPaid(state, rng, ship, port, notes, note);
  }
  if (!big?.offer()) maybeDarkOffer(state, ctx, rng, ship, port, notes, note);
}
// Arrivée après la date : rien de payé, et une rancune (sauf chez vous, au port de l'ombre : lateGrudge).
// Une mission perdue vers l'étoile suivante (sim/mafia.js) ; la rancune, sauf chez soi ou à ✮3 et plus (lateGrudge).
function darkLate(state, ship, notes, note) {
  const company = companyOf(state, ship), dk = ship.dark;
  ship.dark = null;
  tridentLate(state, ship, notes); // le défi de l'été
  const home = !lateGrudge(company, dk.from);
  loseMission(company, dk.from, 'dark');
  if (!home) (company.grudge ??= {})[dk.from] = state.t + DARK.grudgeDays * D;
  if (company.human && dk.kind === 'vip') note(state, notes, 'info', ship, home ? `Le passager du ${ship.name} arrive trop tard : ceux qui l'attendaient sont partis. Il ne paiera rien. À ${portName(dk.from)}, on passe l'éponge.` : `Le passager du ${ship.name} arrive trop tard : ceux qui l'attendaient sont partis. Il ne paiera rien, et vos contacts de ${portName(dk.from)} vous en veulent.`);
  else if (company.human) note(state, notes, 'info', ship, home ? `La cargaison noire du ${ship.name} arrive trop tard : les acheteurs ne veulent plus en entendre parler. À ${portName(dk.from)}, on passe l'éponge.` : `La cargaison noire du ${ship.name} arrive trop tard : les acheteurs ne veulent plus en entendre parler, et vos contacts de ${portName(dk.from)} vous en veulent.`);
}
// Livrée : la paie en liquide, le film de la livraison (un largage au large : la même drogue, le même film).
function darkPaid(state, rng, ship, port, notes, note) {
  const company = companyOf(state, ship), dk = ship.dark;
  ship.dark = null;
  book(state, company, dk.pay, 'discret', ship);
  const tr = lastTrip(state, ship);
  if (tr && tr.rev == null) tr.rev = Math.round(dk.pay);
  shipLog(state, ship, dk.drop ? `Cargaison noire larguée au large de ${portName(port)}` : `Cargaison noire livrée à ${portName(port)}`);
  onDarkDone(state, company, dk.from, dk.kind === 'sanction' ? SANCTION.order : 1); // la cargaison sous sanctions use moitié moins l'ordre des mers
  tourUnload(state, ship, port, notes); // l'exploit du tour du monde (sim/stunts.js)
  onMission(state, company, dk.from, 'dark'); // une affaire de plus pour le gang qui l'a confiée (sim/mafia.js)
  if (!dk.drop) tridentUnload(state, { company, ship, port, qty: shipDwt(ship) }); // le défi de l'été : une cargaison noire vaut une cale pleine
  if (DARK_KINDS[dk.kind]?.virtue) changeVirtue(company, DARK_KINDS[dk.kind].virtue, 'affaires noires'); // des déchets toxiques déversés : ça se sait
  if (company.human) {
    const n0 = notes.length;
    note(state, notes, 'paid', ship, dk.drop ? `La cargaison noire du ${ship.name} est larguée au large de ${portName(port)} : ${money(dk.pay)} en liquide. Personne n'a rien vu. Le navire repart vers ${portName(dk.land)}.` : `La cargaison noire du ${ship.name} est livrée à ${portName(port)} : ${money(dk.pay)} en liquide. Personne n'a rien vu.`);
    if (notes.length > n0) Object.assign(notes[n0], { amount: dk.pay, parcel: true, dark: true, ...(DARK_KINDS[dk.kind] && DARK_KINDS[dk.kind].film !== false ? { darkKind: dk.kind } : {}), port }); // port : l'enveloppe (ui/parcelpay.js)
  }
  if (DARK_KINDS[dk.kind]) scheduleAftermath(state, rng, company, port, dk.kind, true); // la cargaison sous sanctions ne fait pas les nouvelles
}
// Le navire d'un largage arrive au large du port fermé (sim/game.js arrive, avant tout accostage) : les garde-côtes, la
// livraison ou le retard. Rend le port ouvert où il doit repartir seul, ou null s'il est saisi (après la caution, il y
// repartira : seized.land, resolveSeized).
export function darkDrop(state, rng, ship, notes, note) {
  const dk = ship.dark, at = ship.port;
  const tr = lastTrip(state, ship);
  if (tr && tr.d1 == null) tr.d1 = state.t;
  if (state.t > dk.deadline) darkLate(state, ship, notes, note);
  else if (drawn(rng, ship, at, 'dark', darkOddsAt(state, ship, at))) {
    if (!darkCaught(state, rng, ship, at, jobKind(dk).low, notes, note, { land: dk.land })) return null; // étouffée : il repart seul, comme après une livraison
  } else darkPaid(state, rng, ship, at, notes, note);
  shipLog(state, ship, `Au large de ${portName(at)}, sans accoster`);
  return dk.land;
}

// ---------- Passager de marque : arrestation et vendetta ----------
// La douane trouve le passager : les autorités l'emmènent et gardent le navire VIP.heldDays jours pour l'interroger ; ni
// amende, ni confiscation, ni scandale (le dossier secret reste secret). L'ordre des mers remonte comme pour toute prise.
// La Mafia du pays d'où il partait ouvre sa vendetta contre la compagnie.
function vipCaught(state, ship, port, notes, note) {
  const company = companyOf(state, ship), dk = ship.dark, flag = PORTS[dk.from].flag;
  ship.dark = null;
  loseStar(state, company, dk.from, { caught: true }); // une étoile perdue, sauf ✮3, et la vendetta (sim/mafia.js)
  moveOrder(state, 'caught', company.id);
  cutPull(state, company.id, ORDER.moves.caught);
  ship.busyWhat = 'saisie';
  ship.busyUntil = Math.max(ship.busyUntil || 0, state.t + VIP.heldDays * D);
  ship.plan = null;
  const v = ((company.vendetta ??= {})[flag] = { from: dk.from, t: state.t, until: state.t + VIP.vendettaDays * D, price: Math.round((dk.pay * VIP.blood) / 10000) * 10000 });
  shipLog(state, ship, `Passager arrêté par la douane à ${portName(port)} ; navire retenu ${VIP.heldDays} jours`);
  news(state, `À ${portName(port)}, la police arrête à bord du ${ship.name} (${company.name}) un homme recherché dans plusieurs pays. Le navire sera relâché après ${VIP.heldDays} jours d'interrogatoire.`, { company: company.id, kind: 'disaster' });
  if (company.human) {
    const n0 = notes.length;
    note(state, notes, 'vendetta', ship, `La douane de ${portName(port)} a trouvé votre passager à bord du ${ship.name}. Les autorités l'emmènent et retiennent le navire ${VIP.heldDays} jours, sans amende. Mais ${gangName(dk.from)} a perdu quelqu'un d'important : jusqu'au ${formatDate(v.until)}, le premier de vos navires à quai cales vides dans un port de ${FLAGS[flag].name} explosera ou disparaîtra, sauf si vous payez le prix du sang (${money(v.price)}).`);
    if (notes.length > n0) Object.assign(notes[n0], { flag, port, caught: true });
  } else if (company.cash >= v.price * VIP.aiPay) payBlood(state, company, flag);
}
// La vendetta qui vise ce port (tout port du pays du gang), ou null.
export const vendettaOf = (state, company, port) => { const v = company?.vendetta?.[PORTS[port]?.flag]; return v && v.until > state.t ? v : null; };
// Un navire est visé s'il est arrivé à ce quai (par la mer) depuis le début de la vendetta et qu'il y reste cales vides,
// sans départ programmé, au passage du jour : ceux qui y étaient déjà, ou achetés sur place, ne le sont qu'en revenant.
// Un colis discret ne compte pas (pas en cale).
function vendettaTarget(state, ship) {
  if (ship.status !== 'port' || ship.cargo || ship.dark || ship.plan || ship.seized || ship.hijacked) return null;
  const v = vendettaOf(state, companyOf(state, ship), ship.port), tr = lastTrip(state, ship);
  return v && tr && tr.to === ship.port && tr.d1 != null && tr.d1 >= v.t ? v : null;
}
// La Mafia frappe : le navire explose à quai ou disparaît, équipage compris. Perte totale, l'assurance ne couvre pas un
// sabotage. La vendetta s'arrête là. Rend true si le navire est perdu.
export function vendettaStrike(state, ctx, rng, ship, notes, note) {
  if (!vendettaTarget(state, ship)) return false;
  const company = companyOf(state, ship), port = ship.port, flag = PORTS[port].flag;
  delete company.vendetta[flag];
  const blast = rng.chance(VIP.blast);
  const text = blast
    ? `Une nuit, à ${portName(port)}, une explosion déchire le ${ship.name} (${company.name}) à quai. Il coule à son poste ; l'équipage, à terre, est sauf. Personne ne revendique.`
    : `À ${portName(port)}, le ${ship.name} (${company.name}) a disparu de son poste à quai, équipage compris. Son transpondeur s'est tu à trois heures du matin.`;
  news(state, text, { company: company.id, kind: 'disaster' });
  shipLog(state, ship, blast ? `Détruit par une explosion à quai à ${portName(port)}` : `Disparu de son poste à quai à ${portName(port)}`);
  if (company.human) {
    const n0 = notes.length;
    note(state, notes, 'vendetta', ship, blast
      ? `La vendetta de ${gangName(port)} : le ${ship.name} a explosé à quai à ${portName(port)}. L'assurance ne couvre pas un sabotage. La Mafia considère la dette réglée.`
      : `La vendetta de ${gangName(port)} : le ${ship.name} a disparu de son poste à quai à ${portName(port)}, avec son équipage. L'assurance ne couvre pas une disparition. La Mafia considère la dette réglée.`);
    if (notes.length > n0) Object.assign(notes[n0], { flag, port, struck: blast ? 'blast' : 'gone' });
  }
  removeShip(state, ctx, ship, blast ? 'explosion' : 'disparu');
  return true;
}
// Payer le prix du sang : la vendetta s'arrête.
export function payBlood(state, company, flag) {
  const v = company?.vendetta?.[flag];
  if (!v || v.until <= state.t) return fail('Aucune vendetta contre vous dans ce pays.');
  if (company.cash < v.price) return fail(`Il faut ${money(v.price)} en caisse.`);
  book(state, company, -v.price, 'sinistres');
  costStat(state, 'rancons', v.price);
  delete company.vendetta[flag];
  news(state, `${company.name} a fait la paix avec ${gangName(v.from)}.`, { company: company.id });
  return { ok: true, paid: v.price };
}
// Chaque jour : vendettas échues oubliées, navires restés cales vides frappés, IA qui paient quand elles le peuvent.
function vendettaDaily(state, ctx, rng, notes, note) {
  for (const c of state.companies) {
    if (!c.vendetta) continue;
    for (const [flag, v] of Object.entries(c.vendetta)) {
      if (v.until <= state.t) delete c.vendetta[flag];
      else if (!c.human && c.cash >= v.price * VIP.aiPay) payBlood(state, c, flag);
    }
  }
  for (const ship of [...state.ships]) if (vendettaTarget(state, ship)) vendettaStrike(state, ctx, rng, ship, notes, note);
}

// ---------- Conséquences dans les nouvelles ----------
// Nature cachée d'un colis ordinaire (le joueur ne la connaît pas en l'acceptant).
export function parcelNature(rng) {
  return rng.weighted([['rien', 60], ['faux_billets', 12], ['drogue', 12], ['armes', 8], ['medicaments', 8]]);
}
const AFTERMATH = {
  armes: [
    'Des combats d\'une rare violence éclatent près de {p} : les miliciens disposaient d\'armes lourdes toutes neuves, arrivées par la mer selon la presse.',
    'Attentat à {p} : une voiture piégée fait de nombreuses victimes. Les enquêteurs remontent la piste d\'explosifs débarqués il y a peu.',
  ],
  drogue: [
    '{p} : les urgences débordent, vague d\'overdoses liée à une drogue très pure arrivée en masse.',
    'Guerre des gangs à {p} après l\'arrivée d\'une énorme quantité de drogue : plusieurs morts dans les quartiers du port.',
  ],
  migrants: [
    'Drame à {p} : des passagers clandestins retrouvés à bout de forces dans la cale d\'un cargo ; plusieurs n\'ont pas survécu.',
    '{p} : des dizaines de migrants débarqués de nuit, aussitôt exploités par des réseaux.',
  ],
  faux_billets: ['{p} : des faux billets de très bonne qualité inondent les commerces du port.'],
  drogue_colis: ['{p} : la police signale une hausse soudaine de la consommation de drogue.'],
  armes_colis: ['Explosion meurtrière à {p} : les enquêteurs parlent d\'un engin fabriqué avec du matériel arrivé récemment.'],
  medicaments: ['{p} : des médicaments contrefaits retrouvés en pharmacie, plusieurs malades hospitalisés.'],
  contrefacons: [
    '{p} : les douanes saisissent en ville des milliers de faux sacs de luxe ; les vrais, eux, ne se vendent plus.',
    '{p} : de faux médicaments de marque envahissent les marchés ; plusieurs malades hospitalisés.',
  ],
  cigarettes: [
    '{p} : des cigarettes sans timbre fiscal se vendent à la sauvette dans toutes les rues du port.',
    '{p} : les recettes du tabac s\'effondrent, le gouvernement accuse une contrebande arrivée par la mer.',
  ],
  dechets: [
    '{p} : une odeur insoutenable autour du port, des dizaines d\'habitants intoxiqués après le déversement nocturne de déchets.',
    '{p} : des fûts suintants découverts dans une décharge à ciel ouvert ; la ville réclame des comptes à un navire disparu.',
  ],
  vip: [
    '{p} : un homme recherché dans plusieurs pays tient salon dans le meilleur hôtel de la ville. Personne ne sait comment il est arrivé.',
    'Un fugitif que l\'on croyait à l\'autre bout du monde refait surface à {p}, sous un autre nom. On le dit arrivé par la mer.',
  ],
};
// Terminaux isolés (gaz, pétrole, base arctique) : pas de ville où une rue, une pharmacie ou un quartier
// subirait les suites d'une livraison ; ces nouvelles n'y ont pas de sens (règle « les lieux collent »).
const NO_TOWN = new Set(['sabetta', 'prudhoe_bay', 'nome', 'churchill', 'ras_laffan', 'ras_tanura']);
export function scheduleAftermath(state, rng, company, port, nature, dark = false) {
  if (!nature || nature === 'rien' || NO_TOWN.has(port) || (!dark && !rng.chance(0.7))) return;
  const key = dark ? nature : AFTERMATH[`${nature}_colis`] ? `${nature}_colis` : nature;
  (state.aftermath ??= []).push({ due: state.t + rng.int(dark ? 6 : 5, dark ? 18 : 14) * D, port, key, text: rng.pick(AFTERMATH[key]), company: company.id, delivered: state.t, dark });
}
function aftermathDaily(state, notes) {
  const due = (state.aftermath || []).filter((a) => a.due <= state.t);
  if (!due.length) return;
  state.aftermath = state.aftermath.filter((a) => a.due > state.t);
  for (const a of due) {
    if (a.letter) { tellPlayer(state, state.companies[a.company], 'graceLetter', a.text, notes); continue; } // la lettre de Grace (sim/trident/elsewhere.js)
    if (a.grow) (state.trident.built ??= []).push({ port: a.port, by: a.company, year: yearOf(state.t), size: a.grow }); // la ville grandit pour de bon (sim/works.js syncWorks)
    const text = a.text.replace('{p}', portName(a.port));
    news(state, text, { kind: a.calm ? 'event' : 'disaster' }); // calm : la cargaison confidentielle du Conseil maritime (sim/trident/mandate.js)
    if (state.companies[a.company]?.human) {
      // La nouvelle seule, sans lien explicite : le joueur sait ce qu'il a livré (choix du propriétaire, 2026-12-07).
      notes.push({ kind: 'aftermath', company: a.company, port: a.port, dark: a.dark, calm: !!a.calm, key: a.key, text });
    }
  }
}

// ---------- Pro bono : aide d'urgence ----------
// days : durée de l'appel d'une catastrophe (3 à 5 semaines, comme les lots soldés ; choix du propriétaire 2026-12-04,
// 6 jours avant : plus court qu'un trajet d'aide). Le délai de livraison court à partir de la signature (charity.leg).
export const CHARITY = { rep: 6, days: [21, 35], cooldown: 90, randomRate: 1 / 70, stormNm: 0.5, stormForce: 11, memory: 180 };
// memory : jours pendant lesquels un appel d'aide garde le compte des livraisons (bien plus que l'appel et le voyage).
const CHARITIES = Object.values(ASSOCIATIONS).filter((a) => !a.reef).map((a) => a.name);
export const AID_GOODS = [['cereales', 3], ['manufactures', 2], ['raffines', 1]]; // la cargaison d'une aide d'urgence, et ses chances d'être tirée
// Ports exposés aux catastrophes hors tempêtes, et celles qui leur arrivent vraiment (relief, failles, deltas).
const DISASTER_PORTS = {
  chittagong: ['Inondations', 'Glissements de terrain'], manille: ['Séisme', 'Inondations', 'Glissements de terrain'],
  karachi: ['Inondations', 'Séisme'], jakarta: ['Inondations', 'Séisme'], veracruz: ['Inondations', 'Séisme'],
  valparaiso: ['Séisme', 'Glissements de terrain'], mersin: ['Séisme', 'Inondations'], colombo: ['Inondations', 'Glissements de terrain'],
  ho_chi_minh: ['Inondations'], luanda: ['Inondations', 'Glissements de terrain'],
};

// Un contrat d'aide : l'association (data/clients.js ASSOCIATIONS) a déjà réuni la marchandise, dans un port qui en exporte ; elle
// n'a que cela à donner, le voyage est à vos frais (choix du propriétaire, 2026-12-30 ; avant, 45 % de son coût, d'un port tiré au
// hasard, souvent un port qui importe lui-même cette marchandise). cost : ce que coûte ce voyage, remboursé au haut fait « Main
// tendue » (sim/perks.js farePay). embargo reste faux même depuis un pays sous embargo : l'aide y est permise, sans tampon ni amende.
// made : le port peut-il fournir cette cargaison ? (de jeunes coraux : partout.)
function charityContract(state, ctx, rng, to, charity, until, goods = AID_GOODS, made = eco.exportsGood) {
  const near = PORT_IDS.filter((p) => p !== to && PORTS[p].size >= 3 && !PORTS[p].ice && (ctx.distanceInfo(p, to)?.nm ?? 1e9) < 4500);
  const ready = goods.filter(([g]) => near.some((p) => made(p, g)));
  if (!ready.length) return null;
  for (let tries = 0; tries < 8; tries++) {
    const good = rng.weighted(ready), from = rng.pick(near.filter((p) => made(p, good)));
    const types = Object.entries(SHIP_TYPES).filter(([id, T]) => !T.vintage && eco.holdFor(id, good) && eco.portHandles(from, eco.holdFor(id, good)) && eco.portHandles(to, eco.holdFor(id, good)) && eco.fitsPort(from, id) && eco.fitsPort(to, id) && T.dwt <= 60000);
    if (!types.length) continue;
    const [typeId, T] = rng.pick(types);
    const info = ctx.distanceInfo(from, to, ctx.closedCanals(state, T.draft));
    if (!info) continue;
    const qty = Math.round((T.dwt * rng.range(0.4, 0.8)) / 100) * 100;
    const est = eco.voyageEstimate(state, { typeId, flag: null, from, to, qty, hold: eco.holdFor(typeId, good), nm: info.nm, canals: info.canals, age: 8 });
    const leg = Math.round((est.days * 1.15 + 3) * D); // délai de livraison, compté depuis la signature
    return {
      id: state.nextId++, from, to, good, qty, hold: eco.holdFor(typeId, good),
      pay: 0, urgent: true, minRep: 0, client: null,
      regional: false, big: false, minSpeed: 0, embargo: false, ice: false, golden: false, clientRep: 0,
      reservedFor: null, reservedUntil: 0, charity: { name: charity, rep: CHARITY.rep, t: state.t, leg, cost: Math.round(est.total / 1000) * 1000 },
      fuelAtStart: Math.round(eco.worldFuelPrice(state)), priceAtStart: state.market.world[good],
      nm: Math.round(info.nm), deadline: state.t + leg, expires: until, takenBy: null,
    };
  }
  return null;
}
export function disaster(state, ctx, rng, port, cause) {
  state.disasters ??= {};
  if (state.t - (state.disasters[port] ?? -1e9) < CHARITY.cooldown * D) return;
  if (oppsFull(state)) return; // déjà assez d'opportunités ouvertes dans le monde (trade.js)
  state.disasters[port] = state.t;
  openAid(state, ctx, rng, port, rng.pick(CHARITIES), cause);
}
// L'appel lui-même : deux ou trois contrats d'aide vers ce port, et l'annonce. fits : le second appel d'une ville que personne
// n'a aidée (sim/sequels.js), qui dit ce qui arrive si personne ne vient ; l'un des contrats au moins doit alors passer ce test
// (un joueur a un navire pour lui). Rend l'appel, ou null (aucun contrat possible).
export function openAid(state, ctx, rng, port, charity, cause, fits = null) {
  const again = !!fits, until = Math.round(state.t + rng.int(CHARITY.days[0], CHARITY.days[1]) * D); // un seul appel : même échéance pour tous
  let n = 0;
  for (let i = 0; i < rng.int(2, 3); i++) {
    let c = charityContract(state, ctx, rng, port, charity, until);
    if (again && !n) { for (let k = 0; c && !fits(c) && k < 20; k++) c = charityContract(state, ctx, rng, port, charity, until); if (!c || !fits(c)) return null; }
    if (c) { if (again) c.charity.step = 'again'; state.contracts.push(c); n++; }
  }
  if (!n) return null;
  // L'appel garde le compte des livraisons à l'heure, par compagnie et par marchandise (aidVirtue).
  state.aidCalls = state.aidCalls.filter((a) => state.t - a.t < CHARITY.memory * D);
  const call = { port, t: state.t, served: {}, n, until, charity, step: again ? 'again' : null }; // n : contrats de l'appel (servi en entier, sim/honours.js aidFull) ; until, step : sa suite (sim/sequels.js)
  state.aidCalls.push(call);
  // Où l'aide attend, déjà réunie, et jusqu'à quand.
  const aid = state.contracts.filter((c) => c.charity && aidCall(state, c) === call);
  const froms = [...new Set(aid.map((c) => c.from))];
  const text = again
    ? `Second appel à l'aide pour ${portName(port)} : l'association ${charity} cherche toujours des navires bénévoles, jusqu'au ${formatDate(until, true)}. Son aide est prête à charger à ${froms.map(portName).join(', ')}. ${sequelWarn(null)}`
    : `${cause} à ${portName(port)} : l'association ${charity} cherche des navires bénévoles, jusqu'au ${formatDate(until, true)}. Son aide est déjà réunie, prête à charger à ${froms.map(portName).join(', ')}.`;
  news(state, text, { kind: 'event', topic: 'opp' });
  for (const co of state.companies) {
    if (co.human && !co.bankrupt) (state.queuedNotes ??= []).push({ kind: 'aid', company: co.id, port, cause: again ? null : cause, froms, until, text }); // cause : Grace l'annonce elle-même (sim/specialty.js)
  }
  return call;
}
// Le secours qui chasse les pirates d'un port (sim/sequels.js) : un contrat d'aide à la fois, sans carte ni annonce, sur la page
// du port et au port de départ. Son appel à lui (n : 0) : la vertu y est entière, « Main tendue » ne le compte pas double.
export function openRelief(state, ctx, rng, port, until) {
  const c = charityContract(state, ctx, rng, port, rng.pick(CHARITIES), until);
  if (!c) return null;
  c.charity.relief = true;
  state.contracts.push(c);
  state.aidCalls.push({ port, t: state.t, served: {}, n: 0, relief: true });
  return c;
}
// Un récif blanchi (sim/reefs.js) : un contrat d'aide à la fois apporte de jeunes coraux à son port voisin, tant que le
// replanter sert à quelque chose. Un secours comme ci-dessus : pas d'appel servi en entier (n : 0), pas de suite.
function openReefAid(state, ctx, rng, id) {
  const { port } = reefById(id), c = charityContract(state, ctx, rng, port, ASSOCIATIONS.corail.name, replantEnd(state.reefs[id]), [['manufactures', 1]], () => true);
  if (!c) return;
  c.charity.reef = id;
  state.contracts.push(c);
  state.aidCalls.push({ port, t: state.t, served: {}, n: 0, relief: true });
}
// Une fois par jour : conséquences dans les nouvelles, catastrophes et contrats d'aide.
export function darkDaily(state, ctx, rng, notes, note) {
  aftermathDaily(state, notes);
  vendettaDaily(state, ctx, rng, notes, note);
  // Le tableau des gangs, à jour chaque jour pour les joueurs (page du port, onglet Contrats, page de la flotte fantôme) et
  // les dirigeants de l'ordinateur (sim/leaders.js : ils le lisent comme un joueur) ; celui d'une autre IA se met à jour à
  // ses escales.
  for (const c of state.companies) if ((c.human || c.ai?.leader) && !c.bankrupt) for (const p of darkPorts()) refreshBoard(state, ctx, rng, c, p);
  for (const id of Object.keys(state.reefs)) if (canHelp(state, id) && !reefAid(state, id)) openReefAid(state, ctx, rng, id);
  // Appel d'aide encore ouvert : son délai suit la date du jour (signé aujourd'hui, livré avant…), fixé à la signature.
  for (const c of state.contracts) if (c.charity?.leg && c.takenBy === null) c.deadline = state.t + c.charity.leg;
  for (const s of state.storms || []) {
    if (!/^(Ouragan|Typhon|Cyclone)/.test(s.name) || s.force < CHARITY.stormForce) continue;
    for (const p of PORT_IDS) {
      if (haversine(PORTS[p].lon, PORTS[p].lat, s.lon, s.lat) < s.radius * CHARITY.stormNm) disaster(state, ctx, rng, p, `${s.name} sur la côte`);
    }
  }
  if (rng.chance(CHARITY.randomRate) && !yieldTurn(state)) {
    const port = rng.pick(Object.keys(DISASTER_PORTS).filter((p) => PORTS[p]));
    disaster(state, ctx, rng, port, rng.pick(DISASTER_PORTS[port]));
  }
}
// Vertu que la prochaine livraison à l'heure de cette marchandise à cet appel rapportera à la compagnie : entière
// la 1re fois, puis dégressive (repeatShare), chaque marchandise comptée à part (choix du propriétaire, 2026-12-05).
// L'appel de ce contrat d'aide. Le secours d'un port ou d'un récif a le sien (relief), à part de l'appel de la ville, même ouverts
// le même jour au même port.
const reliefAid = (c) => !!(c.charity.relief || c.charity.reef);
export const aidCall = (state, c) => state.aidCalls.find((a) => a.port === c.to && a.t === c.charity.t && !!a.relief === reliefAid(c));
const servedBy = (call, company) => Object.values(call?.served[company.id] || {}).reduce((a, v) => a + v, 0);
// Livrer ce contrat à temps finirait l'appel en entier pour cette compagnie (« Main tendue » compte alors double) ?
export const aidCompletes = (state, company, c) => { const call = aidCall(state, c); return !!call?.n && servedBy(call, company) === call.n - 1; };
// Ce qu'une livraison d'aide compte pour « Main tendue » : une, plusieurs quand elle finit l'appel d'une ville.
export const aidStep = (state, company, c) => (aidCompletes(state, company, c) ? HONOURS.aidFull : 1);
export const aidVirtue = (state, company, c) => c.charity.rep * repeatShare(aidCall(state, c)?.served[company.id]?.[c.good]);
// Livraison d'une aide d'urgence : vertu (dans la limite du plafond) et bonne presse. Rend le nombre de contrats de
// l'appel quand cette livraison le finit en entier (« Main tendue » compte double), sinon 0.
export function charityDelivered(state, company, ship, c, late) {
  if (!c.charity) return 0;
  let full = 0, call = aidCall(state, c);
  if (call) { if (late) call.late = true; else call.by ??= company.id; } // la suite de l'appel (sim/sequels.js) : aidé à temps, en retard, ou par personne
  for (const x of state.sequels.pirates) if (x.port === c.to) x.by ??= company.id; // n'importe quelle aide, même en retard, chasse les pirates du port
  if (!late) {
    changeVirtue(company, aidVirtue(state, company, c), 'aide d\'urgence');
    if (!call) state.aidCalls.push(call = { port: c.to, t: c.charity.t, served: {}, relief: reliefAid(c) }); // appel d'avant cette version
    const mine = call.served[company.id] || (call.served[company.id] = {});
    mine[c.good] = (mine[c.good] || 0) + 1;
    // Tout l'appel livré à temps par cette compagnie : chaque livraison compte HONOURS.aidFull fois pour « Main tendue ».
    if (call.n && servedBy(call, company) === call.n) { full = call.n; onAid(company, null, full * (HONOURS.aidFull - 1)); }
  }
  if (c.charity.reef && healReef(state, company, c.charity.reef)) { // un chargement de jeunes coraux, même en retard, replante le récif
    news(state, `${company.name} fait replanter un récif : ${reefName(c.charity.reef)}.`, { company: company.id, kind: 'event' });
    return full;
  }
  news(state, `${company.name} livre à ${portName(c.to)} l'aide réunie par ${c.charity.name}, avec le ${ship.name}.`, { company: company.id, kind: 'event' });
  return full;
}

function haversine(lon1, lat1, lon2, lat2) {
  const r = Math.PI / 180, dLat = (lat2 - lat1) * r, dLon = (lon2 - lon1) * r;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dLon / 2) ** 2;
  return 2 * 3440.065 * Math.asin(Math.min(1, Math.sqrt(a)));
}
export { CREW_LEVELS };
