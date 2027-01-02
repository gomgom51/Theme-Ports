// Mise à niveau des sauvegardes : le seul endroit où une partie enregistrée par une version précédente
// du jeu est remise au format actuel (ui/save.js : chargement et import de fichier).
// Règles (docs/code-health.md) :
// - un champ ajouté à l'état enregistré (partie, compagnie, navire…) reçoit sa valeur dans newGame
//   ET une ligne dans fillDefaults ci-dessous, pour les parties déjà en cours ;
// - une transformation qui ne se résume pas à « remplir ce qui manque » (champ renommé, unité changée,
//   donnée déplacée) devient une étape numérotée de STEPS, et SAVE_VERSION monte d'un cran ;
// - tests/saves.test.mjs charge les sauvegardes de tests/saves/ (vraies parties des versions publiées)
//   à chaque test : avant de changer le format, en ajouter une faite par la version publiée
//   (tools/save-fixture.mjs).
import { Rng, HOURS_PER_DAY } from './util.js';
import { standing, firstSurveyDue, bookTotal, book, shipLog, slowMiles } from './core.js';
import { AI_LEANINGS } from './ai.js';
import { legacyPact, PACT } from './pact.js';
import { defaultStyle } from '../data/aistyles.js';
import * as eco from './economy.js';
import { GOODS, FUTURE_GOODS } from '../data/goods.js';
import { goodOpen } from './tech.js';
import { PORTS, PORT_IDS } from '../data/ports.js';
import { SURVEY, SHIP_TYPES } from '../data/ships.js';
import { EQUIPMENT } from '../data/equipment.js';
import { FUTURE_GEAR, gearOpen } from './equipment.js';
import { xpCap } from './crew.js';
import { setLifted } from '../data/sanctions.js';
import { newAdvisor } from './advisors.js';
import { darkPorts } from './dark.js';
import { mafiaFromTrust, starAt, MAFIA } from './mafia.js';
import { drawWorks, syncWorks } from './works.js';
import { emptySequels } from './sequels.js';
import { newPassage, newTrident } from './trident.js';
import { knownFrom } from './trident/known.js';
import { farMarket } from './far.js';
import { icebergShip } from '../data/eggs.js';
import { seedDefects, syncCondition, stepCondition } from './defects.js';
import { ORDERS } from './orders.js';
import { ORDER } from './order.js';
import { VICTORY } from './victory.js';

export const SAVE_VERSION = 12;

// Étapes numérotées : STEPS[n] amène une sauvegarde de la version n − 1 à la version n.
const STEPS = {
  // Version 3 : passage du Nord-Est. Les navires déjà en mer gardent leur route (passage fermé pour eux).
  3: (state) => {
    for (const s of state.ships) if (s.voyage && !s.voyage.closed.includes('nsr')) s.voyage.closed.push('nsr');
  },
  // Version 4 : une côte fragile ne se ferme plus qu'aux pétroliers du pollueur (choix du propriétaire, 2026-12-01).
  // Une fermeture en cours passe à la compagnie de la dernière marée noire à ce port ; celle d'un pétrolier étranger
  // est levée.
  4: (state) => {
    for (const [port, until] of Object.entries(state.hullBans || {})) {
      const last = (state.spills || []).filter((s) => s.port === port).pop();
      const c = last ? state.companies[last.company] : null;
      if (c) (c.hullBans ??= {})[port] = until;
    }
    delete state.hullBans;
  },
  // Version 5 : les coups bas deviennent des campagnes (choix du propriétaire, 2026-12-07). Les anciennes affaires en
  // cours s'arrêtent (pirates payés, fonctionnaires achetés, sabotage, guerre des prix, pression sur la banque,
  // paiements retardés, débauchage d'équipage) ; un navire retenu sans motif finit sa retenue, sans avocat.
  5: (state) => {
    state.plots = (state.plots || []).filter((p) => p.kind === 'campaign');
    for (const c of state.companies) delete c.creditCut;
    for (const s of state.ships) { delete s.heldBogus; delete s.lawyer; delete s.guardUntil; }
  },
  // Version 6 (v0.037) : deux progrès par an, tous sortis en 2030. La version 7 revient à un par an : une partie d'avant
  // (version 5) est déjà à ce calendrier, elle n'a rien à remettre (l'étape 7 le lit dans state.genOld).
  6: (state) => { state.genOld = true; },
  // Version 7 : de nouveau un progrès par an, de 2028 à 2033 (choix du propriétaire, 2026-12-11). Une partie de la
  // version 6 remet chaque génération déjà construite, en commande ou à vendre à l'année qui porte au moins ses progrès
  // (aucun navire n'en perd : un navire de 2029 garde ses voiles, en avance sur le salon de 2031), et un contrat
  // d'avenir demande les mêmes navires qu'avant.
  7: (state) => {
    if (state.genOld) { delete state.genOld; return; }
    const NEW = { 2028: 2029, 2029: 2031, 2030: 2033 };
    const regen = (g) => (!g || g <= 2027 ? g : NEW[g] ?? g + 3);
    for (const s of state.ships) s.gen = regen(s.gen);
    for (const l of state.used || []) l.gen = regen(l.gen);
    for (const o of state.orders || []) o.gen = regen(o.gen);
    for (const c of state.contracts || []) if (c.minGen) c.minGen = regen(c.minGen);
  },
  // Version 8 : les seize régions deviennent sept mers, et leurs points des tonnes (choix du propriétaire 2026-12-17) ;
  // l'ancien compte ne se convertit pas : fillDefaults le refait depuis les voyages encore suivis par les navires.
  8: (state) => { if (state.seaRulers) state.seaRulers = null; },
  // Version 9 : le carnet d'avaries (sim/defects.js, choix du propriétaire 2026-12-19). Chaque navire reçoit un carnet
  // qui donne son état (arrondi au cran d'une avarie), le même à chaque chargement ; une réparation en cours se finit
  // sur les avaries les plus urgentes (ship.repairTo, game.js finishRepairs). Annonces et enchères : leur état au cran.
  9: (state) => {
    for (const s of state.ships) {
      s.defects = seedDefects(s.type, s.condition, s.id, state.t);
      s.wear = { coque: 0, machines: 0, pont: 0 };
      s.repairJobs ??= null;
      syncCondition(s);
    }
    for (const l of state.used || []) l.condition = stepCondition(l.condition);
    if (state.auction) state.auction.condition = stepCondition(state.auction.condition);
  },
  // Version 10 : les campagnes deviennent le QG stratégique (sim/warroom.js, choix du propriétaire 2026-12-20). Les
  // campagnes en cours et les invitations à une campagne commune s'arrêtent sans bruit ; plus de parade.
  10: (state) => {
    delete state.plots;
    delete state.campaignInvites;
    for (const c of state.companies) { if (c.ai?.leader?.mind) delete c.ai.leader.mind.campT; }
  },
  // Version 11 : Max et Petruța échangent leurs chemins (choix du propriétaire 2026-12-21 : Max sur « Seul maître à bord »,
  // Petruța conseillère générale, « Le plus riche »). Le joueur garde la victoire qu'il visait : seul le visage change. Les
  // paroles déjà dans le carnet gardent le visage de qui les a dites.
  11: (state) => {
    const swap = { max: 'petruta', petruta: 'max' };
    for (const c of state.companies) if (swap[c.advisor?.id]) c.advisor.id = swap[c.advisor.id];
  },
  // Version 12 : les détroits de la Sonde et de Kanmon s'ouvrent (choix du propriétaire, 2026-12-26). Les navires déjà en mer
  // gardent leur route, comme à la version 3 : sinon, ils sauteraient d'une mer à l'autre au chargement (NARROWS, sim/routing.js).
  12: (state) => {
    for (const s of state.ships) if (s.voyage) for (const id of ['sonde', 'kanmon']) if (!s.voyage.closed.includes(id)) s.voyage.closed.push(id);
  },
};

// Ce qui manque est rempli, à chaque chargement (sans effet sur une partie à jour) : champs ajoutés au fil
// des versions, et nouvelles données du jeu (marchandises, ports, types de fret) absentes de la partie.
// Anciennes couleurs de compagnie trop proches l'une de l'autre (2026-12-12) → leur remplaçante (ui/logos.js COLORS).
const OLD_COLORS = { '#30a46c': '#2f8f2a', '#12a594': '#0bb3c4' };
// Couleurs retirées de la palette (2026-12-16 : Ambre, Framboise et Brun se confondaient avec une autre sur la carte des
// régions) → la première libre de leur liste, puis de la palette (ui/logos.js COLORS) ; la compagnie humaine en est
// prévenue, sa coque, son bureau et son pavillon changeant de couleur.
const RETIRED_COLORS = { '#f5a623': ['#f76b15', '#d6c41d'], '#e93d82': ['#8e4ec6', '#e5484d'], '#a07850': ['#f76b15', '#2f8f2a'] };
const PALETTE = ['#e5484d', '#3e8ef7', '#2f8f2a', '#8e4ec6', '#0bb3c4', '#f76b15', '#d6c41d'];
function retireColors(state) {
  for (const c of state.companies) {
    const wish = RETIRED_COLORS[c.color];
    if (!wish) continue;
    const used = new Set(state.companies.filter((o) => o !== c).map((o) => o.color)), old = c.color;
    c.color = [...wish, ...PALETTE].find((x) => !used.has(x)) || wish[0];
    for (const n of state.queuedNotes || []) if (n.color === old) n.color = c.color;
    if (c.human && !c.bankrupt) (state.queuedNotes ??= []).push({ company: c.id, text: `La couleur de ${c.name} a changé : l'ancienne se confondait avec une autre sur la carte des mers.` });
  }
}
// Équipements retirés du jeu (choix du propriétaire 2026-12-13) : barbelés (dans la protection anti-pirates), gardes
// (embarqués pour un voyage), navigation moderne et anti-incendie (remplacés par l'atelier de bord). Ceux d'une partie
// en cours sont remboursés au prix payé ; rien à refaire une fois retirés.
const OLD_GEAR = {
  barbeles: ['Barbelés et lances à eau', (T) => 30000 + T.gt * 0.6], gardes: ['Équipe de gardes armés', () => 50000],
  navigation: ['Navigation moderne (radar, carte électronique)', (T) => 90000 + T.gt * 1.4], incendie: ['Système anti-incendie', (T) => 60000 + T.gt],
};
function retireGear(state) {
  for (const s of state.ships) {
    delete s.equipOff; delete s.trackGap; // transpondeur toujours actif, plus de trou dans la trace
    s.crewUp ??= false;
    s.training ??= null; // formation de l'équipage (sim/crew.js, 0.114)
    s.guardsNext ??= false;
    s.hurricane ??= null; // choix gardé devant un ouragan (sim/hurricanes.js, 0.044)
    if ((s.xp || 0) > xpCap(s)) s.xp = xpCap(s); // l'expérience s'arrête au dernier palier (IA de bord : 8 points à gagner)
    if (s.refit) s.refit = s.refit.filter((r) => EQUIPMENT[r.id]);
    const gone = (s.equipment || []).filter((id) => !EQUIPMENT[id]);
    if (!gone.length) continue;
    s.equipment = s.equipment.filter((id) => EQUIPMENT[id]);
    const c = state.companies[s.owner], T = SHIP_TYPES[s.type];
    for (const id of gone) {
      const [name, price] = OLD_GEAR[id] || [id, () => 0], back = Math.round(price(T) / 1000) * 1000;
      if (c && back) book(state, c, back, 'reparations', s);
      shipLog(state, s, `Retiré du jeu et remboursé : ${name.toLowerCase()}`);
    }
  }
}

function fillDefaults(state) {
  const rng = new Rng((state.seed ^ 0x9e3779b9) >>> 0);
  for (const c of state.companies) c.color = OLD_COLORS[c.color] || c.color; // vert et turquoise distincts (0.040)
  for (const n of state.queuedNotes || []) if (n.color) n.color = OLD_COLORS[n.color] || n.color;
  retireColors(state); // Ambre, Framboise et Brun retirés (0.048)
  // Les épaves (sim/deadship.js, 0.116) : un numéro, le modèle au lieu de son nom, à qui était le navire, qui a pris sa plaque.
  for (const w of (state.wrecks ??= [])) {
    w.id ??= state.nextId++; w.by ??= null;
    if (!SHIP_TYPES[w.type]) w.type = Object.keys(SHIP_TYPES).find((k) => SHIP_TYPES[k].name === w.type) || 'cargo_ancien';
    if (w.cid === undefined) w.cid = state.companies.find((c) => (c.pastShips || []).some((p) => p.name === w.name && (p.why === 'naufrage' || p.why === 'iceberg')))?.id ?? null;
  }
  // Records d'avant 2026-12-20 (X1) : ne comptent plus que les vrais voyages et les navires gardés. Un record qui avait
  // une part « papier » garde sa part solide comme valeur (la même mesure que sim/honours.js aujourd'hui).
  for (const [id, rec] of Object.entries(state.records || {})) {
    if (rec?.solid == null) continue;
    if (['glace', 'produits', 'familles'].includes(id)) rec.value = Math.min(rec.value, rec.solid);
    delete rec.solid;
  }
  state.portStorms ??= {}; // ports fermés par un ouragan (sim/hurricanes.js, 0.044)
  state.payments ??= [];
  state.receivables ??= [];
  state.marketHistory ??= [];
  state.spills ??= [];
  state.offers ??= [];
  // Douane en attente de réponse (sim/shady.js) : avant la 0.100, le navire repartait au bout de 60 jours et l'affaire
  // restait ouverte pour toujours. Celles-là sont closes ; les autres gagnent leur date limite.
  state.cases = (state.cases || []).filter((c) => state.ships.some((s) => s.id === c.shipId && s.busyWhat === 'saisie'));
  for (const c of state.cases) if (c.until == null) { const s = state.ships.find((x) => x.id === c.shipId); c.t = state.t; c.until = s.busyUntil = Math.min(s.busyUntil, state.t + c.days * 24); }
  state.lots ??= []; // lots soldés (sim/trade.js)
  state.goodsOpen ??= FUTURE_GOODS.filter((g) => goodOpen(state, g)); // marchandises d'avenir déjà arrivées (pas de scène au chargement)
  state.gearOpen ??= FUTURE_GEAR.filter((id) => gearOpen(state, id)); // équipements d'avenir déjà arrivés (idem)
  retireGear(state); // barbelés, gardes, navigation et anti-incendie d'une partie d'avant : remboursés
  for (const l of state.lots) l.trusted ??= []; // compagnies déjà remerciées par le vendeur (takeLot)
  state.dubiousLots ??= []; // lots louches (sim/trade.js)
  state.auction ??= null; // vente aux enchères d'un navire (sim/auction.js)
  state.yardDeal ??= null; // commande annulée dans un chantier (sim/yarddeal.js)
  state.seaOrder ??= null; // ordre des mers (sim/order.js) : absent = au repos (60), créé au premier mouvement
  if (state.seaOrder) { state.seaOrder.rest ??= ORDER.rest; state.seaOrder.kept ??= []; } // point neutre (ORDER.neutral), 60 avant qu'il puisse bouger
  if (state.seaOrder) state.seaOrder.pull ??= {}; // traction de chaque compagnie sur la jauge (victoire « La flotte fantôme »)
  state.seaJobs ??= { on: false, next: 0 }; // missions spéciales de l'ordre des mers (sim/seajobs.js, 0.100)
  state.council ??= null; // conseil maritime (sim/council.js) : absent = siège libre, aucune mesure
  if (state.council) { state.council.fall ??= false; if (state.council.m) state.council.m.urgent ??= false; }
  state.gangBoards ??= {}; // tableaux des gangs partagés (sim/dark.js, 2026-12-09) : l'ancien tableau d'une compagnie ne compte plus qu'à son port de l'ombre
  delete state.roadPace; // le meilleur rythme de chaque part d'une victoire (0.059 à 0.061) : le % ne lit plus de rythme (sim/closeness.js, 2026-12-22)
  state.shadowHold ??= null; state.shadowTold ??= null; // compte à rebours de la flotte fantôme à 10 ({ since, told }), dernière annonce (sim/victory.js, 0.037)
  state.piracy ??= { boosts: [] }; // vagues de piraterie en cours (sim/piracy.js)
  state.embargo ??= { lifted: [], high: 0, next: null }; // sanctions levées quand l'ordre l'emporte (sim/events.js)
  setLifted(state.embargo.lifted);
  state.works ??= drawWorks(state.seed, state.t, state.settings.duration); // grands travaux (sim/works.js, 0.038) : tirés à partir d'aujourd'hui
  if (state.seaOrder) state.seaOrder.shady ??= {}; // affaires de l'ombre comptées pour le poids de la répétition (sim/order.js) // séance d'urgence sous 40 : déjà tenue pendant cette chute ? mesure d'urgence ?
  state.boatShow ??= null; state.boatShowLast ??= null; // défilé du salon naval annoncé, et le dernier jugé (sim/boatshow.js, 0.052)
  state.trident ??= { ...newTrident(), known: null }; // le Trident des Sept Mers (sim/trident.js, 0.108) : une partie d'avant attend le 1er juin suivant
  state.trident.built ??= []; // ce que les étés de Petruța ont bâti (0.109)
  state.trident.known ??= knownFrom(state); // ce que la partie a déjà vu : une partie d'avant, d'après ses derniers voyages (sim/trident/known.js, 0.109)
  state.passage ??= newPassage(state.t); // les mots de l'hôte de passage (ui/guestwords.js, 0.109)
  state.trident.far ??= null; state.trident.boxes ??= []; // sim/far.js (0.109)
  farMarket(state);
  if (state.boatShow) state.boatShow.told ??= false; // rappel d'un mois avant déjà donné (sim/boatshow.js remindShow, 0.053)
  state.bigJobs ??= []; state.oilGlut ??= null; // grosses affaires de l'année (sim/bigjob.js), brut volé sur le marché (sim/events.js)
  for (const c of state.companies) { c.bigNext ??= 0; c.bigAskAt ??= null; c.tipT ??= {}; c.helms ??= 0; } // prochaine grosse affaire possible, dernière proposée ; tipT : prochaine dénonciation possible, par rivale ; helms : capitaines nommés (sim/crew.js train)
  for (const c of state.companies) (c.family ??= { until: {}, next: {} }).lost ??= 0; // coups de la famille (sim/family.js) : fin et prochain achat, par coup ; lost : pays où ✮4 vient d'être perdue
  for (const b of state.bids || []) { b.sell ??= []; b.offer ??= 0.2; b.fee ??= 0; b.odds ??= 1; } // offre de rachat : navires de la cible que le racheteur ne garde pas, offre (+20 % à +100 %), frais payés, chance du vote ; une offre d'avant le vote des actionnaires (0.048) passe comme avant (sim/takeover.js)
  state.settings.hardcore ??= false; // issues définitives (ui/save.js)
  state.saveSeq ??= 0;
  state.reefs ??= {}; // récifs blanchis (sim/reefs.js)
  for (const s of state.ships) if (s.orders?.kind === 'captain') s.orders.empties ??= 0; // trajets à vide de suite, sans rien trouver (sim/worklead.js, 0.116)
  state.aidCalls ??= []; // appels d'aide : livraisons par compagnie et marchandise, bonus dégressif (sim/dark.js)
  for (const a of state.aidCalls) a.n ??= 0; // contrats de l'appel (servi en entier : « Main tendue » compte double) ; 0 : appel d'avant la 0.051, sans ce compte
  for (const t of state.tenders || []) { t.why ??= null; t.thanks ??= null; t.need ??= false; t.thanked ??= []; t.by ??= {}; t.credited ??= false; t.pub ??= t.t0; t.announced ??= !(t.pub > state.t); t.told ??= null; t.served ??= {}; } // raison et remerciement ; livraisons par compagnie (record « L'ami des villes ») ; date publique (l'oreille des villes) ; livraisons par compagnie (bonus dégressif)
  state.sequels = { ...emptySequels(), ...state.sequels }; // les suites des opportunités (sim/sequels.js)
  state.followUps ??= []; // fins d'histoires des événements (sim/events.js)
  state.news = (state.news || []).filter((n) => typeof n.text === 'string'); // jusqu'à la 0.111, l'été des appels au secours écrivait « true » au journal, qui ne s'ouvrait plus
  for (const s of Object.values(state.seen || {})) s.news ??= state.t; // journal lu jusqu'à (losange du bouton 📰, ui/newspaper.js)
  state.war ??= []; // coups du QG stratégique (sim/warroom.js)
  // « Forcer une vente » (0.107 à 0.116) a laissé sa place aux investisseurs (sim/investors.js) : une vente en cours est annulée, son prix et
  // ses 10 points de vertu rendus à qui l'avait payée.
  for (const m of state.war) if (m.move === 'vente' && m.open) { const by = state.companies[m.by]; book(state, by, m.price, 'rachats'); by.virtue = Math.min(100, (by.virtue || 0) + 10); }
  state.war = state.war.filter((m) => m.move !== 'vente');
  state.gangsOut ??= {}; // ports que leur gang a quittés (sim/navy.js)
  state.navy ??= { next: state.t + 15 * HOURS_PER_DAY, call: null, ops: [] }; state.supplies ??= []; // opérations de la marine, livraisons aux pirates (sim/supplies.js), 0.110
  state.distress ??= { year: 0, names: [], sale: null }; // la compagnie en difficulté de l'année (sim/chest.js), 0.110
  // « Libérer un port » (0.108) est devenu « Appeler la marine » : une opération en cours continue ; l'aide déjà à bord compte à
  // son arrivée, les cargaisons que personne n'a prises sont proposées de nouveau, au fret d'habitude.
  for (const o of state.freePorts || []) if (o.end == null) state.navy.ops.push({ id: o.id, by: o.by, kind: 'gang', at: o.port, t: o.t, until: o.until, price: o.price, cargoes: o.cargoes, end: null, won: false });
  delete state.freePorts;
  state.contracts = state.contracts.filter((c) => !c.charity?.free || c.takenBy !== null);
  for (const c of state.contracts) if (c.charity?.free) { c.navy = c.charity.free; c.charity.relief = true; delete c.charity.free; }
  for (const c of state.companies) {
    // QG stratégique (sim/warroom.js) : gages, enquêtes, défenses, prochains coups, étoiles à regagner, points barrés, doute.
    c.pawned ??= {}; c.contests ??= {}; c.defences ??= {}; c.warT ??= {}; c.contactDebt ??= [];
    c.warChest ??= 0; c.investors ??= null; // trésor de guerre (sim/chest.js), 0.110 ; investisseurs du moment (sim/investors.js), 0.117
    c.duels ??= {}; c.toolT ??= {}; // preuves d'un record rouvert (sim/reopen.js) ; prochain achat de chaque outil (sim/owntools.js), 0.108
    c.contactHit ??= {}; c.denounceT ??= []; // pays dont un contact est déjà tombé ; dénonciations de l'année (sim/clients.js)
    c.parcelCaught ??= null; // dernière prise d'un colis (sim/shady.js firstCatch)
    c.voteMalus ??= null; c.doubt ??= null; c.rumor ??= null; c.warHit ??= null; // rumor : la confiance qu'un doute a prise et qui revient (sim/core.js sowDoubt)
  }
  for (const c of state.contracts) { c.express ??= false; c.future ??= false; c.minGen ??= 0; } // affaire en or express, contrat d'avenir
  for (const c of state.contracts) { c.giant ??= null; c.giantPay ??= false; } // cargaison géante : son géant, prime de grand volume (sim/economy.js GIANT)
  // Avantages des distinctions (sim/perks.js) : villes aidées (« Main tendue », celles d'avant ne sont pas connues),
  // durée du tampon d'embargo et crans de discrétion pris avec un colis ou une affaire noire (ligne des navires),
  // compagnies prévenues d'un appel d'offres (t.told ; null : partie d'avant, l'oreille des villes déjà prévenue).
  // Mauvais procédé d'un chargeur (c.fate, sim/payments.js) : absent sur un contrat signé avant, tiré à l'encaissement.
  for (const c of state.contracts) if (c.charity) c.charity.leg ??= null; // délai de l'aide depuis la signature (sim/dark.js) ; null : date fixe d'avant
  // Une aide ne paie plus rien (0.115) : celles que personne n'a signées suivent la règle, celles en mer gardent leur prix (45 % du coût).
  for (const c of state.contracts) if (c.charity && !c.charity.granary && c.takenBy === null && c.pay > 0) { c.charity.cost = Math.round(c.pay / (c.charity.share ?? 0.45) / 1000) * 1000; c.pay = 0; delete c.charity.share; }
  state.market.cycle ??= 0;
  state.market.shaken ??= {};
  state.market.ahead ??= {}; // tirages d'avance du cours mondial, lus par Max Mako (sim/maxcall.js)
  state.maxCalls ??= { list: [], errs: {} }; // appels à Max Mako du jour et son erreur par compagnie et marchandise // prix instables (sim/economy.js SHAKEN) : aucun avant 0.116
  state.trustReport ??= null;
  const logos = ['ancre', 'phare', 'barre', 'rose']; // les emblèmes de l'époque (avant le choix du logo)
  state.companies.forEach((c, i) => {
    c.logo ||= logos[i % logos.length];
    c.mood ??= null; // l'humeur du capitaine d'un joueur (ui/captains.js) ; null : le jovial
    standing(c); // confiance et vertu
    c.rel ??= { d: 0, s: 0 }; // fiabilité face au marché (core.js, TRUST)
    c.deliveredMark ??= c.delivered || 0; // livraisons au 1er du mois (lettre du mois, sim/letter.js)
    c.marks ??= null; c.lastLetter ??= null; // repères des lettres du trimestre et de l'année (sim/periods.js) : posés au premier 1er du mois ; le mois en mots, au Bureau
    c.trustQ ??= { start: c.confidence, onTime: 0, late: 0, byClient: {} }; // rapport du trimestre
    c.trustQ.vStart ??= c.virtue; c.trustQ.vBy ??= {}; c.trustQ.vPay ??= 0; // sa vertu (départ, causes)
    c.bans ??= {};
    c.hullBans ??= {}; // côtes fragiles fermées à ses pétroliers sans coque renforcée (sim/pollution.js)
    c.insurance ??= 'complete';
    c.brokerAlerts ??= []; // alertes du courtier (sim/brokeralerts.js addBrokerAlert)
    if (typeof c.standingPings?.confidence === 'number') delete c.standingPings; // chiffres pas encore montrés dans la barre du haut : par cause depuis v0.105 (core.logStanding)
    c.perShip ??= null; // résultat mensuel moyen d'un navire (frais de grande flotte : game.js, ai.js)
    c.siegeTold ??= false; // la règle des frais de grande flotte déjà dite (game.js) : une partie d'avant la règle la reçoit au premier prélèvement
    c.taxLoss ??= Math.max(0, -(bookTotal(c.lastMonth || {}) - (c.lastMonth?.rachats || 0))); // pertes à déduire des prochains bénéfices (sim/home.js taxDue) ; une partie d'avant reporte la perte du mois dernier, pas encore déduite
    c.autoRepay ??= 0; c.creditOn ??= false; // le prêt qui se rembourse seul le 1er (mois de frais gardés, 0 : non) ; le crédit libre couvre la caisse vide, déjà dit (sim/loan.js)
    c.greet ??= null; // la dernière bienvenue d'Augustin : { week, n } (ui/broker.js)
    c.taxWarned ??= 0; // date du prélèvement déjà annoncé (game.taxWarn)
    c.futureDone ??= []; // contrats d'avenir livrés à l'heure (bonus de confiance, sim/tech.js)
    c.lastBuyout ??= null; c.sizeWarned ??= []; c.riskWarned ??= {}; c.hostileSeen ??= false; c.bidWait ??= {}; // rachats : un réussi par an, concurrents déjà signalés à l'approche de la taille requise, dernier avis « peut vous racheter » par concurrent, scène de l'offre déjà vue, attente après un refus des actionnaires par cible (sim/takeover.js)
    c.stunts ??= null; // ses exploits, tirés au premier compte à rebours de la légende (sim/stunts.js), 0.110
    c.repNavy ??= null; delete c.repLowTold; if (c.repHold) { delete c.repHold.low; delete c.repHold.lowTold; } // « La plus respectée », 0.117 : ses opérations de la marine, comptées au prochain jour (sim/victory.js navyCount) ; le cap moral n'y compte plus
    if (c.advisor?.steps?.navy && !(c.repNavy >= VICTORY.repNavy)) delete c.advisor.steps.navy; // l'étape de Grace suivait le cap moral
    c.legendHold ??= null; c.legendTold ??= null; // « Compagnie légendaire » : compte à rebours des cinq records ({ since, told }), dernière annonce
    c.secretInfamy ??= 0; // dossier secret des affaires noires (sim/shadow.js) ; l'infamie déjà là reste publique
    c.aidWord ??= null; // la fin du dernier appel à l'aide que Grace a annoncé (sim/specialty.js)
    if (c.human) c.advisor ??= newAdvisor(true); else c.advisor ??= null; // conseiller (sim/advisors.js) : Petruța d'office, point vert, sans fenêtre de choix
    if (c.advisor) { c.advisor.route ??= null; delete c.advisor.ready; } // « La route » (version 0.031) : l'étape en cours ; les deux actions n'existent plus
    if (c.hon) c.hon.dealt ??= 0;
    if (c.hon) c.hon.forgiven ??= []; // crédit moral (0.037) : livraisons pardonnées par les hauts faits
    if (c.hon) c.hon.deedsEver ??= Object.fromEntries(Object.keys(c.hon.deeds || {}).map((id) => [id, true])); // hauts faits déjà comptés pour l'ordre des mers // « Le fossoyeur » : pertes infligées par vos campagnes (compte à partir de cette version)
    // Le prince Zafir (avant la version 0.046) menait « Seul maître à bord » : Max la mène depuis 0.060 (Petruța de 0.046 à
    // 0.059) ; même voie, même route ; ses paroles du carnet prennent le visage de Max.
    if (c.advisor?.id === 'zafir') c.advisor.id = 'max';
    for (const l of c.advisor?.log || []) if (l.id === 'zafir') l.id = 'max';
    if (c.advisor) c.advisor.course ??= null; // le cap (sim/course.js) : le dernier relevé pour le chemin du conseiller, sur sa carte (0.051)
    // La route pas à pas (0.100) : une ancienne route comptait ses étapes par leur rang ; l'étape en cours se retrouve au
    // prochain jour et se dit une fois. steps : les étapes franchies ; hit : le dernier coup subi dit.
    if (c.advisor) { if (c.advisor.route && !c.advisor.route.key) c.advisor.route = null; c.advisor.steps ??= {}; c.advisor.hit ??= 0; c.advisor.seen ??= null; }
    if (c.advisor) delete c.advisor.snaps; // relevés mensuels de l'ancien conseil « perte sur six mois » (remplacé par la rentabilité depuis l'achat, 0.036)
    // Étoiles de la Mafia (sim/mafia.js, 0.037) : une partie en cours les tire de l'ancienne confiance des gangs (✮2 pour un
    // gang qui vous faisait confiance, ✮3 pour le plus confiant d'un pays où une affaire noire est livrée).
    mafiaFromTrust(c, c.hon?.darkFrom);
    // L'étoile qu'un rival a fait tomber revient en MAFIA.regain missions (sim/mafia.js, 0.108). Une partie d'avant : celles qui
    // restaient à regagner passent à la règle, leurs missions déjà faites gardées (la dernière reste à faire) ; ailleurs, 0.
    for (const [port, e] of Object.entries(c.mafia || {})) {
      if (e.taken != null) continue;
      const owed = c.contactDebt.some((d) => d.flag === PORTS[port]?.flag && d.back === e.lv + 1);
      e.taken = owed ? e.lv : 0;
      if (owed) e.p = { any: Math.min(MAFIA.regain - 1, Object.values(e.p || {}).reduce((a, n) => a + n, 0)) };
    }
    c.favours ??= []; // services trouvés par les contacts, en attente de réponse
    c.mafiaLoans ??= []; // prêts aux gangs encore dus ({ id, port, amount, back, due, late })
    // Un conseil ne se dit qu'une fois par partie (sim/advisors.js, 0.111) : heard, ceux déjà dits. Une partie d'avant ne le sait que
    // des paroles qui se disaient déjà une fois, et des étoiles de Viktor ; les dates et les moments gardés avant s'en vont.
    if (c.advisor && !c.advisor.heard) {
      const A = c.advisor, was = A.done || {}, star = Math.max(0, ...darkPorts().map((p) => starAt(c, p)));
      A.heard = was.oneWay ? { oneWay: true } : {};
      for (const k of ['sealed', 'officer', 'officerNo', 'fronts']) if (was[k]) A.heard[`viktor:${k}`] = true;
      if (A.id === 'viktor') [[2, 'services'], [3, 'dark'], [4, 'star4']].forEach(([n, k]) => { if (star >= n) A.heard[`viktor:${k}`] = true; });
      A.spoke = A.said?.spoke ?? null;
      for (const k of ['said', 'cues', 'gangs', 'bigSaid', 'lead']) delete A[k];
      if (A.route) { delete A.route.t; delete A.route.mood; }
    }
    // Ce que les conseillers surveillent et fêtent (sim/advisorwatch.js, sim/advisorcheer.js, 0.111) : une partie d'avant part de zéro ;
    // cheers null : les moments déjà passés le sont sans un mot, au prochain jour.
    if (c.advisor) {
      const A = c.advisor;
      A.watches ??= {}; A.warned ??= null; A.cheers ??= null; A.glad ??= []; A.struck ??= 0; A.year ??= null; A.wheels ??= null;
      if (A.route?.key === 'badges') A.route.key = 'coup'; // « 2 hauts faits, un record » n'est plus sur la route de Leo (0.117) : la suivante
      delete A.watch; // les concurrents à 75 % : la mise en garde « rival »
    }
    c.depot ??= null; // entrepôt du port d'attache (sim/depot.js)
    if (!c.darkBoard) { c.darkBoard = {}; delete c.darkOfferAt; } // tableau des gangs (sim/dark.js, réseau de l'ombre) : une partie d'avant l'ouvre au prochain jour, sans le délai de l'ancien tirage
    c.papersT ??= []; // papiers réécrits achetés (dates, sur MAFIA.friend.days) : l'amitié de la Mafia (sim/mafia.js mafiaFriend)
    c.deadNumbers ??= []; c.deadShipT ??= null; // les numéros de navires morts, et la dernière soudure (sim/deadship.js, 0.116)
    c.vendetta ??= {}; // vendettas de la Mafia après un passager de marque arrêté (sim/dark.js) : { pays: { from, t, until, price } }
    c.partner ??= {}; // partenariats des gangs des villes sous embargo (sim/mafia.js PARTNER, 0.100) : { port: { deals, owed, until, min, unit, last, n } } ; une partie d'avant part de zéro
    c.cover ??= null; // première prise étouffée par la Mafia (sim/cover.js) : { t, until, port, bill, virtue, end, endT } ; une partie d'avant l'a encore devant elle
    c.bankNotice ??= 0; // préavis de la banque avant une saisie (game.checkBank) : date limite, 0 sans préavis
    c.autoFuel ??= { fuel: null, elec: null }; // prix au plus du plein automatique (actions.autoRefuel) : à tout prix, comme avant
    c.emptyUntil ??= 0; // sans navire ni commande, dette au-delà de la limite (game.checkEmpty) : date de la faillite, 0 sinon
    if (c.hon) { c.hon.cities ??= 0; c.hon.bestTrip ??= 0; c.hon.iceTrips ??= 0; c.hon.attacks ??= []; delete c.hon.lastAttack; c.hon.solid ??= { ice: 0, goods: {}, ports: {} }; c.hon.solid.future ??= {}; c.hon.aidPorts ??= {}; } // records « L'ami des villes », « Le coup de l'année », « Le brise-glace » ; part solide des records
    // L'Armada gardée six mois (version 0.037) : une partie d'avant garde sa meilleure flotte gardée trois mois, et le compte des six mois part du chargement.
    if (c.hon && !c.hon.armada) { c.hon.best.fleet = c.hon.best.solidFleet ?? c.hon.best.fleet; delete c.hon.best.solidFleet; c.hon.armada = { since: [], busy: [], today: 0 }; }
    if (c.ai && !c.ai.leaning) c.ai.leaning = AI_LEANINGS[c.id % AI_LEANINGS.length];
    if (c.ai && c.ai.style === undefined) c.ai.style = defaultStyle(c, state.companies.map((o) => o.ai?.style).filter(Boolean)); // style de jeu (data/aistyles.js), sans tirage
    if (c.ai) c.ai.leader ??= null; // dirigeant de l'ordinateur (sim/leaders.js, 0.051) : une partie d'avant garde ses concurrents d'avant
    if (c.ai?.leader) for (const k of ['said', 'used', 'past', 'place']) c.ai.leader[k] ??= {}; // ses paroles et ses souvenirs, par joueur (sim/leadersay.js, les trois derniers depuis 0.111) : une partie d'avant commence sans souvenir
    c.harbours ??= []; // les ports gagnés chez Petruța (sim/trident/prizes.js, 0.108)
    c.guests ??= []; // les ports d'attache de ses associées de l'été (sim/trident/pairs.js, 0.109)
    c.mandate ??= null; // la parole de Grace : un an de contrats du Conseil maritime (sim/trident/mandate.js, 0.115)
    c.sealBroken ??= false; // sa cargaison confidentielle vendue à un gang : plus jamais d'autre (sim/trident/elsewhere.js, 0.115)
    c.favour ??= null; // un ami de Viktor : la prochaine punition effacée (sim/trident/favour.js, 0.108)
    c.closeLog ??= []; // la trésorerie nette, un relevé par mois ({ t, v: { cash } }), les deux derniers gardés (sim/closeness.js steadyCash)
    if (c.hon) c.hon.won ??= 0; // distinctions gagnées (promesse « honneurs » du pacte) : comptées à partir du chargement
    c.ashore ??= []; // les équipages qui attendent un navire (sim/crewmove.js, 0.115)
    c.chron ??= []; // chronique de la compagnie (« La une de la partie », 0.059) : une partie d'avant la commence au chargement
  });
  for (const s of state.ships) if (s.hijacked && !s.voyage) s.hijacked = null; // arrivé au bout d'un an, rançon jamais payée (jusqu'à la v0.115)
  for (const s of state.ships) { s.pace ??= null; s.orders ??= null; s.captainLimits ??= null; s.lotBuy ??= null; s.errand ??= null; s.stop ??= null; s.gift ??= null; s.via ??= null; s.lent ??= null; s.viktor ??= null; if (s.cargo) s.cargo.dubious ??= null; if (s.cargo?.dubious) s.cargo.rawT ??= 0; if (s.cargo && !s.cargo.contractId) { s.cargo.passed ??= []; s.cargo.aim ??= null; s.cargo.depot ??= null; } s.yardK ??= 1; s.aid ??= 0; s.gen ??= 0; s.opts ??= []; s.elecAhead ??= 0; s.freeOpt ??= null; s.wearK ??= 1; s.warrantyUntil ??= 0; s.surveyDue ??= firstSurveyDue(state.t, s.builtT, SURVEY.graceSave); s.fakeCert ??= null; s.aiRetire ??= null; s.aiLate ??= null; s.papers ??= null; s.fogg ??= null; s.eggHome ??= 0; s.icebergT ??= icebergShip(s.name) ? state.t : null; s.fuelDeal ??= false; s.brawlT ??= null; s.defects ??= []; s.wear ??= { coque: 0, machines: 0, pont: 0 }; s.repairJobs ??= null; s.envelope ??= null; s.hideout ??= null; s.contacted ??= null; if (s.taint) s.taint.days ??= 365; if (s.papers?.taint) s.papers.taint.days ??= 365; if (s.contraband) { s.contraband.steps ??= 0; s.contraband.customsK ??= 1; } if (s.dark) { s.dark.steps ??= 0; s.dark.customsK ??= 1; } if (s.voyage) s.voyage.seaOrder ??= null; if (s.orders) { s.orders.seaOrder ??= null; s.orders.seen ??= null; s.orders.asks ??= null; } if (s.orders?.kind === 'line') s.orders.steady ??= 0; for (const L of [s.orders?.kind === 'captain' && s.orders.limits, s.captainLimits]) if (L) { L.search ??= ORDERS.limits.search; L.favour ??= ORDERS.limits.favour; } if (s.busyWhat === 'visite') s.busyWhat = 'inspection'; } // ordres permanents (sim/orders.js), lot soldé à acheter, marchandise louche ; cote du chantier et aide due ; visite du chantier (sim/survey.js) ; papiers réécrits (sim/shady.js) ; pari du capitaine « Fogg » et retours au port d'attache du capitaine « Ulysse » (ui/eggs.js), horloge du « Titanic » (un ancien, depuis le chargement) ; cours visé d'un négoce (sim/trade.js aimCargo), sortie de l'entrepôt (sim/depot.js) ; plein automatique des mécaniciens (sim/crew.js) ; dernière bagarre sur les quais (sim/brawl.js) ; recherche autour et marchandise préférée du capitaine (sim/orders.js, v0.061)
  // Allure économique comptée mille par mille (sim/core.js slowMiles) : un navire déjà en mer a fait ses milles à l'allure qu'il a au chargement.
  for (const s of state.ships) if (s.voyage && !SHIP_TYPES[s.type].sail) s.voyage.slow ??= s.voyage.progress > 0 ? slowMiles(null, s.voyage.progress, s.voyage.speed, SHIP_TYPES[s.type].speed) : null;
  // « Seul maître à bord » sans les mers (choix du propriétaire 2026-12-19, 0.055 : « stop building sole master with holding
  // the seas ») : les tonnes, les maîtres, les caisses et le compte à rebours des mers s'effacent ; une affaire en or
  // gardée au maître d'une mer s'ouvre à tous. Les créances déposées (sim/takeover.js, la ruine) : aucune.
  for (const k of ['seaRulers', 'seaBlock', 'seaN', 'seaFunds', 'seaLevyBlock']) delete state[k];
  for (const c of state.companies) { delete c.seaPts; delete c.domHold; delete c.domTold; }
  for (const k of state.contracts || []) if (k.seaDeal) { delete k.seaDeal; k.reservedFor = null; k.reservedUntil = 0; }
  state.breaks ??= [];
  for (const c of state.companies) c.pact ??= legacyPact(state, c); // pacte des actionnaires (sim/pact.js) : la flotte d'aujourd'hui et le crédit d'avant, jusqu'à la réunion de fin juin (après les navires, que sa valeur lit)
  // Plafonds bancaires du pacte relevés (2026-12-20) : les plafonds gardés d'avant (20 / 30 / 45 %) passent au palier
  // suivant de la nouvelle table (PACT.floor, puis les paliers) ; 60 % ne change pas, un plafond vide (la règle d'avant
  // le pacte, sim/core.js bankShare) non plus. Une fois : newPact porte déjà la marque.
  const ceilings = [PACT.floor, ...PACT.tiers.map((t) => t.bank)];
  for (const c of state.companies) {
    const P = c.pact;
    if (P.ceilings >= 2) continue;
    const i = [0.2, 0.3, 0.45].findIndex((b) => Math.abs((P.bank ?? -1) - b) < 0.001);
    if (i >= 0) P.bank = ceilings[i];
    P.ceilings = 2;
  }
  // Les places de juin se partagent entre navires et tentatives de rachat (sim/pact.js P.tries, v0.118) ; avant, une promesse était tout l'un ou
  // tout l'autre (reward), et « rachats » en valait 1, 2 ou 3 selon le palier : une promesse déjà signée ou jugée garde les siennes.
  for (const c of state.companies) for (const x of [c.pact, c.pact.open?.verdict, c.pact.last]) { if (x) { x.tries ??= x.reward === 'buys' ? (x.tier ?? -1) + 1 : 0; delete x.reward; } }
  for (const c of state.companies) { c.swayed ??= {}; c.pact.buys ??= 0; c.pact.lent ??= 0; c.pirateHunt ??= null; } // places de navire cédées au QG stratégique jusqu'à la réunion (sim/warroom.js) ; rachats promis au conseil (sim/pact.js, 0.055) : une partie d'avant n'en a aucun jusqu'à la réunion qui juge une promesse qui en demande ; les offres que les actionnaires de chaque concurrent lui ont déjà refusées (sim/takeover.js, v0.118) ; la chasse des pirates d'une compagnie démantelée (sim/takeover.js)
  // Marchandise pas encore vendue comptée à son prix d'achat dans tous les comptes (core.closeStock, v0.105). Avant, seule la
  // promesse la comptait : P.stock était cette marchandise au dernier 1er du mois, P.start.stock celle du début de
  // l'exercice. Les mois déjà clos l'avaient comptée comme une perte : le total, l'exercice et les pertes à déduire de
  // l'impôt la reprennent une fois, et les repères des lettres (marks) aussi. Le bénéfice promis reste le même au centime.
  for (const c of state.companies) {
    const P = c.pact;
    if (c.stockMark == null) {
      const had = P.stock || 0;
      c.stockMark = had;
      c.month.stock ??= 0; c.total.stock ??= had;
      P.profit += had - (P.start.stock || 0);
      c.taxLoss = Math.max(0, c.taxLoss - had);
      if (c.lastLetter) c.lastLetter.facts = c.lastLetter.facts.filter((f) => f.k !== 'sold'); // « Vous avez vendu votre stock » : plus dit, seule la marge compte
      for (const M of [c.marks?.m, c.marks?.q, c.marks?.y]) if (M) M.total.stock ??= M.stock || 0;
    }
    for (const x of [P, P.start, P.open?.start, c.marks?.m, c.marks?.q, c.marks?.y]) if (x) delete x.stock;
  }
  // Le navire que le conseil vend après une promesse rompue (sim/pact.js boardSales, 2026-12-23) : aucun dans une partie
  // d'avant ; une réunion déjà ouverte compte la flotte du jour du choix (meetingShips).
  for (const c of state.companies) c.pact.sale ??= null;
  // Promesses signées avant les objectifs relevés (2026-12-22, sim/pact.js PACT.goal) : jugées sur les termes d'alors,
  // bénéfice 10 / 25 / 45 % et dividende 3 / 6 / 10 % des actifs, un navire de moins si elles sont rompues.
  const before = { profit: [0.1, 0.25, 0.45], dividend: [0.03, 0.06, 0.1] };
  for (const c of state.companies) {
    const P = c.pact;
    P.deal ??= P.kind ? { ask: (before[P.kind] || (P.hold ? PACT.hold : PACT.goal[P.kind]))[P.tier], miss: 1 } : null;
  }
  // Allures (data/ships.js SHIP_LOOKS, v0.104) : les navires et annonces d'avant gardent le dessin qu'on leur connaît.
  for (const s of [...state.ships, ...(state.used || []), ...(state.auction ? [state.auction] : [])]) s.look ??= 0;
  for (const s of [...state.ships, ...(state.orders || [])]) s.paint ??= null; // couleurs de chantier (data/paints.js, v0.104) : aucune avant
  for (const l of state.used || []) l.gen ??= 0; // annonces d'avant la course technologique : navires classiques
  for (const o of state.orders || []) { o.aid ??= 0; o.gen ??= 0; o.opts ??= []; o.start ??= o.due - 90 * 24; o.elecAhead ??= 0; o.free ??= null; o.fullTank ??= false; o.wearK ??= 1; o.startShare ??= 0; o.bench ??= false; } // commandes d'avant l'aide remboursable et la course technologique
  for (const h of eco.HOLD_TYPES) state.market.freight[h] ??= rng.range(1.18, 1.42);
  for (const g of Object.keys(GOODS)) state.market.world[g] ??= rng.range(0.94, 1.06);
  for (const p of PORT_IDS) {
    state.ports[p] ??= {};
    for (const g of Object.keys(GOODS)) state.ports[p][g] ??= { ou: 0, imp: 0, stock: eco.stockCap(p, g) * rng.range(0.4, 0.9) };
  }
}

// Vérifie une sauvegarde lue (fichier ou stockage) et la met au format actuel ; lève une erreur lisible sinon.
export function migrate(state) {
  if (!state || typeof state !== 'object' || !Array.isArray(state.companies) || !state.market || !Array.isArray(state.ships)) {
    throw new Error('Fichier de sauvegarde invalide.');
  }
  const from = state.version || 1;
  if (from > SAVE_VERSION) throw new Error('Sauvegarde créée par une version plus récente du jeu.');
  for (let v = from + 1; v <= SAVE_VERSION; v++) STEPS[v]?.(state);
  fillDefaults(state);
  syncWorks(state); // les ports de cette partie, agrandis par ses grands travaux déjà ouverts
  state.version = SAVE_VERSION;
  return state;
}
